// Canonical order for disclosures, consent, grants and profile reads.
// The OAuth request itself may put scopes in any order.
export const profileScopes = ['profile', 'alias', 'organizations:read', 'memberships:read', 'members:read', 'organization-profiles:read'];

export function validScopes(scopes) {
  if (!Array.isArray(scopes) || scopes[0] !== 'profile') return false;
  const ordered = profileScopes.filter(scope => scopes.includes(scope));
  return scopes.length === ordered.length && ordered.every((scope, i) => scopes[i] === scope)
    && (!scopes.includes('memberships:read') || scopes.includes('organizations:read'))
    && (!scopes.includes('organization-profiles:read') || scopes.includes('organizations:read'))
    && (!scopes.includes('members:read') || scopes.includes('memberships:read'));
}

export function parseScopes(value) {
  const values = value.split(' ');
  const ordered = profileScopes.filter(scope => values.includes(scope));
  return ordered.length === values.length && validScopes(ordered) ? ordered : null;
}
