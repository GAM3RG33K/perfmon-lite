# perfmon-lite Public Beta Release Plan

> **Status:** In Progress
> **Created:** 2026-05-21
> **Last Updated:** 2026-05-28
> **Target:** v1.0.0 stable release

---

## Progress Summary

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Externalize Hardcoded Configs | ✅ Done |
| 2 | Git History Rewrite | ⏳ Not Started |
| 3 | Release Channel Infrastructure | 🔄 Partial (--channel flag implemented) |
| 4 | Anonymous Telemetry | ⏳ Not Started |
| 5 | Contribution Infrastructure | ✅ Done |
| 6 | Platform Portability | ⏳ Not Started (optional) |

---

## Phase 1: Externalize Hardcoded Configs (Foundation) ✅ Done

*Everything else depends on this. Cannot have channels, telemetry, or portability without it.*

### 1.1 Create `internal/config/config.go`

Central config struct with env var + build-time ldflags support.

**Fields:**

| Field | Env Var | ldflags | Default |
|-------|---------|---------|---------|
| `RepoOwner` | `PERFMON_REPO_OWNER` | `-X ...repoOwner` | `GAM3RG33K` |
| `RepoName` | `PERFMON_REPO_NAME` | `-X ...repoName` | `perfmon-lite` |
| `BaseURL` | `PERFMON_BASE_URL` | `-X ...baseURL` | `https://perfmon.harshjoshi.dev` |
| `InstallURL` | `PERFMON_INSTALL_URL` | `-X ...installURL` | `https://get.perfmon.harshjoshi.dev` |
| `SchemaURL` | `PERFMON_SCHEMA_URL` | `-X ...schemaURL` | `{BaseURL}/schemas/export-v1.json` |
| `DefaultChannel` | `PERFMON_DEFAULT_CHANNEL` | `-X ...defaultChannel` | `dev` |
| `TelemetryURL` | `PERFMON_TELEMETRY_URL` | `-X ...telemetryURL` | _(empty = disabled)_ |

**Design rules:**
- All values have sensible defaults so the tool works out-of-the-box
- Every value is overridable at runtime via env var
- Every value is overridable at build time via ldflags (for forkers)
- No hardcoded URLs anywhere in the codebase after this phase

### 1.2 Replace all hardcoded values

| Priority | File(s) | What to change |
|----------|---------|----------------|
| CRITICAL | `cmd/perfmon/main.go:666,712` | GitHub API + download URLs → `config.GitHubAPIURL()`, `config.DownloadURL()` |
| CRITICAL | `cmd/perfmon/main.go:649-650` | Install URLs in uninstall help → `config.InstallURL` |
| CRITICAL | `scripts/install.sh`, `install.ps1` | `REPO` var → read from env with build-time default |
| CRITICAL | `scripts/update.sh`, `update.ps1` | Same pattern |
| CRITICAL | `scripts/worker.js` | All 6 raw.githubusercontent.com URLs → configurable via env |
| HIGH | `internal/export/types.go:62` | Schema URI → `config.SchemaURL` |
| HIGH | `internal/export/html.go:242`, `markdown.go:100` | Branding links → `config.BaseURL` |
| HIGH | `.goreleaser.yml` | owner/name → `${GORELEASER_OWNER}`, `${GORELEASER_NAME}` env vars |
| MEDIUM | `scripts/uninstall.sh`, `uninstall.ps1` | Reinstall URLs → `config.InstallURL` |
| MEDIUM | `internal/tui/model.go` | Hardcoded `"1.0.0"` fallback → `config.Version` |

### 1.3 Add `--channel` flag to CLI

```
perfmon --channel dev      # checks all releases (default)
perfmon --channel beta     # checks beta + stable releases
perfmon --channel stable   # checks only stable releases
```

**Update check logic:**
- `dev` → `GET /repos/{owner}/{repo}/releases?per_page=1` (includes prereleases)
- `beta` → `GET /repos/{owner}/{repo}/releases?per_page=1` + filter out `dev` prereleases
- `stable` → `GET /repos/{owner}/{repo}/releases/latest` (stable only)

