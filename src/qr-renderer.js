import QRCode from 'qrcode';

const DEFAULT_OPTIONS = {
  foreground: '#17233c',
  background: '#ffffff',
  errorCorrection: 'M',
  margin: 4,
  shape: 'square',
};

function normalizedOptions(options = {}) {
  return {
    ...DEFAULT_OPTIONS,
    ...options,
    foreground: /^#[\da-f]{6}$/i.test(options.foreground || '') ? options.foreground : DEFAULT_OPTIONS.foreground,
    background: /^#[\da-f]{6}$/i.test(options.background || '') ? options.background : DEFAULT_OPTIONS.background,
    margin: Math.min(12, Math.max(4, Number(options.margin) || DEFAULT_OPTIONS.margin)),
    shape: options.shape === 'rounded' ? 'rounded' : 'square',
  };
}

export function createQrModel(payload, options = {}) {
  const settings = normalizedOptions(options);
  try {
    return QRCode.create(payload, { errorCorrectionLevel: settings.errorCorrection });
  } catch (error) {
    if (!/too big/i.test(error.message)) throw error;
    throw new Error('Ce contenu est trop long pour un QR code. Raccourcissez-le.');
  }
}

function eachDarkModule(qr, callback) {
  const size = qr.modules.size;
  const data = qr.modules.data;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (data[row * size + column]) callback(column, row);
    }
  }
}

// Rounded modules are only applied to data modules. Finder, timing, format
// and alignment patterns stay square so scanners can reliably locate the code.
function createFunctionalMask(qr) {
  const size = qr.modules.size;
  const data = qr.modules.data;
  const mask = new Uint8Array(size * size);
  const mark = (row, column) => {
    if (row >= 0 && column >= 0 && row < size && column < size) {
      mask[row * size + column] = 1;
    }
  };

  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const isFinderArea = (row <= 8 && column <= 8)
        || (row <= 8 && column >= size - 8)
        || (row >= size - 8 && column <= 8);
      if (isFinderArea || row === 6 || column === 6) mark(row, column);
    }
  }

  // Detect the standard 5 × 5 alignment patterns instead of hard-coding a
  // version table. Preserving an occasional data-looking pattern is harmless.
  for (let row = 2; row < size - 2; row += 1) {
    for (let column = 2; column < size - 2; column += 1) {
      let matches = true;
      for (let rowOffset = -2; rowOffset <= 2 && matches; rowOffset += 1) {
        for (let columnOffset = -2; columnOffset <= 2; columnOffset += 1) {
          const expected = Math.max(Math.abs(rowOffset), Math.abs(columnOffset)) === 1 ? 0 : 1;
          if (data[(row + rowOffset) * size + column + columnOffset] !== expected) {
            matches = false;
            break;
          }
        }
      }
      if (matches) {
        for (let rowOffset = -2; rowOffset <= 2; rowOffset += 1) {
          for (let columnOffset = -2; columnOffset <= 2; columnOffset += 1) {
            mark(row + rowOffset, column + columnOffset);
          }
        }
      }
    }
  }
  return mask;
}

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
  context.fill();
}

export function renderQrCanvas(canvas, payload, options = {}) {
  const settings = normalizedOptions(options);
  const qr = createQrModel(payload, settings);
  const pixelSize = Math.max(256, Number(options.pixelSize) || 1024);
  const moduleCount = qr.modules.size;
  const totalModules = moduleCount + settings.margin * 2;
  canvas.width = pixelSize;
  canvas.height = pixelSize;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, pixelSize, pixelSize);
  context.fillStyle = settings.background;
  context.fillRect(0, 0, pixelSize, pixelSize);
  context.fillStyle = settings.foreground;
  const functionalMask = settings.shape === 'rounded' ? createFunctionalMask(qr) : null;

  eachDarkModule(qr, (column, row) => {
    const x = ((column + settings.margin) / totalModules) * pixelSize;
    const y = ((row + settings.margin) / totalModules) * pixelSize;
    const nextX = ((column + settings.margin + 1) / totalModules) * pixelSize;
    const nextY = ((row + settings.margin + 1) / totalModules) * pixelSize;
    if (functionalMask && !functionalMask[row * moduleCount + column]) {
      const inset = (nextX - x) * 0.07;
      roundedRect(context, x + inset, y + inset, nextX - x - inset * 2, nextY - y - inset * 2, (nextX - x) * 0.25);
    } else {
      // Rounded boundaries avoid hairline gaps between adjacent modules.
      const left = Math.round(x);
      const top = Math.round(y);
      context.fillRect(left, top, Math.round(nextX) - left, Math.round(nextY) - top);
    }
  });

  return { qr, settings, totalModules };
}

export function createQrSvg(payload, options = {}) {
  const settings = normalizedOptions(options);
  const qr = createQrModel(payload, settings);
  const moduleCount = qr.modules.size;
  const totalModules = moduleCount + settings.margin * 2;
  const rectangles = [];
  const functionalMask = settings.shape === 'rounded' ? createFunctionalMask(qr) : null;
  eachDarkModule(qr, (column, row) => {
    const x = column + settings.margin;
    const y = row + settings.margin;
    if (functionalMask && !functionalMask[row * moduleCount + column]) {
      rectangles.push(`<rect x="${x + 0.07}" y="${y + 0.07}" width="0.86" height="0.86" rx="0.25"/>`);
    } else {
      rectangles.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalModules}" role="img" aria-label="QR code"><title>QR code</title><rect width="100%" height="100%" fill="${settings.background}"/><g fill="${settings.foreground}">${rectangles.join('')}</g></svg>`;
}
