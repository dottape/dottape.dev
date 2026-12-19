import blueprint from '../docs/src/styles/blueprint.css';
import hub from '../docs/public/favicon.svg';
import { handle } from './login.mjs';

export default {
  fetch(request, env) { return handle(request, env.ISSUER, blueprint, hub); },
};
