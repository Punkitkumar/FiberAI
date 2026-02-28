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

async function checkCountriesDetail() {
  try {
    console.log('Checking country field details...\n');
    
    // Get sample of country values
    const samples = await queryDatabase(
      'SELECT DISTINCT country FROM companies WHERE country IS NOT NULL ORDER BY country LIMIT 20'
    );
    
    console.log('Sample country values:');
    samples.forEach((row, idx) => {
      const hasComma = row.country?.includes(',');
      console.log(`${idx + 1}. "${row.country}" ${hasComma ? '⚠️  COMMA-SEPARATED' : ''}`);
    });
    
    // Check for comma-separated values
    const commaCount = await queryDatabase(
      `SELECT COUNT(*) as count FROM companies WHERE country LIKE '%,%' AND country IS NOT NULL`
    );
    
    console.log(`\nRows with comma-separated countries: ${commaCount[0].count}`);
    
    // Get examples of comma-separated
    if (commaCount[0].count > 0) {
      const examples = await queryDatabase(
        `SELECT DISTINCT country FROM companies WHERE country LIKE '%,%' LIMIT 10`
      );
      console.log('\nExamples of comma-separated countries:');
      examples.forEach((row, idx) => {
        console.log(`${idx + 1}. "${row.country}"`);
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkCountriesDetail();
