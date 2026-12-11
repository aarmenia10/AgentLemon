/**
 * AgentLemon Academy: the 10-minute beginner course at `/academy`.
 *
 * Contract between the content (this file) and the page that renders it
 * (`src/pages/AcademyPage.tsx`). The page reads only what is exported here;
 * the wording lives here so it can be tested and changed without touching UI.
 *
 * Audience: people who do not know what an agent, a skill, or a connector is.
 * Plain words, short sentences, one action per step.
 */
import { ACCOUNT_RESOURCE } from '../services/connectorConfig'

/** The connector link the Academy teaches: the signed-in one, a superset of
 * the public link, because the lessons save the learner's own items
 * (docs/CONNECTOR_AUTH.md section 3). */
export const ACADEMY_CONNECTOR_URL = ACCOUNT_RESOURCE

export interface AcademyCopy {
  /** Button and box label, for example "Copy the prompt". */
  label: string
  /** The exact text the learner copies. */
  text: string
}

export interface AcademyLink {
  label: string
  /** A path on this site, for example `/settings`. */
  to: string
}

/** One app card in the connect step. Keep hints short: menu names change. */
export interface AcademyApp {
  /** Matches an id in `CLIENT_APPS` (packages/connector/src/clients.ts), or
   * `other` for the catch-all card. */
  clientId: string
  name: string
  /** One or two plain sentences: where to look, no button-by-button path. */
  hint: string
}

export interface AcademyStep {
  /** Stable id: progress is stored under it, so never rename one. */
  id: string
  title: string
  /** Rough minutes for this step. The steps add up to the advertised total. */
  minutes: number
  /** Plain-language paragraphs, shown in order. */
  body: readonly string[]
  /** Optional text to copy into the AI chat. */
  copy?: AcademyCopy
  /** Optional page on this site the step points to. */
  link?: AcademyLink
  /** Optional per-app cards (the connect step). */
  apps?: readonly AcademyApp[]
  /** Optional second copy box that works in any app. */
  fallbackCopy?: AcademyCopy
}

export const ACADEMY_TITLE = 'AgentLemon Academy'

export const ACADEMY_TAGLINE =
  'In 10 to 15 minutes, connect AgentLemon to any AI you use and make your first agent and skill.'

/** The promise, as short bullets for the top of the page. */
export const ACADEMY_PROMISE: readonly string[] = [
  'Connect AgentLemon to your AI so you can stop copying and pasting between apps.',
  'Learn what agents and skills are by trying one of each.',
  'Make and save a simple agent and skill of your own.',
]

export const ACADEMY_APPS: readonly AcademyApp[] = [
  {
    clientId: 'claude',
    name: 'Claude',
    hint: 'Open Settings and look for Connectors. Add a custom connector, paste the link, then connect and sign in.',
  },
  {
    clientId: 'chatgpt',
    name: 'ChatGPT',
    hint: 'Open Settings and look for Apps (some workspaces call it Plugins). Create a custom one, paste the link, choose OAuth, then sign in. A workspace admin may need to allow it.',
  },
  {
    clientId: 'gemini',
    name: 'Gemini',
    hint: 'Open Settings and look for Connected apps. Add a custom connector with the link, then sign in. Start a new chat afterward.',
  },
  {
    clientId: 'cursor',
    name: 'Cursor',
    hint: 'Open Settings, then Tools & MCP. Add a remote server with the link and sign in when asked.',
  },
  {
    clientId: 'vscode',
    name: 'VS Code and GitHub Copilot',
    hint: 'Run “MCP: Add Server” from the command palette. Choose HTTP, paste the link, and sign in when asked.',
  },
  {
    clientId: 'other',
    name: 'Any other AI app',
    hint: 'Look for Connectors, Integrations, Tools, or MCP in settings, and add a custom remote one with the link. Perplexity and Mistral Le Chat have this. If you can’t find it, ask your AI with the box below.',
  },
]

