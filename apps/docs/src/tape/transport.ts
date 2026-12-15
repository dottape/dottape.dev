type Item = { durationMs: number; asset?: string };
type Side = { items: Item[] };
type Segment = Item & { index: number; mediaMs: number };

// v0.1 rounds each recording separately. The printed tape position follows those
// durations, but the audio clock must run through every frame at its native rate.
// The difference between the two clocks can accumulate across repeated clips.
function mediaDuration(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const frames = (bytes.byteLength - 44) / (2 * view.getUint16(22, true));
  return frames * 1000 / view.getUint32(24, true);
}

// Allow only floating point noise at a boundary, well below a single PCM frame.
const clockEpsilonMs = 1e-6;

export type PlaybackPosition = {
  side: number;
  positionMs: number;
  reverse: boolean;
};

export type PlaybackState = PlaybackPosition & {
  index: number;
  durationMs: number;
  playing: boolean;
  ended: boolean;
  autoReverse: boolean;
};

// The validator guarantees a 44-byte PCM16 WAV header. Decode a short window
// at the original rate so long, low-rate tapes never expand to a full-side
// AudioBuffer at the device's sample rate.
function pcmWindow(context: AudioContext, bytes: Uint8Array, fromMs: number, toMs: number, reverse: boolean) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const rate = view.getUint32(24, true);
  const channels = view.getUint16(22, true);
  const frames = (bytes.byteLength - 44) / (channels * 2);
  const first = Math.round(fromMs * rate / 1000);
  const last = Math.min(Math.round(toMs * rate / 1000), frames);
  if (last <= first) return;
  const buffer = context.createBuffer(channels, last - first, rate);
  for (let channel = 0; channel < channels; channel++) {
    const samples = buffer.getChannelData(channel);
    const frame = reverse ? last - 1 : first;
    const step = (reverse ? -1 : 1) * channels * 2;
    let offset = 44 + (frame * channels + channel) * 2;
    for (let i = 0; i < samples.length; i++, offset += step) {
      samples[i] = view.getInt16(offset, true) / 32768;
    }
  }
  // A restored millisecond position can fall between frames. Anchor playback to
  // the actual first frame so this window still meets the next one exactly.
  return { buffer, offsetMs: (reverse ? frames - last : first) * 1000 / rate };
}

export class TapeTransport {
  private sides: { forward: Segment[]; backward: Segment[]; mediaMs: number }[];
  private capacity: number;
  private audio: Map<string, Uint8Array>;
  private onChange: (state: PlaybackState) => void;
  private onError: (message: string) => void;
  private context?: AudioContext;
  private gain?: GainNode;
  private volume = 1;
  private sources = new Set<AudioBufferSourceNode>();
  private timer?: ReturnType<typeof setInterval>;
  private generation = 0;
  private destroyed = false;
  private side = 0;
  // Both the scheduler and the audio clock advance from zero in travel order.
  // Only public positions and winding use the printed side's forward scale.
  private elapsed = 0;
  private reverse = false;
  private autoReverse = false;
  private playing = false;
  private origin = 0;
  private scheduled = 0;

  constructor(
    sides: Side[], audio: Map<string, Uint8Array>, onChange: (state: PlaybackState) => void,
    onError: (message: string) => void, capacityMs: number, initial?: PlaybackPosition,
  ) {
    this.capacity = capacityMs;
    this.sides = sides.map(({ items }) => {
      const forward: Segment[] = items.map(({ durationMs, asset }, index) => {
        const bytes = asset === undefined ? undefined : audio.get(asset);
        return { index, durationMs, asset, mediaMs: bytes ? mediaDuration(bytes) : durationMs };
      });
      const blank = capacityMs - items.reduce((sum, item) => sum + item.durationMs, 0);
      if (blank > 0) forward.push({ index: -1, durationMs: blank, mediaMs: blank });
      return { forward, backward: [...forward].reverse(), mediaMs: forward.reduce((sum, item) => sum + item.mediaMs, 0) };
    });
    if (initial && Number.isInteger(initial.side) && sides[initial.side] &&
        Number.isSafeInteger(initial.positionMs) && initial.positionMs >= 0 &&
        initial.positionMs <= capacityMs && typeof initial.reverse === 'boolean') {
      this.side = initial.side;
      this.reverse = initial.reverse;
      this.elapsed = this.mediaTime(this.reverse ? capacityMs - initial.positionMs : initial.positionMs);
    }
    this.audio = audio;
    this.onChange = onChange;
    this.onError = onError;
    this.emit();
  }

  private get items() { return this.reverse ? this.sides[this.side].backward : this.sides[this.side].forward; }
  private get ended() { return this.elapsed + clockEpsilonMs >= this.sides[this.side].mediaMs; }

  // Map within each item, so authored pauses and the blank tail keep their
  // lengths. Only a stored position or manual turn loses sub-millisecond detail.
  private mediaTime(printed: number) {
    let media = 0;
    for (const item of this.items) {
      if (printed < item.durationMs) return media + printed * item.mediaMs / item.durationMs;
      printed -= item.durationMs;
      media += item.mediaMs;
    }
    return media;
  }

  private printedTime() {
    let start = 0;
    let printed = 0;
    for (const item of this.items) {
      const end = start + item.mediaMs;
      if (this.elapsed + clockEpsilonMs < end) {
        const within = Math.round((this.elapsed - start) * item.durationMs / item.mediaMs);
        return { index: item.index, printed: printed + Math.min(item.durationMs - 1, within) };
      }
      printed += item.durationMs;
      start = end;
    }
    return { index: this.items.at(-1)!.index, printed: this.capacity };
  }

