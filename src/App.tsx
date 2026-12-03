import { useEffect, useMemo, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import './App.css'

type TestResult = {
  label: string
  passed: boolean
  detail: string
}

const starterCode = `function sumPositive(numbers) {
  // Keep only positive numbers, then return their sum.

}`

const now = new Date()
const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const today = new Date().toLocaleDateString('en-US', {
  month: 'long',
  day: 'numeric',
})

function Icon({ name }: { name: 'spark' | 'flame' | 'target' | 'calendar' | 'code' | 'check' | 'clock' | 'play' | 'hint' | 'share' | 'reset' }) {
  const paths = {
    spark: <><path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z"/></>,
    flame: <path d="M12.8 2.5c.7 3.7-.9 5.2-2.2 7.2-1.1 1.7-1.1 3.2.2 4.5.8-2 2-3.4 3.6-4.7.1 3.1 2.1 4.7 2.1 7.1A6 6 0 0 1 4.5 14c0-3 1.7-5.6 4.3-7.5-.2 2.1.3 3.3 1.2 4.1-.2-3.2-.1-5.9 2.8-8.1Z"/>,
    target: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
    code: <><path d="m8 9-4 3 4 3M16 9l4 3-4 3M14 5l-4 14"/></>,
    check: <path d="m5 12 4 4L19 7"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    play: <path d="m9 7 8 5-8 5V7Z"/>,
    hint: <><path d="M9 18h6M10 22h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-1 .8-1.5 1.7-1.5 3h-4c0-1.3-.5-2.2-1.5-3Z"/></>,
    share: <><circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5M8 13l8 5"/></>,
    reset: <><path d="M4 11a8 8 0 1 1 2.3 7"/><path d="M4 4v7h7"/></>,
  }

  return (
    <svg className={`icon icon-${name}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}

function App() {
  const [code, setCode] = useState(() => localStorage.getItem('codework-daily-code') || starterCode)
  const [results, setResults] = useState<TestResult[]>([])
  const [hintVisible, setHintVisible] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)
  const [completed, setCompleted] = useState(() => localStorage.getItem('codework-daily-complete') === dateKey)
  const [xp, setXp] = useState(() => Math.max(0, Number(localStorage.getItem('codework-xp')) || 0))
  const xpRef = useRef(xp)
  const [celebrating, setCelebrating] = useState(false)

  useEffect(() => {
    localStorage.setItem('codework-daily-code', code)
  }, [code])

  const preview = useMemo(() => `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f8fafc; font-family: Inter, system-ui, sans-serif; color: #172033; }
      .preview-card { width: min(330px, calc(100% - 32px)); border: 1px solid #e5e7eb; border-radius: 16px; background: white; padding: 28px; box-shadow: 0 12px 32px rgba(31, 41, 55, .08); }
      .preview-card span { display:block; color:#6b7280; font-size:13px; margin-bottom:8px; }
      .preview-card strong { display:block; overflow-wrap:anywhere; white-space:pre-line; font-size:34px; letter-spacing:-1px; }
      .preview-card strong.output-idle { font-size:12px; line-height:1.5; letter-spacing:0; font-weight:500; color:#8a93a3; }
      .preview-error { color:#b42318; font-size:13px; }
    </style>
  </head>
  <body>
    <div class="preview-card">
      <span>Console output</span>
      <strong id="preview-value" class="output-idle">Add a console.log(...) call in the editor</strong>
    </div>
    <script>
      const output = document.querySelector('#preview-value');
      window.addEventListener('message', (event) => {
        if (event.data?.type !== 'run-code') return;
        const messages = [];
        const originalLog = console.log;
        console.log = (...args) => messages.push(args.map(String).join(' '));
        try {
          const api = new Function(event.data.code + '; return typeof sumPositive === "function" ? { sumPositive } : {};')();
          if (!api.sumPositive) throw new Error('Define a sumPositive function.');
          const tests = [
            { label: 'Adds positive numbers', passed: api.sumPositive([1, -4, 3, 8]) === 12, detail: 'sumPositive([1, -4, 3, 8]) should equal 12' },
            { label: 'Ignores negative numbers', passed: api.sumPositive([-2, -7, -1]) === 0, detail: 'An array with no positives should return 0' },
            { label: 'Handles an empty array', passed: api.sumPositive([]) === 0, detail: 'An empty array should return 0' }
          ];
          output.className = messages.length ? '' : 'output-idle';
          output.textContent = messages.length ? messages.join('\\n') : 'Add console.log(sumPositive([...])) to show a result';
          parent.postMessage({ type: 'test-results', results: tests }, '*');
        } catch (error) {
          output.textContent = error.message;
          output.className = 'preview-error';
          parent.postMessage({ type: 'test-results', results: [
            { label: 'Code runs', passed: false, detail: error.message }
          ] }, '*');
        } finally {
          console.log = originalLog;
        }
      });
    </script>
  </body>
</html>`, [])

  useEffect(() => {
    let celebrationTimer = 0
    const receive = (event: MessageEvent) => {
      if (event.data?.type !== 'test-results') return
      const nextResults = event.data.results as TestResult[]
      setResults(nextResults)
      if (nextResults.length > 1 && nextResults.every((result) => result.passed)) {
        if (localStorage.getItem('codework-daily-complete') === dateKey) {
          setCompleted(true)
          return
        }
        localStorage.setItem('codework-daily-complete', dateKey)
        const nextXp = xpRef.current + 25
        xpRef.current = nextXp
        localStorage.setItem('codework-xp', String(nextXp))
        setXp(nextXp)
        setCompleted(true)
        setCelebrating(true)
        window.clearTimeout(celebrationTimer)
        celebrationTimer = window.setTimeout(() => setCelebrating(false), 2400)
      }
    }
    window.addEventListener('message', receive)
    return () => {
      window.removeEventListener('message', receive)
      window.clearTimeout(celebrationTimer)
    }
  }, [])

  const runCode = () => {
    setResults([])
    setPreviewKey((key) => key + 1)
  }

  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#challenge-preview')
    if (!frame) return
    const send = () => frame.contentWindow?.postMessage({ type: 'run-code', code }, '*')
    const timer = window.setTimeout(send, 100)
    return () => window.clearTimeout(timer)
  }, [code, previewKey])

  const passedCount = results.filter((result) => result.passed).length

  const shareResult = async () => {
    const squares = results.length
      ? results.map((result) => result.passed ? '🟩' : '🟥').join('')
      : '⬜⬜⬜'
    await navigator.clipboard?.writeText(`CodeWork • ${today}\n${squares}\n${passedCount}/${results.length || 3} tests`)
  }

  const resetCode = () => setCode(starterCode)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <a className="brand" href="#" aria-label="CodeWork home">
            <span className="brand-mark"><span>&lt;/&gt;</span></span>
            <span>CodeWork</span>
          </a>

          <nav className="main-nav" aria-label="Main navigation">
            <a className="nav-item active" href="#"><Icon name="spark" /><span>Daily warm-up</span></a>
            <a className="nav-item" href="#"><Icon name="target" /><span>Skill check</span></a>
            <a className="nav-item" href="#"><Icon name="code" /><span>Fix a bug</span></a>
            <a className="nav-item" href="#"><Icon name="calendar" /><span>Challenges</span></a>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="streak-card">
            <div className="streak-icon"><Icon name="flame" /></div>
            <div><strong>3 day streak</strong><span>Keep it going</span></div>
          </div>
          <div className="profile">
            <div className="avatar">JC</div>
            <div><strong>Jamie Chen</strong><span>Level 4</span></div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">DAILY WARM-UP</p>
            <h1>Today&apos;s challenge</h1>
          </div>
          <div className="top-actions">
            <div className="xp-pill" aria-label={`${xp} experience points`}><Icon name="spark" /><strong>{xp} XP</strong></div>
            <button className="icon-button" type="button" aria-label="Reset code" onClick={resetCode}><Icon name="reset" /></button>
            <button className="run-button" type="button" onClick={runCode}><Icon name="play" /> Run code <kbd>⌘ ↵</kbd></button>
          </div>
        </header>

        <section className="challenge-grid">
          <article className="challenge-card">
            <div className="challenge-meta">
              <span className="topic-badge">JavaScript</span>
              <span className="difficulty"><span /> EASY</span>
              <span className="duration"><Icon name="clock" /> 8 min</span>
            </div>

            <h2>Sum only the positive numbers</h2>
            <p className="prompt">
              Write a function that receives an array of numbers and returns the sum of all positive values.
            </p>

            <div className="example">
              <span>Example</span>
              <code>sumPositive([1, -4, 3, 8]) <b>→</b> 12</code>
            </div>
            <p className="output-help">To see your own array&apos;s result, add <code>console.log(sumPositive([3, -4, 89, 9]))</code> in the editor.</p>

            <div className="hint-section">
              <button type="button" className="hint-button" onClick={() => setHintVisible((visible) => !visible)}>
                <Icon name="hint" /> {hintVisible ? 'Hide hint' : 'Need a hint?'}
              </button>
              {hintVisible && <p className="hint-copy">Start with a total of <code>0</code>, then add each number only when it is greater than <code>0</code>.</p>}
            </div>

            <div className="editor-panel">
              <div className="editor-toolbar">
                <span><span className="language-dot" /> solution.js</span>
                <span>JavaScript</span>
              </div>
              <Editor
                height="310px"
                defaultLanguage="javascript"
                theme="codework-light"
                value={code}
                onChange={(value) => setCode(value || '')}
                beforeMount={(monaco) => {
                  monaco.editor.defineTheme('codework-light', {
                    base: 'vs',
                    inherit: true,
                    rules: [],
                    colors: {
                      'editor.background': '#fbfcfe',
                      'editorLineNumber.foreground': '#9aa3b2',
                      'editor.lineHighlightBackground': '#f3f5f8',
                    },
                  })
                }}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineHeight: 22,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  scrollBeyondLastLine: false,
                  padding: { top: 16 },
                  tabSize: 2,
                  automaticLayout: true,
                  overviewRulerLanes: 0,
                  lineNumbersMinChars: 3,
                }}
              />
            </div>
          </article>

          <aside className="results-column">
            <section className="preview-card">
              <div className="panel-heading"><h3>Your output</h3><span>On run</span></div>
              <iframe
                id="challenge-preview"
                title="Challenge preview"
                sandbox="allow-scripts"
                srcDoc={preview}
                key={previewKey}
              />
            </section>

            <section className="tests-card">
              <div className="panel-heading">
                <h3>Test results</h3>
                {results.length > 0 && <span className={passedCount === results.length ? 'all-passed' : ''}>{passedCount}/{results.length} passed</span>}
              </div>

              {results.length === 0 ? (
                <div className="tests-empty">
                  <div className="tests-empty-icon"><Icon name="code" /></div>
                  <p>Run your code to see test results</p>
                </div>
              ) : (
                <div className="test-list">
                  {results.map((result) => (
                    <div className={`test-row ${result.passed ? 'passed' : 'failed'}`} key={result.label}>
                      <span className="test-status"><Icon name={result.passed ? 'check' : 'reset'} /></span>
                      <div><strong>{result.label}</strong><span>{result.detail}</span></div>
                    </div>
                  ))}
                </div>
              )}

              {completed && results.length > 0 && passedCount === results.length && (
                <div className={`reward-banner ${celebrating ? 'celebrating' : ''}`} role="status" aria-live="polite">
                  <div className="reward-icon"><Icon name="spark" /></div>
                  <div className="reward-copy"><strong>Challenge complete!</strong><span>You earned today&apos;s reward</span></div>
                  <span className="reward-points">+25 XP</span>
                </div>
              )}

              {completed && results.length > 0 && (
                <button type="button" className="share-button" onClick={shareResult}><Icon name="share" /> Share result</button>
              )}
            </section>
          </aside>
        </section>
      </main>
    </div>
  )
}

export default App
