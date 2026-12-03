import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import type { LookupResult } from '../src/core/lookup';
import { nextAt, reminderFor } from '../src/core/stats';
import { db } from '../src/data/db';
import { makeLookupLocal } from '../src/data/lookup';
import { makeRepos } from '../src/data/repositories';
import { ensureLibrary } from '../src/data/seed';
import { todayStatus } from '../src/data/stats';
import { type KV, makeRemoteLookup } from '../src/services/lookup';
import { readPrefs } from '../src/services/lookupPrefs';
import { type Reply, SHADOW_PENDING_KEY, type ToBackground, type ToContent } from '../src/services/messages';
import { initLangAsync, LANG_KEY } from '../src/ui/lang';
import { vi } from '../src/ui/strings.vi';

// Service worker (chạy nền). Không có DOM, không phát âm thanh được (docs/02, CLAUDE.md "Bẫy đã biết").
// GĐ 8: nhận LOOKUP/SAVE_NOTE từ bong bóng, menu chuột phải "Lưu vào ChunkUp", phím tắt Alt+Q.

// Cache tra từ để trong storage.local (không đổi schema DB; mất cache cũng không sao)
const storageKV: KV = {
  async get<T>(key: string) {
    return (await browser.storage.local.get(key))[key] as T | undefined;
  },
  async set(key, value) {
    await browser.storage.local.set({ [key]: value });
  },
};

