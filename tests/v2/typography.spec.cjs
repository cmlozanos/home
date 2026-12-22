const {test,expect}=require('../helpers/learning-fixture.cjs');
const games=['animal-quiz','nitro-highway','pocket-karts','pulse-path','fruit-splash','orbit-lab','memory-garden','shape-studio','little-atelier','maze-meadow','rubik-solver'];
for(const game of games)test(game+': every visible native text uses the linked school font',async({page})=>{
  await page.goto(game+'/');
  await page.evaluate(()=>FamilyV2.fontReady);
  const points = page.locator('family-v2-shell #points');
  await expect(points).toHaveCSS('font-family', /Family School/);
  if (page.context().browser().browserType().name() === 'chromium') {
    const session = await page.context().newCDPSession(page);
    try {
      await session.send('DOM.enable');
      await session.send('CSS.enable');
      await session.send('DOM.getDocument');
      const {result} = await session.send('Runtime.evaluate', {
        expression: `document.querySelector('family-v2-shell').shadowRoot.querySelector('#points')`
      });
      const {nodeId} = await session.send('DOM.requestNode', {objectId:result.objectId});
      const {fonts} = await session.send('CSS.getPlatformFontsForNode', {nodeId});
      expect(fonts.map(font => font.familyName)).toEqual(['Playwrite ES']);
    } finally {
      await session.detach();
    }
  }
  const result=await page.evaluate(()=>{
    const elements=[...document.body.querySelectorAll('*')].filter(e=>!e.closest('svg,script,style,family-v2-shell')&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&[...e.childNodes].some(n=>n.nodeType===3&&/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(n.textContent)));
    return {loaded:document.fonts.check('20px "Family School"'),count:elements.length,bad:elements.filter(e=>!getComputedStyle(e).fontFamily.includes('Family School')).map(e=>({tag:e.tagName,id:e.id,font:getComputedStyle(e).fontFamily}))};
  });
  expect(result.loaded).toBe(true);expect(result.count).toBeGreaterThan(0);expect(result.bad).toEqual([]);
});
