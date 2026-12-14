import { MAX_ARCHIVE_BYTES, readArchive } from './archive';
import { validateTape, type ValidatedTape } from './manifest';

export type Inspection = ValidatedTape & {
  audio: Map<string, Uint8Array>;
  images: Map<string, Uint8Array>;
  fileCount: number;
  size: number;
};

self.onmessage = async ({ data: file }: MessageEvent<Blob>) => {
  try {
    if (file.size > MAX_ARCHIVE_BYTES) throw new Error('Archive exceeds 256 MiB.');
    const buffer = await file.arrayBuffer();
    const entries = readArchive(new Uint8Array(buffer));
    const result = await validateTape(entries);
    const audio = new Map<string, Uint8Array>();
    for (const [id, asset] of Object.entries(result.manifest.assets)) {
      audio.set(id, entries.get(asset.path)!);
    }
    const images = new Map<string, Uint8Array>();
    for (const [id, image] of Object.entries(result.manifest.design?.images ?? {})) {
      const bytes = entries.get(image.path)!;
      if (typeof createImageBitmap !== 'function') throw new Error('This browser cannot verify PNG artwork.');
      // The manifest bounds each image. Decode one at a time and never retain its pixel buffer.
      try {
        const bitmap = await createImageBitmap(new Blob([bytes.slice()], { type: 'image/png' }));
        bitmap.close();
      } catch {
        throw new Error(`Unable to decode PNG artwork: ${image.path}.`);
      }
      images.set(id, bytes);
    }
    const report: Inspection = { ...result, audio, images, fileCount: entries.size, size: file.size };
    // Transfer the backing buffer once, even if an asset is used many times.
    self.postMessage(report, { transfer: [buffer] });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Could not inspect this file.' });
  }
};
