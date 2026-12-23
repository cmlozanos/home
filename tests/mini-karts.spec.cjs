const {test,expect}=require('./helpers/learning-fixture.cjs');

test('pocket-karts: eight karts, twelve courses, ten events and three assist levels',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  for(const [id,group,count] of [['model','cars',8],['course','tracks',12]]){
    const buttons=page.locator('#'+group+' button:visible');
    await expect(buttons).toHaveCount(count);
    const choices=new Set();
    for(let i=0;i<count;i++){
      const button=buttons.nth(i);
      await expect(button).toBeInViewport({ratio:1});
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(page.locator('#'+id)).toHaveText(await button.getAttribute('aria-label'));
      choices.add(await page.innerText('#'+id));
    }
    expect(choices.size).toBe(count);
  }
  await expect(page.locator('#controls .pedals button svg')).toHaveCount(4);
  await expect(page.locator('#mode option')).toHaveCount(10);
  await expect(page.locator('#level option')).toHaveCount(3);
  await page.selectOption('#level',{index:2});
  await page.selectOption('#mode','free');
  await page.click('#play');
  await expect.poll(()=>page.evaluate(()=>__karts.time)).toBeGreaterThan(.1);
  expect(await page.evaluate(()=>[__karts.speed,__karts.rivals])).toEqual([0,0]);
  await page.keyboard.down('ArrowUp');
  await expect.poll(()=>page.evaluate(()=>__karts.speed)).toBeGreaterThan(30);
  await page.keyboard.up('ArrowUp');
  await page.click('#pause');await page.click('#garage');
  await expect(page.locator('#menu')).toBeVisible();
});

for(const mode of ['math','letters','words','memory']) test(`pocket-karts: ${mode} freezes the race until solved`,async({page})=>{
  await page.goto('pocket-karts/?test=1');
  await page.selectOption('#mode',mode);await page.click('#play');
  await page.keyboard.down('ArrowUp');
  await expect(page.locator('#school')).toBeVisible({timeout:16000});
  await page.keyboard.up('ArrowUp');
  const time=await page.evaluate(()=>__karts.time);
  await page.waitForTimeout(200);
  expect(await page.evaluate(()=>__karts.time)).toBe(time);
  const prompt=await page.innerText('.ks-prompt');
  const answer=name=>page.locator('.ks-options').getByRole('button',{name,exact:true}).click();
  if(mode==='math'){
    const [a,b]=prompt.match(/\d+/g).map(Number);
    await answer(String(a+b));
  }else if(mode==='memory'){
    await answer('¡Listo!');
    for(const sign of prompt.split(' ')) await answer(sign);
  }else if(mode==='letters'){
    for(const letter of prompt) await answer(letter);
  }else await answer(prompt);
  await expect(page.locator('#school')).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>__karts.time)).toBeGreaterThan(time);
  await page.getByRole('button',{name:'Inicio del juego'}).click();
  await expect(page.locator('#menu')).toBeVisible();
});

