# DotTape Studio for Codex and Claude Code

This local plugin connects to the remote Studio MCP server at `https://api.dottape.dev/mcp`. It includes the `create-tape` skill and no executable hooks, embedded credentials or local server. The examples below load the plugin from a checkout. They do not publish it to a marketplace. A working connection requires the hosted service and your .tape account.

## Codex

From the repository root, register the local marketplace and install the plugin if you want to use it.

```sh
codex plugin marketplace add "$PWD/plugins/dottape"
codex plugin add dottape@dottape-local
codex mcp get dottape --json
```

Restart Codex after installing. Use the plugin’s sign-in prompt when you need Studio. To remove the plugin, run `codex plugin remove dottape@dottape-local`. The [Codex packaging guide](https://developers.openai.com/plugins/build/plugins) describes local marketplaces and the supported Codex manifest.

## Claude Code

From the repository root, validate the package, inspect its components and load it for one session.

```sh
claude plugin validate ./plugins/dottape
claude --plugin-dir ./plugins/dottape plugin details dottape
claude --plugin-dir ./plugins/dottape
```

Use `/mcp` to connect and `/dottape:create-tape` to invoke the skill. Omit the directory next time to leave it unloaded. See [Claude Code plugins](https://code.claude.com/docs/en/plugins) and the [manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference).

## Try a plan

> Plan a C30 called Field Notes. Put Station Clock (160 seconds) on A and Night Ferry (190 seconds) on B. Show remaining time on each side. Do not save it.

Both clients use the same HTTP configuration. The client handles OAuth with PKCE through Studio. Check the client name, loopback return address and requested permissions. Never paste passwords or tokens into chat. Even an unsaved timing check sends your plan to Studio. A client with read access can see private text, including booklet notes.

| Tool | Permission and effect |
| --- | --- |
| `plan_tape` | Checks a proposed plan without saving it. Requires an authenticated connection. |
| `list_projects` | `projects:list` lists your drafts. |
| `get_project` | `projects:read` returns the selected plan without attachments. |
| `create_project` | `projects:create` saves a new private plan after explicit approval. |

Optional `offline_access` allows refresh for up to seven days. Disconnect the client in [Studio](https://studio.dottape.dev/mcp-auth/connections) to revoke access. Removing a local plugin and revoking a connection are separate actions.

If you also connect Suno to your assistant, the assistant can transfer selected titles, durations and optional clip IDs with your permission. The assistant never sends audio or credentials to DotTape. In [Studio](https://studio.dottape.dev/), preview the saved plan and select **Import from Suno** to connect your account separately. Review the missing recordings and approve each download credit individually, or choose local files. This plugin cannot edit an existing project, grant rights or publish a tape.
