import { crc32, MAX_ARCHIVE_BYTES } from '../../docs/src/tape/archive.ts';

const encoder = new TextEncoder();

// ZIP32 STORE. Keep the recordings as separate Blob parts to avoid a second full-size JS buffer.
export function pack(files: Map<string, Uint8Array<ArrayBuffer>>) {
  if (files.size > 256) throw new RangeError('At most 256 archive entries.');
  const parts: BlobPart[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const [path, bytes] of files) {
    const name = encoder.encode(path);
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);
    header.setUint16(4, 10, true);
    header.setUint16(12, 33, true); // 1980-01-01
    header.setUint32(14, crc32(bytes), true);
    header.setUint32(18, bytes.length, true);
    header.setUint32(22, bytes.length, true);
    header.setUint16(26, name.length, true);
    parts.push(header, name, bytes);

    const record = new Uint8Array(46 + name.length);
    const view = new DataView(record.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 10, true);
    record.set(new Uint8Array(header.buffer, 4), 6);
    view.setUint32(42, offset, true);
    record.set(name, 46);
    directory.push(record);
    directorySize += record.length;
    offset += header.byteLength + name.length + bytes.length;
  }
  if (offset + directorySize + 22 > MAX_ARCHIVE_BYTES) throw new RangeError('Archive exceeds 256 MiB.');
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.size, true);
  end.setUint16(10, files.size, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end], { type: 'application/octet-stream' });
}
