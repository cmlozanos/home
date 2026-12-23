const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const scope = { Math }; vm.createContext(scope); vm.runInContext(fs.readFileSync('core.js', 'utf8'), scope); const K = scope.Karts;
function drive(s) { const n = K.nearest(s.x, s.y, s.points), target = s.points[(n.index + 2) % 120]; let a = Math.atan2(target.y - s.y, target.x - s.x) - s.angle; a = Math.atan2(Math.sin(a), Math.cos(a)); return { throttle: true, left: a < -.025, right: a > .025 }; }
for (let t = 0; t < K.tracks.length; t++) for (let c = 0; c < K.cars.length; c++) { const s = K.make(t, c); for (let i = 0; i < 120 * 100 && !s.finished; i++) K.step(s, drive(s), 1 / 120); assert(s.finished, 'autopilot must physically finish track ' + t + ' car ' + c); assert.equal(s.gates, 24); assert.equal(s.laps, 2); assert(s.time > 10); }
let s = K.make(0, 0); for (let i = 0; i < 100; i++) K.step(s, {}, 1 / 120); assert.equal(s.gates, 0); s.x = s.points[30].x; s.y = s.points[30].y; K.step(s, {}, 0); assert.equal(s.gates, 0, 'cannot skip checkpoints');
for (let checkpoint = 1; checkpoint <= 24; checkpoint++) { const target = s.points[checkpoint % 12 * 10]; s.x = target.x; s.y = target.y; K.step(s, {}, 0); } assert.equal(s.laps, 0, 'stationary teleport must not earn laps');
s = K.make(0, 0); s.x = s.points[0].x + 62; s.y = 0; s.angle = 0; for (let i=0;i<120*8;i++) K.step(s,{throttle:true,right:true},1/120); assert(s.x < s.points[0].x + 45, 'steering recovers from facing the outer wall');
s = K.make(0, 0); s.next=1; const target=s.points[10], tangent=s.points[11]; s.x=target.x; s.y=target.y; s.angle=Math.atan2(tangent.y-target.y,tangent.x-target.x)+Math.PI; s.vx=Math.cos(s.angle)*80; s.vy=Math.sin(s.angle)*80; K.step(s,{throttle:true},1/120); assert.equal(s.gates,0,'backward checkpoint crossing does not count');
s = K.make(0, 0); for (let i = 0; i < 120; i++) K.step(s, { brake: true }, 1 / 120); assert(s.vx * Math.cos(s.angle) + s.vy * Math.sin(s.angle) < 0, 'reverse moves backwards');
const values = []; for (const hz of [30, 60, 120]) { s = K.make(2, 1); for (let frame = 0; frame < hz * 10; frame++) for (let step = 0; step < 120 / hz; step++) K.step(s, drive(s), 1 / 120); values.push(JSON.stringify(s)); } assert.equal(values[0], values[1]); assert.equal(values[1], values[2]);
assert.equal(fs.readFileSync('learning-gate.js', 'utf8'), fs.readFileSync('../learning-gate/gate.js', 'utf8'));
assert.equal(K.cars.map(c => c.name).join('|'), 'Fresa|Limón|Menta|Tormenta|Volcán|Nebulosa|Pantera|Cometa');
assert.equal(K.tracks.map(t => t.name).join('|'), 'Jardín|Laguna|Dulce cañón|Montaña nevada|Volcán|Ciudad neón|Castillo|Espacio|Dulcelandia|Selva|Fábrica|Gran Premio');
const dt = 1 / 120;
function run(state, seconds, controls) {
  for (let i = 0; i < seconds * 120 && !state.finished; i++) K.tick(state, controls(state), dt);
}
const courses = new Set();
let wins = 0, overtaken = 0;
for (let t = 0; t < K.tracks.length; t++) {
  const points = K.course(t);
  assert.equal(points.length, 120);
  courses.add(JSON.stringify(points));
  // A radius smaller than the shoulder offset would fold the inside edge.
  let length=0;
  for(let i=0;i<120;i++){
    const a=points[i], b=points[(i+1)%120], c=points[(i+2)%120];
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    const bend=Math.atan2(c.y-b.y,c.x-b.x)-Math.atan2(b.y-a.y,b.x-a.x);
    assert(d>36 && d<41 && Math.cos(bend)>.87,`abrupt section ${t}/${i}`);
    length+=d;
  }
  assert(length>4500 && length<4800);
  // Fresa, steady gas, no boost, proportional steering in manual modes.
  for(const [level,min,max] of [[0,45,60],[1,35,45],[2,25,35]]){
    const lap=K.race(t,0,level,'quick');
    while(!lap.laps && lap.time<max){
      const n=K.nearest(lap.x,lap.y,points), q=points[(n.index+2)%120];
      const error=Math.atan2(q.y-lap.y,q.x-lap.x)-lap.angle;
      K.tick(lap,{throttle:true,steer:level?2*Math.sin(error):0},dt);
    }
    assert(lap.laps===1 && lap.time>=min && lap.time<=max,`lap ${t}/${level}: ${lap.time}`);
  }
  for (let c = 0; c < K.cars.length; c++) {
    for (let level = 0; level < 3; level++) {
      const state = K.race(t, c, level, 'quick');
      assert.equal(state.rivals.length, 5);
      assert.equal(new Set([c, ...state.rivals.map(r => r.car)]).size, 6);
      run(state, 145, drive);
      assert(state.finished && state.gates === 24 && state.laps === 2, `quick ${t}/${c}/${level}`);
      assert(state.rank >= 1 && state.rank <= 6);
      if (state.rank === 1) wins++; else overtaken++;
      const time = state.time;
      K.tick(state, { throttle: true }, dt);
      assert.equal(state.time, time);
    }
  }
  const idle = K.race(t, 0, 0, 'cup');
  run(idle, 160, () => ({ assist: true }));
  assert(!idle.finished && idle.rank === 6 && idle.speed < 1);
  assert(idle.rivals.every(r => r.finished && r.gates === 24 && r.laps === 2));
  run(idle, 140, drive);
  assert(idle.finished && idle.rank === 6, 'resume without displacing finishers');
  const stars = K.race(t, 0, 0, 'stars');
  run(stars, 140, drive);
  assert(stars.finished && stars.stars === 12 && stars.pickups.every(p => p.taken));
}
assert.equal(courses.size, 12);
assert(wins && overtaken, 'competition must be winnable but not guaranteed');
for (const mode of ['time','free','drift','stars','letters','words','math','memory']) {
  s = K.race(0, 0, 1, mode);
  assert.equal(s.rivals.length, 0);
  assert.equal(s.pickups.length, mode === 'stars' ? 12 : 0);
  run(s, 145, drive);
  assert(mode === 'free' ? !s.finished && s.laps > 2 : s.finished && s.gates === 24);
}
s = K.race(0, 0, 0, 'time');
s.x += 62; s.angle = 0;
run(s, 5, () => ({}));
assert(K.nearest(s.x,s.y,s.points).distance < 30, 'learner returns from wall');
s = K.race(0, 0, 1, 'drift');
run(s, 1, () => ({throttle:true, turbo:true, steer:.35}));
assert(s.boosted && s.turbo > 0 && s.turbo < 1 && s.speed > K.cars[0].speed);
K.tick(s, {throttle:true, steer:.6, drift:true}, dt);
assert(s.drifts && s.driftScore > 0 && !s.boosted);
s = K.race(7, 0, 2, 'time');
let jumped = false;
run(s, 35, state => {
  assert(state.jump >= 0 && state.jump <= 1);
  if (state.jump > .5) jumped = true;
  return drive(state);
});
assert(jumped && s.jump === 0);
s = K.race(0, 0, 2, 'quick');
run(s, 4, () => ({}));
assert(s.hits > 0 && s.rank === 6, 'passing traffic makes contact');
s = K.race(0, 2, 2, 'quick');
let drafted = false;
run(s, 30, state => {
  if (state.drafting) drafted = true;
  return drive(state);
});
assert(drafted, 'moving kart can catch a slipstream');
console.log('PASS: 96 legacy + 288 competitive finishes, 24 ordered gates, reverse, fixed steps, canonical gate, AI, recovery, turbo, drift, jump, stars and free play');
// With only the gas pedal, assistance must not hand out a guaranteed win.
const gasRanks = [], turboRanks = [];
for (let track = 0; track < K.tracks.length; track++) {
  for (const ranks of [gasRanks, turboRanks]) {
    const state = K.race(track,0,0,'quick');
    let frame = 0;
    run(state,135,() => {
      const phase = frame++ % 840;
      return {throttle:true,turbo:ranks === turboRanks && phase>=240 && phase<430};
    });
    assert(state.finished);
    ranks.push(state.rank);
  }
}
assert(gasRanks.some(r => r > 1) && gasRanks.includes(1));
assert(turboRanks.some((rank,i) => rank < gasRanks[i]));
console.log('Learner rank by track, gas / timed turbo:', gasRanks.join(','), turboRanks.join(','));
assert(turboRanks.some(rank => rank > 1), 'a fixed boost schedule must not guarantee a win');

