import drawing from '../../../docs/public/cassette.svg?raw';

// Serve the same mechanical fragments locally, even when the docs site is unavailable.
export function GET() {
  return new Response(drawing, { headers: { 'Content-Type': 'image/svg+xml' } });
}
