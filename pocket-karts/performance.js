// Capability hints are local and advisory. Only active frame intervals drive adaptation.
(function(){
  'use strict';
  const profiles = [
    {id:'light', name:'Ligero', scale:.6, density:30, reach:420, effects:0},
    {id:'balanced', name:'Equilibrado', scale:.75, density:55, reach:560, effects:.45},
    {id:'high', name:'Alto', scale:.9, density:80, reach:680, effects:.75},
    {id:'ultra', name:'Ultra', scale:1, density:100, reach:780, effects:1}
  ];
  function initial(){
    if(/SM-T53[01]|Android [45]\./i.test(navigator.userAgent) || navigator.deviceMemory<=1)return 0;
    if(navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2)return 1;
    return 3;
  }
  const select=document.getElementById('quality');
  const report=document.getElementById('performance');
  for(const p of profiles)select.add(new Option(p.name,p.id));
  let level=initial(), frames=0, elapsed=0, fast=0, slow=0, fps=0, engine='';
  const profile=()=>profiles[Math.max(0,level)];
  function reset(){frames=elapsed=fast=slow=fps=0;}
  function startRace(){
    if(level<0)level=0;
    reset();engine='';
  }
  function menu(){
    if(!engine)report.textContent=profile().name+' · Sin muestra';
  }
  function display(canvas,renderer){
    const text=[profile().name,renderer,`${canvas.width} × ${canvas.height}`,fps?`${Math.round(fps)} FPS`:'Sin muestra'].filter(Boolean).join(' · ');
    if(report.textContent!==text)report.textContent=text;
  }
  function sample(dt){
    if(!(dt>0))return;
    elapsed+=dt;frames++;
    if(elapsed<2 || frames<4)return;
    fps=frames/elapsed;frames=elapsed=0;
    if(select.value!=='auto')return;
    slow=fps<27?slow+1:0;
    fast=fps>50?fast+1:0;
    // No repeated attempts to start WebGL after falling back during a race.
    if(slow>=2 && level>=0){level--;reset();}
    else if(fast>=4 && level>=0 && level<3){level++;reset();}
  }
  select.addEventListener('change',()=>{
    level=select.value==='auto'?initial():profiles.findIndex(p=>p.id===select.value);
    reset();engine='';
    menu();
  });
  window.KartPerformance={profile,sample,startRace,menu,spatial:()=>level>=0,
    update(canvas,renderer){
      if(engine!==renderer || !frames){engine=renderer;display(canvas,renderer);}
    }
  };
})();
