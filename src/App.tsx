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

type RoadmapLesson = {
  title: string
  explanation: string
  example: string
  takeaway: string
}

type RoadmapSectionQuestion = {
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

type FunctionCheck = {
  label: string
  input: unknown
  expected: unknown
  detail: string
}

type DailyWarmupChallenge = {
  id: string
  title: string
  prompt: string
  example: string
  functionName: string
  starterCode: string
  hint: string
  tests: FunctionCheck[]
}

type BugFixChallenge = {
  id: string
  title: string
  description: string
  functionName: string
  starterCode: string
  hint: string
  examples: { input: string; output: string }[]
  tests: FunctionCheck[]
}

const ROADMAP_TEST_QUESTION_COUNT = 5
const ROADMAP_TEST_PASS_SCORE = 3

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

const roadmapLessons: Record<string, RoadmapLesson> = {
  'html-first-page': {
    title: 'HTML gives content meaning',
    explanation: 'HTML uses opening and closing tags to describe content. A tag gives the browser a clue about how its content should be understood.',
    example: '<strong>Important detail</strong>',
    takeaway: 'Most elements wrap content between an opening tag and a closing tag.',
  },
  'html-semantic-structure': {
    title: 'Use landmarks to organize a page',
    explanation: 'Semantic elements describe the purpose of a page region, helping browsers and assistive technology understand how content is organized.',
    example: '<nav aria-label="Book sections">...</nav>',
    takeaway: 'Choose an element based on what its content means, not how you want it to look.',
  },
  'html-image-alt': {
    title: 'Images need a text alternative',
    explanation: 'The src attribute tells the browser which image to show. The alt attribute describes the image to someone who cannot see it.',
    example: '<img src="bicycle.jpg" alt="A red bicycle beside a brick wall">',
    takeaway: 'A helpful description communicates what matters in the picture.',
  },
  'html-links': {
    title: 'A link has a destination and a label',
    explanation: 'An anchor element connects people to another location. Its destination and visible wording work together to explain where the link leads.',
    example: '<a href="https://example.com/library">Visit the library</a>',
    takeaway: 'Clear link wording is more useful than a vague label such as “click here.”',
  },
  'html-lists': {
    title: 'Lists group related items',
    explanation: 'HTML has different list types. Pick an ordered list when sequence matters and an unordered list when it does not.',
    example: '<ol>\n  <li>Open the project</li>\n  <li>Choose a file</li>\n</ol>',
    takeaway: 'Think about whether the order of your items changes their meaning.',
  },
  'html-forms': {
    title: 'Labels make form fields understandable',
    explanation: 'A label tells people what information a form control expects. HTML lets a label wrap a control or associate with it by an identifier.',
    example: '<label>Search the site <input type="search"></label>',
    takeaway: 'A field should have a name that remains visible while someone is filling it in.',
  },
  'css-profile-card': {
    title: 'CSS changes how selected elements look',
    explanation: 'A CSS rule has a selector followed by declarations. The selector chooses elements; each declaration is a property and a value.',
    example: '.notice {\n  color: navy;\n  margin: 12px;\n}',
    takeaway: 'A class selector starts with a dot; each declaration pairs a property with a value.',
  },
  'css-flexbox-layout': {
    title: 'Flexbox arranges items in a row or column',
    explanation: 'Flexbox is a layout system for arranging the direct children of a container along a main axis. The direction can be changed to suit the design.',
    example: '.sidebar-links {\n  display: flex;\n  flex-direction: column;\n}',
    takeaway: 'Start by identifying the container and the direction its items should flow.',
  },
  'css-responsive-layout': {
    title: 'Media queries adapt layouts to screen size',
    explanation: 'A media query applies CSS only when a condition is true. This lets a wide layout become simpler on a narrow phone screen.',
    example: '@media (max-width: 480px) {\n  .page-title { font-size: 1.4rem; }\n}',
    takeaway: 'A breakpoint is a condition where the design needs to adapt to available space.',
  },
  'js-values': {
    title: 'Variables hold values you can reuse',
    explanation: 'A const name refers to a value. Template strings use backticks and ${...} to insert values into text.',
    example: 'const city = "Oslo";\nconst temperature = 18;\n`Weather in ${city}: ${temperature}°`',
    takeaway: 'A variable lets you reuse a value without repeating the value itself.',
  },
  'js-functions': {
    title: 'Functions package reusable steps',
    explanation: 'A parameter is an input a function can use. return sends a result back to the code that called the function.',
    example: 'function double(number) {\n  return number * 2;\n}\nconst result = double(4);',
    takeaway: 'Parameters let one function work with different input values.',
  },
  'js-arrays': {
    title: 'Filter first, then transform',
    explanation: 'Array methods can select some values and then transform the ones that remain.',
    example: 'scores\n  .filter((score) => score >= 70)\n  .map((score) => score + 5)',
    takeaway: 'Follow each step to see how the original collection becomes a new one.',
  },
  'js-dom': {
    title: 'Events let a page respond to people',
    explanation: 'The browser can notify your code when someone interacts with a control. An event listener runs a callback in response.',
    example: 'searchBox.addEventListener("input", (event) => {\n  message.textContent = event.target.value;\n});',
    takeaway: 'The event object can contain details about the interaction.',
  },
  'js-async': {
    title: 'Promises represent work that finishes later',
    explanation: 'A promise represents a value that may arrive later. Async code can wait for that value and choose what to do if the work fails.',
    example: 'const messagePromise = Promise.resolve("Ready");\nmessagePromise.then((message) => console.log(message));',
    takeaway: 'Plan for both successful results and things that can go wrong.',
  },
  'git-basics': {
    title: 'Git saves snapshots of your work',
    explanation: 'Git records project history so you can inspect how it changed over time and understand which branch you are working on.',
    example: 'git branch --show-current\ngit log --oneline',
    takeaway: 'These inspection commands are safe to practice; they do not change project files.',
  },
  'react-components': {
    title: 'A component is a reusable piece of UI',
    explanation: 'A React component is a function that describes part of an interface. Props let its parent provide different data each time it is used.',
    example: 'function StatusBadge({ label }) {\n  return <span>{label}</span>;\n}',
    takeaway: 'The component can reuse the same structure with different values.',
  },
  'react-state': {
    title: 'State remembers changing values',
    explanation: 'State is data that can change while a component is on screen. React uses a setter to update that value and refresh the view.',
    example: 'const [isOpen, setIsOpen] = React.useState(false);\nsetIsOpen(!isOpen);',
    takeaway: 'Think of state as the component’s current memory, not just a one-time variable.',
  },
  typescript: {
    title: 'Types describe the shape of data',
    explanation: 'A type gives names and expected value types to an object’s fields. Function annotations describe what inputs it accepts and what it returns.',
    example: 'type Product = { title: string; price: number };\nfunction getTitle(item: Product): string {\n  return item.title;\n}',
    takeaway: 'A type helps catch mismatches before the code runs.',
  },
  nextjs: {
    title: 'Next.js adds routes and page conventions',
    explanation: 'In the App Router, folders describe URL paths and a special page file supplies the interface for that path. Page metadata helps browsers and search results describe it.',
    example: 'app/\n  help/\n    page.tsx  →  /help',
    takeaway: 'This exercise checks source structure; it does not run a Next.js build.',
  },
  'frameworks-compare': {
    title: 'Vue templates connect data to the page',
    explanation: 'A Vue single-file component keeps its logic and markup together. Reactive values can be displayed in a template and update the view when they change.',
    example: 'const isVisible = ref(true)\n\n<p>{{ isVisible }}</p>',
    takeaway: 'The template is a view of the component’s current data.',
  },
  angular: {
    title: 'Angular components pair a class with a template',
    explanation: 'Angular uses a class to hold component data and a template to describe its view. Component metadata tells Angular how the pieces fit together.',
    example: 'export class StatusComponent {\n  status = "Ready";\n}',
    takeaway: 'This is a source exercise; it does not compile an Angular project.',
  },
  'frontend-testing': {
    title: 'Tests check behavior with examples',
    explanation: 'A test calls code with a known input and compares the result to what should happen. If it is wrong, throw or assert an error with a useful message.',
    example: 'test("doubles a number", () => {\n  if (double(4) !== 8) {\n    throw new Error("Expected 8");\n  }\n});',
    takeaway: 'Good tests explain both the case and the expected result.',
  },
  'accessible-ui': {
    title: 'Native controls support keyboard and assistive tech',
    explanation: 'HTML has built-in controls with expected keyboard behavior and meaning. Using the right control helps different people operate the interface.',
    example: '<button type="button">Open menu</button>',
    takeaway: 'When an element acts like a control, choose a control with that meaning.',
  },
  'build-deploy': {
    title: 'Build output is what you publish',
    explanation: 'A production build transforms editable project files into assets that a web host can serve. Linting is different: it checks code quality but does not create a site.',
    example: 'npm run lint\n# checks source code; it does not publish a site',
    takeaway: 'Deployment means making the built site available on a host.',
  },
}

const roadmapSectionTests: Record<string, RoadmapSectionQuestion[]> = {
  html: [
    { prompt: 'Which element should contain the main content of a page?', options: ['<footer>', '<main>', '<title>', '<img>'], correctIndex: 1, explanation: 'The main element marks the central content of the page.' },
    { prompt: 'What does an image’s alt attribute provide?', options: ['A border around the image', 'A text alternative describing the image', 'A link to a larger image', 'The image file type'], correctIndex: 1, explanation: 'Alternative text communicates useful image meaning when the image cannot be seen.' },
    { prompt: 'Which attribute tells a link where to go?', options: ['src', 'class', 'href', 'for'], correctIndex: 2, explanation: 'An anchor uses href for its destination.' },
    { prompt: 'Where do list item elements belong?', options: ['Inside ul or ol', 'Inside head', 'Inside img', 'Inside title'], correctIndex: 0, explanation: 'Each li belongs inside an unordered or ordered list.' },
    { prompt: 'In the explicit label-association pattern, what should the label’s for value match?', options: ['The input id', 'The input type', 'The form name', 'The page title'], correctIndex: 0, explanation: 'With an explicit association, the label’s for value matches the input id. Wrapping an input in a label is another valid pattern.' },
    { prompt: 'Which tag is used for the most important page heading?', options: ['<h1>', '<head>', '<strong>', '<title>'], correctIndex: 0, explanation: 'The h1 element is the main visible heading for the page content.' },
    { prompt: 'Which image attribute points to the image file?', options: ['alt', 'href', 'src', 'name'], correctIndex: 2, explanation: 'The src attribute contains the image URL or file path.' },
    { prompt: 'When is an ordered list a good choice?', options: ['When the items have a meaningful sequence', 'When there is only one item', 'When every item is an image', 'When the list is hidden'], correctIndex: 0, explanation: 'An ordered list communicates that the sequence of items matters.' },
    { prompt: 'Which input type asks the browser for an email address?', options: ['type="text"', 'type="email"', 'type="link"', 'type="address"'], correctIndex: 1, explanation: 'The email input type gives the browser a useful hint for validation and keyboards.' },
    { prompt: 'What does a button with type="submit" do inside a form?', options: ['Submits the form', 'Adds an image', 'Creates a new heading', 'Styles the form'], correctIndex: 0, explanation: 'A submit button asks the browser to submit its containing form.' },
    { prompt: 'What does <!doctype html> tell the browser?', options: ['Use modern HTML parsing rules', 'Load a CSS framework', 'Create the page footer', 'Make every image decorative'], correctIndex: 0, explanation: 'The doctype tells the browser to render the document in standards mode.' },
    { prompt: 'Where does a page title shown in the browser tab belong?', options: ['Inside <title> in the head', 'Inside an image alt attribute', 'Inside the footer only', 'Inside a CSS selector'], correctIndex: 0, explanation: 'The title element in the document head names the page in browser tabs.' },
    { prompt: 'What should an id value be within one HTML page?', options: ['Unique to one element', 'Repeated on every paragraph', 'The same as every class', 'A full website URL'], correctIndex: 0, explanation: 'An id identifies one element and should not be duplicated on the page.' },
    { prompt: 'When is empty alt text appropriate?', options: ['When an image is decorative and adds no information', 'For every informative image', 'When the image is a link', 'When the page has no heading'], correctIndex: 0, explanation: 'An empty alt tells assistive technology to skip a purely decorative image.' },
    { prompt: 'Which attribute gives a form control a submitted field name?', options: ['name', 'alt', 'href', 'width'], correctIndex: 0, explanation: 'A control’s name identifies its value when form data is submitted.' },
  ],
  css: [
    { prompt: 'In .card { padding: 12px; }, what does .card select?', options: ['An element with class="card"', 'Every heading', 'An element with id="card"', 'The page title'], correctIndex: 0, explanation: 'A dot in a CSS selector targets a class.' },
    { prompt: 'Which declaration turns a parent into a Flexbox container?', options: ['position: flex', 'display: flex', 'flex: display', 'align-items: flex'], correctIndex: 1, explanation: 'Use display: flex on the parent element.' },
    { prompt: 'What does gap do in a flex or grid layout?', options: ['Adds space between items', 'Hides overflowing items', 'Changes text size', 'Creates a breakpoint'], correctIndex: 0, explanation: 'gap sets spacing between layout items.' },
    { prompt: 'When does @media (max-width: 600px) apply?', options: ['Only when the screen is wider than 600px', 'When the viewport is 600px wide or narrower', 'Only on printers', 'When an element is 600px tall'], correctIndex: 1, explanation: 'max-width applies at the specified width and below.' },
    { prompt: 'Which grid value creates one flexible column?', options: ['grid-template-columns: 1fr', 'grid-column: one', 'display: one-column', 'columns: flex'], correctIndex: 0, explanation: '1fr represents one flexible fraction of the available space.' },
    { prompt: 'Which selector targets an element with id="banner"?', options: ['.banner', '#banner', 'banner()', '*banner'], correctIndex: 1, explanation: 'A hash symbol in CSS targets an id.' },
    { prompt: 'What does padding change?', options: ['Space inside an element’s border', 'Space between separate pages', 'The HTML tag name', 'The browser window size'], correctIndex: 0, explanation: 'Padding creates room between an element’s content and its border.' },
    { prompt: 'What is the default flex direction?', options: ['row', 'column-reverse', 'grid', 'wrap'], correctIndex: 0, explanation: 'Flexbox arranges items in a row by default.' },
    { prompt: 'Which CSS property sets the space between grid columns?', options: ['gap', 'opacity', 'font-style', 'z-index'], correctIndex: 0, explanation: 'The gap property controls spacing between grid or flex items.' },
    { prompt: 'Why use a relative size like 1fr in a grid?', options: ['It shares available space flexibly', 'It always means one pixel', 'It hides the column', 'It sets a font weight'], correctIndex: 0, explanation: 'A fractional unit distributes available grid space.' },
    { prompt: 'What does margin usually control?', options: ['Space outside an element’s border', 'Space inside the text characters', 'The HTML document title', 'The width of a browser tab'], correctIndex: 0, explanation: 'Margin creates space outside an element’s border.' },
    { prompt: 'Which property rounds an element’s corners?', options: ['border-radius', 'font-family', 'grid-template', 'text-align'], correctIndex: 0, explanation: 'border-radius controls how rounded an element’s corners appear.' },
    { prompt: 'What does box-sizing: border-box make easier?', options: ['Keeping padding and border inside the declared width', 'Making every element a grid', 'Changing text into an image', 'Centering the browser window'], correctIndex: 0, explanation: 'With border-box, the declared size includes content, padding, and border.' },
    { prompt: 'Which declaration centers flex items along the cross-axis?', options: ['align-items: center', 'justify-content: left', 'display: border', 'gap: center'], correctIndex: 0, explanation: 'align-items controls alignment along the flex cross-axis.' },
    { prompt: 'What is the purpose of a CSS class?', options: ['To apply the same styles to chosen elements', 'To submit a form', 'To run a JavaScript function', 'To define an image URL'], correctIndex: 0, explanation: 'A class lets styles target one or more selected elements.' },
  ],
  javascript: [
    { prompt: 'What is const used for?', options: ['To declare a variable binding that cannot be reassigned', 'To create an HTML element', 'To repeat code forever', 'To style a page'], correctIndex: 0, explanation: 'const declares a binding that cannot be reassigned.' },
    { prompt: 'What does return do inside a function?', options: ['Repeats the function', 'Sends a result back to the caller', 'Changes a CSS rule', 'Prints the result automatically'], correctIndex: 1, explanation: 'return provides the function’s result to its caller.' },
    { prompt: 'What does filter keep?', options: ['Every item twice', 'Items that pass a condition', 'Only the last item', 'A string version of the array'], correctIndex: 1, explanation: 'filter creates a new array from items whose callback returns true.' },
    { prompt: 'Which method listens for a button click?', options: ['addEventListener("click", handler)', 'querySelector("click")', 'on("button")', 'listen("button")'], correctIndex: 0, explanation: 'addEventListener registers a callback for an event such as click.' },
    { prompt: 'What does await do inside an async function?', options: ['Stops the whole browser', 'Waits for a promise result before continuing that function', 'Turns a value into HTML', 'Repeats a promise'], correctIndex: 1, explanation: 'await pauses the async function until its promise settles.' },
    { prompt: 'Which keyword lets a variable be reassigned later?', options: ['const', 'let', 'return', 'await'], correctIndex: 1, explanation: 'let creates a variable binding that can be reassigned.' },
    { prompt: 'What does map usually return?', options: ['A new array with transformed values', 'The first matching item only', 'A CSS rule', 'Nothing in every case'], correctIndex: 0, explanation: 'map creates a new array by transforming each item.' },
    { prompt: 'What does document.querySelector(".menu") return?', options: ['The first matching element', 'Every matching element in an array', 'A promise', 'The CSS file'], correctIndex: 0, explanation: 'querySelector returns the first element that matches its selector.' },
    { prompt: 'Where can a try/catch block handle a rejected promise when using await?', options: ['Around the await expression', 'Only inside a CSS rule', 'Inside an HTML attribute', 'It cannot handle rejected promises'], correctIndex: 0, explanation: 'A try/catch around await can handle a promise rejection.' },
    { prompt: 'What does an event listener callback do?', options: ['Runs in response to its event', 'Runs only while editing CSS', 'Automatically repeats every second', 'Changes the HTML file on disk'], correctIndex: 0, explanation: 'The browser calls the callback when the registered event occurs.' },
    { prompt: 'What is the value of 5 === "5" in JavaScript?', options: ['false', 'true', '5', 'It throws every time'], correctIndex: 0, explanation: 'Strict equality compares both value and type, so a number is not equal to a string.' },
    { prompt: 'How do you access a value from an object named user?', options: ['user.name', 'user->name', 'user/name', 'name(user)'], correctIndex: 0, explanation: 'Dot notation reads a named property from an object.' },
    { prompt: 'What does an array reduce operation commonly produce?', options: ['A single accumulated result', 'A CSS stylesheet', 'A browser event', 'A new HTML tag'], correctIndex: 0, explanation: 'reduce combines array items into one accumulated value.' },
    { prompt: 'Which method converts a JSON string into a JavaScript value?', options: ['JSON.parse', 'JSON.stringify', 'JSON.convertHTML', 'Array.fromJSON'], correctIndex: 0, explanation: 'JSON.parse reads a JSON string and returns its JavaScript representation.' },
    { prompt: 'Why might code use textContent instead of innerHTML for plain user text?', options: ['It treats the value as text rather than markup', 'It automatically adds CSS', 'It converts text to JSON', 'It submits a form'], correctIndex: 0, explanation: 'textContent inserts literal text and does not parse it as HTML.' },
  ],
  workflow: [
    { prompt: 'Which command shows changed and staged files?', options: ['git status', 'git publish', 'git clean', 'git start'], correctIndex: 0, explanation: 'git status summarizes working-tree and staging changes.' },
    { prompt: 'What does git add index.html do?', options: ['Deletes index.html', 'Stages index.html for the next commit', 'Publishes the site', 'Creates a new branch'], correctIndex: 1, explanation: 'git add places selected changes into the staging area.' },
    { prompt: 'How do you review staged changes?', options: ['git diff --staged', 'git show --working', 'git preview index.html', 'git status --commit'], correctIndex: 0, explanation: 'git diff --staged shows what is currently staged.' },
    { prompt: 'What is a Git commit?', options: ['A saved snapshot with a message', 'A CSS selector', 'A remote server', 'A deleted file'], correctIndex: 0, explanation: 'A commit records staged changes as a named snapshot.' },
    { prompt: 'How can you unstage a file while keeping its edits?', options: ['git clean file', 'git restore --staged file', 'git reset --hard', 'git delete file'], correctIndex: 1, explanation: 'git restore --staged removes it from staging without discarding working-tree edits.' },
    { prompt: 'What does git diff show by default?', options: ['Unstaged changes', 'The deployed website', 'Only remote branches', 'The last commit message'], correctIndex: 0, explanation: 'Without --staged, git diff compares working-tree edits with the staging area.' },
    { prompt: 'What does a branch help you do?', options: ['Work on a separate line of changes', 'Compress image files', 'Change HTML into CSS', 'Delete commit history automatically'], correctIndex: 0, explanation: 'Branches let you develop work separately from other lines of development.' },
    { prompt: 'Which command creates a new commit from staged changes?', options: ['git commit', 'git status', 'git branch', 'git diff'], correctIndex: 0, explanation: 'git commit records the currently staged changes in project history.' },
    { prompt: 'What is a remote in Git?', options: ['A named copy of the repository hosted elsewhere', 'A command that deletes a branch', 'A local text editor', 'A type of commit'], correctIndex: 0, explanation: 'A remote is a reference to another repository, often hosted online.' },
    { prompt: 'Which command lists recent commits in a compact form?', options: ['git log --oneline', 'git add --short', 'git diff --log', 'git status --history'], correctIndex: 0, explanation: 'git log --oneline shows a compact commit history.' },
    { prompt: 'Does creating a local commit automatically send it to GitHub?', options: ['No, pushing is a separate step', 'Yes, every commit is immediately public', 'Only if the file is HTML', 'Only when using git status'], correctIndex: 0, explanation: 'A local commit records changes locally; git push sends commits to a remote.' },
    { prompt: 'What does git switch -c feature-name do?', options: ['Creates and switches to a new branch', 'Deletes all untracked files', 'Stages every file', 'Publishes a build'], correctIndex: 0, explanation: 'The -c option creates a branch and switches to it.' },
    { prompt: 'What is a .gitignore file for?', options: ['Listing files Git should generally ignore', 'Writing commit messages', 'Storing remote passwords', 'Defining HTML page titles'], correctIndex: 0, explanation: '.gitignore tells Git which matching untracked files to leave out.' },
    { prompt: 'What does git restore file.txt normally do to unstaged edits?', options: ['Discards those edits to that file', 'Creates a commit', 'Sends the file to a remote', 'Renames the current branch'], correctIndex: 0, explanation: 'Restoring a file without --staged replaces its working-tree changes, so use it carefully.' },
    { prompt: 'Which command sends local commits to a remote repository?', options: ['git push', 'git status', 'git add', 'git diff'], correctIndex: 0, explanation: 'git push transfers local commits to a configured remote branch.' },
  ],
  frameworks: [
    { prompt: 'In React, what are props?', options: ['Inputs passed to a component', 'CSS files', 'Browser tabs', 'Git commits'], correctIndex: 0, explanation: 'Props pass data from a parent component into a child component.' },
    { prompt: 'What does React useState provide?', options: ['A state value and a function to update it', 'A URL route', 'A CSS media query', 'A database'], correctIndex: 0, explanation: 'useState returns the current state and its setter.' },
    { prompt: 'What does a TypeScript annotation like name: string mean?', options: ['name must be a string value', 'name is an HTML element', 'name is optional CSS', 'name is a browser event'], correctIndex: 0, explanation: 'The annotation tells TypeScript which kind of value is expected.' },
    { prompt: 'How do you display a Vue value in a template?', options: ['{{ value }}', '[value]', '<value />', 'display(value)'], correctIndex: 0, explanation: 'Vue templates use double curly braces for text interpolation.' },
    { prompt: 'In a Next.js App Router page, what does the default export usually provide?', options: ['The page component for that route', 'The Git history', 'The package manager', 'The CSS compiler'], correctIndex: 0, explanation: 'The default export from a page file is the UI for that route.' },
    { prompt: 'Why do React component names usually start with a capital letter?', options: ['It helps React distinguish components from built-in HTML tags', 'It makes the component load from a database', 'It is required for CSS selectors', 'It changes the component into TypeScript'], correctIndex: 0, explanation: 'Capitalization tells JSX that a name refers to a component rather than a native element.' },
    { prompt: 'What does JSX use curly braces for?', options: ['Embedding a JavaScript expression', 'Creating a CSS file', 'Declaring a Git branch', 'Closing a component'], correctIndex: 0, explanation: 'Curly braces let JSX include a JavaScript expression.' },
    { prompt: 'What does a TypeScript interface describe?', options: ['The expected shape of an object', 'The page background color', 'A browser route', 'A Git remote'], correctIndex: 0, explanation: 'An interface describes properties an object is expected to have.' },
    { prompt: 'What is a Vue single-file component?', options: ['A file that can contain a template, logic, and styles', 'A Git commit', 'A CSS media query', 'A database table'], correctIndex: 0, explanation: 'Vue single-file components keep related component parts together in one file.' },
    { prompt: 'What does Angular interpolation do in a template?', options: ['Displays a component value in the view', 'Creates a Git branch', 'Loads a CSS framework', 'Changes a TypeScript type'], correctIndex: 0, explanation: 'Interpolation displays a component expression as text in the template.' },
    { prompt: 'What is JSX?', options: ['A syntax for describing UI inside JavaScript', 'A Git hosting service', 'A CSS measurement unit', 'A database query language'], correctIndex: 0, explanation: 'JSX lets React developers describe UI with a syntax that resembles markup.' },
    { prompt: 'What can an optional property in TypeScript look like?', options: ['nickname?: string', 'nickname!: optional', 'optional nickname string', 'nickname = ?'], correctIndex: 0, explanation: 'A question mark after the property name marks it as optional.' },
    { prompt: 'In Next.js, how does a folder named "contact" under app usually affect routing?', options: ['It creates a /contact route when it contains a page file', 'It becomes a CSS class', 'It creates a Git branch', 'It changes the app’s package manager'], correctIndex: 0, explanation: 'App Router folders represent URL segments, with a page file providing the route UI.' },
    { prompt: 'In Vue script code, how do you read the current value of a ref?', options: ['myRef.value', 'myRef.currentText', 'myRef->value', 'value(myRef)'], correctIndex: 0, explanation: 'In Vue script code, a ref’s value is accessed through its .value property.' },
    { prompt: 'What does an Angular component selector identify?', options: ['The custom element name used to place the component', 'A Git commit', 'A TypeScript primitive type', 'A URL query parameter'], correctIndex: 0, explanation: 'The selector is the custom element name that can be used to place the component.' },
  ],
  production: [
    { prompt: 'What makes a useful test?', options: ['It checks a known input against an expected result', 'It only checks that a file exists', 'It changes production data', 'It has no expected outcome'], correctIndex: 0, explanation: 'A test compares actual behavior with an expectation.' },
    { prompt: 'Why use a real button instead of a clickable div?', options: ['Buttons include keyboard and accessibility behavior', 'Divs cannot contain text', 'Buttons load faster images', 'Divs only work in CSS'], correctIndex: 0, explanation: 'Native buttons support keyboard interaction and have the correct semantic role.' },
    { prompt: 'In the explicit label-association pattern, what should the label’s for attribute match?', options: ['The control’s id', 'The control’s type', 'The page title', 'The form’s CSS class'], correctIndex: 0, explanation: 'A label can explicitly identify its control by matching the control’s id.' },
    { prompt: 'What does npm run build do in a typical Vite app?', options: ['Creates optimized production files', 'Publishes automatically to every host', 'Deletes the source code', 'Starts a database'], correctIndex: 0, explanation: 'The build command bundles the app into files ready to deploy.' },
    { prompt: 'Where does this project’s Vite build output go by default?', options: ['dist', 'src', 'node_modules', 'public/build-temp'], correctIndex: 0, explanation: 'Vite writes production output to dist by default.' },
    { prompt: 'What does meaningful alt text help provide?', options: ['A text description of an informative image', 'A larger image download', 'An automatic caption below every image', 'A CSS class'], correctIndex: 0, explanation: 'Alt text communicates an image’s useful information to people who cannot see it.' },
    { prompt: 'What is a unit test usually focused on?', options: ['A small piece of behavior in isolation', 'The entire internet connection', 'A project’s visual theme only', 'Publishing a website'], correctIndex: 0, explanation: 'Unit tests check a small unit of code, such as a function or component.' },
    { prompt: 'Why should keyboard focus be visible?', options: ['Keyboard users need to see which control is active', 'It makes the page load faster', 'It replaces all labels', 'It hides inactive controls'], correctIndex: 0, explanation: 'A visible focus indicator helps keyboard users track their location.' },
    { prompt: 'What does a meta description help with?', options: ['Summarizing a page for search and sharing previews', 'Setting the page’s font size', 'Running JavaScript tests', 'Naming an HTML input'], correctIndex: 0, explanation: 'A meta description summarizes page content for search and sharing contexts.' },
    { prompt: 'What should you check before publishing a production build?', options: ['That the build succeeds and the output works as expected', 'That source files were deleted', 'That every link points to localhost', 'That tests are removed'], correctIndex: 0, explanation: 'Verify the production build and test the generated site before publishing it.' },
    { prompt: 'What is a useful test edge case for a function that handles a list?', options: ['An empty list', 'Only the list’s variable name', 'The browser’s wallpaper', 'A CSS color'], correctIndex: 0, explanation: 'Empty input can reveal behavior that typical non-empty examples miss.' },
    { prompt: 'Which attribute makes an image decorative to assistive technology?', options: ['alt=""', 'role="heading"', 'href=""', 'title="image"'], correctIndex: 0, explanation: 'An empty alt value tells assistive technology to ignore a purely decorative image.' },
    { prompt: 'What should a visible keyboard focus indicator do?', options: ['Clearly show which control currently has focus', 'Hide the selected control', 'Replace the page heading', 'Submit the form automatically'], correctIndex: 0, explanation: 'A clear focus indicator helps keyboard users understand where they are.' },
    { prompt: 'What is the main difference between linting and building?', options: ['Linting checks source; building creates output files', 'Linting publishes the site; building deletes it', 'They are both HTML elements', 'Building only changes editor colors'], correctIndex: 0, explanation: 'A linter reports code issues, while a build produces assets for deployment.' },
    { prompt: 'Why should a deployed page avoid links that point to localhost?', options: ['Other visitors cannot use your local computer address', 'Localhost makes images larger', 'It disables HTML headings', 'It changes all files to TypeScript'], correctIndex: 0, explanation: 'localhost refers to the current user’s own device, not your public site.' },
  ],
}

function getNextRoadmapTestQuestions(stageId: string): RoadmapSectionQuestion[] {
  const pool = roadmapSectionTests[stageId] || []
  let usedPrompts: string[] = []
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(`codework-roadmap-section-test-used:${stageId}`) || '[]')
    if (Array.isArray(saved) && saved.every((prompt) => typeof prompt === 'string')) {
      usedPrompts = saved.filter((prompt) => pool.some((question) => question.prompt === prompt))
    }
  } catch {
    usedPrompts = []
  }

  let available = pool.filter((question) => !usedPrompts.includes(question.prompt))
  if (available.length < ROADMAP_TEST_QUESTION_COUNT) {
    usedPrompts = usedPrompts.slice(-ROADMAP_TEST_QUESTION_COUNT)
    available = pool.filter((question) => !usedPrompts.includes(question.prompt))
  }
  for (let index = available.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = available[index]
    available[index] = available[swapIndex]
    available[swapIndex] = current
  }

  const questions = available.slice(0, ROADMAP_TEST_QUESTION_COUNT)

  localStorage.setItem(
    `codework-roadmap-section-test-used:${stageId}`,
    JSON.stringify([...usedPrompts, ...questions.map((question) => question.prompt)]),
  )
  return questions
}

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

