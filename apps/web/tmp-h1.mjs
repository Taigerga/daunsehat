import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://localhost:3000',{waitUntil:'domcontentloaded',timeout:30000});
await p.waitForTimeout(2500);
const info = await p.evaluate(() => {
  const h1 = document.querySelector('h1');
  const r = h1.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(h1);
  const rects = Array.from(range.getClientRects()).map(x=>({l:x.left,r:x.right,w:x.width,t:x.top}));
  return {
    h1: {l:r.left,r:r.right,w:r.width,clientW:h1.clientWidth,scrollW:h1.scrollWidth},
    textRects: rects,
    overflow: h1.scrollWidth > h1.clientWidth+1
  };
});
console.log(JSON.stringify(info,null,2));
await b.close();
