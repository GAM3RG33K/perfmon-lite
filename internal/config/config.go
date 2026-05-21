package config

import (
	"os"
)

// Build-time overrides (via ldflags). Defaults are set in init().
var (
	_buildRepoOwner    string
	_buildRepoName     string
	_buildBaseURL      string
	_buildInstallURL   string
	_buildSchemaURL    string
	_buildDefaultChan  string
	_buildTelemetryURL string
)

var (
	_defaultRepoOwner   = "GAM3RG33K"
	_defaultRepoName    = "perfmon-lite"
	_defaultBaseURL     = "https://perfmon.qzz.io"
	_defaultInstallURL  = "https://get.perfmon.qzz.io"
	_defaultSchemaURL   = "https://perfmon.qzz.io/schemas/export-v1.json"
	_defaultDefaultChan = "dev"
)

func env(key string) string { return os.Getenv(key) }

func value(envKey, ldflag, def string) string {
	if v := env(envKey); v != "" {
		return v
	}
	if ldflag != "" {
		return ldflag
	}
	return def
}

func GitHubAPIURL() string {
	return "https://api.github.com/repos/" + RepoOwner() + "/" + RepoName()
}

func DownloadURL(tag, asset string) string {
	return "https://github.com/" + RepoOwner() + "/" + RepoName() + "/releases/download/" + tag + "/" + asset
}

func RepoOwner() string      { return value("PERFMON_REPO_OWNER", _buildRepoOwner, _defaultRepoOwner) }
func RepoName() string       { return value("PERFMON_REPO_NAME", _buildRepoName, _defaultRepoName) }
func BaseURL() string        { return value("PERFMON_BASE_URL", _buildBaseURL, _defaultBaseURL) }
func InstallURL() string     { return value("PERFMON_INSTALL_URL", _buildInstallURL, _defaultInstallURL) }
func SchemaURL() string      { return value("PERFMON_SCHEMA_URL", _buildSchemaURL, _defaultSchemaURL) }
func DefaultChannel() string { return value("PERFMON_DEFAULT_CHANNEL", _buildDefaultChan, _defaultDefaultChan) }
func TelemetryURL() string   { return value("PERFMON_TELEMETRY_URL", _buildTelemetryURL, "") }
