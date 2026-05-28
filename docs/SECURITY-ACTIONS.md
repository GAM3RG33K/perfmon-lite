# Security Actions — Quick Reference

> **Purpose:** Immediate actions to secure the repository
> **Priority:** Execute in order listed
> **Time Required:** ~30 minutes

---

## Priority 1: Critical (Do Immediately)

### ☐ 1.1 Disable Fork PR Workflow Runs

**Location:** Repository Settings → Actions → General → "Pull requests from forked repositories"

**Action:** Uncheck "Run workflows from fork pull requests"

**Why:** Prevents malicious fork PRs from running workflows with access to secrets

---

### ☐ 1.2 Set Default Workflow Permissions to Read-Only

**Location:** Repository Settings → Actions → General → "Workflow permissions"

**Action:** Select "Read repository contents and packages permissions"

**Why:** Ensures workflows start with minimal permissions

---

### ☑ 1.3 Pin `gitleaks/gitleaks-action` to SHA

**File:** `.github/workflows/ci.yml`

**Status:** ✅ **COMPLETE** - Pinned to `ff98106e4c7b2bc287b24eaf42907196329070c7` (v2.3.9)

**Why:** Prevents tag-based attacks on unpinned actions

---

## Priority 2: High (Do Today)

### ☐ 2.1 Enable Branch Protection for `main`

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

### ☐ 2.2 Enable Tag Protection for `v*`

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

### ☐ 4.1 Enable Code Scanning

**Location:** Repository Security → Set up code scanning → GitHub Actions → Enable CodeQL

**Why:** Detects security vulnerabilities in code

---

### ☐ 4.2 Enable Secret Scanning with Push Protection

**Location:** Repository Settings → Security → Secret scanning → Configure

**Action:**
- Enable "Secret scanning"
- Enable "Push protection"
- Save

**Why:** Prevents secrets from being committed to repository

---

### ☐ 4.3 Enable Dependabot

**Location:** Repository Settings → Code security and analysis

**Action:**
- Enable "Dependabot alerts"
- Enable "Dependabot security updates"
- Save

**Why:** Automatically detects and updates vulnerable dependencies

---

### ☐ 4.4 Enable Workflow Notifications

**Location:** Repository → Watch → Custom → GitHub Actions workflows

**Action:**
- Select "All Activity" or "Custom"
- Enable "GitHub Actions workflows"
- Apply

**Why:** Get notified of all workflow runs

---

## Verification Steps

After completing all actions, verify:

| Check | Method | Expected Result |
|-------|--------|-----------------|
| Fork PR workflows disabled | Create test fork, submit PR | Workflow doesn't run |
| Branch protection enabled | Try direct push to `main` | Push is rejected |
| Tag protection enabled | Try creating tag directly | Tag creation is rejected |
| All actions pinned to SHA | Review `ci.yml` | All `uses:` have full SHA |
| Environment configured | Trigger release | Approval required |
| PR reviews required | Create test PR | Merge blocked without approval |

---

## Emergency Contacts

- **GitHub Support:** `https://support.github.com`
- **Security Incident:** Report at `https://github.com/contact/report-abuse`
- **Repository Owner:** @GAM3RG33K

---

**Last Updated:** 2026-05-28
