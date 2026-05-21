package config

import (
	"os"
	"testing"
)

func TestDefaults(t *testing.T) {
	if got := RepoOwner(); got != "GAM3RG33K" {
		t.Errorf("RepoOwner() = %q, want GAM3RG33K", got)
	}
	if got := RepoName(); got != "perfmon-lite" {
		t.Errorf("RepoName() = %q, want perfmon-lite", got)
	}
	if got := BaseURL(); got != "https://perfmon.qzz.io" {
		t.Errorf("BaseURL() = %q", got)
	}
	if got := InstallURL(); got != "https://get.perfmon.qzz.io" {
		t.Errorf("InstallURL() = %q", got)
	}
	if got := SchemaURL(); got != "https://perfmon.qzz.io/schemas/export-v1.json" {
		t.Errorf("SchemaURL() = %q", got)
	}
	if got := DefaultChannel(); got != "dev" {
		t.Errorf("DefaultChannel() = %q, want dev", got)
	}
	if got := TelemetryURL(); got != "" {
		t.Errorf("TelemetryURL() = %q, want empty", got)
	}
}

func TestEnvOverride(t *testing.T) {
	os.Setenv("PERFMON_REPO_OWNER", "test-owner")
	os.Setenv("PERFMON_REPO_NAME", "test-repo")
	os.Setenv("PERFMON_BASE_URL", "https://test.example.com")
	os.Setenv("PERFMON_DEFAULT_CHANNEL", "stable")
	defer func() {
		os.Unsetenv("PERFMON_REPO_OWNER")
		os.Unsetenv("PERFMON_REPO_NAME")
		os.Unsetenv("PERFMON_BASE_URL")
		os.Unsetenv("PERFMON_DEFAULT_CHANNEL")
	}()

	if got := RepoOwner(); got != "test-owner" {
		t.Errorf("RepoOwner() = %q, want test-owner", got)
	}
	if got := RepoName(); got != "test-repo" {
		t.Errorf("RepoName() = %q, want test-repo", got)
	}
	if got := BaseURL(); got != "https://test.example.com" {
		t.Errorf("BaseURL() = %q", got)
	}
	if got := DefaultChannel(); got != "stable" {
		t.Errorf("DefaultChannel() = %q, want stable", got)
	}
}

func TestGitHubAPIURL(t *testing.T) {
	os.Setenv("PERFMON_REPO_OWNER", "owner1")
	os.Setenv("PERFMON_REPO_NAME", "repo1")
	defer func() {
		os.Unsetenv("PERFMON_REPO_OWNER")
		os.Unsetenv("PERFMON_REPO_NAME")
	}()

	expected := "https://api.github.com/repos/owner1/repo1"
	if got := GitHubAPIURL(); got != expected {
		t.Errorf("GitHubAPIURL() = %q, want %q", got, expected)
	}
}

func TestDownloadURL(t *testing.T) {
	os.Setenv("PERFMON_REPO_OWNER", "o")
	os.Setenv("PERFMON_REPO_NAME", "r")
	defer func() {
		os.Unsetenv("PERFMON_REPO_OWNER")
		os.Unsetenv("PERFMON_REPO_NAME")
	}()

	expected := "https://github.com/o/r/releases/download/v1.0.0/asset.tar.gz"
	if got := DownloadURL("v1.0.0", "asset.tar.gz"); got != expected {
		t.Errorf("DownloadURL() = %q, want %q", got, expected)
	}
}

func TestEnvVarPriority(t *testing.T) {
	os.Setenv("PERFMON_BASE_URL", "https://env.example.com")
	defer os.Unsetenv("PERFMON_BASE_URL")

	// env var should override default
	if got := BaseURL(); got != "https://env.example.com" {
		t.Errorf("BaseURL() = %q, want env value", got)
	}
}
