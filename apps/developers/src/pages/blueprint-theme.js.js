import { themeScript } from '../../../docs/src/blueprint-theme.mjs';

export function GET() {
  return new Response(themeScript, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
}