export default defineBackground(() => {
  console.log('[ChunkUp] background đã khởi động', { id: browser.runtime.id });

  // Chạy mỗi lần worker thức dậy (không chỉ lúc cài): lần trước lỗi giữa chừng thì tự nạp lại.
  const ready = ensureLibrary(db, new Date()).then(
    (r) => console.log('[ChunkUp] thư viện', r),
    (err) => console.error('[ChunkUp] nạp thư viện lỗi', err),
  );

  const repos = makeRepos(db);
  const lookupLocal = makeLookupLocal(db);
  const remote = makeRemoteLookup({
    fetch: (url, init) => fetch(url, init),
    cache: storageKV,
    prefs: readPrefs,
    translator: async () => (await repos.settingsRepo.get()).translator,
  });

  async function lookup(req: Parameters<typeof remote>[0]): Promise<LookupResult> {
    const t0 = performance.now();
    await ready;
    const now = new Date();
    const [r, l] = await Promise.all([remote(req, now), lookupLocal.local(req)]);
    return { ...req, ...r, ...l, ms: Math.round(performance.now() - t0) };
  }

  // Huy hiệu "+1" vài giây sau khi lưu (huy hiệu số thẻ đến hạn làm ở GĐ 10)
  async function flashBadge() {
    await browser.action.setBadgeBackgroundColor({ color: '#58cc02' });
    await browser.action.setBadgeText({ text: '+1' });
    setTimeout(() => browser.action.setBadgeText({ text: '' }), 3000);
  }

  async function handle(msg: ToBackground): Promise<unknown> {
    switch (msg.type) {
      case 'PING':
        return { version: browser.runtime.getManifest().version };
      case 'LOOKUP':
        return lookup(msg.req);
      case 'SAVE_NOTE': {
        await ready;
        const r = await lookupLocal.save(msg.input, new Date());
        if (!r.duplicate) await flashBadge();
        return r;
      }
      case 'SHADOW':
        return false; // đã xử lý ở trên
      case 'RESCHEDULE':
        await refresh();
        return true;
      case 'SET_TRANSLATOR':
        await repos.settingsRepo.update({ translator: msg.translator }, new Date());
        return true;
      case 'TEST_REMINDER':
        await browser.alarms.create('golden-test', { delayInMinutes: 2 });
        return true;
      case 'OPEN_APP':
        await browser.tabs.create({ url: browser.runtime.getURL(`/app.html${msg.hash}`) });
        return true;
    }
  }

  // Trả lời bằng sendResponse + return true (chạy được trên mọi bản Edge/Chrome MV3)
  browser.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    const msg = message as ToBackground | undefined;
    if (!msg?.type) return undefined;
    // sidePanel.open() phải gọi ngay (chưa qua await) để còn tính là thao tác của người dùng
    if (msg.type === 'SHADOW') {
      const opened =
        sender.tab?.windowId !== undefined
          ? browser.sidePanel.open({ windowId: sender.tab.windowId }).then(
              () => true,
              () => false,
            )
          : Promise.resolve(false);
      browser.storage.local
        .set({ [SHADOW_PENDING_KEY]: msg.sentence })
        .then(() => opened)
        .then((value) => sendResponse({ ok: true, value } satisfies Reply<unknown>));
      return true;
    }
    handle(msg).then(
      (value) => sendResponse({ ok: true, value } satisfies Reply<unknown>),
      (e: Error) => sendResponse({ ok: false, error: e?.message ?? String(e) } satisfies Reply<unknown>),
    );
    return true;
  });

  // Chữ của menu chuột phải và thông báo theo ngôn ngữ giao diện; đổi ngôn ngữ thì cập nhật ngay
  void initLangAsync();
  browser.runtime.onInstalled.addListener(async () => {
    await initLangAsync();
    browser.contextMenus.create({ id: 'chunkup-save', title: vi.contextSave, contexts: ['selection'] });
  });
  browser.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local' || !(LANG_KEY in ch)) return;
    void initLangAsync().then(() =>
      browser.contextMenus.update('chunkup-save', { title: vi.contextSave }).catch(() => {}),
    );
  });

  // Chuột phải → lưu thẳng, không mở bong bóng. Hỏi content script câu chứa phần bôi đen;
  // trang không có content script (PDF, edge://) thì lưu chữ bôi đen làm câu luôn.
  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== 'chunkup-save' || !info.selectionText) return;
    let sentence = info.selectionText;
    if (tab?.id !== undefined) {
      try {
        const ctx = (await browser.tabs.sendMessage(tab.id, { type: 'GET_SELECTION' } satisfies ToContent, {
          frameId: info.frameId ?? 0,
        })) as { sentence?: string } | undefined;
        if (ctx?.sentence) sentence = ctx.sentence;
      } catch {
        // không có content script ở trang này
      }
    }
    await ready;
    const r = await lookupLocal.save(
      {
        chunk: info.selectionText.trim(),
        meaningVi: '',
        sentence,
        url: info.pageUrl ?? tab?.url ?? '',
        title: tab?.title ?? '',
      },
      new Date(),
    );
    if (!r.duplicate) await flashBadge();
  });

  // ---- GĐ 10: huy hiệu số thẻ đến hạn (30 phút/lần) + tối đa 2 giờ nhắc (docs/03 mục 8) ----
  const hhmm = (t: number) => {
    const d = new Date(t);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  async function refresh() {
    await ready;
    const now = new Date();
    const t = await todayStatus(db, now);
    await browser.action.setBadgeBackgroundColor({ color: '#f59e0b' });
    await browser.action.setBadgeText({ text: t.due > 0 ? String(Math.min(t.due, 999)) : '' });
    // Giờ nhắc lấy từ Cài đặt; đổi giờ thì hẹn lại, giờ thứ 2 để trống thì xoá
    const hours = (await repos.settingsRepo.get()).goldenHours;
    for (const i of [0, 1]) {
      const name = `golden-${i}`;
      const want = hours[i];
      const has = await browser.alarms.get(name);
      if (!want) {
        if (has) await browser.alarms.clear(name);
      } else if (!has || hhmm(has.scheduledTime) !== want) {
        await browser.alarms.create(name, { when: nextAt(want, now).getTime(), periodInMinutes: 24 * 60 });
      }
    }
  }

  async function notify(text: string) {
    await browser.notifications.create('chunkup-reminder', {
      type: 'basic',
      iconUrl: browser.runtime.getURL('/icon/128.png'),
      title: vi.reminder.title,
      message: text,
    });
  }

  browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'badge') return refresh();
    await ready;
    if (alarm.name === 'golden-test') return notify(vi.reminder.test);
    const m = /^golden-(\d)$/.exec(alarm.name);
    if (!m) return;
    const now = new Date();
    const t = await todayStatus(db, now);
    const kind = reminderFor({
      index: Number(m[1]),
      now,
      studiedToday: t.studiedToday,
      lastStudyAt: t.lastStudyAt,
      remaining: t.remaining,
    });
    if (kind) await notify(kind === 'main' ? vi.reminder.main(t.remaining) : vi.reminder.rescue(t.remaining));
  });

  browser.notifications.onClicked.addListener(async (id) => {
    if (id !== 'chunkup-reminder') return;
    await browser.notifications.clear(id);
    await browser.tabs.create({ url: browser.runtime.getURL('/app.html#/') });
  });

  // Worker thức dậy: bảo đảm có báo thức huy hiệu (không tạo lại nếu đã có để khỏi lùi giờ)
  browser.alarms.get('badge').then(async (a) => {
    if (!a) await browser.alarms.create('badge', { periodInMinutes: 30 });
    await refresh();
  });

  // Phím tắt (mặc định Alt+Q, đổi ở edge://extensions/shortcuts) → bảo tab hiện bong bóng
  browser.commands.onCommand.addListener(async (command, tab) => {
    if (command !== 'lookup-selection' || tab?.id === undefined) return;
    await browser.tabs.sendMessage(tab.id, { type: 'LOOKUP_SELECTION' } satisfies ToContent).catch(() => {});
  });
});
