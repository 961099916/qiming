# Git workflow (SSOT)

This repository uses **GitHub Flow** on a personal GitHub remote. Do **not** apply local Gitee / GitFlow (`develop` + long-lived release trains).

**Normative branch naming:** [Conventional Branch 1.1.0](https://conventionalbranch.org/), [llms.txt](https://conventionalbranch.org/llms.txt), [spec.json](https://conventionalbranch.org/spec.json).

## Trunk

- Default trunk is **`main` only**.
- There is **no `master` branch** on this remote; do not create one.
- Spec trunk names `master` / `develop` are ignored here except as forbidden long-lived branches.

## Flow (mandatory)

1. Start from up-to-date `main`.
2. Create a **short-lived** branch named per Conventional Branch (below).
3. Commit with **Conventional Commits** aligned to the branch purpose.
4. Open a PR into `main`.
5. Wait for CI (and required reviews) to pass.
6. Merge the PR, then **delete** the branch.

No direct pushes of feature work to `main` unless the change is an emergency hotfix agreed by the owner.

## Branch naming

Form: `<type>/<description>`

### Types (purpose)

Prefer these purpose prefixes:

| Prefer | Alias / also allowed |
|--------|----------------------|
| `feat/` | `feature/` |
| `fix/` | `bugfix/` |
| `chore/` | — |
| `hotfix/` | — |
| `release/` | — |

### Optional AI source prefix

When the branch is opened primarily by an agent, you **may** use an AI source prefix instead of a purpose prefix: `cursor/`, `claude/`, `codex/`, `copilot/`, or vendor-neutral `ai/`. Prefer purpose prefixes (`feat/` / `fix/` / `chore/`) for human-readable intent; AI may use `cursor/...` for origin tracking.

Examples:

- `chore/trellis-multi-ide-git-workflow`
- `feat/issue-123-echo-tool`
- `cursor/chore-trellis-git-workflow`

### Description rules

- Lowercase kebab-case: `a-z`, `0-9`, `-` only (`.` allowed for versions, e.g. `release/v1.2.0`).
- No spaces, underscores, or consecutive/leading/trailing separators.
- With an issue: `feat/issue-123-short-slug`.
- **Forbidden:** the substring `worktree` anywhere in the branch name (Orca / local worktrees must not leak into remote branch names).

Authoritative validator (from the spec):

```text
^(?:main|master|develop|(?:feature|feat|bugfix|fix|hotfix|release|chore|ai|copilot|cursor|claude|codex)/[a-z0-9]+(?:\.[a-z0-9]+)*(?:-[a-z0-9]+(?:\.[a-z0-9]+)*)*)$
```

(This repo still forbids creating trunk names other than `main`, and additionally forbids `worktree` in the name.)

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/):

- Align the commit `type` with the branch purpose (`feat`, `fix`, `chore`, `docs`, etc.).
- Imperative mood, concise subject; body optional for non-trivial why.

Examples: `chore: add conventional branch workflow docs`, `feat: wire example-echo invoke`.

## AI agents (mandatory)

Before creating a branch or opening a PR, agents **must** follow this document. Short mandatory clauses also live in root `AGENTS.md`. Trellis guide pointer: [`.trellis/spec/guides/git-workflow.md`](../.trellis/spec/guides/git-workflow.md).
