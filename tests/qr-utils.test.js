import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPayload,
  contrastRatio,
  normalizeUrl,
  safeFilename,
} from '../src/qr-utils.js';

test('normalise une adresse sans protocole', () => {
  assert.equal(normalizeUrl('example.com'), 'https://example.com/');
  assert.equal(normalizeUrl(' http://example.com/path '), 'http://example.com/path');
});

test('refuse une adresse vide ou un protocole dangereux', () => {
  assert.throws(() => normalizeUrl(''), /Ajoutez une adresse/);
  assert.throws(() => normalizeUrl('javascript:alert(1)'), /http:\/\/ ou https:\/\//);
});

test('construit un payload Wi-Fi avec échappement et réseau masqué', () => {
  assert.equal(
    buildPayload('wifi', { ssid: 'Café;Invités', password: 'p:a,s s', security: 'WPA', hidden: true }),
    'WIFI:T:WPA;S:Café\\;Invités;P:p\\:a\\,s s;H:true;;',
  );
  assert.equal(buildPayload('wifi', { ssid: 'Ouvert', security: 'nopass' }), 'WIFI:T:nopass;S:Ouvert;;');
});

test('construit une vCard et échappe les caractères spéciaux', () => {
  const payload = buildPayload('contact', {
    name: 'Camille; Dupont',
    organization: 'Studio, Paris',
    phone: '+33 6 00 00 00 00',
    email: 'camille@example.com',
  });
  assert.match(payload, /BEGIN:VCARD\r\nVERSION:3\.0/);
  assert.match(payload, /FN:Camille\\; Dupont/);
  assert.match(payload, /ORG:Studio\\, Paris/);
  assert.match(payload, /END:VCARD$/);
});

test('calcule le contraste et nettoie les noms de fichiers', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  assert.ok(contrastRatio('#777777', '#ffffff') < 4.5);
  assert.equal(safeFilename('Café & crème !'), 'cafe-creme');
  assert.equal(safeFilename('///'), 'qr-code');
});
