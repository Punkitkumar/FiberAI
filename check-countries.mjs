import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'data', 'data.db');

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

async function checkCountries() {
  try {
    console.log('Checking countries in database...\n');
    
    const allCountries = await queryDatabase(
      'SELECT DISTINCT country FROM companies WHERE country IS NOT NULL ORDER BY country ASC'
    );
    
    console.log(`Total distinct countries: ${allCountries.length}`);
    console.log('\nAll countries:');
    allCountries.forEach((row, index) => {
      console.log(`${index + 1}. ${row.country}`);
    });
    
    // Also check for null countries
    const nullCount = await queryDatabase(
      'SELECT COUNT(*) as count FROM companies WHERE country IS NULL'
    );
    console.log(`\nRows with NULL country: ${nullCount[0].count}`);
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkCountries();
