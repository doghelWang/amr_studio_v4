# AMR Studio MCP Server — Design

2026-12-05 · branch `rewrite/v5` @ 5401b5b8 · status: **design, for review**

## 1. Goal

Wang describes an AMR in conversation (text, part lists, datasheets, photos, an existing model to start from). Claude turns that into a `.cmodel` through tools served by AMR Studio running on Wang's Mac, checks it, explains every finding, and fixes what Wang confirms. The result is a file on the Mac that the vendor tool and AMR Studio both open.

```
 Wang ──talks──▶ Claude ──MCP tools──▶ amr-studio MCP server (Mac, Node)
                                         │  @amr/core: codec · catalog · edit · validate · diff
                                         │  + new: function editor · spec compiler · provenance
                                         ▼
                                 ~/AMRStudio/models/<name>/
                                   <name>.cmodel   spec.yaml   report.md   history/
```

## 2. Decisions

| # | Decision | Why |
|---|---|---|
| D1 | **Local stdio MCP server on the Mac**, packaged as a Claude Desktop extension (`.mcpb`). The same server also registers in Claude Code (`claude mcp add`). | Files stay on the Mac; Node ships inside Claude Desktop, so nothing else to install; works offline. A remote (Cloudflare) MCP server is not possible today without a codec change: the Workers runtime forbids the run-time code generation protobufjs uses (found during the v5 deploy). |
| D2 | **Reuse `@amr/core` unchanged as the engine.** The MCP server is a thin layer (`packages/mcp`), like the CLI. | One implementation; the 62 tests and the byte-identical round trip keep holding. |
| D3 | **Build through a declarative AMR spec** (`spec.yaml`), compiled deterministically into the cmodel. Fine-grained tools exist for inspection and small fixes. | A spec is reviewable by Wang, re-runnable, diffable, and keeps the conversation's decisions in one file. It also makes generation testable: rebuild each fixture vehicle from a spec and diff against the original. |
| D4 | **Schema-driven only (CLAUDE.md NO_HARDCODE / PROTO_FIRST).** Modules and their defaults come from the 142 catalog templates; function variants and which module types each slot accepts come from the capability library (`AbiSet.function_ability`); types from the protos. | The data already contains it: e.g. `safetyAbility/safetySensor` variant `SAFETY_OBS_LASER` accepts only `sensor/laser` or `sensor/3DLaser` (from `fixed_source`). |
| D5 | **Every value carries its origin (provenance):** `template` (catalog default), `spec` (stated by Wang), `derived` (computed by a documented rule, e.g. CAN node ID allocation), `assumed` (Claude's guess, must be confirmed). | Prevents invented numbers from passing silently into a file that configures a real vehicle. The report lists every `assumed` and safety-relevant `template` value for Wang to confirm. |
| D6 | **Never overwrite silently.** Every write creates a new revision in `history/`; original input files are read-only; `undo` restores the previous revision byte-exactly. | Safety and trust; the core's snapshot/restore already guarantees exact restore. |

## 3. What exists vs. what is new

| Capability | Status in `@amr/core` | Needed for generation |
|---|---|---|
| Open / save cmodel, lossless | ✅ | — |
| Catalog of 142 templates (incl. assemblies such as `DIFF_WHEELS` ×6 modules, `DIFF_STEER_WHEELS_DOUBL` ×12) | ✅ | search by product / vendor / interface; expose editable params of a template |
| Add / remove module, set parameter, link / unlink, rename | ✅ | batch versions |
| Function bindings | ⚠ only re-point an **existing** binding | **create / remove function instances** from `AbiSet.function_ability`, pick variant, set its params, check slot type against `fixed_source` |
| Empty starting model | ⚠ `default-template.cmodel` fixture (FuncDesc prototypes + AbiSet, no modules) | ship as `blank` base; also allow any existing cmodel as base |
| Validation (26 rules) | ✅ | **completeness rules** for generated models (below) |
| Diff | ✅ | — |
| Spec compiler, provenance | ❌ | new |
| Deterministic allocators (CAN node IDs per bus, IPs in a subnet, terminators at bus ends) | ❌ | new, each as a named rule that writes `derived` values |

### New validation rules (completeness)

| Rule | Level |
|---|---|
| Every driver is reachable from the main controller over CAN/RS485 | error |
| Every motor is linked to a driver (LINE and ENCR), encoder types agree | error |
| Every function slot holds a module whose `main/sub` type is in the slot's `fixed_source` | error |
| Navigation, safety I/O (e-stop) and obstacle sensing each have at least one instance | warning |
| Every lidar / camera has a pose; parent exists | warning |
| `assumed` values remain | warning (blocks "final" save unless Wang accepts) |
| Required (`bool_mustfill`) parameters empty | warning (exists) |

## 4. The AMR spec

YAML (JSON accepted). Names refer to catalog template IDs and to core row paths, so nothing in the compiler knows any product.

```yaml
amr: DEMO-600-DIFF                # model name → file name
base: blank                       # blank | <path to an existing .cmodel> (then only changes are applied)

modules:
  - template: MCPU-RA-MC-R318AT
    name: MainController
  - template: Q3-600LE-DIF         # differential chassis
    name: chassis
    params:
      private/chassisAttr/maxSpeed(Idle): 1500            # mm/s
  - template: DIFF_WHEELS(差速轮组)  # assembly: 2 wheels, 2 motors, 2 servo drivers (6 modules)
    names: { servo_diff_left: driver-left, servo_diff_right: driver-right }
  - template: LS-MR-LS-01H-N2725
    name: laser-front
    pose: { x: 553.9, y: 457.5, z: 234.2, yaw: 45 }
    params: { if/ETH_1/param/ip: 192.168.1.88 }
  - template: BTN-Emergency
    name: estop-front

links:                             # "module.port"; both ends written
  - [MainController.CAN_2, driver-left.CAN_1]
  - [MainController.ETH_1, laser-front.ETH_1]

allocate:                          # derived values, explicit and optional
  canNodeIds: { bus: MainController.CAN_2, start: 2 }

functions:                         # variants and params from AbiSet
  - slot: safetyAbility/safetySensor
    variant: SAFETY_OBS_LASER
    relatedSafetyLaser: laser-front
  - slot: safetyAbility/safetyIO
    variant: SAFETY_IO_EMC_STOP
    relatedEmcBtn: estop-front
  - slot: locationAbility/navi
    variant: NAVI_SLAM
    relatedLaser: laser-front

assumed:                           # values Claude proposed and Wang has not confirmed
  - laser-front.pose.z
```

Compiler behaviour:

1. Load `base`; for each module: add from template (fresh UUIDs, unique name) or match an existing one by name.
2. Apply `params` and `pose` through `setAttr` (type, range and option checks); record provenance `spec`.
3. Apply `links`, then `allocate` (provenance `derived`).
4. Create function instances by cloning the AbiSet prototype, selecting the variant, filling its params; check each bound module against `fixed_source`.
5. Validate; write the cmodel, `spec.yaml`, `report.md`.

The compiler is **deterministic and idempotent**: same spec and base give the same bytes except fresh UUIDs, which are seeded from the model name so a rebuild is byte-stable too. Errors point to a spec path (`modules[2].params.if/ETH_1/param/port: expects a number`).

## 5. MCP interface

Tool results are short structured JSON plus a one-line summary; large lists are paginated. Tool descriptions carry the rules Claude must follow (ask before `assumed`, never bypass validation).

### Tools

| Tool | Purpose |
|---|---|
| **Workspace** | |
| `list_models` | Models in the workspace with name, modules, errors/warnings, last change |
| `open_model` | Open a model from the workspace or a path (read-only copy if outside the workspace) |
| `save_model` | Write the current revision; `final: true` refuses while errors or unaccepted `assumed` values remain |
| `undo` / `history` | Step back one revision; list revisions with their tool call |
| **Knowledge** | |
| `search_catalog` | Templates by product, vendor, type, interface (e.g. "WHST lidar", "CANopen driver 48V") |
| `get_template` | One template: modules it adds, ports, editable params with type, unit, range, options, defaults |
| `list_function_slots` | Function slots and variants from AbiSet, with the module types each slot accepts |
| **Build** | |
| `check_spec` | Dry-run compile: what would be added/changed, errors with spec paths, values that would stay `template` |
| `apply_spec` | Compile the spec into the open model (or a new one); returns change summary + validation |
| `edit_model` | Batch of small edits: `set`, `pose`, `link`, `unlink`, `add`, `remove`, `rename`, `bind` — all-or-nothing |
| **Inspect** | |
| `describe_model` | Overview: modules by type, buses with node IDs, function bindings, provenance counts |
| `get_module` | One module's live parameters (COMBOX rule applied), filterable; hidden ones on request |
| `find_params` | Search parameter names/descriptions across the model (Chinese or English) |
| **Check** | |
| `validate` | Findings with rule id, module, path, message and a fix hint |
| `diff_models` | Semantic diff of two models (or two revisions) |
| `confirm_values` | Mark `assumed` / `template` values as confirmed by Wang (provenance → `spec`) |

### Resources and prompt

| Name | Content |
|---|---|
| `amr://spec-schema` | JSON Schema of the spec |
| `amr://rules` | Validation rules: id, level, meaning |
| `amr://catalog` | Compact catalog index (type → templates) |
| prompt `new_amr` | Interview checklist: chassis & drive, controller, sensors & mounting, safety (e-stops, obstacle zones), network plan, power, functions |

## 6. Conversation workflow

| Step | Wang | Claude (tools) |
|---|---|---|
| 1 Describe | "600 kg differential AMR, R318AT, two WHST lidars on opposite corners, two e-stops, 48 V LFP battery, SLAM navigation" | `search_catalog`, `get_template` to map each part to a template; lists what has no exact template |
| 2 Draft | — | Writes `spec.yaml`; `check_spec`; shows a summary table: modules, wiring, functions, and every value that is **assumed** or **template default** in safety-relevant places (poses, IPs, node IDs, speeds, laser zones) |
| 3 Confirm | Corrects / confirms values | Updates spec; `confirm_values` |
| 4 Build | — | `apply_spec` → `validate` → fixes with `edit_model`; repeats until 0 errors |
| 5 Review | Looks at the report, optionally opens the model in AMR Studio web UI | `describe_model`, `diff_models` against a reference vehicle if one exists |
| 6 Save | "OK" | `save_model final:true` → `~/AMRStudio/models/DEMO-600-DIFF/` |

Starting from an existing vehicle ("like MQ-Q3 but with a lift module") uses `base: <path>` so everything not mentioned stays byte-identical, and `diff_models` shows exactly what changed.

## 7. Deployment on the Mac

| Item | Plan |
|---|---|
| Package | `packages/mcp` → bundled with esbuild into one JS file + catalog + blank template → `amr-studio.mcpb` (`mcpb pack`) |
| Install | Double-click `amr-studio.mcpb` in Claude Desktop (Settings → Extensions → Install Extension…). Node is included with Claude Desktop. |
| Settings (`user_config`) | Workspace folder (default `~/AMRStudio`); read-only folders allowed for input models |
| Claude Code | `claude mcp add amr-studio -- node ~/AMRStudio/server/amr-mcp.js` |
| Use from this cloud session | Local servers installed in the desktop app are reachable from a cloud session linked to that Mac (seen in this session's device info: local MCP servers listed and proxied). To be verified in phase 1. |
| Viewing | `amr serve` (phase 3): serves the existing web UI locally against the workspace, so a generated model can be inspected visually |
| Updates | Rebuild and re-install the `.mcpb`; version shown by a `server_info` field in every `describe_model` result |

## 8. Phases

| Phase | Content | Done when |
|---|---|---|
| P1 | Core: function-instance editor from AbiSet, `blank` base, provenance store, batch edit. MCP server (stdio) with workspace, knowledge, `edit_model`, inspect and check tools. Registered in Claude Code and Claude Desktop on the Mac. | From a conversation, Claude fixes the three findings in `diff-2lidar.cmodel` and saves a revision; tests via the SDK's in-memory client |
| P2 | Spec compiler, `check_spec` / `apply_spec`, allocators, completeness rules, `report.md` | **Golden rebuild:** specs for the five fixture vehicles rebuild models whose `diff_models` against the originals is empty (or every remaining difference is explained) |
| P3 | `.mcpb` packaging, `amr serve` viewer, `new_amr` prompt, docs | Installed by double-click on the Mac; a new AMR generated end-to-end in one conversation |
| P4 (optional) | Remote MCP on Cloudflare for use from phone / web without the Mac | Needs a codec without run-time code generation (e.g. generated static code), plus storage per user |

## 9. Risks

| Risk | Mitigation |
|---|---|
| Template defaults look plausible but are wrong for the real vehicle (IPs, poses, zones) | Provenance; report lists every safety-relevant value still at `template`; `final` save needs confirmation |
| A part has no template | `search_catalog` returns nearest matches; Claude says so; adding a template is a catalog change (JSON in `catalog/modules`), never improvised inside a model |
| Vendor tool rejects something the core accepts | Golden rebuild tests; first generated model opened in the vendor tool before wider use |
| Rules too strict / lax for new designs | Levels in one table; findings carry rule ids so a rule can be tuned |
| Local server not visible from the cloud session | Claude Code / Claude Desktop chat on the Mac work regardless; verify bridge in P1 |

## 10. Open points for Wang

1. Which client will you use most: Claude Desktop chats, Claude Code on the Mac, or this cloud session linked to the Mac? (Design supports all three; P1 is tested on the one you name first.)
2. Workspace folder: `~/AMRStudio` OK?
3. Should a final save also produce the vendor tool's expected file name / folder layout? If so, share one example of how you normally store models.
4. Is there one real vehicle we should use as the first end-to-end target in P3?
