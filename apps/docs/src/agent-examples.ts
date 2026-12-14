import { getEntry } from 'astro:content';
import { localPath, type Language } from './i18n/languages';
import archive from '../../../examples/harbour-lights/harbour-lights.tape?url&no-inline';
import illustrated from '../../../examples/harbour-lights-illustrated/harbour-lights-illustrated.tape?url&no-inline';
import manifest from '../../../examples/harbour-lights/manifest.json?raw';
import proofs from '../../../examples/harbour-lights/proofs.json?raw';
import metadata from '../../../examples/harbour-lights/metadata.json?raw';
import certificate from '../../../examples/harbour-lights/certificate.json?raw';
import example from '../../../examples/minimal.json?raw';
import equality from '../../../conformance/v0.1/at-capacity.json?raw';
import overflow from '../../../conformance/v0.1/side-overflow.json?raw';

// Resolve only the public bindings used by the walkthrough, without evaluating MDX.
const fixtures = { manifest, proofs, metadata, certificate, example, equality, overflow };
const downloads = { archive, illustrated };

export async function examplesMarkdown(site: URL, lang: Language): Promise<string> {
  const id = localPath('/examples', lang).slice(1);
  const entry = await getEntry('docs', id);
  if (!entry?.body) throw new Error(`Missing examples walkthrough: ${id}`);

  const body = entry.body.replace(/^import .*;$/gm, '').trim()
    .replace('<Unstream illustrated={illustrated} />\n\n', '')
    .replaceAll('](/', '](' + site)
    .replace(/<a href=\{(\w+)\} download="[^"]+">([^<]+)<\/a>/g,
      (_, key: keyof typeof downloads, label) => `[${label}](${new URL(downloads[key], site)})`)
    .replace(/<Code code=\{(\w+)\} lang="json" title="([^"]+)" \/>/g,
      (_, key: keyof typeof fixtures, title) => `${title}\n\n\`\`\`json\n${fixtures[key].trimEnd()}\n\`\`\`\n`);
  return `# ${entry.data.title}\n\n${body}\n`;
}
