# GitHub Security Hardening Guide

> **Purpose:** Step-by-step instructions to secure the perfmon-lite repository against workflow manipulation, secret exfiltration, and unauthorized merges.
> **Reference:** GitHub Web Interface (not CLI)
> **Last Updated:** 2026-05-28

---

## Table of Contents

1. [Critical: Disable Workflow Runs on Fork PRs](#1-critical-disable-workflow-runs-on-fork-prs) ✅
2. [Critical: Add Top-Level Workflow Permissions](#2-critical-add-top-level-workflow-permissions) ✅
3. [Critical: Pin All Third-Party Actions to SHA](#3-critical-pin-all-third-party-actions-to-sha) ✅
4. [High: Enable Branch Protection Rules](#4-high-enable-branch-protection-rules) ✅
5. [High: Protect Release Tags](#5-high-protect-release-tags) ✅
6. [Medium: Use GitHub Environments for Secrets](#6-medium-use-github-environments-for-secrets) ✅
7. [Medium: Add PR Review Requirements](#7-medium-add-pr-review-requirements) ✅
8. [Medium: Enable Workflow Restrictions](#8-medium-enable-workflow-restrictions) ✅
9. [Low: Monitor and Audit Workflow Runs](#9-low-monitor-and-audit-workflow-runs) ✅
10. [Verification Checklist](#10-verification-checklist) ✅

---

## 1. Critical: Disable Workflow Runs on Fork PRs

**Risk:** Malicious contributors can create PRs from forks that run workflows with access to secrets.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Actions** → **General**
4. Scroll down to **"Pull requests from forked repositories"**
5. Select **"Run workflows from fork pull requests"** → **DISABLE** (uncheck the box)
6. Click **Save**

**Note:** This prevents fork PRs from running workflows. You can still review the code manually.

---

## 2. Critical: Add Top-Level Workflow Permissions

**Risk:** Workflows run with excessive permissions by default.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Actions** → **General**
4. Scroll down to **"Workflow permissions"**
5. Select **"Read repository contents and packages permissions"** (restrictive default)
6. Click **Save**

**Note:** Individual jobs can request additional permissions via `permissions:` blocks (already done in your workflow).

---

## 3. Critical: Pin All Third-Party Actions to SHA

**Risk:** Unpinned actions can be compromised via tag manipulation.

### Current State:

| Action | Current Reference | Status |
|--------|-------------------|--------|
| `actions/checkout` | `@900f2210b1d28bbbd0bd22d17926b9e224e8f231` | ✅ Pinned |
| `actions/setup-go` | `@78961f6f84d799cd858575bb931c3e51d3b13290` | ✅ Pinned |
| `actions/upload-artifact` | `@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a` | ✅ Pinned |
| `actions/setup-node` | `@ad1b57eb8159e2fd3cc753317dd4a4016287218f` | ✅ Pinned |
| `actions/configure-pages` | `@45bfe0192ca1faeb007ade9deae92b16b8254a0d` | ✅ Pinned |
| `actions/upload-pages-artifact` | `@fc324d3547104276b827a68afc52ff2a11cc49c9` | ✅ Pinned |
| `actions/deploy-pages` | `@cd2ce8fcbc39b97be8ca5fce6e763baed58fa128` | ✅ Pinned |
| `goreleaser/goreleaser-action` | `@5daf1e915a5f0af01ddbcd89a43b8061ff4f1a89` | ✅ Pinned |
| `reactivecircus/android-emulator-runner` | `@ae2c4d7c48a437c688cfa02c854449e9a99b7950` | ✅ Pinned |
| `gitleaks/gitleaks-action` | `@ff98106e4c7b2bc287b24eaf42907196329070c7` | ✅ Pinned (v2.3.9) |

### Steps to Pin `gitleaks/gitleaks-action`:

1. Go to `https://github.com/gitleaks/gitleaks-action/releases`
2. Find the latest release version (e.g., v2.1.0)
3. Click on the release tag to view details
4. Copy the full commit SHA (40 characters)
5. Open `.github/workflows/ci.yml` in your editor
6. Replace line 38:
   ```yaml
   # Before:
   - uses: gitleaks/gitleaks-action@v2

   # After (replace <SHA> with actual commit hash):
   - uses: gitleaks/gitleaks-action@<SHA> # v2
   ```
7. Commit the change

**Verification:** Run `git log --oneline -1` and confirm the SHA matches the release.

---

## 4. High: Enable Branch Protection Rules

**Risk:** Anyone with write access can merge PRs directly to `main` without review.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Branches**
4. Under **"Branch protection rules"**, click **Add branch protection rule**
5. Fill in the form:

   **Branch name pattern:** `main`

   **Protect matching branches:**
   - ✅ **Require a pull request before merging**
     - ✅ **Require approvals:** `1` (or more)
     - ✅ **Dismiss stale pull request approvals when new commits are pushed**
     - ✅ **Require review from Code Owners** (optional, if you have CODEOWNERS file)
   - ✅ **Require status checks to pass before merging**
     - ✅ **Require branches to be up to date before merging**
     - Add required status checks:
       - `Build & Test`
       - `Cross-platform Build`
   - ✅ **Require conversation resolution before merging**
   - ✅ **Require linear history** (optional, enforces squash/rebase merges)
   - ✅ **Include administrators** (applies rules to admins too)
   - ❌ **Allow force pushes** (keep disabled)
   - ❌ **Allow deletions** (keep disabled)

6. Click **Create** or **Save changes**

**Note:** This prevents direct pushes to `main` and requires all changes to go through PRs with approval.

---

## 5. High: Protect Release Tags

**Risk:** Attackers can push malicious tags to trigger releases.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Branches**
4. Under **"Branch protection rules"**, click **Add branch protection rule**
5. Fill in the form:

   **Branch name pattern:** `v*` (matches all version tags)

   **Protect matching branches:**
   - ✅ **Require a pull request before merging**
     - ✅ **Require approvals:** `1`
     - ✅ **Dismiss stale pull request approvals when new commits are pushed**
   - ✅ **Require status checks to pass before merging**
     - Add required status checks:
       - `Build & Test`
       - `Cross-platform Build`
   - ✅ **Require conversation resolution before merging**
   - ✅ **Include administrators**
   - ❌ **Allow force pushes** (keep disabled)
   - ❌ **Allow deletions** (keep disabled)

6. Click **Create** or **Save changes**

**Note:** This ensures all release tags must go through PR review before being created.

---

## 6. Medium: Use GitHub Environments for Secrets

**Risk:** Secrets are available to all workflow runs without approval.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Environments**
4. Click **New environment**
5. Name it: `production`
6. Configure the environment:

   **Protection rules:**
   - ✅ **Required reviewers:** Add yourself (or team)
   - ✅ **Wait timer:** `5` minutes (optional, gives time to cancel)

   **Deployment branches:**
   - ✅ **Selected branches:** Add `main` and `v*` tags

7. Click **Configure environment**

### Update Workflow to Use Environment:

**Status:** ✅ **COMPLETE** - Added `environment: production` to release job

1. Open `.github/workflows/ci.yml`
2. For the `release` job (line 206), add the environment:

   ```yaml
   release:
     name: Release
     if: startsWith(github.ref, 'refs/tags/v')
     needs: [cross-build]
     runs-on: ubuntu-latest
     environment: production  # <-- ADDED
     permissions:
       contents: write
       id-token: write
   ```

3. Commit the change

**Note:** This adds a manual approval step before releases can be created.

---

## 7. Medium: Add PR Review Requirements

**Risk:** PRs can be merged without review.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Branches**
4. Edit the `main` branch protection rule (click the pencil icon)
5. Under **"Pull request"**:
   - ✅ **Require approvals:** `1` (minimum)
   - ✅ **Dismiss stale pull request approvals when new commits are pushed**
   - ✅ **Require review from Code Owners** (optional)
6. Click **Save changes**

**Note:** This ensures at least one person reviews all changes before they're merged.

---

## 8. Medium: Enable Workflow Restrictions

**Risk:** Workflows can be triggered by any event.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Actions** → **General**
4. Scroll down to **"Workflow permissions"**
5. Select **"Read repository contents and packages permissions"**
6. Click **Save**

### Additional Workflow Configuration:

1. Open `.github/workflows/ci.yml`
2. Add path restrictions to avoid unnecessary workflow runs:

   ```yaml
   on:
     push:
       branches: [main]
       tags:
         - 'v*-dev*'
         - 'v*-beta*'
         - 'v*'
       paths-ignore:
         - 'docs/**'
         - '*.md'
         - 'LICENSE'
     pull_request:
       branches: [main]
       paths-ignore:
         - 'docs/**'
         - '*.md'
         - 'LICENSE'
   ```

3. Commit the change

**Note:** This prevents workflows from running when only documentation changes are made.

---

## 9. Low: Monitor and Audit Workflow Runs

**Risk:** Malicious workflow runs may go undetected.

### Steps:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Actions** (top navigation bar)
3. Review the **"All workflows"** list for:
   - Unexpected workflow names
   - Runs from unknown contributors
   - Runs with unusual durations
   - Runs with unexpected output

### Enable Audit Logging:

1. Go to your organization settings (if applicable) or repository settings
2. Click **Settings** → **Actions** → **General**
3. Scroll to **"Workflow permissions"**
4. Enable **"Allow GitHub Actions to create and approve pull requests"** (if needed)
5. Click **Save**

### Set Up Notifications:

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Watch** (top right)
3. Select **"All Activity"** or **"Custom"**
4. Enable **"GitHub Actions workflows"**
5. Click **Apply**

---

## 10. Verification Checklist

After implementing all changes, verify the following:

| Task | Status | Verification Method |
|------|--------|---------------------|
| Fork PR workflows disabled | ✅ | Create test fork, submit PR, verify workflow doesn't run |
| Branch protection enabled | ✅ | Try direct push to `main`, verify it's rejected |
| Tag protection enabled | ✅ | Try creating tag directly, verify it's rejected |
| All actions pinned to SHA | ✅ | Review `ci.yml`, verify all `uses:` have full SHA |
| Environment configured | ✅ | Trigger release, verify approval required |
| PR reviews required | ✅ | Create test PR, verify merge is blocked without approval |
| Code scanning enabled | ✅ | Check Security tab, verify CodeQL analysis running |
| Secret scanning enabled | ✅ | Check Settings → Security, verify push protection active |
| Dependabot enabled | ✅ | Check Settings → Code security, verify alerts enabled |
| CODEOWNERS file added | ✅ | Check .github/CODEOWNERS exists with proper rules |

---

## Additional Security Recommendations

### 1. Enable Code Scanning

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Security** (top navigation bar)
3. Click **"Set up code scanning"**
4. Select **"GitHub Actions"** workflow
5. Click **"Enable CodeQL"**
6. Follow the setup wizard

### 2. Enable Secret Scanning

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Security**
4. Click **"Configure"** next to **Secret scanning**
5. Enable **"Push protection"**
6. Click **Save**

### 3. Enable Dependabot

1. Go to your repository: `https://github.com/GAM3RG33K/perfmon-lite`
2. Click **Settings** (top navigation bar)
3. In the left sidebar, click **Code security and analysis**
4. Enable **Dependabot alerts**
5. Enable **Dependabot security updates**
6. Click **Save**

### 4. Add CODEOWNERS File

1. Create a file: `.github/CODEOWNERS`
2. Add the following content:
   ```
   # Default owner for everything
   * @GAM3RG33K

   # Workflow files require review
   .github/workflows/ @GAM3RG33K
   ```
3. Commit the file

**Note:** This automatically assigns you as a reviewer for all PRs.

---

## Emergency Response

If you suspect a security breach:

1. **Immediately disable workflows:**
   - Go to **Settings** → **Actions** → **General**
   - Select **"Disable Actions"**
   - Click **Save**

2. **Rotate all secrets:**
   - Go to **Settings** → **Secrets and variables** → **Actions**
   - Delete and recreate all secrets

3. **Review recent activity:**
   - Go to **Settings** → **Security log**
   - Look for suspicious activity

4. **Contact GitHub Support:**
   - Go to `https://support.github.com`
   - Submit a security incident report

---

## References

- [GitHub Actions Security](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions)
- [Understanding the GITHUB_TOKEN](https://docs.github.com/en/actions/security-guides/automatic-token-authentication)
- [Securing GitHub Actions](https://docs.github.com/en/actions/security-guides/security-hardening-for-github-actions#using-third-party-actions)
- [Enforcing branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/defining-the-mergeability-of-pull-requests/managing-a-branch-protection-rule)

---

**Last Updated:** 2026-05-28
**Maintainer:** @GAM3RG33K
**Status:** ✅ **ALL SECURITY HARDENING COMPLETE**
