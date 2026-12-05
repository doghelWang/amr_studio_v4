# Stage report — P4: remote MCP on Cloudflare

2026-12-05 · **83 tests pass** · workerd end-to-end check passes · `cf deploy --dry-run` passes · **not deployed** (needs your Cloudflare login)

## What it gives you

The same 24 tools at `https://<your-worker>/mcp`, usable from claude.ai on the web and on your phone, without the Mac. Models live in Cloudflare KV and appear in the web UI's project list; `open_in_studio` returns the Worker's own address.

## Built

| Part | What it does |
|---|---|
| Static protobuf codec | `scripts/gen-schema.mjs` now generates encoders/decoders ahead of time (`pbjs static-module`). No `new Function`/`eval`, which Cloudflare forbids — this was the blocker found during the v5 deploy. Used everywhere (Node, browser, Worker); all byte-identical round trips still pass. |
| Storage-independent workspace | `Workspace` works on a `Store` interface: the Mac's disk (`node-host.ts`) or KV (`apps/worker/src/mcp.ts`). The open model is persisted (`state/current`) so a stateless server can resume it on the next request. |
| `/mcp` endpoint | Streamable HTTP, stateless (one server per request), JSON responses. Token in `Authorization: Bearer …` or in the URL (`/mcp/<token>`) for clients that cannot send headers. Constant-time token check. Off (503) until the secret `AMR_MCP_TOKEN` is set. Uses the SDK's Cloudflare-compatible JSON-schema validator instead of Ajv. |
| Web UI integration | Every revision is mirrored to the project list; saving a model in the web UI becomes a revision in the MCP workspace (its spec is set aside, as on the Mac). |
| Differences from the Mac version | No built-in reference models (your vendor files are not put on a public server): upload one through the web UI, then `add_reference <name>`. `export_model` is not available (download from the web UI instead). |

## Evidence

| Check | Result |
|---|---|
| `apps/worker/test/mcp.test.ts` (Node, in-memory KV) | token required (503 without secret, 401 wrong token); upload → `add_reference` → `apply_spec` → new connection resumes the model → web UI lists it → web save becomes revision `studio` |
| `apps/worker/test/workerd-e2e.mjs` — **the Worker in workerd**, MCP over real HTTP | 24 tools; spec built (5 modules, node ID derived, 0 errors); golden extraction works; the model opens in the Worker's web UI in Chromium (`docs/screenshots/mcp/workerd-remote-demo.png`); no runtime errors in the Worker log |
| `cf deploy --dry-run` | builds; 2.7 MB / 512 KB gzip; bindings KV, assets, version metadata |
| A loader problem found on the way | Node's own ESM loader could not see protobufjs's named exports through its CommonJS entry (the test runner, esbuild and Vite hid it); fixed with a default import, and a test now runs the CLI as a real Node process |

## Deploy and connect (on your Mac)

```
cd ~/code/amr_studio_v5 && git pull && npm install
npx cf auth login
npm run deploy                                  # creates/updates the Worker amr-studio-v5
openssl rand -hex 24                            # make a token; keep it private
npx cf workers secrets update AMR_MCP_TOKEN     # paste the token when asked (re-run `npm run deploy` if the CLI asks you to)
```

Then in claude.ai: **Settings → Connectors → Add custom connector**, URL `https://amr-studio-v5.<your-subdomain>.workers.dev/mcp/<token>`.

The token in the URL is the only protection: anyone with that URL can read and change models in the Worker's workspace. Keep it private; to revoke, set a new secret. A stronger setup (Cloudflare Access or OAuth in front of `/mcp`) is possible later.

Local test of the remote endpoint: put `AMR_MCP_TOKEN=<anything>` in `apps/web/.dev.vars`, then `node apps/worker/test/workerd-e2e.mjs`.
