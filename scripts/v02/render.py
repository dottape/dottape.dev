"""Render Tidal Hours. Requires Python 3, a C compiler and ffmpeg with libopus."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import subprocess
import tempfile

TRACKS = ("a1", "a2", "a3", "b1", "b2", "b3")


def render(program, directory, seconds, track):
    print(f"Rendering {track}", flush=True)
    ffmpeg = [
        "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-y",
        "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", "pipe:0",
        "-map", "0:a", "-c:a", "flac", "-compression_level", "5", directory / f"{track}.flac",
        "-map", "0:a", "-c:a", "libopus", "-b:a", "160k", "-vbr", "constrained",
        "-bitexact", directory / f"{track}.opus",
        "-map", "0:a", "-c:a", "pcm_s16le", "-f", "hash", "-hash", "sha256", "pipe:1",
    ]
    with subprocess.Popen([program, str(TRACKS.index(track)), str(seconds)],
                          stdout=subprocess.PIPE) as source:
        try:
            result = subprocess.check_output(ffmpeg, stdin=source.stdout, text=True)
        finally:
            source.stdout.close()
        if source.wait():
            raise RuntimeError(f"Synthesis failed for {track}")
    print(f"Rendered {track}", flush=True)
    return track, result.strip().split("=")[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("output/c90/media"))
    parser.add_argument("--seconds", type=int, default=900)
    args = parser.parse_args()
    if not 1 <= args.seconds <= 900:
        parser.error("--seconds must be between 1 and 900")
    if args.seconds != 900 and args.out.resolve() == Path("output/c90/media").resolve():
        parser.error("Use --out with a separate directory for short test renders")
    args.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=args.out) as temp:
        directory = Path(temp)
        program = directory / "music"
        subprocess.run(["cc", "-std=c11", "-O3", "-Wall", "-Wextra", "-Werror",
                        Path(__file__).with_name("music.c"), "-o", program, "-lm"], check=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            hashes = dict(pool.map(lambda name: render(program, directory, args.seconds, name), TRACKS))
        for track in TRACKS:
            for ext in (".opus", ".flac"):
                source = directory / (track + ext)
                source.replace(args.out / source.name)
        summary = directory / "masters.json"
        summary.write_text(json.dumps(hashes, indent=2) + "\n")
        summary.replace(args.out / summary.name)


if __name__ == "__main__":
    main()