---

## Phase 2: Git History Rewrite (Clean Slate) ⏳ Not Started

*Must happen before public beta. All prior commits are rewritten.*

### 2.1 Scrub hardcoded values from history

Using `git filter-repo`:
- Replace hardcoded `GAM3RG33K/perfmon-lite` in non-import contexts with a placeholder token
- Remove any accidental credentials from full git history
- **Go import paths** (`github.com/GAM3RG33K/perfmon-lite/...`) stay as-is — they are tied to `go.mod` and changing them would break every import. Forkers can change `go.mod` themselves; this is a standard Go pattern and not a barrier to forking.

### 2.2 Reset version to `1.0.0-dev`

- `VERSION` → `1.0.0-dev`
- Delete all existing tags (`v0.0.1` through `v0.0.12`)
- Delete all existing GitHub releases
- Force-push rewritten history to `origin main`

### 2.3 Tag progression plan

```
v1.0.0-dev     → initial public dev release (after Phase 1-2 cleanup)
v1.0.0-beta    → after Phase 3-5 complete
v1.0.0         → stable release (after community contribution flow is ready)
```

---

## Phase 3: Release Channel Infrastructure 🔄 Partial

*Depends on Phase 1 (config externalization)*

### 3.1 GoReleaser channel support

- `.goreleaser.yml`: Set `prerelease: auto`
  - Tags containing `-dev` or `-beta` → marked as prerelease on GitHub
  - Tags without suffix (e.g., `v1.0.0`) → marked as stable release
- Tag naming convention:
  - `v1.0.0-dev.1`, `v1.0.0-dev.2` → dev releases
  - `v1.0.0-beta.1`, `v1.0.0-beta.2` → beta releases
  - `v1.0.0` → stable release

### 3.2 CI workflow channel awareness

```yaml
# .github/workflows/ci.yml
on:
  push:
    tags:
      - 'v*-dev*'    # → dev release
      - 'v*-beta*'   # → beta release
      - 'v*'         # → stable release (no suffix)
```

- The `release` job uses `prerelease: auto` so GoReleaser handles the distinction
- Install scripts respect channel: `curl -sfL https://get.perfmon.harshjoshi.dev?channel=dev`

### 3.3 Default channel is `dev`

- `--channel` defaults to `dev` so early adopters get the latest builds
- Users can switch to `stable` for production use: `perfmon --channel stable`
- The default can be changed at build time via ldflags for forkers

---

## Phase 4: Anonymous Telemetry (Opt-in, Privacy-First) ⏳ Not Started

*Depends on Phase 1 (config for telemetry endpoint)*

### 4.1 Telemetry backend: PostHog (self-hosted, open-source)

- **Why PostHog:** Open-source (Apache 2.0), self-hostable, free tier available, privacy-respecting
- **Alternative:** Simple custom HTTP endpoint that writes to a flat file / SQLite
- **Decision:** Start with a simple custom endpoint (zero dependency, full control). Migrate to PostHog if scale demands it.

### 4.2 What to collect (anonymous, no PII)

| Metric | How | Frequency |
|--------|-----|-----------|
| Install count | POST to telemetry endpoint on first run | Once per installation |
| Daily active users | Heartbeat on TUI launch | Once per day per user |
| Platform breakdown | `runtime.GOOS` + `runtime.GOARCH` | With install/heartbeat |
| Version distribution | `version` string | With install/heartbeat |
| Channel usage | `--channel` flag value | With install/heartbeat |

**NOT collected:**
- Package names, PIDs, or app names being monitored
- File paths, usernames, hostnames, or any identifiable data
- Log content, crash stack traces, or telemetry data

### 4.3 Implementation

- `internal/telemetry/telemetry.go` — non-blocking, best-effort, 3s timeout
- Opt-out: `PERFMON_NO_TELEMETRY=1` env var or `--no-telemetry` flag
- Local file: `~/.perfmon/telemetry_id` (UUID v4, generated once on first run)
- Endpoint: configurable via `PERFMON_TELEMETRY_URL` (empty = disabled by default)
- All HTTP calls use `http.Client{Timeout: 3s}` — never blocks the TUI

