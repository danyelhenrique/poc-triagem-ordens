import pg from 'pg';
import type { Case } from './workflow.js';

export interface Repo { save(c: Case): Promise<void>; get(id: string): Promise<Case | undefined>; list(): Promise<Case[]> }

export function memoryRepo(): Repo {
  const map = new Map<string, Case>();
  return { save: async (c) => void map.set(c.id, c), get: async (id) => map.get(id), list: async () => [...map.values()] };
}

export async function pgRepo(url: string): Promise<Repo> {
  const db = new pg.Pool({ connectionString: url });
  await db.query('create table if not exists casos_v2 (id text primary key, dados jsonb not null)');
  return {
    save: async (c) => void (await db.query('insert into casos_v2 values ($1,$2) on conflict (id) do update set dados=$2', [c.id, c])),
    get: async (id) => (await db.query('select dados from casos_v2 where id=$1', [id])).rows[0]?.dados,
    list: async () => (await db.query('select dados from casos_v2')).rows.map((r) => r.dados),
  };
}
