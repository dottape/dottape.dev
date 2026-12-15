"""Bounded ZIP32 STORE packer and independent media check for portable v0.2."""
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import stat
import struct
import subprocess
import sys
from zipfile import ZIP_STORED, ZipFile

MIB = 1024 * 1024
AUDIO = re.compile(r'audio/[a-z][a-z0-9-]{0,47}\.(flac|opus)')
ILLUSTRATION = re.compile(r'artwork/[A-Za-z0-9._-]{1,188}\.png')
ART = re.compile(r'art/(cover|spine|label-A|label-B|booklet)\.png')


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def pack(output, media, metadata):
    manifest = json.loads((metadata / 'manifest.json').read_text())
    codec = manifest['representation']['codec']
    with ZipFile(output, 'w', compression=ZIP_STORED, allowZip64=False) as archive:
        for name in ['manifest.json', 'proofs.json']:
            archive.write(metadata / name, name)
        design = manifest['editorial']['design']
        if manifest['profile'] == 'portable-alpha2':
            for image in design['images'].values():
                path = image['path']
                require(ILLUSTRATION.fullmatch(path), path)
                archive.write(metadata / path, path)
        else:
            for image in design:
                path = 'art/' + image['role'] + '.png'
                require(ART.fullmatch(path), path)
                archive.write(Path('examples/tidal-hours') / path, path)
        for recording in dict.fromkeys(t['recordingId'] for t in manifest['representation']['tracks']):
            name = recording + '.' + codec
            require(AUDIO.fullmatch('audio/' + name), name)
            archive.write(media / name, 'audio/' + name)


def decode(file, codec):
    # Restrict probing and decoding to the expected local media container.
    fmt = 'ogg' if codec == 'opus' else 'flac'
    source = ['-v', 'error', '-protocol_whitelist', 'file', '-f', fmt, '-i', file]
    info = json.loads(subprocess.check_output([
        'ffprobe', *source, '-show_entries', 'stream=codec_name,channels,sample_rate', '-of', 'json']))
    streams = info['streams']
    require(len(streams) == 1 and streams[0].get('codec_name') == codec and
            streams[0].get('channels') == 2 and streams[0].get('sample_rate') == '48000', 'unexpected stream')
    size = 0
    digest = sha256()
    with subprocess.Popen(['ffmpeg', '-nostdin', '-xerror', *source, '-f', 's16le', '-'],
                          stdout=subprocess.PIPE) as proc:
        for chunk in iter(lambda: proc.stdout.read(MIB), b''):
            size += len(chunk)
            if size > 2700 * 48000 * 4:
                proc.kill()
                raise ValueError('decoded side capacity exceeded')
            digest.update(chunk)
        require(proc.wait() == 0 and size > 0 and size % 4 == 0, 'decode failed')
    return {'frames': size // 4, 'pcm': digest.hexdigest()}


def inspect(path, staging):
    total = path.stat().st_size
    require(22 <= total <= 2048 * MIB, 'archive size')
    entries = {}
    art_size = 0
    # Bound central directory work before constructing ZipFile.
    with path.open('rb') as raw:
        raw.seek(-22, 2)
        marker, disk, start, here, count, size, offset, comment = struct.unpack('<I4H2IH', raw.read(22))
        require(marker == 0x06054B50 and disk == start == comment == 0 and
                1 <= here == count <= 256 and size <= 256 * (46 + 200) and
                offset + size + 22 == total, 'central directory')
        with ZipFile(path) as archive:
            require(len(archive.infolist()) == count, 'entry count')
            cursor = 0
            for z in sorted(archive.infolist(), key=lambda entry: entry.header_offset):
                name = z.orig_filename
                audio = AUDIO.fullmatch(name)
                image = ART.fullmatch(name) or ILLUSTRATION.fullmatch(name)
                require(name in ('manifest.json', 'proofs.json') or audio or image, 'unexpected path')
                require(name not in entries and z.header_offset == cursor and not z.extra and not z.comment
                        and z.flag_bits in (0, 2048) and z.compress_type == ZIP_STORED
                        and stat.S_IFMT(z.external_attr >> 16) in (0, stat.S_IFREG)
                        and z.compress_size == z.file_size > 0, 'invalid ZIP member')
                raw.seek(cursor)
                fields = struct.unpack('<I5H3I2H', raw.read(30))
                require(fields == (0x04034B50, z.extract_version, z.flag_bits, 0,
                        fields[4], fields[5], z.CRC, z.file_size, z.file_size, len(name), 0)
                        and raw.read(len(name)) == name.encode('ascii'), 'local header mismatch')
                cursor += 30 + len(name) + z.file_size
                require(cursor <= offset, 'overlapping entry')
                if image:
                    art_size += z.file_size
                    require(art_size <= 32 * MIB and z.file_size <= 8 * MIB, 'image size')
                elif not audio:
                    require(z.file_size <= MIB, 'metadata size')
                # Only allowlisted names are staged. Each media file lives for one decode.
                target = staging / name
                target.parent.mkdir(exist_ok=True)
                with archive.open(z) as src, target.open('xb') as dest:
                    shutil.copyfileobj(src, dest, length=MIB)
                with target.open('rb') as data:
                    digest = sha256()
                    for block in iter(lambda: data.read(MIB), b''):
                        digest.update(block)
                entries[name] = {'digest': digest.hexdigest()}
                if audio:
                    entries[name].update(decode(target, audio.group(1)))
                    target.unlink()
            require(cursor == offset, 'unaccounted ZIP bytes')
    print(json.dumps(entries))


if __name__ == '__main__':
    mode, *args = sys.argv[1:]
    if mode == 'pack':
        pack(*map(Path, args))
    elif mode == 'inspect':
        inspect(*map(Path, args))
    else:
        raise ValueError('unknown command')
