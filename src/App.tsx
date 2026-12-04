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

type AppPage = 'daily' | 'skill-check' | 'fix-bug' | 'challenges'
type RoadmapChallenge = {
  id: string
  title: string
  description: string
  stage: string
  subject: string
  difficulty: 'Easy' | 'Medium'
  duration: string
  task: string
  starterCode?: string
  hint?: string
  language?: 'html' | 'javascript' | 'typescript' | 'plaintext'
  sourceOnly?: boolean
  playable: boolean
}

const roadmapStages = [
  { id: 'html', title: 'HTML Foundations', description: 'Create pages with headings, landmarks, images, links, lists, and forms.' },
  { id: 'css', title: 'CSS & Layout', description: 'Style pages, create layouts, and make them work on every screen.' },
  { id: 'javascript', title: 'JavaScript Essentials', description: 'Add logic, work with data, and bring pages to life.' },
  { id: 'workflow', title: 'Tools & Workflow', description: 'Use Git confidently and build maintainable projects.' },
  { id: 'frameworks', title: 'Frameworks & Beyond', description: 'Move from web fundamentals into modern frontend frameworks.' },
  { id: 'production', title: 'Test & Ship', description: 'Make your work accessible, reliable, and ready for real users.' },
]

const roadmapChallenges: RoadmapChallenge[] = [
  {
    id: 'html-first-page',
    stage: 'html',
    title: 'Your first web page',
    description: 'Add a page heading and a short introduction using HTML.',
    subject: 'HTML',
    difficulty: 'Easy',
    duration: '5 min',
    task: 'Create a non-empty <h1> and a non-empty <p> inside the page body. This challenge is independent of the daily warm-up.',
    starterCode: '<!doctype html>\n<html>\n  <head>\n    <title>My first page</title>\n  </head>\n  <body>\n    <!-- Add an h1 and a paragraph -->\n  </body>\n</html>',
    hint: 'Use an opening tag and a closing tag, like <h1>My page</h1>.',
    playable: true,
  },
  {
    id: 'html-semantic-structure',
    stage: 'html',
    title: 'Give your page structure',
    description: 'Organize content with header, main, and footer landmarks.',
    subject: 'HTML',
    difficulty: 'Easy',
    duration: '7 min',
    task: 'Use semantic <header>, <main>, and <footer> elements to organize the page.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <!-- Add a header, main area, and footer -->\n  </body>\n</html>',
    hint: 'These are HTML elements, not class names. Put the main page content inside <main>.',
    playable: true,
  },
  {
    id: 'html-image-alt',
    stage: 'html',
    title: 'Add an image with useful alt text',
    description: 'Add accessible text to an image and see it render in the preview.',
    subject: 'HTML · Images',
    difficulty: 'Easy',
    duration: '6 min',
    task: 'Give the profile illustration descriptive alternative text. The image source is already included so you can focus on the img element and alt attribute.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <h1>My profile</h1>\n    <img\n      src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 180 110\'%3E%3Crect width=\'180\' height=\'110\' rx=\'14\' fill=\'%23eeeafd\'/%3E%3Ccircle cx=\'90\' cy=\'38\' r=\'19\' fill=\'%237c5cff\'/%3E%3Cpath d=\'M46 104c4-26 20-40 44-40s40 14 44 40\' fill=\'%237c5cff\'/%3E%3C/svg%3E"\n      alt=""\n      width="180"\n      height="110"\n    >\n  </body>\n</html>',
    hint: 'Describe what the illustration communicates in a few words. If an image is only decorative, an empty alt attribute is appropriate.',
    playable: true,
  },
  {
    id: 'html-links',
    stage: 'html',
    title: 'Connect pages with links',
    description: 'Create a useful in-page link with clear link text.',
    subject: 'HTML · Links',
    difficulty: 'Easy',
    duration: '6 min',
    task: 'Add an anchor that links to the About section below. Give the link a clear, descriptive label.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <nav>\n      <a href=""> </a>\n    </nav>\n    <main>\n      <section id="about">\n        <h1>About this page</h1>\n        <p>Practice building links that help people find their way.</p>\n      </section>\n    </main>\n  </body>\n</html>',
    hint: 'Point the href at the section id with href="#about", then add text between the anchor tags.',
    playable: true,
  },
  {
    id: 'html-lists',
    stage: 'html',
    title: 'Build a list',
    description: 'Turn several related items into a meaningful HTML list.',
    subject: 'HTML · Lists',
    difficulty: 'Easy',
    duration: '5 min',
    task: 'Add at least three non-empty list items inside the unordered list.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <h1>Things I want to learn</h1>\n    <ul>\n      <!-- Add three or more li elements -->\n    </ul>\n  </body>\n</html>',
    hint: 'Put each item inside its own <li> element, nested between the <ul> tags.',
    playable: true,
  },
  {
    id: 'html-forms',
    stage: 'html',
    title: 'Create an accessible form',
    description: 'Connect a label to an input and add a submit button.',
    subject: 'HTML · Forms',
    difficulty: 'Easy',
    duration: '8 min',
    task: 'Add visible label text connected to the email input, then give the form a submit button.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <h1>Join the newsletter</h1>\n    <form>\n      <label for="email"></label>\n      <input id="email" type="email">\n      <button type="submit"></button>\n    </form>\n  </body>\n</html>',
    hint: 'The label for value must match the input id. Put readable text inside both the label and button.',
    playable: true,
  },
  {
    id: 'css-profile-card',
    stage: 'css',
    title: 'Style a profile card',
    description: 'Use a few CSS properties to turn plain content into a card.',
    subject: 'CSS',
    difficulty: 'Easy',
    duration: '8 min',
    task: 'Add a .profile-card rule with padding and rounded corners. Keep the existing profile content.',
    starterCode: '<!doctype html>\n<html>\n  <head>\n    <style>\n      /* Style .profile-card with padding and border-radius */\n    </style>\n  </head>\n  <body>\n    <article class="profile-card">\n      <h1>Alex Morgan</h1>\n      <p>Learning frontend development</p>\n    </article>\n  </body>\n</html>',
    hint: 'A CSS rule starts with .profile-card { ... }. Try padding: 24px; and border-radius: 12px;.',
    playable: true,
  },
  {
    id: 'css-flexbox-layout',
    stage: 'css',
    title: 'Line up items with Flexbox',
    description: 'Arrange a navigation row and learn the main axis.',
    subject: 'CSS',
    difficulty: 'Medium',
    duration: '10 min',
    task: 'Add a .navigation rule that lays its links out in one row with Flexbox. Keep the links readable and evenly spaced.',
    starterCode: '<!doctype html>\n<html>\n  <head>\n    <style>\n      .navigation {\n        /* Add Flexbox layout and spacing */\n      }\n    </style>\n  </head>\n  <body>\n    <nav class="navigation">\n      <a href="#home">Home</a>\n      <a href="#courses">Courses</a>\n      <a href="#about">About</a>\n    </nav>\n  </body>\n</html>',
    hint: 'Use display: flex and a gap declaration in .navigation. Align items along the cross-axis with align-items.',
    playable: true,
  },
  {
    id: 'css-responsive-layout',
    stage: 'css',
    title: 'Make it fit every screen',
    description: 'Use flexible sizing and media queries for a mobile-friendly layout.',
    subject: 'CSS',
    difficulty: 'Medium',
    duration: '12 min',
    task: 'Create a two-column card layout on wide screens, then switch to one column on screens 600px wide or narrower.',
    starterCode: '<!doctype html>\n<html>\n  <head>\n    <style>\n      .cards {\n        /* Create a two-column grid */\n      }\n      .card { padding: 16px; border: 1px solid #ccc; }\n      @media (max-width: 600px) {\n        /* Switch to one column */\n      }\n    </style>\n  </head>\n  <body>\n    <main class="cards">\n      <article class="card"><h2>Learn HTML</h2><p>Structure a page.</p></article>\n      <article class="card"><h2>Learn CSS</h2><p>Style a page.</p></article>\n    </main>\n  </body>\n</html>',
    hint: 'Use display: grid and grid-template-columns on .cards. In the media query set grid-template-columns to 1fr.',
    playable: true,
  },
  {
    id: 'js-values',
    stage: 'javascript',
    title: 'Work with values',
    description: 'Practice variables, strings, numbers, and simple expressions.',
    subject: 'JavaScript',
    difficulty: 'Easy',
    duration: '8 min',
    task: 'Set the learner name and completed lesson count. Use a template string to update the page with a personalized progress message.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <p id="progress"></p>\n    <script>\n      const learner = "Ada";\n      const completedLessons = 3;\n      document.querySelector("#progress").textContent = ""; // Build a message with both values\n    </script>\n  </body>\n</html>',
    hint: 'Try a template string such as `Ada has finished 3 lessons.` and assign it to textContent.',
    playable: true,
  },
  {
    id: 'js-functions',
    stage: 'javascript',
    title: 'Write your first functions',
    description: 'Turn repeated steps into reusable functions.',
    subject: 'JavaScript',
    difficulty: 'Easy',
    duration: '10 min',
    task: 'Write a reusable formatGreeting function that accepts a name and returns a greeting. Keep the call at the bottom so the result can be checked.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <script>\n      function formatGreeting(name) {\n        // Return a friendly greeting that includes name\n      }\n      const greeting = formatGreeting("Mina");\n    </script>\n  </body>\n</html>',
    hint: 'Return a string from the function. The checker will try several names, including an empty string.',
    playable: true,
  },
  {
    id: 'js-arrays',
    stage: 'javascript',
    title: 'Transform an array',
    description: 'Use loops and array methods to work with collections.',
    subject: 'JavaScript',
    difficulty: 'Medium',
    duration: '12 min',
    task: 'Complete getCompletedTitles so it returns the titles of completed lessons only. Use filter and map, and do not change the source data.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <script>\n      const lessons = [\n        { title: "HTML", completed: true },\n        { title: "CSS", completed: false },\n        { title: "JavaScript", completed: true },\n      ];\n      function getCompletedTitles(items) {\n        // Return the completed lesson titles\n      }\n    </script>\n  </body>\n</html>',
    hint: 'Chain filter to keep completed lessons, then map to return each lesson title.',
    playable: true,
  },
  {
    id: 'js-dom',
    stage: 'javascript',
    title: 'Make a page interactive',
    description: 'Select elements and respond to a user action.',
    subject: 'Browser APIs',
    difficulty: 'Medium',
    duration: '15 min',
    task: 'Add a click event listener to the button. Each click should increase the displayed count by one.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <button id="add" type="button">Add one</button>\n    <p>Count: <span id="count">0</span></p>\n    <script>\n      let count = 0;\n      // Select the button and count, then update the count on each click\n    </script>\n  </body>\n</html>',
    hint: 'Use addEventListener("click", ...) and update the span text after incrementing count.',
    playable: true,
  },
  {
    id: 'js-async',
    stage: 'javascript',
    title: 'Understand asynchronous code',
    description: 'Work with promises, async functions, and loading states.',
    subject: 'JavaScript',
    difficulty: 'Medium',
    duration: '15 min',
    task: 'Implement loadLesson to asynchronously return the lesson object. Use async/await and handle a rejected promise with a clear error message.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <script>\n      async function loadLesson(lessonPromise = Promise.resolve({ title: "Async JavaScript", duration: 15 })) {\n        try {\n          // Await and return the lesson\n        } catch (error) {\n          // Return an object containing the error message\n        }\n      }\n    </script>\n  </body>\n</html>',
    hint: 'Await lessonPromise inside the async function and return the resulting object.',
    playable: true,
  },
  {
    id: 'git-basics',
    stage: 'workflow',
    title: 'Save your work with Git',
    description: 'Practice status, staging, commits, and safe changes.',
    subject: 'Git',
    difficulty: 'Easy',
    duration: '10 min',
    task: 'Write the safe command sequence to inspect changes, stage only index.html, review the staged diff, and commit it with a message.',
    starterCode: 'git status\n# Add the remaining commands in order',
    hint: 'Use git add index.html, git diff --staged, and git commit -m "Add profile page". These are practice commands only; nothing runs on your computer.',
    language: 'plaintext',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'react-components',
    stage: 'frameworks',
    title: 'Build your first React component',
    description: 'Turn a familiar HTML pattern into a reusable component.',
    subject: 'React',
    difficulty: 'Medium',
    duration: '20 min',
    task: 'Write a React-style WelcomeCard function component that receives a name prop and renders a heading with that name. This source exercise checks component structure; the browser preview does not compile React.',
    starterCode: 'function WelcomeCard({ name }) {\n  return (\n    <article>\n      {/* Render a heading that uses name */}\n    </article>\n  );\n}',
    hint: 'Return JSX from the component and interpolate the prop with {name}.',
    language: 'javascript',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'react-state',
    stage: 'frameworks',
    title: 'Make components respond to state',
    description: 'Build interactive UI with state and event handlers.',
    subject: 'React',
    difficulty: 'Medium',
    duration: '20 min',
    task: 'Complete a React-style counter using useState. Clicking the button should call the state updater with the next count. This source exercise checks the hook and event-handler structure; it does not compile React.',
    starterCode: 'function Counter() {\n  const [count, setCount] = React.useState(0);\n  return (\n    <button onClick={() => {/* update the count */}}>\n      Count: {count}\n    </button>\n  );\n}',
    hint: 'Call setCount with the current count plus one inside the click handler.',
    language: 'javascript',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'typescript',
    stage: 'frameworks',
    title: 'Add types to your UI',
    description: 'Model props and data with practical TypeScript types.',
    subject: 'TypeScript',
    difficulty: 'Medium',
    duration: '20 min',
    task: 'Define a typed User type with name and role fields, then write a greeting function that accepts a User and returns a string.',
    starterCode: 'type User = {\n  // Add name and role string fields\n};\n\nfunction describeUser(user: User): string {\n  // Return a sentence that uses both fields\n  return "";\n}',
    hint: 'Use name: string and role: string in the type, then return a template string using user.name and user.role.',
    language: 'typescript',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'nextjs',
    stage: 'frameworks',
    title: 'Explore a full-stack framework',
    description: 'Learn routes, data loading, and app structure with Next.js.',
    subject: 'Next.js',
    difficulty: 'Medium',
    duration: '25 min',
    task: 'Complete a Next.js-style page module: export metadata with a title and description, and make the default Page component render a heading and paragraph. The source is checked without a Next.js build.',
    starterCode: 'export const metadata = {\n  // Add title and description strings\n};\n\nexport default function Page() {\n  return (\n    <main>\n      {/* Add a page heading and description */}\n    </main>\n  );\n}',
    hint: 'Export a metadata object and a default function named Page that returns semantic JSX.',
    language: 'javascript',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'frameworks-compare',
    stage: 'frameworks',
    title: 'Build with Vue',
    description: 'Create a small component with Vue templates and reactivity.',
    subject: 'Frameworks',
    difficulty: 'Medium',
    duration: '15 min',
    task: 'Complete this Vue single-file component with a title ref and a template that displays the title. This source exercise checks Vue structure without loading a Vue compiler.',
    starterCode: '<script setup>\nimport { ref } from "vue";\nconst title = ref("My Vue lesson");\n</script>\n\n<template>\n  <main>\n    <!-- Display the title using Vue template syntax -->\n  </main>\n</template>',
    hint: 'Interpolate the ref in the template with {{ title }} inside a heading.',
    language: 'html',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'angular',
    stage: 'frameworks',
    title: 'Explore Angular',
    description: 'Learn the building blocks of a structured Angular application.',
    subject: 'Frameworks',
    difficulty: 'Medium',
    duration: '20 min',
    task: 'Complete an Angular-style component with a selector, a title property, and a template that interpolates the title. The source is checked without compiling Angular.',
    starterCode: '@Component({\n  selector: "app-welcome",\n  template: `\n    <main>\n      <!-- Add a heading with Angular title interpolation -->\n    </main>\n  `\n})\nexport class WelcomeComponent {\n  // Add a title property\n}',
    hint: 'Set title to a string on the component class and render it in an h1 using {{ title }}.',
    language: 'typescript',
    sourceOnly: true,
    playable: true,
  },
  {
    id: 'frontend-testing',
    stage: 'production',
    title: 'Test your interface',
    description: 'Check UI behavior with focused unit and browser tests.',
    subject: 'Testing',
    difficulty: 'Medium',
    duration: '20 min',
    task: 'Add a second test for the empty-name case. Keep the test isolated and make it fail with a clear message if formatGreeting returns the wrong result.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <script>\n      const testResults = [];\n      function test(name, callback) {\n        try {\n          callback();\n          testResults.push({ name, passed: true });\n        } catch (error) {\n          testResults.push({ name, passed: false, message: error.message });\n        }\n      }\n      function formatGreeting(name) {\n        return name ? `Hello, ${name}!` : "Hello, there!";\n      }\n      test("greets a named user", () => {\n        if (formatGreeting("Ada") !== "Hello, Ada!") throw new Error("Named greeting is incorrect");\n      });\n      // Add a test for an empty name\n    </script>\n  </body>\n</html>',
    hint: 'Call test with a descriptive name. Inside, throw an Error if formatGreeting("") is not the expected string.',
    playable: true,
  },
  {
    id: 'accessible-ui',
    stage: 'production',
    title: 'Make it accessible',
    description: 'Improve keyboard use, semantics, contrast, and screen-reader support.',
    subject: 'Accessibility',
    difficulty: 'Medium',
    duration: '15 min',
    task: 'Replace the clickable div with a semantic button and make sure the form field has a visible, associated label. Keep the page keyboard- and screen-reader-friendly.',
    starterCode: '<!doctype html>\n<html>\n  <body>\n    <h1>Save your settings</h1>\n    <div class="save" role="button" tabindex="0">Save settings</div>\n    <form>\n      <input id="email" type="email" placeholder="Email address">\n    </form>\n  </body>\n</html>',
    hint: 'Use a real button element, and connect a label with for="email" to the input id. Placeholder text is not a label.',
    playable: true,
  },
  {
    id: 'build-deploy',
    stage: 'production',
    title: 'Build and deploy',
    description: 'Bundle your project and publish it for other people to use.',
    subject: 'Tooling',
    difficulty: 'Medium',
    duration: '20 min',
    task: 'Prepare a deployment configuration with a build command and output directory, then add a descriptive page title and meta description to the document.',
    starterCode: '<!doctype html>\n<html>\n  <head>\n    <title></title>\n    <meta name="description" content="">\n    <script>\n      const deployment = {\n        buildCommand: "",\n        outputDirectory: "",\n      };\n    </script>\n  </head>\n  <body>\n    <h1>My project</h1>\n  </body>\n</html>',
    hint: 'Use npm run build and dist for a typical Vite project. Write a specific title and a useful description.',
    playable: true,
  },
]

