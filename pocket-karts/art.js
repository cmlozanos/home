/* Mini Karts — original vector miniatures. All dimensions are in caller units. */
(function () {
  'use strict';
  const ink = '#10192e', white = '#fffdf1', tau = Math.PI * 2;

  function gradient(c, x, y, w, h, colors) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(c, x, y, w, h, color, angle) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, angle || 0, 0, tau);
    c.fillStyle = color;
    c.fill(p);
  }
  function shape(c, data, color, edge, width) {
    const p = new Path2D(data);
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width || 1;
      c.stroke(p);
    }
  }

  // Lacquer, deep shade, racing trim, nose and rear aerofoil profiles.
  const garage = [
    ['#ff3646','#970d36','#fff3b1','M-15-21 Q-15-29-7-28 Q0-25 7-28 Q15-29 15-21','M-17 21 Q0 25 17 21 L16 28 Q0 26-16 28Z'],
    ['#ffdb13','#c17200','#173d56','M-16-20 L-10-26 0-29 10-26 16-20','M-18 23 L-11 20 0 24 11 20 18 23 16 28 H-16Z'],
    ['#29df92','#03735e','#e0fffc','M-13-21 C-13-31 13-31 13-21','M-18 21 Q0 28 18 21 Q20 31 0 28 Q-20 31-18 21Z'],
    ['#3284ff','#1638a7','#7effff','M-17-21 L-13-28 -6-24 0-29 6-24 13-28 17-21','M-19 20 L-7 24 H7 L19 20 17 28 H-17Z'],
    ['#ff7620','#ab260b','#ffec55','M-16-21 L-15-25 -8-25 -5-29 H5 L8-25 15-25 16-21','M-18 21 H-5 V24 H5 V21 H18 V28 H-18Z'],
    ['#ab57ff','#5420ac','#ff98ed','M-16-21 Q-9-23-7-28 Q0-24 7-28 Q9-23 16-21','M-18 19 Q-8 26 0 22 Q8 26 18 19 L16 27 0 29-16 27Z'],
    ['#42475a','#0c1021','#48ffd9','M-15-21 L-13-29 -6-25 H6 L13-29 15-21','M-18 20 L-9 23 0 20 9 23 18 20 V27 L0 29-18 27Z'],
    ['#ffffff','#849bcc','#ff4858','M-15-21 L-7-25 Q0-33 7-25 L15-21','M-19 22 L-8 21 0 25 8 21 19 22 16 28 H-16Z']
  ];
  const liveries = [
    'M-6-22 L-2-21 0-24 2-21 6-22 3-18 H-3Z',
    'M-6-22 H-3 V-11 H-6Z M0-24 H2 V-12 H0Z',
    'M0-13 Q-9-14-7-22 Q1-21 0-13 M1-16 Q1-23 7-24 Q8-18 1-16',
    'M0-25 H6 L1-20 H5 L-5-11 -2-18 H-6Z',
    'M-6-13 Q-8-19-4-22 L-3-18 1-25 Q1-20 5-18 L6-22 Q9-15 4-13Z',
    'M0-25 L2-21 7-20 2-18 0-13-2-18-7-20-2-21Z',
    'M-9-22 L-2-19-3-16-7-18Z M9-22 L2-19 3-16 7-18Z',
    'M-7-14 L-3-22 1-20-3-13Z M0-13 L4-21 6-20 3-13Z'
  ];

  function kart(c, index) {
    const [paint, shade, trim, nose, wing] = garage[index];
    c.save();
    c.lineJoin = 'round';
    c.setLineDash([]);
    const coat = gradient(c, -14, 0, 28, 0, [shade, paint, paint, shade]);
    const rubber = gradient(c, 0, -7, 0, 14, ['#111626','#485061','#171c2c','#080c18']);
    oval(c, 0, 3, 20, 26, '#080d2266');
    box(c, -17, -15, 34, 4, ink);
    box(c, -17, 12, 34, 5, ink);
    for (const side of [-1, 1]) {
      for (const y of [-14, 14]) {
        const x = side * (y < 0 ? 16 : 16.5);
        c.save();
        c.translate(x, y);
        shape(c, 'M-5-6 Q-5-8-3-8 H3 Q5-8 5-6 V6 Q5 8 3 8 H-3 Q-5 8-5 6Z', rubber, ink, 1);
        for (const t of [-3, 2]) box(c, t, -7, 1, 14, '#070f21a6');
        box(c, -4, -5, 8, 1, '#ffffff47');
        box(c, side * 4 - .5, -3, 1, 6, trim);
        c.restore();
      }
      box(c, side * 7 - 2, 18, 4, 11, ink);
      box(c, side * 7 - 1.5, 27, 3, 2, '#9daabe');
    }
    shape(c, nose + ' L10-17 12-7 17-4 16 6 11 10 10 22 H-10 L-11 10-16 6-17-4-12-7-10-17Z', coat, ink, 1.6);
    shape(c, 'M-11-21 Q0-27 11-21 L7-12 H-7Z', paint);
    shape(c, liveries[index], trim);
    for (const side of [-1, 1]) {
      const x = side * 12;
      oval(c, x, -22, 2.4, 1.5, white, side * .42);
      box(c, x - 1.5, -4, 3, 10, trim);
      for (let i = 0; i < 3; i++) box(c, x - 2, i * 3 - 4, 4, 1.4, shade);
      box(c, side * 7 - 2, 17, 4, 3, '#ffb17d');
    }
    shape(c, wing, coat, ink, 1.6);
    box(c, -13, 25, 26, 1.5, trim);
    oval(c, 0, 3, 11, 14, ink);
    oval(c, 0, -8, 7, 4, '#50627b');
    oval(c, 0, -8, 5, 2.5, ink);
    for (const side of [-1, 1]) {
      oval(c, side * 8, -3, 3.2, 6, paint, -side * .25);
      oval(c, side * 7, -8, 2.7, 3, white);
    }
    // Domed helmet, wraparound smoked shield, specular reflections.
    oval(c, 0, 4, 10, 11, '#020714');
    oval(c, 0, 2, 9.4, 10, gradient(c, -5, -5, 10, 15, [white,paint,shade]));
    shape(c, 'M-3 0 H3 L2 11 H-2Z', trim);
    shape(c, 'M-9 1 Q-8-8 0-8 Q8-8 9 1 Q0-3-9 1Z', gradient(c, 0,-8,0,9,['#081328','#214e74','#63cfea']), ink, 1.2);
    shape(c, 'M-6-3 Q-4-6 0-6 M-7 4 L-5 7', null, '#ffffffcf', 1.6);
    c.restore();
  }

  // Ground light/shadow, runoff, curb, asphalt, accent illumination.
  const worlds = [
    ['#b6df74','#398967','#e6c685','#f35345','#485764','#fff171'],
    ['#68eee3','#117ba8','#fbe3a0','#00a6c9','#435772','#8efff2'],
    ['#ffc584','#b65444','#ed965e','#be3846','#624e59','#ffea7e'],
    ['#f4ffff','#8bb6dc','#bbdbec','#2475bf','#445875','#a9ffff'],
    ['#813633','#241e32','#a85a42','#ff5626','#393343','#ffaf37'],
    ['#493675','#121632','#554288','#e22f97','#272c4f','#4afcff'],
    ['#91b18c','#3c6470','#c8b095','#b83b64','#525262','#ffc960'],
    ['#38266c','#090f2c','#766fa0','#9368ed','#333356','#8afaff'],
    ['#ffdbcd','#db87b8','#f0b5cf','#f04082','#66516c','#fff284'],
    ['#62b456','#115452','#bdad63','#f8892b','#465558','#ccff86'],
    ['#85989b','#354458','#af9470','#e28517','#394453','#ffce44'],
    ['#89cf74','#297968','#71bcb1','#ed334e','#41495c','#fff16a']
  ];

  function palm(c) {
    oval(c, 0, 0, 6, 13, '#86532e');
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      shape(c,'M0 0 Q-9-17 2-31 L3-22 6-23 5-15 8-16 Q10-7 0 0', i % 2 ? '#147f63' : '#38ad63');
      shape(c,'M0 0 Q-5-12 2-31 Q-11-17 0 0','#a4db54');
    }
    oval(c, 0, 0, 4, 4, '#d2f77d');
  }
  function tree(c, snow) {
    for (let j = 0; j < 3; j++) {
      const r = 25 - j * 6, y = -j * 8;
      oval(c, 0, y + 5, r, r * .77, '#195253');
      oval(c, 0, y, r, r * .77, snow ? '#9ecee9' : '#378859');
      oval(c, -3, y - 4, r * .83, r * .56, snow ? '#f9ffff' : '#82cc4e');
    }
  }
  function mesa(c, lava) {
    for (let i = 0; i < 4; i++) {
      const r = 36 - i * 4;
      oval(c, 0, 7 - i * 6, r, r * .68, lava ? '#342638' : '#953f34');
      oval(c, -2, 4 - i * 6, r, r * .68, lava ? '#654052' : '#e97a47');
    }
    oval(c, -2,-15,22,14,lava ? '#ff5422' : '#ffbe79');
    oval(c, -5,-16,15,9,lava ? '#ffcb39' : '#ee995e');
    if (lava) shape(c,'M-10-14 Q-7-2 6 1 T5 22 L15 14 Q18 5 6-4 L0-15','#ff8326');
  }
  function tower(c, color, light, random) {
    const h = 18 + random() * 32;
    box(c,-21,-h,42,h + 15,'#191d42');
    box(c,7,-h,14,h + 15,'#302660');
    for (let y = 8; y > -h; y -= 7) {
      for (let x = -17; x < 18; x += 7) box(c,x,y,4,3,random() < .5 ? light : '#59438a');
    }
    box(c,-21,-h-12,42,24,color);
    box(c,-18,-h-9,36,18,'#322856');
    box(c,-12,-h-6,20,10,'#67518b');
    box(c,-12,-h-6,20,2,light);
  }
  function landmark(c, id, random, night) {
    const light = worlds[id][5];
    oval(c, 7, 13, 33, 21, '#10163042');
    switch (id) {
      case 0: // Flowering orchard
        tree(c, false);
        for (let i = 0; i < 9; i++) {
          const x = Math.cos(i * 2.4) * (6 + i * 1.7), y = Math.sin(i * 2.4) * (6 + i * 1.7) - 8;
          oval(c,x,y,4,4,i % 2 ? '#ff8c99' : white);
          oval(c,x,y,1.8,1.8,'#ffb032');
        }
        break;
      case 1: // Coral atoll
        oval(c,0,3,43,32,'#bcffff');
        oval(c,0,2,40,29,'#e4af60');
        oval(c,0,-2,40,28,'#ffecad');
        palm(c);
        break;
      case 2:
        mesa(c,false);
        shape(c,'M-21 12 V-12 M-21 3 Q-31 3-31-6 M-21-3 Q-14-3-14-9',null,'#296851',7);
        shape(c,'M-22 10 V-12',null,'#90cd69',2);
        oval(c,-21,-14,4,3,'#ff4863');
        break;
      case 3:
        tree(c,true);
        c.translate(24,12);
        c.scale(.62,.62);
        tree(c,true);
        break;
      case 4:
        mesa(c,true);
        break;
      case 5:
        tower(c,random() < .5 ? '#fa55be' : light,light,random);
        break;
      case 6: // Round keep, slate roof and pennant
        oval(c,0,8,25,18,'#54526a');
        box(c,-24,-22,48,30,gradient(c,-24,0,48,0,['#dad3bd','#a29fb0','#615e78']));
        oval(c,0,6,24,16,gradient(c,-24,0,48,0,['#dad3bd','#a29fb0','#615e78']));
        for (const x of [-14,0,14]) box(c,x, x ? -6 : -2,4,10,night ? light : ink);
        oval(c,0,-16,29,20,'#343251');
        shape(c,'M-29-18 L0-54 29-18 Q0 14-29-18','#584b9a');
        shape(c,'M-29-18 L0-54-8-6Z','#9a91dc');
        shape(c,'M0-51 V-67 L20-62 0-56','#ff4e65',ink);
        break;
      case 7: { // Ringed planets
        const color = random() < .5 ? '#fe966d' : '#8e7bfa';
        c.rotate(-.4);
        oval(c,0,0,46,12,'#9c9aff');
        oval(c,0,0,39,9,'#292454');
        oval(c,0,0,27,27,gradient(c,-8,-24,16,48,[white,color,'#342063']));
        shape(c,'M-44 0 C-42 16 42 16 44 0',null,'#ffdc9e',4);
        oval(c,-10,-13,7,4,'#ffffff59');
        break;
      }
      case 8: // Peppermint pinwheels
        shape(c,'M0 26 L0-6',null,white,8);
        oval(c,0,-7,26,26,'#b94481');
        c.translate(0,-12);
        oval(c,0,0,25,25,white);
        for (let i = 0; i < 7; i++) {
          c.rotate(tau / 7);
          shape(c,'M0 0 Q-3-19 13-21 Q18-18 20-14 Q4-14 0 0','#ff5482');
        }
        oval(c,-9,-13,9,4,'#ffffffaa',-.5);
        break;
      case 9:
        tree(c,false);
        c.translate(-10,-9);
        palm(c);
        break;
      case 10: // Riveted cooling plant
        box(c,-32,-9,64,34,'#3a4054');
        box(c,-32,-17,64,32,'#aabbc4');
        for (let x = -30; x < 30; x += 9) box(c,x,16,5,6,light);
        for (const x of [-15,14]) {
          box(c,x-11,-33,22,33,gradient(c,x-11,0,22,0,['#536579','#edf2ee','#647381']));
          box(c,x-11,-22,22,7,'#fb6d39');
          oval(c,x,-33,11,7,white);
          oval(c,x,-33,8,5,ink);
        }
        break;
      case 11: // Covered grandstand
        box(c,-40,-16,80,46,'#202e49');
        for (let j = 0; j < 4; j++) {
          box(c,-40,j*8-9,80,2,'#657a96');
          for (let k = 0; k < 11; k++) oval(c,k*7-35,j*8-6,2.8,3,[white,'#f84b52','#47c9fc',light][Math.floor(random()*4)]);
        }
        box(c,-43,-33,86,23,'#c32c48');
        for (let j = 0; j < 6; j++) box(c,j*14-42,-33,13,18,j%2 ? white : '#ff4a54');
        break;
    }
  }

  // Smaller silhouettes break up the skyline without obscuring the road.
  function accent(c, id, random) {
    const light = worlds[id][5];
    if (id === 1) {
      c.rotate(random()*tau);
      oval(c,3,4,10,23,'#06335940');
      shape(c,'M0-24 Q17 0 7 18 H-7 Q-17 0 0-24',white,'#0b6f8d',2);
      shape(c,'M0-17 Q12 0 5 14 H-5 Q-12 0 0-17','#ef7750');
      box(c,-8,-2,16,4,'#ffc968');
    } else if (id === 5 || id === 10 || id === 11) {
      for (let i = -1; i <= 1; i++) {
        const x = i*17;
        oval(c,x,4,9,9,ink);
        oval(c,x,0,9,9,i ? '#435169' : light);
        oval(c,x,-1,5,5,ink);
      }
    } else if (id === 0 || id === 8 || id === 9 || id === 6) {
      for (let j = 0; j < 5; j++) {
        const x = random()*38-19, y = random()*32-16;
        oval(c,x,y+3,9,6,id === 8 ? '#b94880' : '#237154');
        oval(c,x-4,y,6,4,id === 8 ? '#fff1fa' : '#95d644',-.6);
        oval(c,x+4,y,6,4,id === 8 ? '#ffa6df' : '#6dbf45',.6);
        oval(c,x,y-3,4,4,j%2 ? '#ff7091' : light);
      }
    } else {
      const top = ['#f69a5b','#f6ffff','#775366','#9392bb'][id === 7 ? 3 : id-2];
      for (let k = 0; k < 3; k++) {
        c.translate(random()*28-14,random()*19-10);
        c.scale(.8,.8);
        shape(c,'M-24 3 L-15-12 4-21 18-9 24 10 7 19-15 15Z','#1d203882');
        shape(c,'M-24 3 L-15-12 4-21 18-9 11 5-14 9Z',top);
        shape(c,'M-24 3 L-15-12 4-21-4-2Z','#ffffff66');
        shape(c,'M-4-2 L4-21 18-9 11 5Z','#18204430');
      }
    }
  }

  function landscape(c, id, random, night, path) {
    const [sun, shadow, , , , light] = worlds[id];
    box(c,-600,-480,1200,960,gradient(c,-350,-480,700,960,[sun,shadow]));
    // Terrain contours, caustics, ice fields or paved city blocks.
    for (let i = 0; i < 100; i++) {
      const x = random()*1200-600, y = random()*960-480;
      const r = 25+random()*92;
      if (id === 5 || id === 10 || id === 11) {
        box(c, Math.floor(x/100)*100,Math.floor(y/80)*80,96,76,'#10183021');
      } else {
        oval(c,x,y,r,r*.61,'#1015300c',-.32);
        oval(c,x-4,y-7,r*.95,r*.56,'#ffffff12',-.32);
      }
    }
    for (let i = 0; i < 1100; i++) {
      const x = random()*1200-600, y = random()*960-480;
      if (id === 1 || id === 3) {
        oval(c,x,y,3+random()*12,1.4,'#ffffff73',-.1);
      } else if (id === 7 || id === 4) {
        const size = random()*2;
        oval(c,x,y,size,size,light);
        if (i%26 === 0) {
          oval(c,x,y,6,1,white);
          oval(c,x,y,1,6,white);
        }
      } else {
        oval(c,x,y,2+random()*3,1.8,i%2 ? '#ffffff38' : '#12192d26',-.8);
      }
    }
    // Test clearance in world space: isPointInStroke takes device coordinates.
    const transform = c.getTransform();
    c.save();
    c.setTransform(1,0,0,1,0,0);
    for (let row = -5; row <= 5; row++) {
      for (let col = -6; col <= 6; col++) {
        const x = col*100 + random()*44-22, y = row*92 + random()*38-19;
        const size = .52+random()*.75;
        c.lineWidth = 2*(64+size*(id === 6 || id === 5 ? 70 : 46));
        if (c.isPointInStroke(path,x,y) || random() < .17) continue;
        c.save();
        c.setTransform(transform);
        c.translate(x,y);
        c.scale(size,size);
        if (random() < .42) accent(c,id,random);
        else landmark(c,id,random,night);
        c.restore();
      }
    }
    c.restore();
    const vignette = c.createRadialGradient(0,0,210,0,0,750);
    vignette.addColorStop(0,night ? '#09143955' : '#09254500');
    vignette.addColorStop(1,night ? '#060e30cc' : '#10284361');
    box(c,-600,-480,1200,960,vignette);
  }

  function track(c, index, points, night) {
    const [, , sand, curb, road, light] = worlds[index];
    let seed = 21937 + index;
    function random() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    c.save();
    const bounds = new Path2D();
    bounds.rect(-600,-480,1200,960);
    c.clip(bounds);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.setLineDash([]);
    const path = new Path2D();
    path.moveTo(points[0].x,points[0].y);
    for (let i = 1; i < points.length; i++) path.lineTo(points[i].x,points[i].y);
    path.closePath();
    landscape(c,index,random,night,path);

    function band(width, color, dash) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.setLineDash(dash || []);
      c.stroke(path);
    }
    // Extruded barrier, two-tone safety rail, gravel and inset rumble strips.
    c.save();
    c.translate(3,8);
    band(140,'#10132740');
    band(132,'#15193199');
    c.restore();
    if (night) {
      c.save();
      c.globalAlpha *= .1;
      for (const w of [166,150,142]) band(w,light);
      c.restore();
    }
    band(136,ink);
    band(132,night ? light : '#e5f2ed');
    c.lineCap = 'butt';
    band(132,'#34455a',[5,41]);
    band(127,'#313950');
    band(124,sand);
    band(120,'#161b3226');
    band(114,sand);
    band(100,'#161b3245');
    band(96,curb);
    band(96,white,[14,14]);
    band(90,'#12152c29');
    band(82,ink);
    band(78,road);
    band(74,'#ffffff0e');
    band(58,'#0a102018');
    band(38,'#ffffff09');
    band(22,'#ffffff08');
    if (night) band(124,'#080f293d');
    // Subtle aggregate follows the supplied polyline, not a fitted curve.
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i+1)%points.length];
      const dx = b.x-a.x, dy = b.y-a.y, len = Math.hypot(dx,dy);
      if (!len) continue;
      c.save();
      c.translate(a.x,a.y);
      c.rotate(Math.atan2(dy,dx));
      for (let j = 0; j < len*2; j++) {
        box(c,random()*len,random()*72-36,1.8,.85,j%2 ? '#ffffff16' : '#080e251e');
        oval(c,random()*len,(j%2 ? -1 : 1)*(50+random()*9),1.2,.8,'#43233335');
      }
      c.restore();
    }
    band(2,night ? '#d8ebff7a' : '#fffae578',[15,18]);
    // Checkerboard normal to the first segment.
    const start = points[0], next = points[1];
    c.translate(start.x,start.y);
    c.rotate(Math.atan2(next.y-start.y,next.x-start.x));
    box(c,-7.5,-39,15,78,ink);
    for (let row = 0; row < 12; row++) box(c,row%2 ? 0 : -6.5,row*6.5-39,6.5,6.5,white);
    c.restore();
  }

  // Rear elevation: the tyre contact patches share the caller's baseline.
  // Shared mount points in rear artwork units, relative to the rear axle.
  const exhausts = garage.map((_,i) => ({xs:i%2 ? [-8,8] : [0], y:-10, radius:i%2 ? 4.7 : 6}));
  const lamp = new Path2D('M11-23 L24-25 23-20 15-18Z');
  function lights(c, color) {
    c.save();
    c.fillStyle=color;
    c.fill(lamp);
    c.scale(-1,1);
    c.fill(lamp);
    c.restore();
  }
  function rear(c, index) {
    const [paint, shade, trim, , wing] = garage[index];
    const metal = gradient(c,0,-24,0,16,['#536685','#e3faff','#48536a','#19233b']);
    const enamel = gradient(c,-27,-30,54,8,[shade,paint,paint,shade]);
    const tyre = gradient(c,0,-35,0,34,['#090e19','#343e51','#232d3e','#354052','#0a101d']);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.setLineDash([]);
    box(c,-36,-19,72,9,ink);
    box(c,-36,-17,72,3,metal);
    shape(c,'M-33-31 L-23-42 Q0-52 23-42 L33-31 25-8 H-25Z',enamel,ink,2);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      // Gloves, sleeves, shoulder piping and exposed suspension.
      oval(c,25,-39,6,6,ink);
      oval(c,25,-40,4.5,4,white);
      shape(c,'M9-45 Q18-50 25-35 L19-29 8-34Z',paint,ink,2);
      shape(c,'M15-44 L21-36',null,trim,3);
      shape(c,'M14-5 L32-30 M15-25 L32-6',null,ink,5);
      shape(c,'M14-5 L32-30 M15-25 L32-6',null,metal,2);
      c.save();c.translate(23,-15);c.rotate(.35);
      box(c,-1.5,-10,3,20,'#b6d4dc');
      for(let j=0;j<5;j++)box(c,-3,-7+j*3,6,1.6,trim);
      c.restore();
      shape(c,'M27-27 Q28-35 34-35 H42 Q48-35 49-26 V-8 Q49-1 44-1 H31 Q26-1 26-8Z',tyre,'#080d1b',2);
      for(const x of [32,41]){
        box(c,x,-33,1.6,31,'#0d1325');box(c,x+1.6,-32,.6,26,'#8592a5');
      }
      shape(c,'M29-28 Q30-33 35-33 H41 Q46-33 47-28',null,'#8997aa',1.3);
      c.restore();
    }
    // Helmet seen from behind: padded collar, shell, air vents and team crest.
    oval(c,0,-44,18,7,ink);
    const shell = c.createRadialGradient(-7,-72,2,0,-62,20);
    [white,paint,shade].forEach((color,i) => shell.addColorStop(i/2,color));
    shape(c,'M-17-52 C-22-71-13-79 0-79 C13-79 22-71 17-52 Q0-43-17-52Z',shell,ink,2);
    shape(c,'M-16-56 Q0-50 16-56',null,trim,2.5);
    shape(c,'M-13-67 Q-11-73-6-74',null,'#ffffffbb',2);
    shape(c,'M-13-60 L-9-59 M13-60 L9-59',null,ink,2);
    c.save();
    c.translate(0,-43);
    c.scale(1.12,1.12);
    shape(c,liveries[index],trim,shade,.65);
    c.restore();
    shape(c,'M-19-38 L-15-44 Q0-39 15-44 L19-38 14-21 H-14Z','#26324a',ink,2);
    for (const x of [-13,9]) box(c,x,-42,4,18,trim);
    // Vented engine cover, diffuser fins and recessed LED housings.
    shape(c,'M-27-26 L-13-28 H13 L27-26 22-14 16-7 H-16 L-22-14Z',enamel,ink,2);
    shape(c,'M-18-14 H18 L21-5 13-2 H-13 L-21-5Z','#101827',ink,1.5);
    for(const x of [-17,-13,-3,3,13,17])box(c,x-1,-10,1.5,7,'#546479');
    shape(c,'M-11-25 H11 L8-15 H-8Z',ink);
    for(let i=0;i<3;i++)box(c,-9+i,-24+i*3,18-2*i,1.3,'#8496aa');
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      box(c,15,-34,3,9,metal);
      shape(c,'M9-24 L26-27 24-18 14-16Z','#310d26',ink,1);
      shape(c,'M16-14 L23-16 20-10Z',trim);
      c.restore();
    }
    lights(c,'#c22040');
    const {xs,y,radius:r}=exhausts[index];
    for(const x of xs){
      const rim=gradient(c,x-r,y-r,2*r,2*r,['#445475','#f2fcff','#889bb6','#314365','#a9c6ce']);
      oval(c,x,y,r+1,r+1,ink);
      oval(c,x,y,r,r,rim);
      oval(c,x,y,r-1.6,r-1.6,'#080d18');
      oval(c,x,y+.8,r-2.4,r-2.6,'#243147');
      oval(c,x,y,r-2.6,r-2.6,'#050811');
    }
    // Keep each model's wing silhouette and inset the team stripe into its face.
    c.translate(0,-63);
    c.scale(2.22,1.25);
    shape(c,wing,gradient(c,0,20,0,9,[white,paint,shade]),ink,1.3);
    c.save();c.clip(new Path2D(wing));
    box(c,-18,24.8,36,1.3,trim);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      shape(c,'M9 21 L12 29 M12 21 L15 29',null,trim,1.1);
      c.restore();
    }
    c.restore();
    for(const x of [-17,17]){
      box(c,x-1.2,20,2.4,10,ink);
      box(c,x-.65,21,1.3,7,paint);
    }
    c.restore();
  }

  // Upright scenery is independent of camera motion and draw order.
  function prop(c, index, variant, night) {
    let seed = (index+1)*1987 + variant*7919;
    function random() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const light = worlds[index][5];
    const wood = gradient(c,-7,0,14,0,['#603743','#d69950','#784132']);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.setLineDash([]);
    c.scale(variant === 1 ? -.92 : 1,1-variant*.04);
    c.save();
    if (index === 0 || index === 3 || index === 9 || index === 1) {
      shape(c,'M-10 0 L-5-41 H6 L10 0Z',wood);
      shape(c,'M0-17 L-19-34 M1-23 L18-39',null,'#895036',6);
      if (index === 1 || index === 9) {
        if (index === 9) {
          c.save();
          c.translate(0,-26);
          c.scale(1.4,1);
          tree(c,false);
          c.restore();
        }
        c.translate(0,-52);
        c.scale(1.29,.85);
        c.rotate(random()*.7);
        palm(c);
        for (const x of [-6,2,9]) oval(c,x,10+random()*5,5,6,index === 1 ? '#ac5f32' : '#ff9046');
      } else {
        c.translate(0,-40);
        c.scale(1.55,1.45);
        tree(c,index === 3);
        for (let j = 0; j < 14; j++) {
          const y = random()*32-20, x = (random()-.5)*(34+y*.45);
          oval(c,x,y,2.5,2.5,index === 3 ? white : '#ff8294');
          oval(c,x-.5,y-.5,1,1,light);
        }
      }
    } else if (index === 2 || index === 4) {
      c.scale(1.04,1.28);
      c.translate(0,-31.48);
      mesa(c,index === 4);
      if (index === 2) {
        shape(c,'M-24 28 V-10 M-24 8 Q-34 8-34-1 M-24 1 Q-15 1-15-5',null,'#217458',7);
        oval(c,-24,-11,4,3,'#ff628a');
      } else {
        for (let i = 0; i < 9; i++) oval(c,random()*28-14,-17-random()*10,1.5,2,light);
      }
    } else if (index === 5) {
      c.translate(0,-15);
      for (const x of [-22,22,0]) {
        c.save();
        c.translate(x,0);
        c.scale(.85,1);
        tower(c,x ? '#ff52cb' : light,night ? light : '#88aadd',random);
        c.restore();
      }
    } else if (index === 7) {
      shape(c,'M-13 0 L-7-23 H7 L13 0Z','#6669a1');
      oval(c,0,-9,10,3,light);
      c.translate(0,-47);
      c.rotate(-.25-random()*.4);
      oval(c,0,0,41,12,'#e4c3fc');
      oval(c,0,0,36,9,'#34245c');
      oval(c,0,0,27,27,gradient(c,-8,-24,16,48,[white,variant === 1 ? '#fe966d' : '#8e7bfa','#342063']));
      shape(c,'M-39 0 C-37 15 37 15 39 0',null,'#ffdc9e',4);
    } else {
      // Crop the aerial base at the foot of the building or candy stick.
      const clip = new Path2D();
      clip.rect(-40,-80,80,80);
      c.clip(clip);
      if (index === 8) {
        box(c,-4,-44,8,44,white);
        c.translate(0,-48);
        c.scale(1.45,1.45);
        c.rotate(random());
        oval(c,0,0,21,21,white);
        for (let i = 0; i < 7; i++) {
          c.rotate(tau/7);
          shape(c,'M0 0 Q-3-16 11-18 Q16-14 17-12 Q4-12 0 0','#ff5482');
        }
      } else {
        const [floor,sx,sy] = ({6:[24,1.12,.86],10:[25,1.17,1.23],11:[30,.92,1.26]})[index];
        c.scale(sx,sy);
        c.translate(0,-floor);
        if (index === 6 || index === 10) {
          const silhouette = new Path2D();
          if (index === 6) {
            silhouette.rect(-40,-70,80,74);
            silhouette.rect(-24,0,48,8);
            silhouette.ellipse(0,8,25,16,0,0,tau);
          } else silhouette.rect(-32,-50,64,75);
          c.clip(silhouette);
        }
        landmark(c,index,random,night);
      }
    }
    c.restore();
    if (night) {
      c.globalAlpha *= .85;
      for (let i = 0; i < 4; i++) {
        const x = random()*50-25, y = -38-random()*18;
        oval(c,x,y,3,3,light+'44');
        oval(c,x,y,1.3,1.3,light);
      }
    }
    c.restore();
  }

  window.KartArt = { kart, track, rear, prop, exhausts, lights };
})();
