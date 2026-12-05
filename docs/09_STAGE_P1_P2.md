# Stage report — P1 and P2: generation core and MCP server

2026-12-05 · branch `rewrite/v5` @ 50f4bb25 · **79 tests pass**, typecheck clean

## Decisions taken for Wang's open points (section 10 of the design)

| Point | Decision |
|---|---|
| Client | Tested through the MCP SDK's own client (the same protocol Claude Desktop and Claude Code use); packaged for both in P3 |
| Workspace | `~/AMRStudio` (override with `--workspace` or `AMR_WORKSPACE`) |
| File layout | One folder per model: `<name>.cmodel`, `spec.yaml`, `provenance.json`, `report.md`, `history/` |
| First targets | The five fixture vehicles (golden rebuild) and a new 11-module vehicle generated from a spec |

## Built

| Part | What it does |
|---|---|
| `core/functions` | Creates, changes and removes function instances (FuncDesc) purely from the capability library (AbiSet): variants, nested choices with defaults, module references checked against `fixed_source`. Handles children with several definitions (VCU), placeholders, repeated keys. |
| `core/model/batch` | All-or-nothing edit operations addressed by module and port names. |
| `core/spec` | AMR spec compiler (always from its base; seeded UUIDs and fixed zip time ⇒ same spec, same bytes), node-ID and IP allocators, provenance, model → spec extraction, review list. |
| `core/catalog` | **Reference models**: any vendor `.cmodel` becomes a module library (`mq-q3::laser-Front`) and a base. |
| `core/validate` | +5 rules: `func.slotType` (error), `drive.reachable` (error), `motor.linked` (error), `sensor.pose` (warning), `func.configured` (note). None fire falsely on the production models. |
| `packages/mcp` | stdio MCP server: 23 tools, resources `amr://spec-schema`, `amr://rules`, `amr://catalog`, prompt `new_amr`. Every change is a revision on disk; `undo` restores bytes exactly; files outside the workspace are only read. |

## Evidence

| Claim | Test |
|---|---|
| All 115 function instances in the six fixtures rebuild from the library with identical structure | `generate.test › every instance … rebuilds` |
| **Golden rebuild**: each vehicle → spec → vehicle. diff-2lidar, modelset, modelset-wide, mq-q3: **0 differences**. mq-q3-actuator: only 29 unit labels the vendor tool leaves out in the lift actor. Validation results equal the originals. | `generate.test › golden rebuild` |
| Same spec ⇒ same bytes | `generate.test › is deterministic` |
| New 11-module vehicle from reference modules: node IDs 3/4 derived, provenance recorded, 0 errors | `generate.test › builds a new vehicle`, `mcp.test › P2/P3 acceptance` |
| Errors name the spec path (`links[0]: MainController has no port "CAN_9"`) | `generate.test › reports errors with the spec path` |
| **P1 acceptance**: import the two-lidar model, find the 3 findings, fix them with one `edit_model`, undo/redo, final save; the original file is unchanged; diff against it is exactly the three fixes | `mcp.test › P1 acceptance` |
| Final save refuses while an assumed value is unconfirmed | `mcp.test › P2/P3 acceptance` |

## Findings that changed the design

1. **Generic catalog templates cannot reproduce vendor models.** Rebuilding the vehicles from the 142 catalog templates left 1,500–2,900 differing values per vehicle: missing ports (e.g. `slaveController` has none), missing fields (wheel `locCoordY`, `parentNodeUuid`), other ranges, units and option lists, and an older capability library without `sensoryRecoAbi`. Reference models fix this, so they are now the primary module library; catalog templates remain for parts no reference has, and the tools say when one is used.
2. **Vendor conventions the core now accepts**: SERIAL↔RS485 links; a controller's ETH ports linked to each other (on-board switch); repeated function keys (three navigation instances all `naviUniqueKey`); a "no …" placeholder kept next to real instances; an actor variant stored under the module's name (`lifter` for variant `lift`).
3. **Two proto files number `MESSAGE_ATTRIBUTE_TYPE` differently** (FIXED_E is 12 in CompDesc, 11 in FuncDesc/AbiSet). Function values are therefore set by type *name*, never by number.

## Not yet

Packaging (`.mcpb`), local viewer, remote server: P3 and P4.
