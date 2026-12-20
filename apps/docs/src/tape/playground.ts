import { toolEvents } from '../../../shared/tool-events';
import { diagnostic } from '../i18n/diagnostics';
import { connectPlayer } from '../unstream';
import { publicMatch } from './public-match';
import { localPath } from '../i18n/languages';
import { locale, t } from '../i18n/current';
import type { Inspection } from './inspect.worker';
import type { Manifest } from './manifest';
import { cassetteFormat } from './capacity';
import { createPositionStore } from './position';
import { displayDesign, clearDesign, showCassetteSide } from './design';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = get<HTMLInputElement>('file');
const measure = import.meta.env.PROD && import.meta.env.PUBLIC_TOOL_ANALYTICS === 'dottape'
  ? toolEvents('dottape', get('tool-events'))
  : undefined;
if (measure) for (const id of ['download', 'download-design']) {
  get(id).addEventListener('click', event => {
    if (!event.defaultPrevented) measure(event)?.('example_tape_download_requested');
  });
}
const guest = get<HTMLInputElement>('guest-mode');
const isGuest = new URLSearchParams(location.search).get('guest') === '1';
const positions = createPositionStore(isGuest ? 'guest' : 'personal');
guest.checked = isGuest;
if (isGuest) get('position-hint').textContent = t('Turning the tape keeps the head in place.');
guest.onchange = () => {
  // A fresh document discards the previous file, preview and in-memory positions together.
  const url = new URL(location.href);
  if (guest.checked) url.searchParams.set('guest', '1');
  else url.searchParams.delete('guest');
  location.replace(url);
};
const preview = get<HTMLDetailsElement>('preview');
const report = get('report');
const status = get('status');
const error = get('error');
let worker: Worker | undefined;
let request: AbortController | undefined;
let current: Inspection | undefined;
let controls: { destroy(): void; pause(): void } | undefined;
function showFeedback() {
  get('playground-feedback').hidden = false;
}
const unstream = connectPlayer(document.querySelector<HTMLIFrameElement>('iframe[data-unstream]')!, reason => {
  controls?.pause();
  if (reason === 'play') showFeedback();
});
get('play').addEventListener('click', unstream.pause);

function element(tag: string, value: string) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function time(ms: number) {
  ms = Math.round(ms);
  const seconds = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
  return Math.floor(ms / 60000) + ':' + seconds + (ms % 1000 ? '.' + String(ms % 1000).padStart(3, '0') : '');
}

function sequence(manifest: Manifest) {
  const list = get('sequence');
  list.replaceChildren();
  for (const { label, items } of manifest.sides) {
    const total = items.reduce((sum, item) => sum + item.durationMs, 0);
    const heading = element('h4', t('Side ') + label);
    heading.append(element('span', time(total) + ' / ' + time(manifest.sideCapacityMs)));
    const rows = document.createElement('ol');
    for (const [i, item] of items.entries()) {
      const row = document.createElement('li');
      const name = element('bdi', item.title ?? t('Silence'));
      row.append(element('small', label + String(i + 1).padStart(2, '0')), name,
        element('small', t(item.kind)), element('span', time(item.durationMs)));
      rows.append(row);
    }
    list.append(heading, rows);
  }
}

function metadata({ publisher, editionId, credits, policy, certification }: Manifest) {
  const data = get('metadata');
  data.replaceChildren();
  const field = (name: string, value: string) => data.append(element('dt', name), element('dd', value));
  field(t('Publisher'), publisher);
  field(t('Edition ID'), editionId);
  for (const credit of credits ?? []) field(credit.role, credit.id + ' · ' + credit.scope);
  if (!credits?.length) field(t('Credits'), t('None listed'));
  if (policy) {
    field(t('Authority'), policy.authority);
    field(t('Holder modes'), policy.holderModes.join(', ') || t('None'));
    field(t('Guest modes'), policy.guestModes.join(', ') || t('None'));
    field(t('Public performance'), policy.publicPerformance ? t('Listed') : t('Excluded'));
  } else field(t('Policy'), t('None listed'));
  if (certification) field(t('Copy limit'), String(certification.maxCopies));
  field(t('Scope'), t('Declared terms only. No ownership or playback grant has been verified.'));
}

