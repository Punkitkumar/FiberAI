import { Kysely, SqliteDialect } from 'kysely';
import SQLite from 'sqlite3';
import { DB } from './lib/db/types';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'data.db');

async function test() {
  const db = new Kysely<DB>({
    dialect: new SqliteDialect({
      database: new SQLite.Database(DB_PATH),
    }),
  });

  try {
    const techs = await db.selectFrom('technologies').select(['id', 'name', 'category']).limit(3).execute();
    console.log('Kysely result:', techs);
    
    const categories = await db.selectFrom('companies').select('category').distinct().execute();
    console.log('Categories:', categories);
  } catch (error) {
    console.error('Error:', error);
  }
}

test();
