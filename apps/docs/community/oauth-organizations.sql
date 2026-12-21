-- Apply as one atomic D1 migration after usernames.sql and all seven OAuth
-- registrations, including oauth-desktop.sql and oauth-developers.sql.
-- Better Auth 1.7.31 organization schema, without active-organization sessions.
create table if not exists "organization" ("id" text not null primary key, "name" text not null, "slug" text not null unique, "logo" text, "createdAt" date not null, "metadata" text);

create table if not exists "member" ("id" text not null primary key, "organizationId" text not null references "organization" ("id") on delete cascade, "userId" text not null references "user" ("id") on delete cascade, "role" text not null, "createdAt" date not null);

create table if not exists "invitation" ("id" text not null primary key, "organizationId" text not null references "organization" ("id") on delete cascade, "email" text not null, "role" text, "status" text not null, "expiresAt" date not null, "createdAt" date not null, "inviterId" text not null references "user" ("id") on delete cascade);

create index if not exists "member_organizationId_idx" on "member" ("organizationId");
create index if not exists "member_userId_idx" on "member" ("userId");
create index if not exists "invitation_organizationId_idx" on "invitation" ("organizationId");
create index if not exists "invitation_email_idx" on "invitation" ("email");

-- SQLite has no top-level RAISE. Deliberately fail the NOT NULL constraint
-- before writing any ownership data if the verified handle, client set or
-- existing ownership differs. A replay must never reclaim an orphaned org.
WITH owner AS (
  SELECT u.id FROM "user" u JOIN community_usernames n ON n.account_id = u.id
  WHERE n.username = 'frnwtr' AND u.emailVerified = 1
), expected(clientId, org) AS (
  VALUES ('community-web','dottape'), ('developers-web','dottape'),
    ('unstream-ios','unstream'), ('unstream-android','unstream'), ('unstream-macos','unstream'),
    ('unstream-windows','unstream'), ('unstream-linux','unstream')
)
INSERT INTO organization (id, name, slug, createdAt)
SELECT NULL, 'Invalid first-party ownership', '', CURRENT_TIMESTAMP
WHERE (SELECT count(*) FROM owner) <> 1
   OR EXISTS (
     SELECT 1 FROM expected e LEFT JOIN oauthClient c ON c.clientId = e.clientId
     WHERE c.clientId IS NULL OR c.userId IS NOT NULL OR c.referenceId <> e.org
   )
   OR EXISTS (
     SELECT 1 FROM oauthClient WHERE referenceId IN ('dottape','unstream')
       AND clientId NOT IN (SELECT clientId FROM expected)
   )
   OR EXISTS (
     SELECT 1 FROM organization o
     WHERE (o.id IN ('dottape','unstream') OR o.slug IN ('dottape','unstream'))
       AND (o.id <> o.slug OR NOT EXISTS (
         SELECT 1 FROM member m JOIN owner ON m.userId = owner.id
         WHERE m.organizationId = o.id AND m.role = 'owner' AND m.id = o.id || '-owner'
       ))
   )
   OR EXISTS (
     SELECT 1 FROM member m
     WHERE (m.organizationId IN ('dottape','unstream') OR m.id IN ('dottape-owner','unstream-owner'))
       AND (m.id <> m.organizationId || '-owner' OR m.role <> 'owner' OR m.userId <> (SELECT id FROM owner))
   );

INSERT INTO organization (id, name, slug, createdAt, metadata) VALUES
  ('dottape','DotTape','dottape',CURRENT_TIMESTAMP,NULL),
  ('unstream','Unstream','unstream',CURRENT_TIMESTAMP,'{"web":"https://unstream.app/"}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO member (id, organizationId, userId, role, createdAt)
SELECT o.id || '-owner', o.id, u.id, 'owner', CURRENT_TIMESTAMP
FROM organization o CROSS JOIN community_usernames n JOIN "user" u ON u.id = n.account_id
WHERE o.id IN ('dottape','unstream') AND n.username = 'frnwtr' AND u.emailVerified = 1
ON CONFLICT (id) DO NOTHING;

-- oauthClient.userId cascades on account deletion. First-party clients must
-- remain registered independently of the lifetime of an owner's account.
UPDATE oauthClient SET referenceId = 'dottape'
WHERE clientId IN ('community-web','developers-web') AND userId IS NULL AND referenceId IS NULL;
UPDATE oauthClient SET referenceId = 'unstream'
WHERE clientId IN ('unstream-ios','unstream-android','unstream-macos','unstream-windows','unstream-linux')
  AND userId IS NULL AND referenceId IS NULL;
