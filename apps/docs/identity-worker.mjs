import { passkeyRequest } from './community/passkeys.mjs';
import { introspect, introspectPreferences, oauthExchange } from './community/oauth.mjs';
import blueprint from './src/styles/blueprint.css';
import { WorkerEntrypoint } from 'cloudflare:workers';
import site from './worker.mjs';
import { hostedVerify, hostedRedeem } from './community/hosted.mjs';
import { providers, profile, start, redeem } from './community/mobile.mjs';

// A private service binding keeps grant creation and redemption off the public HTTP router.
export default class MobileIdentity extends WorkerEntrypoint {
  async introspect(token) { return introspect(this.env, token); }
  async introspectPreferences(token) { return introspectPreferences(this.env, token); }
  async oauthExchange(action, input, ip) { return oauthExchange(this.env, action, input, ip); }
  async hostedPasskey(request) { return passkeyRequest(request, this.env, true); }
  async hostedVerify(input) { return hostedVerify(this.env, input); }
  async hostedRedeem(input) { return hostedRedeem(this.env, input); }
  async providers() { return providers(this.env); }
  async profile(subject) { return profile(this.env, subject); }
  async start(input) { return start(this.env, input); }
  async redeem(input) { return redeem(this.env, input); }

  fetch(request) {
    const path = new URL(request.url).pathname;
    const env = path === '/api/community/mobile/start' || path.startsWith('/api/community/oauth/')
      ? { ...this.env, AUTH_BLUEPRINT: blueprint } : this.env;
    return site.fetch(request, env, this.ctx);
  }
  async scheduled(event) {
    const { env, ctx } = this;
    ctx.waitUntil(env.DB.prepare('DELETE FROM community_mobile WHERE expires <= unixepoch() * 1000').run());
    ctx.waitUntil(env.DB.prepare('DELETE FROM community_hosted_grants WHERE expires <= unixepoch() * 1000').run());
    return site.scheduled(event, env, ctx);
  }
}
