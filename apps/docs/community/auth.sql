-- Better Auth 1.7.30 with email OTP, GitHub, SIWE, session source and database rate limits.
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);

create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade, "github" integer not null);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);

create table "walletAddress" ("id" text not null primary key, "userId" text not null references "user" ("id") on delete cascade, "address" text not null, "chainId" integer not null, "isPrimary" integer not null, "createdAt" date not null);

create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

create index "walletAddress_userId_idx" on "walletAddress" ("userId");
CREATE TABLE community_cooldowns (hash TEXT PRIMARY KEY, sent INTEGER NOT NULL);
CREATE INDEX cooldown_time ON community_cooldowns(sent);
CREATE TABLE wallet_challenges (message TEXT PRIMARY KEY, address TEXT NOT NULL, owner TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX challenge_time ON wallet_challenges(expires);
CREATE UNIQUE INDEX one_owner_per_wallet ON walletAddress(address COLLATE NOCASE);
CREATE UNIQUE INDEX one_wallet_per_user ON walletAddress(userId);
CREATE UNIQUE INDEX one_provider_identity ON account(providerId, accountId);
CREATE UNIQUE INDEX one_github_per_user ON account(userId) WHERE providerId = 'github';
