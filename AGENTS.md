<!-- TRELLIS:START -->
# Trellis Instructions

These instructions are for AI assistants working in this project.

This project is managed by Trellis. The working knowledge you need lives under `.trellis/`:

- `.trellis/workflow.md` — development phases, when to create tasks, skill routing
- `.trellis/spec/` — package- and layer-scoped coding guidelines (read before writing code in a given layer)
- `.trellis/workspace/` — per-developer journals and session traces
- `.trellis/tasks/` — active and archived tasks (PRDs, research, jsonl context)

If a Trellis command is available on your platform (e.g. `/trellis:finish-work`, `/trellis:continue`), prefer it over manual steps. Not every platform exposes every command.

If you're using Codex or another agent-capable tool, additional project-scoped helpers may live in:
- `.agents/skills/` — reusable Trellis skills
- `.codex/agents/` — optional custom subagents

Managed by Trellis. Edits outside this block are preserved; edits inside may be overwritten by a future `trellis update`.

<!-- TRELLIS:END -->

# Project rules (preserved outside Trellis block)

## Git / branches (mandatory)

Follow [`docs/git-workflow.md`](./docs/git-workflow.md) (SSOT). Short form:

- GitHub Flow only: `main` → short-lived branch → PR → CI → merge → delete branch. Trunk is `main` only (no `master` / no GitFlow `develop`).
- Branch: `<type>/<description>` with types `feat|feature|fix|bugfix|hotfix|release|chore`, or optional AI prefix `cursor|claude|codex|copilot|ai`. Prefer `feat/` / `fix/` / `chore/`.
- Description: lowercase kebab `a-z0-9-.` only; with issue use `feat/issue-123-...`; never put `worktree` in a branch name.
- Commits: Conventional Commits aligned with branch purpose.
- Spec: https://conventionalbranch.org/ · https://conventionalbranch.org/llms.txt · https://conventionalbranch.org/spec.json

## WorkBuddy / CodeBuddy (same SSOT)

Trellis has no `--workbuddy` flag. **WorkBuddy** and **CodeBuddy** both consume:

- `.codebuddy/` (agents, commands, hooks, settings, skills)
- root `AGENTS.md` (and optional `CODEBUDDY.md` if added later)
- shared `.agents/skills/`
- optional thin pointer under `.workbuddy/` (see `.workbuddy/README.md`) — do **not** duplicate skills there

## Codex hooks (owner machine)

Project hooks live under `.codex/` (`hooks.json` + scripts). The **owner** must enable hooks in their global Codex config (do not edit this in-repo as a substitute):

1. Set `features.hooks = true` in `~/.codex/config.toml` (Codex 0.129+; older: `codex_hooks = true`).
2. Run `/hooks` once in Codex to approve the Trellis project hooks.

Without those steps, workflow breadcrumb / sub-agent context injection may not auto-run (agents retain a pull fallback). See also [`README.md`](./README.md#trellis--multi-ide).
