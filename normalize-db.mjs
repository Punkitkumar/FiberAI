import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'data', 'data.db');

function runDatabase(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH);
    db.run(sql, params, (err) => {
      db.close((closeErr) => {
        if (err) reject(err);
        else if (closeErr) reject(closeErr);
        else resolve();
      });
    });
  });
}

function queryDatabase(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH);
    db.all(sql, params, (err, rows) => {
      db.close((closeErr) => {
        if (err) reject(err);
        else if (closeErr) reject(closeErr);
        else resolve(rows || []);
      });
    });
  });
}

async function normalizeCountries() {
  try {
    console.log('Normalizing country data in database...\n');
    
    // First, check current state
    const before = await queryDatabase(
      'SELECT DISTINCT country FROM companies WHERE country IS NOT NULL ORDER BY country ASC'
    );
    console.log('Before normalization:');
    before.forEach((row) => console.log(`  ${row.country}`));
    
    // Normalize all countries to uppercase
    console.log('\nNormalizing countries to uppercase...');
    await runDatabase(
      'UPDATE companies SET country = UPPER(TRIM(country)) WHERE country IS NOT NULL'
    );
    
    // Check after
    const after = await queryDatabase(
      'SELECT DISTINCT country FROM companies WHERE country IS NOT NULL ORDER BY country ASC'
    );
    console.log('\nAfter normalization:');
    after.forEach((row) => console.log(`  ${row.country}`));
    
    console.log('\n✅ Database normalization complete!');
    
  } catch (error) {
    console.error('Error normalizing database:', error);
  }
}

normalizeCountries();
