# Stage report — P3: packaging, viewer, CLI

2026-12-05 · **80 tests pass** · bundle end-to-end check passes

## Built

| Part | What it does |
|---|---|
| `dist/amr-studio.mcpb` | Claude Desktop extension: one bundled server file (`server/index.mjs`, no `node_modules`), the web UI, 5 reference models, icon, manifest 0.3 with a workspace setting. Built by `npm run mcpb`; validated by `mcpb validate`. |
| `open_in_studio` tool | Starts the AMR Studio web UI on 127.0.0.1 (4280–4299) against the workspace and returns `…/?model=<name>`. A save in the web UI becomes a new revision; its spec is set aside (`spec.before-studio.yaml`) because web edits are not spec operations. |
| CLI | `amr build <spec.yaml> -o out.cmodel [--ref file]...`, `amr extract <file> [--reference file]` |
| Prompt `new_amr` | Interview checklist: base, chassis & drive, controller, sensors & poses, safety, buses & IPs, power, functions — with the rule to show every assumed value |
| `docs/10_INSTALL_MAC.md` | Install for Claude Desktop and Claude Code; workspace layout; first conversation; troubleshooting |

## Evidence

`packages/mcp/test/bundle-e2e.mjs` runs the **packed** bundle exactly as Claude Desktop does — unpacked into an empty folder and started as `node server/index.mjs --workspace <dir>` over stdio:

| Step | Result |
|---|---|
| tools listed | 24 |
| reference models loaded from the bundle | 5 |
| `apply_spec` (5 modules, node IDs allocated, obstacle laser bound) | 0 errors |
| `save_model final` | saved |
| `open_in_studio` → Chromium | model opens; screenshot `docs/screenshots/mcp/studio-bundle-demo.png` |
| edit X in the web UI, Save to server | new revision `studio`; `get_module` returns the new value |

Plus `amr build`/`extract` round trip of mq-q3 = 0 differences (`cli.test`).

## Not verified

Installation inside Claude Desktop itself (needs your Mac). The bundle runs the same command line Claude Desktop uses, so the remaining risk is the installer UI and Claude Desktop's Node version (manifest asks for ≥ 20).
