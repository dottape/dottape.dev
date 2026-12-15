// Synthetic input for testing the browser importer.
import { MAX_ARCHIVE_BYTES } from '../../apps/docs/src/tape/archive.ts';

const encoder = new TextEncoder();
export function encodeWav(audio) {
  const { sampleRate, numberOfChannels: channels, length } = audio;
  const frameSize = channels * 2;
  const size = 44 + length * frameSize;
  if (![1, 2].includes(channels) || !Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 48000 ||
      !Number.isSafeInteger(length) || Math.round(1000 * length / sampleRate) < 1 || size > MAX_ARCHIVE_BYTES) {
    throw new RangeError('Invalid WAV test input.');
  }
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  bytes.set(encoder.encode('RIFF'));
  view.setUint32(4, size - 8, true);
  bytes.set(encoder.encode('WAVEfmt '), 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * frameSize, true);
  view.setUint16(32, frameSize, true);
  view.setUint16(34, 16, true);
  bytes.set(encoder.encode('data'), 36);
  view.setUint32(40, size - 44, true);
  for (let channel = 0; channel < channels; channel++) {
    const samples = audio.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const sample = Math.round(samples[i] * 32768);
      view.setInt16(44 + i * frameSize + 2 * channel, Math.min(32767, Math.max(-32768, sample)), true);
    }
  }
  return bytes;
}
