import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { documents, markdown } from '../../agent-docs';

export const getStaticPaths = documents;
export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = async ({ site, props }) =>
  new Response(await markdown(site!, props.slug, props.lang), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
