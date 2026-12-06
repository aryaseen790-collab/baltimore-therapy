import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
// Usage: node scripts/wix-import/scrape.mjs /individual-therapy-baltimore /anxiety-therapy-baltimore ...
// Saves each original page's structure (and a full-page screenshot) to .wix-dump/ for convert.py.
import { mkdir } from 'node:fs/promises';
const OUT = '.wix-dump/';
await mkdir(OUT, { recursive: true });
const paths = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
for (const path of paths) {
  try {
    await p.goto('https://www.baltimoretherapycenter.com' + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(3500);
    // scroll to trigger lazy content
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
    await p.waitForTimeout(1500);
    const data = await p.evaluate(() => {
      const root = document.querySelector('#PAGES_CONTAINER') || document.body;
      const all = [...root.querySelectorAll('section')];
      const top = all.filter((s) => !all.some((o) => o !== s && o.contains(s)));
      const clean = (el) => {
        const c = el.cloneNode(true);
        c.querySelectorAll('*').forEach((n) => { [...n.attributes].forEach((a) => { if (!(n.tagName === 'A' && a.name === 'href')) n.removeAttribute(a.name); }); });
        return c.innerHTML.replace(/<span>|<\/span>|<wix-[^>]*>|<\/wix-[^>]*>/g, '').replace(/​/g, '').replace(/<br>/g, '<br>').trim();
      };
      const rect = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; };
      return { title: document.title, desc: document.querySelector('meta[name=description]')?.content, sections: top.map((s) => {
        const items = [];
        const seen = new Set();
        const bgImg = s.querySelector('[data-testid=bgMedia] img, wow-image img');
        const bgEls = new Set(s.querySelectorAll('[data-testid=bgMedia] *, [data-testid=colorUnderlay] *'));
        for (const e of s.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,img,a,iframe')) {
          if (bgEls.has(e)) continue;
          if ([...seen].some((x) => x.contains(e))) continue;
          const tag = e.tagName.toLowerCase();
          if (tag === 'img') { const src = e.currentSrc || e.src; if (!src || e.getBoundingClientRect().width < 40) continue; items.push({ t: 'img', src, alt: e.alt, r: rect(e) }); seen.add(e); continue; }
          if (tag === 'iframe') { items.push({ t: 'iframe', src: e.src, r: rect(e) }); seen.add(e); continue; }
          if (tag === 'a') { const txt = e.innerText.trim(); if (!txt || !(e.className + '').match(/button|StylableButton/i) && !e.getAttribute('data-testid')?.match(/link/i)) continue; if (e.closest('p,li,h1,h2,h3,h4,h5,h6')) continue; items.push({ t: 'btn', text: txt, href: e.getAttribute('href'), r: rect(e) }); seen.add(e); continue; }
          const txt = e.innerText.replace(/​/g, '').trim(); if (!txt) continue;
          if (tag === 'li' && e.querySelector('li')) continue;
          const tn = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 3) }).nextNode(); const st = getComputedStyle(tn?.parentElement || e); const st2 = getComputedStyle(e);
          items.push({ t: tag, html: clean(e), r: rect(e), fs: parseFloat(st.fontSize), fw: st.fontWeight, c: st.color, al: st2.textAlign }); seen.add(e);
        }
        const cs = getComputedStyle(s.querySelector('[data-testid=colorUnderlay]') || s);
        return { bg: cs.backgroundColor, bgImg: bgImg ? (bgImg.currentSrc || bgImg.src) : null, r: rect(s), items };
      }) };
    });
    const name = path.slice(1).replaceAll('/', '_');
    await writeFile(OUT + name + '.json', JSON.stringify(data, null, 1));
    await p.screenshot({ path: OUT + name + '.png', fullPage: true });
    console.log('ok', path, data.sections.length, data.sections.reduce((a, s) => a + s.items.length, 0));
  } catch (e) { console.log('FAIL', path, e.message.slice(0, 100)); }
  await p.waitForTimeout(1500);
}
await b.close();
