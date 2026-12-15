import assert from 'node:assert/strict';
import test from 'node:test';
import fixture from '../conformance/federation/single-node-loss.json' with { type: 'json' };

// Model the two-node example only. The fixture supplies the trusted bytes separately.
function canRetrieve(nodes) {
  return Object.values(nodes).some(({ registry }) =>
    registry[fixture.edition]?.some(location => {
      const assets = nodes[location]?.assets;
      return Object.entries(fixture.expected).every(([key, bytes]) => assets?.[key] === bytes);
    })
  );
}

for (const failed of ['label', 'archive']) {
  test(`DT-07 · discover and retrieve the complete edition without ${failed}`, () => {
    const survivors = structuredClone(fixture.nodes);
    delete survivors[failed];
    assert.ok(canRetrieve(survivors));
  });
}

test('DT-07 · surviving bytes cannot be found through an origin-only record', () => {
  const { archive } = structuredClone(fixture.nodes);
  archive.registry[fixture.edition] = ['label'];
  assert.equal(canRetrieve({ archive }), false);
});

test('DT-07 · loss of all DotTape services leaves the label able to serve an authorized reader', () => {
  const { label, archive } = structuredClone(fixture.nodes);
  assert.equal(archive.host, 'tapes.dottape.dev');
  const unavailable = new Set(archive.dependencies);
  const survives = () => canRetrieve(Object.fromEntries(
    Object.entries({ label, archive }).filter(([, node]) =>
      !node.host.endsWith('.dottape.dev') && !node.dependencies.some(dep => unavailable.has(dep)))
  ));
  assert.ok(survives());
  for (const service of unavailable) {
    label.dependencies.push(service);
    assert.equal(survives(), false, service);
    label.dependencies.pop();
  }
});

test('DT-07 · a manifest alone, missing Side B or altered audio cannot establish availability', () => {
  const { label, archive } = structuredClone(fixture.nodes);
  label.assets.sideB = 'different recording';
  assert.ok(canRetrieve({ label, archive }));
  assert.equal(canRetrieve({ label }), false);
  delete archive.assets.sideB;
  assert.equal(canRetrieve({ archive }), false);
  archive.assets = { manifest: fixture.expected.manifest };
  assert.equal(canRetrieve({ archive }), false);
});
