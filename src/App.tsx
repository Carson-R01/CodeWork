import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import './App.css'

type TestResult = {
  label: string
  passed: boolean
  detail: string
}

type SkillQuestion = {
  topic: string
  prompt: string
  code: string
  options: string[]
  correctIndex: number
  explanation: string
  practice: string
}

const skillQuestions: SkillQuestion[] = [
  {
    topic: 'Arrays',
    prompt: 'What does this expression return?',
    code: '[2, 4, 6].filter((number) => number > 3)',
    options: ['[2, 4, 6]', '[4, 6]', '[2, 4]', '6'],
    correctIndex: 1,
    explanation: 'filter creates a new array containing only items that pass its condition.',
    practice: 'Practice filter, map, and reduce with empty arrays and mixed values.',
  },
  {
    topic: 'Loops',
    prompt: 'Which values are logged by this loop?',
    code: 'for (let i = 1; i <= 3; i++) console.log(i)',
    options: ['0, 1, 2', '1, 2, 3', '1, 2', '2, 3, 4'],
    correctIndex: 1,
    explanation: 'The loop starts at 1 and includes 3 because the condition is i <= 3.',
    practice: 'Trace loop start, stop, and increment values to catch off-by-one errors.',
  },
  {
    topic: 'Async JavaScript',
    prompt: 'What is the order of these console messages?',
    code: "console.log('A')\nPromise.resolve().then(() => console.log('B'))\nconsole.log('C')",
    options: ['A, B, C', 'B, A, C', 'A, C, B', 'C, B, A'],
    correctIndex: 2,
    explanation: 'Promise callbacks run as microtasks after the current synchronous code finishes.',
    practice: 'Predict execution order with promises, then repeat with async/await.',
  },
  {
    topic: 'CSS layout',
    prompt: 'With the default flex-direction, what does this center?',
    code: '.container {\n  display: flex;\n  justify-content: center;\n}',
    options: [
      'Children horizontally along the row',
      'Children vertically along the cross-axis',
      'Text inside each child',
      'The container in the viewport',
    ],
    correctIndex: 0,
    explanation: 'The default flex direction is row, so justify-content centers items horizontally.',
    practice: 'Build a small flexbox layout and compare justify-content with align-items.',
  },
  {
    topic: 'Git',
    prompt: 'You staged a file but have not committed it. How do you unstage it?',
    code: 'git add app.js\n# keep the edits, remove app.js from staging',
    options: [
      'git restore --staged app.js',
      'git clean app.js',
      'git checkout --staged app.js',
      'git commit --undo app.js',
    ],
    correctIndex: 0,
    explanation: 'git restore --staged removes the file from the index without discarding working-tree edits.',
    practice: 'Practice checking git status, staging changes, and safely unstaging a file.',
  },
]

function loadSavedSkillAnswers(): number[] | null {
  const saved = localStorage.getItem('codework-skill-check-answers')
  if (!saved) return null

  try {
    const parsed: unknown = JSON.parse(saved)
    if (
      Array.isArray(parsed) &&
      parsed.length === skillQuestions.length &&
      parsed.every((answer, index) =>
        Number.isInteger(answer) && answer >= 0 && answer < skillQuestions[index].options.length,
      )
    ) {
      return parsed
    }
  } catch {
    return null
  }

  return null
}

const starterCode = `function sumPositive(numbers) {
  // Keep only positive numbers, then return their sum.

}`