function loadCompletedRoadmapSectionTests(): string[] {
  const saved = localStorage.getItem('codework-roadmap-section-tests')
  if (!saved) return []
  try {
    const parsed: unknown = JSON.parse(saved)
    if (Array.isArray(parsed) && parsed.every((id) =>
      typeof id === 'string' && roadmapStages.some((stage) => stage.id === id),
    )) {
      return parsed
    }
  } catch {
    return []
  }
  return []
}

function isRoadmapChallengeUnlocked(
  challenge: RoadmapChallenge,
  completedChallenges: string[],
  completedSectionTests: string[],
): boolean {
  const stageIndex = roadmapStages.findIndex((stage) => stage.id === challenge.stage)
  const stageChallenges = roadmapChallenges.filter((item) => item.stage === challenge.stage)
  const challengeIndex = stageChallenges.findIndex((item) => item.id === challenge.id)
  if (!challenge.playable || stageIndex < 0 || challengeIndex < 0) return false
  if (challengeIndex > 0) return completedChallenges.includes(stageChallenges[challengeIndex - 1].id)
  return stageIndex === 0 || completedSectionTests.includes(roadmapStages[stageIndex - 1].id)
}

function isRoadmapSectionTestUnlocked(
  stageId: string,
  completedChallenges: string[],
  completedSectionTests: string[],
): boolean {
  const stageIndex = roadmapStages.findIndex((stage) => stage.id === stageId)
  if (stageIndex < 0 || (stageIndex > 0 && !completedSectionTests.includes(roadmapStages[stageIndex - 1].id))) {
    return false
  }
  const stageChallenges = roadmapChallenges.filter((challenge) => challenge.stage === stageId)
  return stageChallenges.length > 0 && stageChallenges.every((challenge) => completedChallenges.includes(challenge.id))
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

const dailyWarmupChallenges: DailyWarmupChallenge[] = [
  {
    id: 'sum-positive',
    title: 'Sum only the positive numbers',
    prompt: 'Write a function that receives an array of numbers and returns the sum of all positive values.',
    example: 'sumPositive([1, -4, 3, 8]) → 12',
    functionName: 'sumPositive',
    starterCode: 'function sumPositive(numbers) {\n  // Keep positive numbers and add them together.\n\n}',
    hint: 'Start with a total of 0, then add a number only when it is greater than 0.',
    tests: [
      { label: 'Adds positive numbers', input: [1, -4, 3, 8], expected: 12, detail: 'The positive values add up to 12.' },
      { label: 'Ignores negative numbers', input: [-2, -7, -1], expected: 0, detail: 'An array with no positive values adds up to 0.' },
      { label: 'Handles an empty array', input: [], expected: 0, detail: 'An empty array has a sum of 0.' },
    ],
  },
  {
    id: 'count-vowels',
    title: 'Count the vowels',
    prompt: 'Write a function that counts the vowels (a, e, i, o, u) in a piece of text. Treat uppercase and lowercase letters the same.',
    example: 'countVowels("CodeWork") → 3',
    functionName: 'countVowels',
    starterCode: 'function countVowels(text) {\n  // Count each a, e, i, o, and u in the text.\n\n}',
    hint: 'Convert the text to lowercase first. You can scan the letters one at a time and increase a counter when a letter is a vowel.',
    tests: [
      { label: 'Counts vowels in mixed text', input: 'CodeWork', expected: 3, detail: 'CodeWork contains three vowels.' },
      { label: 'Counts uppercase vowels', input: 'AEIOU', expected: 5, detail: 'All five uppercase vowels should count.' },
      { label: 'Handles text with no vowels', input: 'rhythm', expected: 0, detail: 'There are no a, e, i, o, or u letters in rhythm.' },
    ],
  },
  {
    id: 'double-numbers',
    title: 'Double every number',
    prompt: 'Write a function that returns a new array where every number is multiplied by two.',
    example: 'doubleNumbers([2, -3, 5]) → [4, -6, 10]',
    functionName: 'doubleNumbers',
    starterCode: 'function doubleNumbers(numbers) {\n  // Return a new array with each value doubled.\n\n}',
    hint: 'Use the array map method to make a new value from each number.',
    tests: [
      { label: 'Doubles each value', input: [2, -3, 5], expected: [4, -6, 10], detail: 'Multiply each number by 2 and keep the same order.' },
      { label: 'Handles zero', input: [0, 4], expected: [0, 8], detail: 'Zero stays zero and 4 becomes 8.' },
      { label: 'Handles an empty array', input: [], expected: [], detail: 'There are no values to double.' },
    ],
  },
  {
    id: 'palindrome-check',
    title: 'Check for a palindrome',
    prompt: 'Write a function that returns true when text reads the same forward and backward. Ignore spaces and letter case.',
    example: 'isPalindrome("Never odd or even") → true',
    functionName: 'isPalindrome',
    starterCode: 'function isPalindrome(text) {\n  // Normalize the text, then compare it with its reverse.\n\n}',
    hint: 'Make a lowercase copy without spaces. Compare that copy with the same characters in reverse order.',
    tests: [
      { label: 'Recognizes a palindrome phrase', input: 'Never odd or even', expected: true, detail: 'Ignoring spaces and case, this phrase reads the same both ways.' },
      { label: 'Rejects ordinary words', input: 'hello', expected: false, detail: 'hello is different when reversed.' },
      { label: 'Handles one character', input: 'A', expected: true, detail: 'A single character reads the same both ways.' },
    ],
  },
  {
    id: 'get-initials',
    title: 'Find the initials',
    prompt: 'Write a function that returns the uppercase first letter of each name in a person’s full name.',
    example: 'getInitials("ada lovelace") → "AL"',
    functionName: 'getInitials',
    starterCode: 'function getInitials(name) {\n  // Find the first letter of each word and join them.\n\n}',
    hint: 'Trim the name, split it into words, take the first character from each word, then uppercase the result.',
    tests: [
      { label: 'Finds initials from two words', input: 'ada lovelace', expected: 'AL', detail: 'The first letters are A and L.' },
      { label: 'Handles a single name', input: 'Cher', expected: 'C', detail: 'A single word has one initial.' },
      { label: 'Ignores extra spaces', input: '  Jamie   Chen ', expected: 'JC', detail: 'Extra spaces should not create blank initials.' },
    ],
  },
  {
    id: 'longest-word',
    title: 'Find the longest word',
    prompt: 'Write a function that returns the longest word in a sentence. If there is a tie, return the first longest word.',
    example: 'findLongestWord("Learn to build web apps") → "build"',
    functionName: 'findLongestWord',
    starterCode: 'function findLongestWord(sentence) {\n  // Split the sentence into words and keep the longest one.\n\n}',
    hint: 'Keep track of the longest word seen so far as you look through the words.',
    tests: [
      { label: 'Finds a longest word', input: 'Learn to build web apps', expected: 'build', detail: 'build is the longest word in this sentence.' },
      { label: 'Keeps the first word in a tie', input: 'bright planet sky', expected: 'bright', detail: 'bright and planet tie, so return the first one.' },
      { label: 'Handles an empty sentence', input: '', expected: '', detail: 'There is no longest word in empty text.' },
    ],
  },
  {
    id: 'remove-duplicates',
    title: 'Remove duplicate numbers',
    prompt: 'Write a function that returns the unique numbers from an array, keeping their original order.',
    example: 'removeDuplicates([2, 1, 2, 3, 1]) → [2, 1, 3]',
    functionName: 'removeDuplicates',
    starterCode: 'function removeDuplicates(numbers) {\n  // Keep the first occurrence of each number.\n\n}',
    hint: 'A Set remembers values it has already seen. You can use one to filter repeated values.',
    tests: [
      { label: 'Removes repeated values', input: [2, 1, 2, 3, 1], expected: [2, 1, 3], detail: 'Keep only the first occurrence of each number.' },
      { label: 'Preserves unique values', input: [4, 5, 6], expected: [4, 5, 6], detail: 'An array without duplicates should stay the same.' },
      { label: 'Handles an empty array', input: [], expected: [], detail: 'An empty array has no duplicates.' },
    ],
  },
]

const bugFixChallenges: BugFixChallenge[] = [
  {
    id: 'is-even',
    title: 'Find the even-number bug',
    description: 'This function returns true for odd numbers instead of even ones. Fix it so it correctly identifies even integers.',
    functionName: 'isEven',
    starterCode: 'function isEven(number) {\n  return number % 2 === 1;\n}',
    hint: 'The remainder of an even integer divided by 2 is 0.',
    examples: [{ input: 'isEven(4)', output: 'true' }, { input: 'isEven(7)', output: 'false' }],
    tests: [
      { label: 'Recognizes positive even numbers', input: 4, expected: true, detail: 'isEven(4) should return true.' },
      { label: 'Rejects odd numbers', input: 7, expected: false, detail: 'isEven(7) should return false.' },
      { label: 'Handles zero', input: 0, expected: true, detail: 'Zero is even.' },
      { label: 'Handles negative even numbers', input: -2, expected: true, detail: 'Negative even integers are still even.' },
    ],
  },
  {
    id: 'square-number',
    title: 'Fix the square function',
    description: 'This function adds two to a number instead of multiplying the number by itself.',
    functionName: 'square',
    starterCode: 'function square(number) {\n  return number + 2;\n}',
    hint: 'A square is a number multiplied by itself.',
    examples: [{ input: 'square(3)', output: '9' }, { input: 'square(-4)', output: '16' }],
    tests: [
      { label: 'Squares a positive number', input: 3, expected: 9, detail: '3 multiplied by itself is 9.' },
      { label: 'Squares a negative number', input: -4, expected: 16, detail: 'A negative number times itself is positive.' },
      { label: 'Handles zero', input: 0, expected: 0, detail: 'Zero squared is zero.' },
      { label: 'Handles decimals', input: 1.5, expected: 2.25, detail: '1.5 multiplied by itself is 2.25.' },
    ],
  },
  {
    id: 'first-item',
    title: 'Return the first item',
    description: 'This function skips the first array item. Fix it so it returns the first value, or null when the array is empty.',
    functionName: 'getFirst',
    starterCode: 'function getFirst(items) {\n  return items[1];\n}',
    hint: 'Array positions start at 0. Check whether an item exists before returning it.',
    examples: [{ input: 'getFirst(["red", "blue"])', output: '"red"' }, { input: 'getFirst([])', output: 'null' }],
    tests: [
      { label: 'Returns the first array value', input: ['red', 'blue'], expected: 'red', detail: 'The first value is at position 0.' },
      { label: 'Handles a one-item array', input: ['only'], expected: 'only', detail: 'A one-item array still has a first value.' },
      { label: 'Returns null for an empty array', input: [], expected: null, detail: 'There is no first item in an empty array.' },
      { label: 'Keeps the value type', input: [42, 17], expected: 42, detail: 'Return the first number without changing it.' },
    ],
  },
  {
    id: 'capitalize-word',
    title: 'Capitalize a word correctly',
    description: 'This function changes the whole word to uppercase. Fix it so only the first letter is uppercase and the rest are lowercase.',
    functionName: 'capitalize',
    starterCode: 'function capitalize(word) {\n  return word.toUpperCase();\n}',
    hint: 'Combine the first character in uppercase with the rest of the word in lowercase.',
    examples: [{ input: 'capitalize("hello")', output: '"Hello"' }, { input: 'capitalize("mIXED")', output: '"Mixed"' }],
    tests: [
      { label: 'Capitalizes a lowercase word', input: 'hello', expected: 'Hello', detail: 'Only the first character should be uppercase.' },
      { label: 'Normalizes mixed case', input: 'mIXED', expected: 'Mixed', detail: 'The remaining letters should be lowercase.' },
      { label: 'Handles an empty string', input: '', expected: '', detail: 'An empty string stays empty.' },
      { label: 'Handles one character', input: 'a', expected: 'A', detail: 'The only character becomes uppercase.' },
    ],
  },
  {
    id: 'clamp-number',
    title: 'Keep a number in range',
    description: 'This function always returns the smallest of the value, 0, and 100. Fix it so the result stays between 0 and 100.',
    functionName: 'clamp',
    starterCode: 'function clamp(value) {\n  return Math.min(value, 0, 100);\n}',
    hint: 'First keep the value from going below 0, then keep it from going above 100.',
    examples: [{ input: 'clamp(-5)', output: '0' }, { input: 'clamp(120)', output: '100' }],
    tests: [
      { label: 'Clamps below the minimum', input: -5, expected: 0, detail: 'Values below 0 should become 0.' },
      { label: 'Keeps an in-range value', input: 45, expected: 45, detail: 'Values already in range should not change.' },
      { label: 'Clamps above the maximum', input: 120, expected: 100, detail: 'Values above 100 should become 100.' },
      { label: 'Keeps the boundaries', input: 0, expected: 0, detail: 'The lower boundary is included.' },
    ],
  },
  {
    id: 'reverse-text',
    title: 'Reverse the text',
    description: 'This function sorts letters alphabetically instead of reversing their order.',
    functionName: 'reverseText',
    starterCode: 'function reverseText(text) {\n  return text.split("").sort().join("");\n}',
    hint: 'Turn the text into characters, reverse their order, and join them back together.',
    examples: [{ input: 'reverseText("code")', output: '"edoc"' }, { input: 'reverseText("web")', output: '"bew"' }],
    tests: [
      { label: 'Reverses a word', input: 'code', expected: 'edoc', detail: 'The characters should appear in reverse order.' },
      { label: 'Reverses repeated letters', input: 'level', expected: 'level', detail: 'A palindrome looks the same after reversal.' },
      { label: 'Handles one character', input: 'x', expected: 'x', detail: 'A one-character string stays the same.' },
      { label: 'Handles empty text', input: '', expected: '', detail: 'Empty text stays empty.' },
    ],
  },
]

function getLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getChallengeForDate<T>(date: Date, challenges: T[]): T {
  const dayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
  const index = ((dayNumber % challenges.length) + challenges.length) % challenges.length
  return challenges[index]
}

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
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const currentDateRef = useRef(currentDate)
  const dateKey = getLocalDateKey(currentDate)
  const today = currentDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
  const dailyChallenge = getChallengeForDate(currentDate, dailyWarmupChallenges)
  const bugChallenge = getChallengeForDate(currentDate, bugFixChallenges)
  const dailyCodeKey = `codework-daily-code:${dateKey}:${dailyChallenge.id}`
  const bugCodeKey = `codework-fix-bug-code:${dateKey}:${bugChallenge.id}`
  const [dailyCodeState, setDailyCodeState] = useState(() => ({
    dateKey,
    challengeId: dailyChallenge.id,
    value: localStorage.getItem(dailyCodeKey) ??
      (dailyChallenge.id === 'sum-positive' ? localStorage.getItem('codework-daily-code') : null) ??
      dailyChallenge.starterCode,
  }))
  const [bugCodeState, setBugCodeState] = useState(() => ({
    dateKey,
    challengeId: bugChallenge.id,
    value: localStorage.getItem(bugCodeKey) ??
      (bugChallenge.id === 'is-even' ? localStorage.getItem('codework-fix-bug-code') : null) ??
      bugChallenge.starterCode,
  }))
  const code = dailyCodeState.dateKey === dateKey && dailyCodeState.challengeId === dailyChallenge.id
    ? dailyCodeState.value
    : localStorage.getItem(dailyCodeKey) ?? dailyChallenge.starterCode
  const bugCode = bugCodeState.dateKey === dateKey && bugCodeState.challengeId === bugChallenge.id
    ? bugCodeState.value
    : localStorage.getItem(bugCodeKey) ?? bugChallenge.starterCode
  const setCode = (value: string) => setDailyCodeState({ dateKey, challengeId: dailyChallenge.id, value })
  const setBugCode = (value: string) => setBugCodeState({ dateKey, challengeId: bugChallenge.id, value })
  const [page, setPage] = useState<AppPage>('daily')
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
    localStorage.getItem(`codework-xp-award:${dateKey}:fix-bug-${bugChallenge.id}`) === 'true',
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
  const [completedRoadmapSectionTests, setCompletedRoadmapSectionTests] = useState(loadCompletedRoadmapSectionTests)
  const completedRoadmapRef = useRef(completedRoadmapChallenges)
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null)
  const selectedRoadmapIdRef = useRef<string | null>(null)
  const [selectedRoadmapTestStage, setSelectedRoadmapTestStage] = useState<string | null>(null)
  const [activeRoadmapTestQuestions, setActiveRoadmapTestQuestions] = useState<RoadmapSectionQuestion[]>([])
  const [roadmapTestQuestionIndex, setRoadmapTestQuestionIndex] = useState(0)
  const [roadmapTestAnswers, setRoadmapTestAnswers] = useState<number[]>([])
  const [roadmapTestSelectedAnswer, setRoadmapTestSelectedAnswer] = useState<number | null>(null)
  const [roadmapTestScore, setRoadmapTestScore] = useState<number | null>(null)
  const [roadmapTestRewarded, setRoadmapTestRewarded] = useState(false)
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
  }, [dateKey])

  useEffect(() => {
    if (dailyCodeState.dateKey === dateKey && dailyCodeState.challengeId === dailyChallenge.id) {
      localStorage.setItem(dailyCodeKey, dailyCodeState.value)
    }
  }, [dailyCodeKey, dailyChallenge.id, dailyCodeState, dateKey])

  useEffect(() => {
    if (bugCodeState.dateKey === dateKey && bugCodeState.challengeId === bugChallenge.id) {
      localStorage.setItem(bugCodeKey, bugCodeState.value)
    }
  }, [bugCodeKey, bugChallenge.id, bugCodeState, dateKey])

  useEffect(() => {
    let midnightTimer = 0
    const refreshDate = () => {
      const now = new Date()
      const nextDateKey = getLocalDateKey(now)
      if (getLocalDateKey(currentDateRef.current) === nextDateKey) return

      const nextBugChallenge = getChallengeForDate(now, bugFixChallenges)
      currentDateRef.current = now
      setCurrentDate(now)
      setResults([])
      setBugResults([])
      setBugRunRequested(false)
      setHintVisible(false)
      setBugHintVisible(false)
      setCompleted(localStorage.getItem('codework-daily-complete') === nextDateKey)
      setBugCompleted(localStorage.getItem('codework-fix-bug-complete') === nextDateKey)
      setBugRewarded(localStorage.getItem(`codework-xp-award:${nextDateKey}:fix-bug-${nextBugChallenge.id}`) === 'true')
      setCelebrating(false)
    }
    const scheduleMidnightRefresh = () => {
      const now = new Date()
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      const timer = window.setTimeout(() => {
        refreshDate()
        midnightTimer = scheduleMidnightRefresh()
      }, Math.max(1, nextMidnight.getTime() - now.getTime() + 25))
      return timer
    }
    midnightTimer = scheduleMidnightRefresh()
    const handleResume = () => {
      refreshDate()
      window.clearTimeout(midnightTimer)
      midnightTimer = scheduleMidnightRefresh()
    }
    window.addEventListener('focus', handleResume)
    document.addEventListener('visibilitychange', handleResume)
    return () => {
      window.clearTimeout(midnightTimer)
      window.removeEventListener('focus', handleResume)
      document.removeEventListener('visibilitychange', handleResume)
    }
  }, [])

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
          const { challengeId, dateKey, functionName, checks } = event.data;
          if (!/^[A-Za-z_$][\\w$]*$/.test(functionName)) throw new Error('Invalid challenge function.');
          const fn = new Function(event.data.code + '; return typeof ' + functionName + ' === "function" ? ' + functionName + ' : null;')();
          if (typeof fn !== 'function') throw new Error('Define a ' + functionName + ' function.');
          const tests = checks.map((check) => {
            try {
              const actual = fn(check.input);
              return {
                label: check.label,
                passed: JSON.stringify(actual) === JSON.stringify(check.expected),
                detail: check.detail
              };
            } catch (error) {
              return {
                label: check.label,
                passed: false,
                detail: error instanceof Error ? error.message : String(error)
              };
            }
          });
          output.className = messages.length ? '' : 'output-idle';
          output.textContent = messages.length ? messages.join('\\n') : 'Add console.log(' + functionName + '(…)) to show a result';
          parent.postMessage({ type: 'test-results', challengeId, dateKey, results: tests }, '*');
        } catch (error) {
          output.textContent = error.message;
          output.className = 'preview-error';
          parent.postMessage({ type: 'test-results', challengeId: event.data.challengeId, dateKey: event.data.dateKey, results: [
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
          const { challengeId, dateKey, functionName, checks } = event.data;
          if (!/^[A-Za-z_$][\\w$]*$/.test(functionName)) throw new Error('Invalid challenge function.');
          const fn = new Function(event.data.code + '; return typeof ' + functionName + ' === "function" ? ' + functionName + ' : null;')();
          if (typeof fn !== 'function') throw new Error('Define a ' + functionName + ' function.');
          const results = checks.map((check) => {
            try {
              const actual = fn(check.input);
              return {
                label: check.label,
                passed: JSON.stringify(actual) === JSON.stringify(check.expected),
                detail: check.detail
              };
            } catch (error) {
              return {
                label: check.label,
                passed: false,
                detail: error instanceof Error ? error.message : String(error)
              };
            }
          });
          parent.postMessage({ type: 'bug-test-results', challengeId, dateKey, results }, '*');
        } catch (error) {
          parent.postMessage({ type: 'bug-test-results', challengeId: event.data.challengeId, dateKey: event.data.dateKey, results: [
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
            const label = form?.querySelector('label');
            const input = form?.querySelector('input[type="email"]');
            const labelConnected = Boolean(label && input && (label.htmlFor === input.id || label.contains(input)));
            const button = form?.querySelector('button[type="submit"]');
            results = [
              { label: 'Connect the email label to its input', passed: Boolean(label && label.textContent.trim() && labelConnected), detail: 'Associate the visible label with the email input' },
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
  const selectedRoadmapTest = roadmapStages.find((stage) => stage.id === selectedRoadmapTestStage)
  const selectedRoadmapTestQuestions = activeRoadmapTestQuestions
  const selectedRoadmapTestQuestion = selectedRoadmapTestQuestions?.[roadmapTestQuestionIndex]
  const selectedRoadmapLesson = selectedRoadmapChallenge ? roadmapLessons[selectedRoadmapChallenge.id] : undefined
  const roadmapProgress = roadmapChallenges.filter((challenge) => completedRoadmapChallenges.includes(challenge.id)).length +
    completedRoadmapSectionTests.length
  const roadmapStepCount = roadmapChallenges.length + roadmapStages.length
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
        if (event.data.dateKey !== dateKey || event.data.challengeId !== bugChallenge.id) return
        const nextResults = event.data.results as TestResult[]
        setBugResults(nextResults)
        if (nextResults.length > 1 && nextResults.every((result) => result.passed)) {
          if (localStorage.getItem('codework-fix-bug-complete') !== dateKey) {
            localStorage.setItem('codework-fix-bug-complete', dateKey)
            setBugCompleted(true)
            setBugRewarded(awardXp(`fix-bug-${bugChallenge.id}`, 15))
          } else {
            setBugCompleted(true)
          }
        }
        return
      }
      if (event.data?.type === 'test-results') {
        if (event.data.dateKey !== dateKey || event.data.challengeId !== dailyChallenge.id) return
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
  }, [awardXp, bugChallenge.id, dailyChallenge.id, dateKey])

  const runCode = () => {
    setResults([])
    setPreviewKey((key) => key + 1)
  }

  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#challenge-preview')
    if (!frame || page !== 'daily') return
    const send = () => frame.contentWindow?.postMessage({
      type: 'run-code',
      code,
      dateKey,
      challengeId: dailyChallenge.id,
      functionName: dailyChallenge.functionName,
      checks: dailyChallenge.tests,
    }, '*')
    const timer = window.setTimeout(send, 100)
    return () => window.clearTimeout(timer)
  }, [code, dateKey, dailyChallenge, page, previewKey])

  useEffect(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#bug-challenge-runner')
    if (!frame || page !== 'fix-bug' || !bugRunRequested) return
    const send = () => {
      frame.contentWindow?.postMessage({
        type: 'run-bug-code',
        code: bugCode,
        dateKey,
        challengeId: bugChallenge.id,
        functionName: bugChallenge.functionName,
        checks: bugChallenge.tests,
      }, '*')
      setBugRunRequested(false)
    }
    const timer = window.setTimeout(send, 100)
    return () => window.clearTimeout(timer)
  }, [bugChallenge, bugCode, bugPreviewKey, bugRunRequested, dateKey, page])

  const passedCount = results.filter((result) => result.passed).length
  const shareResult = async () => {
    const squares = results.length
      ? results.map((result) => result.passed ? '🟩' : '🟥').join('')
      : '⬜⬜⬜'
    await navigator.clipboard?.writeText(`CodeWork • ${today}\n${squares}\n${passedCount}/${results.length || 3} tests`)
  }

  const resetCode = () => setCode(dailyChallenge.starterCode)
  const runBugCode = () => {
    setBugResults([])
    setBugRunRequested(true)
    setBugPreviewKey((key) => key + 1)
  }
  const resetBugCode = () => {
    setBugCode(bugChallenge.starterCode)
    setBugResults([])
  }
  const openRoadmapChallenge = (challenge: RoadmapChallenge) => {
    if (!isRoadmapChallengeUnlocked(challenge, completedRoadmapRef.current, completedRoadmapSectionTests)) return

    setSelectedRoadmapTestStage(null)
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
  const openRoadmapSectionTest = (stageId: string) => {
    if (!isRoadmapSectionTestUnlocked(stageId, completedRoadmapRef.current, completedRoadmapSectionTests)) return
    selectedRoadmapIdRef.current = null
    setSelectedRoadmapId(null)
    setSelectedRoadmapTestStage(stageId)
    setActiveRoadmapTestQuestions(getNextRoadmapTestQuestions(stageId))
    setRoadmapTestQuestionIndex(0)
    setRoadmapTestAnswers([])
    setRoadmapTestSelectedAnswer(null)
    setRoadmapTestScore(null)
    setRoadmapTestRewarded(
      localStorage.getItem(`codework-xp-award:once:roadmap-section-test-${stageId}`) === 'true',
    )
  }
  const backToRoadmap = () => {
    selectedRoadmapIdRef.current = null
    setSelectedRoadmapId(null)
    setSelectedRoadmapTestStage(null)
    setRoadmapResults([])
  }
  const selectRoadmapTestAnswer = (answer: number) => {
    if (roadmapTestSelectedAnswer !== null || !selectedRoadmapTestQuestions) return
    setRoadmapTestSelectedAnswer(answer)
    setRoadmapTestAnswers((current) => [...current.slice(0, roadmapTestQuestionIndex), answer])
  }
  const advanceRoadmapSectionTest = () => {
    if (roadmapTestSelectedAnswer === null || !selectedRoadmapTestQuestions || !selectedRoadmapTestStage) return
    if (roadmapTestQuestionIndex < selectedRoadmapTestQuestions.length - 1) {
      setRoadmapTestQuestionIndex((current) => current + 1)
      setRoadmapTestSelectedAnswer(null)
      return
    }

    const answers = [...roadmapTestAnswers.slice(0, roadmapTestQuestionIndex), roadmapTestSelectedAnswer]
    const score = selectedRoadmapTestQuestions.reduce(
      (total, question, index) => total + Number(answers[index] === question.correctIndex),
      0,
    )
    setRoadmapTestScore(score)
    if (score >= ROADMAP_TEST_PASS_SCORE) {
      const updated = [...new Set([...completedRoadmapSectionTests, selectedRoadmapTestStage])]
      setCompletedRoadmapSectionTests(updated)
      localStorage.setItem('codework-roadmap-section-tests', JSON.stringify(updated))
      const rewarded = awardXp(`roadmap-section-test-${selectedRoadmapTestStage}`, 25, true)
      setRoadmapTestRewarded(
        rewarded || localStorage.getItem(`codework-xp-award:once:roadmap-section-test-${selectedRoadmapTestStage}`) === 'true',
      )
    }
  }
  const retryRoadmapSectionTest = () => {
    if (selectedRoadmapTestStage) {
      setActiveRoadmapTestQuestions(getNextRoadmapTestQuestions(selectedRoadmapTestStage))
    }
    setRoadmapTestQuestionIndex(0)
    setRoadmapTestAnswers([])
    setRoadmapTestSelectedAnswer(null)
    setRoadmapTestScore(null)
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
                      : selectedRoadmapTest
                        ? `${selectedRoadmapTest.title.toUpperCase()} SECTION TEST`
                      : 'LEARNING ROADMAP'}
            </p>
            <h1>
              {page === 'daily'
                ? "Today's challenge"
                : page === 'skill-check'
                  ? 'Find your sharp edges'
                  : page === 'fix-bug'
                    ? 'Debug a function'
                    : selectedRoadmapChallenge?.title || (selectedRoadmapTest ? `${selectedRoadmapTest.title} checkpoint` : 'Your learning roadmap')}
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

            <h2>{dailyChallenge.title}</h2>
            <p className="prompt">{dailyChallenge.prompt}</p>

            <div className="example">
              <span>Example</span>
              <code>{dailyChallenge.example}</code>
            </div>
            <p className="output-help">Add a <code>console.log</code> call for your function to display its result in the preview.</p>

            <div className="hint-section">
              <button type="button" className="hint-button" onClick={() => setHintVisible((visible) => !visible)}>
                <Icon name="hint" /> {hintVisible ? 'Hide hint' : 'Need a hint?'}
              </button>
              {hintVisible && <p className="hint-copy">{dailyChallenge.hint}</p>}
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
                key={`${dateKey}-${dailyChallenge.id}-${previewKey}`}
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
              <h2>{bugChallenge.title}</h2>
              <p className="prompt">{bugChallenge.description}</p>
              <div className="example bug-example">
                <span>Expected</span>
                {bugChallenge.examples.map((example) => (
                  <code key={example.input}>{example.input} <b>→</b> {example.output}</code>
                ))}
              </div>
              <div className="hint-section">
                <button type="button" className="hint-button" onClick={() => setBugHintVisible((visible) => !visible)}>
                  <Icon name="hint" /> {bugHintVisible ? 'Hide hint' : 'Need a hint?'}
                </button>
                {bugHintVisible && <p className="hint-copy">{bugChallenge.hint}</p>}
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
              <p className="bug-sandbox-note"><Icon name="check" /> Your code runs in an isolated sandbox. Fix the bug, then run all {bugChallenge.tests.length} checks.</p>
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
        ) : page === 'challenges' && selectedRoadmapTest && selectedRoadmapTestQuestion && selectedRoadmapTestQuestions ? (
          <section className="skill-page roadmap-quiz-page">
            <button type="button" className="roadmap-back-button" onClick={backToRoadmap}>
              <span aria-hidden="true">←</span> Back to roadmap
            </button>
            <div className="skill-quiz-grid">
              <article className="skill-question-card roadmap-quiz-card">
                {roadmapTestScore === null ? (
                  <>
                    <div className="skill-question-progress">
                      <span>QUESTION {roadmapTestQuestionIndex + 1} OF {selectedRoadmapTestQuestions.length}</span>
                      <div className="skill-progress-track"><span style={{ width: `${((roadmapTestQuestionIndex + 1) / selectedRoadmapTestQuestions.length) * 100}%` }} /></div>
                    </div>
                    <span className="skill-topic-label">{selectedRoadmapTest.title} · SECTION TEST</span>
                    <h2>{selectedRoadmapTestQuestion.prompt}</h2>
                    <div className="skill-options" role="group" aria-label="Answer choices">
                      {selectedRoadmapTestQuestion.options.map((option, index) => {
                        const correct = roadmapTestSelectedAnswer !== null && index === selectedRoadmapTestQuestion.correctIndex
                        const incorrect = roadmapTestSelectedAnswer === index && !correct
                        return (
                          <button
                            type="button"
                            className={`skill-option ${correct ? 'correct' : ''} ${incorrect ? 'incorrect' : ''}`}
                            key={option}
                            onClick={() => selectRoadmapTestAnswer(index)}
                            disabled={roadmapTestSelectedAnswer !== null}
                            aria-pressed={roadmapTestSelectedAnswer === index}
                          >
                            <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                            <span>{option}</span>
                            {correct && <Icon name="check" />}
                          </button>
                        )
                      })}
                    </div>
                    {roadmapTestSelectedAnswer !== null && (
                      <div className={`skill-feedback ${roadmapTestSelectedAnswer === selectedRoadmapTestQuestion.correctIndex ? 'feedback-correct' : 'feedback-review'}`} role="status">
                        <strong>{roadmapTestSelectedAnswer === selectedRoadmapTestQuestion.correctIndex ? 'That’s right!' : 'Review this idea.'}</strong>
                        <span>{selectedRoadmapTestQuestion.explanation}</span>
                      </div>
                    )}
                    <div className="skill-question-footer">
                      <span>{roadmapTestQuestionIndex + 1} / {selectedRoadmapTestQuestions.length}</span>
                      <button className="run-button" type="button" onClick={advanceRoadmapSectionTest} disabled={roadmapTestSelectedAnswer === null}>
                        {roadmapTestQuestionIndex === selectedRoadmapTestQuestions.length - 1 ? 'Finish section test' : 'Next question'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="roadmap-quiz-result-wrap">
                    <span className="skill-overline"><Icon name={roadmapTestScore >= ROADMAP_TEST_PASS_SCORE ? 'check' : 'target'} /> SECTION TEST RESULTS</span>
                    <div className={`roadmap-quiz-result ${roadmapTestScore >= ROADMAP_TEST_PASS_SCORE ? 'passed' : 'failed'}`} role="status">
                      <h2>{roadmapTestScore >= ROADMAP_TEST_PASS_SCORE ? 'Section complete!' : 'Keep practicing and try again.'}</h2>
                      <p>You got {roadmapTestScore} out of {selectedRoadmapTestQuestions.length} correct. {roadmapTestScore >= ROADMAP_TEST_PASS_SCORE
                        ? `You need ${ROADMAP_TEST_PASS_SCORE} correct answers to unlock the next section.`
                        : `Review the mini lessons and score at least ${ROADMAP_TEST_PASS_SCORE} out of ${selectedRoadmapTestQuestions.length} to unlock the next section.`}</p>
                    </div>
                    {roadmapTestScore >= ROADMAP_TEST_PASS_SCORE && (
                      <div className="reward-banner roadmap-quiz-reward">
                        <div className="reward-icon"><Icon name="spark" /></div>
                        <div className="reward-copy"><strong>Checkpoint passed!</strong><span>{roadmapTestRewarded ? 'You earned 25 XP' : 'Your checkpoint reward was already claimed'}</span></div>
                        <span className="reward-points">{roadmapTestRewarded ? '+25 XP' : 'Done'}</span>
                      </div>
                    )}
                    <div className="roadmap-quiz-actions">
                      <button type="button" className="secondary-button" onClick={retryRoadmapSectionTest}>
                        <Icon name="reset" /> Retake test
                      </button>
                      {roadmapTestScore >= ROADMAP_TEST_PASS_SCORE && (
                        <button type="button" className="run-button" onClick={backToRoadmap}>
                          Continue roadmap
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
              <aside className="skill-progress-card">
                <h3>What you learned</h3>
                <p className="roadmap-section-test-copy">Choose one answer for each question. Each attempt draws a different set. Score at least {ROADMAP_TEST_PASS_SCORE} correct to unlock the next section.</p>
                <ol className="practice-list">
                  {roadmapChallenges.filter((challenge) => challenge.stage === selectedRoadmapTestStage).map((challenge) => (
                    <li key={challenge.id}>
                      <strong>{roadmapLessons[challenge.id].title}</strong>
                      <span>{challenge.subject}</span>
                    </li>
                  ))}
                </ol>
              </aside>
            </div>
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
                {selectedRoadmapLesson && (
                  <section className="roadmap-lesson-card" aria-labelledby="roadmap-lesson-title">
                    <span className="roadmap-lesson-label">Mini lesson · learn before you code</span>
                    <h3 id="roadmap-lesson-title">{selectedRoadmapLesson.title}</h3>
                    <p>{selectedRoadmapLesson.explanation}</p>
                    <pre><code>{selectedRoadmapLesson.example}</code></pre>
                    <p className="roadmap-lesson-example-note">Different example: use the idea, not the exact code.</p>
                    <p className="roadmap-lesson-takeaway">{selectedRoadmapLesson.takeaway}</p>
                  </section>
                )}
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
                <p>Learn a concept before each challenge, then finish the section with a five-question test. Each attempt draws new questions; pass with {ROADMAP_TEST_PASS_SCORE} correct answers to unlock what comes next.</p>
              </div>
              <div className="roadmap-progress-summary">
                <strong>{roadmapProgress}<span> / {roadmapStepCount}</span></strong>
                <span>steps and tests completed</span>
                <div className="roadmap-progress-track"><span style={{ width: `${(roadmapProgress / roadmapStepCount) * 100}%` }} /></div>
              </div>
            </div>
            {roadmapStages.map((stage, stageIndex) => {
              const stageChallenges = roadmapChallenges.filter((challenge) => challenge.stage === stage.id)
              const isSectionTestComplete = completedRoadmapSectionTests.includes(stage.id)
              const isSectionTestUnlocked = isRoadmapSectionTestUnlocked(stage.id, completedRoadmapChallenges, completedRoadmapSectionTests)
              return (
                <section className="roadmap-stage" key={stage.id}>
                  <header className="roadmap-stage-header">
                    <span>STAGE {String(stageIndex + 1).padStart(2, '0')}</span>
                    <div><h2>{stage.title}</h2><p>{stage.description}</p></div>
                  </header>
                  <div className="roadmap-steps">
                    {stageChallenges.map((challenge) => {
                      const index = roadmapChallenges.findIndex((item) => item.id === challenge.id)
                      const isComplete = completedRoadmapChallenges.includes(challenge.id)
                      const isUnlocked = isRoadmapChallengeUnlocked(challenge, completedRoadmapChallenges, completedRoadmapSectionTests)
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
                    <article className={`roadmap-node roadmap-section-test-node ${isSectionTestComplete ? 'roadmap-complete' : ''} ${isSectionTestUnlocked ? 'roadmap-unlocked' : 'roadmap-locked'}`} key={`${stage.id}-section-test`}>
                      <div className="roadmap-node-number">{isSectionTestComplete ? <Icon name="check" /> : <Icon name="target" />}</div>
                      <div className="roadmap-node-content">
                        <div className="roadmap-node-meta"><span>SECTION CHECKPOINT</span><span>{ROADMAP_TEST_QUESTION_COUNT} questions</span><span>Multiple choice</span></div>
                        <h3>{stage.title} test</h3>
                        <p className="roadmap-section-test-copy">Review what you learned. Each attempt draws a different set; score at least {ROADMAP_TEST_PASS_SCORE} out of {ROADMAP_TEST_QUESTION_COUNT} to unlock the next section.</p>
                      </div>
                      <div className="roadmap-node-action">
                        <span className={`roadmap-node-status ${isSectionTestComplete ? 'complete' : ''}`}>{isSectionTestComplete ? 'Passed' : isSectionTestUnlocked ? 'Ready' : 'Locked'}</span>
                        <button
                          className="roadmap-section-test-button"
                          type="button"
                          disabled={!isSectionTestUnlocked}
                          onClick={() => openRoadmapSectionTest(stage.id)}
                        >
                          {isSectionTestComplete ? 'Review test' : isSectionTestUnlocked ? 'Take test' : 'Locked'}
                        </button>
                      </div>
                    </article>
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
