const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { verificarToken } = require('../src/config/authMiddleware');

process.env.JWT_SECRET = 'test-secret-with-enough-entropy';

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('rejects requests without a bearer token', () => {
  const res = response();
  verificarToken()({ headers: {} }, res, () => assert.fail('não deveria autorizar'));
  assert.equal(res.statusCode, 401);
});

test('rejects malformed authorization headers', () => {
  const res = response();
  verificarToken()({ headers: { authorization: 'Basic token' } }, res, () => assert.fail('não deveria autorizar'));
  assert.equal(res.statusCode, 401);
});

test('rejects valid tokens that do not have the required profile', () => {
  const token = jwt.sign({ id: 8, perfil: 'RECEP' }, process.env.JWT_SECRET);
  const res = response();
  verificarToken(['VET'])({ headers: { authorization: `Bearer ${token}` } }, res, () => assert.fail('não deveria autorizar'));
  assert.equal(res.statusCode, 403);
});

test('attaches the authenticated user and permits an allowed profile', () => {
  const token = jwt.sign({ id: 9, perfil: 'VET' }, process.env.JWT_SECRET);
  const req = { headers: { authorization: `Bearer ${token}` } };
  let continued = false;
  verificarToken(['VET'])(req, response(), () => { continued = true; });
  assert.equal(continued, true);
  assert.equal(req.usuario.id, 9);
});
