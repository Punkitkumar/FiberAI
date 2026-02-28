import { Kysely } from 'kysely';
import { DB } from '../db/types';

export interface SearchFilters {
  // Metadata filters
  companyName?: string;
  domain?: string;
  category?: string;
  countries?: string[]; // Changed to array for multiple selection
  requireAnyCountry?: boolean; // OR logic for countries (if true, matches any; if false, matches all)
  
  // Technology filters
  includeTechnologies?: string[];
  excludeTechnologies?: string[];
  requireAllIncluded?: boolean; // AND vs OR for include
  
  // Stats filters
  techCountMin?: number;
  techCountMax?: number;
  techCountByCategory?: {
    category: string;
    minCount: number;
    maxCount?: number;
  }[];
}

export interface SearchResult {
  id: number;
  domain: string;
  name: string | null;
  phoneNumber: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zip: string | null;
  category: string | null;
  techCount: number | null;
  technologies?: Array<{
    id: number;
    name: string;
    category: string;
  }>;
}

export async function searchCompanies(
  db: Kysely<DB>,
  filters: SearchFilters,
  limit: number = 50,
  offset: number = 0
): Promise<{ results: SearchResult[]; total: number }> {
  let query = db.selectFrom('companies');
  
  // Apply basic filters
  if (filters.companyName) {
    query = query.where('name', 'like', `%${filters.companyName}%`);
  }
  
  if (filters.domain) {
    query = query.where('domain', 'like', `%${filters.domain}%`);
  }
  
  if (filters.category) {
    query = query.where('category', 'like', `%${filters.category}%`);
  }
  
  if (filters.country) {
    query = query.where('country', '=', filters.country);
  }
  
  // Apply tech count filters
  if (filters.techCountMin !== undefined) {
    query = query.where('techCount', '>=', filters.techCountMin);
  }
  
  if (filters.techCountMax !== undefined) {
    query = query.where('techCount', '<=', filters.techCountMax);
  }
  
  // Handle technology filters
  if (filters.includeTechnologies && filters.includeTechnologies.length > 0) {
    const techQueries = filters.includeTechnologies.map(async (techName) => {
      const tech = await db
        .selectFrom('technologies')
        .where('name', '=', techName)
        .select('id')
        .executeTakeFirst();
      
      if (tech) {
        return db
          .selectFrom('company_technologies')
          .where('technologyId', '=', tech.id)
          .select('companyId')
          .execute();
      }
      return [];
    });
    
    const companyIds = await Promise.all(techQueries);
    
    if (filters.requireAllIncluded) {
      // AND: company must have all technologies
      const commonIds = companyIds[0]
        ? companyIds
            .reduce((acc, ids) => {
              const idSet = new Set(ids.map((row) => row.companyId));
              return acc.filter((id) => idSet.has(id.companyId));
            })
            .map((row) => row.companyId)
        : [];
      
      if (commonIds.length === 0) {
        query = query.where('id', '=', -1); // Return empty result
      } else {
        query = query.where('id', 'in', commonIds);
      }
    } else {
      // OR: company must have at least one technology
      const allIds = Array.from(new Set(companyIds.flat().map((row) => row.companyId)));
      
      if (allIds.length === 0) {
        query = query.where('id', '=', -1); // Return empty result
      } else {
        query = query.where('id', 'in', allIds);
      }
    }
  }
  
  // Handle exclude technologies
  if (filters.excludeTechnologies && filters.excludeTechnologies.length > 0) {
    for (const techName of filters.excludeTechnologies) {
      const tech = await db
        .selectFrom('technologies')
        .where('name', '=', techName)
        .select('id')
        .executeTakeFirst();
      
      if (tech) {
        const companyIdsWithTech = await db
          .selectFrom('company_technologies')
          .where('technologyId', '=', tech.id)
          .select('companyId')
          .execute();
        
        const idsToExclude = companyIdsWithTech.map((row) => row.companyId);
        if (idsToExclude.length > 0) {
          query = query.where('id', 'not in', idsToExclude);
        }
      }
    }
  }
  
  // Get total count
  const countResult = await query.select((eb) => eb.fn.count<number>('id').as('count')).executeTakeFirst();
  const total = countResult?.count || 0;
  
  // Get paginated results
  const results = await query
    .select([
      'id',
      'domain',
      'name',
      'phoneNumber',
      'city',
      'state',
      'country',
      'zip',
      'category',
      'techCount',
    ])
    .limit(limit)
    .offset(offset)
    .orderBy('techCount', 'desc')
    .execute();
  
  // Fetch technologies for each company
  const resultsWithTechs = await Promise.all(
    results.map(async (company) => {
      const technologies = await db
        .selectFrom('company_technologies')
        .innerJoin('technologies', 'technologies.id', 'company_technologies.technologyId')
        .where('company_technologies.companyId', '=', company.id)
        .select(['technologies.id', 'technologies.name', 'technologies.category'])
        .execute();
      
      return {
        ...company,
        technologies,
      };
    })
  );
  
  return { results: resultsWithTechs, total };
}

export async function getAllTechnologies(db: Kysely<DB>): Promise<Array<{id: number; name: string; category: string}>> {
  return await db
    .selectFrom('technologies')
    .select(['id', 'name', 'category'])
    .orderBy('name', 'asc')
    .execute();
}

export async function getAllCategories(db: Kysely<DB>): Promise<string[]> {
  const results = await db
    .selectFrom('companies')
    .select('category')
    .distinct()
    .where('category', 'is not', null)
    .orderBy('category', 'asc')
    .execute();
  
  return results.map((r) => r.category).filter((c): c is string => c !== null);
}

export async function getAllCountries(db: Kysely<DB>): Promise<string[]> {
  const results = await db
    .selectFrom('companies')
    .select('country')
    .distinct()
    .where('country', 'is not', null)
    .orderBy('country', 'asc')
    .execute();
  
  return results.map((r) => r.country).filter((c): c is string => c !== null);
}
