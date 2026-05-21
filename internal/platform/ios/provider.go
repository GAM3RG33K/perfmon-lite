package ios

import (
	"fmt"
	"os/exec"
	"strings"
	"sync"

	"github.com/GAM3RG33K/perfmon-lite/internal/engine"
)

// iOSProvider implements the PlatformProvider interface for iOS simulators
// and physical devices. It communicates with devices via xcrun (simctl/devicectl)
// and uses xcrun simctl spawn to run commands inside booted simulators.
type iOSProvider struct {
	XcrunPath string // path to the xcrun binary
	DeviceID  string // target device UDID for telemetry sampling

	// Device cache — populated lazily by Discover()
	devices []engine.Device
	devMu   sync.RWMutex

	mu sync.Mutex // protects DeviceID
}

// NewProvider creates a new iOS provider using the given xcrun binary path.
func NewProvider(xcrunPath string) *iOSProvider {
	return &iOSProvider{
		XcrunPath: xcrunPath,
	}
}

// SetDevice sets the target device for telemetry operations.
func (p *iOSProvider) SetDevice(deviceID string) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.DeviceID = deviceID
}

// getDevice returns the device info for the given device ID from the cache.
func (p *iOSProvider) getDevice(deviceID string) (engine.Device, error) {
	p.devMu.RLock()
	defer p.devMu.RUnlock()

	for _, d := range p.devices {
		if d.ID == deviceID {
			return d, nil
		}
	}

	return engine.Device{}, fmt.Errorf("device %s not found in cache", deviceID)
}

// CacheDevices stores the discovered device list for later lookups.
// Called after Discover() to cache device metadata.
func (p *iOSProvider) CacheDevices(devices []engine.Device) {
	p.devMu.Lock()
	defer p.devMu.Unlock()
	p.devices = devices
}

// ─── xcrun command helpers ──────────────────────────────────────────────────

// xcrunExec runs xcrun with the given arguments and returns the combined output.
func (p *iOSProvider) xcrunExec(args ...string) (string, error) {
	cmd := exec.Command(p.XcrunPath, args...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("xcrun %s: %s (%w)", strings.Join(args, " "), strings.TrimSpace(string(out)), err)
	}
	return string(out), nil
}

// simctlSpawn runs a command inside a booted simulator via `xcrun simctl spawn`.
func (p *iOSProvider) simctlSpawn(udid string, args ...string) (string, error) {
	spawnArgs := append([]string{"simctl", "spawn", udid}, args...)
	return p.xcrunExec(spawnArgs...)
}

// ─── Interface compliance ────────────────────────────────────────────────────

// Close releases provider resources.
func (p *iOSProvider) Close() error {
	return nil
}

// ─── Log capture (simulator log stream) ────────────────────────────────────

// CaptureLogs fetches recent log entries from the iOS device/simulator,
// filtered by the app's detected framework.
func (p *iOSProvider) CaptureLogs(pid int32, framework engine.AppFramework) ([]string, error) {
	p.mu.Lock()
	deviceID := p.DeviceID
	p.mu.Unlock()

	if deviceID == "" {
		return nil, fmt.Errorf("no device ID set")
	}

	device, err := p.getDevice(deviceID)
	if err != nil {
		return nil, fmt.Errorf("device lookup: %w", err)
	}

	predicate := buildIOSLogPredicate(pid, framework)

	var out string
	if device.IsPhysical {
		out, err = p.xcrunExec("devicectl", "device", "info", "logs",
			"--device", deviceID, "--last", "2m", "--filter", predicate)
	} else {
		out, err = p.simctlSpawn(deviceID, "log", "stream",
			"--last", "2m", "--style", "compact", "--predicate", predicate)
	}
	if err != nil {
		return nil, fmt.Errorf("log capture: %w", err)
	}

	lines := strings.Split(out, "\n")
	if len(lines) > 50 {
		lines = lines[len(lines)-50:]
	}
	return lines, nil
}

// buildIOSLogPredicate builds a framework-aware log predicate for iOS.
func buildIOSLogPredicate(pid int32, framework engine.AppFramework) string {
	base := fmt.Sprintf("processID == %d", pid)
	switch framework {
	case engine.FrameworkFlutter:
		return base + ` AND (message CONTAINS[c] "flutter" OR message CONTAINS[c] "Dart")`
	case engine.FrameworkReactNative:
		return base + ` AND (message CONTAINS[c] "ReactNative" OR message CONTAINS[c] "Hermes" OR message CONTAINS[c] "JavaScript")`
	case engine.FrameworkUnity:
		return base + ` AND message CONTAINS[c] "Unity"`
	default:
		return base
	}
}

// CaptureCrashLogs fetches recent crash-related logs for the target app.
func (p *iOSProvider) CaptureCrashLogs(pid int32, packageName string, framework engine.AppFramework) ([]string, error) {
	p.mu.Lock()
	deviceID := p.DeviceID
	p.mu.Unlock()

	if deviceID == "" {
		return nil, fmt.Errorf("no device ID set")
	}

	device, err := p.getDevice(deviceID)
	if err != nil {
		return nil, fmt.Errorf("device lookup: %w", err)
	}

	var allLines []string

	// Fault-level logs for the target process
	faultPredicate := fmt.Sprintf("processID == %d AND eventType == fault", pid)
	var out string
	if device.IsPhysical {
		out, err = p.xcrunExec("devicectl", "device", "info", "logs",
			"--device", deviceID, "--last", "2m", "--filter", faultPredicate)
	} else {
		out, err = p.simctlSpawn(deviceID, "log", "show",
			"--last", "2m", "--style", "compact", "--predicate", faultPredicate)
	}
	if err == nil && out != "" {
		allLines = append(allLines, strings.Split(strings.TrimSpace(out), "\n")...)
	}

	// Framework-specific crash filters
	var fwPredicate string
	switch framework {
	case engine.FrameworkFlutter:
		fwPredicate = fmt.Sprintf(`processID == %d AND (message CONTAINS[c] "flutter" OR message CONTAINS[c] "Dart") AND messageType == fault`, pid)
	case engine.FrameworkReactNative:
		fwPredicate = fmt.Sprintf(`processID == %d AND (message CONTAINS[c] "ReactNative" OR message CONTAINS[c] "Hermes") AND messageType == fault`, pid)
	case engine.FrameworkUnity:
		fwPredicate = fmt.Sprintf(`processID == %d AND message CONTAINS[c] "Unity" AND messageType == fault`, pid)
	}
	if fwPredicate != "" {
		var fwOut string
		if device.IsPhysical {
			fwOut, err = p.xcrunExec("devicectl", "device", "info", "logs",
				"--device", deviceID, "--last", "2m", "--filter", fwPredicate)
		} else {
			fwOut, err = p.simctlSpawn(deviceID, "log", "show",
				"--last", "2m", "--style", "compact", "--predicate", fwPredicate)
		}
		if err == nil && fwOut != "" {
			allLines = append(allLines, strings.Split(strings.TrimSpace(fwOut), "\n")...)
		}
	}

	if len(allLines) == 0 {
		return nil, nil
	}
	return allLines, nil
}

// ─── Interface compliance checks ────────────────────────────────────────────
var _ engine.PlatformProvider = (*iOSProvider)(nil)
var _ engine.LogCapturer = (*iOSProvider)(nil)
var _ engine.DeviceDiscovery = (*iOSProvider)(nil)
var _ engine.ProcessMapper = (*iOSProvider)(nil)
var _ engine.TelemetryProvider = (*iOSProvider)(nil)
