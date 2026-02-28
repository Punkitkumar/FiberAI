import type { ColumnType } from "kysely";

export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;

export interface Companies {
  id: Generated<number>;
  domain: string;
  name: string | null;
  phoneNumber: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zip: string | null;
  category: string | null;
  techCount: number | null;
}

export interface CompanyTechnologies {
  id: Generated<number>;
  companyId: number;
  technologyId: number;
}

export interface Technologies {
  id: Generated<number>;
  name: string;
  category: string;
  description: string | null;
  link: string | null;
  parent: string | null;
}

export interface DB {
  companies: Companies;
  technologies: Technologies;
  company_technologies: CompanyTechnologies;
}
