import { getCollection } from 'astro:content';
import { prefix, type Language } from '../site';
import type { APIRoute } from 'astro';
export async function getStaticPaths() {
  return (await getCollection('docs')).map(entry => {
    const [lang, file] = entry.id.split('/');
    const path = prefix(lang as Language).slice(1) + 'guides/' + file.replace(/\.mdx$/, '') + '/index';
    return { params: {path}, props: {entry} };
  });
}
export const GET: APIRoute = ({props: {entry}}) =>
  new Response('# ' + entry.data.title + '\n\n' + entry.data.description + '\n\n' + entry.body);
