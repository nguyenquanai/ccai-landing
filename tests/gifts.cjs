const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('apps-script/Ma.gs', 'utf8');
const PKG = 'Tập 1 Heyzine — 119.000đ';
const HEADERS = ['STT', 'Tên khách hàng', 'Email', 'Số điện thoại', 'Gói được tặng', 'Duyệt tặng', 'Trạng thái', 'Ngày tặng', 'Ghi chú'];

function sheet(rows) {
  return {
    getDataRange: () => ({ getValues: () => rows.map(r => r.slice()) }),
    getLastColumn: () => rows[0].length,
    getLastRow: () => rows.length,
    appendRow: r => rows.push(r),
    getRange: (r, c, h, w) => ({
      getValues: () => [rows[r - 1].slice(c - 1, c - 1 + w)],
      getValue: () => rows[r - 1][c - 1],
      setValue: v => { (rows[r - 1] ||= Array(HEADERS.length).fill(''))[c - 1] = v; }
    })
  };
}

function setup(...giftRows) {
  const gifts = [HEADERS.slice(), ...giftRows];
  const leads = [['STT', 'Email', 'Nguồn (Source)', 'Ghi chú']];
  const sent = [];
  const context = vm.createContext({
    Date,
    SpreadsheetApp: {
      flush() {},
      getActiveSpreadsheet: () => ({ getSheetByName: n => sheet(n === 'Leads' ? leads : gifts) })
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { formatDate: () => '31/12/2026 00:00' }
  });
  vm.runInContext(source, context);
  context.sendAccessEmail = (name, email) => { sent.push(email); return 'sent'; };
  return { api: context, gifts, leads, sent };
}

const row = (phone, approve = 'Tặng', status = 'Chưa dùng') =>
  ['1', 'Bạn A', 'ban@example.com', phone, PKG, approve, status, '', ''];
const claim = (api, phone) => api.claimFreeGift({ email: 'ban@example.com', phone, package: PKG }).result;

test('email and phone must both match, however the number is written', () => {
  for (const typed of ['0912345678', '+84 912 345 678', '84.912.345.678', '+84 (0)912-345-678']) {
    const { api, gifts, leads, sent } = setup(row('0912345678'));
    assert.equal(api.checkFreeGift('BAN@example.com', PKG, typed), true, typed);
    assert.equal(claim(api, typed), 'success');
    assert.equal(gifts[1][6], 'Đã dùng');
    assert.equal(sent.length, 1);
    assert.deepEqual([...leads[1]].slice(0, 3), [1, 'ban@example.com', 'Tặng miễn phí - Người quen']);
    assert.equal(claim(api, typed), 'not_eligible');
  }
});

test('wrong or missing phone, or a row without phone, is refused and sends nothing', () => {
  for (const [stored, typed] of [['0912345678', '0912345679'], ['0912345678', ''], ['0912345678', undefined], ['', ''], ['', '0912345678']]) {
    const { api, leads, sent } = setup(row(stored));
    assert.equal(api.checkFreeGift('ban@example.com', PKG, typed), false);
    assert.equal(claim(api, typed), 'not_eligible');
    assert.equal(sent.length, 0);
    assert.equal(leads.length, 1);
  }
});

test('only approved, unused rows are free', () => {
  for (const r of [row('0912345678', 'Không tặng'), row('0912345678', ''), row('0912345678', 'Tặng', 'Đã dùng')]) {
    assert.equal(setup(r).api.checkFreeGift('ban@example.com', PKG, '0912345678'), false);
  }
});

test('form submissions wait for approval, skip duplicates and escape formulas', () => {
  const { api, gifts } = setup(['', '', '', '', '', '', '', '', '']);
  const submit = (name, email, phone) => api.onGiftFormSubmit({
    namedValues: { 'Họ và tên': [name], 'Email nhận sách': [email], 'Số điện thoại / Zalo': [phone] }
  });
  submit('=HACK()', 'Moi@example.com', '0912345678');
  assert.equal(gifts[1][1], "'=HACK()");
  assert.equal(gifts[1][2], 'moi@example.com');
  assert.equal(gifts[1][3], '0912345678');
  assert.equal(gifts[1][5], 'Không tặng');
  assert.equal(gifts[1][6], 'Chưa dùng');
  submit('Lần hai', 'moi@example.com', '0999999999');
  submit('Sai email', 'khong-phai-email', '0999999999');
  assert.equal(gifts.length, 2);
  assert.equal(gifts[1][3], '0912345678');
});
