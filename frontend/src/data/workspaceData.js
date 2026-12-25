/**
 * Workspace mock data.
 * ------------------------------------------------------------------
 * UI-only sample data for the workspace demo. No backend calls are made
 * and no API contract is changed.
 */

export const workspaceName = 'Workspace'

export const channelsSeed = [
  { id: 'general', name: 'general', unread: 12 },
  { id: 'dev-updates', name: 'dev-updates', unread: 3 },
  { id: 'product-discussion', name: 'product-discussion', unread: 0 },
  { id: 'project-sprintly', name: 'project-sprintly', unread: 0 },
  { id: 'random', name: 'random', unread: 0 },
  { id: 'announcements', name: 'announcements', unread: 0, icon: 'megaphone' },
]

export const channelInfo = {
  general: {
    description: 'General discussions about Sprintly. Keep it productive! 🚀',
    memberCount: 12,
  },
  'dev-updates': {
    description: 'Builds, releases and engineering updates.',
    memberCount: 9,
  },
  'product-discussion': {
    description: 'Ideas, feedback and product decisions.',
    memberCount: 7,
  },
  'project-sprintly': {
    description: 'Everything about building Sprintly itself.',
    memberCount: 11,
  },
  random: {
    description: 'Off-topic chatter, memes and watercooler talk.',
    memberCount: 12,
  },
  announcements: {
    description: 'Company-wide announcements.',
    memberCount: 12,
  },
}

export const directMessagesSeed = [
  {
    id: 'dm-priya',
    name: 'Priya Sharma',
    initials: 'PS',
    color: '#ec4899',
    status: 'online',
  },
  {
    id: 'dm-rahul',
    name: 'Rahul Mehta',
    initials: 'RM',
    color: '#f59e0b',
    status: 'online',
  },
  {
    id: 'dm-ananya',
    name: 'Ananya Patel',
    initials: 'AP',
    color: '#22c55e',
    status: 'online',
  },
  {
    id: 'dm-devansh',
    name: 'Devansh Singh',
    initials: 'DS',
    color: '#8b5cf6',
    status: 'online',
  },
]

export const members = [
  {
    id: 'sayam',
    name: 'Sayam Khajuria',
    initials: 'SK',
    color: '#7c8cf8',
    status: 'online',
  },
  {
    id: 'priya',
    name: 'Priya Sharma',
    initials: 'PS',
    color: '#ec4899',
    status: 'online',
  },
  {
    id: 'rahul',
    name: 'Rahul Mehta',
    initials: 'RM',
    color: '#f59e0b',
    status: 'away',
  },
  {
    id: 'ananya',
    name: 'Ananya Patel',
    initials: 'AP',
    color: '#22c55e',
    status: 'online',
  },
  {
    id: 'devansh',
    name: 'Devansh Singh',
    initials: 'DS',
    color: '#8b5cf6',
    status: 'online',
  },
  {
    id: 'muskaan',
    name: 'Muskaan',
    initials: 'MK',
    color: '#a855f7',
    status: 'online',
  },
  {
    id: 'arjun',
    name: 'Arjun Nair',
    initials: 'AN',
    color: '#3b82f6',
    status: 'away',
  },
  {
    id: 'neha',
    name: 'Neha Kapoor',
    initials: 'NK',
    color: '#14b8a6',
    status: 'offline',
  },
  {
    id: 'kabir',
    name: 'Kabir Malhotra',
    initials: 'KM',
    color: '#ef4444',
    status: 'online',
  },
  {
    id: 'isha',
    name: 'Isha Verma',
    initials: 'IV',
    color: '#eab308',
    status: 'away',
  },
  {
    id: 'rohan',
    name: 'Rohan Das',
    initials: 'RD',
    color: '#06b6d4',
    status: 'offline',
  },
  {
    id: 'tara',
    name: 'Tara Iyer',
    initials: 'TI',
    color: '#f472b6',
    status: 'online',
  },
]

export const currentUser = {
  name: 'Muskaan',
  initials: 'MK',
  color: '#a855f7',
  status: 'online',
}

/* ------------------------------------------------------------------ */
/* Channel details                                                     */
/* ------------------------------------------------------------------ */

export const NOTIFICATION_OPTIONS = [
  'All new posts',
  'Mentions only',
  'Nothing',
]

