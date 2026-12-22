const {test,expect}=require('./helpers/learning-fixture.cjs');

test('pocket-karts: eight karts, twelve courses, ten events and three assist levels',async({page})=>{
  await page.goto('pocket-karts/?test=1');
  for(const [id,button,count] of [['model','nextCar',8],['course','nextTrack',12]]){
    const choices=new Set();
    for(let i=0;i<count;i++){
      choices.add(await page.innerText('#'+id));
      await page.click('#'+button);
    }
    expect(choices.size).toBe(count);
  }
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

test('pocket-karts: chase camera keeps horizon and seat fixed even across the angle wrap', async ({page})=>{
  await page.goto('pocket-karts/?test=1');
  await page.evaluate(()=>FamilyV2.fontReady);
  const results=await page.evaluate(()=>{
    const ctx=document.querySelector('#circuit').getContext('2d');
    const original=ctx.drawImage;
    const sky=[], seat=[];
    ctx.drawImage=function(image,...args){
      const m=this.getTransform();
      if(image.width===innerWidth && image.height===innerHeight) sky.push([m.a,m.b,m.c,m.d,m.e,m.f]);
      if(image.width===216 && image.height===176) seat.push([m.a,m.b,m.d,m.e,m.f]);
      return original.call(this,image,...args);
    };
    try {
      for(const motion of [true,false]){
        KartView.reset();
        const s=Karts.race(0,0,0,'time');
        for(const angle of [3.12,-3.12,-2.6,1.2]){
          s.angle=angle;s.speed+=50;
          KartView.draw(s,true,false,motion,'17px "Family School"',1/60);
        }
      }
      return {sky,seat};
    }finally{ctx.drawImage=original;}
  });
  expect(results.sky).toHaveLength(8);
  expect(results.seat).toHaveLength(8);
  for(const sky of results.sky)expect(sky).toEqual([1,0,0,1,0,0]);
  for(const seat of results.seat)expect(seat).toEqual(results.seat[0]);
});
