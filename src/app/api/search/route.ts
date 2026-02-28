import { NextRequest, NextResponse } from 'next/server';
import sqlite3 from 'sqlite3';
import path from 'path';
import { SearchFilters, SearchResult } from '@/lib/search/searchEngine';

const DB_PATH = path.join(process.cwd(), 'data', 'data.db');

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

function runDatabase(sql: string, params: any[] = []): Promise<void> {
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

async function searchCompanies(
  filters: SearchFilters,
  limit: number = 50,
  offset: number = 0
): Promise<{ results: SearchResult[]; total: number }> {
  let whereConditions: string[] = ['1=1'];
  let params: any[] = [];

  // Apply basic filters
  if (filters.companyName) {
    whereConditions.push('name LIKE ?');
    params.push(`%${filters.companyName}%`);
  }

  if (filters.domain) {
    whereConditions.push('domain LIKE ?');
    params.push(`%${filters.domain}%`);
  }

  if (filters.category) {
    whereConditions.push('category LIKE ?');
    params.push(`%${filters.category}%`);
  }

  if (filters.countries && filters.countries.length > 0) {
    const countryPlaceholders = filters.countries.map(() => '?').join(',');
    whereConditions.push(`UPPER(TRIM(country)) IN (${countryPlaceholders})`);
    params.push(...filters.countries.map(c => c.toUpperCase()));
  }

  if (filters.techCountMin !== undefined) {
    whereConditions.push('techCount >= ?');
    params.push(filters.techCountMin);
  }

  if (filters.techCountMax !== undefined) {
    whereConditions.push('techCount <= ?');
    params.push(filters.techCountMax);
  }

  // Build the base query
  let baseWhere = whereConditions.join(' AND ');

  // Handle technology filters
  if ((filters.includeTechnologies && filters.includeTechnologies.length > 0) || 
      (filters.excludeTechnologies && filters.excludeTechnologies.length > 0)) {
    
    // Get technology IDs
    const allTechs = await queryDatabase<{ id: number; name: string }>(
      'SELECT id, name FROM technologies WHERE name IN (' + 
      [...(filters.includeTechnologies || []), ...(filters.excludeTechnologies || [])].map(() => '?').join(',') + 
      ')',
      [...(filters.includeTechnologies || []), ...(filters.excludeTechnologies || [])]
    );
    
    const techMap = new Map(allTechs.map((t) => [t.name, t.id]));
    
    // Include technologies
    if (filters.includeTechnologies && filters.includeTechnologies.length > 0) {
      const includeTechIds = filters.includeTechnologies
        .map((name) => techMap.get(name))
        .filter((id): id is number => id !== undefined);
      
      if (includeTechIds.length > 0) {
        if (filters.requireAllIncluded) {
          // Must have ALL technologies
          const placeholders = includeTechIds.map(() => '?').join(',');
          baseWhere += ` AND id IN (
            SELECT companyId FROM company_technologies 
            WHERE technologyId IN (${placeholders})
            GROUP BY companyId
            HAVING COUNT(DISTINCT technologyId) = ${includeTechIds.length}
          )`;
          params.push(...includeTechIds);
        } else {
          // Must have AT LEAST ONE technology
          const placeholders = includeTechIds.map(() => '?').join(',');
          baseWhere += ` AND id IN (
            SELECT DISTINCT companyId FROM company_technologies 
            WHERE technologyId IN (${placeholders})
          )`;
          params.push(...includeTechIds);
        }
      }
    }
    
    // Exclude technologies
    if (filters.excludeTechnologies && filters.excludeTechnologies.length > 0) {
      const excludeTechIds = filters.excludeTechnologies
        .map((name) => techMap.get(name))
        .filter((id): id is number => id !== undefined);
      
      if (excludeTechIds.length > 0) {
        const placeholders = excludeTechIds.map(() => '?').join(',');
        baseWhere += ` AND id NOT IN (
          SELECT DISTINCT companyId FROM company_technologies 
          WHERE technologyId IN (${placeholders})
        )`;
        params.push(...excludeTechIds);
      }
    }
  }

  // Get total count
  const countSql = `SELECT COUNT(*) as count FROM companies WHERE ${baseWhere}`;
  const countResult = await queryDatabase<{ count: number }>(countSql, params);
  const total = countResult[0]?.count || 0;

  // Get paginated results
  const resultsSql = `
    SELECT id, domain, name, phoneNumber, city, state, country, zip, category, techCount
    FROM companies
    WHERE ${baseWhere}
    ORDER BY techCount DESC
    LIMIT ? OFFSET ?
  `;
  const results = await queryDatabase<SearchResult>(
    resultsSql,
    [...params, limit, offset]
  );

  // Fetch technologies for each company
  const resultsWithTechs = await Promise.all(
    results.map(async (company) => {
      const techs = await queryDatabase<{id: number; name: string; category: string}>(
        `
        SELECT t.id, t.name, t.category
        FROM technologies t
        INNER JOIN company_technologies ct ON t.id = ct.technologyId
        WHERE ct.companyId = ?
        `,
        [company.id]
      );
      
      return {
        ...company,
        technologies: techs,
      };
    })
  );

  return { results: resultsWithTechs, total };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { filters, limit = 50, offset = 0 } = body;

    const { results, total } = await searchCompanies(filters as SearchFilters, limit, offset);

    return NextResponse.json({
      success: true,
      data: results,
      total,
      page: Math.floor(offset / limit) + 1,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}
