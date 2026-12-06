# AMR Studio v5

`npm run map` prints an overview of the repo generated from the code (start there). `npm test` · `npm run lint` · `npm run typecheck` (CI runs all three; lint = rules in `tests/repo/`).

- `fixtures/*.cmodel` are real vendor files and the ground truth. When a doc, a rule or your assumption disagrees with them, they win: pin the real behaviour with a test.
- Never invent a parameter value, type, default or relationship, and never derive one from a module's name. Missing stays missing (or is reported); it is not guessed.
- All model logic lives in `packages/core` (read through `model/view.ts`, change through `model/edit.ts` / `model/batch.ts`). The CLI, MCP server, Worker and web UI stay thin.
- A mistake that can recur becomes a test or a rule in `tests/repo/`, not a sentence here.
