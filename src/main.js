import './style.css';
import {
  CONTENT_TYPES,
  buildPayload,
  contentLabel,
  contrastRatio,
  safeFilename,
} from './qr-utils.js';
import { createQrSvg, renderQrCanvas } from './qr-renderer.js';

const STORAGE_KEY = 'qr-atelier-history-v1';
const MAX_HISTORY_ITEMS = 12;
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const form = $('#qr-form');
const canvas = $('#qr-canvas');
const qrPaper = $('#qr-paper');
const placeholder = $('#qr-placeholder');
const message = $('#form-message');
const contrastWarning = $('#contrast-warning');
const downloadPngButton = $('#download-png');
const downloadSvgButton = $('#download-svg');
const copyButton = $('#copy-button');
const saveButton = $('#save-button');
const historyList = $('#history-list');
const historyEmpty = $('#history-empty');
const historyNote = $('#history-note');
const clearHistoryButton = $('#clear-history');
const historyCount = $('#history-count');
const installButton = $('#install-button');
const menuToggle = $('#menu-toggle');
const mainNav = $('#main-nav');
// Capacitor serves the same local build inside Android. A second service
// worker is unnecessary there and can interfere with the native web view.
const isNativeShell = window.Capacitor?.isNativePlatform?.() === true;

let activeType = 'link';
let currentPayload = '';
let currentOptions = null;
let currentLabel = '';
let renderTimer;
let toastTimer;
let deferredInstallPrompt = null;
let savedItems = loadHistory();

function getValues(type = activeType) {
  switch (type) {
    case 'link':
      return { url: $('#link-url').value };
    case 'text':
      return { text: $('#text-content').value };
    case 'wifi':
      return {
        ssid: $('#wifi-ssid').value,
        security: $('#wifi-security').value,
        password: $('#wifi-password').value,
        hidden: $('#wifi-hidden').checked,
      };
    case 'contact':
      return {
        name: $('#contact-name').value,
        organization: $('#contact-organization').value,
        phone: $('#contact-phone').value,
        email: $('#contact-email').value,
      };
    default:
      return {};
  }
}

function getOptions() {
  return {
    foreground: $('#foreground').value,
    background: $('#background').value,
    errorCorrection: $('#error-correction').value,
    margin: Number($('#margin').value),
    shape: $('#shape').value,
  };
}

function setActionAvailability(isAvailable) {
  [downloadPngButton, downloadSvgButton, copyButton, saveButton].forEach((button) => {
    button.disabled = !isAvailable;
  });
}

function updateColorUI() {
  $('#foreground-value').textContent = $('#foreground').value.toUpperCase();
  $('#background-value').textContent = $('#background').value.toUpperCase();
  const foreground = $('#foreground').value.toLowerCase();
  const background = $('#background').value.toLowerCase();
  $$('.preset').forEach((preset) => {
    const isActive = preset.dataset.foreground.toLowerCase() === foreground
      && preset.dataset.background.toLowerCase() === background;
    preset.classList.toggle('is-active', isActive);
    preset.setAttribute('aria-pressed', String(isActive));
  });
}

