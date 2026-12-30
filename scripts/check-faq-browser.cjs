// Kiểm tra khung chat FAQ (mock, không gọi production).
const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = resolve(__dirname, '..');
const base = 'http://127.0.0.1:8000';
const promo = (salePrice, originalPrice) => ({ salePrice, originalPrice, endDate: '', label: '', percent: 45 });
const promos = {
  'Tập 1 Heyzine — 119.000đ': promo(59000, 119000), 'Tập 2 Heyzine — 179.000đ': promo(99000, 179000),
  'Tập 3 Heyzine — 219.000đ': promo(109000, 219000), 'Combo 3 tập Heyzine — 399.000đ': promo(219000, 399000),
  'Bản đầy đủ Heyzine — 519.000đ': promo(299000, 519000)
};
const singlesOnly = Object.fromEntries(Object.entries(promos).filter(([name]) => /^Tập/.test(name)));

const cases = [
  ['giá bao nhiêu', /Tập 1: 59\.000đ[\s\S]*Combo 3 tập: 219\.000đ \(tiết kiệm 48\.000đ/],
  ['gia bao nhieu vay shop', /Combo 3 tập: 219\.000đ/],
  ['Combo bao nhiêu tiền?', /Combo 3 tập: 219\.000đ/],
  ['có giảm giá không', /219\.000đ/],
  ['tác giả là ai', /viết bởi Nguyễn Quân/],
  ['tac gia la ai', /viết bởi Nguyễn Quân/],
  ['có đọc thử không', /chưa có bản đọc thử/],
  ['mình không biết code có đọc được không', /không biết code/],
  ['chuyển khoản như thế nào', /mã QR/],
  ['mua xong bao lâu thì nhận được', /24 giờ/],
  ['tôi nhập sai email', /cập nhật lại email/],
  ['bản đầy đủ khác gì combo', /299\.000đ/],
  ['mua cho công ty 20 người', /team hoặc công ty/],
  ['đọc trên điện thoại được không', /hiển thị tốt trên điện thoại/],
  ['thời tiết hôm nay', /chưa có câu trả lời/],
  ['???', /chưa có câu trả lời/],
  ['<img src=x onerror="window.hacked=1">', /chưa có câu trả lời/]
];

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox']
  });
  try {
    async function open(data) {
      const page = await browser.newPage({ viewport: { width: 390, height: 760 } });
      page.errors = [];
      page.posts = [];
      page.on('pageerror', e => page.errors.push(e.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base) return route.fulfill({ path: join(root, url.pathname === '/' ? 'index.html' : url.pathname) });
        if (route.request().method() === 'POST') page.posts.push(route.request().postData());
        if (url.hostname !== 'script.google.com' || !data) return route.abort();
        return route.fulfill({ json: url.search ? {} : { reviews: [], promos: data }, headers: { 'access-control-allow-origin': '*' } });
      });
      await page.goto(base + '/');
      await page.waitForTimeout(300);
      await page.locator('#faqChatBtn').click();
      await page.waitForTimeout(350);
      return page;
    }
    async function ask(page, question) {
      const before = await page.locator('#faqChatMessages .faq-bot').count();
      await page.fill('#faqInput', question);
      await page.press('#faqInput', 'Enter');
      await page.waitForFunction(n => document.querySelectorAll('#faqChatMessages .faq-bot').length > n, before);
      return page.locator('#faqChatMessages .faq-bot').last().innerText();
    }

    await Promise.all([
      (async () => {
        const page = await open(promos);
        for (const [question, expected] of cases) assert.match(await ask(page, question), expected, question);
        assert.equal(await page.evaluate(() => window.hacked), undefined);
        assert.deepEqual(page.posts, [], 'khung chat không được gửi dữ liệu lên backend');
        assert.deepEqual(page.errors, []);
        if (process.env.SHOTS) {
          await ask(page, 'giá bao nhiêu');
          await page.waitForTimeout(300);
          await page.screenshot({ path: `${process.env.SHOTS}/chat.png` });
        }
      })(),
      (async () => {
        const page = await open(null);
        assert.match(await ask(page, 'giá bao nhiêu'), /Combo 3 tập: 399\.000đ \(tiết kiệm 118\.000đ/);
      })(),
      (async () => {
        const page = await open(singlesOnly);
        assert.doesNotMatch(await ask(page, 'giá bao nhiêu'), /tiết kiệm|\[\[|NaN|undefined/);
      })(),
      (async () => {
        // Mọi câu hỏi mẫu phải ra đúng câu trả lời của nó và không sót ký hiệu giá
        const page = await open(promos);
        const wrong = await page.evaluate(async () => {
          const bad = [];
          const realTimeout = window.setTimeout;
          window.setTimeout = fn => realTimeout(fn, 0);
          for (const item of window.CCAI_FAQ) {
            window.askSuggestion(item.q);
            await new Promise(done => realTimeout(done, 5));
            const text = [...document.querySelectorAll('#faqChatMessages .faq-bot')].pop().textContent;
            if (!text.startsWith(item.a.split(/[[{]/)[0]) || /[{}[\]]|NaN|undefined/.test(text)) bad.push([item.q, text]);
          }
          return bad;
        });
        assert.deepEqual(wrong, []);
        const buttons = await page.locator('.faq-suggest').evaluateAll(list => list.map(b => b.getAttribute('onclick').match(/'(.*)'/)[1]));
        for (const question of buttons) assert.ok(await page.evaluate(q => window.CCAI_FAQ.some(i => i.q === q), question), question);
      })()
    ]);
    console.log('PASS: khung chat trả lời đúng, giá theo khuyến mãi, không gửi dữ liệu');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
