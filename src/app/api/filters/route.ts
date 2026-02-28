import { NextResponse } from 'next/server';
import sqlite3 from 'sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'data.db');

interface Technology {
  id: number;
  name: string;
  category: string;
}

function queryDatabase<T>(sql: string, params: any[] = []): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DB_PATH);
    db.all(sql, params, (err, rows) => {
      db.close((closeErr) => {
        if (err) reject(err);
        else if (closeErr) reject(closeErr);
        else resolve((rows || []) as T[]);
      });
    });
  });
}

export async function GET() {
  try {
    const technologies = await queryDatabase<Technology>(
      'SELECT id, name, category FROM technologies ORDER BY name ASC'
    );

    const categories = await queryDatabase<{ category: string }>(
      'SELECT DISTINCT category FROM companies WHERE category IS NOT NULL ORDER BY category ASC'
    );

    const countries = await queryDatabase<{ country: string }>(
      'SELECT DISTINCT UPPER(TRIM(country)) as country FROM companies WHERE country IS NOT NULL AND TRIM(country) != "" ORDER BY country ASC'
    );

    return NextResponse.json({
      success: true,
      data: {
        technologies,
        categories: categories.map((c) => c.category),
        countries: [...new Set(countries.map((c) => c.country))].sort(), // Remove duplicates and ensure unique
      },
    });
  } catch (error) {
    console.error('Filter options error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}
