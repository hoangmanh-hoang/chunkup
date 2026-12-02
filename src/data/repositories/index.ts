import { countTables, exportAll, importAll } from '../backup';
import { type ChunkUpDB, db } from '../db';
import { makeCardsRepo } from './cardsRepo';
import { makeLibraryRepo } from './libraryRepo';
import { makeLogsRepo } from './logsRepo';
import { makeNotesRepo } from './notesRepo';
import { makeSettingsRepo } from './settingsRepo';

/** Cửa duy nhất để đọc/ghi DB; truyền DB riêng khi test */
export const makeRepos = (database: ChunkUpDB) => ({
  libraryRepo: makeLibraryRepo(database),
  notesRepo: makeNotesRepo(database),
  cardsRepo: makeCardsRepo(database),
  logsRepo: makeLogsRepo(database),
  settingsRepo: makeSettingsRepo(database),
  backupRepo: {
    exportAll: (now: Date) => exportAll(database, now),
    importAll: (data: unknown) => importAll(database, data),
    countTables: () => countTables(database),
  },
});

export const { libraryRepo, notesRepo, cardsRepo, logsRepo, settingsRepo, backupRepo } = makeRepos(db);
