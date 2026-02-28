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

async function checkAllLocationFields() {
  try {
    console.log('Checking ALL location fields for comma-separated values...\n');
    
    // Check country
    console.log('=== COUNTRY ===');
    const countryCount = await queryDatabase(
      `SELECT COUNT(*) as count FROM companies WHERE country LIKE '%,%' AND country IS NOT NULL`
    );
    console.log(`Rows with commas: ${countryCount[0].count}`);
    
    // Check state
    console.log('\n=== STATE ===');
    const stateCount = await queryDatabase(
      `SELECT COUNT(*) as count FROM companies WHERE state LIKE '%,%' AND state IS NOT NULL`
    );
    console.log(`Rows with commas: ${stateCount[0].count}`);
    
    if (stateCount[0].count > 0) {
      const stateExamples = await queryDatabase(
        `SELECT DISTINCT state FROM companies WHERE state LIKE '%,%' LIMIT 10`
      );
      console.log('Examples of comma-separated states:');
      stateExamples.forEach((row, idx) => {
        console.log(`${idx + 1}. "${row.state}"`);
      });
    }
    
    // Check city
    console.log('\n=== CITY ===');
    const cityCount = await queryDatabase(
      `SELECT COUNT(*) as count FROM companies WHERE city LIKE '%,%' AND city IS NOT NULL`
    );
    console.log(`Rows with commas: ${cityCount[0].count}`);
    
    if (cityCount[0].count > 0) {
      const cityExamples = await queryDatabase(
        `SELECT DISTINCT city FROM companies WHERE city LIKE '%,%' LIMIT 10`
      );
      console.log('Examples of comma-separated cities:');
      cityExamples.forEach((row, idx) => {
        console.log(`${idx + 1}. "${row.city}"`);
      });
    }
    
    // Check for country + state + city combinations
    console.log('\n=== SAMPLE COMPANY DATA ===');
    const samples = await queryDatabase(
      `SELECT id, name, domain, city, state, country FROM companies 
       WHERE (country IS NOT NULL OR state IS NOT NULL OR city IS NOT NULL)
       ORDER BY RANDOM()
       LIMIT 20`
    );
    
    samples.forEach((row) => {
      console.log(`\n${row.name} (${row.domain})`);
      console.log(`  Country: ${row.country || 'NULL'}`);
      console.log(`  State: ${row.state || 'NULL'}`);
      console.log(`  City: ${row.city || 'NULL'}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  }
}

checkAllLocationFields();
