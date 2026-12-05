import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPeople, savePeople } from '../app/people.mjs';

test('migrates old setup and preserves multiple contacts after reload', () => {
  const entries = new Map([['safeword.setup', JSON.stringify({ contact: 'Asha', question: 'What tree did we plant?', answer: 'Mango' })]]);
  const store = { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value), removeItem: (key) => entries.delete(key) };
  const first = readPeople(store)[0];
  assert.equal(first.name, 'Asha');
  const people = [first, { id: 'second', name: 'Ravi', role: 'Friend', question: 'Where did we meet?', answer: 'At school' }];
  savePeople(people, store);
  assert.deepEqual(readPeople(store), people);
  assert.equal(entries.has('safeword.setup'), false);
});
