// Keep touch holds inside the game; preserve desktop menus and editable fields.
(function () {
  var lastTouch = -Infinity;
  function rememberTouch(event) {
    if (event.type === 'touchstart' || event.pointerType === 'touch') lastTouch = Date.now();
  }
  document.addEventListener('touchstart', rememberTouch, { capture: true, passive: true });
  document.addEventListener('pointerdown', rememberTouch, { capture: true, passive: true });
  document.addEventListener('contextmenu', function (event) {
    var editable = event.target && event.target.closest && event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
    if (!editable && (event.pointerType === 'touch' || Date.now() - lastTouch < 2000)) event.preventDefault();
  }, true);
}());

(function () {
  'use strict';
  var H = Highway, $ = function (id) { return document.getElementById(id); }, canvas = $('road'), ctx = canvas.getContext('2d');
  var raceContext = ctx;
  var selectedCar = 0, selectedTrack = 0, s = H.make(0, 0), input = { assist: true }, running = false, paused = false, blocked = true, familyPaused = false, sound = false, audio, gate;
  var w = 800, h = 600, last = 0, accumulator = 0, shown = false, pointerKeys = {}, keyboardKeys = {};
  function sceneFont(size) {
    return size + 'px "' + (window.FamilyV2 && FamilyV2.fontFamily || 'Family School') + '", cursive';
  }
  // The native scene also works without the optional family shell.
  function nightScene() {
    return window.FamilyV2 && typeof FamilyV2.theme === 'function'
      ? FamilyV2.theme() === 'dark' : document.documentElement.getAttribute('data-family-theme') === 'dark';
  }
  function decorativeMotion() {
    return window.FamilyV2 && typeof FamilyV2.motionAllowed === 'function'
      ? FamilyV2.motionAllowed() : !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function resize() { w = innerWidth; h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--family-height')) || innerHeight; var d = Math.min(1, devicePixelRatio || 1); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0); }
  function clearInput() { var assist = input.assist; input = { assist: assist }; pointerKeys = {}; keyboardKeys = {}; document.querySelectorAll('[data-input]').forEach(function (b) { b.classList.toggle('held', !!input[b.dataset.input]); }); }
  function allowed() { if (gate) gate.check(); return !blocked; }
  function tone(freq) { if (!sound || blocked || familyPaused || paused) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); var o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = freq; g.gain.setValueAtTime(.055, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .16); o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + .17); } catch (_) {} }
  function choices(id, choices, isCar) { choices.forEach(function (item, i) { var b = document.createElement('button'); b.setAttribute('aria-label', item.name); b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); b.className = i === 0 ? 'selected' : ''; b.dataset.choice = String(i); if (isCar) { var icon = document.createElement('canvas');
      icon.width = 192; icon.height = 100;
      icon.setAttribute('aria-hidden', 'true');
      var preview = icon.getContext('2d');
      car(96, 83, 138, item.color, false, 0, preview);
      b.appendChild(icon); } else b.textContent = item.icon; b.onclick = function () { if (!allowed()) return; if (isCar) selectedCar = i; else selectedTrack = i; $(id).querySelectorAll('button').forEach(function (el, j) { el.classList.toggle('selected', j === i); el.setAttribute('aria-pressed', String(j === i)); }); if (!running) s = H.make(selectedTrack, selectedCar); }; $(id).appendChild(b); }); }
  choices('cars', H.cars, true); choices('tracks', H.tracks, false);
  function start() { raceInstance++;  if (!allowed()) return; s = H.make(selectedTrack, selectedCar); running = true; paused = false; shown = false; last = 0; accumulator = 0; clearInput(); $('menu').hidden = true; $('result').hidden = true; $('hud').hidden = false; $('controls').hidden = false; $('pause').setAttribute('aria-label', 'Pausar'); tone(460); }
  function result(finish) { paused = true; clearInput(); $('result').hidden = false; $('result-icon').textContent = finish ? '🏆' : 'Ⅱ'; $('result-title').textContent = finish ? '¡Meta!' : 'Pausa'; $('result-stats').textContent = finish ? '⭐ ' + Math.round(s.time) + ' s   ·   ↗ ' + s.jumps : '🚘  ' + H.tracks[s.track].icon; $('next').setAttribute('aria-label', finish ? 'Siguiente circuito' : 'Continuar'); }
  $('play').onclick = start; $('retry').onclick = start;
  $('next').onclick = function () { if (!allowed()) return; if (s.finished) { selectedTrack = (selectedTrack + 1) % H.tracks.length; $('tracks').querySelectorAll('button')[selectedTrack].click(); start(); } else { paused = false; last = 0; accumulator = 0; $('result').hidden = true; } };
  $('garage').onclick = function () { if (!allowed()) return; running = false; paused = false; $('result').hidden = true; $('menu').hidden = false; $('controls').hidden = true; $('hud').hidden = true; clearInput(); };
  $('pause').onclick = function () { if (!allowed() || !running || s.finished) return; if (paused) $('next').click(); else result(false); };
  $('assist').onclick = function () { if (!allowed()) return; input.assist = !input.assist; $('assist').setAttribute('aria-pressed', String(input.assist)); $('assist').setAttribute('aria-label', 'Ayuda de aceleración ' + (input.assist ? 'activada' : 'desactivada')); $('assist').textContent = input.assist ? '🤝 ✓' : '🤝 ○'; };
  $('help').onclick = function () { if (allowed()) { $('guide').setAttribute('slot', 'family-settings'); this.parentNode.appendChild($('guide')); $('guide').hidden = !$('guide').hidden; } };
  $('sound').onclick = function () { if (!allowed()) return; sound = !sound; $('sound').textContent = sound ? '🔊' : '🔇'; $('sound').setAttribute('aria-pressed', String(sound)); $('sound').setAttribute('aria-label', sound ? 'Desactivar sonido' : 'Activar sonido'); if (sound && audio && !familyPaused && !paused) audio.resume().catch(function () {}); tone(620); };
  document.querySelectorAll('[data-input]').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) { if (!allowed() || familyPaused || paused || !running) return; e.preventDefault(); input[b.dataset.input] = true; pointerKeys[e.pointerId] = b.dataset.input; b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    function up(e) { delete pointerKeys[e.pointerId]; input[b.dataset.input] = Object.keys(keyboardKeys).some(function (key) { return keyboardKeys[key] === b.dataset.input; }) || Object.keys(pointerKeys).some(function (id) { return pointerKeys[id] === b.dataset.input; }); b.classList.toggle('held', !!input[b.dataset.input]); }
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  });
  var keyMap = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'throttle', w: 'throttle', ArrowDown: 'brake', s: 'brake', ' ': 'boost' };
  addEventListener('keydown', function (e) { if ((e.composedPath&&e.composedPath().some(function(n){return n.tagName==='FAMILY-V2-SHELL';})) || !allowed() || familyPaused || (e.target.closest && e.target.closest('input,select,textarea,dialog'))) return; if (e.key === 'Escape') $('pause').click(); if (keyMap[e.key] && running && !paused) { e.preventDefault(); keyboardKeys[e.key] = keyMap[e.key]; input[keyMap[e.key]] = true; } });
  addEventListener('keyup', function (e) { if (keyMap[e.key]) { delete keyboardKeys[e.key]; input[keyMap[e.key]] = Object.keys(keyboardKeys).some(function (key) { return keyboardKeys[key] === keyMap[e.key]; }) || Object.keys(pointerKeys).some(function (id) { return pointerKeys[id] === keyMap[e.key]; }); } });
  addEventListener('blur', clearInput); document.addEventListener('visibilitychange', function () { clearInput(); last = 0; accumulator = 0; }); addEventListener('resize', function () { requestAnimationFrame(resize); });
  function polygon(points, fill, ctx = raceContext) { ctx.fillStyle = fill; ctx.beginPath(); points.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill(); }
  function car(x, y, size, color, boost, tilt, ctx = raceContext) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt || 0); ctx.scale(size / 120, size / 120);
    ctx.fillStyle = '#07162566'; ctx.beginPath(); ctx.ellipse(0, 6, 64, 13, 0, 0, Math.PI * 2); ctx.fill();
    if (boost) { polygon([[-34, 1], [-21, 1], [-27, 38 + (decorativeMotion() ? Math.sin(s.time * 35) * 10 : 0)]], '#ff7b3a', ctx); polygon([[21, 1], [34, 1], [27, 38 + (decorativeMotion() ? Math.cos(s.time * 35) * 10 : 0)]], '#ff7b3a', ctx); polygon([[-30, 0], [-24, 0], [-27, 23]], '#fff1a9', ctx); polygon([[24, 0], [30, 0], [27, 23]], '#fff1a9', ctx); }
    ctx.fillStyle = '#0b1525'; ctx.fillRect(-56, -29, 16, 35); ctx.fillRect(40, -29, 16, 35);
    polygon([[-58, 0], [-53, -31], [-36, -42], [-26, -64], [26, -64], [36, -42], [53, -31], [58, 0]], color, ctx);
    polygon([[-29, -42], [-21, -59], [21, -59], [29, -42]], '#15384b', ctx);
    polygon([[-21, -57], [18, -57], [23, -49], [-25, -49]], '#81c4d7', ctx);
    polygon([[-50, -29], [-32, -36], [32, -36], [50, -29], [42, -21], [-42, -21]], '#ffffff25', ctx);
    polygon([[-52, -30], [-36, -40], [-29, -62], [-25, -43], [-42, -25], [-48, -2], [-57, -2]], '#ffffff40', ctx);
    polygon([[30, -40], [51, -30], [58, 0], [42, -3]], '#101e3c55', ctx);
    ctx.fillStyle = '#152330'; ctx.fillRect(-45, -9, 90, 8); ctx.fillRect(-34, -21, 68, 5); ctx.fillStyle = '#ffefbb'; ctx.fillRect(-48, -18, 18, 5); ctx.fillRect(30, -18, 18, 5);
    ctx.fillStyle = '#e44236'; ctx.fillRect(-47, -17, 16, 3); ctx.fillRect(31, -17, 16, 3);
    ctx.fillStyle = '#dde9fa'; ctx.fillRect(-11, -14, 22, 6);
    ctx.fillStyle = '#071928'; ctx.fillRect(-45, -39, 90, 5); ctx.fillStyle = '#ffffff70'; ctx.fillRect(-25, -64, 50, 3); ctx.restore();
  }
  function draw() {
    var track = H.tracks[s.track], night = nightScene();
    var gradient = ctx.createLinearGradient(0, 0, 0, h * .56);
    gradient.addColorStop(0, night ? '#081529' : '#559bc8');
    gradient.addColorStop(.8, night ? '#33415c' : '#bde0e6');
    gradient.addColorStop(1, night ? '#d3997c' : '#f8e4bd');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    if (night) { ctx.fillStyle = '#dcecff'; for (var st = 0; st < 27; st++) ctx.fillRect((st * 173 % 997) / 997 * w, (st * 47 % 157) / 1000 * h + 15, 1.5, 1.5); }
    ctx.fillStyle = night ? '#e4edeb' : '#fff0bb'; ctx.beginPath(); ctx.arc(w * .78, h * .25, Math.min(w, h) * .055, 0, Math.PI * 2); ctx.fill();
    // Three opaque ridgelines provide depth without blur or postprocessing.
    for (var ridge = 0; ridge < 3; ridge++) {
      var horizon = h * (.47 + ridge * .025);
      ctx.beginPath(); ctx.moveTo(0, h * .55);
      for (var peak = -1; peak < 12; peak++) {
        var rx = peak * w / 10;
        ctx.lineTo(rx, horizon - (24 + (peak * peak * 17 + ridge * 31) % 65) * (ridge + 1) / 2);
      }
      ctx.lineTo(w, h * .55); ctx.closePath();
      ctx.fillStyle = night ? ['#46516a','#303f54','#1b3041'][ridge] : s.track === 1 ? ['#c4a393','#b28675','#956e60'][ridge] : ['#91b7bb','#699b9d','#477e80'][ridge]; ctx.fill();
    }
    if (s.track === 2) for (var city = 0; city < 18; city++) {
      var cityX = city * w / 17, bh = 24 + city * 37 % 80;
      ctx.fillStyle = night ? '#18283e' : '#647e90'; ctx.fillRect(cityX, h * .51 - bh, w / 24, bh);
      ctx.fillStyle = night ? '#ffe4a3' : '#bcd4dc';
      for (var wy = h * .51 - bh + 8; wy < h * .5; wy += 13) ctx.fillRect(cityX + 5, wy, 4, 5);
    }
    ctx.fillStyle = night ? ['#233c3e','#55443e','#26383d'][s.track] : track.ground; ctx.fillRect(0, h * .51, w, h * .49);
    function bend(z) { return (Math.sin((s.z + z) / 2100) - Math.sin(s.z / 2100) - Math.cos(s.z / 2100) * z / 2100) * 420 * track.curve; }
    // Camera sits behind the player: objects at race distance zero meet its wheels.
    function point(z) { return H.project({ x: bend(z), y: 0, z: z + 1000 }, s.x * 1100, 620, 0, 1, w, h, 1100); }
    for (var z = 10000; z > -550; z -= 250) {
      var far = point(z), near = point(z - 250), stripe = Math.floor((s.z + z) / 300) % 2;
      polygon([[far.x - far.w * 1.10, far.y], [far.x + far.w * 1.10, far.y], [near.x + near.w * 1.10, near.y], [near.x - near.w * 1.10, near.y]], stripe ? '#fff2d1' : '#e37566');
      polygon([[far.x - far.w, far.y], [far.x + far.w, far.y], [near.x + near.w, near.y], [near.x - near.w, near.y]], night ? (stripe ? '#283642' : '#2c3b47') : (stripe ? '#58616a' : '#5b646d'));
      if (stripe) [-.33, .33].forEach(function (lane) { polygon([[far.x + far.w * (lane - .008), far.y], [far.x + far.w * (lane + .008), far.y], [near.x + near.w * (lane + .008), near.y], [near.x + near.w * (lane - .008), near.y]], '#f7efdccc'); });
      // Roadside reflectors, guardrails and planted verges share road perspective.
      [-1, 1].forEach(function (side) {
        polygon([[far.x + side * far.w * 1.15, far.y - far.w * .025], [far.x + side * far.w * 1.15, far.y - far.w * .045], [near.x + side * near.w * 1.15, near.y - near.w * .045], [near.x + side * near.w * 1.15, near.y - near.w * .025]], night ? '#6d8994' : '#bac9c7');
        if (z % 750 !== 0 || far.w < 5) return;
        var ex = far.x + side * far.w * 1.32, eh = far.w * .14;
        ctx.fillStyle = '#d8ded1'; ctx.fillRect(ex, far.y - eh, Math.max(2, far.w * .013), eh);
        ctx.fillStyle = side < 0 ? '#ff8a68' : '#fff0ae'; ctx.fillRect(ex, far.y - eh, Math.max(2, far.w * .013), eh * .25);
        if (s.track !== 2) {
          var treeX = far.x + side * far.w * 1.7;
          polygon([[treeX - eh * .65, far.y], [treeX, far.y - eh * 2.7], [treeX + eh * .65, far.y]], night ? '#182f32' : s.track === 1 ? '#8c644d' : '#285a50');
          polygon([[treeX, far.y - eh * 2.7], [treeX + eh * .65, far.y], [treeX + eh * .12, far.y]], night ? '#284147' : '#4a7b60');
        }
      });
    }
    var objects = s.traffic.map(function (r) { return { z: r.z, x: r.x, color: r.color }; }).concat(s.ramps.filter(function (r) { return !r.used; }).map(function (r) { return { z: r.z, x: r.x, ramp: true }; }));
    objects.sort(function (a, b) { return b.z - a.z; }); objects.forEach(function (r) { var d = r.z - s.z; if (d < -80 || d > 9500) return; var p = point(d), x = p.x + r.x * p.w; if (r.ramp) {
      var width = p.w * .28, top = p.y - width * .7;
      polygon([[x - width, p.y], [x + width, p.y], [x + width * .65, top], [x - width * .65, top]], night ? '#bb873e' : '#dba14c');
      polygon([[x - width, p.y], [x - width * .65, top], [x - width * .65, top + width * .22]], '#765537');
      ctx.strokeStyle = '#fff0ae'; ctx.lineWidth = Math.max(1, width * .055);
      ctx.beginPath(); ctx.moveTo(x - width, p.y); ctx.lineTo(x - width * .65, top); ctx.lineTo(x + width * .65, top); ctx.lineTo(x + width, p.y); ctx.stroke();
      for (var arrow = 0; arrow < 3; arrow++) {
        var ay = p.y - width * (.15 + arrow * .18), aw = width * (.56 - arrow * .07);
        ctx.beginPath(); ctx.moveTo(x - aw, ay); ctx.lineTo(x, ay - width * .12); ctx.lineTo(x + aw, ay); ctx.stroke();
      }
    } else car(x, p.y, p.w * .32, r.color, false, 0); });
    var lift = s.flight ? Math.sin(Math.PI * s.flight / s.jumpTime) * Math.min(h * .20, 95) : 0;
    if (lift) { ctx.fillStyle = '#07182650'; ctx.beginPath(); ctx.ellipse(w / 2, h * .82, Math.min(65, w * .09), 9, 0, 0, Math.PI * 2); ctx.fill(); }
    car(w / 2, h * .81 - lift, Math.min(155, w * .20), H.cars[s.car].color, s.boosted, ((input.left ? -1 : 0) + (input.right ? 1 : 0)) * .035);
    if (s.cool > 1.1 && decorativeMotion()) { ctx.fillStyle = '#ffd37722'; ctx.fillRect(0, 0, w, h); }
    if (s.flight) { ctx.font = sceneFont(28); ctx.fillStyle = '#fff4c3'; ctx.textAlign = 'center'; ctx.fillText('↗ ✨', w / 2, h * .35); }
  }
  function frame(now) { requestAnimationFrame(frame); if (gate) gate.check(); var dt = last ? Math.min(.08, (now - last) / 1000) : 0; last = now;
    if (!document.hidden && running && !paused && !blocked && !familyPaused) { accumulator += dt; while (accumulator >= 1 / 120) { var oldBumps = s.bumps, oldJumps = s.jumps; H.step(s, input, 1 / 120); if (s.bumps !== oldBumps) tone(140); if (s.jumps !== oldJumps) { tone(790); award('jump-' + s.track + '-' + s.jumps, 1); } accumulator -= 1 / 120; } if (s.finished && !shown) { shown = true; award('finish-' + s.track + '-' + s.car, 3); tone(880); result(true); } } else accumulator = 0;
    $('progress').value = s.z / H.tracks[s.track].length; $('energy').value = s.nitro; draw();
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (window.FamilyV2 && FamilyV2.fontReady) FamilyV2.fontReady.then(function () { draw(); });
  });
  addEventListener('familyv2:appearance', function () { draw(); });
  // Family overlays are a separate pause reason: never clear a gate or manual pause.
  var raceInstance=0;
  function award(id, points) { id='race-'+raceInstance+':'+id; if (window.FamilyV2) { FamilyV2.touch(); FamilyV2.award(id, points); } }
  function familyPause() { familyPaused = true; clearInput(); last = 0; accumulator = 0; if (audio) audio.suspend().catch(function () {}); }
  function familyResume() { familyPaused = false; clearInput(); last = 0; accumulator = 0; if (sound && audio && !blocked && !paused) audio.resume().catch(function () {}); }
  addEventListener('familyv2:pause', familyPause);
  addEventListener('familyv2:resume', familyResume);
  document.addEventListener('DOMContentLoaded', function () { if (window.FamilyV2) FamilyV2.register({ pause: familyPause, resume: familyResume, home: function () { $('garage').click(); } }); resize(); });
  resize();
  if (window.LearningGate) gate = LearningGate.mount({ gameId: 'nitro-highway', onLock: function () { blocked = true; clearInput(); last = 0; accumulator = 0; if (audio) audio.suspend().catch(function () {}); }, onUnlock: function () { blocked = false; last = 0; accumulator = 0; if (sound && audio && !familyPaused && !paused) audio.resume().catch(function () {}); } });
  else { $('play').disabled = true; $('guide').hidden = false; $('guide').textContent = 'No se pudo cargar el reto. Recarga la página.'; }
  if (location.search.indexOf('test=1') !== -1) Object.defineProperty(window, '__highway', { get: function () { return { running: running, paused: paused, familyPaused: familyPaused, blocked: blocked, sound: sound, z: s.z, x: s.x, speed: s.speed, nitro: s.nitro, jumps: s.jumps, bumps: s.bumps, finished: s.finished, track: s.track, car: s.car, time: s.time, held: Object.keys(input).filter(function (k) { return k !== 'assist' && input[k]; }) }; } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
  requestAnimationFrame(frame);
})();