function show(result: Inspection, sample: boolean) {
  const { manifest, audio, signatureCount, portable } = result;
  current = result;
  get('size').textContent = result.size.toLocaleString(locale) + t(' bytes');
  get('title').textContent = manifest.title;
  get('publisher').textContent = manifest.publisher;
  get('profile').textContent = 'v' + manifest.version + ' · ' + manifest.profile;
  get('format').textContent = cassetteFormat(manifest.sideCapacityMs) + ' · ' + time(manifest.sideCapacityMs) + t(' per side');
  if (manifest.design) {
    displayDesign(manifest, manifest.design, result.images);
    if (positions.readPosition(result.editionDigest, manifest.sideCapacityMs)?.side === 1) showCassetteSide('B');
  }
  get('archive').textContent = 'ZIP32 · ' + result.fileCount + (result.fileCount === 1 ? t(' file') : t(' files'));
  get('audio').textContent = audio.size ? audio.size + (audio.size === 1 ? t(' WAV hash verified') : t(' WAV hashes verified')) : t('Silence only');
  get('signatures').textContent = signatureCount ? signatureCount + t(' Ed25519 verified') : t('Unsigned');
  get('trust').textContent = signatureCount
    ? t('Signatures match the keys in this file. Author identities and copy ownership remain unverified.')
    : t('This file is unsigned. Its internal checks cannot establish who created it.');
  get('digest').replaceChildren(result.editionDigest.slice(0, 32),
    document.createElement('wbr'), result.editionDigest.slice(32));
  get('verdict').textContent = portable ? t('Integrity checked') : t('✓ Valid file');
  if (portable) {
    get('profile').textContent = 'v0.2 · ' + portable.original.profile;
    get('audio').textContent = audio.size + ' · ' + portable.codec.toUpperCase() + ' · SHA-256';
    get('signatures').textContent = '2 Ed25519 · ' + t('Author signatures') + ' ' + signatureCount +
      (portable.complete ? '' : ' · ' + t('Incomplete'));
    get('trust').textContent = t('Embedded keys and file hashes checked. Artist identity, rights and decoded audio are unverified.');
  }
  get('json').textContent = JSON.stringify(portable?.original ?? manifest, null, 2);
  get('hint').textContent = sample
    ? t('Each side starts with a one-second tone. After a flip, rewind to zero to hear it.')
    : t('Only preview material you have permission to play.');
  if (portable) {
    get('hint').textContent = portable.localPlay
      ? t('Local preview uses your browser decoder. Reverse audio is unavailable.')
      : t('Local playback is not permitted for every track.');
  }
  sequence(manifest);
  metadata(manifest);
  if (portable) {
    get('metadata').append(element('dt', t('Declared terms')), element('dd', portable.original.editorial.terms),
      element('dt', 'SHA-256 · ' + portable.codec.toUpperCase()), element('dd', portable.representationDigest));
  }
  status.textContent = (portable ? t('Integrity checked') + ' · ' : t('Valid .tape file. ')) + manifest.title;
  status.className = 'sr-only';
  report.hidden = false;
}

function fail(message: string) {
  status.textContent = '';
  error.textContent = message;
  error.hidden = false;
}

async function inspect(file?: File, illustrated = false, action?: Event) {
  const reportResult = action && measure?.(action);
  unstream.select();
  worker?.terminate();
  request?.abort();
  const controller = request = new AbortController();
  controls?.destroy();
  clearDesign();
  controls = current = undefined;
  report.hidden = error.hidden = true;
  for (const details of report.querySelectorAll('details')) details.open = false;
  const example = get<HTMLAnchorElement>(illustrated ? 'download-design' : 'download');
  get('name').textContent = file?.name ?? example.download;
  get('size').textContent = '';
  status.className = '';
  status.textContent = t('Checking archive, manifest and media…');
  try {
    let source: Blob;
    if (file) source = file;
    else {
      const response = await fetch(example.dataset.preview ?? example.href, { signal: controller.signal });
      if (!response.ok) throw new Error(t('Example file unavailable. Open a local .tape instead.'));
      source = await response.blob();
    }
    if (controller.signal.aborted) return;
    const job = worker = new Worker(new URL('./inspect.worker.ts', import.meta.url), { type: 'module' });
    job.onmessage = ({ data }: MessageEvent<Inspection | { error: string }>) => {
      job.terminate();
      if (controller.signal.aborted) return;
      reportResult?.('error' in data ? 'tape_validation_failed' : 'tape_validation_succeeded');
      if ('error' in data) fail(diagnostic(data.error, locale));
      else {
        show(data, !file);
        if (file) void publicMatch(file, data.editionDigest, controller.signal).then(edition => {
          if (!edition || controller.signal.aborted) return;
          const link = document.createElement('a');
          link.href = 'https://registry.dottape.dev' + localPath('/', locale) + '?edition=' + edition;
          link.rel = 'noopener noreferrer';
          link.target = '_blank';
          link.textContent = t('Public demo recognized. View the edition and available replicas ↗');
          get('trust').append(' ', link);
        });
        if (!data.portable || data.portable.localPlay) unstream.select(source);
      }
    };
    job.onerror = () => {
      job.terminate();
      if (!controller.signal.aborted) fail(t('The browser could not run the validator.'));
    };
    job.postMessage(source);
  } catch (e) {
    if (!controller.signal.aborted) fail(e instanceof Error ? e.message : t('Unable to open file.'));
  }
}

// Playback is an optional diagnostic. Neither validation nor inspection loads Web Audio.
preview.ontoggle = async () => {
  if (!preview.open) return controls?.pause();
  unstream.pause();
  const result = current;
  if (!result || controls) return;
  get('play-error').textContent = '';
  if (result.portable && !result.portable.localPlay) {
    get('play-error').textContent = t('Local playback is not permitted for every track.');
    return;
  }
  try {
    const { attachPreview } = await import('./preview');
    if (preview.open && result === current && !controls) controls = attachPreview(result, time, positions, showFeedback);
  } catch {
    get('play-error').textContent = t('Preview unavailable. File inspection is still available.');
  }
};

function loadExample(illustrated: boolean, event: Event) {
  const url = new URL(location.href);
  if (illustrated) url.searchParams.set('example', 'illustrated');
  else url.searchParams.delete('example');
  history.replaceState(null, '', url);
  void inspect(undefined, illustrated, event);
}
get('example').onclick = event => loadExample(false, event);
get('illustrated').onclick = event => loadExample(true, event);
get('open').onclick = () => input.click();
input.onchange = event => {
  if (input.files?.length) void inspect(input.files[0], false, event);
  input.value = '';
};
window.addEventListener('dragover', (event) => {
  event.preventDefault();
  if (event.dataTransfer?.types.includes('Files')) document.body.classList.add('dragging');
});
window.addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) document.body.classList.remove('dragging');
});
window.addEventListener('drop', (event) => {
  event.preventDefault();
  document.body.classList.remove('dragging');
  const file = event.dataTransfer?.files[0];
  if (file) void inspect(file, false, event);
});
window.addEventListener('pagehide', () => {
  controls?.pause();
  unstream.pause();
});
void inspect(undefined, new URLSearchParams(location.search).get('example') === 'illustrated');
