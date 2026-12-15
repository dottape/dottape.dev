import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

// Exercise the real migrations and SQL with the subset of D1 used by the Worker and Better Auth.
export function communityDB(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  for (const name of ['auth', 'discussion', 'threads']) {
    db.exec(readFileSync(new URL('../../apps/docs/community/' + name + '.sql', import.meta.url), 'utf8'));
  }
  const metadata = db.prepare('SELECT changes() AS changes, last_insert_rowid() AS last_row_id');
  const DB = {
    exec: sql => db.exec(sql),
    prepare(sql) {
      const statement = db.prepare(sql);
      function bind(...args) {
        function execute() {
          const results = statement.all(...args);
          return { success: true, results, meta: metadata.get() };
        }
        return {
          bind, all: execute, run: execute,
          first(column) {
            const row = statement.get(...args);
            return (column === undefined ? row : row?.[column]) ?? null;
          },
        };
      }
      return bind();
    },
    batch(statements) {
      db.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.run());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return { db, DB };
}
