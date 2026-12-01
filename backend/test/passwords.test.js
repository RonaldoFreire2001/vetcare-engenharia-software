const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../src/shared/passwords');

test('hashes new passwords and verifies them without storing plaintext', async () => {
  const hashed = await hashPassword('senha-segura-123');
  assert.match(hashed, /^scrypt\$/);
  assert.equal(hashed.includes('senha-segura-123'), false);
  assert.equal(await verifyPassword('senha-segura-123', hashed), true);
  assert.equal(await verifyPassword('senha-incorreta', hashed), false);
});

test('supports existing legacy passwords for gradual migration', async () => {
  assert.equal(await verifyPassword('senha-antiga', 'senha-antiga'), true);
  assert.equal(await verifyPassword('outra-senha', 'senha-antiga'), false);
});
