import { createServer, type IncomingMessage } from 'node:http';
import { extractByLlm, extractByRules, notify, validate } from './core.js';
import { llmOn } from './llm.js';
import type { Repo } from './repo.js';
import { create, intact, move, overdue, toCsv, type Status } from './workflow.js';

export type Users = Record<string, { name: string; role: 'operador' | 'aprovador' }>; // token -> usuário

async function body(req: IncomingMessage) {
  let s = '';
  for await (const d of req) { s += d; if (s.length > 20_000) throw new Error('corpo grande demais'); }
  return JSON.parse(s || '{}');
}

export function api(repo: Repo, users: Users) {
  return createServer(async (req, res) => {
    const send = (code: number, data: unknown, type = 'application/json') =>
      res.writeHead(code, { 'content-type': type }).end(typeof data === 'string' ? data : JSON.stringify(data));
    const user = users[req.headers.authorization?.replace('Bearer ', '') ?? ''];
    if (!user) return void send(401, { error: 'não autorizado' });
    const [, resource, id, action] = (req.url ?? '').split('/');
    if (resource !== 'casos') return void send(404, { error: 'não encontrado' });
    try {
      if (req.method === 'GET' && !id)
        return void send(200, (await repo.list()).map((c) => ({ id: c.id, status: c.status, prazo: c.prazo, atrasado: overdue(c) })));
      if (req.method === 'POST' && !id) {
        const { texto } = await body(req);
        if (typeof texto !== 'string') return void send(422, { error: 'campo texto obrigatório' });
        const c = create(validate(llmOn() ? await extractByLlm(texto) : extractByRules(texto), texto), user.name);
        await repo.save(c);
        return void send(201, c);
      }
      const found = id ? await repo.get(id) : undefined;
      if (!found) return void send(404, { error: 'caso não encontrado' });
      if (req.method === 'GET') return void send(200, { ...found, trilhaIntegra: intact(found) });
      const to = ({ aprovar: 'aprovado', rejeitar: 'rejeitado', exportar: 'exportado' } as Record<string, Status>)[action ?? ''];
      if (!to) return void send(404, { error: 'ação desconhecida' });
      if (user.role !== 'aprovador') return void send(403, { error: 'exige perfil aprovador' });
      const next = move(found, to, user.name);
      await repo.save(next);
      await notify(to).catch(() => console.error('webhook indisponível'));
      return void (to === 'exportado' ? send(200, toCsv(next), 'text/csv') : send(200, next));
    } catch (e) {
      send(422, { error: (e as Error).message });
    }
  });
}
