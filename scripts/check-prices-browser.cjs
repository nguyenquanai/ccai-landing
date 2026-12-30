// Kiểm tra giá hiển thị theo khuyến mãi và nút chat không che nút mua (mock, không gọi production).
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const root = resolve(__dirname, '..');
const pageUrl = 'http://127.0.0.1:8000/';
const names = {
  tap1: ['Tập 1 Heyzine — 119.000đ', 119000], tap2: ['Tập 2 Heyzine — 179.000đ', 179000],
  tap3: ['Tập 3 Heyzine — 219.000đ', 219000], combo: ['Combo 3 tập Heyzine — 399.000đ', 399000],
  full: ['Bản đầy đủ Heyzine — 519.000đ', 519000]
};
function promos(sale) {
  return Object.fromEntries(Object.entries(sale).map(([k, v]) => [names[k][0], {
    salePrice: v, originalPrice: names[k][1], endDate: '', label: '', percent: Math.round((1 - v / names[k][1]) * 100)
  }]));
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox']
  });
  try {
    await Promise.all([360, 390, 640, 641, 1366].map(async width => {
      for (const [label, sale, want] of [
        ['không KM', {}, { combo: '399.000đ', old: '517.000đ', saving: '118.000đ', singles: '517.000đ', tap1: '119.000đ', full: '519.000đ' }],
        ['KM tất cả', { tap1: 59000, tap2: 99000, tap3: 109000, combo: 219000, full: 299000 },
          { combo: '219.000đ', old: '399.000đ', saving: '48.000đ', singles: '267.000đ', tap1: '59.000đ', full: '299.000đ' }],
        ['KM lẻ, Combo không rẻ hơn', { tap1: 59000, tap2: 99000, tap3: 109000 },
          { combo: '399.000đ', old: null, saving: null, singles: null, tap1: '59.000đ', full: '519.000đ' }],
        ['mất kết nối', null, { combo: '399.000đ', old: '517.000đ', saving: '118.000đ', singles: '517.000đ', tap1: '119.000đ', full: '519.000đ' }]
      ]) {
        const page = await browser.newPage({ viewport: { width, height: 700 } });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', route => {
          const url = new URL(route.request().url());
          if (url.href === pageUrl) return route.fulfill({ contentType: 'text/html', body: readFileSync(join(root, 'index.html')) });
          if (url.origin === new URL(pageUrl).origin && url.pathname.startsWith('/assets/')) return route.fulfill({ path: join(root, url.pathname) });
          if (url.hostname !== 'script.google.com' || !sale) return route.abort();
          return route.fulfill({ json: url.search ? {} : { reviews: [], avg: 0, total: 0, promos: promos(sale) }, headers: { 'access-control-allow-origin': '*' } });
        });
        await page.goto(pageUrl);
        await page.waitForTimeout(400);
        const got = await page.evaluate(() => {
          const texts = sel => [...document.querySelectorAll(sel)].filter(e => !e.closest('[hidden]')).map(e => e.textContent);
          const one = sel => { const t = [...new Set(texts(sel))]; return t.length > 1 ? t : t[0] || null; };
          return {
            combo: one('[data-price="combo"]'), old: one('[data-combo-old]'), saving: one('[data-price="saving"]'),
            singles: one('[data-price="singles"]'), tap1: one('[data-price="tap1"]'), full: one('[data-price="full"]'),
            card: document.querySelector('.price-card--combo .price-now').textContent,
            visibleHidden: [...document.querySelectorAll('[data-combo-old][hidden],[data-combo-saving][hidden]')].filter(e => getComputedStyle(e).display !== 'none').length,
            // Menu header vốn tràn ngang ở cỡ tablet, ngoài phạm vi kiểm tra này
            overflow: (innerWidth <= 640 || innerWidth >= 1280) && document.documentElement.scrollWidth > innerWidth
          };
        });
        assert.deepEqual(got, { ...want, card: want.combo, visibleHidden: 0, overflow: false }, `${label} @${width}`);

        await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
        await page.waitForTimeout(700);
        const hit = await page.evaluate(() => {
          const box = s => document.querySelector(s).getBoundingClientRect();
          const bar = box('#stickyCta'), chat = box('#faqChatBtn');
          return { shown: getComputedStyle(document.querySelector('#stickyCta')).display !== 'none', clear: chat.bottom <= bar.top };
        });
        assert.equal(hit.shown, width <= 640);
        if (hit.shown) assert.ok(hit.clear, `chat che thanh mua @${width}`);

        await page.locator('#faqChatBtn').click();
        await page.waitForTimeout(400);
        assert.ok(await page.evaluate(() => {
          const b = document.querySelector('#faqChatHeader button').getBoundingClientRect();
          return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2).closest('#faqChatHeader') !== null;
        }), `không bấm được nút đóng chat @${width}`);
        await page.locator('#faqChatHeader button').click();

        await page.evaluate(() => document.querySelector('.price-card--combo a').click());
        await page.waitForTimeout(300);
        assert.ok(await page.evaluate(() => {
          const c = document.querySelector('#faqChatBtn').getBoundingClientRect();
          return document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2).closest('#orderModalOverlay') !== null;
        }), `chat đè hộp đặt mua @${width}`);
        assert.deepEqual(errors, []);
        if (process.env.SHOTS && label === 'KM tất cả' && [390, 1366].includes(width)) {
          await page.screenshot({ path: `${process.env.SHOTS}/modal-${width}.png` });
          await page.locator('#orderModalClose').click();
          await page.evaluate(() => { const e = document.querySelector('.price-card--combo'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - 110, behavior: 'instant' }); });
          await page.waitForTimeout(700);
          await page.screenshot({ path: `${process.env.SHOTS}/price-${width}.png` });
        }
        await page.close();
      }
    }));
    console.log('PASS: giá khớp mọi vị trí, nút chat không che nút mua');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
