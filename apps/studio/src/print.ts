type Panel = 'cover' | 'spine' | 'label-A' | 'label-B';

export async function printArtwork(role: Panel, title: string, artist: string, color: string): Promise<Uint8Array<ArrayBuffer>> {
  const canvas = document.createElement('canvas');
  // The label strip is four times the 450 × 82 opening in EditionCassette.
  canvas.width = role === 'cover' ? 960 : role === 'spine' ? 180 : 1800;
  canvas.height = role.startsWith('label') ? 328 : 1440;
  const ctx = canvas.getContext('2d')!;
  const ink = '#161714';
  const paper = '#f6f1df';
  const [red, green, blue] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  const contrast = .299 * red + .587 * green + .114 * blue < 115 ? paper : ink;

  function box(x: number, y: number, w: number, h: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function disc(x: number, y: number, radius: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wrap at words where possible. Measure unbroken names too, keeping graphemes intact.
  function lettering(text: string, x: number, y: number, width: number, height: number,
    size: number, weight: number, fill: string) {
    const letters = Array.from(new Intl.Segmenter().segment(text.trim()), part => part.segment);
    let lines: string[];
    do {
      lines = [];
      ctx.font = weight + ' ' + size + 'px Arial, sans-serif';
      let line = '';
      for (const letter of letters) {
        if (line && ctx.measureText(line + letter).width > width) {
          const space = line.lastIndexOf(' ');
          lines.push(space > 0 ? line.slice(0, space) : line);
          line = space > 0 ? line.slice(space + 1) : '';
        }
        line += letter;
      }
      lines.push(line);
      if (lines.length * size * 1.15 <= height) break;
      size = Math.floor(size * .9);
    } while (size > 8);
    ctx.fillStyle = fill;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    lines.forEach((line, i) => ctx.fillText(line, x, y + height / 2 + (i - (lines.length - 1) / 2) * size * 1.15, width));
  }

  box(0, 0, canvas.width, canvas.height, paper);
  if (role === 'cover') {
    box(48, 48, 864, 8, ink);
    lettering(title, 44, 64, 868, 265, 150, 800, ink);
    box(48, 343, 864, 3, ink);
    lettering(artist, 48, 352, 768, 130, 58, 400, ink);
    disc(883, 417, 29, color);

    // Two offset sets of grooves meet at a hard cut across the sleeve.
    box(48, 496, 864, 896, ink);
    for (let half = 0; half < 2; half++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(48, 496 + half * 448, 864, 448);
      ctx.clip();
      const cx = half ? 608 : 352;
      const ground = half ? color : contrast;
      box(48, 496, 864, 896, ground);
      for (let r = 576; r > 64; r -= 64) {
        disc(cx, 944, r, half ? contrast : color);
        disc(cx, 944, r - 32, ground);
      }
      disc(cx, 944, 64, contrast === ink ? paper : ink);
      ctx.restore();
    }
  } else if (role === 'spine') {
    ctx.translate(180, 0);
    ctx.rotate(Math.PI / 2);
    box(0, 0, 1440, 180, ink);
    disc(86, 90, 50, color);
    disc(86, 90, 18, paper);
    lettering(title, 172, 12, 704, 156, 80, 800, paper);
    box(900, 24, 3, 132, paper);
    lettering(artist, 930, 12, 476, 156, 48, 400, paper);
  } else {
    const front = role === 'label-A';
    const ground = front ? paper : ink;
    const type = front ? ink : paper;
    box(0, 0, 1800, 328, ground);
    box(0, 0, 284, 328, type);
    lettering(front ? 'A' : 'B', 54, 4, 190, 320, 244, 800, ground);
    lettering(title, 330, 10, 1128, 177, 127, 800, type);
    box(330, 195, 1128, 4, type);
    lettering(artist, 330, 205, 1128, 113, 70, 400, type);
    for (let r = 144; r > 0; r -= 48) {
      disc(1640, 164, r, color);
      disc(1640, 164, r - 24, contrast);
    }
  }

  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
  });
  return new Uint8Array(await png.arrayBuffer());
}