export const ACADEMY_STEPS: readonly AcademyStep[] = [
  {
    id: 'what',
    title: 'Meet AgentLemon',
    minutes: 1,
    body: [
      'AgentLemon is a library of ready-made helpers for your AI. It’s also a place to keep the helpers you make.',
      'You use them right inside the AI you already use or pay for, whether that’s Claude, ChatGPT, Gemini, or another. Your AI does the work, and AgentLemon keeps the instructions handy.',
    ],
  },
  {
    id: 'connect',
    title: 'Connect AgentLemon to your AI',
    minutes: 3,
    body: [
      'A connector lets your AI talk to AgentLemon. Your AI can’t add it to itself, so this one step is yours: you add the link below in your AI app’s settings. After that, your AI does the rest.',
      'Every AI app puts this in a different place, and the names change often. Pick your app below for a pointer. If yours isn’t listed, or the menus look different, use the box that asks your AI where to click.',
      'When it’s set up, ask your AI, “Am I signed in to AgentLemon?” Some apps only allow custom connectors on paid plans.',
    ],
    copy: { label: 'Copy the connection link', text: ACADEMY_CONNECTOR_URL },
    apps: ACADEMY_APPS,
    fallbackCopy: {
      label: 'Not sure where to click? Ask your AI',
      text: `I want to add a custom connector (also called a remote MCP server) to this app. Its address is ${ACADEMY_CONNECTOR_URL} and it signs in with OAuth. Where do I click in this app to add it? Give me the exact menu names you see for my plan, one step at a time.`,
    },
  },
  {
    id: 'agent',
    title: 'Try an agent',
    minutes: 2,
    body: [
      'An agent is a ready-made set of instructions that helps your AI act like a specialist for one job. A story editor, for example, can spot details that change from one scene to the next.',
      'Paste the prompt below into your chat. Your AI uses its AgentLemon tools to search, picks an agent, and follows its instructions on the example.',
    ],
    copy: {
      label: 'Copy the agent prompt',
      text: 'Use AgentLemon to find and use the Story Continuity Editor. In my story, Jo has only one key. Check just these two scenes: Jo loses her key in scene one. In scene two, she opens the door with it. Tell me what needs fixing and suggest one small change.',
    },
  },
  {
    id: 'skill',
    title: 'Try a skill',
    minutes: 2,
    body: [
      'A skill is a short how-to your AI can follow. A meeting notes skill can turn messy notes into a tidy summary.',
      'An agent gives your AI a role, and a skill gives it steps for a specific task. Try this skill on a few made-up notes.',
    ],
    copy: {
      label: 'Copy the skill prompt',
      text: 'Use AgentLemon to find the Meeting Notes Cleanup skill (meeting-notes-cleanup). Follow it with these notes: Sam will send the draft on Friday. Lee will check the dates. We still need to pick a room.',
    },
  },
  {
    id: 'make-skill',
    title: 'Make your first skill',
    minutes: 2,
    body: [
      'Think of a small task your AI just helped you with. You can save your own version of the steps so you can use them again.',
      'Try the prompt below in the same chat. Your skill is saved privately, where only you can see it. You’ll find it under My items.',
    ],
    copy: {
      label: 'Copy the make-a-skill prompt',
      text: 'Turn what we just did into a short skill called My Meeting Recap. Give it steps for pulling out decisions, to-dos, and open questions. Show me the steps, then save it to my AgentLemon when I say yes.',
    },
    link: { label: 'My items', to: '/me' },
  },
  {
    id: 'make-agent',
    title: 'Make your first agent',
    minutes: 2,
    body: [
      'Pick one job you’d like a specialist to do again. Give your AI a role and tell it what a good result looks like.',
      'Try the prompt below to make a story editor of your own. Your agent is saved privately, where only you can see it. Look for it under My items.',
    ],
    copy: {
      label: 'Copy the make-an-agent prompt',
      text: 'Turn our story check into a simple agent called My Story Checker. It should find one detail that doesn’t line up, point to the two lines, and suggest one small fix. Show me its instructions, then save it to my AgentLemon when I say yes.',
    },
    link: { label: 'My items', to: '/me' },
  },
  {
    id: 'next',
    title: 'Keep going',
    minutes: 1,
    body: [
      'From any AI app connected to your AgentLemon account, ask for one of your saved items by name.',
      'Open My items to share with friends or ask to make something public. AgentLemon reviews it before it appears in the public library.',
      'Want to try another helper? See the agents and skills picked for you.',
    ],
    link: { label: 'Agents and skills picked for you', to: '/suggestions' },
  },
]

/** Total minutes, from the steps. */
export function academyMinutes(): number {
  return ACADEMY_STEPS.reduce((sum, step) => sum + step.minutes, 0)
}

/** The one prompt the learner pastes into their AI before connecting. */
export function academyTutorPrompt(): string {
  return [
    'Open by saying “AI made simple: the AgentLemon Academy”. Be my patient tutor. Use short sentences and everyday words. Give me one action at a time and wait for me to say I’m done before moving on. Use only features you can confirm AgentLemon has.',
    `1. Connect. Ask which AI app I’m using. A connector lets this app talk to AgentLemon, and you can’t add it for me, so guide me. Use what you know about this app’s own settings and its own names for connectors, plugins or apps, and say if you’re unsure. The link to add is ${ACADEMY_CONNECTOR_URL} (a custom remote connector, sign in with OAuth). It is also on https://agentlemon.web.app/academy. If the menus differ from what you expect, look for Connectors, Apps, Integrations or MCP in settings, and ask me what I see. If needed, help me turn the connector on in this chat. Then use the AgentLemon account_status tool. If it asks me to connect, wait while I sign in and check again. If the tool is missing, setup isn’t finished for this chat, so help me recheck. If this app can’t add custom connectors or save items, tell me plainly and suggest another AI app.`,
    '2. Try an agent. Explain that an agent helps my AI act like a specialist. Use the search_registry tool to find Story Continuity Editor, then get_agent to read its instructions. Use it on this example, treating the lost key as the only established fact and checking only these two scenes: Jo loses her only key in scene one and opens a door with it in scene two. Show me one small fix and wait.',
    '3. Try a skill. Explain that a skill gives my AI steps for a specific task. Use the search_skills tool to find Meeting Notes Cleanup (meeting-notes-cleanup), then get_skill to read it. Use it on these notes: Sam will send the draft Friday. We still need to pick a room. Show me the recap and wait.',
    '4. Make a skill. Help me make a short how-to from the recap we just tried. Ask me to name it. Show me the instructions and ask if I want to save them. When I say yes, use save_skill to save it privately. Tell me when it’s saved and wait.',
    '5. Make an agent. Help me make a specialist for one small job, like checking a story for details that don’t line up. Show me its name and instructions and ask if I want to save it. When I say yes, use save_agent to save it privately. Confirm it saved. After I say I’m done, use list_my_items to show the two new items and point me to My items at https://agentlemon.web.app/me. Follow any additional pages until you find both.',
    'If a save fails, explain the reason in plain words. Saving requires signing in to AgentLemon, confirming my email, choosing a username, and allowing the app to save. If the item is too big, help me shorten it. Agents and skills can be up to 200 KB each, and each skill file can be up to 100 KB. Ask before trying again. Only say an item was saved after the save succeeds.',
  ].join('\n\n')
}
