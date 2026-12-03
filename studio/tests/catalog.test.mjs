import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalogImport, validateFilmLook } from '../src/catalog/model.ts';

const validLook = {
  id: 'my-film-look',
  name: 'My Film Look',
  version: '1.0.0',
  description: 'A user-owned test record.',
  license: 'CC0-1.0',
  source: { type: 'original', url: 'https://example.org/source', author: 'Test Author' },
  files: [],
  cameraCompatibility: [],
};

test('accepts a complete metadata record', () => {
  const result = validateFilmLook(validLook);
  assert.deepEqual(result.errors, []);
  assert.equal(result.look?.id, 'my-film-look');
});

test('rejects missing required provenance and invalid identifiers', () => {
  const result = validateFilmLook({ ...validLook, id: 'Bad ID', source: { type: 'original' } });
  assert.equal(result.look, undefined);
  assert.ok(result.errors.some((error) => error.includes('id')));
  assert.ok(result.errors.some((error) => error.includes('source.url')));
  assert.ok(result.errors.some((error) => error.includes('source.author')));
});

test('imports one record and a list of records', () => {
  assert.equal(parseCatalogImport(JSON.stringify(validLook)).looks.length, 1);
  assert.equal(parseCatalogImport(JSON.stringify([validLook, { ...validLook, id: 'second-look' }])).looks.length, 2);
});

test('rejects malformed JSON and duplicate IDs atomically', () => {
  assert.ok(parseCatalogImport('{broken').errors.length);
  const result = parseCatalogImport(JSON.stringify([validLook, validLook]));
  assert.equal(result.looks.length, 0);
  assert.ok(result.errors.some((error) => error.includes('Duplicate id')));
});


test('rejects non-HTTPS provenance URLs', () => {
  const result = validateFilmLook({ ...validLook, source: { ...validLook.source, url: 'javascript:alert(1)' } });
  assert.equal(result.look, undefined);
  assert.ok(result.errors.some((error) => error.includes('HTTPS')));
});
