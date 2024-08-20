import { createHash, randomUUID } from 'node:crypto';
import type { Order } from './core.js';

export type Status = 'pendente' | 'aprovado' | 'rejeitado' | 'exportado';
export interface Event { at: string; actor: string; action: string; hash: string }
export interface Case { id: string; order: Order; status: Status; prazo: string; audit: Event[] }

const NEXT: Record<Status, Status[]> = { pendente: ['aprovado', 'rejeitado'], aprovado: ['exportado'], rejeitado: [], exportado: [] };

// Trilha encadeada: alterar um evento antigo quebra os hashes seguintes
const digest = (prev: string, at: string, actor: string, action: string) =>
  createHash('sha256').update(JSON.stringify([prev, at, actor, action])).digest('hex');

function event(audit: Event[], actor: string, action: string): Event {
  const at = new Date().toISOString();
  return { at, actor, action, hash: digest(audit.at(-1)?.hash ?? '', at, actor, action) };
}

export const intact = (c: Case) => c.audit.every((e, i) => e.hash === digest(c.audit[i - 1]?.hash ?? '', e.at, e.actor, e.action));

export function create(order: Order, actor: string, days = 30): Case {
  const prazo = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  return { id: randomUUID(), order, status: 'pendente', prazo, audit: [event([], actor, 'recebido')] };
}

export function move(c: Case, to: Status, actor: string): Case {
  if (!NEXT[c.status].includes(to)) throw new Error(`transição inválida: ${c.status} -> ${to}`);
  if (to === 'aprovado' && actor === c.audit[0]!.actor) throw new Error('quem registrou não pode aprovar');
  return { ...c, status: to, audit: [...c.audit, event(c.audit, actor, to)] };
}

export const overdue = (c: Case, today = new Date().toISOString().slice(0, 10)) => c.status !== 'exportado' && c.status !== 'rejeitado' && c.prazo < today;

export const toCsv = (c: Case) =>
  `processo;documento;inicio;fim\n${[c.order.processo, c.order.documento, c.order.inicio, c.order.fim].join(';')}\n`;
