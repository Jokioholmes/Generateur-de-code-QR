export const CONTENT_TYPES = {
  link: 'Lien',
  text: 'Texte',
  wifi: 'Wi‑Fi',
  contact: 'Contact',
};

export function normalizeUrl(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    throw new Error('Ajoutez une adresse pour créer votre QR code.');
  }

  const scheme = trimmed.match(/^([a-z][a-z\d+.-]*):/i);
  const looksLikeHostWithPort = /^[^/\s]+:\d+(?:[/?#]|$)/.test(trimmed);
  const withProtocol = scheme && !looksLikeHostWithPort ? trimmed : `https://${trimmed}`;

  let url;
  try {
    url = new URL(withProtocol);
  } catch {
    throw new Error('Cette adresse ne semble pas valide. Essayez par exemple https://example.com.');
  }

  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) {
    throw new Error('Utilisez une adresse commençant par http:// ou https://.');
  }

  return url.href;
}

export function escapeWifi(value) {
  return String(value ?? '').replace(/([\\;,:"])/g, '\\$1');
}

export function escapeVCard(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/([;,])/g, '\\$1');
}

export function buildPayload(type, values = {}) {
  switch (type) {
    case 'link':
      return normalizeUrl(values.url);
    case 'text': {
      const text = String(values.text ?? '').trim();
      if (!text) throw new Error('Écrivez le texte à partager.');
      return text;
    }
    case 'wifi': {
      const ssid = String(values.ssid ?? '').trim();
      const security = ['WPA', 'WEP', 'nopass'].includes(values.security)
        ? values.security
        : 'WPA';
      const password = String(values.password ?? '');
      if (!ssid) throw new Error('Indiquez le nom du réseau Wi‑Fi.');
      if (security !== 'nopass' && !password) {
        throw new Error('Ajoutez le mot de passe du réseau ou choisissez « Ouvert ».');
      }
      const parts = [`WIFI:T:${security}`, `S:${escapeWifi(ssid)}`];
      if (security !== 'nopass') parts.push(`P:${escapeWifi(password)}`);
      if (values.hidden) parts.push('H:true');
      return `${parts.join(';')};;`;
    }
    case 'contact': {
      const name = String(values.name ?? '').trim();
      if (!name) throw new Error('Ajoutez au moins un nom pour créer la fiche contact.');
      const organization = String(values.organization ?? '').trim();
      const phone = String(values.phone ?? '').trim();
      const email = String(values.email ?? '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Cette adresse e‑mail ne semble pas valide.');
      }
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${escapeVCard(name)};;;;`, `FN:${escapeVCard(name)}`];
      if (organization) lines.push(`ORG:${escapeVCard(organization)}`);
      if (phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(phone)}`);
      if (email) lines.push(`EMAIL:${escapeVCard(email)}`);
      lines.push('END:VCARD');
      return lines.join('\r\n');
    }
    default:
      throw new Error('Ce type de contenu n’est pas pris en charge.');
  }
}

export function contentLabel(type, values = {}) {
  try {
    switch (type) {
      case 'link': {
        const url = new URL(normalizeUrl(values.url));
        return url.hostname.replace(/^www\./, '');
      }
      case 'text': {
        const text = String(values.text ?? '').trim();
        return text ? `${text.slice(0, 42)}${text.length > 42 ? '…' : ''}` : 'Votre texte';
      }
      case 'wifi':
        return String(values.ssid ?? '').trim() || 'Réseau Wi‑Fi';
      case 'contact':
        return String(values.name ?? '').trim() || 'Nouveau contact';
      default:
        return 'QR code';
    }
  } catch {
    return CONTENT_TYPES[type] || 'QR code';
  }
}

export function hexToRgb(hex) {
  const normalized = String(hex ?? '').replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map((character) => character + character).join('')
    : normalized;
  if (!/^[\da-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16));
}

export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channels = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export function contrastRatio(first, second) {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

// Sous 3:1 la plupart des lecteurs échouent ; un code clair sur fond sombre n'est pas toujours lu.
export function scanability(foreground, background) {
  const ratio = contrastRatio(foreground, background);
  if (ratio < 3) return 'blocked';
  const inverted = contrastRatio(foreground, '#000000') > contrastRatio(background, '#000000');
  return ratio < 4.5 || inverted ? 'warn' : 'ok';
}

export function safeFilename(value) {
  const filename = String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return filename || 'qr-code';
}
