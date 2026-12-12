import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOLD_THRESHOLD, holdId, shouldHold } from '../scripts/moderationWatch'

const live = { visibility: 'public', review_status: 'approved' }

test('three reports hold a live public item', () => {
  assert.equal(HOLD_THRESHOLD, 3)
  assert.equal(shouldHold({ ...live, reportCount: 3 }), true)
  assert.equal(shouldHold({ ...live, reportCount: 2 }), false)
})

test('items that are not live are never held or touched', () => {
  assert.equal(
    shouldHold({
      visibility: 'public',
      review_status: 'pending',
      reportCount: 9,
    }),
    false,
  )
  assert.equal(
    shouldHold({
      visibility: 'private',
      review_status: 'approved',
      reportCount: 9,
    }),
    false,
  )
  assert.equal(shouldHold({ reportCount: 9 }), false)
})

test('hold ids match what the admin page deletes', () => {
  assert.equal(holdId('skill', 'binomial'), 'skill_binomial')
})