for(const spatial of [false,true])test(`pocket-karts: ${spatial?'WebGL':'Canvas'} chase camera keeps horizon and seat fixed even across the angle wrap`, async ({page})=>{
  if(!spatial)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:get.call(this,type,...args);};
  });
  await page.goto('pocket-karts/?test=1');
  await page.evaluate(()=>FamilyV2.fontReady);
  const results=await page.evaluate(()=>{
    const ctx=document.querySelector('#circuit').getContext('2d');
    const original=ctx.drawImage;
    const sky=[], seat=[];
    ctx.drawImage=function(image,...args){
      const m=this.getTransform();
      if(image.width===innerWidth && image.height===innerHeight) sky.push([m.a,m.b,m.c,m.d,m.e,m.f]);
      if(image.width===216 && image.height===176) seat.push([m.a,m.b,m.c,m.d,m.e,m.f]);
      return original.call(this,image,...args);
    };
    try {
      for(const motion of [true,false]){
        KartView.reset();
        const s=Karts.race(0,0,0,'time');
        for(const angle of [3.12,-3.12,-2.6,1.2]){
          s.angle=angle;s.speed+=50;
          s.slip=angle<0 ? -32 : 32;s.drifts=true;
          KartView.draw(s,true,false,motion,'17px "Family School"',1/60);
        }
      }
      const gl=document.querySelector('#landscape')?.getContext('webgl');
      if(gl){
        const program=gl.getParameter(gl.CURRENT_PROGRAM);
        const lens=gl.getUniform(program,gl.getUniformLocation(program,'lens'));
        return {sky,seat,horizon:lens[1],error:gl.getError()};
      }
      return {sky,seat};
    }finally{ctx.drawImage=original;}
  });
  if(spatial){
    expect(results.error).toBe(0);
    expect(results.horizon).toBeCloseTo(page.viewportSize().width<page.viewportSize().height?.32:.43);
  }
  expect(results.sky).toHaveLength(spatial?0:8);
  expect(results.seat).toHaveLength(8);
  for(const sky of results.sky)expect(sky).toEqual([1,0,0,1,0,0]);
  for(const seat of results.seat){
    expect(seat[1]).toBe(0);
    expect(seat[2]).toBe(0); // No horizontal shear between the helmet and wheels.
    expect(seat).toEqual(results.seat[0]);
  }
});

test('pocket-karts: rim follows an arc, centres on release and does not spin a stationary kart',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  await page.selectOption('#mode','free');await page.selectOption('#level',{index:2});await page.click('#play');
  const read=()=>page.evaluate(()=>window.__karts);
  await expect.poll(async()=> (await read()).time).toBeGreaterThan(.05);
  const before=await read(), box=await page.locator('#wheel').boundingBox();
  const x=box.x+box.width/2, y=box.y+box.height/2, radius=box.width*.4;
  await page.mouse.move(x+1,y-radius);await page.mouse.down();
  await page.mouse.move(x+radius,y,{steps:6});
  await expect.poll(async()=> (await read()).steering).toBeGreaterThan(.65);
  const right=await read();
  await page.mouse.move(x+radius*.75,y+radius*.65,{steps:5});
  expect((await read()).steer).toBeGreaterThan(right.steer);
  expect((await read()).angle).toBe(before.angle);
  await page.mouse.up();
  await expect.poll(async()=> (await read()).steering).toBe(0);
  await page.keyboard.down('ArrowUp');
  await expect.poll(async()=> (await read()).roll).toBeGreaterThan(1);
  await page.keyboard.up('ArrowUp');await page.keyboard.down('ArrowDown');
  await expect.poll(async()=> (await read()).braking).toBe(true);
  await expect.poll(async()=> (await read()).braking).toBe(false);
  const stopped=await read();
  await expect.poll(async()=> (await read()).roll).toBeLessThan(stopped.roll);
  await page.keyboard.up('ArrowDown');
});

test('pocket-karts: tyre pixels follow wheel rotation, not wall time',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  const frames=await page.evaluate(()=>{
    const ctx=document.querySelector('#circuit').getContext('2d');
    const s=Karts.race(0,0,2,'free');
    KartView.reset();
    const scale=Math.min(innerWidth*.008,innerHeight*.009);
    const base=innerHeight*(innerWidth<innerHeight?.73:.81);
    return [0,0,1,0].map(angle=>{
      s.roll=angle;
      KartView.draw(s,true,false,true,'17px "Family School"',1/60);
      return Array.from(ctx.getImageData(innerWidth/2+9*scale,base-7*scale,4*scale,6*scale).data);
    });
  });
  expect(frames[0]).toEqual(frames[1]);
  expect(frames[1]).not.toEqual(frames[2]);
  expect(frames[0]).toEqual(frames[3]);
});

