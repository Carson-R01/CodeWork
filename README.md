# CodeWork

CodeWork is a daily coding warm-up app for practicing JavaScript in a focused, low-pressure challenge.

## Features

- Monaco editor with a live, sandboxed output panel
- Automatic tests with pass/fail feedback
- Daily warm-up and bug-fix challenges rotate by local calendar day and refresh at midnight; drafts and rewards are day-scoped
- Hints and a shareable completion result
- XP rewards for completing warm-ups and skill-check activities, saved locally in the browser
- Five-topic skill check with a personalized practice plan
- Fix-the-bug challenge with sandboxed tests and XP rewards
- Independent, progressive frontend roadmap with mini-lessons before challenges and randomized five-question multiple-choice section tests; pass with 3 correct answers to unlock the next section
- Framework lessons are source-checked exercises; framework compilers and build tools are not loaded in the browser sandbox
- Responsive layout

## Getting started

Requirements: Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To verify a production build:

```sh
npm run build
npm run lint
```

Code drafts, skill check results, roadmap progress, and XP are stored in the browser's local storage; there is no account or backend.
