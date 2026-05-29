# perfmon — CLI Reference

> **Command:** `perfmon`
> **Version:** 1.0.3 (see `VERSION` file)
> **Stack:** Go, Bubble Tea, Lipgloss

---

## 1. Synopsis

```
perfmon-tool [flags] [command]
```

A blistering-fast, standalone, terminal-based mobile app profiler that provides real-time CPU, memory, and thread telemetry for Android and iOS apps without requiring heavy IDEs.

> The binary is named `perfmon-tool` on all platforms to avoid conflicts with Windows' built-in Performance Monitor (`perfmon.exe`).

---

## 2. Commands

| Command | Description |
|---------|-------------|
| `perfmon-tool [flags]` | Launch interactive TUI (auto-detect platform) |
| `perfmon-tool devices [flags]` | List connected devices and simulators |
| `perfmon-tool uninstall` | Remove perfmon binary from system |
| `perfmon-tool update` | Check for newer version on GitHub and upgrade |

## 3. Global Flags

| Flag | Shorthand | Type | Default | Description |
|------|-----------|------|---------|-------------|
| `--mock` | | | `false` | Run with simulated telemetry data (no device required) |
| `--device` | `-d` | `string` | `""` | Target device by serial/UUID (e.g. `emulator-5554`) |
| `--id` | | `string` | `""` | Target app by package name or bundle ID (e.g. `com.example.app`) |
| `--interval` | | `int` | `1` (or `$PERFMON_POLL_INTERVAL`) | Polling interval in seconds. Range: 1-60 |
| `--output` | | `string` | `"./perfmon_export"` (or `$PERFMON_EXPORT_DIR`) | Output path for export file (without extension) |
| `--buffer` | | `int` | `300` (or `$PERFMON_BUFFER_SIZE`) | Ring buffer capacity (number of data points kept in memory) |
| `--export` | | `string` | `""` | Export format: `json`, `md`, `html`, `pdf` |
| `--verbose` | `-V` | | `false` | Enable verbose logging to stderr |
| `--channel` | | `string` | `"dev"` (or `$PERFMON_DEFAULT_CHANNEL`) | Release channel: `dev`, `beta`, `stable` |
| `--help` | `-h` | | `false` | Show help message and exit |
| `--version` | `-v` | | `false` | Show version information and exit |

---

## 3. Commands

### 3.1 `perfmon-tool devices`

List connected Android devices and booted iOS simulators, then exit.

```
perfmon-tool devices [flags]
```

**Flags:**

| Flag | Default | Description |
|------|---------|-------------|
| `--json` | `false` | Output device list as JSON |
| `--platform` | `"all"` | Filter by platform: `android`, `ios`, `all` |
| `--build-info` | `false` | Show build type (Debug/Release) for detected apps on each device |

**Example output:**

```
$ perfmon-tool devices
DEVICE ID               NAME                            PLATFORM      TYPE
────────────────────────────────────────────────────────────────────────────
  emulator-5554         sdk_gphone16k_arm64             android       emulator
  F39098E7-...          iPhone 17 Pro                   ios           simulator

$ perfmon-tool devices --json --platform android
[
  {
    "device": {
      "id": "emulator-5554",
      "name": "sdk_gphone16k_arm64",
      "platform": "android",
      "is_physical": false,
      "is_booted": true
    }
  }
]
```

---

### 3.2 `perfmon-tool export` / `--export`

Export telemetry data to a file. Supports two modes:

**Non-interactive CLI mode:**
```
perfmon-tool [--mock] --export <format> [--output <path>]
```
This samples 10 data points (with simulated polling) and writes the report.

**Interactive TUI mode:**
Press `e` (JSON), `Shift+E` (Markdown), or `Ctrl+E` (HTML) during a live session.

**Arguments:**

| Argument | Description |
|----------|-------------|
| `format` | Export format: `json`, `md`|`markdown`, `html`, `pdf` |

**Flags:**

| Flag | Shorthand | Default | Description |
|------|-----------|---------|-------------|
| `--output` | `-o` | `"./perfmon_export"` | Output path (extension auto-appended) |

**Examples:**

```bash
# Non-interactive export (CLI mode)
perfmon-tool --mock --export json
perfmon-tool --mock --export md --output ./reports/session-001
perfmon-tool --mock --export html --output ./reports/perf-report
perfmon-tool --device emulator-5554 --id in.thetatva.tatva --export json

# Interactive mode (press e/E/Ctrl+E inside TUI)
perfmon-tool
```

**Generated files:**

| Format | File | Contents |
|--------|------|----------|
| `json` | `<output>.json` | Structured data matching PRD schema v1: metadata, metrics_summary, telemetry array |
| `md` | `<output>.md` | Human-readable Markdown report with summary table, telemetry table, btop-style block area charts |
| `html` | `<output>.html` | Standalone HTML with dark theme CSS and embedded block area charts (matches TUI) |
| `pdf` | `<output>.pdf` | Native PDF with vector line charts on multiple pages (via `go-pdf/fpdf`) |