test('pocket-karts: engine requires opt-in and stops on pause',async({page})=>{
  const {clickSetting}=require('./helpers/adult-settings.cjs');
  await page.addInitScript(()=>{
    const proto=AudioContext.prototype,create=proto.createOscillator;
    window.engines=0;
    proto.createOscillator=function(){
      const oscillator=create.call(this),start=oscillator.start;
      oscillator.start=function(...args){
        if(this.type==='sawtooth'){
          window.engines++;
          this.addEventListener('ended',()=>window.engines--);
        }
        return start.apply(this,args);
      };
      return oscillator;
    };
  });
  await page.goto('pocket-karts/?test=1');await page.click('#play');
  await expect.poll(()=>page.evaluate(()=>__karts.time)).toBeGreaterThan(.05);
  expect(await page.evaluate(()=>engines)).toBe(0);
  await clickSetting(page,'#sound');
  await expect.poll(()=>page.evaluate(()=>engines)).toBe(1);
  await page.click('#pause');
  await expect.poll(()=>page.evaluate(()=>engines)).toBe(0);
});

test('pocket-karts: learner keeps moving between taps and resumes after inactivity',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  await page.click('#play');
  const read=()=>page.evaluate(()=>window.__karts);
  await expect.poll(async()=> (await read()).time,{timeout:9000}).toBeGreaterThan(4);
  expect((await read()).speed).toBeGreaterThan(65);
  await expect(page.locator('#signal')).not.toHaveText('Gira o toca Gas');
  await expect(page.locator('#signal')).toHaveText('Gira o toca Gas');
  await expect.poll(async()=> (await read()).speed,{timeout:7000}).toBeLessThan(5);
  await page.locator('[data-input=throttle]').tap();
  await expect.poll(async()=> (await read()).speed).toBeGreaterThan(60);
  await page.click('#pause');await page.click('#garage');
});

test('pocket-karts: vector pedal centres deliver press and release',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  await page.setViewportSize({width:568,height:320});
  await page.click('#play');
  for(const name of ['turbo','brake','drift','throttle']){
    const icon=page.locator(`[data-input="${name}"] svg`);
    const box=await icon.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    expect(await page.evaluate(()=>__karts.held)).toContain(name);
    await page.mouse.up();
    expect(await page.evaluate(()=>__karts.held)).not.toContain(name);
  }
});

test('pocket-karts: twelve WebGL scenery batches, rotation and context loss',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  const batches=await page.evaluate(()=>{
    const sizes=[];
    for(let id=0;id<12;id++){
      const state=Karts.race(id,0,0,'quick');
      const before=JSON.stringify(state);
      KartView.reset();
      for(const night of [false,true])KartView.draw(state,true,night,false,true,0);
      const gl=document.querySelector('#landscape').getContext('webgl');
      if(gl.getError()!==gl.NO_ERROR || before!==JSON.stringify(state))throw Error('Scene '+id);
      sizes.push(gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE));
    }
    return sizes;
  });
  expect(batches.every(n=>n>0 && n%72===0)).toBe(true);
  await page.setViewportSize({width:600,height:1024});
  await page.evaluate(()=>{
    KartView.resize();KartView.draw(Karts.race(1,0,0,'quick'),true,false,false,true,0);
    const gl=document.querySelector('#landscape').getContext('webgl');
    gl.getExtension('WEBGL_lose_context').loseContext();
  });
  await expect(page.locator('#landscape')).toHaveCount(1);
  expect(await page.evaluate(()=>{
    const layer=document.querySelector('#landscape');
    const canvas=document.querySelector('#circuit');
    KartView.draw(Karts.race(1,0,0,'quick'),true,false,false,true,0);
    return layer.width===canvas.width && layer.height===canvas.height &&
      canvas.getContext('2d').getImageData(0,0,1,1).data[3]===255;
  })).toBe(true);
});

