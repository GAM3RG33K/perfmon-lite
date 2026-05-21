package engine

import (
	"os/exec"
	"strings"
)

// DetectFrameworkAndroid determines the app framework by inspecting native .so files
// in the app's lib directory via ADB.
func DetectFrameworkAndroid(adbPath, deviceID, packageName string) AppFramework {
	cmd := exec.Command(adbPath, "-s", deviceID, "shell",
		"ls /data/app/"+packageName+"-*/lib/*/ 2>/dev/null")
	out, err := cmd.CombinedOutput()
	if err != nil {
		return detectFrameworkFromDumpsys(adbPath, deviceID, packageName)
	}

	files := string(out)
	lower := strings.ToLower(files)

	switch {
	case strings.Contains(lower, "libflutter.so"):
		return FrameworkFlutter
	case strings.Contains(lower, "libhermes.so") ||
		strings.Contains(lower, "libjsc.so") ||
		strings.Contains(lower, "libreactnative.so"):
		return FrameworkReactNative
	case strings.Contains(lower, "libunity.so") ||
		strings.Contains(lower, "libil2cpp.so"):
		return FrameworkUnity
	case strings.Contains(lower, "libmonodroid.so") ||
		strings.Contains(lower, "libmonosgen"):
		return FrameworkXamarin
	default:
		return detectFrameworkFromDumpsys(adbPath, deviceID, packageName)
	}
}

func detectFrameworkFromDumpsys(adbPath, deviceID, packageName string) AppFramework {
	cmd := exec.Command(adbPath, "-s", deviceID, "shell",
		"dumpsys package "+packageName+" 2>/dev/null")
	out, err := cmd.CombinedOutput()
	if err != nil {
		return FrameworkUnknown
	}

	dumpsys := strings.ToLower(string(out))
	switch {
	case strings.Contains(dumpsys, "flutteractivity") ||
		strings.Contains(dumpsys, "io.flutter"):
		return FrameworkFlutter
	case strings.Contains(dumpsys, "reactnativehost") ||
		strings.Contains(dumpsys, "com.facebook.react"):
		return FrameworkReactNative
	case strings.Contains(dumpsys, "unityplayer") ||
		strings.Contains(dumpsys, "com.unity3d"):
		return FrameworkUnity
	default:
		return FrameworkNative
	}
}

// DetectFrameworkIOS determines the app framework by inspecting the app bundle
// on iOS simulators. Returns FrameworkUnknown for physical devices.
func DetectFrameworkIOS(xcrunPath, deviceID, bundleID string, isPhysical bool) AppFramework {
	if isPhysical {
		return FrameworkUnknown
	}

	out, err := exec.Command(xcrunPath, "simctl", "get_app_container",
		deviceID, bundleID, "data").CombinedOutput()
	if err != nil {
		return FrameworkUnknown
	}

	bundlePath := strings.TrimSpace(string(out))
	if bundlePath == "" || !strings.HasSuffix(bundlePath, ".app") {
		return FrameworkUnknown
	}

	frameworksPath := bundlePath + "/Frameworks/"
	fwOut, err := exec.Command("ls", frameworksPath).CombinedOutput()
	if err != nil {
		return FrameworkUnknown
	}

	fwList := strings.ToLower(string(fwOut))
	switch {
	case strings.Contains(fwList, "flutter.framework"):
		return FrameworkFlutter
	case strings.Contains(fwList, "hermes.framework") ||
		strings.Contains(fwList, "react"):
		return FrameworkReactNative
	case strings.Contains(fwList, "unityframework.framework") ||
		strings.Contains(fwList, "unity"):
		return FrameworkUnity
	default:
		return FrameworkNative
	}
}
