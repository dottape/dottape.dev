import { WorkerEntrypoint } from 'cloudflare:workers';
import site from './worker.mjs';
import { providers, profile, start, redeem } from './community/mobile.mjs';

// A private service binding keeps grant creation and redemption off the public HTTP router.
export default class MobileIdentity extends WorkerEntrypoint {
  async providers() { return providers(this.env); }
  async profile(subject) { return profile(this.env, subject); }
  async start(input) { return start(this.env, input); }
  async redeem(input) { return redeem(this.env, input); }

  fetch(request) { return site.fetch(request, this.env, this.ctx); }
  async scheduled(event) {
    const { env, ctx } = this;
    ctx.waitUntil(env.DB.prepare('DELETE FROM community_mobile WHERE expires <= unixepoch() * 1000').run());
    return site.scheduled(event, env, ctx);
  }
}
