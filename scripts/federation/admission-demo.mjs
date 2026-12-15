// Rebuild with mise exec -- node scripts/federation/admission-demo.mjs.
// The v0.1 silence item needs no audio, author proofs or third-party assets.
import { writeFile } from 'node:fs/promises';
import { canonical } from '../../apps/docs/src/tape/manifest.ts';
import { pack } from '../../apps/studio/src/archive.ts';

export function admissionDemo() {
  const manifest = {
    version: '0.1', profile: 'self-contained', editionId: 'dottape:node-check:1',
    title: 'Node connectivity check', publisher: 'DotTape', sideCapacityMs: 900000,
    sides: ['A', 'B'].map(label => ({ label, items: [{ kind: 'silence', durationMs: 1000 }] })),
    assets: {},
  };
  return pack(new Map([['manifest.json', new TextEncoder().encode(canonical(manifest))]])).bytes();
}

if (import.meta.main) {
  await writeFile(new URL('../../apps/docs/public/node-check.tape', import.meta.url), await admissionDemo());
}