### 4.4 GitHub stars/forks tracking

- GitHub Actions cron job (daily at 00:00 UTC)
- Calls `GET /repos/{owner}/{repo}` → extracts `stargazers_count`, `forks_count`
- Stores in a simple JSON file committed to a `stats/` branch or pushed to telemetry endpoint
- Displayed on the web dashboard (not in CLI)

---

## Phase 5: Contribution Infrastructure ✅ Done

*Required for stable release*

### 5.1 GitHub templates

| File | Purpose |
|------|---------|
| `.github/ISSUE_TEMPLATE/bug_report.md` | Structured bug report with environment, steps, expected/actual |
| `.github/ISSUE_TEMPLATE/feature_request.md` | Feature request with use case, proposed solution |
| `.github/PULL_REQUEST_TEMPLATE.md` | PR checklist: tests, docs, changelog, breaking changes |
| `.github/CONTRIBUTING.md` | How to contribute: setup, coding standards, PR process |
| `.github/CODEOWNERS` | Requires maintainer review for `*.go`, `*.yml`, `scripts/` |

### 5.2 CI quality gates

| Check | Tool | Threshold |
|-------|------|-----------|
| Linting | `golangci-lint` | Zero warnings |
| Formatting | `gofmt -l` | Zero unformatted files |
| Tests | `go test -race` | All pass |
| Coverage | `go test -cover` | > 70% (fail if below) |
| Vet | `go vet` | Zero issues |

### 5.3 PR format requirements

- Title: conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`)
- Body: description, related issue link, testing notes
- Must include tests for new functionality
- Must pass all CI checks before merge

---

## Phase 6: Platform Portability (Optional) ⏳ Not Started

*Can be done post-stable. Low priority.*

### 6.1 Abstract CI provider

- Keep `.github/workflows/ci.yml` as the reference implementation
- Add `.gitlab-ci.yml` and `azure-pipelines.yml` as equivalents
- Shared config via `.perfmon-ci.env`:
  ```
  REPO_OWNER=GAM3RG33K
  REPO_NAME=perfmon-lite
  GO_VERSION=1.26
  ```

### 6.2 Abstract release upload

- Current: `gh release upload` (GitHub-specific)
- Add `scripts/publish.sh` that detects platform via env var:
  - `PERFMON_PLATFORM=github` → uses `gh release upload`
  - `PERFMON_PLATFORM=gitlab` → uses GitLab Releases API
  - `PERFMON_PLATFORM=bitbucket` → uses Bitbucket Downloads API

### 6.3 Go module path

- Keep GitHub as canonical source
- Mirror to GitLab/Bitbucket as read-only replicas
- Go import paths are baked into every file — changing requires full rewrite
- Forkers can change `go.mod` module path and run `go mod tidy` — this is standard Go practice

---

## Execution Timeline

```
Week 1:  Phase 1 (config externalization)
         Phase 2 (git rewrite + version reset to 1.0.0-dev)
Week 2:  Phase 3 (release channels + CI tag awareness)
         Phase 4 (anonymous telemetry)
Week 3:  Phase 5 (contribution infrastructure + CI quality gates)
         Tag v1.0.0-beta
Week 4:  Community testing, bug fixes
         Tag v1.0.0 (stable)
Later:   Phase 6 (platform portability) — optional
```

---

## Decisions Log

| # | Decision | Rationale | Date |
|---|----------|-----------|------|
| 1 | Telemetry: simple custom endpoint first, PostHog later | Zero dependency, full control, privacy-first | 2026-05-21 |
| 2 | Go module path: keep `github.com/GAM3RG33K/perfmon-lite` | Standard Go practice, forkers can change go.mod themselves | 2026-05-21 |
| 3 | Default channel: `dev` | Early adopters get latest builds; users can opt into `stable` | 2026-05-21 |
| 4 | Tag-based channel routing: `v*-dev*` → dev, `v*-beta*` → beta, `v*` → stable | Automatic, no manual configuration needed | 2026-05-21 |
