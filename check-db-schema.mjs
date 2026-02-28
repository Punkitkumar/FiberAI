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

async function checkData() {
  try {
    console.log('Checking database schema and data...\n');
    
    // Get table schema
    const schema = await queryDatabase(
      "PRAGMA table_info(companies);"
    );
    
    console.log('Companies table columns:');
    schema.forEach(col => {
      console.log(`  - ${col.name} (${col.type})`);
    });
    
    console.log('\n--- Country Data Analysis ---');
    const countries = await queryDatabase(
      'SELECT DISTINCT country FROM companies WHERE country IS NOT NULL ORDER BY country ASC'
    );
    console.log(`Distinct countries: ${countries.length}`);
    countries.forEach(row => console.log(`  ${row.country}`));
    
    console.log('\n--- State Data Analysis ---');
    const states = await queryDatabase(
      'SELECT DISTINCT state FROM companies WHERE state IS NOT NULL ORDER BY state ASC LIMIT 50'
    );
    console.log(`First 50 distinct states: ${states.length > 0 ? states.length : 'None'}`);
    if (states.length > 0) {
      states.forEach(row => console.log(`  ${row.state}`));
    }
    
    console.log('\n--- Data Coverage ---');
    const stats = await queryDatabase(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN country IS NOT NULL THEN 1 ELSE 0 END) as with_country,
        SUM(CASE WHEN state IS NOT NULL THEN 1 ELSE 0 END) as with_state,
        SUM(CASE WHEN city IS NOT NULL THEN 1 ELSE 0 END) as with_city
      FROM companies`
    );
    
    const s = stats[0];
    console.log(`Total companies: ${s.total}`);
    console.log(`With country: ${s.with_country} (${((s.with_country/s.total)*100).toFixed(1)}%)`);
    console.log(`With state: ${s.with_state} (${((s.with_state/s.total)*100).toFixed(1)}%)`);
    console.log(`With city: ${s.with_city} (${((s.with_city/s.total)*100).toFixed(1)}%)`);
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkData();
