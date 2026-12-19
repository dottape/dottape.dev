import { oauthGateway } from './oauth.mjs';
import blueprint from '../docs/src/styles/blueprint.css';
import hub from '../docs/public/favicon.svg';
import { handle } from './login.mjs';

export default {
  async fetch(request, env) { return await oauthGateway(request, env) ?? handle(request, env.ISSUER, blueprint, hub); },
};
