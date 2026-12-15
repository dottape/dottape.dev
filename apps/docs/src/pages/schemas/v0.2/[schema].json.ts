import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function getStaticPaths() {
  return ['manifest.schema', 'proofs.schema'].map(schema => ({
    params: { schema },
    props: { content: readFileSync(resolve('../../spec/v0.2', schema + '.json'), 'utf8') },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(props.content, { headers: { 'Content-Type': 'application/schema+json' } });
