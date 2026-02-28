import { Kysely, SqliteDialect } from 'kysely';
import * as SQLite from 'sqlite3';
import { DB } from './lib/db/types';
import path from 'path';
import fs from 'fs/promises';
import axios from 'axios';
import AdmZip from 'adm-zip';
import readline from 'readline';
import { createReadStream } from 'fs';

const sqlite = SQLite.verbose();

const DATA_URL = 'https://fiber-challenges.s3.us-east-1.amazonaws.com/sample-data.zip';
const DATA_DIR = path.join(process.cwd(), 'data');
const ZIP_PATH = path.join(DATA_DIR, 'sample-data.zip');
const DB_PATH = path.join(DATA_DIR, 'data.db');

async function convertFilesToUTF8() {
    console.log('Converting files to UTF-8...');
    const files = ['metaData.sample.json', 'techIndex.sample.json', 'techData.sample.json'];
    for (const file of files) {
        const filePath = path.join(DATA_DIR, file);
        try {
            let buffer = await fs.readFile(filePath);
            if (buffer[0] === 0xff && buffer[1] === 0xfe) { // UTF-16 LE BOM
                const content = buffer.slice(2).toString('utf16le');
                await fs.writeFile(filePath, content, 'utf-8');
            }
        } catch (error) {
            console.error(`Error converting file ${file}:`, error);
        }
    }
}

async function downloadAndUnzip() {
    console.log('Creating data directory...');
    await fs.mkdir(DATA_DIR, { recursive: true });

    if (await fileExists(path.join(DATA_DIR, 'metaData.sample.json'))) {
        console.log('Data files already exist, skipping download.');
        await convertFilesToUTF8();
        return;
    }

    console.log(`Downloading data from ${DATA_URL}...`);
    const response = await axios({
        url: DATA_URL,
        method: 'GET',
        responseType: 'arraybuffer',
    });

    console.log(`Writing zip file to ${ZIP_PATH}...`);
    await fs.writeFile(ZIP_PATH, response.data);

    console.log('Unzipping data...');
    const zip = new AdmZip(ZIP_PATH);
    zip.extractAllTo(DATA_DIR, true);

    await convertFilesToUTF8();

    console.log('Cleaning up zip file...');
    await fs.unlink(ZIP_PATH);
}

async function fileExists(filePath: string): Promise<boolean> {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function parseJsonlFile(filePath: string): Promise<any[]> {
    const fileStream = createReadStream(filePath);
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    const parsedData: any[] = [];
    for await (const line of rl) {
        if (line.trim() === '') {
            continue;
        }
        try {
            const jsonObject = JSON.parse(line);
            parsedData.push(jsonObject);
        } catch (error) {
            console.error(`Error parsing JSON on line: ${line}. Error: ${(error as Error).message}`);
        }
    }
    return parsedData;
}

async function loadJSONData() {
    console.log('Loading JSON data...');
    const metaData = await parseJsonlFile(path.join(DATA_DIR, 'metaData.sample.json'));
    const techData = await parseJsonlFile(path.join(DATA_DIR, 'techData.sample.json'));
    
    let techIndexContent = await fs.readFile(path.join(DATA_DIR, 'techIndex.sample.json'), 'utf-8');
    techIndexContent = techIndexContent.replace(/,(\s*?[\}\]])/g, '$1');
    const techIndex = JSON.parse(techIndexContent);
    
    return { metaData, techData, techIndex };
}

