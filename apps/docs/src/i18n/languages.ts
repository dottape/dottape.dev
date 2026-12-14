export const languages = { en: 'English', it: 'Italiano', fr: 'Français', es: 'Español' };
export type Language = keyof typeof languages;
export const codes = Object.keys(languages) as Language[];

export function language(path: string): Language {
  return codes.find(code => path.startsWith('/' + code + '/')) ?? 'en';
}

export function localPath(path: string, lang: Language) {
  const prefix = lang === 'en' ? '' : '/' + lang;
  return prefix + path.replace(/^\/(it|fr|es)(?=\/)/, '');
}

export function markdownPath(path: string) {
  const slug = path === localPath('/', language(path)) ? path + 'index' : path.slice(0, -1);
  return '/markdown' + slug + '.md';
}

export function translatedPaths() {
  return codes.filter(lang => lang !== 'en').map(lang => ({ params: { lang } }));
}
