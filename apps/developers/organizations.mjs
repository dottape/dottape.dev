// selection is a per-client, per-membership handle for the consent form.
// Never put a real account ID, membership row or organization name in a token.
async function choices(env, proof, stage, clientId, rosters = [], profiles = false) {
  if (stage === 'sandbox') {
    const selection = 'example_' + clientId;
    return [
      { selection, id: 'group_' + clientId, name: 'Sandbox Press', role: 'owner',
        ...(profiles ? { publicProfile: { username: 'sandbox_press', types: ['creator','publisher'], verified: false } } : {}),
        ...(rosters.includes(selection) ? { members: [
          { id: 'owner_' + clientId, role: 'owner' }, { id: 'editor_' + clientId, role: 'member' },
        ] } : {}) },
      { selection: 'reader_' + clientId, id: 'club_' + clientId, name: 'Sandbox Club', role: 'member' },
    ];
  }
  return env.ISSUER.developersOrganizations({
    subject: proof.subject, grantId: proof.grantId, clientId, rosters, profiles,
  });
}

export async function consentOrganizations(env, session, stage, clientId) {
  const available = await choices(env, session, stage, clientId);
  return available?.map(({ selection, name, role }) => ({ id: selection, name, role })) ?? [];
}

export async function selectOrganizations(env, session, stage, clientId, scopes, selected) {
  if (!Array.isArray(selected) || !selected.length || selected.length > 20 ||
      new Set(selected).size !== selected.length) return null;
  const available = await choices(env, session, stage, clientId);
  const shared = available?.filter(org => selected.includes(org.selection));
  if (shared?.length !== selected.length) return null;
  const rosters = scopes.includes('members:read')
    ? shared.filter(org => ['owner','admin'].includes(org.role)).map(org => org.selection) : [];
  if (scopes.includes('members:read') && !rosters.length) return null;
  return { selected, rosters };
}

// Re-read roles and names. A replacement membership must never restore access
// granted to an earlier one, even when both belong to the same account.
export async function grantedOrganizations(env, stage, token, includeMembers) {
  const { selected, rosters } = token.props.organizations ?? {};
  if (!Array.isArray(selected) || !selected.length || !Array.isArray(rosters)) return null;
  const includeRosters = includeMembers && token.scope.includes('members:read');
  const profiles = includeMembers && token.scope.includes('organization-profiles:read');
  const current = await choices(env, token.props, stage, token.clientId, includeRosters ? rosters : [], profiles);
  const shared = current?.filter(org => selected.includes(org.selection));
  if (shared?.length !== selected.length) return null;
  return shared.map(org => ({
    id: org.id, name: org.name,
    ...(profiles && org.publicProfile ? { publicProfile: {
      username: org.publicProfile.username, types: org.publicProfile.types, verified: org.publicProfile.verified,
    } } : {}),
    ...(token.scope.includes('memberships:read') ? { role: org.role } : {}),
    ...(includeRosters && rosters.includes(org.selection) && ['owner','admin'].includes(org.role) && org.members
      ? { members: org.members.map(({ id, role }) => ({ id, role })) } : {}),
  }));
}
