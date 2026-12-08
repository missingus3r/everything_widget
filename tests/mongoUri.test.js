const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { setConfigString } = require(path.join('..', 'config'));
const mongo = require(path.join('..', 'finances', 'mongo'));

function tmpConfig(text) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-'));
  const file = path.join(dir, 'config.json');
  fs.writeFileSync(file, text);
  return file;
}

test('setConfigString cambia solo esa clave y deja el resto del archivo igual', () => {
  const original = '{\n  "weather": { "label": "Montevideo" },\n  "financesMongoUri": "mongodb+srv://u:vieja@a.example/x",\n  "apiKeys": [\n    { "name": "x", "key": "k\\"q" }\n  ],\n  "raro":    1\n}\n';
  const file = tmpConfig(original);
  setConfigString('financesMongoUri', 'mongodb+srv://u:nue"va@b.example/y', { file });
  const now = fs.readFileSync(file, 'utf8');
  assert.equal(JSON.parse(now).financesMongoUri, 'mongodb+srv://u:nue"va@b.example/y');
  // Mismo texto salvo el valor cambiado (formato y espacios incluidos).
  assert.equal(now, original.replace('"mongodb+srv://u:vieja@a.example/x"', JSON.stringify('mongodb+srv://u:nue"va@b.example/y')));
  // La primera vez deja la copia del original.
  assert.equal(fs.readFileSync(`${file}.bak`, 'utf8'), original);
  // La segunda no pisa esa copia.
  setConfigString('financesMongoUri', 'mongodb://otra/z', { file });
  assert.equal(fs.readFileSync(`${file}.bak`, 'utf8'), original);
});

test('setConfigString agrega la clave si no estaba', () => {
  const file = tmpConfig('{\n  "a": 1\n}\n');
  setConfigString('financesMongoUri', 'mongodb://h/x', { file });
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { financesMongoUri: 'mongodb://h/x', a: 1 });
});

test('probe da un motivo claro sin conectar a nada real', async () => {
  assert.deepEqual(await mongo.probe(''), { ok: false, error: 'la URI está vacía' });
  assert.match((await mongo.probe('http://x')).error, /tiene que empezar con mongodb/);
  const r = await mongo.probe('mongodb://u:secreta@127.0.0.1:1/x', { timeoutMs: 500 });
  assert.equal(r.ok, false);
  assert.doesNotMatch(r.error, /secreta/);
});

test('describeError nunca devuelve la contraseña', () => {
  const msg = mongo.describeError(new Error('algo raro con mongodb+srv://admin:clave123@cluster.example/x'));
  assert.doesNotMatch(msg, /clave123/);
  assert.match(mongo.describeError(new Error('bad auth : authentication failed')), /contraseña de Mongo rechazados/);
});