export const defaultChannelTabs = [
  { id: 'messages', label: 'Messages', icon: 'message', hidden: false },
  { id: 'files', label: 'Files', icon: 'folder', hidden: false },
  { id: 'pins', label: 'Pins', icon: 'pin', hidden: false },
  { id: 'canvas', label: 'Canvas', icon: 'layout', hidden: false },
]

export const defaultChannelSettings = {
  posting: 'Everyone',
  allowThreads: true,
}

const memberIdsFor = (count) =>
  members.slice(0, count).map((member) => member.id)

const makeChannelDetails = (name, overrides = {}) => {
  const info = channelInfo[name]

  return {
    channelId: `C08${name.replace(/[^a-z]/gi, '').slice(0, 8).toUpperCase()}`,
    topic: '',
    description: info.description,
    createdBy: 'Muskaan',
    createdAt: 'Mar 12, 2025',
    isPrivate: false,
    starred: false,
    notification: 'All new posts',
    memberCount: info.memberCount,
    memberIds: memberIdsFor(info.memberCount),
    agents: [],
    automations: [],
    tabs: defaultChannelTabs,
    settings: defaultChannelSettings,
    ...overrides,
  }
}

export const channelDetailsSeed = {
  general: makeChannelDetails('general', {
    channelId: 'C08GENERAL',
    topic: 'Company-wide updates, questions and day-to-day chatter.',
    createdBy: 'Sayam Khajuria',
    createdAt: 'Mar 12, 2025',
    starred: true,
    agents: [
      {
        id: 'github',
        name: 'GitHub',
        description: 'Pull request and commit updates',
        icon: 'github',
      },
    ],
    automations: [
      {
        id: 'auto-standup',
        name: 'Daily standup reminder',
        trigger: 'Every weekday at 9:30 AM',
        action: 'Post a reminder',
        enabled: true,
      },
    ],
  }),
  'dev-updates': makeChannelDetails('dev-updates', {
    channelId: 'C08DEVUPD',
    topic: 'Builds, releases and deploy notes.',
    createdBy: 'Devansh Singh',
    createdAt: 'Apr 02, 2025',
    notification: 'Mentions only',
  }),
  'product-discussion': makeChannelDetails('product-discussion', {
    channelId: 'C08PRODD',
    topic: 'Product ideas, feedback and prioritization.',
    createdBy: 'Ananya Patel',
    createdAt: 'Apr 18, 2025',
  }),
  'project-sprintly': makeChannelDetails('project-sprintly', {
    channelId: 'C08SPRNT',
    topic: 'Design, engineering and launch notes for Sprintly.',
    createdBy: 'Rahul Mehta',
    createdAt: 'May 06, 2025',
    isPrivate: true,
  }),
  random: makeChannelDetails('random', {
    channelId: 'C08RANDOM',
    topic: 'Memes, links and general nonsense.',
    createdBy: 'Priya Sharma',
    createdAt: 'Mar 20, 2025',
  }),
  announcements: makeChannelDetails('announcements', {
    channelId: 'C08ANNONCE',
    topic: 'Important company announcements only.',
    createdBy: 'Sayam Khajuria',
    createdAt: 'Mar 12, 2025',
  }),
}

export const createEmptyChannelDetails = (name) => ({
  channelId: `C08${name.replace(/[^a-z]/gi, '').slice(0, 8).toUpperCase() || 'NEW'}`,
  topic: '',
  description: '',
  createdBy: currentUser.name,
  createdAt: 'Today',
  isPrivate: false,
  starred: false,
  notification: 'All new posts',
  memberCount: 1,
  memberIds: ['muskaan'],
  agents: [],
  automations: [],
  tabs: defaultChannelTabs,
  settings: defaultChannelSettings,
})


const sayam = { name: 'Sayam Khajuria', initials: 'SK', color: '#7c8cf8' }
const priya = { name: 'Priya Sharma', initials: 'PS', color: '#ec4899' }
const rahul = { name: 'Rahul Mehta', initials: 'RM', color: '#f59e0b' }
const ananya = { name: 'Ananya Patel', initials: 'AP', color: '#22c55e' }
const devansh = { name: 'Devansh Singh', initials: 'DS', color: '#8b5cf6' }

