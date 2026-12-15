"""Generate a standalone player after the C90s pass the v0.2 verifier."""
import base64
import hashlib
import json
from pathlib import Path
import struct
from zipfile import ZIP_STORED, ZipFile

ROOT = Path('output/c90')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def digest(value):
    # The demo uses ASCII keys and integer numbers.
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()


def index(codec):
    path = ROOT / f'tidal-hours-{codec}.tape'
    record = json.loads(path.with_suffix('.tape.delivery.json').read_text())['record']
    with path.open('rb') as raw, ZipFile(path) as archive:
        require(path.stat().st_size == record['bytes'], 'Archive size mismatch')
        require(hashlib.file_digest(raw, 'sha256').hexdigest() == record['archiveDigest'], 'Archive hash mismatch')
        manifest = json.loads(archive.read('manifest.json'))
        edition, rep = manifest['editorial'], manifest['representation']
        require(rep['codec'] == codec and digest(rep) == record['representationDigest'], 'Incorrect encoding')
        require(digest(edition) == rep['editionDigest'], 'Edition hash mismatch')
        require(edition['title'] == 'Tidal Hours' and edition['sideCapacitySeconds'] == 2700, 'Expected Tidal Hours C90')
        cover = archive.read('art/cover.png')
        source = [track for side in edition['sides'] for track in side['tracks']]
        require(len(rep['tracks']) == len(source) == 6, 'Expected six tracks')
        tracks, cursor = [], 0
        for i, track in enumerate(rep['tracks']):
            name = 'ab'[i // 3] + str(i % 3 + 1)
            require(track['recordingId'] == source[i]['recordingId'] == name
                    and track['frames'] == 900 * track['sampleRate'], 'Unexpected track order or length')
            entry = archive.getinfo(f'audio/{name}.{codec}')
            require(entry.compress_type == ZIP_STORED, 'Expected stored audio')
            raw.seek(entry.header_offset + 26)
            offset = entry.header_offset + 30 + sum(struct.unpack('<HH', raw.read(4)))
            require(cursor < offset <= cursor + 2**20 and entry.file_size <= 64 * 2**20, 'Unexpected demo layout')
            raw.seek(cursor)
            prefix = hashlib.sha256(raw.read(offset - cursor)).hexdigest()
            require(hashlib.sha256(raw.read(entry.file_size)).hexdigest() == track['audioDigest'], 'Audio hash mismatch')
            tracks.append(dict(title=source[i]['title'], start=offset, size=entry.file_size,
                               prefix=prefix, sha=track['audioDigest']))
            cursor = offset + entry.file_size
        tail = hashlib.sha256(raw.read()).hexdigest()
    return dict(codec=codec, bytes=record['bytes'], tracks=tracks, tail=tail), rep['editionDigest'], cover


if __name__ == '__main__':
    flac, edition, cover = index('flac')
    opus, other, art = index('opus')
    require(edition == other and cover == art, 'Expected one edition and cover')
    page = Path(__file__).with_suffix('.html').read_text()
    data = json.dumps([flac, opus], separators=(',', ':')).replace('<', r'\u003c')
    (ROOT / 'listen.html').write_text(page.replace('COVER_DATA', base64.b64encode(cover).decode()).replace('DEMO_DATA', data))
