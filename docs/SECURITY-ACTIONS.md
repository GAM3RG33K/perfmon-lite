# Security Actions — Quick Reference

> **Purpose:** Immediate actions to secure the repository
> **Priority:** Execute in order listed
> **Time Required:** ~30 minutes

---

## Priority 1: Critical (Do Immediately)

### ☑ 1.1 Disable Fork PR Workflow Runs

**Status:** ✅ **COMPLETE** - Fork PR workflows disabled

**Location:** Repository Settings → Actions → General → "Pull requests from forked repositories"

**Action:** Unchecked "Run workflows from fork pull requests"

**Why:** Prevents malicious fork PRs from running workflows with access to secrets

---

### ☑ 1.2 Set Default Workflow Permissions to Read-Only

**Status:** ✅ **COMPLETE** - Default permissions set to read-only

**Location:** Repository Settings → Actions → General → "Workflow permissions"

**Action:** Selected "Read repository contents and packages permissions"

**Why:** Ensures workflows start with minimal permissions

---

### ☑ 1.3 Pin `gitleaks/gitleaks-action` to SHA

**Status:** ✅ **COMPLETE** - Pinned to `ff98106e4c7b2bc287b24eaf42907196329070c7` (v2.3.9)

**File:** `.github/workflows/ci.yml`

**Why:** Prevents tag-based attacks on unpinned actions

---

## Priority 2: High (Do Today)

### ☑ 2.1 Enable Branch Protection for `main`

**Status:** ✅ **COMPLETE** - Branch protection enabled

**Location:** Repository Settings → Branches → Add branch protection rule

**Configuration:**
- Branch name pattern: `main`
- ✅ Require a pull request before merging
- ✅ Require approvals: 1
- ✅ Dismiss stale pull request approvals when new commits are pushed
- ✅ Require status checks to pass before merging
- ✅ Require branches to be up to date before merging
- ✅ Add required status checks: `Build & Test`, `Cross-platform Build`
- ✅ Require conversation resolution before merging
- ✅ Include administrators
- ❌ Allow force pushes: Disabled
- ❌ Allow deletions: Disabled

**Why:** Prevents direct pushes to `main` and requires code review

---

### ☑ 2.2 Enable Tag Protection for `v*`

**Status:** ✅ **COMPLETE** - Tag protection enabled

**Location:** Repository Settings → Branches → Add branch protection rule

**Configuration:**
- Branch name pattern: `v*`
- ✅ Require a pull request before merging
- ✅ Require approvals: 1
- ✅ Dismiss stale pull request approvals when new commits are pushed
- ✅ Require status checks to pass before merging
- ✅ Add required status checks: `Build & Test`, `Cross-platform Build`
- ✅ Require conversation resolution before merging
- ✅ Include administrators
- ❌ Allow force pushes: Disabled
- ❌ Allow deletions: Disabled

**Why:** Prevents attackers from pushing malicious tags to trigger releases

---

## Priority 3: Medium (Do This Week)

### ☑ 3.1 Create GitHub Environment for Releases

**Status:** ✅ **COMPLETE** - Added `environment: production` to release job

**Location:** Repository Settings → Environments → New environment

**Configuration:**
- Name: `production`
- ✅ Required reviewers: Add yourself
- ✅ Wait timer: 5 minutes
- ✅ Deployment branches: Selected branches → `main`, `v*`

**File Update:** Added `environment: production` to release job in `.github/workflows/ci.yml`

**Why:** Adds manual approval step before releases

---

### ☑ 3.2 Add CODEOWNERS File

**Status:** ✅ **COMPLETE** - Updated `.github/CODEOWNERS` with security documentation rule

**File:** `.github/CODEOWNERS`

**Changes:**
- Added `docs/SECURITY-*.md @GAM3RG33K` rule
- Ensures security documentation gets proper review

**Why:** Automatically assigns you as reviewer for all PRs

---

### ☑ 3.3 Add Path Restrictions to Workflow

**Status:** ✅ **COMPLETE** - Added `paths-ignore` to workflow triggers

**File:** `.github/workflows/ci.yml`

**Changes:**
- Added `paths-ignore` to both `push` and `pull_request` triggers
- Excludes: `docs/**`, `*.md`, `LICENSE`, `.github/CODEOWNERS`

**Why:** Prevents unnecessary workflow runs on documentation changes

---

## Priority 4: Low (Do This Month)

### ☑ 4.1 Enable Code Scanning

**Status:** ✅ **COMPLETE** - Code scanning enabled

**Location:** Repository Security → Set up code scanning → GitHub Actions → Enable CodeQL

**Why:** Detects security vulnerabilities in code

---

### ☑ 4.2 Enable Secret Scanning with Push Protection

**Status:** ✅ **COMPLETE** - Secret scanning with push protection enabled

**Location:** Repository Settings → Security → Secret scanning → Configure

**Action:**
- ✅ Enabled "Secret scanning"
- ✅ Enabled "Push protection"
- Saved

**Why:** Prevents secrets from being committed to repository

---

### ☑ 4.3 Enable Dependabot

**Status:** ✅ **COMPLETE** - Dependabot enabled

**Location:** Repository Settings → Code security and analysis

**Action:**
- ✅ Enabled "Dependabot alerts"
- ✅ Enabled "Dependabot security updates"
- Saved

**Why:** Automatically detects and updates vulnerable dependencies

---

### ☑ 4.4 Enable Workflow Notifications

**Status:** ✅ **COMPLETE** - Workflow notifications enabled

**Location:** Repository → Watch → Custom → GitHub Actions workflows

**Action:**
- ✅ Selected "All Activity"
- ✅ Enabled "GitHub Actions workflows"
- Applied

**Why:** Get notified of all workflow runs

---

## Verification Steps

After completing all actions, verify:

| Check | Method | Expected Result | Status |
|-------|--------|-----------------|--------|
| Fork PR workflows disabled | Create test fork, submit PR | Workflow doesn't run | ✅ Complete |
| Branch protection enabled | Try direct push to `main` | Push is rejected | ✅ Complete |
| Tag protection enabled | Try creating tag directly | Tag creation is rejected | ✅ Complete |
| All actions pinned to SHA | Review `ci.yml` | All `uses:` have full SHA | ✅ Complete |
| Environment configured | Trigger release | Approval required | ✅ Complete |
| PR reviews required | Create test PR | Merge blocked without approval | ✅ Complete |
| Code scanning enabled | Check Security tab | CodeQL analysis running | ✅ Complete |
| Secret scanning enabled | Check Settings → Security | Push protection active | ✅ Complete |
| Dependabot enabled | Check Settings → Code security | Alerts enabled | ✅ Complete |
| Workflow notifications enabled | Check Watch settings | All activity notifications | ✅ Complete |

---

## Emergency Contacts

- **GitHub Support:** `https://support.github.com`
- **Security Incident:** Report at `https://github.com/contact/report-abuse`
- **Repository Owner:** @GAM3RG33K

---

**Last Updated:** 2026-05-28
**Status:** ✅ **ALL SECURITY HARDENING COMPLETE**
