import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { api } from '../src/api.js';
import { memoryRepo, pgRepo } from '../src/repo.js';
import { intact } from '../src/workflow.js';

const texto = 'Processo 0000001-00.2030.8.19.0001, CPF 123.456.789-09, de 01/01/2030 a 30/06/2030.';

test('fluxo completo com perfis, trilha e exportação', async () => {
  const repo = process.env.DATABASE_URL ? await pgRepo(process.env.DATABASE_URL) : memoryRepo();
  const server = api(repo, { op: { name: 'ana', role: 'operador' }, ap: { name: 'bia', role: 'aprovador' } });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/casos`;
  const call = (path: string, token: string, method = 'GET', body?: object) =>
    fetch(base + path, { method, headers: { authorization: `Bearer ${token}` }, ...(body && { body: JSON.stringify(body) }) });

  assert.equal((await call('', 'x')).status, 401);
  const c: any = await (await call('', 'op', 'POST', { texto })).json();
  assert.equal((await call(`/${c.id}/aprovar`, 'op', 'POST')).status, 403);
  assert.equal((await call(`/${c.id}/exportar`, 'ap', 'POST')).status, 422);
  assert.equal((await call(`/${c.id}/aprovar`, 'ap', 'POST')).status, 200);
  assert.match(await (await call(`/${c.id}/exportar`, 'ap', 'POST')).text(), /0000001-00/);
  const final: any = await (await call(`/${c.id}`, 'ap')).json();
  assert.equal(final.trilhaIntegra, true);
  final.audit[1].actor = 'outro';
  assert.equal(intact(final), false);
  server.close();
  if (process.env.DATABASE_URL) setImmediate(() => process.exit(0));
});