export const messagesSeed = {
  general: [
    {
      id: 'msg-1',
      author: sayam,
      time: '10:24 AM',
      content:
        'Hey team! The GitHub integration for projects is ready for testing. Please check the PR #342 and share your feedback.',
      attachment: {
        type: 'github',
        title: 'Pull Request #342',
        subtitle: 'feat: add GitHub repository sync',
        source: 'github.com',
        href: 'https://github.com',
      },
      reactions: [{ emoji: '👍', count: 3, active: false }],
    },
    {
      id: 'msg-2',
      author: priya,
      time: '10:32 AM',
      content: "Looks great! I'll test the contribution heatmap.",
      reactions: [{ emoji: '🎉', count: 1, active: false }],
    },
    {
      id: 'msg-3',
      author: rahul,
      time: '11:15 AM',
      content:
        'Can we also add filters for contributors? It will help in large repos.',
    },
    {
      id: 'msg-4',
      author: ananya,
      time: '11:20 AM',
      content: "Sure, I'll add that in the next update. 👍",
    },
    { id: 'divider-today', type: 'divider', label: 'Today' },
    {
      id: 'msg-5',
      author: devansh,
      time: '04:12 PM',
      content:
        'Deployed the latest build to staging. You can check it now!',
      attachment: {
        type: 'deployment',
        title: 'Sprintly Staging',
        subtitle: 'https://sprintly.vercel.app',
        href: 'https://sprintly.vercel.app',
      },
    },
  ],
  'dev-updates': [
    {
      id: 'dev-1',
      author: devansh,
      time: '09:05 AM',
      content:
        'v0.4.2 is out: faster dashboard queries and a fix for the heatmap tooltip.',
    },
    {
      id: 'dev-2',
      author: sayam,
      time: '09:40 AM',
      content: 'CI is green on main. Deploying the staging build now.',
      reactions: [{ emoji: '🚀', count: 2, active: false }],
    },
  ],
  'product-discussion': [
    {
      id: 'prod-1',
      author: ananya,
      time: 'Yesterday',
      content:
        'Should the members panel be collapsible on tablets? Curious what everyone thinks.',
    },
    {
      id: 'prod-2',
      author: priya,
      time: 'Yesterday',
      content:
        'Yes please. On smaller screens it should become a drawer instead of squeezing the chat.',
    },
  ],
  'project-sprintly': [
    {
      id: 'proj-1',
      author: rahul,
      time: '08:20 AM',
      content:
        'The workspace view is coming together nicely. Channel search and DMs are wired up.',
    },
    {
      id: 'proj-2',
      author: sayam,
      time: '08:34 AM',
      content: 'Nice. Let us keep the right panel limited to members for now.',
    },
  ],
  random: [
    {
      id: 'random-1',
      author: devansh,
      time: 'Yesterday',
      content: 'Anyone else have way too many browser tabs open right now? 😅',
    },
    {
      id: 'random-2',
      author: priya,
      time: 'Yesterday',
      content: 'Only 47. That is basically zero, right?',
      reactions: [{ emoji: '😂', count: 4, active: false }],
    },
  ],
  announcements: [
    {
      id: 'ann-1',
      author: sayam,
      time: 'Mon, 9:00 AM',
      content:
        'Sprintly 0.4 is live for everyone. Thanks for the feedback during the beta!',
    },
  ],
  'dm-priya': [
    {
      id: 'dm-priya-1',
      author: priya,
      time: '10:32 AM',
      content: 'Hey! Did you get a chance to look at the heatmap PR?',
    },
    {
      id: 'dm-priya-2',
      author: { name: 'Muskaan', initials: 'MK', color: '#a855f7' },
      time: '10:35 AM',
      content: 'Yes, testing it now. Looks great so far!',
    },
  ],
  'dm-rahul': [
    {
      id: 'dm-rahul-1',
      author: rahul,
      time: '11:15 AM',
      content: 'Can we sync on the contributor filters later today?',
    },
  ],
  'dm-ananya': [
    {
      id: 'dm-ananya-1',
      author: ananya,
      time: '11:21 AM',
      content: 'I pushed the redesign for the members panel. Take a look when you can.',
    },
  ],
  'dm-devansh': [
    {
      id: 'dm-devansh-1',
      author: devansh,
      time: '04:12 PM',
      content: 'Staging is updated with the latest build. Ready for a smoke test.',
    },
  ],
}
