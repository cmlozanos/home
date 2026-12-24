const {test,expect}=require('./helpers/learning-fixture.cjs');
const {adults}=require('./helpers/adult-settings.cjs');

test('Galaxy starts light, detects sustained overload and respects manual choice',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:'Android 5.0.2; SM-T530NU Chrome/95'}));
  await page.goto('pocket-karts/');
  await expect(page.locator('#quality')).toBeHidden();
  const states=await page.evaluate(()=>{
    const s=Karts.race(10,0,0,'quick');
    function run(dt,n){
      for(let i=0;i<n;i++)KartView.draw(s,true,false,true,true,dt);
      return [document.querySelector('#circuit').width,document.querySelector('#performance').textContent];
    }
    return [run(0,1),run(.35,14),run(1/60,60)];
  });
  expect(states[0][0]).toBe(Math.round(page.viewportSize().width*.6));
  expect(states[0][1]).toContain('Ligero');
  expect(states[1][1]).toContain('Canvas');
  expect(states[2][0]).toBe(states[1][0]);
  await adults(page);
  await page.selectOption('#quality','high');
  await expect(page.locator('#performance')).toContainText('Alto');
  await page.locator('family-v2-shell #close').click();
  await page.click('#play');
  await expect(page.locator('#circuit')).toHaveAttribute('width',String(Math.round(page.viewportSize().width*.9)));
  await expect(page.locator('#performance')).toBeHidden();
});

test('automatic profiles recover slowly, manual profiles stay fixed and settings fit',async({page})=>{
  await page.goto('pocket-karts/');
  await adults(page);
  for(const [width,height] of [[320,568],[740,360],[1280,800]]){
    await page.setViewportSize({width,height});
    await page.locator('#quality').scrollIntoViewIfNeeded();
    await expect(page.locator('#quality')).toBeInViewport({ratio:1});
    expect(await page.locator('#graphics').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
  const levels=await page.evaluate(()=>{
    const budget=KartPerformance;
    const run=(fps,seconds)=>{
      for(let i=0;i<fps*seconds;i++)budget.sample(1/fps);
      return budget.profile().id;
    };
    const select=document.querySelector('#quality');
    function choose(value){select.value=value;select.dispatchEvent(new Event('change'));}
    choose('ultra');const manual=run(5,12);
    choose('auto');
    return [manual,run(10,2),run(10,2),run(10,4),run(10,4),run(60,6),run(60,3)];
  });
  expect(levels).toEqual(['ultra','ultra','high','balanced','light','light','balanced']);
});

test('active clock advances equally at 3 to 60 FPS without catching up a pause',async({page})=>{
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame;
    window.requestAnimationFrame=fn=>{
      if(fn.name==='frame'){window.stepGame=fn;return 0;}
      return raf.call(window,fn);
    };
  });
  await page.goto('pocket-karts/?test=1');
  const states=await page.evaluate(()=>{
    const click=id=>document.getElementById(id).click();
    return [60,30,20,15,10,5,3].map(hz=>{
      click('play');
      for(let i=1;i<=20;i++)stepGame(100*i);
      click('pause');stepGame(60000);click('next');stepGame(61000);
      for(let i=1;i<=hz;i++)stepGame(61000+i*1000/hz);
      const {x,y,time,speed,gates,rank}=window.__karts;
      click('pause');click('garage');
      return {x,y,time,speed,gates,rank};
    });
  });
  expect(states[0].time).toBeGreaterThan(1);
  expect(states[0].time).toBeLessThan(2);
  for(const state of states)expect(state).toEqual(states[0]);
});

test('lighter scenery submits less geometry on every circuit and preserves game state',async({page})=>{
  await page.goto('pocket-karts/');
  const result=await page.evaluate(()=>{
    let triangles=0;
    const original=WebGLRenderingContext.prototype.drawArrays;
    WebGLRenderingContext.prototype.drawArrays=function(mode,start,count){
      triangles+=count/3;return original.call(this,mode,start,count);
    };
    const select=document.querySelector('#quality');
    return Karts.tracks.map((_,id)=>{
      const s=Karts.race(id,0,0,'quick'), before=JSON.stringify(s);
      const amounts=['ultra','light'].map(value=>{
        select.value=value;select.dispatchEvent(new Event('change'));
        KartView.reset();triangles=0;KartView.draw(s,true,false,true,true,0);
        return triangles;
      });
      return [amounts[1]>0 && amounts[1]<amounts[0],before===JSON.stringify(s)];
    });
  });
  expect(result).toEqual(Array(12).fill([true,true]));
});

test('race renderer sleeps behind pause and home',async({page})=>{
  await page.goto('pocket-karts/');
  await page.click('#play');
  await page.evaluate(()=>{
    const draw=KartView.draw;
    window.renders=0;
    KartView.draw=(...args)=>{if(args[1])window.renders++;return draw(...args);};
  });
  await expect.poll(()=>page.evaluate(()=>window.renders)).toBeGreaterThan(1);
  for(const button of ['#pause','#garage']){
    await page.click(button);
    const count=await page.evaluate(()=>window.renders);
    await page.waitForTimeout(1300);
    expect(await page.evaluate(()=>window.renders)).toBe(count);
  }
});
