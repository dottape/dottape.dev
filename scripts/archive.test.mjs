import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { crc32 } from 'node:zlib';
import { MAX_ARCHIVE_BYTES, readArchive } from '../apps/docs/src/tape/archive.ts';

const folder = 'examples/harbour-lights/';
const sample = readFileSync(folder + 'harbour-lights.tape');

// Small ZIP records allow boundary and corruption tests without modifying the example.
function zip(names = ['a', 'b']) {
  const local = [];
  const central = [];
  let size = 0;
  for (const name of names) {
    const path = Buffer.from(name);
    const data = Buffer.from('abc');
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(10, 4);
    header.writeUInt16LE(0x0800, 6);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(path.length, 26);
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50);
    header.copy(record, 6, 4, 28);
    record.writeUInt32LE(0x81a40000, 38);
    record.writeUInt32LE(size, 42);
    local.push(header, path, data);
    central.push(record, path);
    size += header.length + path.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(names.length, 8);
  end.writeUInt16LE(names.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(size, 16);
  return Buffer.concat([...local, directory, end]);
}

test('reads Harbour Lights from a view with a nonzero offset', () => {
  const padded = Buffer.concat([Buffer.alloc(7), sample, Buffer.alloc(3)]);
  const files = readArchive(new Uint8Array(padded.buffer, padded.byteOffset + 7, sample.length));
  assert.deepEqual(JSON.parse(new TextDecoder().decode(files.get('manifest.json'))),
    JSON.parse(readFileSync(folder + 'manifest.json')));
  assert.equal(Buffer.from(files.get('audio/leaving.wav').subarray(0, 4)).toString(), 'RIFF');
  assert.equal(files.get('audio/leaving.wav').buffer, padded.buffer);
});

test('accepts 256 regular files, ASCII nested paths and the 200-byte boundary', () => {
  const names = Array.from({ length: 255 }, (_, i) => 'audio/track_' + i + '-b.wav');
  names.push('x'.repeat(200));
  assert.deepEqual([...readArchive(zip(names)).keys()], names);
  assert.throws(() => readArchive(zip([...names, 'extra'])), /256 files/);
  assert.throws(() => readArchive(zip([])), /256 files/);
  assert.throws(() => readArchive(zip(['x'.repeat(201)])), /filename length/);
  assert.throws(() => readArchive(new Uint8Array(MAX_ARCHIVE_BYTES + 1)), /256 MiB/);
});

test('rejects unsafe paths, duplicate names and file versus directory conflicts', () => {
  for (const path of ['', '/b', '../b', 'a/./b', 'a/..', 'a//b', 'a/', 'a\\b', 'c:/b',
    'café', 'a b', 'a\0b', 'a\nb', 'a%2fb']) {
    assert.throws(() => readArchive(zip([path])), /filename/, path);
  }
  for (const names of [['a', 'a'], ['a', 'A'], ['a', 'A/b'], ['a/b', 'A']]) {
    assert.throws(() => readArchive(zip(names)), /conflicting/i);
  }
});

test('rejects truncation, hidden bytes and bad directory boundaries', () => {
  const bytes = zip();
  for (let n = 0; n < bytes.length; n++) {
    assert.throws(() => readArchive(bytes.subarray(0, n)), /ZIP/);
  }
  assert.throws(() => readArchive(Buffer.concat([bytes, Buffer.alloc(1)])), /ZIP/);
  const end = bytes.length - 22;
  for (const offset of [4, 6, 8, 10, 12, 16, 20]) {
    const copy = Buffer.from(bytes);
    copy[end + offset] ^= 1;
    assert.throws(() => readArchive(copy), /ZIP/);
  }
  const directory = bytes.readUInt32LE(end + 16);
  bytes.writeUInt32LE(directory + 1, end + 16);
  const hidden = Buffer.concat([bytes.subarray(0, directory), Buffer.alloc(1), bytes.subarray(directory)]);
  assert.throws(() => readArchive(hidden), /Unexpected bytes/);
});

test('rejects ambiguous metadata, unsupported encodings and corrupt data', () => {
  const bytes = zip();
  const directory = bytes.readUInt32LE(bytes.length - 6);
  for (const [offset, value, reason] of [
    [0, 0, /Invalid/], [4, 0, /header/], [12, 1, /header/], [28, 1, /extra fields/],
    [30, 98, /filename/], [31, 0, /CRC mismatch/],
    [directory, 0, /directory/], [directory + 8, 1, /STORE/], [directory + 8, 8, /STORE/],
    [directory + 10, 8, /STORE/], [directory + 20, 2, /STORE/],
    [directory + 30, 1, /extra fields/], [directory + 32, 1, /comments/],
    [directory + 34, 1, /disks/], [directory + 38, 0x10, /regular files/],
    [directory + 41, 0xa1, /regular files/], [directory + 42, 1, /contiguous/],
    [directory + 47 + 42, 0, /overlapping/],
  ]) {
    const copy = Buffer.from(bytes);
    copy[offset] = value;
    assert.throws(() => readArchive(copy), reason, 'offset ' + offset);
  }
});
