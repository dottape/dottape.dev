# DotTape Studio for Codex and Claude Code

The plugin adds the `create-tape` skill and one remote server, [DotTape MCP](https://api.dottape.dev/mcp). It uses your .tape account for private Studio plans. It contains no local server, executable hooks or credentials. You can plan tapes without Suno.

## Codex

From the repository root, register the local marketplace and install the plugin.

```sh
codex plugin marketplace add "$PWD/plugins/dottape"
codex plugin add dottape@dottape-local
```

Restart Codex and check `/mcp`. Use the plugin’s sign-in prompt when you need Studio. To remove the plugin, run `codex plugin remove dottape@dottape-local`. Review the [local marketplace](.agents/plugins/marketplace.json) and the [Codex manifest](.codex-plugin/plugin.json) before installing.

## Claude Code

From the repository root, validate the package, inspect its components and load it for one session.

```sh
claude plugin validate ./plugins/dottape
claude --plugin-dir ./plugins/dottape plugin details dottape
claude --plugin-dir ./plugins/dottape
```

Use `/mcp` to connect and `/dottape:create-tape` to invoke the skill. Omit the directory next time to leave it unloaded. The [Claude Code manifest](.claude-plugin/plugin.json) names the plugin. Both clients use the same [MCP configuration](.mcp.json).

## Use Suno and DotTape together

The assistant connects independently to [Suno MCP](https://help.suno.com/en/articles/14551425) and DotTape MCP. Each service has its own OAuth consent. Studio never signs in to Suno or relays tool calls. If the assistant already has a working Suno connector, use it and **skip adding a second connection**.

For a new Suno connection, the examples request `api:v0`, `profile:read` and `library:read`. Suno can require permission to read the profile even to list songs. Review the actual permissions before you sign in. Claude Code can add `offline_access` for renewal. Decline unexpected access or leave Suno disconnected and supply the track list yourself. A plan needs no download, generation or spending permission.

- **Codex** — Merge [the Suno section](examples/codex-suno.toml) into your `~/.codex/config.toml` once. Preserve your other settings. Restart Codex and run `codex mcp login suno`. The [Codex configuration](https://developers.openai.com/codex/config-reference/) limits the Suno tools exposed by this example to `library-list`.
- **Claude Code** — Start a session from the repository root with `claude --plugin-dir ./plugins/dottape --mcp-config ./plugins/dottape/examples/claude-suno.json`. Use `/mcp` to authenticate to both servers. The [Suno JSON](examples/claude-suno.json) pins [requested OAuth scopes](https://code.claude.com/docs/en/mcp#restrict-oauth-scopes). Keep tool approvals on and allow only the library listing for this workflow.

Try a comparison first, then decide whether to create a draft.

> Open my private DotTape plan “Field Notes” and compare its tracks with my Suno library by clip ID. Report missing tracks and duration differences here. Do not send project data to Suno, transfer new metadata to Studio or save changes.

> Use the two Suno versions I selected. Send only their titles, durations and clip IDs to DotTape for a C30 timing check, with Station Clock on A and Night Ferry on B. Show both sides here. Do not save.

> Save that approved plan as one new private Studio draft. Leave the existing project unchanged.

The assistant should resolve duplicate titles with you. If all you need is a comparison, it can compare the two results in chat. Even an unsaved `plan_tape` call sends the proposed metadata to Studio. Attach local recordings in [Studio](https://studio.dottape.dev/) when you are ready. A clip ID is a reference in the private draft and gives no access to audio.

### Both servers without the plugin

For an assistant that has neither connection, use the same Suno examples plus the DotTape server below. This route loads only MCP tools. Refer to the [workflow](skills/create-tape/SKILL.md) for the instructions the plugin normally provides.

**Codex** — Add this section and the [Suno section](examples/codex-suno.toml) to the same configuration file. Restart Codex, then run `codex mcp login dottape` and `codex mcp login suno`.

```toml
[mcp_servers.dottape]
url = "https://api.dottape.dev/mcp"
```

**Claude Code** — Load both server definitions for the session and authenticate through `/mcp`.

```sh
claude --mcp-config ./plugins/dottape/.mcp.json ./plugins/dottape/examples/claude-suno.json
```

## Plan and save permissions

> Plan a C30 called Field Notes. Put Station Clock (160 seconds) on A and Night Ferry (190 seconds) on B. Show remaining time on each side. Do not save it.

Both clients handle OAuth with PKCE through Studio. Check the client name, loopback return address and requested permissions. Never paste passwords or tokens into chat. A client with read access can see private text, including booklet notes.

| Tool | Permission and effect |
| --- | --- |
| `plan_tape` | Checks a proposed plan without saving it. Requires an authenticated connection. |
| `list_projects` | `projects:list` lists your drafts. |
| `get_project` | `projects:read` returns the selected plan without attachments. |
| `create_project` | `projects:create` saves a new private plan after explicit approval. |

Optional DotTape `offline_access` allows refresh for up to seven days. Revoke DotTape access in [Studio](https://studio.dottape.dev/mcp-auth/connections). Manage Suno separately in your assistant and Suno account. Removing a local plugin and revoking a connection are separate actions. This plugin cannot edit an existing project, grant rights or publish a tape.
