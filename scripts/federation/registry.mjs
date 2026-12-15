import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { readPublicTape } from './metadata.mjs';
import { checkReplica, health, prove } from './probe.mjs';

const hour = 3600000;
const token = () => randomBytes(32).toString('hex');
const validId = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);

function requireState(ok, message) {
  if (!ok) throw new Error(message);
}

// Operator-only API. No enrollment, issuer or identity claims are accepted from browsers.
export function registry({ path = ':memory:', transport, clock = Date.now } = {}) {
  const db = new DatabaseSync(path);
  db.exec(readFileSync(new URL('./catalog.sql', import.meta.url), 'utf8'));
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const rows = (sql, ...args) => db.prepare(sql).all(...args);
  function atomic(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function challenge({ id, operator, origin, purpose }) {
    requireState(validId(id) && validId(operator) && ['node','embed'].includes(purpose), 'Invalid service.');
    const url = new URL(origin);
    requireState(url.origin === origin && url.protocol === 'https:' && !url.port &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/.test(url.hostname) &&
      url.hostname.split('.').every(part => part && !part.startsWith('-') && !part.endsWith('-')),
      'Expected an exact HTTPS origin.');
    const value = token();
    const result = run(`INSERT INTO services (id,operator,purpose,origin,challenge,deadline)
      VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET challenge=excluded.challenge,deadline=excluded.deadline
      WHERE operator=excluded.operator AND origin=excluded.origin AND purpose=excluded.purpose`,
      id, operator, purpose, origin, value, clock() + hour / 4);
    requireState(result.changes, 'Service identity mismatch.');
    return value;
  }

  async function verify(id) {
    const s = one('SELECT * FROM services WHERE id=?', id);
    requireState(s?.challenge && s.deadline > clock(), 'Missing or expired challenge.');
    await prove(transport, s);
    const result = run(`UPDATE services SET verified_until=?,challenge=NULL,deadline=NULL
      WHERE id=? AND challenge=? AND deadline>?`, clock() + 720 * hour, id, s.challenge, clock());
    requireState(result.changes, 'Stale proof.');
  }

  function revoke(id) {
    atomic(() => {
      run('DELETE FROM replicas WHERE node=?', id);
      run(`UPDATE services SET verified_until=0,challenge=NULL,deadline=NULL,health=NULL,sampled_at=NULL
        WHERE id=?`, id);
    });
  }

  function node(id) {
    const s = one("SELECT * FROM services WHERE id=? AND purpose='node' AND verified_until>?", id, clock());
    requireState(s, 'Node not authorized.');
    return s;
  }

  async function poll(id) {
    const s = node(id);
    const state = await health(transport, s.origin);
    run('UPDATE services SET health=?,sampled_at=? WHERE id=? AND verified_until=?',
      state, clock(), id, s.verified_until);
    return state;
  }

  function index(tape) {
    const e = tape.editionDigest;
    if (run('INSERT OR IGNORE INTO editions VALUES (?,?,?)', e, tape.title, tape.version).changes) {
      for (const p of tape.parties) {
        run('INSERT INTO parties VALUES (?,?,?,NULL)', e, p.partyId, p.name);
      }
      const addCredit = (credit, side, position) => run('INSERT INTO credits VALUES (?,?,?,?,?,?)',
        e, credit.partyId, credit.role, credit.workId, side, position);
      for (const credit of tape.editionCredits) addCredit(credit, null, null);
      for (const track of tape.tracks) {
        run('INSERT INTO tracks VALUES (?,?,?,?,?)', e, track.side, track.position, track.recordingId, track.title);
        for (const credit of track.credits) addCredit(credit, track.side, track.position);
      }
    }
    run('INSERT OR IGNORE INTO archives VALUES (?,?,?,?,?,?)', tape.archiveDigest, e,
      tape.representationDigest, tape.codec, tape.bytes, Number(tape.stream));
  }

  // The trusted reviewer supplies clearance separately from the tape and the storage node.
  async function publish(bytes, grant) {
    requireState(grant?.visibility === 'public' && grant.published === true && grant.index === true &&
      grant.host === true && grant.download === true && Number.isSafeInteger(grant.until) && grant.until > clock(),
      'Public release not cleared.');
    node(grant.node);
    const tape = await readPublicTape(bytes);
    requireState(grant.archive === tape.archiveDigest, 'Wrong approved archive.');
    atomic(() => {
      node(grant.node);
      requireState(grant.until > clock(), 'Expired grant.');
      index(tape);
      const start = grant.analyticsFrom ?? null;
      requireState(start === null || (Number.isSafeInteger(start) && start >= 0 && start < grant.until),
        'Invalid reporting permission.');
      run('INSERT OR REPLACE INTO replicas VALUES (?,?,?,?,?,NULL)', grant.node, grant.archive, grant.until, start, token());
    });
    return tape.editionDigest;
  }

  async function probe(id, archive) {
    const { origin } = node(id);
    const grant = one(`SELECT archive,revision,bytes FROM replicas JOIN archives ON archive=sha256
      WHERE node=? AND archive=? AND grant_until>?`, id, archive, clock());
    requireState(grant, 'Missing release grant.');
    const update = checked => run('UPDATE replicas SET checked_at=? WHERE node=? AND archive=? AND revision=? AND grant_until>?',
      checked, id, archive, grant.revision, clock());
    try {
      await checkReplica(transport, { origin, ...grant });
      requireState(update(clock()).changes, 'Release changed during probe.');
    } catch (error) {
      update(null);
      throw error;
    }
  }

  function linkProfile(edition, party, profile) {
    requireState(profile === null || validId(profile), 'Invalid public profile.');
    requireState(run('UPDATE parties SET profile=? WHERE edition=? AND local_id=?', profile, edition, party).changes,
      'Unknown party.');
  }

  function lookup({ edition = null, archive = null, node = null, author = null, recording = null } = {}) {
    const now = clock();
    return rows(`SELECT DISTINCT e.digest AS edition,e.title,e.version,a.codec,a.representation,r.archive,a.bytes,
      a.stream_declared AS streamDeclared,s.id AS node,s.operator,s.origin || '/tapes/' || r.archive || '.tape' AS url,
      r.checked_at AS checkedAt,s.sampled_at AS sampledAt
      FROM replicas r JOIN services s ON r.node=s.id JOIN archives a ON r.archive=a.sha256
      JOIN editions e ON a.edition=e.digest
      LEFT JOIN tracks t ON :recording IS NOT NULL AND t.edition=e.digest AND t.recording=:recording
      LEFT JOIN parties p ON :author IS NOT NULL AND p.edition=e.digest AND p.profile=:author
      LEFT JOIN credits c ON c.edition=e.digest AND c.party=p.local_id
        AND (:recording IS NULL OR (t.side=c.side AND t.position=c.position))
      WHERE s.purpose='node' AND s.verified_until>:now AND s.health='ready' AND s.sampled_at>:healthCutoff
        AND r.grant_until>:now AND r.checked_at>:probeCutoff
        AND (:edition IS NULL OR e.digest=:edition) AND (:archive IS NULL OR r.archive=:archive)
        AND (:node IS NULL OR s.id=:node) AND (:recording IS NULL OR t.recording IS NOT NULL)
        AND (:author IS NULL OR c.party IS NOT NULL)
      ORDER BY e.digest,r.archive,s.id`,
      { now, healthCutoff: now - 5 * 60000, probeCutoff: now - hour, edition, archive, node, author, recording });
  }

  function details(edition) {
    const locations = lookup({ edition });
    if (!edition || !locations.length) return null;
    const credits = rows(`SELECT c.side,c.position,c.party,c.role,c.work,p.display_name AS name,p.profile
      FROM credits c JOIN parties p ON c.edition=p.edition AND c.party=p.local_id WHERE c.edition=?`, edition);
    const tracks = rows('SELECT side,position,recording,title FROM tracks WHERE edition=? ORDER BY side,position', edition);
    const byTrack = Map.groupBy(credits, c => c.side ? c.side + c.position : 'edition');
    return {
      locations, editionCredits: byTrack.get('edition') ?? [],
      tracks: tracks.map(t => ({ ...t, credits: byTrack.get(t.side + t.position) ?? [] })),
    };
  }

  function eligible(id, edition, side, position, week) {
    // Permission for a closed reporting week is independent of today's network latency.
    const start = Date.parse(week + 'T00:00:00Z');
    const now = clock();
    if (!Number.isFinite(start) || start + 7 * 24 * hour > now ||
        !one(`SELECT 1 FROM replicas r JOIN services s ON r.node=s.id JOIN archives a ON a.sha256=r.archive
          JOIN tracks t ON t.edition=a.edition WHERE r.node=? AND t.edition=? AND t.side=? AND t.position=?
          AND s.verified_until>? AND r.grant_until>? AND r.analytics_from<=? AND r.checked_at IS NOT NULL`,
          id, edition, side, position, now, now, start)) return null;
    const authors = rows(`SELECT DISTINCT profile FROM credits c JOIN parties p
      ON p.edition=c.edition AND c.party=p.local_id WHERE c.edition=? AND c.side=? AND c.position=?
      AND profile IS NOT NULL`, edition, side, position).map(p => p.profile);
    return { authors };
  }

  return {
    challenge, verify, revoke, poll, publish, probe, linkProfile, lookup, details, eligible,
    withdraw: (id, archive) => run('DELETE FROM replicas WHERE node=? AND archive=?', id, archive),
    embedOrigins: () => rows("SELECT origin FROM services WHERE purpose='embed' AND verified_until>? ORDER BY origin",
      clock()).map(s => s.origin),
    close: () => db.close(),
  };
}