function updateMarginUI() {
  const range = $('#margin');
  const value = Number(range.value);
  const progress = ((value - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100;
  range.style.setProperty('--range-progress', `${progress}%`);
  $('#margin-value').textContent = `${value} module${value > 1 ? 's' : ''}`;
}

function updateTextCount() {
  const field = $('#text-content');
  $('#text-count').textContent = `${field.value.length} / ${field.maxLength}`;
}

function updateSecurityState() {
  const isOpen = $('#wifi-security').value === 'nopass';
  const password = $('#wifi-password');
  const toggle = $('#toggle-password');
  password.disabled = isOpen;
  toggle.disabled = isOpen;
  password.closest('.password-field').classList.toggle('is-disabled', isOpen);
  if (isOpen) {
    password.type = 'password';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', 'Afficher le mot de passe');
    toggle.querySelector('use').setAttribute('href', '#i-eye');
  }
}

function renderPreview() {
  window.clearTimeout(renderTimer);
  qrPaper.classList.remove('is-updating');
  updateColorUI();
  updateMarginUI();
  updateTextCount();
  updateSecurityState();

  try {
    const payload = buildPayload(activeType, getValues());
    const options = getOptions();
    const { qr } = renderQrCanvas(canvas, payload, { ...options, pixelSize: 700 });
    currentPayload = payload;
    currentOptions = options;
    currentLabel = contentLabel(activeType, getValues());
    canvas.hidden = false;
    placeholder.hidden = true;
    message.hidden = true;
    message.textContent = '';
    setActionAvailability(true);
    $('#preview-label').textContent = currentLabel;
    $('#preview-label').title = currentLabel;
    $('#preview-meta').textContent = `${qr.modules.size} × ${qr.modules.size} modules`;
    canvas.setAttribute('aria-label', `Aperçu du QR code de type ${CONTENT_TYPES[activeType]}`);
    const ratio = contrastRatio(options.foreground, options.background);
    contrastWarning.hidden = ratio >= 4.5;
  } catch (error) {
    currentPayload = '';
    currentOptions = null;
    currentLabel = '';
    canvas.hidden = true;
    placeholder.hidden = false;
    message.textContent = error instanceof Error ? error.message : 'Impossible de créer ce QR code.';
    message.hidden = false;
    contrastWarning.hidden = true;
    setActionAvailability(false);
    $('#preview-label').textContent = CONTENT_TYPES[activeType] || 'QR code';
    $('#preview-label').removeAttribute('title');
    $('#preview-meta').textContent = 'Contenu à compléter';
  }

  return Boolean(currentPayload);
}

function scheduleRender() {
  window.clearTimeout(renderTimer);
  qrPaper.classList.add('is-updating');
  renderTimer = window.setTimeout(renderPreview, 100);
}

function setActiveType(type, { focusTab = false } = {}) {
  if (!CONTENT_TYPES[type]) return;
  activeType = type;
  $$('.type-tab').forEach((tab) => {
    const isActive = tab.dataset.type === type;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    if (isActive && focusTab) tab.focus();
  });
  $$('.type-panel').forEach((panel) => {
    panel.hidden = panel.dataset.panel !== type;
  });
  scheduleRender();
}

function showToast(text, isError = false) {
  const toast = $('#toast');
  window.clearTimeout(toastTimer);
  $('#toast-message').textContent = text;
  toast.classList.toggle('is-error', isError);
  toast.hidden = false;
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 3600);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('Le fichier n’a pas pu être lu.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}

async function triggerDownload(blob, extension) {
  const filename = `${safeFilename(currentLabel)}-qr.${extension}`;

  if (isNativeShell) {
    // Android WebViews do not consistently honor blob downloads. Write to the
    // app cache and let the user save or share through the native share sheet.
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const writtenFile = await Filesystem.writeFile({
      path: filename,
      data: await blobToBase64(blob),
      directory: Directory.Cache,
    });
    await Share.share({
      title: 'QR Atelier',
      text: 'Votre QR code est prêt.',
      url: writtenFile.uri,
      dialogTitle: 'Enregistrer ou partager le QR code',
    });
    return true;
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return false;
}

function makeExportCanvas() {
  const exportCanvas = document.createElement('canvas');
  const pixelSize = Number($('#export-size').value);
  renderQrCanvas(exportCanvas, currentPayload, { ...currentOptions, pixelSize });
  return exportCanvas;
}

function canvasToBlob(exportCanvas) {
  return new Promise((resolve, reject) => {
    exportCanvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Le fichier image n’a pas pu être créé.'));
    }, 'image/png');
  });
}

async function downloadPng() {
  if (!renderPreview()) return;
  downloadPngButton.disabled = true;
  try {
    const blob = await canvasToBlob(makeExportCanvas());
    const openedNativeShare = await triggerDownload(blob, 'png');
    showToast(openedNativeShare
      ? 'Fichier prêt : choisissez « Enregistrer dans Fichiers » ou une application de partage.'
      : 'Votre QR code PNG est prêt. Pensez à le tester avant de le partager !');
  } catch (error) {
    showToast(error.message || 'Le téléchargement a échoué. Réessayez.', true);
  } finally {
    downloadPngButton.disabled = false;
  }
}

async function downloadSvg() {
  if (!renderPreview()) return;
  try {
    const svg = createQrSvg(currentPayload, currentOptions);
    const openedNativeShare = await triggerDownload(
      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      'svg',
    );
    showToast(openedNativeShare
      ? 'Fichier SVG prêt : utilisez le menu Android pour l’enregistrer ou le partager.'
      : 'Votre QR code vectoriel SVG est prêt à être utilisé.');
  } catch (error) {
    showToast(error.message || 'Le fichier SVG n’a pas pu être créé.', true);
  }
}

async function copyImage() {
  if (!renderPreview()) return;
  if (!navigator.clipboard || !window.ClipboardItem) {
    showToast('La copie d’image n’est pas disponible ici. Utilisez le téléchargement PNG.', true);
    return;
  }
  copyButton.disabled = true;
  try {
    const blob = await canvasToBlob(makeExportCanvas());
    await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
    showToast('Image copiée dans le presse-papiers.');
  } catch {
    showToast('Le navigateur a bloqué la copie. Utilisez le téléchargement PNG.', true);
  } finally {
    copyButton.disabled = false;
  }
}

function loadHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item
      && typeof item.id === 'string'
      && CONTENT_TYPES[item.type]
      && typeof item.payload === 'string'
      && item.payload.length > 0
      && item.payload.length <= 4096
      && item.values
      && typeof item.values === 'object'
      && item.options
      && typeof item.options === 'object').slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function persistHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItems));
    return true;
  } catch {
    showToast('Le stockage local est indisponible. Pensez à télécharger vos créations.', true);
    return false;
  }
}

function formatHistoryDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function makeHistoryCard(item) {
  const card = document.createElement('article');
  card.className = 'history-card';

  const thumb = document.createElement('div');
  thumb.className = 'history-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  try {
    thumb.innerHTML = createQrSvg(item.payload, item.options);
  } catch {
    thumb.textContent = 'QR';
  }

  const content = document.createElement('div');
  content.className = 'history-card-content';
  const type = document.createElement('span');
  type.className = 'history-card-type';
  type.textContent = CONTENT_TYPES[item.type];
  const title = document.createElement('h3');
  title.textContent = item.label || contentLabel(item.type, item.values);
  title.title = title.textContent;
  const date = document.createElement('time');
  date.dateTime = item.createdAt || '';
  date.textContent = formatHistoryDate(item.createdAt);

  const actions = document.createElement('div');
  actions.className = 'history-card-actions';
  const restore = document.createElement('button');
  restore.type = 'button';
  restore.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-refresh"/></svg> Ouvrir';
  restore.setAttribute('aria-label', `Ouvrir le QR code ${title.textContent}`);
  restore.addEventListener('click', () => restoreHistoryItem(item));
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'delete-history';
  remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg> Supprimer';
  remove.setAttribute('aria-label', `Supprimer le QR code ${title.textContent}`);
  remove.addEventListener('click', () => {
    savedItems = savedItems.filter((saved) => saved.id !== item.id);
    persistHistory();
    renderHistory();
    showToast('Ce QR code a été retiré de votre collection.');
  });
  actions.append(restore, remove);
  content.append(type, title, date, actions);
  card.append(thumb, content);
  return card;
}

function renderHistory() {
  const hasItems = savedItems.length > 0;
  historyCount.textContent = String(savedItems.length);
  historyCount.hidden = !hasItems;
  historyEmpty.hidden = hasItems;
  historyNote.hidden = !hasItems;
  clearHistoryButton.hidden = !hasItems;
  historyList.replaceChildren(...savedItems.map(makeHistoryCard));
}

function saveCurrentItem() {
  if (!renderPreview()) return;
  const values = getValues();
  const options = getOptions();
  const duplicate = savedItems.some((item) => item.payload === currentPayload
    && item.type === activeType
    && JSON.stringify(item.options) === JSON.stringify(options));
  if (duplicate) {
    showToast('Ce QR code est déjà dans votre collection.');
    return;
  }

  const item = {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: activeType,
    values,
    payload: currentPayload,
    label: currentLabel,
    options,
    createdAt: new Date().toISOString(),
  };
  savedItems = [item, ...savedItems].slice(0, MAX_HISTORY_ITEMS);
  persistHistory();
  renderHistory();
  showToast('QR code enregistré sur cet appareil.');
}