// The wheel can turn at rest, but the chassis and tyres cannot travel.
s = K.make(0, 0);
const initialAngle = s.angle;
K.step(s, {right:true}, dt);
assert(s.steering > 0 && s.steering < 1);
for (let i = 0; i < 120; i++) K.step(s, {right:true}, dt);
assert.equal(s.steering, 1);
assert.equal(s.angle, initialAngle);
assert.equal(s.roll, 0);
assert.equal(s.slip, 0);
K.step(s, {left:true}, dt);
assert(s.steering > 0 && s.steering < 1, 'no instant lock reversal');
K.step(s, {brake:true,right:true}, dt);
assert(s.angle < initialAngle && s.roll < 0, 'reverse steering and wheel rotation');
const reverseSpeed = s.speed;
K.step(s, {}, dt);
assert(s.speed > 0 && s.speed < reverseSpeed, 'reverse coasts on release');

s = K.race(0, 0, 2, 'time');
const startX = s.x, startY = s.y;
run(s, .6, () => ({throttle:true}));
assert(Math.abs(s.roll*5 - Math.hypot(s.x-startX, s.y-startY)) < 1e-8);
const beforeBrake = s.speed;
K.tick(s, {brake:true}, dt);
assert(s.braking && s.speed < beforeBrake && s.speed > 0);
run(s, .7, () => ({brake:true}));
assert(!s.braking && s.vx*Math.cos(s.angle)+s.vy*Math.sin(s.angle) < 0);