**JSON Schema:** The JSON export conforms to `https://perfmon.harshjoshi.dev/schemas/export-v1.json`. See `docs/architecture.md` §6 for the full schema specification, including `metadata`, `metrics_summary`, and `telemetry` arrays.

---

### 3.3 `perfmon-tool version`

Print version information.

```
perfmon-tool version [flags]
```

**Flags:**

| Flag | Default | Description |
|------|---------|-------------|
| `--json` | `false` | Output version info as JSON |

---

## 4. Interactive TUI Keybindings

When running `perfmon-tool` without a command (or with `--mock`), the interactive TUI starts. The following keybindings are available:

| Key | Action |
|-----|--------|
| `↑` / `↓` | Navigate lists |
| `←` / `→` | Switch tabs |
| `Tab` / `Shift+Tab` | Cycle tabs |
| `1`–`3` | Jump to tab by number |
| `Enter` | Select highlighted item |
| `r` | Refresh device list |
| `e` | Export to JSON |
| `Shift+E` | Export to Markdown |
| `Ctrl+E` | Export to HTML |
| `?` | Toggle full-screen help overlay |
| `q` / `Ctrl+C` | Quit |

---

## 5. Usage Examples

### 5.1 Launch interactive TUI with mock data

```bash
perfmon-tool --mock
```

Starts the TUI dashboard with simulated telemetry. Ideal for UI development and testing.

### 5.2 Launch interactive TUI targeting a specific device

```bash
perfmon-tool --device emulator-5554
```

Skips the device selection screen and immediately connects to the specified device.

### 5.3 Launch with custom polling interval

```bash
perfmon-tool --mock --interval 2
```

Samples telemetry every 2 seconds (default: 1s).

### 5.4 Export telemetry to JSON

```bash
perfmon-tool --mock --export json --output ./data/metrics
# -> ./data/metrics.json
```

### 5.5 List all available devices

```bash
perfmon-tool devices
```

### 5.6 List only Android devices as JSON

```bash
perfmon-tool devices --platform android --json
```

---

## 6. Exit Codes

| Code | Meaning | Used When |
|------|---------|-----------|
| `0` | Success | Normal exit, `--version`, `--help` |
| `1` | General error | Invalid flags, runtime failure, no telemetry data |
| `2` | Device error | Device not found, no matching process, connection lost |
| `3` | Tool not configured | ADB not found, xcrun not found, no devices, no processes |
| `4` | Export failed | Write error, directory creation failure |

---

## 7. Environment Variables

| Variable | Description | Default | Status |
|----------|-------------|---------|--------|
| `PERFMON_ADB_PATH` | Path to `adb` executable | Auto-detected | ✅ |
| `PERFMON_BUFFER_SIZE` | Ring buffer capacity | `300` | ✅ |
| `PERFMON_POLL_INTERVAL` | Polling interval in seconds | `1` | ✅ |
| `PERFMON_EXPORT_DIR` | Output path for exports | `./perfmon_export` | ✅ |
| `PERFMON_REPO_OWNER` | GitHub repo owner (for forks) | `GAM3RG33K` | ✅ |
| `PERFMON_REPO_NAME` | GitHub repo name (for forks) | `perfmon-lite` | ✅ |
| `PERFMON_BASE_URL` | Base URL for the project | `https://perfmon.harshjoshi.dev` | ✅ |
| `PERFMON_INSTALL_URL` | Install script URL | `https://get.perfmon.harshjoshi.dev` | ✅ |
| `PERFMON_DEFAULT_CHANNEL` | Default release channel | `dev` | ✅ |

---

## 8. Complete Command Tree

```
perfmon-tool [--mock] [--device <id>] [--id <app>] [--interval <n>]
            [--buffer <n>] [--export <fmt>] [--output <path>] [--verbose]
            [--channel <ch>] [--help | -h] [--version | -v]

perfmon-tool devices [--json] [--platform <p>] [--build-info]

perfmon-tool uninstall

perfmon-tool update [--channel <ch>] [--verbose]
```

---

## 9. Common Workflows

### Quick check — mock mode

```bash
perfmon-tool --mock
```

### Profile a specific app

```bash
# Step 1: List connected devices
perfmon-tool devices

# Step 2: Connect and profile by device
perfmon-tool --device emulator-5554

# Or target a specific app by package name
perfmon-tool --id in.thetatva.tatva

# Or combine device + app
perfmon-tool --device emulator-5554 --id in.thetatva.tatva

# Step 3: Press 'e' to export during session
perfmon-tool --id in.thetatva.tatva --export json
```

### Headless export for CI/CD

```bash
perfmon-tool devices --json | jq '.[] | select(.platform == "android") | .id'
perfmon-tool --device <device_id> --export json
```
