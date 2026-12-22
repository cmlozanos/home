// Static scenery and kart paint are rasterised once. The camera transforms only the race layer.
(function () {
  'use strict';
  const canvas = document.getElementById('circuit');
  const ctx = canvas.getContext('2d');
  const map = document.getElementById('map').getContext('2d');
  const world = document.createElement('canvas');
  const sprites = new Map();
  let current = '', heading, zoom, quality = 1, samples = 0, elapsed = 0, fast = 0;
  let w, h;
  function resize() {
    const viewport = window.visualViewport;
    w = Math.floor(Math.min(innerWidth, viewport?.width || innerWidth));
    h = Math.floor(Math.min(innerHeight, viewport?.height || innerHeight));
    canvas.width = Math.round(w * quality);
    canvas.height = Math.round(h * quality);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  }
  function sample(dt) {
    if (!dt || dt > .25) return;
    samples++; elapsed += dt;
    if (elapsed < 2) return;
    const fps = samples / elapsed;
    fast = fps > 48 ? fast + 1 : 0;
    const next = fps < 27 ? .75 : fast >= 3 ? 1 : quality;
    if (next !== quality) { quality = next; resize(); }
    samples = elapsed = 0;
  }
  function sprite(index) {
    if (!sprites.has(index)) {
      const image = document.createElement('canvas');
      image.width = 192; image.height = 240;
      const c = image.getContext('2d');
      c.translate(96,120); c.scale(3.7,3.7);
      KartArt.kart(c,index);
      sprites.set(index,image);
    }
    return sprites.get(index);
  }
  function outline(c, points) {
    c.beginPath();
    points.forEach((p,i) => i ? c.lineTo(p.x,p.y) : c.moveTo(p.x,p.y));
    c.closePath();
  }
  function preview(image,index,isCar) {
    image.width = 200; image.height = 200;
    const c = image.getContext('2d');
    c.translate(100,100);
    if (isCar) {
      c.rotate(.46);
      c.drawImage(sprite(index),-80,-100,160,200);
    } else {
      c.scale(.227,.227);
      const track = Karts.tracks[index];
      c.fillStyle = track.ground;
      c.beginPath(); c.arc(0,0,410,0,2*Math.PI); c.fill();
      const points = Karts.course(index);
      outline(c,points);
      c.lineWidth = 112; c.strokeStyle = track.edge; c.stroke();
      c.lineWidth = 76; c.strokeStyle = '#203849'; c.stroke();
      c.setLineDash([30,20]); c.lineWidth = 8; c.strokeStyle = '#fff'; c.stroke();
      c.fillStyle = '#ffdb38'; c.fillRect(points[0].x-56,points[0].y-12,112,24);
    }
  }
  function bake(s,night,font) {
    const key = [s.track,night,font,!!s.mode].join('/');
    if (key === current) return;
    current = key;
    const scale = Math.min(1.6, Math.max(1, Math.min(w,h)/470));
    world.width = Math.round(1200*scale); world.height = Math.round(960*scale);
    const c = world.getContext('2d');
    c.translate(world.width/2,world.height/2); c.scale(scale,scale);
    c.save(); KartArt.track(c,s.track,s.points,night); c.restore();
    // Blend into the surrounding ground when the short axis exposes the edge of the atlas.
    const ground=night?'#12273c':Karts.tracks[s.track].ground;
    for (const sign of [-1,1]) {
      const side=c.createLinearGradient(510*sign,0,599*sign,0);
      const end=c.createLinearGradient(0,395*sign,0,479*sign);
      for(const gradient of [side,end]) {
        gradient.addColorStop(0,ground+'00'); gradient.addColorStop(1,ground);
        c.fillStyle=gradient; c.fillRect(-600,-480,1200,960);
      }
    }
    if (font && !s.mode) {
      c.fillStyle = '#173444'; c.fillRect(-79,-22,158,44);
      c.font = font; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Mini karts',0,6);
    }
    if (s.track===10 || s.track===7) {
      const first=s.track===10?24:50;
      for(let i=first;i<first+7;i++) {
        const p=s.points[i], q=s.points[i+1];
        c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
        c.fillStyle=i%2?'#f8ffac99':'#3ee1f599';c.fillRect(-4,-33,8,66);c.restore();
      }
    }
    for(let i=5;i<120;i+=10) {
      const p=s.points[i], q=s.points[i+1];
      c.save(); c.translate(p.x,p.y); c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
      c.beginPath(); c.moveTo(-5,-10); c.lineTo(5,0); c.lineTo(-5,10);
      c.strokeStyle = '#ffdd65'; c.lineWidth = 4; c.stroke(); c.restore();
    }
  }
  function minimap(s) {
    map.clearRect(0,0,240,170); map.save(); map.translate(120,85); map.scale(.29,.29);
    outline(map,s.points); map.lineWidth=22; map.strokeStyle='#b1d3dd'; map.stroke();
    for(const r of [...s.rivals,s]) {
      map.beginPath(); map.arc(r.x,r.y,r===s?28:17,0,2*Math.PI);
      map.fillStyle=r===s?'#dfff64':Karts.cars[r.car].color; map.fill();
      map.lineWidth=7; map.strokeStyle='#0c2134'; map.stroke();
    }
    map.restore();
  }
  function racer(r,player,motion) {
    ctx.save(); ctx.translate(r.x,r.y); ctx.rotate(r.angle+Math.PI/2);
    const size = player ? 1 : .9;
    ctx.scale(size,size);
    ctx.fillStyle='#07152866'; ctx.beginPath(); ctx.ellipse(2,6,18,23,0,0,Math.PI*2); ctx.fill();
    if (player) {
      if (r.boosted || (motion && r.speed>40)) {
        ctx.fillStyle = r.boosted ? '#63f7ff' : '#ffffff50';
        for(const x of [-11,11]) {
          ctx.beginPath(); ctx.moveTo(x-3,16); ctx.lineTo(x, r.boosted?46:28); ctx.lineTo(x+3,16); ctx.fill();
        }
      }
      ctx.fillStyle='#deff55'; ctx.strokeStyle='#142d43'; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.moveTo(0,-26); ctx.lineTo(-8,-38); ctx.lineTo(8,-38); ctx.closePath();ctx.fill();ctx.stroke();
      if(r.jump) ctx.scale(1+r.jump*.32,1+r.jump*.32);
    }
    ctx.drawImage(sprite(r.car),-17,-21.25,34,42.5);ctx.restore();
  }
  function draw(s,active,night,motion,font,dt) {
    if(!w) resize();
    if(active) sample(dt);
    bake(s,night,font);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.fillStyle=night?'#12273c':Karts.tracks[s.track].ground; ctx.fillRect(0,0,w,h);
    ctx.save();
    if(!active) {
      const z=Math.max(w/1000,h/800);
      ctx.translate(w/2,h/2);ctx.rotate(-.15);ctx.scale(z,z);
    } else {
      const ahead=s.points[(Karts.nearest(s.x,s.y,s.points).index+6)%120];
      const bend=Math.atan2(ahead.y-s.y,ahead.x-s.x)-s.angle;
      const target=s.angle+Math.PI/2+.2*Math.sin(bend);
      if(heading===undefined) heading=target;
      const delta=target-heading;
      heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(motion?1-Math.exp(-dt*8):1);
      const span=motion?340+Math.min(95,s.speed*.5):385;
      const scale=Math.max(1.05,Math.min(2.7,Math.min(w,h*1.25)/span));
      zoom=zoom===undefined?scale:zoom+(scale-zoom)*(1-Math.exp(-dt*5));
      ctx.translate(w/2,h*.61);ctx.scale(zoom,zoom*.82);ctx.rotate(-heading);ctx.translate(-s.x,-s.y);
    }
    ctx.drawImage(world,-600,-480,1200,960);
    if(active) {
      // Do not leave a clipped billboard beside the controls on a tight camera.
      const origin = ctx.getTransform();
      const roomX = 88*zoom*quality, roomY = 23*zoom*quality;
      if(font && origin.e>roomX && origin.e<canvas.width-roomX &&
          origin.f>roomY+80*quality && origin.f<canvas.height-roomY-100*quality){
        ctx.save();ctx.rotate(heading);ctx.fillStyle='#173444';ctx.fillRect(-85,-22,170,44);
        ctx.font=font;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('Mini karts',0,6);ctx.restore();
      }
      for(const star of s.pickups) if(!star.taken) {
        ctx.save();ctx.translate(star.x,star.y);ctx.rotate(heading);ctx.beginPath();
        for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?5:11;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
        ctx.closePath();ctx.fillStyle='#ffe457';ctx.strokeStyle='#8b4400';ctx.lineWidth=1.6;ctx.fill();ctx.stroke();ctx.restore();
      }
      for(const r of s.rivals) if(!r.finished) racer(r,false,motion);
      racer(s,true,motion);minimap(s);
    }
    ctx.restore();
  }
  function reset(){heading=zoom=undefined;elapsed=samples=fast=0;}
  window.KartView={preview,draw,reset,resize(){resize();current='';reset();}};
})();
