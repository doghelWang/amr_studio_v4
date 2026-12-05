# Progress log

Times are America/Los_Angeles.

| Time | Stage | What happened |
|---|---|---|
| 2026-11-14 21:01 | Audit | Cloned `main` @ 17442f7e with all branches; read CLAUDE.md, the 20260913 design and requirement set, the three backends, the frontend store/services/steps. |
| 2026-11-14 21:04 | Audit | Findings A1–A7 written up; Wang chose: one TypeScript core, core + new UI staged, new branch with clean tree. |
| 2026-11-14 21:06 | Setup | Branch `rewrite/v5` created; old tree removed from the branch; kept protos, 143 module templates, board descriptions, six real cmodels as fixtures. Wang asked for a document per stage and a progress entry every 10 minutes. |
| 2026-11-14 21:08 | Stage 2 | Proved the key design assumption: protobufjs decode → encode is byte-identical on all 18 model files in the fixtures. |
| 2026-11-14 21:07 | Stage 0–1 | `01_REDESIGN.md` and `02_PLAN.md` written and sent. |
| 2026-11-14 21:12 | Stage 2–3 | Core codec, view and edit layers written. Catalog generator converts all 142 templates (4 of them multi-module assemblies) with no value lost; found and fixed a naming trap (`interface_Group` / `module_3d_icon` JSON names) that silently dropped interface data. |
| 2026-11-14 21:16 | Stage 2–4 | Core complete: codec, view, edit, catalog, validator (26 rules), diff. 50 tests pass, typecheck clean. Running the rules over the four production models showed that three things flagged in the earlier manual review are vendor conventions, not faults (controller ETH ports linked to each other, RS485 dataBits = 1, e-stop NO/NC attribute); those rules were removed and CAN terminators downgraded to info. |
| 2026-11-14 21:18 | Stage 5 | CLI (`amr info/params/check/diff/set/json`) and Worker storage API written with tests. |
| 2026-11-14 21:22 | Stage 6 | Web UI written: workspace shell, module tree, Properties, Wiring, Functions, Validate, Compare, Catalog; dev server runs the real Worker API in-process. |
| 2026-11-14 21:26 | Stage 6–7 | Browser walkthrough (Playwright, 20 steps) passes against the built app: open, reject bad file, search, edit with validation, wiring disconnect/reconnect, rebind function, undo/redo, compare, catalog add, export checked by the CLI, save/reopen on server, 41-module production model, narrow layout. |
| 2026-11-14 21:27 | Stage 7 | Stage reports 04–06 and README written; branch committed locally (not pushed). |
| 2026-11-14 21:39 | Deploy | Wang asked to deploy and test in a browser. No Cloudflare credentials in this session. Found before deploying: the Worker decoded uploads with protobufjs, which generates code at run time — not allowed on Cloudflare Workers. Fixing and testing under the real Workers runtime (workerd) locally. |
| 2026-11-14 21:44 | Deploy | Worker fixed for the Workers runtime (no protobuf in the Worker; entry module exports handlers only). 62 tests pass; 21-step browser walkthrough passes against workerd and against Vite preview; `wrangler deploy --dry-run` bundles. `07_DEPLOY.md` written. |
| 2026-11-14 21:45 | Deploy | Branch `rewrite/v5` pushed to GitHub (c1f7391f + this log entry). Cloudflare deploy is waiting on a logged-in terminal. |
| 2026-11-15 04:32 | Deploy | Wang asked to use Cloudflare's new `cf` CLI instead of Wrangler. Switched to `cloudflare.config.ts` + `@cloudflare/vite-plugin` (beta), removed Wrangler; upgraded Vite 5→7, plugin-react 4→5, Vitest 2→3. `cf deploy --dry-run` builds; 62 tests and the 21-step browser walkthrough pass with the Worker in workerd. |
| 2026-12-05 06:56 | Design | MCP server design written (`08_MCP_SERVER_DESIGN.md`): local stdio server on the Mac packaged as .mcpb, spec-driven generation, provenance, phases P1–P4. |
| 2026-12-05 06:59 | P1 | Wang: start P1–P4. Open points decided: workspace ~/AMRStudio; test via MCP SDK client then package for Claude Desktop/Code; plain folder layout; golden targets = the five fixture vehicles. |
| 2026-12-05 07:09 | P1–P2 | Core: function editor driven by AbiSet (all 115 instances in the fixtures rebuild with identical structure), batch ops, spec compiler with seeded UUIDs, model→spec extraction, reference models as a module library. Golden rebuild: 4 of 5 vehicles identical, actuator differs only in 29 unit labels the vendor tool omits. Found: generic catalog templates cannot reproduce vendor models (1,500–2,900 differing values), so reference models are the primary library. |
| 2026-12-05 07:09 | P1–P2 | Vendor conventions now accepted: SERIAL↔RS485 links, controller ETH ports linked to each other, repeated function keys, placeholder kept next to real instances, actor variant stored as module name. |
| 2026-12-05 07:13 | P1–P2 | MCP server (23 tools, 3 resources, interview prompt) with workspace, revisions, undo, provenance and spec storage. Acceptance through the SDK client: fixed the two-lidar model's three findings (user file untouched, diff = exactly the fixes); generated an 11-module AMR from a spec (check → apply → review → confirm → final save → export). 79 tests pass. |
| 2026-12-05 07:14 | P1–P2 | Stage report 09 written. |
| 2026-12-05 07:16 | P3 | Packaging: esbuild bundle + web UI + 5 reference models → dist/amr-studio.mcpb (1.0 MB, manifest 0.3 validated by mcpb 2.1.2). Local studio viewer (open_in_studio). CLI: amr build / amr extract. Bundle e2e: unpacked into an empty folder, started over stdio like Claude Desktop, spec built, opened in the studio with Chromium, studio save seen by the tools. |
| 2026-12-05 07:17 | P3 | Install guide (10) and stage report (11) written. |
