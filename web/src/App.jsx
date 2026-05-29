import { useState, useEffect, useRef, useCallback } from 'react'
import { miniGauge, renderAreaBlock } from './tuiChart'

/* ─── Data ──────────────────────────────────────────────── */

function IconLightning() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> }
function IconDevice() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg> }
function IconChart() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> }
function IconPackage() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg> }
function IconTarget() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> }
function IconMinimal() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg> }
function IconDownload() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> }
function IconPlug() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a6 6 0 0 1-12 0V8Z"/></svg> }
function IconTrendUp() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg> }
function IconSave() { return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> }

const FEATURES = [
  { icon: IconLightning, title: 'Instant Start', desc: 'Boot-to-profiling in under a second. No heavy SDKs or IDEs required.' },
  { icon: IconDevice, title: 'Android & iOS', desc: 'One interface for both platforms. Auto-detect connected devices.' },
  { icon: IconChart, title: 'Live Charts', desc: 'Real-time CPU, memory, and thread telemetry with btop-style sparklines.' },
  { icon: IconPackage, title: 'Export Anywhere', desc: 'JSON, Markdown, HTML, and PDF exports. Perfect for CI/CD pipelines.' },
  { icon: IconMinimal, title: 'Zero Bloat', desc: 'Single 5.5MB binary. No runtime dependencies. Just download and run.' },
  { icon: IconTarget, title: 'Target by App', desc: 'Profile specific apps with --id. Debug vs Release build detection.' },
]

const HOW_STEPS = [
  { icon: IconDownload, title: 'Install', desc: 'One command. Single binary. No dependencies.' },
  { icon: IconPlug, title: 'Connect', desc: 'Plug in your device or start a simulator.' },
  { icon: IconTrendUp, title: 'Profile', desc: 'Watch real-time CPU, memory, and threads.' },
  { icon: IconSave, title: 'Export', desc: 'Save as JSON, HTML, Markdown, or PDF.' },
]

const COMMANDS = [
  ['perfmon-tool --mock', 'Try with simulated data (no device needed)'],
  ['perfmon-tool', 'Auto-detect platform and start profiling'],
  ['perfmon-tool --id com.example.app', 'Target a specific app by package ID'],
  ['perfmon-tool devices', 'List all connected devices'],
  ['perfmon-tool --export html', 'Export telemetry to HTML report'],
  ['perfmon-tool update', 'Self-update to the latest version'],
]

/* ─── Hooks ─────────────────────────────────────────────── */

