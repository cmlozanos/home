// Static scenery and kart paint are rasterised once. The camera transforms only the race layer.
(function () {
  'use strict';
  const canvas = document.getElementById('circuit');
  const ctx = canvas.getContext('2d');
  const map = document.getElementById('map').getContext('2d');
  const world = document.createElement('canvas');
  const sprites = new Map();
  const budget=window.KartPerformance;
  let current = '', heading, quality=1;
  let w, h;
  function resize() {
    const viewport = window.visualViewport;
    w = Math.floor(Math.min(innerWidth, viewport?.width || innerWidth));
    h = Math.floor(Math.min(innerHeight, viewport?.height || innerHeight));
    canvas.width = Math.round(w * quality);
    canvas.height = Math.round(h * quality);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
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
  // The selector and garage atlas use the same reduced route, not the race scale.
  function overview(points){
    return points.map(p=>({x:p.x*.39,y:p.y*.39}));
  }
  function preview(image,index,isCar) {
    image.width = 200; image.height = 200;
    const c = image.getContext('2d');
    c.translate(100,100);
    if (isCar) {
      c.rotate(.46);
      c.drawImage(sprite(index),-80,-100,160,200);
    } else {
      // Draw the same route and an original landmark from this circuit, once per tile.
      const track = Karts.tracks[index], points=overview(Karts.course(index));
      const backdrop=c.createLinearGradient(0,-98,0,98);
      backdrop.addColorStop(0,track.ground);backdrop.addColorStop(1,'#102b41');
      c.fillStyle=backdrop;c.beginPath();c.arc(0,0,98,0,2*Math.PI);c.fill();
      c.save();c.translate(0,19);c.scale(.228,.228);
      outline(c,points);
      c.lineWidth=94;c.strokeStyle='#071828';c.stroke();
      c.lineWidth=66;c.strokeStyle='#f6fffa';c.stroke();
      c.lineWidth=33;c.strokeStyle='#203849';c.stroke();
      c.fillStyle='#ffbb25';c.fillRect(points[0].x-48,points[0].y-14,96,28);
      c.restore();
      c.translate(0,34);c.scale(1.42,1.42);KartArt.prop(c,index,0,false);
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
    const points=overview(s.points);
    c.save(); KartArt.track(c,s.track,points,night); c.restore();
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
        const p=points[i], q=points[i+1];
        c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
        c.fillStyle=i%2?'#f8ffac99':'#3ee1f599';c.fillRect(-4,-33,8,66);c.restore();
      }
    }
    for(let i=5;i<120;i+=10) {
      const p=points[i], q=points[i+1];
      c.save(); c.translate(p.x,p.y); c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
      c.beginPath(); c.moveTo(-5,-10); c.lineTo(5,0); c.lineTo(-5,10);
      c.strokeStyle = '#ffdd65'; c.lineWidth = 4; c.stroke(); c.restore();
    }
  }
  function minimap(s) {
    map.clearRect(0,0,240,170); map.save(); map.translate(120,85); map.scale(.12,.12);
    outline(map,s.points); map.lineWidth=53; map.strokeStyle='#b1d3dd'; map.stroke();
    for(const r of [...s.rivals,s]) {
      map.beginPath(); map.arc(r.x,r.y,r===s?65:40,0,2*Math.PI);
      map.fillStyle=r===s?'#dfff64':Karts.cars[r.car].color; map.fill();
      map.lineWidth=16; map.strokeStyle='#0c2134'; map.stroke();
    }
    map.restore();
  }
  // Pinhole projection onto a level screen. Only yaw follows the kart; never roll or pitch.
  const sky = document.createElement('canvas');
  const props = [], rear = new Map();
  let sceneKey, markers, scenery, signs;
  function bitmap(width,height,paint) {
    const image=document.createElement('canvas');
    image.width=width; image.height=height;
    const c=image.getContext('2d'); c.translate(width/2,height); c.scale(2,2);
    paint(c); return image;
  }
  function backdrop(s,night,horizon,ground){
    sky.width=canvas.width; sky.height=canvas.height;
    const c=sky.getContext('2d'), dusk=night || [5,7].includes(s.track);
    c.scale(sky.width/w,sky.height/h);
    const warm=[2,4,10].includes(s.track);
    const mist=dusk?'#9279c1':warm?'#ffd496':'#fff6c7';
    const air=c.createLinearGradient(0,0,0,horizon);
    air.addColorStop(0,dusk?'#101939':warm?'#cc685f':'#47b6ed');air.addColorStop(1,mist);
    c.fillStyle=air;c.fillRect(0,0,w,horizon+1);
    function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
    if(dusk) for(let i=0;i<72;i++) disc(i*137%w,i*83%horizon,1,'#ffffff99');
    disc(w*.28,horizon*.55,horizon*.23,'#fff7ca44');
    disc(w*.28,horizon*.55,horizon*.16,dusk?'#eeecff':'#fff9cc');
    if(!dusk) for(let i=0;i<6;i++) {
      const x=w*(i+.4)/6, y=horizon*(.25+.12*(i*7%4));
      c.fillStyle='#ffffff91';c.beginPath();c.ellipse(x,y,w*.06,5,0,0,Math.PI*2);c.fill();
      c.beginPath();c.ellipse(x+8,y-4,w*.023,10,0,0,Math.PI*2);c.fill();
    }
    for(let layer=0;layer<3;layer++) {
      c.beginPath(); c.moveTo(0,horizon+1);
      for(let i=0;i<=40;i++){
        const x=w*i/40, y=horizon*(.87+layer*.061-(.11-.03*layer)*(Math.cos(i*.85+layer+s.track)+.35*Math.cos(i*2.1)));
        if(s.track===5 || s.track===10) c.lineTo(x- w/40,y);
        c.lineTo(x,y);
      }
      c.lineTo(w,horizon+1);c.closePath();c.fillStyle=dusk?'#28204c':warm?'#aa4d35':'#216575';c.globalAlpha=.32+.2*layer;c.fill();
    }
    c.globalAlpha=1;
    const grass=c.createLinearGradient(0,horizon,0,h);
    grass.addColorStop(0,mist);grass.addColorStop(.27,ground);grass.addColorStop(1,night?'#193044':ground);
    c.fillStyle=grass;c.fillRect(0,horizon,w,h-horizon);
  }
  function roadPoint(offset){
    return {side:this.mid.side+offset*this.side,depth:this.mid.depth+offset*this.depth};
  }
  function panorama(s,night,horizon,ground,spatial){
    const key=[w,h,s.track,night,spatial,horizon,quality].join(':');
    if(sceneKey===key) return;
    sceneKey=key;
    if(!spatial)backdrop(s,night,horizon,ground);
    markers=[];scenery=[];signs=[];
    const points=s.points;
    points.forEach((p,i)=>{
      const prev=points[(i+119)%120], next=points[(i+1)%120];
      const angle=Math.atan2(next.y-prev.y,next.x-prev.x);
      const nx=-Math.sin(angle), ny=Math.cos(angle);
      markers.push({x:p.x,y:p.y,nx,ny,mid:{side:0,depth:0},at:roadPoint});
      if(i%2===0){
        const exit=points[(i+4)%120];
        const bend=Math.sin(Math.atan2(exit.y-next.y,exit.x-next.x)-angle);
        if(Math.abs(bend)>.19){
          const dir=Math.sign(bend);
          signs.push({x:p.x-nx*70*dir,y:p.y-ny*70*dir,dir,angle});
        }
      }
      if(!spatial && (i*47)%100<budget.profile().density) for(const side of [-1,1]) {
        const offset=side*(98+(i*17+side*12)%33);
        const x=p.x+nx*offset,y=p.y+ny*offset;
        if(Karts.nearest(x,y,points).distance>78) scenery.push({x,y,variant:(i+(side+1))%3});
      }
    });
    if(!spatial)for(let i=0;i<3;i++) props[i]=bitmap(240,224,c=>KartArt.prop(c,s.track,i,night));
  }
  // The rear axle is rigid. Both tyres share the signed phase from the simulation.
  // Project a tread around a cylinder: its pitch shortens near the contact patch.
  function tyres(p, motion){
    const roll=p.roll || 0;
    const blur=motion ? Math.min(.78,p.speed/220) : 0;
    ctx.save();
    ctx.scale(32/108,26/88);
    ctx.lineWidth=1.6;
    ctx.strokeStyle=`rgba(4,10,22,${.92-blur})`;
    ctx.beginPath();
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6-roll;
      if(Math.cos(angle)<=0) continue;
      const y=-16+13*Math.sin(angle);
      for(const side of [-1,1]){
        ctx.moveTo(side*29,y);ctx.lineTo(side*36,y+1.6);
        ctx.moveTo(side*38,y+1.6);ctx.lineTo(side*46,y);
      }
    }
    ctx.stroke();
    // Pair of registration marks makes even slow motion and reverse legible.
    for(const side of [-1,1]){
      for(const offset of [0,Math.PI]){
        const a=roll+offset, depth=Math.cos(a);
        if(depth<=0)continue;
        ctx.fillStyle=offset?'#a3bed4':'#ffdc65';
        ctx.fillRect(side*43-2,-16-12*Math.sin(a),4,4*depth);
      }
    }
    ctx.restore();
  }
  // Paint the plume once. Its mouth is at the top centre of the texture.
  const plume=document.createElement('canvas');
  plume.width=64;plume.height=128;
  const jet=plume.getContext('2d');
  for(const [width,height,colors] of [
    [31,128,['#3882ff55','#176cffb0','#245aff00']],
    [20,106,['#ebffff','#44efff','#008cff00']],
    [11,72,['#ffffff','#eaffff','#8cffff00']]
  ]){
    const gradient=jet.createLinearGradient(0,0,0,height);
    colors.forEach((color,i)=>gradient.addColorStop(i/2,color));
    jet.fillStyle=gradient;jet.beginPath();jet.moveTo(32,0);
    for(const side of [1,-1]){
      jet.bezierCurveTo(32+side*width,0,32+side*width,height*.3,32,height);
      jet.lineTo(32,0);
    }
    jet.fill();
  }
  const effects=new WeakMap();
  function rearEffects(p,motion){
    const power=p.boosted ? .58+.42*Karts.clamp(p.speed/180,0,1) : 0;
    let fx=effects.get(p);
    if(!fx){
      fx={time:p.time,brake:Number(p.braking),boost:power};effects.set(p,fx);
    }
    // Simulation time freezes during pause and educational challenges.
    const dt=Math.max(0,p.time-fx.time);fx.time=p.time;
    fx.brake+=(Number(p.braking)-fx.brake)*(1-Math.exp(-dt*24));
    fx.boost=motion ? fx.boost+(power-fx.boost)*(1-Math.exp(-dt*(power?24:12))) : power;
    if(fx.brake<.01 && fx.boost<.01)return;
    ctx.save();ctx.scale(32/108,26/88);
    const alpha=ctx.globalAlpha;
    if(fx.brake>=.01){
      ctx.globalAlpha=alpha*fx.brake;
      KartArt.lights(ctx,'#ff583b');
    }
    if(fx.boost>=.01){
      const {xs,y,radius}=KartArt.exhausts[p.car];
      ctx.globalAlpha=alpha*fx.boost;
      for(const x of xs){
        const pulse=motion ? 1+.09*Math.sin(37*p.time+x) : 1;
        const length=(12+34*fx.boost)*pulse;
        const w=radius*2.8;
        ctx.drawImage(plume,x-w/2,y-1,w,length);
      }
    }
    ctx.restore();
  }
  function wake(s,scale,base){
    const pace=Karts.clamp((s.speed-78)/110,0,1)*(s.level===0?.3:1);
    if(!pace || s.jump) return;
    ctx.save();ctx.translate(w/2,base);
    // Peripheral streaks follow the road, never the horizon or controls.
    ctx.fillStyle=s.boosted?'#a2faff':'#ffffff';
    for(let i=0;i<18*budget.profile().effects;i++){
      const phase=(i*.618+Math.abs(s.roll)*.025)%1;
      const x=(i%2?1:-1)*(16*scale+w*(.09+(i%5)*.05))*(.6+phase);
      const y=h*(phase*.49-.24);
      const extent=pace*(s.boosted?.22:.11);
      ctx.globalAlpha=.44*pace*Math.sin(Math.PI*phase);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x*(1+extent),y+h*extent*.68);ctx.lineTo(x+2,y);ctx.fill();
    }
    ctx.restore();
  }
  // Distinct tarmac by environment; contrast is independent of the background colour.
  const asphalt=['#485764','#435772','#624e59','#7396ac','#393343','#272c4f',
    '#525262','#333356','#66516c','#465558','#394453','#41495c'];
  function race(s,night,motion,dt){
    const learner=s.level===0, pilot=s.level===1;
    const horizon=h*((w<h?.34:.285)-(learner?.06:pilot?.03:0)), base=h*(w<h?.73:.81);
    const scale=Math.min(w*.008,h*.009), back=84;
    const ground=night?'#284356':Karts.tracks[s.track].ground;

    if(heading===undefined) heading=s.angle;
    // Lead the bend slightly while travelling forward. Do not pan a stopped
    // kart or chase the racing line when reversing or looking away from it.
    let target=s.angle;
    if(s.speed>0 && (learner || pilot) && s.vx*Math.cos(s.angle)+s.vy*Math.sin(s.angle)>0){
      const n=Karts.nearest(s.x,s.y,s.points);
      const ahead=s.points[(n.index+3)%120];
      const turn=Math.atan2(ahead.y-n.y,ahead.x-n.x)-s.angle;
      if(Math.cos(turn)>.5)target+=Math.sin(turn)*(learner?.38:.22)*Math.min(1,s.speed/75);
    }
    const delta=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
    const tick=Math.min(dt,.4);
    const rate=learner?1.28:pilot?1.8:motion?2.1:1.9;
    heading+=Karts.clamp(delta*(1-Math.exp(-tick*(learner?3.8:pilot?4.6:motion?5.8:4.8))),-rate*tick,rate*tick);
    const cos=Math.cos(heading), sin=Math.sin(heading);
    const profile=budget.profile();
    const spatial=window.KartScenery?.(canvas,s,night,w,h,horizon,base,back*scale,cos,sin,profile);
    budget.update(canvas,spatial?'WebGL':'Canvas');
    panorama(s,night,horizon,ground,spatial);
    if(spatial)ctx.clearRect(0,0,w,h);
    else ctx.drawImage(sky,0,0,w,h);
    function camera(x,y){
      const dx=x-s.x,dy=y-s.y;
      return {side:dy*cos-dx*sin,depth:back+dx*cos+dy*sin};
    }
    function project(p){
      const k=back/p.depth;
      return {x:w/2+p.side*k*scale,y:horizon+(base-horizon-(p.height||0)*scale)*k,k:k*scale};
    }
    // Clip road polygons in camera space before dividing by depth.
    const near=back*(base-horizon)/(h-horizon+3);
    function patch(points,color){
      ctx.beginPath();let prev=points[points.length-1];
      for(const p of points){
        if((prev.depth<near)!==(p.depth<near)){
          const t=(near-prev.depth)/(p.depth-prev.depth);
          const height=prev.height ? prev.height*(1-t) : 0;
          const edge=project({side:prev.side+(p.side-prev.side)*t,depth:near,height:height+(p.height||0)*t});
          ctx.lineTo(edge.x,edge.y);
        }
        if(p.depth>=near){const q=project(p);ctx.lineTo(q.x,q.y);}
        prev=p;
      }
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    // Reuse the 120 rows rather than allocating a closure per point per frame.
    const rows=markers;
    for(const p of rows){
      const dx=p.x-s.x,dy=p.y-s.y;
      p.mid.side=dy*cos-dx*sin;p.mid.depth=back+dx*cos+dy*sin;
      p.side=p.ny*cos-p.nx*sin;p.depth=p.nx*cos+p.ny*sin;
    }
    const sections=[];
    for(let i=0;i<120;i++){
      const a=rows[i],b=rows[(i+1)%120],z=(a.mid.depth+b.mid.depth)/2;
      if(z<near-75 || z>780 || Math.abs(a.mid.side)>w*z/(2*scale*back)+110)continue;
      sections.push({a,b,z,i});
    }
    sections.sort((a,b)=>b.z-a.z);
    const curb=['#e14252','#009dad','#db5540','#3188d3','#f96b25','#d842d1','#a02d49','#8a58e6','#fc77b3','#d69626','#f09e23','#e93946'][s.track];
    for(const {a,b,i,z} of sections){
      // Overlap adjacent strips by a fraction of a pixel to prevent bright seams.
      function back(n){
        const p=a.at(n), q=b.at(n);
        return {side:p.side+(p.side-q.side)*.035,depth:p.depth+(p.depth-q.depth)*.035};
      }
      const band=(l,r,color)=>patch([back(l),back(r),b.at(r),b.at(l)],color);
      band(-65,65,night?'#514866':Karts.tracks[s.track].edge);
      band(-53,53,i%2?curb:'#fff6df');
      band(-46,46,'#203045');
      band(-45,45,asphalt[s.track]);
      band(-29,29,night?'#0b133955':'#08183621');
      // Raised edge studs and short rubber seams provide fixed distance references.
      if(z<220){
        for(const side of [-1,1]){
          const p=a.at(57*side);
          if(p.depth<near)continue;
          const q=project(p);
          ctx.fillStyle=night?'#a6ffff':'#24344d';
          ctx.fillRect(q.x-q.k,q.y-q.k,2*q.k,q.k);
        }
        if(i%3===0)band(23,23.6,'#15233844');
      }
      if(i%2===0) band(-.65,.65,'#ffffff61');
      if(i%10===5 && z<290){
        const arrow=(l,r)=>({side:a.at(l).side*(1-r)+b.at(l).side*r,depth:a.at(l).depth*(1-r)+b.at(l).depth*r});
        patch([arrow(-9,.1),arrow(0,.84),arrow(9,.1),arrow(9,.48),arrow(0,1.22),arrow(-9,.48)],'#ffdb61');
      }
      if((s.track===10&&i>=24&&i<32)||(s.track===7&&i>=50&&i<60))band(-33,33,i%2?'#ace9ef':'#dfff84');
      if(i===0){
        // A double checker strip is readable from either direction.
        for(let j=0;j<12;j++){
          const l=-45+j*7.5, r=l+7.5;
          const mid=n=>({side:(a.at(n).side+b.at(n).side)/2,depth:(a.at(n).depth+b.at(n).depth)/2});
          band(l,r,j%2?'#fff':'#172539');
          patch([a.at(l),a.at(r),mid(r),mid(l)],j%2?'#172539':'#fff');
        }
      }
    }
    if(!spatial){
      const fog=ctx.createLinearGradient(0,horizon,0,horizon+(base-horizon)*.36);
      fog.addColorStop(0,night?'#665881':'#e2eddc');fog.addColorStop(1,'#e2eddc00');
      ctx.fillStyle=fog;ctx.fillRect(0,horizon,w,(base-horizon)*.36);
    }
    if(motion && profile.effects)wake(s,scale,base);
    const items=[];
    function add(p,kind){
      const rel=camera(p.x,p.y);
      if(rel.depth<near || rel.depth>760)return;
      const q=project(rel);
      if(kind!=='finish' && (q.x< -50*q.k || q.x>w+50*q.k))return;
      items.push({p,kind,q});
    }
    // Compare the local tangent with the next bend. Pair roadside chevrons on its outside.
    for(const sign of signs)add(sign,'sign');
    add(markers[0],'finish');
    for(const p of scenery)add(p,'prop');
    for(const r of s.rivals)if(!r.finished)add(r,'kart');
    for(const star of s.pickups)if(!star.taken)add(star,'star');
    items.sort((a,b)=>a.q.y-b.q.y);add(s,'kart');
    for(const {p,kind,q} of items){
      // The local driver is the visual anchor: fade passing traffic behind the seat.
      if(kind==='kart' && p!==s && q.y>base+scale*15)continue;
      if(kind==='finish'){
        // Project each corner on the same cross-section as the finish stripe.
        // Clip before perspective division, like the road below.
        const at=(offset,height)=>({...rows[0].at(offset),height});
        const panel=(l,r,b,t,color)=>patch([at(l,b),at(r,b),at(r,t),at(l,t)],color);
        ctx.save();
        ctx.globalAlpha*=Karts.clamp((base-q.y)/(base-horizon)*3-.35,0,1);
        panel(-61,-56,0,42,'#162639');panel(56,61,0,42,'#162639');
        panel(-63,63,35,48,'#162639');
        for(let j=0;j<20;j++){
          const x=-60+j*6, top=46-(j%2)*5;
          panel(x,x+6,top-5,top,'#ecfffa');
        }
        panel(-63,63,47,49,curb);
        ctx.restore();
        continue;
      }
      ctx.save();ctx.translate(q.x,q.y);ctx.scale(q.k,q.k);
      if(kind==='sign' && Math.cos(heading-p.angle)>.4){
        ctx.scale(p.dir,1);
        ctx.fillStyle='#1a293c';ctx.fillRect(-1,-15,2,15);ctx.fillRect(-10,-23,20,13);
        ctx.fillStyle='#ffe066';ctx.fillRect(-9,-22,18,11);
        ctx.strokeStyle='#14263a';ctx.lineWidth=2.4;ctx.beginPath();
        for(const x of [-6,1]){ctx.moveTo(x,-20);ctx.lineTo(x+4,-16.5);ctx.lineTo(x,-13);}
        ctx.stroke();
      }
      if(kind==='prop')ctx.drawImage(props[p.variant],-30,-56,60,56);
      if(kind==='star'){
        ctx.beginPath();for(let j=0;j<10;j++){
          const theta=j*Math.PI/5-Math.PI/2,r=j%2?3:7;
          ctx.lineTo(Math.cos(theta)*r,Math.sin(theta)*r-9);
        }
        ctx.closePath();ctx.fillStyle='#ffdf49';ctx.fill();ctx.strokeStyle='#874407';ctx.lineWidth=.8;ctx.stroke();
      }
      if(kind==='kart'){
        if(p!==s && q.y>base)ctx.globalAlpha=Math.max(0,1-(q.y-base)/(scale*15));
        if(!rear.has(p.car))rear.set(p.car,bitmap(216,176,c=>KartArt.rear(c,p.car)));
        ctx.fillStyle='#07162577';ctx.beginPath();ctx.ellipse(0,-1,15,3,0,0,Math.PI*2);ctx.fill();
        if(p.jump)ctx.translate(0,-9*p.jump);
        // Slip moves the smoke, never the rigid kart, driver or tyres.
        if(p===s && motion && profile.effects && p.drifts && !p.jump){
          const drift=Karts.clamp(p.slip/230,-.15,.15);
          ctx.fillStyle='#eef6ff66';
          for(let i=0;i<8*profile.effects;i++){
            const t=(i*.37+p.time*2.5)%1;
            ctx.beginPath();ctx.arc((i%2?11:-11)+drift*t*60,t*13,1+3*t,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.drawImage(rear.get(p.car),-16,-26,32,26);
        tyres(p,motion);
        rearEffects(p,motion);
      }
      ctx.restore();
    }
    minimap(s);
  }
  function draw(s,active,night,motion,font,dt){
    if(!w)resize();
    if(active)budget.sample(dt);
    else budget.menu();
    const next=active?budget.profile().scale:1;
    if(next!==quality){quality=next;resize();}
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    if(active){race(s,night,motion,dt);return;}
    bake(s,night,font);
    const z=Math.max(w/1000,h/800);
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.15);ctx.scale(z,z);
    ctx.drawImage(world,-600,-480,1200,960);ctx.restore();
  }
  function reset(){heading=undefined;budget.startRace();}
  window.KartView={preview,draw,reset,resize(){resize();current='';sceneKey='';}};
})();
