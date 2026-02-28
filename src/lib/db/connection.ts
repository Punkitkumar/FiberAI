import { Kysely, SqliteDialect } from 'kysely';
import SQLite from 'sqlite3';
import { DB } from './types';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'data.db');

let db: Kysely<DB> | null = null;

export function getDatabase(): Kysely<DB> {
  if (!db) {
    db = new Kysely<DB>({
      dialect: new SqliteDialect({
        database: new SQLite.Database(DB_PATH) as any,
      }),
    });
  }
  return db;
}
