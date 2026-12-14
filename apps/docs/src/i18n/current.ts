import { language } from './languages';
import { playgroundText } from './playground';

export const locale = language(location.pathname);
export const t = playgroundText(locale);
