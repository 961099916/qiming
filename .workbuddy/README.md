# WorkBuddy

WorkBuddy has no separate Trellis `--workbuddy` init flag.

**Single source of truth** (shared with CodeBuddy):

- `.codebuddy/` — IDE agents, commands, hooks, settings, skills
- root [`AGENTS.md`](../AGENTS.md)
- shared [`.agents/skills/`](../.agents/skills/)

Do not copy or symlink skill trees into this directory; keep one SSOT under `.codebuddy/` + `.agents/skills/`.
