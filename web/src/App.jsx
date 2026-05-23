import { useState, useEffect, useRef, useCallback } from 'react'
import { miniGauge, renderAreaBlock } from './tuiChart'

/* ─── Data ──────────────────────────────────────────────── */

const FEATURES = [
  { icon: '⚡', title: 'Instant Start', desc: 'Boot-to-profiling in under a second. No heavy SDKs or IDEs required.' },
  { icon: '📱', title: 'Android & iOS', desc: 'One interface for both platforms. Auto-detect connected devices.' },
  { icon: '📊', title: 'Live Charts', desc: 'Real-time CPU, memory, and thread telemetry with btop-style sparklines.' },
  { icon: '📦', title: 'Export Anywhere', desc: 'JSON, Markdown, HTML, and PDF exports. Perfect for CI/CD pipelines.' },
  { icon: '🔋', title: 'Zero Bloat', desc: 'Single 5.5MB binary. No runtime dependencies. Just download and run.' },
  { icon: '🎯', title: 'Target by App', desc: 'Profile specific apps with --id. Debug vs Release build detection.' },
]

const HOW_STEPS = [
  { icon: '📥', title: 'Install', desc: 'One command. Single binary. No dependencies.' },
  { icon: '🔌', title: 'Connect', desc: 'Plug in your device or start a simulator.' },
  { icon: '📈', title: 'Profile', desc: 'Watch real-time CPU, memory, and threads.' },
  { icon: '💾', title: 'Export', desc: 'Save as JSON, HTML, Markdown, or PDF.' },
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
          <li><a href="#install">Install</a></li>
          <li><a href="https://github.com/GAM3RG33K/perfmon-lite">GitHub</a></li>
          <li>
            <a href="#install" className="nav-cta">
              Install
            </a>
          </li>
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
      <div className="hero-badge">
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
        <a href="#install" className="btn-primary">Install Now</a>
        <a href="https://github.com/GAM3RG33K/perfmon-lite" className="btn-secondary">View on GitHub</a>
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
          {HOW_STEPS.map((step, i) => (
            <ScrollReveal key={step.title} delay={i * 80}>
              <div className="how-step">
                <span className="how-step-number">{i + 1}</span>
                <span className="how-step-icon">{step.icon}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── Features ──────────────────────────────────────────── */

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
            <ScrollReveal key={f.title} delay={i * 60}>
              <div className="card">
                <span className="card-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            </ScrollReveal>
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
    ? 'curl -sfL https://get.perfmon.qzz.io | bash'
    : `curl -sfL https://get.perfmon.qzz.io | PERFMON_CHANNEL=${channel} bash`

  const winCmd = channel === 'stable'
    ? 'iwr https://get.perfmon.qzz.io/windows -useb | iex'
    : `iwr https://get.perfmon.qzz.io/windows -useb | PERFMON_CHANNEL=${channel} iex`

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

function Floaters() {
  const scrollY = useScrollY()
  const mouse = useMousePos()
  const symbols = ['</>', '{ }', '()', '[]', '#!', '=>', '/*', '*/', '&&', '||']
  return (
    <div className="floaters" aria-hidden="true">
      {symbols.map((s, i) => {
        const driftX = Math.sin(scrollY * 0.001 + i) * 20 + (mouse.x - 0.5) * 40 * (1 + (i % 3) * 0.5)
        const driftY = Math.cos(scrollY * 0.0008 + i * 1.5) * 15
        return (
          <span key={i} className="floater" style={{
            left: `${(i % 5) * 20 + 5}%`,
            top: `${i * 15 + 10}%`,
            transform: `translate(${driftX}px, ${driftY}px)`,
            opacity: 0.04 + (i % 3) * 0.02,
            fontSize: `${12 + (i % 4) * 4}px`,
          }}>{s}</span>
        )
      })}
    </div>
  )
}

/* ─── Footer ────────────────────────────────────────────── */

function Footer() {
  return (
    <footer className="footer">
      <p>Built with <a href="https://go.dev">Go</a>, <a href="https://github.com/charmbracelet/bubbletea">Bubble Tea</a>, and <a href="https://github.com/charmbracelet/lipgloss">Lipgloss</a>.</p>
      <p><a href="https://github.com/GAM3RG33K/perfmon-lite">GitHub</a> · <a href="/privacy.html">Privacy</a> · MIT License</p>
    </footer>
  )
}

/* ─── App ───────────────────────────────────────────────── */

export default function App() {
  const mouse = useMousePos()
  const scrollY = useScrollY()

  return (
    <div className="app">
      <div className="parallax-bg" style={{ transform: `translateY(${scrollY * 0.12}px)` }} />
      <div className="bg-grid" />
      <div className="bg-glow" style={{ transform: `translate(calc(-50% + ${(mouse.x - 0.5) * 20}px), ${(mouse.y - 0.5) * 20}px)` }} />
      <Floaters />

      <Nav />

      <Hero />

      <div className="terminal-wrapper" style={{ perspective: '900px' }}>
        <LiveTerminal mouse={mouse} />
      </div>

      <HowItWorks />
      <Features />
      <Install />
      <Download />
      <QuickStart />
      <Usage />
      <Footer />
    </div>
  )
}
