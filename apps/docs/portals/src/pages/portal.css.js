import { observatoryCSS } from '../../observatory.mjs';
import blueprint from '../../../src/styles/blueprint.css?raw';
import { editionCSS } from '../../edition-art.mjs';
import { networkCSS } from '../../network.mjs';
import { registryCSS } from '../../registry.mjs';
import { statsCSS } from '../../stats.mjs';
import { shellCSS } from '../shell.mjs';

export function GET() {
  return new Response([blueprint, shellCSS, editionCSS, registryCSS, networkCSS, statsCSS, observatoryCSS].join('\n'), {
    headers: { 'Content-Type': 'text/css; charset=utf-8' },
  });
}