test('pocket-karts: boost follows each exhaust and fades without changing physics',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  const results=await page.evaluate(()=>{
    const ctx=document.querySelector('#circuit').getContext('2d');
    const scale=Math.min(innerWidth*.008,innerHeight*.009);
    const base=innerHeight*(innerWidth<innerHeight?.73:.81);
    return Karts.cars.map((car,id)=>{
      KartView.reset();
      const s=Karts.race(0,id,2,'free');
      s.speed=155;
      function sample(time,boosted,motion=true){
        Object.assign(s,{time,boosted});
        const before=JSON.stringify(s);
        KartView.draw(s,true,false,motion,true,1/60);
        if(JSON.stringify(s)!==before)throw Error('Render changed simulation');
        return [-8,0,8].map(x=>{
          const [,g,b]=ctx.getImageData(innerWidth/2+x*scale*32/108,base+scale,1,1).data;
          return b>155 && g>125;
        });
      }
      sample(0,false);sample(.1,true);
      const on=sample(.3,true),tail=sample(.32,false),off=sample(.7,false);
      return {on,tail,off,reduced:sample(.8,true,false)};
    });
  });
  for(const [id,result] of results.entries()){
    const active=id%2?[true,false,true]:[false,true,false];
    expect(result.on).toEqual(active);
    expect(result.tail).toEqual(active);
    expect(result.off).toEqual([false,false,false]);
    expect(result.reduced).toEqual(active);
  }
});

test('pocket-karts: rear LEDs brighten progressively and freeze with the race',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  const frames=await page.evaluate(()=>{
    const ctx=document.querySelector('#circuit').getContext('2d');
    const s=Karts.race(0,0,0,'free');
    const scale=Math.min(innerWidth*.008,innerHeight*.009);
    const base=innerHeight*(innerWidth<innerHeight?.73:.81);
    KartView.reset();
    return [0,.02,.02,.3,.7].map(time=>{
      s.time=time;s.braking=time>0 && time<.7;
      KartView.draw(s,true,false,true,true,1/60);
      return [-1,1].map(side=>ctx.getImageData(innerWidth/2+side*18*scale*32/108,base-21.5*scale*26/88,1,1).data[0]);
    });
  });
  expect(frames[1]).toEqual(frames[2]);
  expect(frames[4]).toEqual(frames[0]);
  for(const side of [0,1]){
    expect(frames[1][side]).toBeGreaterThan(frames[0][side]);
    expect(frames[3][side]).toBeGreaterThan(frames[1][side]);
  }
});

test('pocket-karts: finish posts meet both shoulders on curved approaches',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  const gaps=await page.evaluate(()=>{
    const ctx=document.querySelector('#circuit').getContext('2d');
    const scale=Math.min(innerWidth*.008,innerHeight*.009);
    const horizon=innerHeight*(innerWidth<innerHeight?.34:.285);
    const base=innerHeight*(innerWidth<innerHeight?.73:.81);
    const missing=[];
    for(let track=0;track<12;track++){
      const s=Karts.race(track,0,0,'time');
      const [line,next]=s.points,prev=s.points[119];
      const normal=Math.atan2(next.y-prev.y,next.x-prev.x)+Math.PI/2;
      for(const index of [109,113]){
        Object.assign(s,s.points[index]);
        s.angle=Math.atan2(line.y-s.y,line.x-s.x);
        KartView.reset();KartView.draw(s,true,false,false,true,0);
        for(const offset of [-50.5,50.5]){
          const depth=84+Math.hypot(line.x-s.x,line.y-s.y)+offset*Math.cos(normal-s.angle);
          const k=84/depth;
          const x=innerWidth/2+offset*Math.sin(normal-s.angle)*scale*k;
          const y=horizon+(base-horizon-3*scale)*k;
          const [r,g,b]=ctx.getImageData(x,y,1,1).data;
          // On the tight volcano bend the approach fade has already started.
          const distance=Math.hypot(line.x-s.x,line.y-s.y);
          const alpha=Math.min(1,3*distance/(84+distance)-.35);
          // The pixel behind the translucent post can be a curb, stud or asphalt.
          const post=[22,38,57];
          if([r,g,b].some((v,j)=>v<post[j]*alpha-2 || v>post[j]*alpha+255*(1-alpha)+2)){
            missing.push([track,index,offset,r,g,b]);
          }
        }
      }
    }
    return missing;
  });
  expect(gaps).toEqual([]);
});
