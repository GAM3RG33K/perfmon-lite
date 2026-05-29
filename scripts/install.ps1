# perfmon — install.ps1
# Downloads a release binary for Windows and installs it.
# Supports stable, dev, and beta channels.
#
# Usage: iwr https://get.perfmon.harshjoshi.dev/windows -useb | iex
#   Dev:  iwr https://get.perfmon.harshjoshi.dev/windows -useb | PERFMON_CHANNEL=dev iex
#   or:   .\scripts\install.ps1 -Channel dev

param(
  [string]$InstallDir = "",
  [string]$Channel = ""
)

$Repo = if ($env:PERFMON_REPO) { $env:PERFMON_REPO } else { "GAM3RG33K/perfmon-lite" }
$BinName = "perfmon-tool.exe"

# Resolve channel: param > env var > default
if (-not $Channel) { $Channel = if ($env:PERFMON_CHANNEL) { $env:PERFMON_CHANNEL } else { "stable" } }
if (@("stable", "dev", "beta") -notcontains $Channel) {
  Write-Host "ERROR: invalid channel '$Channel' (use stable, dev, or beta)"
  exit 1
}

# ── Detect architecture ─────────────────────────────────────────────────
$Arch = $env:PROCESSOR_ARCHITECTURE
if ($Arch -eq "AMD64") { $GoArch = "amd64" }
elseif ($Arch -eq "ARM64") {
  Write-Host "  Windows on ARM detected — using x64 binary (via emulation)"
  $GoArch = "amd64"
}
else {
  Write-Host "ERROR: unsupported architecture: $Arch"
  exit 1
}

# ── Resolve install directory ──────────────────────────────────────────
if (-not $InstallDir) {
  $LocalDir = "$env:LOCALAPPDATA\perfmon"
  if (-not (Test-Path $LocalDir)) { New-Item -Type Directory -Force $LocalDir | Out-Null }
  $InstallDir = $LocalDir

  $InPath = [Environment]::GetEnvironmentVariable("PATH", "User") -match [regex]::Escape($InstallDir)
  if (-not $InPath) {
    [Environment]::SetEnvironmentVariable("PATH", "$InstallDir;$env:PATH", "User")
    $env:PATH = "$InstallDir;$env:PATH"
    Write-Host "  added $InstallDir to user PATH"
  }
}

if (-not (Test-Path $InstallDir)) { New-Item -Type Directory -Force $InstallDir | Out-Null }

# ── Fetch release tag ──────────────────────────────────────────────────
Write-Host "  checking $Channel channel..."
function Fetch-Tag {
  param([string]$ch)
  switch ($ch) {
    "dev" {
      $url = "https://api.github.com/repos/$Repo/releases?per_page=10"
      $releases = Invoke-RestMethod -Uri $url -UseBasicParsing
      return ($releases | Where-Object { $_.tag_name -match '-dev' } | Select-Object -First 1).tag_name
    }
    "beta" {
      $url = "https://api.github.com/repos/$Repo/releases?per_page=10"
      $releases = Invoke-RestMethod -Uri $url -UseBasicParsing
      return ($releases | Where-Object { $_.tag_name -match '-beta' } | Select-Object -First 1).tag_name
    }
    default {
      $url = "https://api.github.com/repos/$Repo/releases/latest"
      return (Invoke-RestMethod -Uri $url -UseBasicParsing).tag_name
    }
  }
}

try {
  $Latest = Fetch-Tag $Channel
} catch {
  Write-Host "ERROR: could not fetch latest release for '$Channel' channel from GitHub"
  exit 1
}
Write-Host "  latest release: $Latest"

# ── Download binary ────────────────────────────────────────────────────
$Version = $Latest.TrimStart("v")
$Asset = "perfmon-tool-${Version}-windows-${GoArch}.exe"
$Url = "https://github.com/${Repo}/releases/download/${Latest}/${Asset}"

$OutFile = Join-Path $InstallDir $BinName
Write-Host "  downloading: $Url"
try {
  Invoke-WebRequest -Uri $Url -OutFile $OutFile -UseBasicParsing
} catch {
  Write-Host "ERROR: download failed: $_"
  exit 1
}

# ── Verify ─────────────────────────────────────────────────────────────
$Size = (Get-Item $OutFile).Length
Write-Host "  installed: $OutFile ($([math]::Round($Size / 1KB)) KB)"

try {
  $Ver = & $OutFile --version 2>$null
  if (-not $Ver) { throw "no output" }
} catch {
  Write-Host "WARNING: installed binary failed --version check"
  exit 1
}

Write-Host ""
Write-Host "  ─────────────────────────────────────"
Write-Host "   perfmon ${Latest} installed! (channel: $Channel)"
Write-Host "   Binary: $OutFile"
Write-Host "   PATH:   $InstallDir"
Write-Host ""
Write-Host "   Open a new terminal and run:"
Write-Host "     ${BinName} --mock"
Write-Host "  ─────────────────────────────────────"
