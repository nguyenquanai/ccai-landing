const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');

const pageUrl = 'http://127.0.0.1:8000/';
const packageName = 'Combo 3 tập Heyzine — 399.000đ';
const email = 'buyer@example.com';

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  try {
    const page = await browser.newPage();
    const html = readFileSync(join(__dirname, '../index.html'), 'utf8');
    let scenario;
    let calls;
    let clockInstalled = false;
    await page.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.href === pageUrl) return route.fulfill({ contentType: 'text/html', body: html });
      if (url.hostname === 'img.vietqr.io') {
        calls.qr.push(url.searchParams);
        if (scenario.qrError) return route.abort();
        return route.fulfill({
          contentType: 'image/gif',
          body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')
        });
      }
      if (url.hostname !== 'script.google.com') return route.abort();
      let body = {};
      let status = 200;
      if (request.method() === 'POST') {
        const payload = request.postDataJSON();
        calls.posts.push(payload);
        assert.match(request.headers()['content-type'], /^text\/plain/);
        if (payload.action === 'create_paid_order') {
          if (scenario.networkError) return route.abort();
          status = scenario.orderStatus || 200;
          body = {
            version: 1, result: 'success', orderId: 'OD123', amount: scenario.amount,
            transferContent: 'CCAI OD123', expires: Date.now() + 60000, ...scenario.order
          };
        }
      } else if (url.searchParams.get('action') === 'check_gift') {
        assert.equal(url.searchParams.get('phone'), '0901234567');
        calls.gifts.push(url.searchParams);
        body = { isGift: !!scenario.gift };
      } else if (url.searchParams.get('action') === 'paid_quote') {
        calls.quotes.push(url.searchParams);
        body = {
          version: 1, result: 'success', quoteId: 'OD123', amount: scenario.amount,
          kind: 'personal', percent: 30, expires: Date.now() + 60000, ...scenario.quote
        };
      }
      return route.fulfill({ status, json: body, headers: { 'access-control-allow-origin': '*' } });
    });

    async function start(options = {}) {
      if (clockInstalled) await page.clock.setSystemTime(Date.now());
      scenario = { amount: 279300, ...options };
      calls = { gifts: [], quotes: [], posts: [], qr: [] };
      await page.goto(pageUrl);
      await page.locator('a[data-pkg="combo"]').first().click();
      await page.locator('#fullname').fill('Khách thử');
      await page.locator('#email').fill(email);
      await page.locator('#phone').fill('0901234567');
      await page.locator('#note').fill('Kiểm thử');
      await page.locator('#orderForm button[type="submit"]').click();
    }

    const review = page.locator('#omStep2');
    const payment = page.locator('#omStep3');
    const confirm = page.locator('#omConfirmBtn');
    const status = page.locator('#omStatus');
    async function expectStopped(message, { posts = 0, qr = 0 } = {}) {
      await page.waitForFunction(pattern =>
        new RegExp(pattern).test(document.getElementById('omStatus').textContent), message.source);
      assert.equal(await review.isVisible(), false);
      assert.equal(await payment.isVisible(), false);
      assert.equal(await page.locator('#qrDynamic').getAttribute('src'), null);
      assert.equal(calls.posts.length, posts);
      assert.equal(calls.qr.length, qr);
    }

    for (const [amount, kind, percent, display] of [
      [279300, 'personal', 30, '279.300đ'],
      [319200, 'personal', 20, '319.200đ'],
      [359100, 'general', 10, '359.100đ'],
      [399000, 'base', 0, '399.000đ']
    ]) {
      await start({ amount, quote: { kind, percent } });
      await review.waitFor();
      assert.equal(await page.locator('#omReviewAmount').textContent(), display);
      assert.equal(await page.locator('#omReviewOffer').isVisible(), kind === 'personal');
      assert.equal(calls.quotes.length, 1);
      assert.equal(calls.quotes[0].get('email'), email);
      assert.equal(calls.quotes[0].get('package'), packageName);
      assert.equal(calls.posts.length, 0);
      assert.equal(calls.qr.length, 0);
      await confirm.click();
      await payment.waitFor();
      await page.waitForFunction(() => document.querySelector('#qrDynamic').naturalWidth > 0);
      assert.equal(await page.locator('#payAmount').textContent(), display);
      assert.equal(await page.locator('#payContent').textContent(), 'CCAI OD123');
      assert.match(await page.locator('#paymentExpiry').textContent(), /Hạn thanh toán đến .*giờ Việt Nam/);
      assert.equal(calls.posts.length, 1);
      assert.deepEqual(calls.posts[0], {
        action: 'create_paid_order', quoteId: 'OD123', package: packageName, fullname: 'Khách thử',
        email, phone: '0901234567', note: 'Kiểm thử', source: calls.posts[0].source
      });
      assert.ok(calls.posts[0].source);
      assert.equal(calls.qr.length, 1);
      assert.equal(calls.qr[0].get('amount'), String(amount));
      assert.equal(calls.qr[0].get('addInfo'), 'CCAI OD123');
    }
    console.log('PASS: personal, general and base prices match the paid order and QR');

    await start({ quote: { result: 'error' } });
    await expectStopped(/Báo giá không hợp lệ/);
    await start({ quote: { expires: Date.now() - 1000 } });
    await expectStopped(/Báo giá không hợp lệ/);

    for (const options of [
      { orderStatus: 503 },
      { networkError: true },
      { order: { result: 'error' } },
      { order: { version: 2 } },
      { order: { amount: 319200 } },
      { order: { orderId: '' } },
      { order: { transferContent: 'CCAI OD999' } },
      { order: { expires: Date.now() - 1000 } }
    ]) {
      await start(options);
      await review.waitFor();
      await confirm.click();
      await expectStopped(/Chưa xác nhận|không còn hợp lệ/, { posts: 1 });
    }
    console.log('PASS: bad quotes and failed, changed or expired orders stop payment without retries');

    await page.clock.install();
    clockInstalled = true;
    await start();
    await review.waitFor();
    await page.clock.fastForward(61000);
    await expectStopped(/Báo giá đã hết hạn/);
    await start();
    await review.waitFor();
    await confirm.click();
    await payment.waitFor();
    await page.waitForFunction(() => document.querySelector('#qrDynamic').naturalWidth > 0);
    await page.clock.fastForward(61000);
    await expectStopped(/đã hết hạn thanh toán/, { posts: 1, qr: 1 });

    await start({ qrError: true });
    await review.waitFor();
    await confirm.click();
    await expectStopped(/Không tải được mã QR/, { posts: 1, qr: 1 });
    console.log('PASS: quote and payment deadlines enforced, QR failure has no static fallback');

    await start({ gift: true });
    await review.waitFor();
    assert.equal(calls.gifts[0].get('package'), packageName);
    assert.equal(calls.quotes.length, 0);
    await confirm.click();
    await payment.waitFor();
    assert.match(await page.locator('#omThankYou').textContent(), /được tặng miễn phí/);
    assert.equal(calls.posts[0].action, 'claim_gift');
    assert.equal(calls.qr.length, 0);
    assert.equal(await page.locator('#paymentExpiry').isVisible(), false);
    assert.equal(await status.isVisible(), false);
    console.log('PASS: gift check and claim use the existing branch without paid orders');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
