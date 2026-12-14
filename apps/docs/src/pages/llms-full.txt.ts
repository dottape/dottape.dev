import type { APIRoute } from 'astro';
import { englishDocuments, introduction } from '../agent-docs';

export const GET: APIRoute = async ({ site }) => {
  const docs = await englishDocuments(site!);
  const sections = docs.map(({ body, link, canonical }) => link + ' · [Source](' + canonical + ')' + '\n\n' + body.trimEnd());
  return new Response([introduction, ...sections].join('\n\n---\n\n') + '\n');
};