function useScrollY() {
  const [y, setY] = useState(0)
  useEffect(() => {
    const onScroll = () => setY(window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return y
}

function useMousePos() {
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 })
  const onMove = useCallback((e) => {
    setPos({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight })
  }, [])
  useEffect(() => {
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [onMove])
  return pos
}

function useDeviceInfo() {
  const [info] = useState(() => {
    const ua = navigator.userAgent
    let device = 'Desktop'
    let platform = 'unknown'
    if (/iPhone|iPad|iPod/.test(ua)) { device = 'iPhone'; platform = 'ios' }
    else if (/Android/.test(ua)) { device = 'Android Device'; platform = 'android' }
    else if (/Mac/.test(ua)) { device = 'Mac'; platform = 'darwin' }
    else if (/Linux/.test(ua)) { device = 'Linux PC'; platform = 'linux' }
    else if (/Windows/.test(ua)) { device = 'Windows PC'; platform = 'windows' }
    return { device, platform, cores: navigator.hardwareConcurrency || 4 }
  })
  return info
}

function useLiveMetrics(deviceName) {
  const totalMem = navigator.deviceMemory || 8
  const isChrome = typeof performance?.memory?.usedJSHeapSize === 'number'

  const [metrics, setMetrics] = useState(() => {
    let initialMem = totalMem * 0.45
    if (isChrome) {
      const heapRatio = performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit
      initialMem = Math.round(totalMem * heapRatio * 100) / 100
      if (initialMem < 0.5 || initialMem > totalMem * 0.9) initialMem = totalMem * 0.45
    }
    return {
      device: deviceName,
      cpuCores: navigator.hardwareConcurrency || 4,
      cpuLoad: 28,
      memUsed: initialMem,
      memTotal: totalMem.toString(),
      threads: 42,
      uptime: '0:00',
    }
  })

  useEffect(() => {
    const total = parseFloat(totalMem.toString())
    let prevLoad = 28
    let prevMem = 0

    const tick = () => {
      prevLoad += (Math.random() - 0.5) * 6
      prevLoad = Math.max(5, Math.min(80, prevLoad))
      const load = Math.round(prevLoad)

      if (isChrome) {
        const heapRatio = performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit
        const target = total * heapRatio
        prevMem = prevMem === 0 ? target : prevMem + (target - prevMem) * 0.1
      } else {
        prevMem === 0 ? prevMem = total * 0.45 : prevMem += (Math.random() - 0.5) * total * 0.02
        prevMem = Math.max(total * 0.2, Math.min(total * 0.85, prevMem))
      }

      setMetrics(prev => ({
        ...prev,
        cpuLoad: load,
        memUsed: Math.round(prevMem * 100) / 100,
        threads: Math.floor(38 + Math.sin(Date.now() / 5000) * 4),
      }))
    }
    tick()
    const t = setInterval(tick, 2000)
    return () => clearInterval(t)
  }, [isChrome, totalMem])

  return metrics
}

function useChartHistory(metrics) {
  const history = useRef({ cpu: [], mem: [], ticks: 0 })
  const [series, setSeries] = useState({ cpu: [], mem: [], ticks: 0 })

  useEffect(() => {
    const memPct = Math.round((metrics.memUsed / parseFloat(metrics.memTotal)) * 100)
    const h = history.current
    h.cpu = [...h.cpu, metrics.cpuLoad].slice(-50)
    h.mem = [...h.mem, memPct].slice(-50)
    h.ticks += 1
    setSeries({ cpu: [...h.cpu], mem: [...h.mem], ticks: h.ticks })
  }, [metrics.cpuLoad, metrics.memUsed, metrics.memTotal])

  return series
}

/* ─── Section Divider ──────────────────────────────────── */

function SectionDivider() {
  return <div className="section-divider" />
}

/* ─── Utility Components ────────────────────────────────── */

function ScrollReveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const o = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setTimeout(() => setVisible(true), delay); o.disconnect() } },
      { threshold: 0.1 }
    )
    o.observe(el)
    return () => o.disconnect()
  }, [delay])
  return <div ref={ref} className={`reveal ${visible ? 'revealed' : ''} ${className}`}>{children}</div>
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className={`copy-btn ${copied ? 'copied' : ''}`}
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
      title="Copy command"
    >
      {copied ? '✓' : '⎘'}
    </button>
  )
}

/* ─── Navigation ────────────────────────────────────────── */

function Nav() {
  const scrollY = useScrollY()
  return (
    <nav className={`nav ${scrollY > 40 ? 'scrolled' : ''}`}>
      <div className="nav-inner">
        <a href="#" className="nav-brand">
          <img src="/assets/logo.svg" alt="" />
          <span>perfmon</span>
        </a>
        <ul className="nav-links">
          <li><a href="#features">Features</a></li>
          <li><a href="https://github.com/GAM3RG33K/perfmon-lite">GitHub</a></li>
          <li><a href="#install">Install</a></li>
          
        </ul>
      </div>
    </nav>
  )
}

/* ─── Hero ──────────────────────────────────────────────── */

const VER = import.meta.env.VITE_APP_VERSION || 'dev'
const CHANNEL = VER.includes('-dev') ? 'Dev' : VER.includes('-beta') ? 'Beta' : 'Stable'