function loadCompletedRoadmapChallenges(): string[] {
  const saved = localStorage.getItem('codework-roadmap-completed')
  if (!saved) return []
  try {
    const parsed: unknown = JSON.parse(saved)
    if (Array.isArray(parsed) && parsed.every((id) =>
      typeof id === 'string' && roadmapChallenges.some((challenge) => challenge.id === id),
    )) {
      return parsed
    }
  } catch {
    return []
  }
  return []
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
  const [page, setPage] = useState<AppPage>('daily')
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
  const [completedRoadmapChallenges, setCompletedRoadmapChallenges] = useState(loadCompletedRoadmapChallenges)
  const completedRoadmapRef = useRef(completedRoadmapChallenges)
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null)
  const selectedRoadmapIdRef = useRef<string | null>(null)
  const [roadmapCode, setRoadmapCode] = useState('')
  const [roadmapResults, setRoadmapResults] = useState<TestResult[]>([])
  const [roadmapPreviewKey, setRoadmapPreviewKey] = useState(0)
  const [roadmapRunRequested, setRoadmapRunRequested] = useState(false)
  const [roadmapHintVisible, setRoadmapHintVisible] = useState(false)
  const [roadmapRewarded, setRoadmapRewarded] = useState(false)

  const awardXp = useCallback((activity: string, amount: number, once = false) => {
    const awardKey = once
      ? `codework-xp-award:once:${activity}`
      : `codework-xp-award:${dateKey}:${activity}`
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

  useEffect(() => {
    if (selectedRoadmapId) {
      localStorage.setItem(`codework-roadmap-code:${selectedRoadmapId}`, roadmapCode)
    }
  }, [roadmapCode, selectedRoadmapId])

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

  const roadmapRunner = useMemo(() => `<!doctype html>
<html>
  <head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'">
  </head>
  <body>
    <script>
      window.addEventListener('message', async (event) => {
        if (event.data?.type !== 'run-roadmap-challenge') return;
        const { challengeId, code } = event.data;
        let doc;
        try {
          doc = new DOMParser().parseFromString(code, 'text/html');
          let results;
          if (challengeId === 'html-first-page') {
            results = [
              { label: 'Add a page heading', passed: Boolean(doc.querySelector('h1')?.textContent.trim()), detail: 'Add a non-empty h1 element' },
              { label: 'Write an introduction', passed: Boolean(doc.querySelector('p')?.textContent.trim()), detail: 'Add a non-empty p element' }
            ];
          } else if (challengeId === 'html-semantic-structure') {
            results = [
              { label: 'Add a header landmark', passed: Boolean(doc.querySelector('header')), detail: 'Use a header element for introductory content' },
              { label: 'Add a main landmark', passed: Boolean(doc.querySelector('main')), detail: 'Place the main page content in main' },
              { label: 'Add a footer landmark', passed: Boolean(doc.querySelector('footer')), detail: 'Use a footer element for closing content' }
            ];
          } else if (challengeId === 'html-image-alt') {
            const image = doc.querySelector('img');
            const altText = image?.getAttribute('alt')?.trim() || '';
            results = [
              { label: 'Keep an image with a source', passed: Boolean(image && image.getAttribute('src')?.trim()), detail: 'Keep the provided img element and its src attribute' },
              { label: 'Describe the image for screen readers', passed: altText.length >= 5, detail: 'Add meaningful text to the image alt attribute' }
            ];
          } else if (challengeId === 'html-links') {
            const link = doc.querySelector('a[href^="#"]');
            const target = link?.getAttribute('href');
            const targetId = target?.slice(1);
            results = [
              { label: 'Link to the About section', passed: Boolean(targetId === 'about' && doc.getElementById(targetId)), detail: 'Set the link href to #about' },
              { label: 'Use clear link text', passed: Boolean(link && link.textContent.trim().length >= 3), detail: 'Add descriptive text between the anchor tags' }
            ];
          } else if (challengeId === 'html-lists') {
            const items = Array.from(doc.querySelectorAll('ul > li'));
            results = [
              { label: 'Add at least three list items', passed: items.length >= 3, detail: 'Add three or more li elements inside the ul' },
              { label: 'Give each item text', passed: items.length >= 3 && items.every((item) => Boolean(item.textContent?.trim())), detail: 'Make sure each list item has readable text' }
            ];
          } else if (challengeId === 'html-forms') {
            const form = doc.querySelector('form');
            const label = form?.querySelector('label[for]');
            const input = form?.querySelector('input');
            const button = form?.querySelector('button[type="submit"]');
            results = [
              { label: 'Connect the email label to its input', passed: Boolean(label && label.textContent.trim() && input && input.type === 'email' && label.htmlFor === input.id), detail: 'Use matching label for and input id values on an email input' },
              { label: 'Add a submit button', passed: Boolean(button && button.textContent.trim()), detail: 'Add readable text to the submit button' }
            ];
          } else if (challengeId === 'css-profile-card') {
            const card = doc.querySelector('.profile-card');
            const styles = Array.from(doc.querySelectorAll('style')).map((style) => style.textContent || '').join('\\n');
            const rule = styles.match(/\\.profile-card\\s*\\{([^}]*)\\}/);
            results = [
              { label: 'Keep the profile card content', passed: Boolean(card && card.querySelector('h1') && card.querySelector('p')), detail: 'Keep the profile-card element, heading, and paragraph' },
              { label: 'Add card padding', passed: Boolean(rule && /padding\\s*:/.test(rule[1])), detail: 'Add a padding declaration to the .profile-card rule' },
              { label: 'Round the card corners', passed: Boolean(rule && /border-radius\\s*:/.test(rule[1])), detail: 'Add a border-radius declaration to the .profile-card rule' }
            ];
          } else if (challengeId === 'css-flexbox-layout') {
            const nav = doc.querySelector('.navigation');
            const styles = Array.from(doc.querySelectorAll('style')).map((style) => style.textContent || '').join('\\n');
            const rule = styles.match(/\\.navigation\\s*\\{([^}]*)\\}/);
            results = [
              { label: 'Keep all three navigation links', passed: Boolean(nav && nav.querySelectorAll('a').length >= 3), detail: 'Keep the three links inside .navigation' },
              { label: 'Use Flexbox for the navigation', passed: Boolean(rule && /display\\s*:\\s*flex\\b/.test(rule[1])), detail: 'Set display: flex on .navigation' },
              { label: 'Add space between the links', passed: Boolean(rule && /gap\\s*:\\s*[^;]+/.test(rule[1])), detail: 'Add a gap declaration to .navigation' }
            ];
          } else if (challengeId === 'css-responsive-layout') {
            const styles = Array.from(doc.querySelectorAll('style')).map((style) => style.textContent || '').join('\\n');
            const media = styles.match(/@media\\s*\\(\\s*max-width\\s*:\\s*600px\\s*\\)\\s*\\{([^{}]|\\{[^{}]*\\})*\\}/);
            results = [
              { label: 'Create a two-column grid', passed: /\\.cards\\s*\\{[^}]*display\\s*:\\s*grid[^}]*grid-template-columns\\s*:\\s*(?:repeat\\(\\s*2\\s*,|1fr\\s+1fr|repeat\\(\\s*auto-fit)/s.test(styles), detail: 'Use CSS Grid with two columns for .cards' },
              { label: 'Add a narrow-screen breakpoint', passed: Boolean(media), detail: 'Add @media (max-width: 600px)' },
              { label: 'Use one column on narrow screens', passed: Boolean(media && /grid-template-columns\\s*:\\s*1fr\\b/.test(media[0])), detail: 'Set grid-template-columns: 1fr inside the media query' }
            ];
          } else if (challengeId === 'js-values') {
            const script = doc.querySelector('script')?.textContent || '';
            const api = new Function('document', script + '; return { learner, completedLessons };')(doc);
            results = [
              { label: 'Set learner and lesson values', passed: api.learner === 'Ada' && api.completedLessons === 3, detail: 'Keep learner set to Ada and completedLessons set to 3' },
              { label: 'Show a personalized progress message', passed: /Ada/.test(doc.querySelector('#progress')?.textContent || '') && /3/.test(doc.querySelector('#progress')?.textContent || ''), detail: 'Write both values into the progress paragraph' }
            ];
          } else if (challengeId === 'js-functions') {
            const script = doc.querySelector('script')?.textContent || '';
            const api = new Function('document', script + '; return { formatGreeting };')(doc);
            results = [
              { label: 'Return a greeting for a name', passed: api.formatGreeting('Mina').includes('Mina'), detail: 'formatGreeting("Mina") should include Mina' },
              { label: 'Return a string for an empty name', passed: typeof api.formatGreeting('') === 'string' && api.formatGreeting('').length > 0, detail: 'The function should return a non-empty greeting for an empty name' }
            ];
          } else if (challengeId === 'js-arrays') {
            const script = doc.querySelector('script')?.textContent || '';
            const api = new Function('document', script + '; return { getCompletedTitles };')(doc);
            const actual = api.getCompletedTitles([
              { title: 'HTML', completed: true },
              { title: 'CSS', completed: false },
              { title: 'JavaScript', completed: true },
            ]);
            results = [
              { label: 'Return only completed lessons', passed: JSON.stringify(actual) === JSON.stringify(['HTML', 'JavaScript']), detail: 'Filter out incomplete lessons and return their titles' },
              { label: 'Handle an empty list', passed: Array.isArray(api.getCompletedTitles([])) && api.getCompletedTitles([]).length === 0, detail: 'Return an empty array when there are no lessons' }
            ];
          } else if (challengeId === 'js-dom') {
            const script = doc.querySelector('script')?.textContent || '';
            new Function('document', script)(doc);
            const button = doc.querySelector('#add');
            const count = doc.querySelector('#count');
            button?.dispatchEvent(new Event('click', { bubbles: true }));
            const afterOne = count?.textContent?.trim();
            button?.dispatchEvent(new Event('click', { bubbles: true }));
            results = [
              { label: 'Update the count after a click', passed: afterOne === '1', detail: 'One click should change the displayed count to 1' },
              { label: 'Count repeated clicks', passed: count?.textContent?.trim() === '2', detail: 'A second click should change the displayed count to 2' }
            ];
          } else if (challengeId === 'js-async') {
            const script = doc.querySelector('script')?.textContent || '';
            const api = new Function('document', script + '; return { loadLesson };')(doc);
            const lesson = await api.loadLesson();
            results = [
              { label: 'Load the lesson asynchronously', passed: lesson?.title === 'Async JavaScript' && lesson.duration === 15, detail: 'Return the resolved lesson object' },
              { label: 'Handle a rejected lesson promise', passed: (await api.loadLesson(Promise.reject(new Error('offline'))))?.error === 'offline', detail: 'Catch a rejected promise and return its error message' }
            ];
          } else if (challengeId === 'git-basics') {
            const commands = code.split(/\\r?\\n/).map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
            const statusIndex = commands.indexOf('git status');
            const stageIndex = commands.indexOf('git add index.html');
            const diffIndex = commands.indexOf('git diff --staged');
            const commitIndex = commands.findIndex((line) => /^git commit -m\\s+["'].+["']$/.test(line));
            results = [
              { label: 'Check the working tree first', passed: statusIndex !== -1 && statusIndex < stageIndex, detail: 'Run git status before staging the file' },
              { label: 'Stage only the intended file', passed: stageIndex !== -1, detail: 'Stage index.html with git add' },
              { label: 'Review staged changes', passed: stageIndex !== -1 && diffIndex > stageIndex && diffIndex < commitIndex, detail: 'Run git diff --staged before committing' },
              { label: 'Write a descriptive commit', passed: commitIndex > diffIndex, detail: 'Commit with a quoted, descriptive message' }
            ];
          } else if (challengeId === 'react-components') {
            results = [
              { label: 'Declare a WelcomeCard component with a name prop', passed: /function\\s+WelcomeCard\\s*\\(\\s*\\{\\s*name\\s*\\}\\s*\\)/.test(code), detail: 'Destructure name from the component props' },
              { label: 'Return semantic JSX with the name', passed: /<article\\b/.test(code) && /<h1\\b[^>]*>[\\s\\S]*\\{\\s*name\\s*\\}[\\s\\S]*<\\/h1>/.test(code), detail: 'Render the name inside a heading in the article' }
            ];
          } else if (challengeId === 'react-state') {
            results = [
              { label: 'Create state with useState', passed: /\\[\\s*count\\s*,\\s*setCount\\s*\\]\\s*=\\s*React\\.useState\\(0\\)/.test(code), detail: 'Initialize count and setCount with React.useState(0)' },
              { label: 'Increment count from the click handler', passed: /onClick\\s*=\\s*\\{\\s*\\(\\)\\s*=>\\s*setCount\\(count\\s*\\+\\s*1\\)/.test(code), detail: 'Call setCount(count + 1) when the button is clicked' },
              { label: 'Display the current count', passed: /Count:\\s*\\{\\s*count\\s*\\}/.test(code), detail: 'Render the current count in the button' }
            ];
          } else if (challengeId === 'typescript') {
            results = [
              { label: 'Define User name and role as strings', passed: /type\\s+User\\s*=\\s*\\{[\\s\\S]*name\\s*:\\s*string[\\s\\S]*role\\s*:\\s*string[\\s\\S]*\\}/.test(code), detail: 'Add name: string and role: string to User' },
              { label: 'Type the function input and return value', passed: /function\\s+describeUser\\s*\\(\\s*user\\s*:\\s*User\\s*\\)\\s*:\\s*string/.test(code), detail: 'Use User for the parameter and string for the return type' },
              { label: 'Use both fields in the greeting', passed: /user\\.name/.test(code) && /user\\.role/.test(code), detail: 'Include both user.name and user.role in the returned sentence' }
            ];
          } else if (challengeId === 'nextjs') {
            results = [
              { label: 'Export page metadata', passed: /export\\s+const\\s+metadata\\s*=\\s*\\{/.test(code) && /title\\s*:\\s*["'][^"']+["']/.test(code) && /description\\s*:\\s*["'][^"']+["']/.test(code), detail: 'Export metadata with non-empty title and description' },
              { label: 'Export a default Page component', passed: /export\\s+default\\s+function\\s+Page\\s*\\(/.test(code), detail: 'Create the default Page component' },
              { label: 'Render semantic page content', passed: /<main\\b/.test(code) && /<h1\\b/.test(code) && /<p\\b/.test(code), detail: 'Render a main area with a heading and paragraph' }
            ];
          } else if (challengeId === 'frameworks-compare') {
            results = [
              { label: 'Use Vue script setup and a reactive ref', passed: /<script\\s+setup\\s*>/.test(code) && /import\\s*\\{\\s*ref\\s*\\}\\s*from\\s*["']vue["']/.test(code) && /const\\s+title\\s*=\\s*ref\\(/.test(code), detail: 'Set up the Vue component and create a title ref' },
              { label: 'Display the ref in a template', passed: /<template>/.test(code) && /<h1\\b[^>]*>[\\s\\S]*\\{\\{\\s*title\\s*\\}\\}[\\s\\S]*<\\/h1>/.test(code), detail: 'Interpolate title inside a template heading' }
            ];
          } else if (challengeId === 'angular') {
            results = [
              { label: 'Configure an Angular component selector', passed: /@Component\\s*\\(\\s*\\{[\\s\\S]*selector\\s*:\\s*["']app-welcome["']/.test(code), detail: 'Set the app-welcome selector in @Component' },
              { label: 'Bind a component title in the template', passed: /template\\s*:[\\s\\S]*<h1\\b[^>]*>[\\s\\S]*\\{\\{\\s*title\\s*\\}\\}[\\s\\S]*<\\/h1>/.test(code), detail: 'Interpolate title inside the component template' },
              { label: 'Define the title property', passed: /export\\s+class\\s+WelcomeComponent\\s*\\{[\\s\\S]*title\\s*=\\s*["'][^"']+["']/.test(code), detail: 'Add a non-empty title property to WelcomeComponent' }
            ];
          } else if (challengeId === 'frontend-testing') {
            const script = doc.querySelector('script')?.textContent || '';
            const api = new Function('document', script + '; return { testResults };')(doc);
            results = [
              { label: 'Keep the named-user test passing', passed: api.testResults.some((test) => test.name === 'greets a named user' && test.passed), detail: 'Keep the existing greeting test passing' },
              { label: 'Add a passing empty-name test', passed: api.testResults.some((test) => /empty name/i.test(test.name) && test.passed), detail: 'Add a test for formatGreeting with an empty name' }
            ];
          } else if (challengeId === 'accessible-ui') {
            const button = doc.querySelector('button.save');
            const label = doc.querySelector('label[for="email"]');
            const input = doc.querySelector('#email');
            results = [
              { label: 'Use a native button', passed: Boolean(button && button.type === 'button' && button.textContent.trim()), detail: 'Replace the clickable div with a real button' },
              { label: 'Give the email input a visible label', passed: Boolean(label && label.textContent.trim() && input), detail: 'Add a visible label associated with the email input' }
            ];
          } else if (challengeId === 'build-deploy') {
            const script = doc.querySelector('script')?.textContent || '';
            const api = new Function('document', script + '; return { deployment };')(doc);
            const description = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
            results = [
              { label: 'Set a production build command', passed: api.deployment.buildCommand === 'npm run build', detail: 'Use npm run build' },
              { label: 'Set the build output directory', passed: api.deployment.outputDirectory === 'dist', detail: 'Use dist as the output directory' },
              { label: 'Add production page metadata', passed: Boolean(doc.querySelector('title')?.textContent.trim() && description.length >= 20), detail: 'Write a useful title and a descriptive meta description' }
            ];
          } else {
            throw new Error('Unknown roadmap challenge.');
          }
          parent.postMessage({ type: 'roadmap-test-results', challengeId, results }, '*');
        } catch (error) {
          parent.postMessage({ type: 'roadmap-test-results', challengeId, results: [
            { label: 'Challenge code runs', passed: false, detail: error instanceof Error ? error.message : String(error) }
          ] }, '*');
        }
      });
    </script>
  </body>
</html>`, [])

  const selectedRoadmapChallenge = roadmapChallenges.find((challenge) => challenge.id === selectedRoadmapId)
  const roadmapProgress = roadmapChallenges.filter((challenge) => completedRoadmapChallenges.includes(challenge.id)).length
  const roadmapEditorLanguage = selectedRoadmapChallenge?.language || 'html'
  const roadmapEditorFilename = roadmapEditorLanguage === 'typescript'
    ? 'solution.tsx'
    : roadmapEditorLanguage === 'javascript'
      ? 'solution.jsx'
      : roadmapEditorLanguage === 'plaintext'
        ? 'commands.txt'
        : 'solution.html'

  useEffect(() => {
    let celebrationTimer = 0
    const receive = (event: MessageEvent) => {
      if (event.data?.type === 'roadmap-test-results') {
        if (event.data.challengeId !== selectedRoadmapIdRef.current) return
        const nextResults = event.data.results as TestResult[]
        setRoadmapResults(nextResults)
        if (nextResults.length > 0 && nextResults.every((result) => result.passed)) {
          const challengeId = event.data.challengeId as string
          if (!completedRoadmapRef.current.includes(challengeId)) {
            const updated = [...completedRoadmapRef.current, challengeId]
            completedRoadmapRef.current = updated
            setCompletedRoadmapChallenges(updated)
            localStorage.setItem('codework-roadmap-completed', JSON.stringify(updated))
            setRoadmapRewarded(awardXp(`roadmap-${challengeId}`, 10, true))
          } else {
            setRoadmapRewarded(
              localStorage.getItem(`codework-xp-award:once:roadmap-${challengeId}`) === 'true',
            )
          }
        }
        return
      }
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
  const openRoadmapChallenge = (challenge: RoadmapChallenge) => {
    const index = roadmapChallenges.findIndex((item) => item.id === challenge.id)
    const previousChallenge = roadmapChallenges[index - 1]
    if (!challenge.playable || (previousChallenge && !completedRoadmapRef.current.includes(previousChallenge.id))) return

    selectedRoadmapIdRef.current = challenge.id
    setSelectedRoadmapId(challenge.id)
    setRoadmapCode(
      localStorage.getItem(`codework-roadmap-code:${challenge.id}`) || challenge.starterCode || '',
    )
    setRoadmapResults([])
    setRoadmapHintVisible(false)
    setRoadmapRewarded(localStorage.getItem(`codework-xp-award:once:roadmap-${challenge.id}`) === 'true')
    setRoadmapPreviewKey((key) => key + 1)
  }
  const backToRoadmap = () => {
    selectedRoadmapIdRef.current = null
    setSelectedRoadmapId(null)
    setRoadmapResults([])
  }
  const runRoadmapChallenge = () => {
    if (!selectedRoadmapChallenge) return
    setRoadmapResults([])
    setRoadmapRunRequested(true)
    setRoadmapPreviewKey((key) => key + 1)
  }
  const resetRoadmapCode = () => {
    if (!selectedRoadmapChallenge) return
    setRoadmapCode(selectedRoadmapChallenge.starterCode || '')
    setRoadmapResults([])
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
            <button type="button" className={`nav-item ${page === 'challenges' ? 'active' : ''}`} aria-current={page === 'challenges' ? 'page' : undefined} onClick={() => setPage('challenges')}><Icon name="calendar" /><span>Challenges</span></button>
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
              {page === 'daily'
                ? 'DAILY WARM-UP'
                : page === 'skill-check'
                  ? 'UNRUST SKILL CHECK'
                  : page === 'fix-bug'
                    ? 'FIX THE BUG'
                    : selectedRoadmapChallenge
                      ? `${selectedRoadmapChallenge.subject.toUpperCase()} ROADMAP`
                      : 'LEARNING ROADMAP'}
            </p>
            <h1>
              {page === 'daily'
                ? "Today's challenge"
                : page === 'skill-check'
                  ? 'Find your sharp edges'
                  : page === 'fix-bug'
                    ? 'Debug a function'
                    : selectedRoadmapChallenge?.title || 'Your learning roadmap'}
            </h1>
          </div>
          <div className="top-actions">
            <div className="xp-pill" aria-label={`${xp} experience points`}><Icon name="spark" /><strong>{xp} XP</strong></div>
            {(page === 'daily' || page === 'fix-bug' || (page === 'challenges' && selectedRoadmapChallenge !== undefined)) && (
              <>
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Reset code"
                  onClick={page === 'daily' ? resetCode : page === 'fix-bug' ? resetBugCode : resetRoadmapCode}
                >
                  <Icon name="reset" />
                </button>
                <button
                  className="run-button"
                  type="button"
                  onClick={page === 'daily' ? runCode : page === 'fix-bug' ? runBugCode : runRoadmapChallenge}
                >
                  <Icon name="play" /> {page === 'daily' ? 'Run code' : 'Run checks'} <kbd>⌘ ↵</kbd>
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
        ) : page === 'fix-bug' ? (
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
        ) : page === 'challenges' && selectedRoadmapChallenge ? (
          <section className="roadmap-detail">
            <button type="button" className="roadmap-back-button" onClick={backToRoadmap}>
              <span aria-hidden="true">←</span> Back to roadmap
            </button>
            <div className="challenge-grid roadmap-challenge-grid">
              <article className="challenge-card">
                <div className="challenge-meta">
                  <span className="topic-badge">{selectedRoadmapChallenge.subject}</span>
                  <span className="difficulty"><span /> {selectedRoadmapChallenge.difficulty.toUpperCase()}</span>
                  <span className="duration"><Icon name="clock" /> {selectedRoadmapChallenge.duration}</span>
                </div>
                <p className="roadmap-step-label">
                  {roadmapStages.find((stage) => stage.id === selectedRoadmapChallenge.stage)?.title} · STEP {roadmapChallenges.findIndex((challenge) => challenge.id === selectedRoadmapChallenge.id) + 1}
                </p>
                <h2>{selectedRoadmapChallenge.title}</h2>
                <p className="prompt">{selectedRoadmapChallenge.task}</p>
                {selectedRoadmapChallenge.hint && (
                  <div className="hint-section">
                    <button type="button" className="hint-button" onClick={() => setRoadmapHintVisible((visible) => !visible)}>
                      <Icon name="hint" /> {roadmapHintVisible ? 'Hide hint' : 'Need a hint?'}
                    </button>
                    {roadmapHintVisible && <p className="hint-copy">{selectedRoadmapChallenge.hint}</p>}
                  </div>
                )}
                <div className="editor-panel">
                  <div className="editor-toolbar">
                    <span><span className={`language-dot ${roadmapEditorLanguage === 'html' ? 'html-dot' : ''}`} /> {roadmapEditorFilename}</span>
                    <span>{roadmapEditorLanguage === 'plaintext' ? 'Commands' : roadmapEditorLanguage.toUpperCase()}</span>
                  </div>
                  <Editor
                    height="340px"
                    language={roadmapEditorLanguage}
                    theme="codework-light"
                    value={roadmapCode}
                    key={selectedRoadmapId}
                    onChange={(value) => setRoadmapCode(value || '')}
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
                      fontSize: 13,
                      lineHeight: 21,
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
              <aside className="results-column roadmap-results-column">
                <section className="preview-card">
                  <div className="panel-heading">
                    <h3>{selectedRoadmapChallenge.sourceOnly ? 'Source preview' : 'Page preview'}</h3>
                    <span>{selectedRoadmapChallenge.sourceOnly ? 'Practice' : 'Sandboxed'}</span>
                  </div>
                  {selectedRoadmapChallenge.sourceOnly ? (
                    <pre className="roadmap-source-preview">{roadmapCode}</pre>
                  ) : (
                    <iframe
                      title="Roadmap challenge preview"
                      sandbox="allow-scripts"
                      srcDoc={roadmapCode}
                      key={selectedRoadmapId}
                    />
                  )}
                </section>
                <section className="tests-card">
                  <div className="panel-heading">
                    <h3>Challenge checks</h3>
                    {roadmapResults.length > 0 && <span className={roadmapResults.every((result) => result.passed) ? 'all-passed' : ''}>{roadmapResults.filter((result) => result.passed).length}/{roadmapResults.length} passed</span>}
                  </div>
                  {roadmapResults.length === 0 ? (
                    <div className="tests-empty">
                      <div className="tests-empty-icon"><Icon name="code" /></div>
                      <p>Run checks when you&apos;re ready</p>
                    </div>
                  ) : (
                    <div className="test-list" aria-live="polite">
                      {roadmapResults.map((result) => (
                        <div className={`test-row ${result.passed ? 'passed' : 'failed'}`} key={result.label}>
                          <span className="test-status"><Icon name={result.passed ? 'check' : 'reset'} /></span>
                          <div><strong>{result.label}</strong><span>{result.detail}</span></div>
                        </div>
                      ))}
                    </div>
                  )}
                  {roadmapResults.length > 0 && roadmapResults.every((result) => result.passed) && (
                    <div className="reward-banner">
                      <div className="reward-icon"><Icon name="spark" /></div>
                      <div className="reward-copy"><strong>Challenge complete!</strong><span>{roadmapRewarded ? 'You earned 10 XP' : 'Step saved to your roadmap'}</span></div>
                      <span className="reward-points">{roadmapRewarded ? '+10 XP' : 'Done'}</span>
                    </div>
                  )}
                </section>
              </aside>
            </div>
            <iframe
              className="sandbox-runner"
              id="roadmap-test-runner"
              title="Sandboxed roadmap challenge tests"
              sandbox="allow-scripts"
              srcDoc={roadmapRunner}
              key={roadmapPreviewKey}
              onLoad={(event) => {
                if (!roadmapRunRequested || !selectedRoadmapChallenge) return
                event.currentTarget.contentWindow?.postMessage({
                  type: 'run-roadmap-challenge',
                  challengeId: selectedRoadmapChallenge.id,
                  code: roadmapCode,
                }, '*')
                setRoadmapRunRequested(false)
              }}
              aria-hidden="true"
              tabIndex={-1}
            />
          </section>
        ) : (
          <section className="roadmap-page">
            <div className="roadmap-overview">
              <div className="roadmap-overview-copy">
                <span className="skill-overline"><Icon name="target" /> YOUR FRONTEND LEARNING PATH</span>
                <h2>Start with the building blocks. Grow into frameworks.</h2>
                <p>Each challenge is its own small project. Complete a step to unlock the next one and build your skills in order.</p>
              </div>
              <div className="roadmap-progress-summary">
                <strong>{roadmapProgress}<span> / {roadmapChallenges.length}</span></strong>
                <span>steps completed</span>
                <div className="roadmap-progress-track"><span style={{ width: `${(roadmapProgress / roadmapChallenges.length) * 100}%` }} /></div>
              </div>
            </div>
            {roadmapStages.map((stage, stageIndex) => {
              const stageChallenges = roadmapChallenges.filter((challenge) => challenge.stage === stage.id)
              return (
                <section className="roadmap-stage" key={stage.id}>
                  <header className="roadmap-stage-header">
                    <span>STAGE {String(stageIndex + 1).padStart(2, '0')}</span>
                    <div><h2>{stage.title}</h2><p>{stage.description}</p></div>
                  </header>
                  <div className="roadmap-steps">
                    {stageChallenges.map((challenge) => {
                      const index = roadmapChallenges.findIndex((item) => item.id === challenge.id)
                      const previous = roadmapChallenges[index - 1]
                      const isComplete = completedRoadmapChallenges.includes(challenge.id)
                      const isUnlocked = challenge.playable && (!previous || completedRoadmapChallenges.includes(previous.id))
                      const status = isComplete ? 'Completed' : !challenge.playable ? 'Unavailable' : isUnlocked ? 'Ready' : 'Locked'
                      return (
                        <article className={`roadmap-node ${isComplete ? 'roadmap-complete' : ''} ${isUnlocked ? 'roadmap-unlocked' : 'roadmap-locked'}`} key={challenge.id}>
                          <div className="roadmap-node-number">{isComplete ? <Icon name="check" /> : String(index + 1).padStart(2, '0')}</div>
                          <div className="roadmap-node-content">
                            <div className="roadmap-node-meta"><span>{challenge.subject}</span><span>{challenge.duration}</span><span>{challenge.difficulty}</span></div>
                            <h3>{challenge.title}</h3>
                            <p>{challenge.description}</p>
                          </div>
                          <div className="roadmap-node-action">
                            <span className={`roadmap-node-status ${isComplete ? 'complete' : ''}`}>{status}</span>
                            <button
                              type="button"
                              disabled={!isUnlocked}
                              onClick={() => openRoadmapChallenge(challenge)}
                            >
                              {isComplete ? 'Review' : isUnlocked ? 'Start' : challenge.playable ? 'Locked' : 'Unavailable'}
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </section>
        )}
      </main>
    </div>
  )
}

export default App
