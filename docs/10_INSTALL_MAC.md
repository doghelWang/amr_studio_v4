# Install AMR Studio MCP on the Mac

Version 5.1.0 · file `amr-studio.mcpb` (1.0 MB)

## Claude Desktop (recommended)

1. Double-click `amr-studio.mcpb`, or drag it into the Claude Desktop window, or **Settings → Extensions → Advanced settings → Install Extension…**.
2. Review and confirm the install. Set **Workspace folder** (default `~/AMRStudio`).
3. Start a new chat and ask: *"List the AMR Studio reference models."* — Claude should call `list_references` and report 5 models.

Node.js is included with Claude Desktop; nothing else is needed.

## Claude Code (terminal)

Claude Code runs the same server from an unpacked copy (needs Node 20+ on the Mac):

```
mkdir -p ~/AMRStudio/server
npx @anthropic-ai/mcpb unpack ~/Downloads/amr-studio.mcpb ~/AMRStudio/server/5.1.0
claude mcp add amr-studio -- node ~/AMRStudio/server/5.1.0/server/index.mjs --workspace ~/AMRStudio
claude mcp list
```

## From the repository (development)

```
cd ~/code/amr_studio_v5 && git pull && npm install
npm run mcp -- --workspace ~/AMRStudio     # stdio server, for a client config
npm run mcpb                                # rebuild dist/amr-studio.mcpb
```

## Workspace

```
~/AMRStudio/
  models/<name>/<name>.cmodel     current revision (open this in the vendor tool)
  models/<name>/spec.yaml         how it was built
  models/<name>/report.md         modules, buses, functions, findings, values to confirm
  models/<name>/history/          every revision + journal.jsonl
  references/                     add your own vendor .cmodel files here: they become the module library
```

The bundle ships five reference models (the sample vehicles from this project: diff-2lidar, modelset, modelset-wide, mq-q3, mq-q3-actuator). They are your own files; if you share the `.mcpb` with others, rebuild it with `node scripts/build-mcpb.mjs --no-references`.

## A first conversation

> *"Make a new AMR like mq-q3 but with only the front lidar, the lidar 10 mm further forward, and a front e-stop. Call it Q3-LITE."*

Claude will: search references, write a spec (base `mq-q3`, cleared), run `check_spec`, show you the plan and every value it assumed, build after you confirm, validate, and save. Ask *"open it in AMR Studio"* to see it in the web UI (served locally at `http://127.0.0.1:4280`).

## Troubleshooting

| Symptom | Check |
|---|---|
| Claude does not see the tools | Settings → Extensions: AMR Studio enabled; restart Claude Desktop |
| `open_in_studio` address does not load | It listens on 127.0.0.1 only, ports 4280–4299; open it on the same Mac |
| A model built here is rejected by the vendor tool | Send me the file and the message; use `diff_models` against a vendor-saved file to locate the difference |
