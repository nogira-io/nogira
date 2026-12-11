# Connect AI tools to Nogy (MCP)

Nogy can talk to AI apps such as **Cursor**, **Claude Desktop**, and **ChatGPT** through an **MCP server** (Model Context Protocol). Once connected, the AI can search your work, open wiki pages, and update activities — using the same permissions as your account.

You only need two things:

1. A running Nogy (local Docker, or the public demo)
2. A **Personal Access Token** (PAT) from your Nogy account

---

## Quick start: which URL do I use?

| Where you run Nogy | Open the product (UI) | Connect MCP here |
|--------------------|------------------------|------------------|
| **On your machine** (this installer’s Docker Compose) | `http://localhost:3000` | `http://localhost:3100/mcp` |
| **Public demo** (try without installing) | `https://demo.nogy.cloud` | `https://demo.nogy.cloud/mcp` |

API for the local installer (if you need it): `http://localhost:4000`.

### About the public demo

`demo.nogy.cloud` is a shared sandbox hosted by **NogyLabs Ltd**. It is wiped on a **daily** schedule (similar to an EasyBI-style public demo).

- Fine for learning and “does MCP work?” checks  
- **Do not** put real projects, secrets, or anything you need to keep  
- After a wipe you will need a new account / token on demo

For anything serious, use **localhost** (or your own self-hosted instance).

---

## Step 1 — Create a token

1. Open the UI (`http://localhost:3000` or `https://demo.nogy.cloud`).
2. Sign in (or finish the local setup wizard first).
3. Go to **Manage Account → Personal Access Tokens**.
4. Create a token and **copy it once** — treat it like a password.

Token values look like `ng_pat_…`.

---

## Step 2 — Connect Cursor (recommended)

1. Open (or create) the file `~/.cursor/mcp.json` on your computer.
2. Paste **one** of the blocks below.
3. Replace the placeholder with your real token.
4. Restart Cursor.
5. In Chat, try: “List tools from the nogy MCP server” or “Search Nogy for wiki pages about onboarding.”

### Local (Docker on your machine)

```json
{
  "mcpServers": {
    "nogy": {
      "transport": "streamable_http",
      "url": "http://localhost:3100/mcp",
      "headers": {
        "Authorization": "Bearer <PASTE_YOUR_PAT>"
      }
    }
  }
}
```

### Public demo

```json
{
  "mcpServers": {
    "nogy-demo": {
      "transport": "streamable_http",
      "url": "https://demo.nogy.cloud/mcp",
      "headers": {
        "Authorization": "Bearer <PASTE_YOUR_DEMO_PAT>"
      }
    }
  }
}
```

Create the demo token on `https://demo.nogy.cloud` — not on localhost.

---

## ChatGPT and other clients without auth headers

Some clients cannot send an `Authorization` header. For those, put the token in the URL (temporary bridge):

```text
https://demo.nogy.cloud/mcp?pat=<PASTE_YOUR_PAT>
```

or, for local:

```text
http://localhost:3100/mcp?pat=<PASTE_YOUR_PAT>
```

Prefer the header style (Cursor example above) when your client supports it. If both are present, the header wins.

---

## What can the AI do?

Typical tools include:

- Search activities and wiki  
- Read / create / update wiki pages  
- Read / update activities  
- Time tracking helpers (log time, list worklogs, “my time”, and related reads)

The AI only sees what your token’s user is allowed to see.

---

## Safety

- Treat PATs like passwords; revoke tokens you no longer need  
- Never paste real tokens into screenshots, GitHub issues, or docs  
- Demo is public and reset daily — local or your own host for real work  

---

## Screenshots

![Personal Access Tokens and MCP in Cursor](../assets/nogy-mcp.gif)

*Create a PAT under **Manage Account → Personal Access Tokens**, then point Cursor at `http://localhost:3100/mcp` or `https://demo.nogy.cloud/mcp`.*

---

## More detail (operators / self-host)

If you run your own hostname, MCP is usually:

`https://<your-mcp-host>/mcp`

Examples of hostname layouts some operators use:

| Service | Example pattern |
|---------|-----------------|
| UI | `https://acme.example.com` |
| API | `https://acme.api.example.com` |
| MCP | `https://acme.mcp.example.com/mcp` |

Full tool catalogue, wiki image upload via MCP, and time-tracking limits are documented in product release notes and in the MCP server itself (your client can list tools after connect).
