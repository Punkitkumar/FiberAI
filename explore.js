const sqlite3 = require('sqlite3').verbose();
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');

async function exploreDatabase() {
  const db = new sqlite3.Database('./data/data.db');
  const dbAll = promisify(db.all.bind(db));

  try {
    const techDataContent = await fs.readFile(path.join(process.cwd(), 'data', 'techData.sample.json'), 'utf-8');
    const techData = techDataContent.split('\n').map(line => line.trim()).filter(Boolean).map(line => JSON.parse(line));

    for (let i = 0; i < 5; i++) {
      const domain = techData[i].D;
      const rows = await dbAll('SELECT * FROM companies WHERE domain = ?', [domain]);
      if (rows.length > 0) {
        console.log(`Domain ${domain} found in companies table.`);
      } else {
        console.log(`Domain ${domain} NOT found in companies table.`);
      }
    }
  } catch (err) {
    console.error(err);
  } finally {
    db.close();
  }
}

exploreDatabase();