for (const sign of [-1, 1]) {
  s = K.race(0, 0, 2, 'time');
  run(s, .5, () => ({throttle:true}));
  run(s, .2, () => ({throttle:true, steer:sign}));
  assert(sign*s.slip < -1 && Math.abs(s.steering) <= 1);
  const sideways = Math.abs(s.slip);
  K.tick(s, {}, dt);
  assert(sign*s.slip < 0, 'lateral inertia survives steering release');
  run(s, .25, () => ({}));
  assert(Math.abs(s.slip) < sideways && s.steering === 0);
}
s = K.race(0, 0, 2, 'time');
run(s, 1, () => ({throttle:true, turbo:true, steer:.35}));
const boostedSpeed = s.speed;
K.tick(s, {throttle:true, steer:.35}, dt);
assert(!s.boosted && s.speed < boostedSpeed && boostedSpeed-s.speed < 2, 'smooth turbo exit');
s = K.race(0, 0, 2, 'quick');
run(s, 1, drive);
assert(s.rivals.every(r => r.roll > 0 && Math.abs(r.steering) <= 1 && typeof r.braking === 'boolean'));
console.log('PASS: progressive steering, signed wheel travel and slip, braking, inertia, turbo exit and rival wheels');
// At the same high speed the tyres saturate before full mechanical lock.
function fullLockYaw(track) {
  const kart = K.make(track, 0);
  kart.steering = 1;
  kart.vx = 150*Math.cos(kart.angle); kart.vy = 150*Math.sin(kart.angle);
  const heading = kart.angle;
  K.step(kart, {right:true, throttle:true}, dt);
  return (kart.angle-heading)/dt;
}
const dryYaw = fullLockYaw(0);
assert(dryYaw > 0 && dryYaw < 150*Math.tan(.52)/24 && fullLockYaw(3) < dryYaw);

// Short presses and late, occasionally wrong, turns rather than a perfect racing line.
const learnerHands = {
  taps: i => ({throttle:i%480<42}),
  corrections: i => ({throttle:i%480<40, steer:i%480<90 ? (i%960<90 ? -1 : 1) : 0}),
  turboOnly: i => ({turbo:i%480<90}),
  missedBrake: i => ({throttle:i%480<40, brake:i>500 && i<620})
};
for(const [profile,controls] of Object.entries(learnerHands)) {
  let firsts=0, finishes=0;
  for(let t=0;t<K.tracks.length;t++) {
    const state=K.race(t,0,0,'quick');
    let i=0;
    run(state,135,()=>controls(i++));
    assert(state.finished && state.gates===24,`${profile}: stranded on track ${t}`);
    finishes++;
    if(state.rank===1)firsts++;
    if(t===0)assert.equal(state.rank,1,`${profile}: first track should be forgiving`);
  }
  if(profile==='taps'||profile==='corrections')assert(firsts>=6,profile);
  console.log('Learner',profile,{firsts,finishes});
}
