import './finitions.css';

export const COLORS = [
  ['#17233c', 'Encre'], ['#000000', 'Noir'], ['#475569', 'Gris ardoise'], ['#1e3a8a', 'Bleu nuit'], ['#2563eb', 'Bleu'], ['#0f766e', 'Bleu canard'],
  ['#14532d', 'Vert forêt'], ['#16a34a', 'Vert'], ['#6c4df6', 'Violet'], ['#be185d', 'Framboise'], ['#b91c1c', 'Rouge'], ['#9a3412', 'Terracotta'],
  ['#5c3a21', 'Marron'], ['#f97316', 'Orange'], ['#facc15', 'Jaune'], ['#ffffff', 'Blanc'], ['#e5e7eb', 'Gris clair'], ['#e0f2fe', 'Bleu ciel'],
  ['#ecfdf3', 'Menthe'], ['#f4f0ff', 'Lavande'], ['#fce7f3', 'Rose pâle'], ['#fef9c3', 'Jaune pâle'], ['#ffedd5', 'Pêche'], ['#fff7ed', 'Crème'],
];

const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

// Nom exact de la palette, sinon celui de la teinte la plus proche.
export function colorName(hex) {
  const target = channels(hex.toLowerCase());
  const distance = ([value]) => channels(value).reduce((sum, c, i) => sum + (c - target[i]) ** 2, 0);
  return COLORS.reduce((best, color) => (distance(color) < distance(best) ? color : best))[1];
}

export function setupColorPickers() {
  for (const id of ['foreground', 'background']) {
    const input = document.getElementById(id);
    const output = document.getElementById(`${id}-value`);
    const grid = document.createElement('div');
    grid.className = 'swatches';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', id === 'foreground' ? 'Couleurs du code' : 'Couleurs du fond');
    let chosen = null;

    const apply = (value) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    for (const [value, name] of COLORS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'swatch';
      button.style.background = value;
      button.title = name;
      button.dataset.color = value;
      button.setAttribute('aria-label', name);
      // À la souris, survoler montre la couleur sur le QR avant de choisir.
      button.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        chosen ??= input.value;
        apply(value);
      });
      button.addEventListener('click', () => {
        chosen = null;
        apply(value);
      });
      grid.append(button);
    }

    grid.addEventListener('pointerleave', () => {
      if (chosen) apply(chosen);
      chosen = null;
    });

    input.title = 'Choisir une autre couleur';
    input.closest('.color-field').append(grid);
    output.dataset.picker = 'true';
  }
}

export function markSelected(id, value) {
  document.getElementById(id).closest('.color-field').querySelectorAll('.swatch')
    .forEach((swatch) => swatch.setAttribute('aria-pressed', String(swatch.dataset.color === value)));
}
