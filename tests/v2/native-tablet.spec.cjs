const {test, expect} = require('../helpers/learning-fixture.cjs');

const targets = {
  'memory-garden': '.levels button',
  'shape-studio': '.levels button',
  'little-atelier': '.tools button',
  'rubik-solver': '.editor-cubie-sticker:not(:disabled)'
};
for (const [game, selector] of Object.entries(targets)) {
  test(game + ': tablet touch targets and initial layout', async ({page}) => {
    await page.goto(game + '/');
    await page.evaluate(() => FamilyV2.fontReady);
    for (const [width, height] of [[1280,800],[1024,600]]) {
      await page.setViewportSize({width, height});
      // Measure the cube in face coordinates, before perspective foreshortening.
      const sizes = await page.locator(selector).evaluateAll(nodes => nodes.map(n => Math.min(n.offsetWidth,n.offsetHeight)));
      expect(sizes.length).toBeGreaterThan(0);
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
      await expect.poll(() => page.evaluate(() => Math.max(document.documentElement.scrollWidth-innerWidth,
        document.documentElement.scrollHeight-innerHeight))).toBeLessThanOrEqual(1);
      if (game === 'rubik-solver') {
        await expect.poll(() => page.locator('button[data-cube-face]').evaluateAll(buttons =>
          buttons.filter(b => 'FRU'.includes(b.dataset.cubeFace)).filter(b => {
            const r = b.getBoundingClientRect();
            return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2) === b;
          }).length)).toBe(24);
      }
    }
  });
}

function contrast(a,b) {
  const luminance = rgb => rgb.match(/\d+/g).slice(0,3).reduce((sum,v,i) => {
    const c = Number(v)/255;
    return sum + [0.2126,0.7152,0.0722][i]*(c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  },0);
  const x = luminance(a), y = luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

test('rubik-solver: final step remains legible in both themes', async ({page}) => {
  await page.goto('rubik-solver/');
  await page.locator('#loadSolvedBtn').click();
  await page.locator('#solveBtn').click();
  await expect(page.locator('.step-number')).toHaveText('Estado final');
  for (const theme of ['light','dark']) {
    await page.locator('family-v2-shell #theme').selectOption(theme);
    const colors = await page.locator('#currentStep').evaluate(el => {
      const ctx = document.createElement('canvas').getContext('2d');
      for(const node of [el.closest('.card-panel'),el]) {
        ctx.fillStyle = getComputedStyle(node).backgroundColor;
        ctx.fillRect(0,0,1,1);
      }
      return [ctx.getImageData(0,0,1,1).data.join(','), ...Array.from(el.children,n=>getComputedStyle(n).color)];
    });
    for(const text of colors.slice(1)) expect(contrast(colors[0],text)).toBeGreaterThanOrEqual(4.5);
  }
});

test('pocket-karts: first label uses loaded school face and contrasting sign and laps', async ({page}) => {
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype, paint = proto.fillText;
    proto.fillText = function(text,...args) {
      if(text==='Mini karts' && !window.firstSign) {
        const point = this.getTransform().transformPoint({x:args[0],y:args[1]-5});
        const ref = document.createElement('canvas').getContext('2d');
        ref.font = '17px "Family School"';
        window.firstSign = {loaded:document.fonts.check(ref.font),width:this.measureText(text).width,
          expected:ref.measureText(text).width,ink:this.fillStyle,background:this.getImageData(point.x,point.y,1,1).data.join(',')};
      }
      return paint.call(this,text,...args);
    };
  });
  await page.goto('pocket-karts/');
  await page.locator('#play').click();
  await page.waitForFunction(()=>window.firstSign);
  const sign = await page.evaluate(()=>window.firstSign);
  expect(sign.loaded).toBe(true);
  expect(sign.width).toBeCloseTo(sign.expected,1);
  expect(sign.ink).toBe('#ffffff');
  expect(contrast('255,255,255',sign.background)).toBeGreaterThanOrEqual(4.5);
  const laps = await page.locator('#laps').evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]);
  expect(contrast(...laps)).toBeGreaterThanOrEqual(4.5);
});
