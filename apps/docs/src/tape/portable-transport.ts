import type { PlaybackPosition, PlaybackState } from './transport.ts';

type Side = { items: { durationMs: number; asset?: string }[] };
type Segment = { index: number; start: number; end: number; asset?: string };

// One native media element keeps the user's playback gesture across tracks.
// Only the current compressed recording needs a blob URL. Silence uses a
// separate clock so buffering a recording never consumes tape time.
export class PortableTransport {
  private sides: Segment[][];
  private audio: Map<string, Uint8Array>;
  private onChange: (state: PlaybackState) => void;
  private onError: (message: string) => void;
  private capacity: number;
  private mime: string;
  private media?: HTMLAudioElement;
  private url?: string;
  private timer?: ReturnType<typeof setInterval>;
  private generation = 0;
  private destroyed = false;
  private side = 0;
  private position = 0;
  private silenceOrigin = 0;
  private playing = false;
  private autoReverse = false;
  private volume = 1;

  constructor(
    sides: Side[], audio: Map<string, Uint8Array>, onChange: (state: PlaybackState) => void,
    onError: (message: string) => void, capacityMs: number, initial: PlaybackPosition | undefined,
    codec: 'opus' | 'flac',
  ) {
    this.audio = audio;
    this.onChange = onChange;
    this.onError = onError;
    this.capacity = capacityMs;
    this.mime = codec === 'opus' ? 'audio/ogg; codecs=opus' : 'audio/flac';
    this.sides = sides.map(({ items }) => {
      let end = 0;
      const segments: Segment[] = items.map(({ durationMs, asset }, index) => {
        const start = end;
        end += durationMs;
        return { index, start, end, asset };
      });
      if (end < capacityMs) segments.push({ index: -1, start: end, end: capacityMs });
      return segments;
    });
    if (initial && Number.isInteger(initial.side) && sides[initial.side] &&
        Number.isSafeInteger(initial.positionMs) && initial.positionMs >= 0 && initial.positionMs <= capacityMs) {
      this.side = initial.side;
      this.position = initial.positionMs;
    }
    this.emit();
  }

  private get segment() {
    const segments = this.sides[this.side];
    return segments.find(item => item.end > this.position) ?? segments.at(-1)!;
  }

  private emit() {
    this.onChange({
      side: this.side, index: this.segment.index, positionMs: this.position, durationMs: this.capacity,
      playing: this.playing, ended: this.position === this.capacity, reverse: false, autoReverse: this.autoReverse,
    });
  }

  private readClock(item: Segment) {
    if (!this.playing) return;
    if (item.asset === undefined) {
      this.position = Math.min(item.end, Math.floor(performance.now() - this.silenceOrigin));
    } else if (this.media) {
      // Only the native ended event advances to the next recording. Browsers
      // can round currentTime up before the final audible frame has played.
      const current = item.start + Math.round(this.media.currentTime * 1000);
      this.position = Math.max(this.position, Math.min(item.end - 1, current));
    }
  }

  private advance(item: Segment) {
    this.stop();
    this.position = item.end;
    if (this.position === this.capacity) {
      if (!this.autoReverse) return this.emit();
      this.autoReverse = false;
      this.side = 1 - this.side;
      this.position = 0;
    }
    void this.play();
  }

  async play() {
    if (this.destroyed || this.playing || this.position >= this.capacity) return;
    const generation = ++this.generation;
    const item = this.segment;
    this.playing = true;
    this.silenceOrigin = performance.now() - this.position;
    this.emit();
    if (generation !== this.generation) return;
    const fail = () => {
      if (generation !== this.generation) return;
      this.stop();
      this.emit();
      this.onError('Audio playback failed. Check your browser’s audio settings and try again.');
    };
    try {
      this.timer = setInterval(() => {
        if (generation !== this.generation) return;
        this.readClock(item);
        if (this.position === item.end) this.advance(item);
        else this.emit();
      }, 100);
      if (item.asset === undefined) return;
      const bytes = this.audio.get(item.asset);
      if (!bytes) return fail();
      const media = this.media ??= new Audio();
      const data = bytes.buffer instanceof ArrayBuffer
        ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : bytes.slice();
      const url = this.url = URL.createObjectURL(new Blob([data], { type: this.mime }));
      const offset = (this.position - item.start) / 1000;
      media.volume = this.volume;
      media.onended = () => {
        if (generation === this.generation && media.ended) this.advance(item);
      };
      media.onerror = () => { if (media.error) fail(); };
      media.onpause = () => {
        if (generation === this.generation && media.paused && !media.ended && !media.error) this.pause();
      };
      media.onloadedmetadata = () => {
        if (generation !== this.generation || !offset) return;
        try { media.currentTime = offset; } catch { fail(); }
      };
      media.src = url;
      await media.play();
    } catch { fail(); }
  }

  private stop() {
    this.generation++;
    this.playing = false;
    clearInterval(this.timer);
    this.timer = undefined;
    if (this.media && this.url) {
      this.media.onended = this.media.onerror = this.media.onloadedmetadata = this.media.onpause = null;
      this.media.pause();
      this.media.removeAttribute('src');
      this.media.load();
      URL.revokeObjectURL(this.url);
      this.url = undefined;
    }
  }

  pause() {
    if (this.destroyed || !this.playing) return;
    this.readClock(this.segment);
    this.stop();
    this.emit();
  }

  wind(deltaMs: number) {
    if (this.destroyed || !Number.isFinite(deltaMs)) return;
    this.readClock(this.segment);
    this.stop();
    this.position = Math.max(0, Math.min(this.capacity, this.position + Math.round(deltaMs)));
    this.emit();
  }

  selectSide(index: number) {
    if (this.destroyed || index === this.side || !Number.isInteger(index) || !this.sides[index]) return;
    this.readClock(this.segment);
    this.stop();
    this.position = this.capacity - this.position;
    this.side = index;
    this.emit();
  }

  setVolume(value: number) {
    if (this.destroyed || !Number.isFinite(value)) return;
    this.volume = Math.min(1, Math.max(0, value));
    if (this.media) this.media.volume = this.volume;
  }

  setReverse(_value: boolean) { /* Native compressed playback is forward only. */ }

  setAutoReverse(value: boolean) {
    if (this.destroyed || this.autoReverse === value) return;
    this.autoReverse = value;
    this.emit();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.readClock(this.segment);
    this.stop();
    this.media = undefined;
    this.emit();
  }
}
