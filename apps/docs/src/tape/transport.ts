type Item = { durationMs: number; asset?: string };
type Side = { items: Item[] };
type Segment = Item & { index: number };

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
  const first = Math.round(fromMs * rate / 1000);
  const last = Math.min(Math.round(toMs * rate / 1000), (bytes.byteLength - 44) / (channels * 2));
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
  return buffer;
}

export class TapeTransport {
  private sides: { forward: Segment[]; backward: Segment[] }[];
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
      const forward: Segment[] = items.map(({ durationMs, asset }, index) => ({ index, durationMs, asset }));
      const blank = capacityMs - items.reduce((sum, item) => sum + item.durationMs, 0);
      if (blank > 0) forward.push({ index: -1, durationMs: blank });
      return { forward, backward: [...forward].reverse() };
    });
    if (initial && Number.isInteger(initial.side) && sides[initial.side] &&
        Number.isSafeInteger(initial.positionMs) && initial.positionMs >= 0 &&
        initial.positionMs <= capacityMs && typeof initial.reverse === 'boolean') {
      this.side = initial.side;
      this.reverse = initial.reverse;
      this.elapsed = this.reverse ? capacityMs - initial.positionMs : initial.positionMs;
    }
    this.audio = audio;
    this.onChange = onChange;
    this.onError = onError;
    this.emit();
  }

  private get items() { return this.reverse ? this.sides[this.side].backward : this.sides[this.side].forward; }
  private get position() { return this.reverse ? this.capacity - this.elapsed : this.elapsed; }
  private get ended() { return this.elapsed >= this.capacity; }

  private emit() {
    let end = 0;
    const active = this.items.find(item => (end += item.durationMs) > this.elapsed) ?? this.items.at(-1)!;
    this.onChange({
      side: this.side,
      index: active.index,
      positionMs: this.position,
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
      this.elapsed = Math.min(this.scheduled, Math.max(this.elapsed, Math.round((this.context.currentTime - this.origin) * 1000)));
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
      const end = start + item.durationMs;
      while (this.scheduled < end) {
        if (this.scheduled >= this.elapsed + 4000) return;
        const next = item.asset === undefined ? end : Math.min(end, this.scheduled + 2000);
        if (item.asset !== undefined) {
          const bytes = this.audio.get(item.asset);
          if (!bytes) throw new Error('Missing audio.');
          const from = this.reverse ? end - next : this.scheduled - start;
          const to = this.reverse ? end - this.scheduled : next - start;
          const buffer = pcmWindow(context, bytes, from, to, this.reverse);
          if (buffer) {
            const source = context.createBufferSource();
            source.buffer = buffer;
            source.connect(gain);
            source.onended = () => this.sources.delete(source);
            source.start(this.origin + this.scheduled / 1000, 0, (next - this.scheduled) / 1000);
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
    this.elapsed = Math.min(this.capacity, Math.max(0, this.elapsed + delta));
    this.emit();
  }

  setReverse(value: boolean) {
    if (this.destroyed || this.reverse === value) return;
    const resume = this.playing;
    this.readClock();
    this.stop();
    this.reverse = value;
    this.elapsed = this.capacity - this.elapsed;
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
    this.side = index;
    this.elapsed = this.capacity - this.elapsed;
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
