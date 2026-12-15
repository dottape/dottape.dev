import original from '../../../public/cassette.svg?raw';
import { localDrawing } from '../../../artwork.mjs';

export function getStaticPaths() {
  return ['en','it','fr','es'].map(lang => ({ params: { cassette: 'cassette-' + lang }, props: { lang } }));
}

export function GET({ props }) {
  return new Response(localDrawing(original, props.lang), { headers: { 'Content-Type': 'image/svg+xml' } });
}
