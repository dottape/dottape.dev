// Fixed first-party registrations at the account issuer. They retain their
// existing resources and consent model, independently of the app registry.
const reserved = new Set([
  'community-web', 'developers-web', 'studio-web', 'unstream-ios', 'unstream-android',
  'unstream-macos', 'unstream-linux', 'unstream-windows',
]);

export const isAppClient = id => typeof id === 'string' && id.length > 0 && !reserved.has(id);
