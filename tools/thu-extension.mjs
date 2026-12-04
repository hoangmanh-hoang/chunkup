// Thử extension THẬT trong Edge (hồ sơ tạm, không đụng Edge của bạn): nạp .output/edge-mv3,
// bôi đen chữ trên trang "khó tính" (chặn sự kiện chuột như Mochi) và trên web thật, chụp ảnh.
// Chạy: npm run build && node tools/thu-extension.mjs [url thêm…]
// Ảnh lưu ở .output/thu-extension/.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const EXT = resolve('.output/edge-mv3');
const OUT = resolve('.output/thu-extension');
mkdirSync(OUT, { recursive: true });

// Trang giả lập web app chặn chuột: stopPropagation ở document + preventDefault ở pointerdown
const HOSTILE = `<!doctype html><meta charset="utf-8"><title>Trang khó tính</title>
<script>
// Chặn mạnh nhất: ngay ở window, pha capture, chặn cả listener khác trên window (đăng ký từ <head>)
for (const t of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','keydown'])
  window.addEventListener(t, e => e.stopImmediatePropagation(), true);
</script>
<body style="font:20px system-ui;padding:40px;max-width:700px">
<div id="q" style="border:2px solid #22c55e;border-radius:16px;padding:20px;user-select:text">
She suffered from a severe headache, unable to concentrate on her work.</div>
<p id="p2">We have to take the weather into account before we leave.</p>
<script>
for (const t of ['mouseup','mousedown','click']) document.addEventListener(t, e => e.stopPropagation(), true);
document.body.addEventListener('mouseup', e => e.stopImmediatePropagation(), true);
</script></body>`;
// Màn học kiểu Mochi: lớp phủ position:fixed z-index cao che cả trang, body không cuộn
const OVERLAY = `<!doctype html><meta charset="utf-8"><title>Lớp phủ</title>
<body style="overflow:hidden;margin:0"><div style="position:fixed;inset:0;z-index:9999;background:#fff;padding:60px;font:22px system-ui">
<p id="o">The company made a commercial decision to close the store.</p></div></body>`;
const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(req.url === '/overlay' ? OVERLAY : HOSTILE);
}).listen(0);
const port = server.address().port;

const profile = mkdtempSync(join(tmpdir(), 'chunkup-thu-'));
const ctx = await chromium.launchPersistentContext(profile, {
  channel: process.env.CHANNEL ?? 'msedge',
  headless: false,
  viewport: { width: 1100, height: 750 },
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--window-position=-2400,0'],
});
const results = [];
const log = (name, ok, note = '') => {
  results.push({ name, ok, note });
  console.log(`${ok ? '✔' : '✘'} ${name}${note ? ` — ${note}` : ''}`);
};

