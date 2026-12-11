import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  friendStanding,
  friendStandingText,
} from '../src/components/profile/friendState'

test('a profile shows the stored friend state, not just Add friend', () => {
  assert.equal(friendStanding(null, 'me'), 'none')
  assert.equal(
    friendStanding({ sender_uid: 'me', status: 'accepted' }, 'me'),
    'friends',
  )
  assert.equal(
    friendStanding({ sender_uid: 'them', status: 'accepted' }, 'me'),
    'friends',
  )
  assert.equal(
    friendStanding({ sender_uid: 'me', status: 'pending' }, 'me'),
    'outgoing',
  )
  assert.equal(
    friendStanding({ sender_uid: 'them', status: 'pending' }, 'me'),
    'incoming',
  )
})

test('each standing has its own sentence', () => {
  assert.equal(
    friendStandingText('friends', 'tommy'),
    'You and @tommy are friends.',
  )
  assert.match(friendStandingText('outgoing', 'tommy'), /Request sent/)
  assert.match(friendStandingText('incoming', 'tommy'), /already sent you/)
})
