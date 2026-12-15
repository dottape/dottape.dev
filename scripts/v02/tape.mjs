// Local authoring and inspection harness for portable v0.2 experiments.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canonical } from '../../apps/docs/src/tape/manifest.ts';
import { checkArtwork, checkDelivery, checkModel, demoKey, digest, readRecord, sha, statement } from './model.mjs';

// The lab uses an externally supplied Ajv 8 installation. No site or player import.
const require = createRequire(import.meta.url);
const Ajv = require('ajv');
assert.ok(require('ajv/package.json').version.startsWith('8.'), 'The lab requires Ajv 8');
const ajv = new Ajv({ strict: true });
const schema = name => ajv.compile(JSON.parse(readFileSync('spec/v0.2/' + name + '.schema.json')));
const shapes = { manifest: schema('manifest'), proofs: schema('proofs') };
const read = (dir, name) => readRecord(readFileSync(join(dir, name)), name);
const write = (dir, name, data) => writeFileSync(join(dir, name), canonical(data));
const archive = (...args) => execFileSync('python3', ['scripts/v02/archive.py', ...args], {encoding:'utf8'});

async function hashFile(file) {
  const hasher = createHash('sha256');
  for await (const chunk of createReadStream(file)) hasher.update(chunk);
  return hasher.digest('hex');
}

async function delivery(path, representation) {
  return { archiveDigest: await hashFile(path), bytes: statSync(path).size,
    representationDigest: digest(representation) };
}

async function inspect(path) {
  const dir = mkdtempSync(join(tmpdir(), 'dottape-read-'));
  try {
    const assets = JSON.parse(archive('inspect', path, dir));
    const manifest = read(dir, 'manifest.json'), proofs = read(dir, 'proofs.json');
    assert.equal(manifest?.version, '0.2', 'Unsupported version');
    assert.ok(['portable-alpha1', 'portable-alpha2'].includes(manifest.profile), 'Unsupported profile');
    assert.ok(['opus','flac'].includes(manifest.representation?.codec), 'Unsupported codec');
    for (const [name, data] of Object.entries({manifest, proofs})) {
      if (!shapes[name](data)) throw new Error(name + ': ' + ajv.errorsText(shapes[name].errors));
    }
    const result = checkModel(manifest, proofs, assets);
    const images = new Map(Object.keys(assets).filter(name => name.endsWith('.png'))
      .map(name => [name, readFileSync(join(dir, name))]));
    await checkArtwork(manifest, images);
    for (const input of images.values()) {
      execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-protocol_whitelist', 'pipe',
        '-f', 'png_pipe', '-i', 'pipe:0', '-f', 'null', '-'], { input });
    }
    const external = path + '.delivery.json';
    const record = await delivery(path, manifest.representation);
    let status = 'absent';
    try {
      checkDelivery(readRecord(readFileSync(external), external), manifest.editorial.publisherKey, record);
      status = 'matched';
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    console.log(JSON.stringify({path, ...result, ...record, delivery: status, trust:'embedded demo keys only'}));
    return result;
  } finally { rmSync(dir, {recursive:true, force:true}); }
}

const names = {a1:'Mooring Lights', a2:'Glass Buoys', a3:'The Last Ferry',
  b1:'Soundings', b2:'Eastward Current', b3:'Apricot Sky'};
const art = {
  cover:'Tidal Hours. A red moon over a blue harbour. A, Night Crossing. B, First Light. C90.',
  spine:'Tidal Hours · DT 01 · C90',
  'label-A':'Tidal Hours, A, 45:00. Mooring Lights, Glass Buoys, The Last Ferry.',
  'label-B':'Tidal Hours, B, 45:00. Soundings, Eastward Current, Apricot Sky.',
  booklet:'Between two shores. Night pulls away from the pier, one light at a time. Turn the tape when the last ferry leaves.',
};

async function build(media, out, seconds) {
  assert.ok(Number.isInteger(seconds) && seconds >= 1 && seconds <= 900);
  mkdirSync(out, {recursive:true});
  const masters = JSON.parse(readFileSync(join(media, 'masters.json')));
  const publisher = demoKey(), authors = {mira:demoKey(), sol:demoKey()};
  const parties = Object.entries(authors).map(([partyId, {publicKey}]) => ({
    partyId, publicKey, name: (partyId === 'mira' ? 'Mira' : 'Sol') + ' (fictional)',
  }));
  function recording(recordingId) {
    const credit = (partyId,role,uses) => ({contributionId:recordingId+'-'+role, partyId,
      role, workId:'work-'+recordingId, uses});
    const uses = ['local-play','stream','download'];
    return { recordingId, title:names[recordingId], frames:seconds*48000, sampleRate:48000,
      masterDigest:masters[recordingId], credits:[
        credit('mira','composer',uses), credit('mira','arranger',uses),
        credit('sol','producer',recordingId === 'b2' ? ['local-play','stream'] : uses),
      ] };
  }
  const editorial = {
    title:'Tidal Hours', sideCapacitySeconds:2700, publisherKey:publisher.publicKey, parties,
    sides:['A','B'].map(side => ({ side, tracks:[1,2,3].map(n => recording(side.toLowerCase()+n)) })),
    design:Object.entries(art).map(([role,alt]) => ({role, alt,
      digest:sha(readFileSync('examples/tidal-hours/art/'+role+'.png'))})),
    terms:'Local interoperability demo. Synthetic score, fictional credits and simulated permissions only.',
  };
  const editionDigest = digest(editorial);
  const authorship = parties.map(({partyId}) => ({partyId,
    signature:authors[partyId].sign('authorship', statement(editorial, partyId))}));
  for (const codec of ['flac','opus']) {
    const tracks = [];
    for (const {recordingId,frames,sampleRate} of editorial.sides.flatMap(s=>s.tracks)) {
      tracks.push({ recordingId, frames, sampleRate,
        audioDigest:await hashFile(join(media, recordingId+'.'+codec)) });
    }
    const representation = { editionDigest, codec, tracks };
    const dir = join(out, codec);
    mkdirSync(dir, {recursive:true});
    write(dir, 'manifest.json', {version:'0.2', profile:'portable-alpha1', editorial, representation});
    write(dir, 'proofs.json', {edition:publisher.sign('edition', editorial),
      representation:publisher.sign('representation', representation), authorship});
    const file = 'tidal-hours-'+codec+'.tape';
    const path = join(out,file);
    archive('pack',path, media, dir);
    const record = await delivery(path, representation);
    write(out, file+'.delivery.json', {record,signature:publisher.sign('delivery',record)});
    const result = await inspect(path);
    assert.equal(result.editionDigest, editionDigest);
    assert.equal(result.complete, true);
    assert.deepEqual(result.simulatedUses, ['local-play','stream']);
  }
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'build') await build(args[0] ?? 'output/c90/media', args[1] ?? 'output/c90', Number(args[2] ?? 900));
else if (mode === 'verify' && args.length) {
  for (const file of args) await inspect(file);
} else throw new Error('Use build [media-dir output-dir seconds-per-track] or verify file.tape ...');
