import { api } from '../../api/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const response = await api.fetch(new Request('https://api.dottape.dev/openapi.json'), {}, {});
const contract = await response.json();
if (!response.ok || !contract.paths?.['/api/registry/v1/catalog']?.get) throw Error('Missing public OpenAPI contract');
await mkdir('.generated', { recursive: true });
await writeFile('.generated/openapi.json', JSON.stringify(contract));
