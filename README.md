# AMR Studio v5

Also an MCP server: Claude builds and checks `.cmodel` files from a conversation, locally on macOS or Windows (`npm run mcpb`, then open `dist/amr-studio.mcpb` in Claude Desktop) or remotely on Cloudflare (`/mcp`, enabled by the `AMR_MCP_TOKEN` secret).

Inspect, edit, validate and compare AMR `.cmodel` files. One TypeScript core (`@amr/core`) runs in the browser, the CLI and the Cloudflare Worker.

```
npm ci               # Node >=22.23 (.nvmrc); `npm run map` for an overview
npm run gen          # schema + catalog from proto/ and catalog/
npm test             # all tests; npm run lint / npm run typecheck as in CI
npm run mcpb         # Claude Desktop extension → dist/amr-studio.mcpb
npm run mcp          # MCP server over stdio (development)
npm run dev          # web UI at http://localhost:5173, Worker running in workerd
npm run build        # production build into apps/web/dist
npm run e2e          # browser walkthrough against the build
npm run deploy       # cf deploy (needs Node 22.23+ (the cf CLI requires it) and `npx cf auth login`)
npm run amr -- check fixtures/diff-2lidar.cmodel
npm run amr -- diff  fixtures/modelset.cmodel fixtures/modelset-wide.cmodel
```

| Path | Content |
|---|---|
| `proto/` | the three `.proto` files (source of truth for types) |
| `catalog/` | module templates and board descriptions (source of truth for products) |
| `fixtures/` | real cmodels used by the tests |
| `packages/core` | codec, model view, edit operations, catalog, validation, diff |
| `packages/cli` | `amr` command (incl. `build` / `extract` for specs) |
| `packages/mcp` | MCP server: tools, workspace, local studio viewer |
| `apps/worker` | Cloudflare Worker: project storage API |
| `apps/web/cloudflare.config.ts` | deployment config for `cf` |
| `apps/web` | React UI |
| `tests/repo` | repository rules as tests (`npm run lint`) |

Design rule: the decoded protobuf message is the model. Nothing is mapped into a second shape, so nothing can be lost; `npm test` proves byte-identical round trips on every fixture.
