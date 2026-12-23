const {test, expect} = require('../helpers/learning-fixture.cjs');

// Exercise real controls, not invisible descendants of closed details or a rotated cube.
for (const game of ['animal-quiz','memory-garden','shape-studio','maze-meadow','little-atelier',
  'fruit-splash','nitro-highway','pocket-karts','pulse-path','orbit-lab','rubik-solver']) {
  test(game + ': compact controls stay reachable after rotation', async ({page}) => {
    await page.goto(game + '/');
    await page.evaluate(() => FamilyV2.fontReady);
    if (game === 'orbit-lab') await page.locator('#start').click();
    if (game === 'nitro-highway' || game === 'pocket-karts') {
      const previews = await page.locator('#cars canvas').evaluateAll(nodes => nodes.map(n => n.toDataURL()));
      expect(new Set(previews).size).toBe(game === 'pocket-karts' ? 8 : 3);
    }
    for (const [width,height] of [[320,568],[568,320],[750,342],[1024,600],[800,1280]]) {
      await page.setViewportSize({width,height});
      if (game === 'pocket-karts') {
        await expect(page.locator('#cars button:visible')).toHaveCount(8);
        await expect(page.locator('#tracks button:visible')).toHaveCount(12);
      }
      await expect.poll(() => page.evaluate(() => {
        const issues = [];
        const root = document.documentElement;
        if (root.scrollWidth > innerWidth+1 || root.scrollHeight > innerHeight+1) issues.push('page overflow');
        const controls = [...document.querySelectorAll('button:not([data-cube-face]),family-v2-shell')]
          .filter(el => el.getClientRects().length && !el.closest('details:not([open])') && getComputedStyle(el).visibility === 'visible');
        controls.forEach((el,i) => {
          const a = el.getBoundingClientRect();
          const label = el.id || el.getAttribute('aria-label') || el.className;
          if (a.left < -1 || a.top < -1 || a.right > innerWidth+1 || a.bottom > innerHeight+1) issues.push(label+' outside');
          if (Math.min(a.width,a.height)<43.9) issues.push(label+' small');
          for (const other of controls.slice(i+1)) {
            const b = other.getBoundingClientRect();
            if (a.left<b.right-1 && b.left<a.right-1 && a.top<b.bottom-1 && b.top<a.bottom-1) issues.push(label+' overlaps '+(other.id || other.className));
          }
        });
        return issues;
      }), {message:`${game} ${width}×${height}`,timeout:2400}).toEqual([]);
    }
  });
}
