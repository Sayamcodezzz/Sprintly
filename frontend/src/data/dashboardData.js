/**
 * Mock dashboard data.
 * ------------------------------------------------------------------
 * Everything in this file is UI-only sample data. Nothing here calls
 * or changes the existing backend API.
 */

export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export const currentUser = {
  name: 'Muskaan',
  initials: 'MK',
  color: '#8b5cf6',
}

export const navItems = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'projects', label: 'Projects', icon: 'folder' },
  { id: 'tasks', label: 'My Tasks', icon: 'tasks' },
  { id: 'team', label: 'Team', icon: 'users' },
  { id: 'workspace', label: 'Workspace', icon: 'message' },
  { id: 'reports', label: 'Reports', icon: 'bar-chart' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

export const project = {
  name: 'React Dashboard',
  description: 'Modern and responsive dashboard built with React',
  repoLabel: 'github.com/facebook/react',
  repoUrl: 'https://github.com/facebook/react',
  branch: 'main',
  updated: 'Updated 2 days ago',
  status: 'Live',
}

export const stats = [
  {
    id: 'commits',
    label: 'Total Commits',
    value: '1.2K',
    change: 12,
    icon: 'git-commit',
    accent: 'purple',
    points: [3, 4, 3, 5, 4, 6, 5, 7, 6, 8, 7, 9],
  },
  {
    id: 'pull-requests',
    label: 'Pull Requests',
    value: '245',
    change: 8,
    icon: 'git-pull-request',
    accent: 'violet',
    points: [2, 3, 3, 4, 3, 5, 4, 6, 5, 7, 6, 8],
  },
  {
    id: 'contributors',
    label: 'Contributors',
    value: '124',
    change: 5,
    icon: 'users',
    accent: 'blue',
    points: [4, 4, 5, 5, 6, 5, 6, 7, 6, 7, 7, 8],
  },
  {
    id: 'stars',
    label: 'Stars',
    value: '87.4K',
    icon: 'star',
    accent: 'yellow',
    external: true,
    points: [5, 6, 5, 7, 6, 6, 7, 6, 8, 7, 7, 8],
  },
]

export const contributors = [
  {
    id: 'facebook',
    username: 'facebook',
    commits: 482,
    accent: 'purple',
    avatar: { initials: 'FB', color: '#3f3f46', icon: 'github' },
  },
  {
    id: 'geaarom',
    username: 'geaarom',
    commits: 376,
    accent: 'purple',
    avatar: { initials: 'GA', color: '#8b5cf6' },
  },
  {
    id: 'sophia',
    username: 'sophia',
    commits: 210,
    accent: 'green',
    avatar: { initials: 'SO', color: '#ec4899' },
  },
  {
    id: 'kentcdodds',
    username: 'kentcdodds',
    commits: 198,
    accent: 'red',
    avatar: { initials: 'KC', color: '#f59e0b' },
  },
]

export const recentCommits = [
  {
    id: 'commit-1',
    message: 'Fix rendering issue in dashboard',
    author: 'geaarom',
    time: '2 hours ago',
    sha: 'a1f4e3c',
    avatar: { initials: 'GA', color: '#8b5cf6' },
  },
  {
    id: 'commit-2',
    message: 'Update dependencies',
    author: 'facebook',
    time: '4 hours ago',
    sha: 'b2d7f6e',
    avatar: { initials: 'FB', color: '#3f3f46', icon: 'github' },
  },
  {
    id: 'commit-3',
    message: 'Improve performance metrics',
    author: 'sophia',
    time: '6 hours ago',
    sha: 'c9e1b2d',
    avatar: { initials: 'SO', color: '#ec4899' },
  },
]

export const pullRequests = [
  {
    id: 'pr-542',
    number: 542,
    title: 'feat: add dark mode support',
    author: 'geaarom',
    time: '2 days ago',
    status: 'Merged',
    avatar: { initials: 'GA', color: '#8b5cf6' },
  },
  {
    id: 'pr-541',
    number: 541,
    title: 'fix: handle edge cases in chart',
    author: 'sophia',
    time: '4 hours ago',
    status: 'Open',
    avatar: { initials: 'SO', color: '#ec4899' },
  },
  {
    id: 'pr-540',
    number: 540,
    title: 'docs: update installation guide',
    author: 'facebook',
    time: '4 days ago',
    status: 'Closed',
    avatar: { initials: 'FB', color: '#3f3f46', icon: 'github' },
  },
]

/* ------------------------------------------------------------------ */
/* Contribution heatmap                                                */
/* ------------------------------------------------------------------ */

const TODAY = new Date(2026, 11, 11)

/** Deterministic PRNG so the heatmap looks the same on every render. */
function mulberry32(seed) {
  let a = seed
  return function random() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildHeatmap() {
  const random = mulberry32(20261211)
  const endOfWeek = new Date(TODAY)
  endOfWeek.setDate(endOfWeek.getDate() - endOfWeek.getDay()) // Sunday
  const totalWeeks = 53
  const weeks = []

  for (let w = 0; w < totalWeeks; w += 1) {
    const weekStart = new Date(endOfWeek)
    weekStart.setDate(endOfWeek.getDate() - (totalWeeks - 1 - w) * 7)
    const days = []

    for (let d = 0; d < 7; d += 1) {
      const date = new Date(weekStart)
      date.setDate(weekStart.getDate() + d)
      const future = date > TODAY
      let level = 0
      let count = 0

      if (!future) {
        const roll = random()
        if (roll > 0.22) level = 1
        if (roll > 0.48) level = 2
        if (roll > 0.72) level = 3
        if (roll > 0.9) level = 4
        if (level > 0) count = Math.round(level * 2 + random() * level * 2)
      }

      days.push({
        key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
        dateLabel: date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        count,
        level,
        future,
      })
    }

    weeks.push({ days, monthIndex: weekStart.getMonth() })
  }

  return weeks
}

export const heatmapWeeks = buildHeatmap()

export const heatmapPeriods = [
  { label: 'Last 3 Months', weeks: 13 },
  { label: 'Last 6 Months', weeks: 26 },
  { label: 'Last 12 Months', weeks: 53 },
]