async function createDatabase(data: { metaData: any[], techData: any[], techIndex: any[] }) {
    const { metaData, techData, techIndex } = data;
    console.log('Deleting old database file if it exists...');
    await fs.unlink(DB_PATH).catch((err) => {
        if (err.code !== 'ENOENT') {
            console.error('Error deleting database file:', err);
            throw err;
        }
    });

    console.log(`Initializing database at ${DB_PATH}...`);
    
    // Use a promise-based wrapper for sqlite3
    const dbInstance = new sqlite.Database(DB_PATH);
    
    const run = (sql: string, params: any[] = []): Promise<void> => {
        return new Promise((resolve, reject) => {
            dbInstance.run(sql, params, (err: any) => {
                if (err) reject(err);
                else resolve();
            });
        });
    };
    
    const all = (sql: string, params: any[] = []): Promise<any[]> => {
        return new Promise((resolve, reject) => {
            dbInstance.all(sql, params, (err: any, rows: any[]) => {
                if (err) reject(err);
                else resolve(rows || []);
            });
        });
    };

    try {
        console.log("Creating 'companies' table...");
        await run(`
            CREATE TABLE companies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                domain TEXT NOT NULL UNIQUE,
                name TEXT,
                phoneNumber TEXT,
                city TEXT,
                state TEXT,
                country TEXT,
                zip TEXT,
                category TEXT,
                techCount INTEGER DEFAULT 0
            )
        `);
        console.log("Finished creating 'companies' table.");

        console.log("Creating 'technologies' table...");
        await run(`
            CREATE TABLE technologies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                category TEXT NOT NULL,
                description TEXT,
                link TEXT,
                parent TEXT
            )
        `);
        console.log("Finished creating 'technologies' table.");
            
        console.log("Creating 'company_technologies' table...");
        await run(`
            CREATE TABLE company_technologies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                companyId INTEGER NOT NULL REFERENCES companies(id),
                technologyId INTEGER NOT NULL REFERENCES technologies(id),
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("Finished creating 'company_technologies' table.");
            
        console.log('Inserting technologies...');
        const technologiesToInsert = techIndex.map((tech: any) => [
            tech.Name,
            tech.Category,
            tech.Description || null,
            tech.Link || null,
            tech.Parent || null,
        ]);
        
        if (technologiesToInsert.length > 0) {
            const batchSize = 100;
            for (let i = 0; i < technologiesToInsert.length; i += batchSize) {
                const batch = technologiesToInsert.slice(i, i + batchSize);
                const placeholders = batch.map(() => '(?, ?, ?, ?, ?)').join(',');
                const flatParams = batch.flat();
                await run(
                    `INSERT INTO technologies (name, category, description, link, parent) VALUES ${placeholders}`,
                    flatParams
                );
            }
        }
        console.log('Finished inserting technologies.');

        console.log('Inserting companies...');
        const allDomains = new Set([
            ...techData.map((entry: any) => entry.D),
            ...metaData.map((company: any) => company.D)
        ]);

        const companiesToInsert = Array.from(allDomains);

        if (companiesToInsert.length > 0) {
            const batchSize = 100;
            for (let i = 0; i < companiesToInsert.length; i += batchSize) {
                const batch = companiesToInsert.slice(i, i + batchSize);
                const placeholders = batch.map(() => '(?)').join(',');
                await run(
                    `INSERT INTO companies (domain) VALUES ${placeholders}`,
                    batch
                );
            }
        }
        console.log('Finished inserting companies.');

        console.log('Updating companies with metadata...');
        for (const company of metaData) {
            await run(
                `UPDATE companies SET name = ?, phoneNumber = ?, city = ?, state = ?, country = ?, zip = ?, category = ? WHERE domain = ?`,
                [
                    company.CN || null,
                    company.T ? company.T[0] : null,
                    company.C || null,
                    company.ST || null,
                    company.CO || null,
                    company.Z || null,
                    company.CAT || null,
                    company.D
                ]
            );
        }
        console.log('Finished updating companies with metadata.');
        
        console.log('Linking companies and technologies...');
        const allCompanies = await all('SELECT id, domain FROM companies');
        const allTechs = await all('SELECT id, name FROM technologies');

        const companyMap = new Map(allCompanies.map((c: any) => [c.domain, c.id]));
        const techMap = new Map(allTechs.map((t: any) => [t.name, t.id]));

        const links: [number, number][] = [];
        for (const entry of techData) {
            const companyId = companyMap.get(entry.D);
            if (companyId && entry.T) {
                for (const tech of entry.T) {
                    const technologyId = techMap.get(tech.N);
                    if (technologyId) {
                        links.push([companyId, technologyId]);
                    }
                }
            }
        }
        
        if (links.length > 0) {
            const batchSize = 100;
            for (let i = 0; i < links.length; i += batchSize) {
                const batch = links.slice(i, i + batchSize);
                const placeholders = batch.map(() => '(?, ?)').join(',');
                const flatParams = batch.flat();
                await run(
                    `INSERT INTO company_technologies (companyId, technologyId) VALUES ${placeholders}`,
                    flatParams
                );
            }
        }
        console.log('Finished linking companies and technologies.');

        console.log('Calculating and updating technology counts...');
        const techCounts = await all(`
            SELECT companyId, COUNT(technologyId) as count 
            FROM company_technologies 
            GROUP BY companyId
        `);

        for (const row of techCounts) {
            await run(
                `UPDATE companies SET techCount = ? WHERE id = ?`,
                [row.count, row.companyId]
            );
        }
        console.log('Finished calculating and updating technology counts.');
        console.log('Database setup complete.');
    } catch (error) {
        console.error('Error creating database:', error);
        throw error;
    } finally {
        dbInstance.close((err) => {
            if (err) {
                console.error('Error closing database:', err);
            }
        });
        
        // Wait a bit for the database to close
        await new Promise(resolve => setTimeout(resolve, 100));
    }
}
async function main() {
    try {
        await downloadAndUnzip();
        const data = await loadJSONData();
        await createDatabase(data);
        console.log('Setup completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('An error occurred during setup:', error);
        process.exit(1);
    }
}

main();
