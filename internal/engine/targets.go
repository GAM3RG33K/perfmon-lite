package engine

// DeviceDiscovery is implemented by platform providers to discover connected devices.
type DeviceDiscovery interface {
	// Discover returns a list of connected/booted devices.
	Discover() ([]Device, error)
}

// ProcessMapper is implemented by platform providers to map running processes.
type ProcessMapper interface {
	// MapProcesses returns running processes for the given device.
	MapProcesses(deviceID string) ([]AppProcess, error)

	// BuildType detects whether the given package/bundle is debug or release.
	BuildType(deviceID, packageName string) (BuildType, error)
}

// TelemetryProvider is implemented by platform providers to sample metrics.
type TelemetryProvider interface {
	// Sample collects a single telemetry snapshot for the given PID.
	Sample(pid int32) (*TelemetrySnapshot, error)

	// Close releases any resources held by the provider.
	Close() error
}

// LogCapturer is implemented by platform providers that can capture
// app-specific console/logcat logs during profiling.
type LogCapturer interface {
	// CaptureLogs fetches new log entries for the given PID since the last call,
	// filtered by the app's detected framework.
	CaptureLogs(pid int32, framework AppFramework) ([]string, error)

	// CaptureCrashLogs fetches recent crash-related logs for the target app.
	// Returns crash entries filtered by PID/package and framework-specific crash tags.
	CaptureCrashLogs(pid int32, packageName string, framework AppFramework) ([]string, error)
}

// PlatformProvider combines all platform-specific interfaces.
type PlatformProvider interface {
	DeviceDiscovery
	ProcessMapper
	TelemetryProvider
}
