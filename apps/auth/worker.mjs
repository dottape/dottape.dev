import { oauthGateway } from './oauth.mjs';
import blueprint from '../docs/src/styles/blueprint.css';
import hub from '../docs/public/favicon.svg';
import { handle } from './login.mjs';

export default {
  async fetch(request, env) {
    if (request.method === 'GET' && request.url === 'https://account.dottape.dev/favicon.svg') {
      return new Response(hub, { headers: { 'content-type': 'image/svg+xml', 'x-content-type-options': 'nosniff' } });
    }
    return await oauthGateway(request, env) ?? handle(request, env.ISSUER, blueprint, hub);
  },
};
