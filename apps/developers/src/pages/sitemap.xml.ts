import { languages, prefix, guides } from '../site';
import type { APIRoute } from 'astro';
export const GET: APIRoute = ({site}) => {
  const paths = ['', 'playground/', 'guides/', ...guides.map(slug => 'guides/' + slug + '/')];
  const links = languages.flatMap(lang => paths.map(path => '<url><loc>' + new URL(prefix(lang) + path, site) + '</loc></url>'));
  return new Response('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + links.join('') + '</urlset>');
};
