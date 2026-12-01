import { chromium } from '@playwright/test';
const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://localhost:3000',{waitUntil:'domcontentloaded',timeout:30000});
await p.waitForTimeout(2500);
const info = await p.evaluate(() => {
  const h1 = document.querySelector('h1');
  const els = [];
  let el = h1;
  while (el && el !== document.body) {
    const s = getComputedStyle(el);
    const b = el.getBoundingClientRect();
    els.push({
      tag: el.tagName.toLowerCase(),
      cls: (el.className||'').toString().slice(0,80),
      overflow: s.overflow,
      overflowX: s.overflowX,
      borderLeft: s.borderLeftWidth,
      paddingLeft: s.paddingLeft,
      marginLeft: s.marginLeft,
      left: b.left,
      width: b.width,
    });
    el = el.parentElement;
  }
  return els;
});
console.log(JSON.stringify(info,null,2));
await b.close();
