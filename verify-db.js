const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(process.cwd(), 'data', 'data.db'));

db.serialize(() => {
  db.get(`SELECT COUNT(*) as count FROM companies`, (err, row) => {
    if (err) console.error(err);
    else console.log(`Companies: ${row.count}`);
  });
  
  db.get(`SELECT COUNT(*) as count FROM technologies`, (err, row) => {
    if (err) console.error(err);
    else console.log(`Technologies: ${row.count}`);
  });
  
  db.get(`SELECT COUNT(*) as count FROM company_technologies`, (err, row) => {
    if (err) console.error(err);
    else console.log(`Company-Technology Links: ${row.count}`);
  });
  
  db.all(`SELECT * FROM companies LIMIT 3`, (err, rows) => {
    if (err) console.error(err);
    else console.log('Sample companies:', rows);
  });
});

db.close();