try {
  // Đợi service worker của extension chạy (nạp thư viện)
  let [sw] = ctx.serviceWorkers();
  sw ??= await ctx.waitForEvent('serviceworker', { timeout: 20000 });
  log('Extension đã nạp', true, sw.url().split('/')[2]);
  await new Promise((r) => setTimeout(r, 2500));

  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const hasLauncher = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('*')].some((el) => el.shadowRoot?.querySelector('[data-testid=cu-launcher]')),
    );
  // Bấm bằng chuột thật (như người dùng), không gọi .click() trong code
  const clickLauncher = async () => {
    const r = await page.evaluate(() => {
      for (const el of document.querySelectorAll('*')) {
        const b = el.shadowRoot?.querySelector('[data-testid=cu-launcher]');
        if (b) {
          const x = b.getBoundingClientRect();
          return { x: x.x + x.width / 2, y: x.y + x.height / 2 };
        }
      }
      return null;
    });
    if (r) await page.mouse.click(r.x, r.y);
    return !!r;
  };
  const bubbleText = () =>
    page.evaluate(() => {
      for (const el of document.querySelectorAll('*')) {
        const b = el.shadowRoot?.querySelector('[data-testid=cu-bubble]');
        // biome-ignore lint/performance/useDomNodeTextContent: cần chữ hiển thị có xuống dòng như người dùng thấy
        if (b) return b.innerText;
      }
      return null;
    });
  const waitBubble = async () => {
    for (let i = 0; i < 40; i++) {
      const t = await bubbleText();
      if (t && !/Đang tra|Looking up/.test(t)) return t;
      await page.waitForTimeout(250);
    }
    return bubbleText();
  };

  // 1) Trang khó tính: nhấp ba lần chọn cả đoạn
  await page.goto(`http://localhost:${port}/`);
  await page.waitForTimeout(800);
  const box = await page.locator('#q').boundingBox();
  await page.mouse.click(box.x + 60, box.y + 30, { clickCount: 3 });
  // Lần đầu dựng giao diện (nạp ngôn ngữ, Shadow DOM) có thể mất chút thời gian
  for (let k = 0; k < 15 && !(await hasLauncher()) && !(await bubbleText()); k++) await page.waitForTimeout(200);
  log(
    'Trang chặn chuột: nhấp 3 lần → nút C hoặc bong bóng hiện',
    (await hasLauncher()) || !!(await bubbleText()),
    `vùng chọn: "${await page.evaluate(() => getSelection().toString().trim())}" · bong bóng: ${((await bubbleText()) ?? 'không').slice(0, 60).replace(/\n/g, ' ')}`,
  );
  await page.screenshot({ path: join(OUT, '1-nut-c-trang-chan-chuot.png') });

  // 2) Kéo chọn một cụm
  await page.mouse.click(10, 10);
  const p2 = await page.locator('#p2').boundingBox();
  await page.mouse.move(p2.x + 95, p2.y + p2.height / 2);
  await page.mouse.down();
  await page.mouse.move(p2.x + 330, p2.y + p2.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  log('Trang chặn chuột: kéo chọn → nút C hiện', await hasLauncher());
  await clickLauncher();
  const t2 = await waitBubble();
  const vn = /[ăâđêôơưạảãầấậẩẫằắặẳẵẹẻẽềếệểễịỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳỵỷỹ]/i;
  log(
    'Bấm C → bong bóng có nghĩa tiếng Việt',
    !!t2 && vn.test(t2.split('Cụm gợi ý')[0] ?? ''),
    (t2 ?? '').split('\n').slice(0, 4).join(' | '),
  );
  await page.screenshot({ path: join(OUT, '2-bong-bong-tieng-viet.png') });

  // 2b) Các nút TRONG bong bóng cũng phải bấm được trên trang chặn chuột: chọn cụm gợi ý, lưu, đóng
  const inShadow = (sel) =>
    page.evaluate((q) => {
      for (const el of document.querySelectorAll('*')) {
        const b = el.shadowRoot?.querySelector(q);
        if (b) {
          b.scrollIntoView({ block: 'nearest' });
          const x = b.getBoundingClientRect();
          // biome-ignore lint/performance/useDomNodeTextContent: chữ hiển thị như người dùng thấy
          return { x: x.x + x.width / 2, y: x.y + x.height / 2, text: b.value ?? b.innerText };
        }
      }
      return null;
    }, sel);
  const clickIn = async (sel) => {
    const r = await inShadow(sel);
    if (r) await page.mouse.click(r.x, r.y);
    await page.waitForTimeout(400);
    return r;
  };
  const before = (await inShadow('[data-testid=cu-chunk]'))?.text;
  await clickIn('[data-testid=cu-suggestions] button:nth-child(2)');
  const after = (await inShadow('[data-testid=cu-chunk]'))?.text;
  log('Trong bong bóng: bấm cụm gợi ý → ô "Cụm sẽ lưu" đổi', !!after && after !== before, `${before} → ${after}`);
  await clickIn('[data-testid=cu-save]');
  log('Trong bong bóng: bấm Lưu → đã lưu', !!(await inShadow('[data-testid=cu-saved]')));
  await page.screenshot({ path: join(OUT, '2b-da-luu.png') });
  // Kéo bong bóng bằng dòng tiêu đề
  const rect = () =>
    page.evaluate(() => {
      for (const el of document.querySelectorAll('*')) {
        const b = el.shadowRoot?.querySelector('[data-testid=cu-bubble]');
        if (b) return b.getBoundingClientRect().toJSON();
      }
      return null;
    });
  const r0 = await rect();
  const head = await inShadow('[data-testid=cu-head]');
  await page.mouse.move(r0.x + 120, r0.y + 14);
  await page.mouse.down();
  await page.mouse.move(r0.x + 220, r0.y + 74, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const r1 = await rect();
  log(
    'Kéo dòng tiêu đề → bong bóng dời theo chuột',
    !!head && Math.round(r1.x - r0.x) === 100 && Math.round(r1.y - r0.y) === 60,
    `dời ${Math.round(r1.x - r0.x)}, ${Math.round(r1.y - r0.y)}`,
  );
  await page.screenshot({ path: join(OUT, '2d-keo-bong-bong.png') });
  await clickIn('[data-testid=cu-close]');

  // Bôi cả câu → có đủ nút đọc chậm 🐢 và đọc thường 🔊
  await page.mouse.click(10, 10);
  const pp = await page.locator('#p2').boundingBox();
  await page.mouse.click(pp.x + 40, pp.y + pp.height / 2, { clickCount: 3 });
  for (let k = 0; k < 15 && !(await hasLauncher()) && !(await bubbleText()); k++) await page.waitForTimeout(200);
  if (await hasLauncher()) await clickLauncher();
  await waitBubble();
  log(
    'Bôi cả câu → có nút 🐢 đọc chậm và 🔊 đọc thường',
    !!(await inShadow('[data-testid=cu-listen-slow]')) && !!(await inShadow('[data-testid=cu-listen-normal]')),
  );
  await page.screenshot({ path: join(OUT, '2e-ca-cau-hai-nut.png') });
  await clickIn('[data-testid=cu-close]');
  log('Trong bong bóng: bấm ✕ → bong bóng đóng', !(await bubbleText()));

  // 2c) Lớp phủ z-index cao (màn học Mochi): bong bóng phải nằm TRÊN, nhìn thấy được
  await page.goto(`http://localhost:${port}/overlay`);
  await page.waitForTimeout(600);
  const o = await page.locator('#o').boundingBox();
  // nhấp đúp vào chữ "commercial" (bong bóng hiện ngay)
  await page.mouse.dblclick(o.x + 230, o.y + o.height / 2);
  await waitBubble();
  const onTop = await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) {
      const b = el.shadowRoot?.querySelector('[data-testid=cu-bubble]');
      if (b) {
        const r = b.getBoundingClientRect();
        // elementFromPoint ở document trả host nếu bong bóng nằm trên cùng
        return document.elementFromPoint(r.x + r.width / 2, r.y + 20) === el;
      }
    }
    return false;
  });
  log('Lớp phủ z-index cao: bong bóng nằm trên, nhìn thấy được', onTop);
  await page.screenshot({ path: join(OUT, '2c-lop-phu.png') });

  // 3) Trang web thật (truyền thêm url khi chạy)
  for (const [i, url] of process.argv.slice(2).entries()) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2500);
    const target = page
      .locator('p, h1, h2, li')
      .filter({ hasText: /[a-z]{4,}/i })
      .first();
    const b = await target.boundingBox();
    if (!b) {
      log(`Web thật ${url}`, false, 'không tìm thấy đoạn chữ');
      continue;
    }
    await page.mouse.click(b.x + Math.min(40, b.width / 3), b.y + b.height / 2, { clickCount: 3 });
    // Trang thật nặng hơn: đợi tới 3 giây cho nút hiện
    let launcher = false;
    for (let k = 0; k < 15 && !launcher && !(await bubbleText()); k++) {
      await page.waitForTimeout(200);
      launcher = await hasLauncher();
    }
    const ok = launcher || !!(await bubbleText());
    log(`Web thật ${new URL(url).host}: nhấp 3 lần → nút C / bong bóng`, ok);
    if (ok) {
      if (launcher) await clickLauncher();
      const t = await waitBubble();
      log(`Web thật ${new URL(url).host}: bong bóng`, !!t, (t ?? '').split('\n').slice(0, 3).join(' | '));
    }
    await page.screenshot({ path: join(OUT, `3-web-${i + 1}.png`) });
  }
} finally {
  await ctx.close();
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
const fail = results.filter((r) => !r.ok).length;
console.log(fail ? `\n${fail} bước KHÔNG đạt` : '\nTất cả đạt');
process.exit(fail ? 1 : 0);