function setFieldValue(selector, value) {
  const field = $(selector);
  if (field) field.value = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function restoreHistoryItem(item) {
  setActiveType(item.type);
  switch (item.type) {
    case 'link':
      setFieldValue('#link-url', item.values.url);
      break;
    case 'text':
      setFieldValue('#text-content', item.values.text);
      break;
    case 'wifi':
      setFieldValue('#wifi-ssid', item.values.ssid);
      setFieldValue('#wifi-security', item.values.security || 'WPA');
      setFieldValue('#wifi-password', item.values.password);
      $('#wifi-hidden').checked = Boolean(item.values.hidden);
      break;
    case 'contact':
      setFieldValue('#contact-name', item.values.name);
      setFieldValue('#contact-organization', item.values.organization);
      setFieldValue('#contact-phone', item.values.phone);
      setFieldValue('#contact-email', item.values.email);
      break;
    default:
      break;
  }
  const options = item.options || {};
  if (/^#[\da-f]{6}$/i.test(options.foreground || '')) $('#foreground').value = options.foreground;
  if (/^#[\da-f]{6}$/i.test(options.background || '')) $('#background').value = options.background;
  if (['L', 'M', 'Q', 'H'].includes(options.errorCorrection)) $('#error-correction').value = options.errorCorrection;
  if (['square', 'rounded'].includes(options.shape)) $('#shape').value = options.shape;
  if (Number.isFinite(Number(options.margin))) {
    $('#margin').value = String(Math.min(8, Math.max(4, Number(options.margin))));
  }
  renderPreview();
  $('#createur').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  showToast('Votre QR code est de nouveau dans l’atelier.');
}

function resetGenerator() {
  form.reset();
  setActiveType('link');
  $('#wifi-password').type = 'password';
  $('#toggle-password').setAttribute('aria-pressed', 'false');
  $('#toggle-password').setAttribute('aria-label', 'Afficher le mot de passe');
  $('#toggle-password use').setAttribute('href', '#i-eye');
  renderPreview();
  showToast('L’atelier a été réinitialisé. Votre collection est conservée.');
}

// Content tabs, including keyboard navigation expected from a tablist.
$$('.type-tab').forEach((tab, index, tabs) => {
  tab.addEventListener('click', () => setActiveType(tab.dataset.type));
  tab.addEventListener('keydown', (event) => {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex !== undefined) {
      event.preventDefault();
      setActiveType(tabs[nextIndex].dataset.type, { focusTab: true });
    }
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  renderPreview();
});
form.addEventListener('input', scheduleRender);
form.addEventListener('change', scheduleRender);

$$('.preset').forEach((preset) => {
  preset.setAttribute('aria-pressed', 'false');
  preset.addEventListener('click', () => {
    $('#foreground').value = preset.dataset.foreground;
    $('#background').value = preset.dataset.background;
    updateColorUI();
    scheduleRender();
  });
});

$('#toggle-password').addEventListener('click', () => {
  const password = $('#wifi-password');
  const willShow = password.type === 'password';
  password.type = willShow ? 'text' : 'password';
  $('#toggle-password').setAttribute('aria-pressed', String(willShow));
  $('#toggle-password').setAttribute('aria-label', willShow ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
  $('#toggle-password use').setAttribute('href', willShow ? '#i-eye-off' : '#i-eye');
});

downloadPngButton.addEventListener('click', downloadPng);
downloadSvgButton.addEventListener('click', downloadSvg);
copyButton.addEventListener('click', copyImage);
saveButton.addEventListener('click', saveCurrentItem);
$('#reset-button').addEventListener('click', resetGenerator);
clearHistoryButton.addEventListener('click', () => {
  if (window.confirm('Effacer tous les QR codes enregistrés sur cet appareil ?')) {
    savedItems = [];
    persistHistory();
    renderHistory();
    showToast('Votre collection a été effacée.');
  }
});

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Ouvrir le menu' : 'Fermer le menu');
  mainNav.classList.toggle('is-open', !isOpen);
});
mainNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
    mainNav.classList.remove('is-open');
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.header-inner') && mainNav.classList.contains('is-open')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    mainNav.classList.remove('is-open');
  }
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  if (choice.outcome === 'accepted') showToast('QR Atelier est en cours d’installation.');
  deferredInstallPrompt = null;
  installButton.hidden = true;
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installButton.hidden = true;
  showToast('QR Atelier est installé. À bientôt, même hors ligne !');
});

$('#year').textContent = String(new Date().getFullYear());
renderHistory();
renderPreview();

if (!isNativeShell && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The app remains fully usable online if registration is unavailable.
    });
  });
}
