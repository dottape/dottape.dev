import type { APIRoute } from 'astro';
import { englishDocuments, introduction } from '../agent-docs';

export const GET: APIRoute = async ({ site }) => {
  const docs = await englishDocuments(site!);
  const list = (review: boolean) => docs
    .filter(({ slug }) => /^(adr|rfc)\//.test(slug) === review)
    .map(({ link }) => '- ' + link).join('\n');

  return new Response(`${introduction}

## Documentation

${list(false)}
- [Examples and conformance fixtures](${site}examples/)
- [Local file inspector](${site}playground/)
- [Complete English Markdown collection](${site}llms-full.txt)

## Design review

${list(true)}

## Optional

- [Italiano](${site}markdown/it/spec/v0.1.md)
- [Français](${site}markdown/fr/spec/v0.1.md)
- [Español](${site}markdown/es/spec/v0.1.md)
- [Source repository](https://github.com/dottape/dottape.dev)
`);
};
