import test from 'node:test';
import assert from 'node:assert/strict';
import { profileScopes } from '../apps/developers/scopes.mjs';
import { labels } from '../apps/developers/src/console/labels.mjs';
import { permissionChoices, validConsent } from '../apps/developers/src/console/permissions.mjs';

const organizations = [
  { id: 'editorial', name: 'Test Press', role: 'owner' },
  { id: 'radio', name: 'Test Radio', role: 'member' },
];
const request = { stage: 'production', scopes: profileScopes, organizations };

function setup(consent, locale = 'en') {
  const inputs = [];
  const ownerDocument = {
    createElement(tag) {
      const node = { append() {}, checked: false, addEventListener(event, listener) { this[event] = listener; } };
      if (tag === 'input') inputs.push(node);
      return node;
    },
  };
  const selection = permissionChoices({ ownerDocument, append() {} }, labels(locale), consent);
  const control = (name, value) => inputs.find(input => input.name === name && (!value || input.value === value));
  const toggle = (name, value) => {
    const input = control(name, value);
    assert.ok(input && !input.disabled);
    input.checked = !input.checked;
    input.change();
  };
  return { selection, control, toggle };
}

test('disclosures include exactly the requested scopes and reset dependent options', () => {
  const { selection, toggle, control } = setup();
  assert.deepEqual(selection(), { scopes: ['profile'] });
  assert.ok(control('memberships:read').disabled);
  toggle('organizations:read');
  toggle('memberships:read');
  toggle('members:read');
  toggle('organization-profiles:read');
  toggle('alias');
  assert.deepEqual(selection(), { scopes: profileScopes });
  toggle('organizations:read');
  assert.deepEqual(selection(), { scopes: ['profile', 'alias'] });
  toggle('organizations:read');
  assert.deepEqual(selection(), { scopes: ['profile', 'alias', 'organizations:read'] });
});

test('organization sharing is explicit and the roster requires selected admin or owner access', () => {
  for (const locale of ['en', 'fr', 'it', 'es']) {
    const { selection, control, toggle } = setup(request, locale);
    assert.deepEqual(selection(), { scopes: ['profile'] });
    toggle('alias');
    assert.deepEqual(selection(), { scopes: ['profile', 'alias'] });
    toggle('organization', 'radio');
    toggle('memberships:read');
    assert.ok(control('members:read').disabled);
    toggle('organization', 'editorial');
    toggle('members:read');
    toggle('organization-profiles:read');
    assert.deepEqual(selection(), { scopes: profileScopes, organizations: ['editorial', 'radio'] });
    toggle('organization', 'editorial');
    assert.deepEqual(selection(), { scopes: profileScopes.filter(scope => scope !== 'members:read'), organizations: ['radio'] });
    toggle('organization', 'radio');
    assert.deepEqual(selection(), { scopes: ['profile', 'alias'] });
  }
});

test('a consent request cannot add permissions or share more than 20 organizations', () => {
  const many = Array.from({ length: 21 }, (_, i) => ({ id: 'org-' + i, name: String(i), role: 'admin' }));
  const { selection, control, toggle } = setup({ ...request, scopes: ['profile', 'organizations:read'], organizations: many });
  assert.equal(control('alias'), undefined);
  assert.equal(control('memberships:read'), undefined);
  assert.equal(control('members:read'), undefined);
  for (const item of many.slice(0, 20)) toggle('organization', item.id);
  assert.ok(control('organization', 'org-20').disabled);
  assert.equal(selection().organizations.length, 20);
  toggle('organization', 'org-0');
  toggle('organization', 'org-20');
  assert.equal(selection().organizations.at(-1), 'org-20');
});

test('accept existing profile requests, reject malformed or ambiguous choices', () => {
  assert.ok(validConsent({ scopes: ['profile'] }));
  assert.ok(validConsent({ scopes: ['profile', 'alias'] }));
  assert.ok(validConsent(request));
  assert.ok(validConsent({ ...request, organizations: [] }));
  for (const invalid of [undefined, [null], [{}], [...organizations, organizations[0]], [{ ...organizations[0], role: 'root' }]]) {
    assert.equal(validConsent({ ...request, organizations: invalid }), false);
  }
  assert.equal(validConsent({ ...request, scopes: ['profile', 'members:read'] }), false);
});

test('empty organization lists allow alias separately and admin access is optional', () => {
  const empty = setup({ ...request, organizations: [] });
  assert.equal(empty.control('organization'), undefined);
  assert.ok(empty.control('memberships:read').disabled);
  assert.ok(empty.control('members:read').disabled);
  empty.toggle('alias');
  assert.deepEqual(empty.selection(), { scopes: ['profile', 'alias'] });

  const admin = setup({ ...request, organizations: [{ ...organizations[0], role: 'admin' }] });
  admin.toggle('organization', 'editorial');
  admin.toggle('memberships:read');
  assert.equal(admin.control('members:read').disabled, false);
  assert.deepEqual(admin.selection(), { scopes: ['profile', 'organizations:read', 'memberships:read'], organizations: ['editorial'] });
});