function Hero() {
  return (
    <header className="hero">
      <div className="hero-badge glitch">
        <span className="dot" />
        v{VER} · {CHANNEL}
      </div>
      <div className="hero-heading">
        <img src="/assets/logo.svg" alt="perfmon" className="hero-logo" />
        <h1>perfmon</h1>
      </div>
      <p className="hero-desc">
        Blistering-fast, terminal-based mobile app profiling. Real-time CPU, memory, and thread telemetry for Android and iOS — right in your terminal.
      </p>
      <div className="cta-row">
        <a href="#install" className="btn-primary">
          <span>Install Now</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </a>
        <a href="https://github.com/GAM3RG33K/perfmon-lite" className="btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>
          <span>GitHub</span>
        </a>
      </div>
    </header>
  )
}

/* ─── Live Terminal ─────────────────────────────────────── */

function lineClass(line, inCpu, inMem) {
  if (line.includes('CPU Utilization')) return 'chart-title cpu-title'
  if (line.includes('Memory  ')) return 'chart-title mem-title'
  if (inCpu) return 'chart-cpu'
  if (inMem) return 'chart-mem'
  if (line.startsWith('│ Status:')) return 'status'
  if (line.includes('Peak CPU:')) return 'stats'
  if (line.includes('[↑/↓]')) return 'footer-hint'
  if (line.includes('[Dashboard]')) return 'tabs'
  return 'dim'
}

function LiveTerminal({ mouse }) {
  const device = useDeviceInfo()
  const m = useLiveMetrics(device.device)
  const series = useChartHistory(m)
  const chartW = 52
  const chartH = 8
  const memPct = Math.round((m.memUsed / parseFloat(m.memTotal)) * 100)
  const memMB = Math.round(m.memUsed * 1024)

  const cpuData = series.cpu.length >= 2 ? series.cpu : [m.cpuLoad, m.cpuLoad + 1]
  const memData = series.mem.length >= 2 ? series.mem : [memPct, memPct + 1]
  const cpuChart = renderAreaBlock(cpuData, chartW, chartH, 6, '100')
  const memChart = renderAreaBlock(memData, chartW, chartH, 6, '100')

  const peakCpu = series.cpu.length ? Math.max(...series.cpu) : m.cpuLoad
  const peakMemGB = series.mem.length
    ? (Math.max(...series.mem) * parseFloat(m.memTotal) / 100).toFixed(1)
    : m.memUsed.toFixed(1)
  const avgCpu = series.cpu.length ? Math.round(series.cpu.reduce((a, b) => a + b, 0) / series.cpu.length) : m.cpuLoad
  const avgMemGB = series.mem.length
    ? (Math.round(series.mem.reduce((a, b) => a + b, 0) / series.mem.length) * parseFloat(m.memTotal) / 100).toFixed(1)
    : m.memUsed.toFixed(1)

  const lines = [
    `┌──────────────────────────────────────────────────────────────────┐`,
    `│ perfmon-tool v${VER}  [MOCK]`,
    `│ Target: ${device.device.padEnd(18)} App: com.example.app [DEBUG]`,
    `│ ${'─'.repeat(64)}`,
    `│ [Dashboard]  [System Logs]`,
    `│ ${'─'.repeat(64)}`,
    `│ Status: ● CPU: ${m.cpuLoad.toFixed(1)}%  RAM: ${m.memUsed.toFixed(1)} GB  Threads: ${m.threads}`,
    `│`,
    `│ CPU Utilization  ${m.cpuLoad.toFixed(1)}%  ${miniGauge(m.cpuLoad)}`,
    ...cpuChart.map((l) => `│ ${l}`),
    `│`,
    `│ Memory  ${memMB} MB  ${miniGauge(memPct)}`,
    ...memChart.map((l) => `│ ${l}`),
    `│`,
    `│ Peak CPU: ${peakCpu.toFixed(1)}% │ Peak RAM: ${peakMemGB} GB │ Avg CPU: ${avgCpu}% │ Avg RAM: ${avgMemGB} GB │`,
    `│ Peak Threads: ${m.threads + 5} │ Duration: ${series.ticks * 2}s`,
    `│ ${'─'.repeat(64)}`,
    `│ [↑/↓] Scroll  [TAB] Switch  [e] Export  [r] Refresh  [?] Help  [q] Quit`,
    `└──────────────────────────────────────────────────────────────────┘`,
  ]

  const cpuStart = lines.findIndex((l) => l.includes('CPU Utilization'))
  const memStart = lines.findIndex((l) => l.includes('Memory  '))

  return (
    <section className="terminal-section">
      <div className="terminal" style={{
        transform: `rotateX(${(mouse.y - 0.5) * 2.5}deg) rotateY(${(mouse.x - 0.5) * 2.5}deg)`,
      }}>
        <div className="terminal-header">
          <div className="terminal-dots">
            <span /><span /><span />
          </div>
          <span className="terminal-title">perfmon-tool — live profiling</span>
        </div>
        <div className="terminal-body">
          {lines.map((l, i) => (
            <div
              key={i}
              className={`line ${lineClass(l, i > cpuStart && i <= cpuStart + cpuChart.length, i > memStart && i <= memStart + memChart.length)}`}
            >
              {l}
            </div>
          ))}
          <span className="cursor">▌</span>
        </div>
      </div>
    </section>
  )
}

