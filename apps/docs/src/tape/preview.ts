import { t } from '../i18n/current';
import type { Inspection } from './inspect.worker';
import { TapeTransport, type PlaybackState } from './transport';
import { PortableTransport } from './portable-transport';
import type { PositionStore } from './position';
import { showCassetteSide } from './design';

export function attachPreview(
  { manifest, audio, editionDigest, portable }: Inspection,
  time: (ms: number) => string,
  { readPosition, savePosition }: PositionStore,
  onPlayback: () => void,
) {
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const play = button('play');
  const rewind = button('rewind');
  const forward = button('forward');
  const reverse = document.getElementById('reverse') as HTMLInputElement;
  const autoReverse = document.getElementById('auto-reverse') as HTMLInputElement;
  const position = document.getElementById('position') as HTMLProgressElement;
  const sides = [button('a'), button('b')];
  const clock = document.getElementById('clock')!;
  const playing = document.getElementById('playing')!;
  const error = document.getElementById('play-error')!;
  const controller = new AbortController();
  const { signal } = controller;
  let state: PlaybackState;
  let heard = false;
  let lastSave = 0;
  let winding = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  function checkpoint() {
    savePosition(editionDigest, state);
    lastSave = performance.now();
  }

  function stopWinding() {
    clearInterval(timer);
    timer = undefined;
    winding = 0;
    rewind.setAttribute('aria-pressed', 'false');
    forward.setAttribute('aria-pressed', 'false');
    rewind.textContent = t('Rewind');
    forward.textContent = t('Fast forward');
  }

  function render(next: PlaybackState) {
    const { side, positionMs, durationMs, ended, index } = next;
    const { label, items } = manifest.sides[side];
    const changed = state && (side !== state.side || next.reverse !== state.reverse);
    const first = !state;
    if (!heard && state?.playing && !changed && state.positionMs !== positionMs) {
      heard = true;
      onPlayback();
    }
    state = next;
    if ((winding < 0 && positionMs === 0) || (winding > 0 && positionMs === durationMs)) stopWinding();
    if (!first && (changed || (!next.playing && !winding) || performance.now() - lastSave > 1000)) checkpoint();

    showCassetteSide(label);
    sides.forEach((element, i) => element.setAttribute('aria-pressed', String(side === i)));
    play.textContent = next.playing ? t('Pause') : t('Play');
    play.disabled = ended;
    rewind.disabled = positionMs === 0;
    forward.disabled = positionMs === durationMs;
    reverse.checked = next.reverse;
    autoReverse.checked = next.autoReverse;
    position.max = durationMs;
    position.value = positionMs;
    position.setAttribute('aria-valuetext', time(positionMs) + t(' of ') + time(durationMs));
    clock.textContent = time(positionMs) + ' / ' + time(durationMs);
    const number = label + String(index + 1).padStart(2, '0');
    const message = ended ? (next.reverse ? t('Start of Side ') : t('End of Side ')) + label
      : index < 0 ? t('Blank tape') : number + ' · ' + (items[index].title ?? t('Silence'));
    if (playing.textContent !== message) playing.textContent = message;
  }

  const failed = () => {
    error.textContent = t('Audio playback failed. Check your browser’s audio settings and try again.');
  };
  reverse.disabled = Boolean(portable);
  const initial = readPosition(editionDigest, manifest.sideCapacityMs);
  const transport = portable
    ? new PortableTransport(manifest.sides, audio, render, failed, manifest.sideCapacityMs, initial, portable.codec)
    : new TapeTransport(manifest.sides, audio, render, failed, manifest.sideCapacityMs, initial);
  transport.setVolume(0.45);

  function pause() {
    if (winding) {
      stopWinding();
      checkpoint();
    }
    transport.pause();
  }

  // Winding runs until another press or a physical end. Cap each tick so a
  // suspended background tab cannot jump across the tape when it wakes.
  function wind(direction: -1 | 1) {
    const stopping = winding === direction;
    pause();
    if (stopping) return;
    winding = direction;
    const active = direction === -1 ? rewind : forward;
    active.textContent = t('Stop');
    active.setAttribute('aria-pressed', 'true');
    let previous = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      transport.wind(winding * 120 * Math.min(now - previous, 100));
      previous = now;
    }, 40);
  }

  sides.forEach((element, i) => element.addEventListener('click', () => {
    if (i === state.side) return;
    pause();
    transport.selectSide(i);
  }, { signal }));
  rewind.addEventListener('click', () => wind(-1), { signal });
  forward.addEventListener('click', () => wind(1), { signal });
  reverse.addEventListener('change', () => {
    if (winding) pause();
    transport.setReverse(reverse.checked);
  }, { signal });
  autoReverse.addEventListener('change', () => transport.setAutoReverse(autoReverse.checked), { signal });
  play.addEventListener('click', () => {
    error.textContent = '';
    if (state.playing) pause();
    else {
      stopWinding();
      void transport.play();
    }
  }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (winding) pause();
      else if (state.playing) checkpoint();
    }
  }, { signal });
  return {
    pause,
    destroy() {
      controller.abort();
      pause();
      transport.destroy();
      play.disabled = true;
      playing.textContent = clock.textContent = error.textContent = '';
      position.value = 0;
      position.removeAttribute('aria-valuetext');
      reverse.disabled = false;
      reverse.checked = autoReverse.checked = false;
    },
  };
}
