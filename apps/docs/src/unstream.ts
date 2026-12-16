import { language } from './i18n/languages';
import { unstreamText } from './i18n/unstream';

type Command = 'hello' | 'setTheme' | 'loadFile' | 'pause';
type Pending = { command: Command; timer: number };

export function connectPlayer(frame: HTMLIFrameElement, pauseLocal?: (reason: 'play' | 'transfer') => void) {
  const text = unstreamText(language(location.pathname));
  const send = document.querySelector<HTMLButtonElement>('#unstream-send');
  const status = document.querySelector('#unstream-status');
  const retry = document.querySelector<HTMLButtonElement>('#unstream-retry');
  const theme = document.querySelector<HTMLSelectElement>('starlight-theme-select select');
  const src = frame.dataset.playerUrl ?? frame.src;
  const origin = new URL(src).origin;
  const pending = new Map<string, Pending>();
  let connected = false;
  let loaded = false;
  let transferring = false;
  let shared = false;
  let source: Blob | undefined;
  let watchdog: number;
  let themeTimer: number;

  function update(message?: string) {
    if (send) send.disabled = !source || !connected || !loaded || transferring;
    if (status && message) status.textContent = message;
  }

  function reset() {
    connected = loaded = transferring = shared = false;
    clearTimeout(watchdog);
    clearTimeout(themeTimer);
    for (const { timer } of pending.values()) clearTimeout(timer);
    pending.clear();
    if (retry) retry.hidden = true;
    update(text.connecting);
  }

  function unavailable() {
    reset();
    if (retry) retry.hidden = false;
    update(text.unavailable);
  }

  function post(command: Command, fields: object = {}) {
    if (!frame.contentWindow || (!connected && command !== 'hello')) return;
    const requestId = crypto.randomUUID();
    const timer = window.setTimeout(() => {
      pending.delete(requestId);
      if (command === 'hello' || command === 'loadFile') unavailable();
    }, command === 'loadFile' ? 90_000 : 10_000);
    pending.set(requestId, { command, timer });
    try {
      frame.contentWindow.postMessage({ namespace: 'unstream', version: 1, type: command, requestId, ...fields }, origin);
    } catch {
      unavailable();
    }
  }

  function syncTheme() {
    if (connected && loaded && !transferring) post('setTheme', { theme: theme?.value || 'auto' });
  }

  function ready() {
    loaded = true;
    clearTimeout(watchdog);
    if (!transferring) {
      update(text.ready);
      syncTheme();
    }
  }

  window.addEventListener('message', ({ origin: from, source: sender, data }) => {
    if (from !== origin || sender !== frame.contentWindow || data?.namespace !== 'unstream' || data.version !== 1) return;
    const { type, requestId, state, code } = data;
    if (requestId === undefined) {
      if (!connected) return;
      if (type === 'play') pauseLocal?.('play');
      if (type === 'loading') {
        loaded = false;
        update();
      }
      if (type === 'loaded' && state?.loaded === true) ready();
      if (type === 'error' && !loaded && !transferring) unavailable();
      return;
    }
    const task = pending.get(requestId);
    if (!task) return;
    const { command, timer } = task;
    if (type !== 'error' && (type !== (command === 'hello' ? 'ready' : 'result') || typeof state?.loaded !== 'boolean')) return;
    clearTimeout(timer);
    pending.delete(requestId);
    if (command === 'hello') {
      if (type === 'error') return unavailable();
      connected = true;
      if (state.loaded) ready();
      else watchdog = window.setTimeout(unavailable, 35_000);
    } else if (command === 'loadFile') {
      transferring = false;
      if (type === 'result' && state.loaded) {
        shared = loaded = true;
        update(text.loaded);
      } else {
        // A refusal leaves the validated input available for another explicit click.
        loaded = true;
        update(code === 'cancelled' ? text.cancelled : code === 'busy' ? text.busy :
          code === 'invalid_source' ? text.invalid_source : text.load_failed);
      }
      syncTheme();
    } else if (command === 'setTheme' && code === 'busy') {
      clearTimeout(themeTimer);
      themeTimer = window.setTimeout(syncTheme, 500);
    }
  });

  function handshake() {
    reset();
    post('hello');
  }
  function reconnect() {
    reset();
    watchdog = window.setTimeout(unavailable, 15_000);
    frame.src = src;
  }
  function pause() {
    if (connected && loaded) post('pause');
  }
  frame.addEventListener('load', handshake);
  theme?.addEventListener('change', syncTheme);
  if (retry) retry.onclick = reconnect;
  if (send) send.onclick = event => {
    if (!event.isTrusted || send.disabled || !source || !connected || !loaded || transferring) return;
    pauseLocal?.('transfer');
    transferring = true;
    update(text.confirm);
    frame.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    // Strip File.name and lastModified. The browser clones only the in-memory Blob.
    post('loadFile', { file: source.slice() });
  };

  if (frame.dataset.playerUrl) reconnect();
  // A static iframe may already have loaded before this deferred module ran.
  else if (!frame.contentDocument) handshake();

  return {
    pause,
    select(blob?: Blob) {
      source = blob;
      if (!blob && (transferring || shared)) reconnect();
      else update(connected && loaded ? text.ready : undefined);
    },
  };
}