  private emit() {
    const { index, printed } = this.printedTime();
    this.onChange({
      side: this.side,
      index,
      positionMs: this.reverse ? this.capacity - printed : printed,
      durationMs: this.capacity,
      playing: this.playing,
      ended: this.ended,
      reverse: this.reverse,
      autoReverse: this.autoReverse,
    });
  }

  setVolume(value: number) {
    if (!Number.isFinite(value) || this.destroyed) return;
    this.volume = Math.min(1, Math.max(0, value));
    if (this.gain) this.gain.gain.value = this.volume;
  }

  async play() {
    if (this.destroyed || this.playing || this.ended) return;
    const generation = ++this.generation;
    this.playing = true;
    this.emit();
    try {
      // Create and resume on a user gesture, including after a browser interruption.
      const context = this.context ??= new AudioContext();
      if (!this.gain) {
        this.gain = context.createGain();
        this.gain.connect(context.destination);
        this.setVolume(this.volume);
      }
      await context.resume();
      if (generation !== this.generation) return;
      this.origin = context.currentTime + 0.025 - this.elapsed / 1000;
      this.scheduled = this.elapsed;
      this.timer = setInterval(() => this.tick(), 50);
      this.tick();
    } catch {
      if (generation === this.generation) this.fail();
    }
  }

  private readClock() {
    if (this.context && this.timer !== undefined) {
      this.elapsed = Math.min(this.scheduled, Math.max(this.elapsed, (this.context.currentTime - this.origin) * 1000));
    }
  }

  private tick() {
    if (!this.playing || !this.context || !this.gain) return;
    try {
      this.readClock();
      if (this.ended) {
        this.stop();
        if (this.autoReverse && !this.reverse) {
          this.autoReverse = false;
          this.side = 1 - this.side;
          this.elapsed = 0;
          void this.play();
          return;
        }
      } else {
        // If a background tab stalled beyond the scheduled window, resume at
        // the last scheduled sample rather than skipping unheard material.
        if (this.context.currentTime > this.origin + this.scheduled / 1000) {
          this.origin = this.context.currentTime + 0.025 - this.scheduled / 1000;
        }
        this.schedule(this.context, this.gain);
      }
      this.emit();
    } catch {
      this.fail();
    }
  }

  private schedule(context: AudioContext, gain: GainNode) {
    let start = 0;
    for (const item of this.items) {
      const end = start + item.mediaMs;
      while (this.scheduled < end) {
        if (this.scheduled >= this.elapsed + 4000) return;
        const next = item.asset === undefined ? end : Math.min(end, this.scheduled + 2000);
        if (item.asset !== undefined) {
          const bytes = this.audio.get(item.asset);
          if (!bytes) throw new Error('Missing audio.');
          const from = this.reverse ? end - next : this.scheduled - start;
          const to = this.reverse ? end - this.scheduled : next - start;
          const window = pcmWindow(context, bytes, from, to, this.reverse);
          if (window) {
            const { buffer, offsetMs } = window;
            const source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(gain);
            source.onended = () => this.sources.delete(source);
            source.start(this.origin + (start + offsetMs) / 1000, 0, buffer.duration);
            this.sources.add(source);
          }
        }
        this.scheduled = next;
      }
      start = end;
    }
  }

  private stop() {
    this.generation++;
    this.playing = false;
    clearInterval(this.timer);
    this.timer = undefined;
    for (const source of this.sources) {
      source.onended = null;
      source.disconnect();
      source.stop();
    }
    this.sources.clear();
  }

  private fail() {
    this.stop();
    this.emit();
    this.onError('Audio playback failed. Check your browser’s audio settings and try again.');
  }

  pause() {
    if (this.destroyed || !this.playing) return;
    this.readClock();
    this.stop();
    this.emit();
  }

  wind(deltaMs: number) {
    if (this.destroyed || !Number.isFinite(deltaMs)) return;
    this.readClock();
    this.stop();
    const delta = Math.round(deltaMs) * (this.reverse ? -1 : 1);
    this.elapsed = this.mediaTime(Math.min(this.capacity, Math.max(0, this.printedTime().printed + delta)));
    this.emit();
  }

  setReverse(value: boolean) {
    if (this.destroyed || this.reverse === value) return;
    const resume = this.playing;
    this.readClock();
    this.stop();
    this.reverse = value;
    this.elapsed = this.sides[this.side].mediaMs - this.elapsed;
    if (resume && !this.ended) void this.play();
    else this.emit();
  }

  setAutoReverse(value: boolean) {
    if (this.destroyed || this.autoReverse === value) return;
    this.autoReverse = value;
    this.emit();
  }

  selectSide(index: number) {
    if (this.destroyed || index === this.side || !Number.isInteger(index) || !this.sides[index]) return;
    this.readClock();
    this.stop();
    const target = this.capacity - this.printedTime().printed;
    this.side = index;
    this.elapsed = this.mediaTime(target);
    this.emit();
  }

  destroy() {
    if (this.destroyed) return;
    this.pause();
    this.destroyed = true;
    this.stop();
    this.gain?.disconnect();
    void this.context?.close().catch(() => {});
  }
}
