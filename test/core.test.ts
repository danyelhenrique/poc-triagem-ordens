import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approve, extractByRules, open, validate } from '../src/core.js';

const text = 'Processo 0000001-00.2030.8.19.0001, CPF 123.456.789-09, de 01/01/2030 a 30/06/2030.';

test('extrai, valida e exige aprovação humana', () => {
  const c = open(validate(extractByRules(text), text));
  assert.equal(c.status, 'pendente');
  assert.throws(() => approve(c, 'sistema'));
  assert.equal(approve(c, 'analista').audit.length, 2);
});

test('guardrail rejeita valor inventado pelo modelo', () => {
  const fake = { ...extractByRules(text), documento: '999.999.999-99' };
  assert.throws(() => validate(fake, text), /não encontrado/);
});
