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
  const K = Karts, $ = id => document.getElementById(id);
  const modes = {
    quick:['Carrera rápida','Dos vueltas contra cinco rivales'], cup:['Campeonato','Suma puntos en cuatro carreras'],
    time:['Contrarreloj','Supera tu mejor tiempo'], free:['Conducción libre','Practica sin límite de vueltas'],
    drift:['Derrapes','Gira y derrapa para sumar puntos'], stars:['Estrellas','Busca las doce estrellas'],
    letters:['Letras','Forma palabras en tres paradas'], words:['Palabras','Reconoce dibujos en tres paradas'],
    math:['Matemáticas','Resuelve tres operaciones'], memory:['Memoria','Recuerda tres secuencias']
  };
  for(const [id,[label]] of Object.entries(modes)) $('mode').add(new Option(label,id));
  const school = () => ['letters','words','math','memory'].includes(mode);
  let mode='quick', level=0, selectedCar=0, selectedTrack=0, running=false, paused=false, blocked=true, familyPaused=false;
  let s=K.make(0,0), gate, sound=false, audio, fontReady=false, last=0, accumulator=0, countdown=0, round=0;
  let stage=0, scores=[], raceInstance=0, assist=true;
  const keys=new Set(), touches=new Map(), input={};
  const keyMap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'throttle',w:'throttle',ArrowDown:'brake',s:'brake',' ':'turbo',Shift:'drift'};
  const held=()=>[...keys].map(k=>keyMap[k]).concat([...touches.values()].map(t=>t.name));
  const allowed=()=>!blocked && !familyPaused && $('school').hidden;
  function syncInput(){
    const active=held();
    for(const button of document.querySelectorAll('[data-input]')) {
      const name=button.dataset.input;
      input[name]=active.includes(name); button.classList.toggle('held',input[name]);
    }
    const wheel=[...touches.values()].find(t=>t.steer!==undefined);
    input.steer=wheel ? wheel.steer : Number(input.right)-Number(input.left);
    if(wheel) input.left=input.right=false;
    if(countdown>0 || !running) paintWheel(input.steer);
    input.assist=level===1 && assist;
  }
  const rim=$('wheel');
  let lastTurn;
  function paintWheel(value){
    const turn=Math.round(value*115);
    if(turn!==lastTurn) rim.style.setProperty('--turn',turn+'deg');
    lastTurn=turn;
  }
  function clearInput(){keys.clear();touches.clear();syncInput();paintWheel(0);stopEngine();}
  function wheelPosition(e){
    const box=rim.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width*2-1, y=(e.clientY-box.top)/box.height*2-1;
    return {x,angle:Math.atan2(x,-y),center:Math.hypot(x,y)<.28};
  }
  function press(e){
    if(!allowed() || !running || paused) return;
    e.preventDefault();
    const name=e.currentTarget.dataset.input;
    const touch={name};
    if(name==='left'||name==='right') {
      if([...touches.values()].some(t=>t.steer!==undefined)) return;
      const point=wheelPosition(e);
      // A tap still steers. Dragging around the rim then turns in either direction.
      touch.steer=K.clamp(point.x*.7,-.55,.55);
      touch.angle=point.angle;
      touch.drag=point.center;
    }
    // A complete tap can land between two animation frames on a slow tablet.
    if(level===0) s.idle=0;
    touches.set(e.pointerId,touch);syncInput();
    try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}
  }
  function turn(e){
    const touch=touches.get(e.pointerId);
    if(touch?.steer===undefined) return;
    const point=wheelPosition(e);
    if(touch.drag || point.center){
      touch.drag=true;
      touch.steer=K.clamp(point.x*1.2,-1,1);
    }else{
      const delta=point.angle-touch.angle;
      const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
      touch.steer=K.clamp(touch.steer+arc/(115*Math.PI/180),-1,1);
      touch.angle=point.angle;
    }
    touch.name=touch.steer<0?'left':'right';
    syncInput();
  }
  for(const b of document.querySelectorAll('[data-input]')){
    b.onpointerdown=press;
    b.onpointermove=turn;
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touches.delete(e.pointerId);syncInput();};
  }
  addEventListener('keydown',e=>{
    if(!allowed() || !running || e.composedPath()[0].closest?.('input,select,dialog,textarea') || e.composedPath().includes(document.querySelector('family-v2-shell'))) return;
    if(e.key==='Escape' && !e.repeat) $('pause').click();
    if(keyMap[e.key] && !paused){
      e.preventDefault();
      if(level===0) s.idle=0;
      keys.add(e.key);syncInput();
    }
  });
  addEventListener('keyup',e=>{if(keys.delete(e.key)) syncInput();});
  addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',()=>{clearInput();last=accumulator=0;});
  function tone(frequency) { if (!sound || blocked || familyPaused || paused) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); var o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = frequency; o.type = 'triangle'; g.gain.setValueAtTime(.065, audio.currentTime); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .12); o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + .13); } catch (_) {} }
  // A single filtered engine voice, only after an explicit sound opt-in.
  let motor;
  function stopEngine(){
    if(!motor)return;
    const now=audio.currentTime;
    motor.gain.gain.setTargetAtTime(0,now,.012);
    motor.osc.stop(now+.06);
    motor=null;
  }
  function engineSound(){
    if(!sound || !audio || !allowed() || paused || document.hidden || s.finished || !document.hasFocus())return;
    if(!motor){
      const osc=audio.createOscillator(), gain=audio.createGain(), filter=audio.createBiquadFilter();
      osc.type='sawtooth'; filter.type='lowpass';gain.gain.value=0;
      osc.connect(filter).connect(gain).connect(audio.destination);
      osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();};
      osc.start();motor={osc,gain,filter};
    }
    const now=audio.currentTime, load=s.braking ? 0 : s.boosted ? 1 : input.throttle ? .8 : .38;
    motor.osc.frequency.setTargetAtTime(49+s.speed*.72+load*16,now,.08);
    motor.filter.frequency.setTargetAtTime(180+load*480+s.speed,now,.12);
    motor.gain.gain.setTargetAtTime(.014+load*.023,now,.05);
  }
  function draw(dt=0){
    const night=window.FamilyV2?.theme?.() ? FamilyV2.theme()==='dark' : document.documentElement.dataset.familyTheme==='dark';
    const motion=window.FamilyV2?.motionAllowed?.() ?? !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const font=fontReady ? `17px "${window.FamilyV2?.fontFamily || 'Family School'}"` : '';
    KartView.draw(s,running,night,motion,font,dt);
  }
  function resize(){KartView.resize();draw();}
  addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
  addEventListener('familyv2:appearance',()=>draw());
  function timeKey(){return `mini-karts:best:4.1:${selectedTrack}:${level}`;}
  function best(){try{return Number(localStorage.getItem(timeKey())) || Infinity;}catch(_){return Infinity;}}
  function menu(){
    s=K.make(selectedTrack,selectedCar);
    for(const [id,list,selected] of [['cars',K.cars,selectedCar],['tracks',K.tracks,selectedTrack]]){
      const group=$(id);
      if (!group.childElementCount) list.forEach((item,i)=>{
        const button=document.createElement('button'), image=document.createElement('canvas');
        button.dataset.choice=i;
        button.setAttribute('aria-label',item.name);
        button.title=item.name;
        image.setAttribute('aria-hidden','true');
        KartView.preview(image,i,id==='cars');
        const caption=document.createElement('span');
        caption.textContent=item.name;
        button.append(image,caption);
        button.onclick=()=>{
          if(id==='cars') selectedCar=i; else selectedTrack=i;
          menu();
        };
        group.append(button);
      });
      for(const button of group.children) {
        button.setAttribute('aria-pressed',String(Number(button.dataset.choice)===selected));
      }
    }
    const car=K.cars[selectedCar];
    $('model').textContent=car.name;
    $('spec').textContent=`${selectedCar+1}/8 · `+['Equilibrio','Velocidad','Agarre','Aceleración','Todoterreno','Turbo','Derrape','Control'][selectedCar];
    $('index').textContent=`${selectedTrack+1} / ${K.tracks.length}`;
    $('course').textContent=K.tracks[selectedTrack].name;
    $('mission').textContent=mode==='time' && Number.isFinite(best()) ? `Récord: ${best().toFixed(2)} s` : modes[mode][1];
    if(level===0 && mode==='quick') $('mission').textContent='Acelera solo. Gira y usa el turbo.';
    draw();
  }
  $('mode').onchange=()=>{mode=$('mode').value;menu();};
  $('level').onchange=()=>{level=$('level').selectedIndex;menu();};
  function showControls(visible){for(const id of ['controls','hud','pause']) $(id).hidden=!visible;}
  function home(){
    running=paused=false;clearInput();showControls(false);
    $('result').hidden=$('school').hidden=true;$('school').replaceChildren();$('menu').hidden=false;menu();
  }
  function start(){
    if(!allowed()) return;
    s=K.race(selectedTrack,selectedCar,level,mode);
    if(sound && audio) audio.resume().catch(()=>{});
    raceInstance=Date.now();round=last=accumulator=0;countdown=1.5;paused=false;running=true;
    clearInput();KartView.reset();$('menu').hidden=$('result').hidden=true;showControls(true);
    $('play').blur();updateHud();draw();tone(440);
  }
  function classification(){
    const others=s.rivals.slice().sort((a,b)=>a.finished&&b.finished?a.time-b.time:b.position-a.position);
    others.splice(s.rank-1,0,s);return others;
  }
  function result(finish){
    paused=true;clearInput();showControls(false);$('result').hidden=false;
    const order=classification(), finalCup=mode==='cup' && stage===3;
    let title=finish?'¡Meta!':'Pausa';
    let stats=K.tracks[s.track].name+' · '+K.cars[s.car].name;
    let podium=[];
    if(finish){
      stats=`${s.time.toFixed(2)} s`;
      if(mode==='time' && s.time<best()){
        title='¡Nuevo récord!';try{localStorage.setItem(timeKey(),String(s.time));}catch(_){}
      }
      if(mode==='drift') stats=`${Math.round(s.driftScore)} puntos de derrape`;
      if(mode==='stars') stats=`${s.stars} de ${s.pickups.length} estrellas`;
      if(school()) stats=`${round} de 3 retos`;
      if(s.rivals.length){
        let ranking=order.map(r=>r.car);title=`¡Llegaste ${s.rank}.º!`;
        if(mode==='cup'){
          scores[stage]=ranking;
          const total=i=>scores.reduce((sum,race)=>sum+[10,7,5,3,2,1][race.indexOf(i)],0);
          ranking.sort((a,b)=>total(b)-total(a));
          stats=`Carrera ${stage+1}/4 · ${total(s.car)} puntos`;
          if(finalCup) title=`Copa · ${ranking.indexOf(s.car)+1}.º`;
        }
        podium=ranking.slice(0,3).map((id,i)=>{
          const place=document.createElement('span');
          const image=document.createElement('canvas');
          image.setAttribute('aria-hidden','true');KartView.preview(image,id,true);
          place.append(image,`${i+1}. ${K.cars[id].name}`);return place;
        });
      }
    }
    $('result-title').textContent=title;$('result-stats').textContent=stats;$('podium').replaceChildren(...podium);
    $('next').textContent=finish?(finalCup?'Nueva copa':'Siguiente'):'Continuar';
    $('next').setAttribute('aria-label',finish?(finalCup?'Nueva copa':'Siguiente circuito'):'Continuar');
  }
  $('play').onclick=()=>{stage=0;scores=[];start();};
  $('garage').onclick=home;$('retry').onclick=start;
  $('next').onclick=()=>{
    if(!allowed()) return;
    if(!s.finished){if(sound && audio) audio.resume().catch(()=>{});paused=false;last=accumulator=0;$('result').hidden=true;showControls(true);return;}
    if(mode==='cup' && stage===3){stage=0;scores=[];selectedTrack=(selectedTrack+9)%12;}
    else{selectedTrack=(selectedTrack+1)%12;stage++;}
    start();
  };
  $('pause').onclick=()=>{if(allowed() && running && !s.finished && !paused) result(false);else if(paused && !s.finished) $('next').click();};
  $('assist').onclick=()=>{
    assist=!assist;syncInput();$('assist').setAttribute('aria-pressed',String(assist));
    $('assist').setAttribute('aria-label','Aceleración automática en Piloto '+(assist?'activada':'desactivada'));
    $('assist').textContent=assist?'🤝 ✓':'🤝 ○';
  };
  $('help').onclick = function () { if (!blocked) { $('guide').setAttribute('slot', 'family-settings'); this.parentNode.appendChild($('guide')); $('guide').hidden = !$('guide').hidden; } };
  $('sound').onclick=()=>{
    if(blocked)return;
    if(!sound && !audio){
      try{audio=new (window.AudioContext || window.webkitAudioContext)();}catch(_){return;}
    }
    sound=!sound;
    if(!sound)stopEngine();
    $('sound').textContent=sound?'🔊':'🔇';
    $('sound').setAttribute('aria-label',sound?'Desactivar sonido':'Activar sonido');
    $('sound').setAttribute('aria-pressed',String(sound));
  };
  const turbo=document.querySelector('[data-input=turbo]');
  function text(id,value){if($(id).textContent!==value) $(id).textContent=value;}
  let hudTime=-1;
  function updateHud(){
    // The wheel follows every frame even when the numeric readouts are throttled.
    if(countdown<=0)paintWheel(s.steering || 0);
    if(!countdown && !s.finished && s.time>0 && s.time>=hudTime && s.time-hudTime<.05)return;
    hudTime=countdown?-1:s.time;
    let status=s.rivals.length?`${s.rank} / 6`:modes[mode][0];
    if(mode==='time') status=`${s.time.toFixed(1)} s`;
    if(mode==='drift') status=`${Math.round(s.driftScore)} pts`;
    if(mode==='stars') status=`★ ${s.stars}/12`;
    if(school()) status=`Retos ${round}/3`;
    text('position',status);text('laps',mode==='free'?'':`Vuelta ${Math.min(2,s.laps+1)}/2`);
    text('speed',`${Math.round(s.speed*.62)} km/h`);
    const remaining=Math.round(100*(1-Math.min(1,s.speed/205)))+'%';
    if($('speed').style.getPropertyValue('--remaining')!==remaining) $('speed').style.setProperty('--remaining',remaining);
    const charge=Math.round(s.turbo*100)+'%';
    if(turbo.style.getPropertyValue('--charge')!==charge) turbo.style.setProperty('--charge',charge);
    $('signal').classList.toggle('lights',countdown>0);
    text('signal',countdown>0?'●'.repeat(Math.ceil(countdown*2)):s.time<.55?'¡Ya!':s.idle>K.learnerTimeout-2?'Gira o toca Gas':s.drafting?'Rebufo':s.offroad?'Vuelve a pista':s.drifts?'¡Derrape!':'');
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(gate) gate.check();
    const dt=last?(now-last)/1000:0;last=now;
    if(document.hidden || !running || paused || !allowed()){accumulator=0;return;}
    if(countdown>0){countdown=Math.max(0,countdown-Math.min(.1,dt));updateHud();if(!countdown) tone(720);return;}
    // Preserve up to 400 ms of active driving even at 3 FPS. Bound long stalls.
    accumulator+=Math.min(.4,dt);
    while(accumulator+1e-10>=1/120 && !s.finished){
      const old=s.gates; K.tick(s,input,1/120);accumulator-=1/120;
      if(old!==s.gates && s.gates%12===0 && mode!=='free'){tone(700);award(`lap-${s.laps}`,2);}
      if(school() && round<3 && s.gates>=(round+1)*6 && !s.jump && !s.offroad){
        clearInput();accumulator=0;showControls(false);
        KartSchool.open($('school'),mode,level,++round,()=>{last=0;clearInput();showControls(true);},home);break;
      }
    }
    draw(dt);updateHud();engineSound();
    if(s.finished){award('finish',3);tone(900);result(true);}
  }
  function award(id,points){window.FamilyV2?.touch();window.FamilyV2?.award(`kart-${raceInstance}-${id}`,points);}
  function familyPause() { familyPaused = true; clearInput(); last = 0; accumulator = 0; if (audio) audio.suspend().catch(function () {}); }
  function familyResume() { familyPaused = false; clearInput(); last = 0; accumulator = 0; if (sound && audio && !blocked && !paused) audio.resume().catch(function () {}); }
  addEventListener('familyv2:pause', familyPause);
  addEventListener('familyv2:resume', familyResume);
  document.addEventListener('DOMContentLoaded',()=>{
    window.FamilyV2?.register({pause:familyPause,resume:familyResume,home});
    Promise.resolve(window.FamilyV2?.fontReady || document.fonts.ready).then(()=>{fontReady=true;resize();});
  });
  resize();menu();
  if (window.LearningGate) gate = LearningGate.mount({ gameId: 'pocket-karts', onLock: function () { blocked = true; clearInput(); last = 0; accumulator = 0; if (audio) audio.suspend().catch(function () {}); }, onUnlock: function () { blocked = false; last = 0; accumulator = 0; if (sound && audio && !familyPaused && !paused) audio.resume().catch(function () {}); } });
  else { $('play').disabled = true; $('guide').hidden = false; $('guide').textContent = 'No se pudo cargar el reto. Recarga la página.'; }
  if(location.search.includes('test=1')) Object.defineProperty(window,'__karts',{get:()=>({
    running,paused,familyPaused,blocked,sound,mode,level,round,stage,held:held(),x:s.x,y:s.y,angle:s.angle,
    steering:s.steering,roll:s.roll,slip:s.slip,braking:s.braking,steer:input.steer,speed:s.speed,laps:s.laps,next:s.next,gates:s.gates,finished:s.finished,track:s.track,car:s.car,time:s.time,
    rank:s.rank,turbo:s.turbo,stars:s.stars,rivals:s.rivals?.length || 0
  })});
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
  requestAnimationFrame(frame);
})();
