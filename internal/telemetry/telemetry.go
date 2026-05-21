package telemetry

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"sync"
	"time"
)

const (
	telemetryDir  = ".perfmon"
	telemetryFile = "telemetry_id"
	heartbeatFile = "last_heartbeat"
	timeout       = 3 * time.Second
)

type EventType string

const (
	EventInstall   EventType = "install"
	EventHeartbeat EventType = "heartbeat"
)

type Event struct {
	Event     EventType `json:"event"`
	MachineID string    `json:"machine_id"`
	OS        string    `json:"os"`
	Arch      string    `json:"arch"`
	Version   string    `json:"version"`
	Channel   string    `json:"channel"`
	Timestamp int64     `json:"timestamp"`
}

type Telemetry struct {
	client    *http.Client
	url       string
	machineID string
	version   string
	channel   string
	disabled  bool
	homeDir   string
	mu        sync.Mutex
}

func New(url, version, channel string) *Telemetry {
	t := &Telemetry{
		client: &http.Client{Timeout: timeout},
		url:    url,
		version: version,
		channel: channel,
	}
	t.homeDir, _ = os.UserHomeDir()
	if os.Getenv("PERFMON_NO_TELEMETRY") == "1" {
		t.disabled = true
		return t
	}
	t.machineID = t.loadOrGenerateID()
	return t
}

func (t *Telemetry) Disabled() bool {
	return t.disabled || t.url == "" || t.machineID == ""
}

func (t *Telemetry) SendInstall() {
	if t.Disabled() {
		return
	}
	t.send(EventInstall)
}

func (t *Telemetry) SendHeartbeat() {
	if t.Disabled() {
		return
	}
	if !t.shouldHeartbeat() {
		return
	}
	t.send(EventHeartbeat)
}

func (t *Telemetry) send(evt EventType) {
	payload := Event{
		Event:     evt,
		MachineID: t.machineID,
		OS:        runtime.GOOS,
		Arch:      runtime.GOARCH,
		Version:   t.version,
		Channel:   t.channel,
		Timestamp: time.Now().Unix(),
	}
	go t.post(payload)
}

func (t *Telemetry) post(payload Event) {
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}
	resp, err := t.client.Post(t.url, "application/json", bytes.NewReader(data))
	if err != nil {
		return
	}
	resp.Body.Close()
	if evt := payload.Event; evt == EventHeartbeat {
		t.recordHeartbeat()
	}
}

func (t *Telemetry) loadOrGenerateID() string {
	dir := filepath.Join(t.homeDir, telemetryDir)
	path := filepath.Join(dir, telemetryFile)

	data, err := os.ReadFile(path)
	if err == nil && len(data) == 32 {
		return string(data)
	}

	id := generateID()
	if err := os.MkdirAll(dir, 0700); err != nil {
		return id
	}
	if err := os.WriteFile(path, []byte(id), 0600); err != nil {
		return id
	}
	return id
}

func (t *Telemetry) shouldHeartbeat() bool {
	t.mu.Lock()
	defer t.mu.Unlock()

	path := filepath.Join(t.homeDir, telemetryDir, heartbeatFile)
	data, err := os.ReadFile(path)
	if err != nil {
		return true
	}
	var lastTime time.Time
	if err := lastTime.UnmarshalText(data); err != nil {
		return true
	}
	return time.Since(lastTime) > 24*time.Hour
}

func (t *Telemetry) recordHeartbeat() {
	t.mu.Lock()
	defer t.mu.Unlock()

	dir := filepath.Join(t.homeDir, telemetryDir)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return
	}
	path := filepath.Join(dir, heartbeatFile)
	now, _ := time.Now().MarshalText()
	if err := os.WriteFile(path, now, 0600); err != nil {
		return
	}
}

func generateID() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return ""
	}
	return hex.EncodeToString(b)
}
