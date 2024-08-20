import pg from 'pg';
import { approve, extractByLlm, extractByRules, notify, open, validate } from './core.js';
import { llmOn } from './llm.js';

const text = `ORDEM FICTÍCIA. Processo 0000001-00.2030.8.19.0001. Afastar o sigilo de CPF 123.456.789-09
no período de 01/01/2030 a 30/06/2030.`;

const order = validate(llmOn() ? await extractByLlm(text) : extractByRules(text), text);
let c = open(order);
if (process.argv[2]) c = approve(c, process.argv[2]);
console.log(c);
await notify(c.status);

if (process.env.DATABASE_URL) {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  await db.query('create table if not exists casos (id serial primary key, dados jsonb not null)');
  await db.query('insert into casos (dados) values ($1)', [c]);
  await db.end();
}
