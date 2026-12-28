import { profileScopes, validScopes } from '../../scopes.mjs';

export function validConsent(request) {
  if (!validScopes(request.scopes)) return false;
  if (!request.scopes.includes('organizations:read')) return true;
  const items = request.organizations;
  return Array.isArray(items) && items.every(org => typeof org?.id === 'string' && org.id
    && typeof org.name === 'string' && org.name && ['owner', 'admin', 'member'].includes(org.role))
    && new Set(items.map(org => org.id)).size === items.length;
}

// The declaration describes the maximum permissions. Consent starts at profile only.
export function permissionChoices(fieldset, t, request) {
  const doc = fieldset.ownerDocument;
  const requested = request?.scopes ?? profileScopes;
  function option(name, text, value) {
    const input = doc.createElement('input');
    input.type = 'checkbox';
    input.name = name;
    if (value) input.value = value;
    input.addEventListener('change', update);
    const label = doc.createElement('label');
    label.append(input, text);
    fieldset.append(label);
    return input;
  }

  const aliasLabel = request?.stage === 'sandbox' ? t.simulatedAlias : t.accountAlias;
  const alias = requested.includes('alias') ? option('alias', request ? aliasLabel : t.aliasOption) : null;
  const organizations = request ? null : option('organizations:read', t.organizationNames);
  const entries = [];
  if (request) {
    const hint = doc.createElement('p');
    hint.textContent = request.organizations.length ? t.selectOrganizations : t.noOrganizations;
    fieldset.append(hint);
    for (const org of request.organizations) {
      entries.push({ org, input: option('organization', org.name + ' · ' + t[org.role], org.id) });
    }
  }
  const role = requested.includes('memberships:read') ? option('memberships:read', t.organizationRole) : null;
  const roster = requested.includes('members:read') ? option('members:read', t.organizationRoster) : null;
  const identity = requested.includes('organization-profiles:read') ? option('organization-profiles:read', t.publicIdentity) : null;

  function update() {
    const selected = entries.filter(entry => entry.input.checked);
    for (const { input } of entries) input.disabled = !input.checked && selected.length >= 20;
    const includeOrganizations = organizations?.checked ?? selected.length > 0;
    if (identity) {
      identity.disabled = !includeOrganizations;
      if (identity.disabled) identity.checked = false;
    }
    if (role) {
      role.disabled = !includeOrganizations;
      if (role.disabled) role.checked = false;
    }
    if (roster) {
      const canShareRoster = !request || selected.some(({ org }) => ['owner', 'admin'].includes(org.role));
      roster.disabled = !role?.checked || !canShareRoster;
      if (roster.disabled) roster.checked = false;
    }
    const scopes = ['profile'];
    if (alias?.checked) scopes.push('alias');
    if (includeOrganizations) scopes.push('organizations:read');
    if (role?.checked) scopes.push('memberships:read');
    if (roster?.checked) scopes.push('members:read');
    if (identity?.checked) scopes.push('organization-profiles:read');
    return selected.length ? { scopes, organizations: selected.map(({ org }) => org.id) } : { scopes };
  }
  update();
  return update;
}