const starterBugCode = `function isEven(number) {
  return number % 2 === 1;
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
  const [page, setPage] = useState<'daily' | 'skill-check' | 'fix-bug'>('daily')
  const [code, setCode] = useState(() => localStorage.getItem('codework-daily-code') || starterCode)
  const [bugCode, setBugCode] = useState(() => localStorage.getItem('codework-fix-bug-code') || starterBugCode)
  const [results, setResults] = useState<TestResult[]>([])
  const [bugResults, setBugResults] = useState<TestResult[]>([])
  const [hintVisible, setHintVisible] = useState(false)
  const [bugHintVisible, setBugHintVisible] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)
  const [bugPreviewKey, setBugPreviewKey] = useState(0)
  const [bugRunRequested, setBugRunRequested] = useState(false)
  const [completed, setCompleted] = useState(() => localStorage.getItem('codework-daily-complete') === dateKey)
  const [bugCompleted, setBugCompleted] = useState(() => localStorage.getItem('codework-fix-bug-complete') === dateKey)
  const [bugRewarded, setBugRewarded] = useState(() =>
    localStorage.getItem(`codework-xp-award:${dateKey}:fix-bug-is-even`) === 'true',
  )
  const [xp, setXp] = useState(() => Math.max(0, Number(localStorage.getItem('codework-xp')) || 0))
  const xpRef = useRef(xp)
  const [celebrating, setCelebrating] = useState(false)
  const [skillAnswers, setSkillAnswers] = useState<number[]>([])
  const [savedSkillAnswers, setSavedSkillAnswers] = useState(() => loadSavedSkillAnswers())
  const [skillStage, setSkillStage] = useState<'intro' | 'quiz' | 'results'>(() =>
    loadSavedSkillAnswers() ? 'results' : 'intro',
  )
  const [questionIndex, setQuestionIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [skillAnswerXpAwarded, setSkillAnswerXpAwarded] = useState(false)
  const [completionXpAwarded, setCompletionXpAwarded] = useState(false)

  const awardXp = useCallback((activity: string, amount: number) => {
    const awardKey = `codework-xp-award:${dateKey}:${activity}`
    if (localStorage.getItem(awardKey) === 'true') return false

    localStorage.setItem(awardKey, 'true')
    const nextXp = xpRef.current + amount
    xpRef.current = nextXp
    localStorage.setItem('codework-xp', String(nextXp))
    setXp(nextXp)
    return true
  }, [])

  useEffect(() => {
    localStorage.setItem('codework-daily-code', code)
  }, [code])

  useEffect(() => {
    localStorage.setItem('codework-fix-bug-code', bugCode)
  }, [bugCode])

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

  const bugRunner = useMemo(() => `<!doctype html>
<html>
  <body>
    <script>
      window.addEventListener('message', (event) => {
        if (event.data?.type !== 'run-bug-code') return;
        try {
          const api = new Function(event.data.code + '; return typeof isEven === "function" ? { isEven } : {};')();
          if (!api.isEven) throw new Error('Define an isEven function.');
          const results = [
            { label: 'Recognizes positive even numbers', passed: api.isEven(4) === true, detail: 'isEven(4) should return true' },
            { label: 'Rejects odd numbers', passed: api.isEven(7) === false, detail: 'isEven(7) should return false' },
            { label: 'Handles zero', passed: api.isEven(0) === true, detail: 'isEven(0) should return true' },
            { label: 'Handles negative even numbers', passed: api.isEven(-2) === true, detail: 'isEven(-2) should return true' }
          ];
          parent.postMessage({ type: 'bug-test-results', results }, '*');
        } catch (error) {
          parent.postMessage({ type: 'bug-test-results', results: [
            { label: 'Code runs', passed: false, detail: error instanceof Error ? error.message : String(error) }
          ] }, '*');
        }
      });
    </script>
  </body>
