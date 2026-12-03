// "Background" chạy ngay trong trang cho bản web (không có service worker của extension):
// trả lời đúng các tin nhắn tra từ / lưu cụm mà bong bóng gửi, bằng cùng code với extension.
import type { LookupResult } from '../src/core/lookup';
import { db } from '../src/data/db';
import { makeLookupLocal } from '../src/data/lookup';
import { makeRepos } from '../src/data/repositories';
import { ensureLibrary } from '../src/data/seed';
import { type KV, makeRemoteLookup } from '../src/services/lookup';
import { readPrefs } from '../src/services/lookupPrefs';
import type { Reply, ToBackground } from '../src/services/messages';
import { browser } from './browser-shim';

const cache: KV = {
  async get<T>(key: string) {
    return (await browser.storage.local.get(key))[key] as T | undefined;
  },
  async set(key, value) {
    await browser.storage.local.set({ [key]: value });
  },
};

const ready = ensureLibrary(db, new Date()).catch(() => undefined);
const repos = makeRepos(db);
const local = makeLookupLocal(db);
const remote = makeRemoteLookup({
  fetch: (url, init) => fetch(url, init),
  cache,
  prefs: readPrefs,
  translator: async () => (await repos.settingsRepo.get()).translator,
});

async function run(msg: ToBackground): Promise<unknown> {
  switch (msg.type) {
    case 'PING':
      return { version: browser.runtime.getManifest().version };
    case 'LOOKUP': {
      const t0 = performance.now();
      await ready;
      const [r, l] = await Promise.all([remote(msg.req, new Date()), local.local(msg.req)]);
      return { ...msg.req, ...r, ...l, ms: Math.round(performance.now() - t0) } satisfies LookupResult;
    }
    case 'SAVE_NOTE':
      await ready;
      return local.save(msg.input, new Date());
    case 'SET_TRANSLATOR':
      await repos.settingsRepo.update({ translator: msg.translator }, new Date());
      return true;
    case 'OPEN_APP':
      location.hash = msg.hash || '#/';
      return true;
    default:
      return false; // nhắc học, nhại theo ở side panel… không có ở bản web
  }
}

export async function handle(msg: ToBackground): Promise<Reply<unknown>> {
  try {
    return { ok: true, value: await run(msg) };
  } catch (e) {
    return { ok: false, error: (e as Error)?.message ?? String(e) };
  }
}