/* ─── How It Works ──────────────────────────────────────── */

function HowItWorks() {
  return (
    <section className="how-section">
      <div className="container--wide container">
        <ScrollReveal>
          <h2 className="section-title">How it works</h2>
          <p className="section-subtitle">From zero to profiling in under a minute.</p>
        </ScrollReveal>
        <div className="how-grid">
          {HOW_STEPS.map((f, i) => (
            <FeatureCard key={f.title} {...f} delay={i * 60} />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── Features ──────────────────────────────────────────── */

function FeatureCard({ icon: Icon, title, desc, delay }) {
  const ref = useRef(null)
  const onMove = useCallback((e) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    ref.current?.style.setProperty('--mx', `${x}%`)
    ref.current?.style.setProperty('--my', `${y}%`)
  }, [])
  return (
    <ScrollReveal delay={delay}>
      <div className="card" ref={ref} onMouseMove={onMove}>
        <span className="card-icon"><Icon /></span>
        <h3>{title}</h3>
        <p>{desc}</p>
      </div>
    </ScrollReveal>
  )
}

function Features() {
  return (
    <section className="features-section" id="features">
      <div className="container">
        <ScrollReveal>
          <h2 className="section-title">Why perfmon?</h2>
          <p className="section-subtitle">Everything you need. Nothing you don't.</p>
        </ScrollReveal>
        <div className="features-grid">
          {FEATURES.map((f, i) => (
            <FeatureCard key={f.title} {...f} delay={i * 60} />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── Install ───────────────────────────────────────────── */

function Install() {
  const [platform, setPlatform] = useState('unix')
  const [channel, setChannel] = useState('stable')
  const mouse = useMousePos()

  const unixCmd = channel === 'stable'
    ? 'curl -sfL https://get.perfmon.harshjoshi.dev | bash'
    : `curl -sfL https://get.perfmon.harshjoshi.dev | PERFMON_CHANNEL=${channel} bash`

  const winCmd = channel === 'stable'
    ? 'iwr https://get.perfmon.harshjoshi.dev/windows -useb | iex'
    : `iwr https://get.perfmon.harshjoshi.dev/windows -useb | PERFMON_CHANNEL=${channel} iex`

  const displayCmd = platform === 'unix' ? unixCmd : winCmd

  return (
    <section className="install-section" id="install">
      <div className="container--narrow container">
        <ScrollReveal>
          <div className="install-box">
            <h2>Install in seconds</h2>
            <div className="install-platform-tabs">
              <span className={`install-tab ${channel === 'stable' ? 'active' : ''}`} onClick={() => setChannel('stable')}>Stable</span>
              <span className={`install-tab ${channel === 'beta' ? 'active' : ''}`} onClick={() => setChannel('beta')}>Beta</span>
              <span className={`install-tab ${channel === 'dev' ? 'active' : ''}`} onClick={() => setChannel('dev')}>Dev</span>
            </div>
            <div className="install-platform-tabs" style={{ marginBottom: 16 }}>
              <span className={`install-tab ${platform === 'unix' ? 'active' : ''}`} onClick={() => setPlatform('unix')}>macOS / Linux</span>
              <span className={`install-tab ${platform === 'win' ? 'active' : ''}`} onClick={() => setPlatform('win')}>Windows</span>
            </div>
            <div className="code-wrap" style={{ transform: `perspective(400px) rotateX(${(mouse.y - 0.5) * 1.5}deg)` }}>
              <div className="code-block">
                {platform === 'unix' ? (
                  <><span className="comment"># macOS / Linux {channel !== 'stable' ? `(${channel})` : ''}</span>
                  <br /><span className="prompt">$</span> {displayCmd}</>
                ) : (
                  <><span className="comment"># Windows (PowerShell) {channel !== 'stable' ? `(${channel})` : ''}</span>
                  <br /><span className="prompt">PS&gt;</span> {displayCmd}</>
                )}
              </div>
              <CopyButton text={displayCmd} />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

/* ─── Download Counter Hook ─────────────────────────────── */

function useDownloadCount() {
  const [count, setCount] = useState(null)
  useEffect(() => {
    let cancelled = false
    fetch('https://api.github.com/repos/GAM3RG33K/perfmon-lite/releases?per_page=100')
      .then(r => r.json())
      .then(data => {
        if (cancelled || !Array.isArray(data)) return
        const total = data.reduce((sum, rel) => {
          if (!rel.assets) return sum
          return sum + rel.assets.reduce((s, a) => s + (a.download_count || 0), 0)
        }, 0)
        setCount(total)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  return count
}

function fmtCount(n) {
  if (n === null) return null
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K'
  return String(n)
}

/* ─── Manual Download ───────────────────────────────────── */

function Download() {
  const ver = import.meta.env.VITE_APP_VERSION || 'dev'
  const count = useDownloadCount()
  return (
    <section className="download-section">
      <div className="container">
        <ScrollReveal>
          <h2 className="section-title">Manual Download</h2>
          <p className="section-subtitle">Prefer to grab the binary yourself?</p>
          <div className="download-box">
            {count !== null && (
              <div className="download-count">
                <span className="download-count-num">{fmtCount(count)}</span>
                <span className="download-count-label">total downloads</span>
              </div>
            )}
            <p className="download-desc">
              Download the latest binary from <a href="https://github.com/GAM3RG33K/perfmon-lite/releases">GitHub Releases</a>.
            </p>
            <table className="dl-table">
              <thead><tr><th>Platform</th><th>File</th></tr></thead>
              <tbody>
                <tr><td>macOS (Intel)</td><td><code>perfmon-tool-{ver}-darwin-amd64</code></td></tr>
                <tr><td>macOS (Apple Silicon)</td><td><code>perfmon-tool-{ver}-darwin-arm64</code></td></tr>
                <tr><td>Linux (x86_64)</td><td><code>perfmon-tool-{ver}-linux-amd64</code></td></tr>
                <tr><td>Linux (ARM64)</td><td><code>perfmon-tool-{ver}-linux-arm64</code></td></tr>
                <tr><td>Windows (x86_64)</td><td><code>perfmon-tool-{ver}-windows-amd64.exe</code></td></tr>
                <tr><td>Windows (ARM64)</td><td><code>perfmon-tool-{ver}-windows-arm64.exe</code></td></tr>
              </tbody>
            </table>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

/* ─── Quick Start ───────────────────────────────────────── */

function QuickStart() {
  return (
    <section className="commands-section">
      <div className="container">
        <ScrollReveal>
          <h2 className="section-title">Quick Start</h2>
          <p className="section-subtitle">Common commands to get you going.</p>
        </ScrollReveal>
        <ScrollReveal delay={100}>
          <table className="cmd-table">
            <thead><tr><th>Command</th><th>What it does</th></tr></thead>
            <tbody>
              {COMMANDS.map(([cmd, desc]) => (
                <tr key={cmd}><td><code>{cmd}</code></td><td>{desc}</td></tr>
              ))}
            </tbody>
          </table>
        </ScrollReveal>
      </div>
    </section>
  )
}

/* ─── Usage ─────────────────────────────────────────────── */

function Usage() {
  return (
    <section className="usage-section">
      <div className="container">
        <ScrollReveal>
          <h2 className="section-title">Usage</h2>
          <p className="section-subtitle">Full documentation and reference.</p>
          <div className="usage-box">
            <p>See the <a href="https://github.com/GAM3RG33K/perfmon-lite/blob/main/USAGE.md">full usage guide</a> on GitHub for detailed documentation.</p>
            <ul className="usage-list">
              <li>Interactive TUI keybindings and navigation</li>
              <li>Exporting telemetry to JSON, Markdown, HTML, and PDF</li>
              <li>Targeting devices and apps with <code>--device</code> and <code>--id</code></li>
              <li>Environment variables and configuration</li>
              <li>Platform prerequisites and troubleshooting</li>
            </ul>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

/* ─── Background Effects ────────────────────────────────── */

function Particles() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId

    function resize() {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const NUM = 80
    const particles = Array.from({ length: NUM }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: 1 + Math.random() * 2,
      a: 0.2 + Math.random() * 0.4,
      hue: Math.random() > 0.5 ? 180 : 280,
    }))

    let mx = -1, my = -1

    function onMouse(e) { mx = e.clientX; my = e.clientY }
    function onLeave() { mx = -1; my = -1 }
    window.addEventListener('mousemove', onMouse)
    window.addEventListener('mouseleave', onLeave)

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < NUM; i++) {
        const p = particles[i]
        const dx = mx - p.x
        const dy = my - p.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist > 0 && dist < 120) {
          const force = (120 - dist) / 120 * 0.5
          p.vx -= (dx / dist) * force
          p.vy -= (dy / dist) * force
        }

        p.x += p.vx
        p.y += p.vy

        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0

        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 80%, 60%, ${p.a})`
        ctx.fill()

        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4)
        glow.addColorStop(0, `hsla(${p.hue}, 80%, 60%, ${p.a * 0.3})`)
        glow.addColorStop(1, `hsla(${p.hue}, 80%, 60%, 0)`)
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2)
        ctx.fill()

        p.vx += (Math.random() - 0.5) * 0.02
        p.vy += (Math.random() - 0.5) * 0.02
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
        if (speed > 1) { p.vx *= 0.95; p.vy *= 0.95 }
      }

      animId = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMouse)
      window.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="particles-canvas" />
}

/* ─── Footer ────────────────────────────────────────────── */

function Footer() {
  return (
    <footer className="footer">
      <p>Copyright &copy;2026 &mdash; <a href="https://harshjoshi.dev">Harshvardhan Joshi</a></p>
      <p><a href="https://github.com/GAM3RG33K/perfmon-lite">GitHub</a> &middot; <a href="/privacy.html">Privacy</a> &middot; MIT License</p>
    </footer>
  )
}

/* ─── App ───────────────────────────────────────────────── */

export default function App() {
  const mouse = useMousePos()
  const scrollY = useScrollY()

  return (
    <div className="app">
      <div className="retro-grid" />
      <div className="holographic-overlay" />
      <div className="parallax-bg" style={{ transform: `translateY(${scrollY * 0.12}px)` }} />
      <Particles />

      <Nav />

      <Hero />

      <div className="terminal-wrapper" style={{ perspective: '900px' }}>
        <LiveTerminal mouse={mouse} />
      </div>

      <HowItWorks />
      <SectionDivider />
      <Features />
      <SectionDivider />
      <Install />
      <SectionDivider />
      <Download />
      <SectionDivider />
      <QuickStart />
      <SectionDivider />
      <Usage />
      <Footer />
    </div>
  )
}