</html>`, [])

  useEffect(() => {
    let celebrationTimer = 0
    const receive = (event: MessageEvent) => {
      if (event.data?.type === 'bug-test-results') {
        const nextResults = event.data.results as TestResult[]
        setBugResults(nextResults)
        if (nextResults.length > 1 && nextResults.every((result) => result.passed)) {
          if (localStorage.getItem('codework-fix-bug-complete') !== dateKey) {
            localStorage.setItem('codework-fix-bug-complete', dateKey)
            setBugCompleted(true)
            setBugRewarded(awardXp('fix-bug-is-even', 15))
          } else {
            setBugCompleted(true)
          }
        }
        return
      }
      if (event.data?.type === 'test-results') {
        const nextResults = event.data.results as TestResult[]
        setResults(nextResults)
        if (nextResults.length > 1 && nextResults.every((result) => result.passed)) {
        if (localStorage.getItem('codework-daily-complete') === dateKey) {
          setCompleted(true)
          return
        }
        localStorage.setItem('codework-daily-complete', dateKey)
        awardXp('daily-warm-up', 25)
        setCompleted(true)
        setCelebrating(true)
        window.clearTimeout(celebrationTimer)
        celebrationTimer = window.setTimeout(() => setCelebrating(false), 2400)
        }
      }
    }
    window.addEventListener('message', receive)
    return () => {
      window.removeEventListener('message', receive)
      window.clearTimeout(celebrationTimer)
    }
  }, [awardXp])

  const runCode = () => {
    setResults([])
    setPreviewKey((key) => key + 1)
  }

  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#challenge-preview')
    if (!frame || page !== 'daily') return
    const send = () => frame.contentWindow?.postMessage({ type: 'run-code', code }, '*')
    const timer = window.setTimeout(send, 100)
    return () => window.clearTimeout(timer)
  }, [code, previewKey, page])

  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#bug-challenge-runner')
    if (!frame || page !== 'fix-bug' || !bugRunRequested) return
    const send = () => {
      frame.contentWindow?.postMessage({ type: 'run-bug-code', code: bugCode }, '*')
      setBugRunRequested(false)
    }
    const timer = window.setTimeout(send, 100)
    return () => window.clearTimeout(timer)
  }, [bugCode, bugPreviewKey, bugRunRequested, page])

  const passedCount = results.filter((result) => result.passed).length

  const shareResult = async () => {
    const squares = results.length
      ? results.map((result) => result.passed ? '🟩' : '🟥').join('')
      : '⬜⬜⬜'
    await navigator.clipboard?.writeText(`CodeWork • ${today}\n${squares}\n${passedCount}/${results.length || 3} tests`)
  }

  const resetCode = () => setCode(starterCode)
  const runBugCode = () => {
    setBugResults([])
    setBugRunRequested(true)
    setBugPreviewKey((key) => key + 1)
  }
  const resetBugCode = () => {
    setBugCode(starterBugCode)
    setBugResults([])
  }

  const startSkillCheck = () => {
    setSkillAnswers([])
    setQuestionIndex(0)
    setSelectedAnswer(null)
    setSkillAnswerXpAwarded(false)
    setCompletionXpAwarded(false)
    setSkillStage('quiz')
  }

  const selectSkillAnswer = (answer: number) => {
    if (selectedAnswer !== null) return
    setSelectedAnswer(answer)
    setSkillAnswers((current) => [...current.slice(0, questionIndex), answer])
    setSkillAnswerXpAwarded(
      answer === skillQuestions[questionIndex].correctIndex &&
      awardXp(`skill-question-${questionIndex}`, 5),
    )
  }

  const advanceSkillCheck = () => {
    if (selectedAnswer === null) return
    if (questionIndex === skillQuestions.length - 1) {
      localStorage.setItem('codework-skill-check-answers', JSON.stringify(skillAnswers))
      setSavedSkillAnswers(skillAnswers)
      setCompletionXpAwarded(awardXp('skill-check-complete', 20))
      setSkillStage('results')
      return
    }
    setQuestionIndex((current) => current + 1)
    setSelectedAnswer(null)
    setSkillAnswerXpAwarded(false)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <a className="brand" href="#" aria-label="CodeWork home">
            <span className="brand-mark"><span>&lt;/&gt;</span></span>
            <span>CodeWork</span>
          </a>

          <nav className="main-nav" aria-label="Main navigation">
            <button type="button" className={`nav-item ${page === 'daily' ? 'active' : ''}`} aria-current={page === 'daily' ? 'page' : undefined} onClick={() => setPage('daily')}><Icon name="spark" /><span>Daily warm-up</span></button>
            <button type="button" className={`nav-item ${page === 'skill-check' ? 'active' : ''}`} aria-current={page === 'skill-check' ? 'page' : undefined} onClick={() => setPage('skill-check')}><Icon name="target" /><span>Skill check</span></button>
            <button type="button" className={`nav-item ${page === 'fix-bug' ? 'active' : ''}`} aria-current={page === 'fix-bug' ? 'page' : undefined} onClick={() => setPage('fix-bug')}><Icon name="code" /><span>Fix a bug</span></button>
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
            <p className="eyebrow">
              {page === 'daily' ? 'DAILY WARM-UP' : page === 'skill-check' ? 'UNRUST SKILL CHECK' : 'FIX THE BUG'}
            </p>
            <h1>
              {page === 'daily' ? "Today's challenge" : page === 'skill-check' ? 'Find your sharp edges' : 'Debug a function'}
            </h1>
          </div>
          <div className="top-actions">
            <div className="xp-pill" aria-label={`${xp} experience points`}><Icon name="spark" /><strong>{xp} XP</strong></div>
            {page !== 'skill-check' && (
              <>
                <button className="icon-button" type="button" aria-label="Reset code" onClick={page === 'daily' ? resetCode : resetBugCode}><Icon name="reset" /></button>
                <button className="run-button" type="button" onClick={page === 'daily' ? runCode : runBugCode}>
                  <Icon name="play" /> {page === 'daily' ? 'Run code' : 'Run tests'} <kbd>⌘ ↵</kbd>
                </button>
              </>
            )}
          </div>
        </header>

        {page === 'daily' ? (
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
        ) : page === 'skill-check' ? (
          <section className="skill-page">
            {skillStage === 'intro' && (
              <div className="skill-intro-grid">
                <article className="skill-intro-card">
                  <span className="skill-overline"><Icon name="clock" /> ABOUT 3 MINUTES · 5 QUESTIONS</span>
                  <h2>A quick check-in, not a test.</h2>
                  <p>See what still feels familiar and what could use a little practice. No grades, just a useful starting point.</p>
                  <p className="skill-xp-note">Earn 5 XP for each correct answer and 20 XP for finishing. Each reward is available once per day.</p>
                  <div className="skill-topic-list">
                    {skillQuestions.map((question) => <span className="skill-topic-chip" key={question.topic}>{question.topic}</span>)}
                  </div>
                  <button className="run-button skill-start-button" type="button" onClick={startSkillCheck}>
                    <Icon name="play" /> Start skill check
                  </button>
                </article>
                <aside className="skill-aside-card">
                  <div className="skill-aside-icon"><Icon name="target" /></div>
                  <h3>A map, not a score</h3>
                  <p>At the end, you&apos;ll get a topic-by-topic snapshot and a short practice plan for the areas you want to refresh.</p>
                  <div className="skill-aside-facts">
                    <span><strong>5</strong> core topics</span>
                    <span><strong>1</strong> question each</span>
                    <span><strong>0</strong> pressure</span>
                  </div>
                </aside>
              </div>
            )}

            {skillStage === 'quiz' && (
              <div className="skill-quiz-grid">
                <article className="skill-question-card">
                  <div className="skill-question-progress">
                    <span>QUESTION {questionIndex + 1} OF {skillQuestions.length}</span>
                    <div className="skill-progress-track"><span style={{ width: `${((questionIndex + 1) / skillQuestions.length) * 100}%` }} /></div>
                  </div>
                  <span className="skill-topic-label">{skillQuestions[questionIndex].topic}</span>
                  <h2>{skillQuestions[questionIndex].prompt}</h2>
                  <pre className="skill-code"><code>{skillQuestions[questionIndex].code}</code></pre>
                  <div className="skill-options" role="group" aria-label="Answer choices">
                    {skillQuestions[questionIndex].options.map((option, index) => {
                      const correct = selectedAnswer !== null && index === skillQuestions[questionIndex].correctIndex
                      const incorrect = selectedAnswer === index && !correct
                      return (
                        <button
                          type="button"
                          className={`skill-option ${correct ? 'correct' : ''} ${incorrect ? 'incorrect' : ''}`}
                          key={option}
                          onClick={() => selectSkillAnswer(index)}
                          disabled={selectedAnswer !== null}
                          aria-pressed={selectedAnswer === index}
                        >
                          <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                          <span>{option}</span>
                          {correct && <Icon name="check" />}
                        </button>
                      )
                    })}
                  </div>
                  {selectedAnswer !== null && (
                    <div className={`skill-feedback ${selectedAnswer === skillQuestions[questionIndex].correctIndex ? 'feedback-correct' : 'feedback-review'}`} role="status">
                      <strong>
                        {selectedAnswer !== skillQuestions[questionIndex].correctIndex
                          ? 'Good one to review.'
                          : skillAnswerXpAwarded
                            ? 'You got it. +5 XP!'
                            : 'Correct! You already earned XP for this topic today.'}
                      </strong>
                      <span>{skillQuestions[questionIndex].explanation}</span>
                    </div>
                  )}
                  <div className="skill-question-footer">
                    <span>{questionIndex + 1} / {skillQuestions.length}</span>
                    <button className="run-button" type="button" onClick={advanceSkillCheck} disabled={selectedAnswer === null}>
                      {questionIndex === skillQuestions.length - 1 ? 'See my map' : 'Next topic'}
                    </button>
                  </div>
                </article>
                <aside className="skill-progress-card">
                  <h3>Your topic map</h3>
                  {skillQuestions.map((question, index) => (
                    <div className={`skill-progress-topic ${index === questionIndex ? 'current' : ''} ${index < questionIndex ? 'visited' : ''}`} key={question.topic}>
                      <span className="topic-step">{index < questionIndex ? <Icon name="check" /> : index + 1}</span>
                      <span>{question.topic}</span>
                    </div>
                  ))}
                </aside>
              </div>
            )}

            {skillStage === 'results' && (
              <div className="skill-results-grid">
                <article className="skill-results-card">
                  <div className="skill-score-heading">
                    <div>
                      <span className="skill-overline"><Icon name="target" /> YOUR SKILL MAP</span>
                      <h2>{skillQuestions.filter((question, index) => savedSkillAnswers?.[index] === question.correctIndex).length} of {skillQuestions.length} feeling familiar</h2>
                    </div>
                    <div className="skill-score-circle">
                      <strong>{Math.round((skillQuestions.filter((question, index) => savedSkillAnswers?.[index] === question.correctIndex).length / skillQuestions.length) * 100)}%</strong>
                      <span>today</span>
                    </div>
                  </div>
                  <p className="skill-result-subtitle">A snapshot of what feels fresh and what may benefit from a quick refresher.</p>
                  {completionXpAwarded && (
                    <div className="skill-completion-reward earned">
                      <Icon name="spark" />
                      <span>Skill check complete · +20 XP</span>
                    </div>
                  )}
                  <div className="skill-map-list">
                    {skillQuestions.map((question, index) => {
                      const gotIt = savedSkillAnswers?.[index] === question.correctIndex
                      return (
                        <div className="skill-map-row" key={question.topic}>
                          <div className="skill-map-topline">
                            <strong>{question.topic}</strong>
                            <span className={gotIt ? 'map-solid' : 'map-review'}>{gotIt ? 'Feeling solid' : 'Worth a refresh'}</span>
                          </div>
                          <div className="skill-map-track"><span className={gotIt ? 'map-fill-solid' : 'map-fill-review'} style={{ width: gotIt ? '100%' : '18%' }} /></div>
                        </div>
                      )
                    })}
                  </div>
                </article>
                <aside className="skill-plan-card">
                  <span className="skill-overline"><Icon name="spark" /> YOUR PRACTICE PLAN</span>
                  <h3>{skillQuestions.some((question, index) => savedSkillAnswers?.[index] !== question.correctIndex) ? 'A few small reps will help.' : 'Keep your skills warm.'}</h3>
                  {skillQuestions.some((question, index) => savedSkillAnswers?.[index] !== question.correctIndex) ? (
                    <ol className="practice-list">
                      {skillQuestions
                        .filter((question, index) => savedSkillAnswers?.[index] !== question.correctIndex)
                        .map((question) => <li key={question.topic}><strong>{question.topic}</strong><span>{question.practice}</span></li>)}
                    </ol>
                  ) : (
                    <p className="practice-all-solid">All five topics look familiar. Try a mixed challenge this week to keep them sharp.</p>
                  )}
                  <button className="secondary-button" type="button" onClick={startSkillCheck}><Icon name="reset" /> Retake skill check</button>
                </aside>
              </div>
            )}
          </section>
        ) : (
          <section className="challenge-grid bug-challenge-grid">
            <article className="challenge-card">
              <div className="challenge-meta">
                <span className="topic-badge">JavaScript</span>
                <span className="difficulty"><span /> DEBUG</span>
                <span className="duration"><Icon name="clock" /> 5 min</span>
              </div>
              <h2>Find the even-number bug</h2>
              <p className="prompt">This function returns <code>true</code> for odd numbers instead of even ones. Fix it so it correctly identifies even integers.</p>
              <div className="example bug-example">
                <span>Expected</span>
                <code>isEven(4) <b>→</b> true</code>
                <code>isEven(7) <b>→</b> false</code>
              </div>
              <div className="hint-section">
                <button type="button" className="hint-button" onClick={() => setBugHintVisible((visible) => !visible)}>
                  <Icon name="hint" /> {bugHintVisible ? 'Hide hint' : 'Need a hint?'}
                </button>
                {bugHintVisible && <p className="hint-copy">The remainder of an even integer divided by 2 is <code>0</code>.</p>}
              </div>
              <div className="editor-panel">
                <div className="editor-toolbar">
                  <span><span className="language-dot" /> bug.js</span>
                  <span>JavaScript</span>
                </div>
                <Editor
                  height="310px"
                  defaultLanguage="javascript"
                  theme="codework-light"
                  value={bugCode}
                  onChange={(value) => setBugCode(value || '')}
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
            <aside className="results-column bug-results-column">
              <section className="tests-card">
                <div className="panel-heading">
                  <h3>Bug checks</h3>
                  {bugResults.length > 0 && <span className={bugResults.every((result) => result.passed) ? 'all-passed' : ''}>{bugResults.filter((result) => result.passed).length}/{bugResults.length} passed</span>}
                </div>
                {bugResults.length === 0 ? (
                  <div className="tests-empty">
                    <div className="tests-empty-icon"><Icon name="code" /></div>
                    <p>Run the tests to check your fix</p>
                  </div>
                ) : (
                  <div className="test-list" aria-live="polite">
                    {bugResults.map((result) => (
                      <div className={`test-row ${result.passed ? 'passed' : 'failed'}`} key={result.label}>
                        <span className="test-status"><Icon name={result.passed ? 'check' : 'reset'} /></span>
                        <div><strong>{result.label}</strong><span>{result.detail}</span></div>
                      </div>
                    ))}
                  </div>
                )}
                {bugCompleted && bugResults.length > 0 && bugResults.every((result) => result.passed) && (
                  <div className="reward-banner">
                    <div className="reward-icon"><Icon name="spark" /></div>
                    <div className="reward-copy"><strong>Bug fixed!</strong><span>{bugRewarded ? 'Daily reward claimed' : 'You solved it today'}</span></div>
                    <span className="reward-points">{bugRewarded ? '+15 XP' : 'Done'}</span>
                  </div>
                )}
              </section>
              <p className="bug-sandbox-note"><Icon name="check" /> Your code runs in an isolated sandbox. Fix the bug, then run all four checks.</p>
            </aside>
            <iframe
              className="sandbox-runner"
              id="bug-challenge-runner"
              title="Sandboxed bug challenge test runner"
              sandbox="allow-scripts"
              srcDoc={bugRunner}
              key={bugPreviewKey}
              aria-hidden="true"
              tabIndex={-1}
            />
          </section>
        )}
      </main>
    </div>
  )
}

export default App
