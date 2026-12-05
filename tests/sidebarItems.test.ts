import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountItems } from '../src/components/nav/sidebarItems'

test('bug report inbox appears only for admins and shows its new count', () => {
  const memberItems = accountItems({
    isAdmin: false,
    founder: false,
    newDemoRequests: null,
    newBugReports: null,
  })
  assert.ok(!memberItems.some((item) => item.id === 'bug-reports'))

  const adminItem = accountItems({
    isAdmin: true,
    founder: false,
    newDemoRequests: null,
    newBugReports: 3,
  }).find((item) => item.id === 'bug-reports')
  assert.deepEqual(
    adminItem && {
      to: adminItem.to,
      label: adminItem.label,
      badge: adminItem.badge,
    },
    { to: '/admin/bug-reports', label: 'Bug reports', badge: 3 },
  )
})
