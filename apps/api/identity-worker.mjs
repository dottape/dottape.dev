import { identityPage } from './community/identity-page.mjs';
import { expireOrganizationInvitations } from './community/organizations.mjs';
import { providerRelay } from './community/provider-return.mjs';
import { passkeyRequest } from './community/passkeys.mjs';
import { communityActive, communityExchange, developersActive, developersExchange, developersOrganizations, developersOwned, developersTester, introspect, introspectPreferences, oauthExchange, studioActive, studioExchange } from './community/oauth.mjs';
import blueprint from '../docs/src/styles/blueprint.css';
import { WorkerEntrypoint } from 'cloudflare:workers';
import site from '../docs/worker.mjs';
import { hostedVerify, hostedRedeem } from './community/hosted.mjs';
import { providers, profile, start, redeem } from './community/mobile.mjs';

// Only scoped Studio subjects may cross this private identity boundary.
export class StudioIdentity extends WorkerEntrypoint {
  async studioExchange(input, ip) { return studioExchange(this.env, input, ip); }
  async studioActive(input) { return studioActive(this.env, input); }
  async deletedOwners() {
    const {results} = await this.env.DB.prepare('SELECT subject FROM studio_owners WHERE account IS NULL LIMIT 50').all();
    return results.map(row => row.subject);
  }
  async acknowledgeDeletion(subjects) {
    if (!Array.isArray(subjects) || subjects.length > 50 || !subjects.every(s => /^[\w-]{43}$/.test(s))) return;
    await this.env.DB.prepare('DELETE FROM studio_owners WHERE account IS NULL AND subject IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(subjects)).run();
  }
}

// The portal cannot call administrative, native or Community methods through this binding.
export class DevelopersIdentity extends WorkerEntrypoint {
  async developersExchange(input, ip) { return developersExchange(this.env, input, ip); }
  async developersActive(input) { return developersActive(this.env, input); }
  async developersTester(input) { return developersTester(this.env, input); }
  async developersOrganizations(input) { return developersOrganizations(this.env, input); }
  async developersOwned(input) { return developersOwned(this.env, input); }
}

// A private service binding keeps grant creation and redemption off the public HTTP router.
export default class MobileIdentity extends WorkerEntrypoint {
  async communityExchange(input, ip) { return communityExchange(this.env, input, ip); }
  async communityActive(input) { return communityActive(this.env, input); }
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

  async identityPage(request) {
    return identityPage(request, { ...this.env, AUTH_BLUEPRINT: blueprint });
  }

  async fetch(request) {
    const { origin, pathname: path, search } = new URL(request.url);
    if (origin === 'https://dottape.dev') {
      if (path === '/sign-in') return this.identityPage(request);
      if (path.startsWith('/api/community/auth/callback/')) {
        const relay = await providerRelay(request, this.env);
        if (relay) return relay;
      }
      if (this.env.LEGACY_IDENTITY_PAGES !== 'true' && request.method === 'GET' && path === '/api/community/oauth/profile') {
        return new Response(null, { status: 303, headers: { location: 'https://account.dottape.dev/',
          'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
      }
      if (this.env.LEGACY_IDENTITY_PAGES !== 'true' && request.method === 'GET' && path === '/api/community/oauth/authorize') {
        return new Response(null, { status: 303, headers: { location: 'https://auth.dottape.dev/oauth/authorize' + search,
          'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
      }
    }
    const env = path === '/api/community/mobile/start' || path.startsWith('/api/community/oauth/') || path.includes('/@')
      ? { ...this.env, AUTH_BLUEPRINT: blueprint } : this.env;
    return site.fetch(request, env, this.ctx);
  }
  async scheduled(event) {
    const { env, ctx } = this;
    ctx.waitUntil(env.DB.prepare('DELETE FROM community_mobile WHERE expires <= unixepoch() * 1000').run());
    ctx.waitUntil(env.DB.prepare('DELETE FROM community_hosted_grants WHERE expires <= unixepoch() * 1000').run());
    ctx.waitUntil(expireOrganizationInvitations(env.DB));
    return site.scheduled(event, env, ctx);
  }
}
