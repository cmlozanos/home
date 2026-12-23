/* Heading-based movement derives from Gaetz/js-Racing (MIT),
 * Copyright (c) 2017 Gaëtan Blaise-Cazalet. See THIRD_PARTY.md.
 * Continuous-time grip, boundaries, ordered checkpoints and courses are original. */
(function (root) {
  'use strict';
  var tracks = [
    { name: 'Jardín', icon: '🌳', ground: '#417d65', edge: '#e5dcb0', road: '#748485' },
    { name: 'Laguna', icon: '🏝', ground: '#73c5cd', edge: '#f4dfac', road: '#748999' },
    { name: 'Dulce cañón', icon: '🌵', ground: '#c59169', edge: '#ffe1a3', road: '#847e89' },
    { name: 'Montaña nevada', icon: '🏔️', ground: '#b9def2', edge: '#effaff', road: '#7898ab' },
    { name: 'Volcán', icon: '🌋', ground: '#783e39', edge: '#ffab56', road: '#665967' },
    { name: 'Ciudad neón', icon: '🌃', ground: '#312961', edge: '#51f3de', road: '#595780' },
    { name: 'Castillo', icon: '🏰', ground: '#63785e', edge: '#efe0bc', road: '#837987' },
    { name: 'Espacio', icon: '🪐', ground: '#202344', edge: '#bda0ff', road: '#535885' },
    { name: 'Dulcelandia', icon: '🍭', ground: '#d98aaa', edge: '#ffefbf', road: '#997498' },
    { name: 'Selva', icon: '🌴', ground: '#20694f', edge: '#cce379', road: '#707d73' },
    { name: 'Fábrica', icon: '🏭', ground: '#495865', edge: '#ffc346', road: '#74747a' },
    { name: 'Gran Premio', icon: '🏁', ground: '#348354', edge: '#fff5dd', road: '#545c67' }
  ];
  var cars = [
    { name: 'Fresa', color: '#ff776d', speed: 153, grip: 9 },
    { name: 'Limón', color: '#ffe078', speed: 172, grip: 6.5 },
    { name: 'Menta', color: '#65e2c7', speed: 141, grip: 13 },
    { name: 'Tormenta', color: '#549aff', speed: 162, grip: 8 },
    { name: 'Volcán', color: '#ff9138', speed: 176, grip: 6 },
    { name: 'Nebulosa', color: '#b997ff', speed: 148, grip: 11 },
    { name: 'Pantera', color: '#494060', speed: 168, grip: 7 },
    { name: 'Cometa', color: '#ffffff', speed: 157, grip: 8.5 }
  ];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // Clockwise control polygons, starting on the home straight. Collinear
  // triples give breathing room; alternating offsets introduce gentle esses.
  const routes = [
    [[9,0],[9,5],[6,6],[0,6],[-7,6],[-9,3],[-9,-4],[-5,-6],[1,-5],[7,-6],[9,-4]],
    [[9,0],[9,5],[4,7],[0,3],[-4,4],[-8,7],[-10,1],[-8,-5],[-2,-6],[5,-6],[9,-4]],
    [[9,0],[9,6],[3,6],[-1,3],[-8,4],[-10,0],[-7,-6],[-3,-7],[2,-3],[7,-6],[9,-4]],
    [[9,0],[9,6],[3,7],[-1,4],[-5,7],[-10,4],[-6,-1],[-10,-5],[-4,-7],[3,-6],[9,-4]],
    [[9,0],[9,5],[5,7],[0,5],[-6,7],[-10,3],[-5,0],[-9,-4],[-5,-7],[1,-4],[6,-7],[9,-4]],
    [[9,0],[9,6],[3,6],[2,1],[-3,2],[-4,6],[-10,6],[-10,-6],[-3,-6],[4,-6],[9,-6]],
    [[9,0],[9,7],[2,7],[0,3],[-3,3],[-5,7],[-10,5],[-10,-5],[-4,-7],[-2,-3],[3,-3],[5,-7],[9,-5]],
    [[9,0],[9,5],[4,7],[-2,3],[-7,7],[-11,2],[-6,-2],[-5,-7],[1,-6],[3,-1],[7,-6],[9,-4]],
    [[9,0],[9,5],[5,7],[1,2],[-3,7],[-9,5],[-6,0],[-10,-4],[-5,-7],[0,-3],[5,-7],[9,-5]],
    [[9,0],[9,5],[4,7],[1,4],[-2,7],[-8,7],[-9,3],[-4,0],[-10,-4],[-6,-7],[0,-4],[6,-7],[9,-5]],
    [[9,0],[9,6],[1,6],[-1,1],[-6,2],[-6,7],[-11,5],[-11,-5],[-5,-6],[0,-6],[2,-2],[6,-3],[9,-4]],
    [[9,0],[9,6],[3,7],[0,3],[-4,7],[-10,6],[-10,1],[-4,0],[-5,-3],[-8,-7],[-2,-8],[2,-4],[7,-7],[9,-4]]
  ];
  function course(track) {
    // Periodic cubic B-spline: continuous position, tangent and curvature
    // across every join, including the finish. Resample by arc length so the
    // same look-ahead and twelve checkpoints work on every layout.
    const route=routes[track], count=route.length, samples=[];
    let length=0;
    for(let i=0;i<=count*32;i++) {
      const j=Math.floor(i/32), t=i%32/32, u=1-t;
      const weights=[u*u*u,4-6*t*t+3*t*t*t,4-6*u*u+3*u*u*u,t*t*t];
      let x=0,y=0;
      for(let k=0;k<4;k++) {
        const point=route[(j+k+count-1)%count];
        x+=point[0]*weights[k]/6;y+=point[1]*weights[k]/6;
      }
      if(i)length+=Math.hypot(x-samples[i-1].x,y-samples[i-1].y);
      samples.push({x,y,length});
    }
    const points=[], scale=(4550+track*20)/length;
    let next=1;
    for(let i=0;i<120;i++) {
      const distance=i*length/120;
      while(samples[next].length<distance)next++;
      const a=samples[next-1],b=samples[next],f=(distance-a.length)/(b.length-a.length);
      points.push({x:(a.x+f*(b.x-a.x))*scale,y:(a.y+f*(b.y-a.y))*scale});
    }
    return points;
  }
  function nearest(x, y, points) {
    var best = { distance: Infinity, x: 0, y: 0, index: 0 };
    for (var i = 0; i < points.length; i++) {
      var a = points[i], b = points[(i + 1) % points.length], dx = b.x - a.x, dy = b.y - a.y;
      var t = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var px = a.x + dx*t, py = a.y + dy*t, d = (x-px)*(x-px) + (y-py)*(y-py);
      if (d < best.distance) { best.distance = d; best.x = px; best.y = py; best.index = i; }
    }
    best.distance = Math.sqrt(best.distance);
    return best;
  }
  // Distances use the same world units as the course; roll is in radians.
  var wheelbase = 24, wheelRadius = 5, maxLock = .52;
  function make(t, c) { var p = course(t); return { track: t, car: c, points: p, x: p[0].x, y: p[0].y, angle: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x), vx: 0, vy: 0, speed: 0, steering: 0, roll: 0, slip: 0, braking: false, laps: 0, next: 1, gates: 0, time: 0, finished: false, offroad: false, hits: 0, hitCooldown: 0 }; }
  function steering(input) {
    return clamp(input.steer || (input.right ? 1 : 0) - (input.left ? 1 : 0), -1, 1);
  }
  function step(s, input, dt, limit) {
    if (s.finished || dt <= 0) return;
    var c = cars[s.car], throttle = input.throttle || input.assist;
    s.time += dt; s.hitCooldown = Math.max(0, s.hitCooldown - dt);
    var x = s.x, y = s.y, cos = Math.cos(s.angle), sin = Math.sin(s.angle);
    var forward = s.vx*cos + s.vy*sin, lateral = s.vy*cos - s.vx*sin;
    var top = limit === undefined ? c.speed * (input.assist ? .88 : 1) : limit;
    var engine = s.boosted ? 205 : s.car === 3 ? 137 : 112;
    if(s.level===0)engine*=.52+.26*clamp(s.speed/90,0,1);
    if(s.level===2)engine*=1.1;
    // Brake to zero before engaging the opposite gear. A falling speed limit
    // dissipates momentum progressively, including on turbo and draft exit.
    s.braking = input.brake ? forward > 0 : (!!throttle && forward < 0) || forward > top + 1;
    if (input.brake) {
      forward = forward > 0 ? Math.max(0, forward-220*dt) : Math.max(-45, forward-85*dt);
    } else if (forward > top) {
      forward = Math.max(top, forward-(s.level === 0 && top < 136 ? 110 : 70)*dt);
    } else if (throttle) {
      forward = forward < 0 ? Math.min(0, forward+180*dt) : Math.min(top, forward+engine*dt);
    } else {
      forward = Math.sign(forward)*Math.max(0, Math.abs(forward)-30*dt);
    }
    forward *= Math.exp(-.10*dt);

    // Bicycle yaw is signed by travel direction. Limit centripetal acceleration
    // and rotate the old velocity into the new body frame before tyre relaxation.
    s.steering += clamp(steering(input)-s.steering, -10*dt, 10*dt);
    var surface = s.offroad ? .72 : s.track === 3 ? .8 : 1;
    var grip = 1.65*c.grip*surface;
    var lock = s.steering*maxLock*(s.drifts ? (s.car === 6 ? 1.24 : 1.12) : 1);
    var yaw = forward*Math.tan(lock)/wheelbase;
    var yawLimit = (310 + 9*c.grip)*surface/Math.max(1, Math.abs(forward));
    var turn = clamp(yaw, -yawLimit, yawLimit)*dt;
    s.angle += turn;
    var along = forward*Math.cos(turn) + lateral*Math.sin(turn);
    lateral = (lateral*Math.cos(turn) - forward*Math.sin(turn))*Math.exp(-grip*(s.drifts ? .43 : 1)*dt);
    cos = Math.cos(s.angle); sin = Math.sin(s.angle);
    s.vx = cos*along - sin*lateral;
    s.vy = sin*along + cos*lateral;
    s.x += s.vx * dt; s.y += s.vy * dt;
    var n = nearest(s.x, s.y, s.points); s.offroad = n.distance > 45;
    if (s.offroad) {
      var drag = Math.exp(-(s.car === 4 ? 1.05 : s.mode && s.track === 9 ? 2.2 : 1.5) * dt);
      s.vx *= drag; s.vy *= drag;
    }
    if (n.distance > 62) {
      var nx = (s.x - n.x)/n.distance, ny = (s.y - n.y)/n.distance;
      s.x = n.x + nx*62; s.y = n.y + ny*62;
      var outward = s.vx*nx + s.vy*ny;
      if (outward > 0) {
        s.vx -= outward*nx*1.2; s.vy -= outward*ny*1.2;
        // A powered front tyre against the rail slides along it. No motor
        // torque or wheel deflection means no extra motion or rotation.
        if (throttle && !input.brake && cos*nx + sin*ny > 0) {
          var push = s.steering*Math.min(outward, engine*dt);
          s.vx -= ny*push; s.vy += nx*push;
          s.angle += push/wheelbase;
          cos = Math.cos(s.angle); sin = Math.sin(s.angle);
        }
      }
      if (!s.hitCooldown) { s.hits++; s.hitCooldown = 1; }
    }
    s.slip = s.vy*cos - s.vx*sin || 0;
    s.roll += ((s.x-x)*cos + (s.y-y)*sin)/wheelRadius;
    var target = s.points[s.next * 10];
    var afterTarget = s.points[(s.next * 10 + 1) % 120], tx = afterTarget.x - target.x, ty = afterTarget.y - target.y;
    // Cross the checkpoint plane, not a circle that ends the lap before the arch.
    var before=(x-target.x)*tx+(y-target.y)*ty;
    var after=(s.x-target.x)*tx+(s.y-target.y)*ty;
    if (before < 0 && after >= 0 && Math.hypot(s.x-target.x,s.y-target.y)<65) { s.gates++; if (s.next === 0) s.laps++; s.next = (s.next + 1) % 12; }
    s.speed = Math.hypot(s.vx, s.vy);
    if (s.laps >= 2 && s.mode !== 'free') s.finished = true;
  }
  const learnerTimeout = 8;
  function race(t, c, level, mode) {
    var s = make(t, c);
    s.mode = mode; s.level = level; s.rivals = []; s.rank = 1;
    s.turbo = 1; s.boosted = false; s.drafting = false;
    s.driftScore = 0; s.drifts = false; s.jump = 0;
    s.stars = 0; s.pickups = []; s.idle = 0;
    if (mode === 'stars') {
      for (var k = 5; k < 120; k += 10) {
        s.pickups.push({ x: s.points[k].x, y: s.points[k].y, taken: false });
      }
    }
    if (mode === 'quick' || mode === 'cup') {
      // Give the first circuits more room for mistakes, then build up to the Grand Prix.
      var fieldPace = level === 0 ? 84 + 12*t/(tracks.length-1) : level === 1 ? 126 : 154;
      for (var i = 0; i < 5; i++) {
        var r = make(t, (c + i + 1) % cars.length);
        r.points = s.points;
        r.lane = i % 2 ? -23 : 23;
        r.position = -1 - 1.3 * Math.floor(i / 2);
        r.pace = fieldPace - i*(level===0?2:4) + (cars[r.car].speed - 155)*.15;
        placeRival(r); s.rivals.push(r);
      }
    }
    return s;
  }
  // Fractional centreline samples, with separate racing lines and staggered starts.
  function placeRival(r) {
    var i = Math.floor(r.position), f = r.position - i;
    var a = r.points[(i+120)%120], b = r.points[(i+121)%120];
    // Interpolate the lane normal too, so changing segments cannot jerk the wheels.
    var prev = r.points[(i+119)%120], next = r.points[(i+122)%120];
    r.angle = Math.atan2((1-f)*(b.y-prev.y) + f*(next.y-a.y),
                         (1-f)*(b.x-prev.x) + f*(next.x-a.x));
    r.x = a.x + f*(b.x-a.x) - r.lane*Math.sin(r.angle);
    r.y = a.y + f*(b.y-a.y) + r.lane*Math.cos(r.angle);
    r.vx = r.speed*Math.cos(r.angle); r.vy = r.speed*Math.sin(r.angle);
  }
  function rivalStep(r, dt) {
    if (r.finished) return;
    r.time += dt;
    var i = Math.floor(r.position), a = r.points[(i+120)%120], b = r.points[(i+121)%120];
    var ahead = r.points[(i+123)%120];
    var bend = Math.sin(Math.atan2(ahead.y-b.y, ahead.x-b.x)-r.angle);
    var x = r.x, y = r.y, desired = r.pace*(1 - .17*Math.abs(bend));
    r.braking = r.speed > desired;
    r.speed += clamp(desired-r.speed, -220*dt, 102*dt);
    r.steering = clamp(Math.atan(2*wheelbase*bend/Math.hypot(ahead.x-a.x,ahead.y-a.y))/maxLock,-1,1);
    r.position += dt*r.speed / Math.hypot(b.x-a.x, b.y-a.y);
    placeRival(r);
    r.roll += ((r.x-x)*Math.cos(r.angle) + (r.y-y)*Math.sin(r.angle))/wheelRadius;
    if (r.position >= (r.gates+1)*10) {
      r.gates++; r.next = (r.next+1)%12;
      r.laps = Math.floor(r.gates/12);
      r.finished = r.laps === 2;
    }
  }
  function traffic(s, dt) {
    var cos = Math.cos(s.angle), sin = Math.sin(s.angle);
    s.drafting = false;
    for (var i = 0; i < s.rivals.length; i++) {
      var r = s.rivals[i];
      rivalStep(r, dt);
      if (r.finished) continue;
      var dx = r.x-s.x, dy = r.y-s.y, front = dx*cos+dy*sin, side = dy*cos-dx*sin;
      if (s.speed > 35 && front > 32 && front < 118 && Math.abs(side)<26 && Math.cos(r.angle-s.angle)>.7) s.drafting = true;
      if (Math.abs(front)<32 && Math.abs(side)<23 && !s.hitCooldown && !s.jump) {
        var impulse = (side < 0 ? 1 : -1)*(s.level === 0 ? 18 : 44);
        var retain = s.level === 0 ? .98 : .9;
        s.vx = s.vx*retain - impulse*sin; s.vy = s.vy*retain + impulse*cos;
        s.hits++; s.hitCooldown = .6;
      }
    }
  }
  function tick(s, input, dt) {
    if (s.finished || dt <= 0) return s;
    traffic(s, dt);
    var manual = steering(input), steer = manual, auto = s.level === 0;
    // A short counter-steer allows a novice to leave a wall without a teleport.
    if (s.level === 1 && s.offroad && !input.brake) {
      var guide = nearest(s.x,s.y,s.points), future = s.points[(guide.index+2)%120];
      var turn = Math.atan2(future.y-s.y,future.x-s.x)-s.angle;
      steer = clamp(manual + .35*Math.sin(turn),-1,1);
    }
    var throttle = input.throttle || input.assist || auto;
    var limit = cars[s.car].speed*(s.level===1 ? .85 : 1);
    var n = auto || s.track === 7 || s.track === 10 ? nearest(s.x,s.y,s.points) : null;
    if (auto) {
      // Let children lift their fingers to find the next control.
      s.idle = manual || input.brake || input.throttle || input.turbo || input.drift ? 0 : s.idle + dt;
      var aim = s.points[(n.index+2)%120];
      var error = Math.atan2(aim.y-s.y,aim.x-s.x)-s.angle;
      error = Math.atan2(Math.sin(error),Math.cos(error));
      // Preserve steering authority near the centre; protect the outside edge.
      var influence = .35 * clamp(1-n.distance/35, 0, 1);
      steer = clamp(error*3.5 + influence*manual,-1,1);
      // Coast to a stop without input; steer back to the ribbon at low speed.
      limit = Math.min(limit, (142 - Math.min(72, Math.abs(error)*68 + n.distance*.8))*.65);
      if (s.idle > learnerTimeout && n.distance < 30) { throttle = false; limit = Math.max(0, s.speed-110*dt); }
    }
    s.drifts = (!!input.drift || (auto && Math.abs(manual)>.8)) && Math.abs(manual)>.1 && s.speed>55 && !s.offroad && !s.jump;
    if (s.drifts) s.driftScore += dt*s.speed*Math.abs(steer);
    s.boosted = !!input.turbo && s.turbo > 0 && throttle && !input.brake;
    var recharge = s.drifts ? .32 : s.drafting ? .22 : .055;
    if (s.boosted) s.turbo = Math.max(0, s.turbo - (s.car === 5 ? .33 : .45)*dt + (s.drafting ? .22 : 0)*dt);
    else if (!input.turbo) s.turbo = Math.min(1, s.turbo + recharge*dt);
    // Learner braking still limits corner entry under boost. Track strips and
    // drafting remain useful even at the assisted cruise speed.
    if (s.boosted) limit = auto ? Math.min(156*.65, limit*1.28) : limit*1.32;
    if (s.track === 10 && n.index >= 24 && n.index < 32) limit *= 1.15;
    if (s.drafting) limit *= 1.08;
    step(s, { throttle: throttle, brake: input.brake, steer: steer }, dt, limit);
    // A low-gravity crest on the space circuit; no collision while airborne.
    s.jump = s.track === 7 && n.index >= 50 && n.index < 60 ? Math.sin((n.index-50)*Math.PI/10) : 0;
    for (var j = 0; j < s.pickups.length; j++) {
      var star = s.pickups[j];
      if (!star.taken && Math.hypot(s.x-star.x,s.y-star.y)<32) { star.taken = true; s.stars++; }
    }
    s.rank = 1;
    var target = s.points[s.next*10];
    for (var i = 0; i < s.rivals.length; i++) {
      var r = s.rivals[i];
      if (r.gates > s.gates || (r.gates === s.gates && (r.finished ||
          Math.hypot(r.x-target.x,r.y-target.y) < Math.hypot(s.x-target.x,s.y-target.y)))) s.rank++;
    }
    return s;
  }
  root.Karts = { learnerTimeout: learnerTimeout, race: race, tick: tick, tracks: tracks, cars: cars, course: course, make: make, step: step, nearest: nearest, clamp: clamp };
})(typeof window === 'undefined' ? globalThis : window);
