export const languages = { en: 'English', it: 'Italiano', fr: 'Français', es: 'Español' };

export function preferredLanguage(header) {
  let best = 'en', weight = 0;
  for (const entry of (header ?? '').toLowerCase().split(',')) {
    const [tag, quality = '1'] = entry.trim().split(/;\s*q=/);
    const lang = tag.split('-')[0];
    const q = Number(quality);
    if (q > weight && q <= 1 && Object.hasOwn(languages, lang)) {
      best = lang;
      weight = q;
    }
  }
  return best;
}
