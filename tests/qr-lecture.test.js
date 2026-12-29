import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { createQrSvg } from '../src/qr-renderer.js';
import { buildPayload, scanability } from '../src/qr-utils.js';
import { addItem, loadHistory, MAX_ITEMS } from '../src/history.js';

// Dessine les rectangles du SVG en pixels, puis relit l’image.
function read(svg) {
  const scale = 8;
  const size = Number(svg.match(/viewBox="0 0 (\d+)/)[1]) * scale;
  const pixels = new Uint8ClampedArray(size * size * 4).fill(255);
  for (const [, x, y, w, h] of svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)) {
    for (let row = Math.round(y * scale); row < Math.round((+y + +h) * scale); row += 1) {
      for (let col = Math.round(x * scale); col < Math.round((+x + +w) * scale); col += 1) {
        pixels.set([0, 0, 0, 255], (row * size + col) * 4);
      }
    }
  }
  const result = jsQR(pixels, size, size);
  return result && Buffer.from(result.binaryData).toString('utf8');
}

const samples = {
  link: { url: 'example.com/é' },
  text: { text: 'Bonjour Lomé !' },
  wifi: { ssid: 'Box;Lomé', password: 'p:a,s', security: 'WPA' },
  contact: { name: 'Afi Test', phone: '+228 00 00 00 00' },
};

for (const [type, values] of Object.entries(samples)) {
  for (const shape of ['square', 'rounded']) {
    test(`le QR ${type} (${shape}) se relit à l’identique`, () => {
      const payload = buildPayload(type, values);
      assert.equal(read(createQrSvg(payload, { shape })), payload);
    });
  }
}

test('un contenu trop long donne un message en français', () => {
  assert.throws(() => createQrSvg('x'.repeat(5000)), /trop long/);
});

test('une collection pleine ne perd aucun élément', () => {
  const items = Array.from({ length: MAX_ITEMS }, (_, i) => ({ id: `${i}`, type: 'text', payload: `${i}`, values: {}, options: {} }));
  const result = addItem(items, { ...items[0], id: 'new', payload: 'new' });
  assert.equal(result.status, 'full');
  assert.equal(result.items, items);
  assert.equal(loadHistory({ getItem: () => JSON.stringify(items) }).length, MAX_ITEMS);
});

test('un QR illisible est bloqué, un QR douteux est signalé', () => {
  assert.equal(scanability('#777777', '#777777'), 'blocked');
  assert.equal(scanability('#cccccc', '#ffffff'), 'blocked');
  assert.equal(scanability('#ffffff', '#000000'), 'warn');
  assert.equal(scanability('#141b34', '#ffffff'), 'ok');
});
