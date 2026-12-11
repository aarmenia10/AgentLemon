import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  followerCountLabel,
  followLabel,
  followTitle,
  privateNote,
} from '../src/components/profile/followState'

test('the follow button names where the visitor stands', () => {
  assert.equal(followLabel('none', false), 'Follow')
  assert.equal(followLabel('none', true), 'Request to follow')
  assert.equal(followLabel('pending', true), 'Requested')
  assert.equal(followLabel('active', false), 'Following')
  assert.equal(followLabel('active', true), 'Following')
})

test('only buttons that undo something explain it', () => {
  assert.equal(followTitle('none'), undefined)
  assert.match(followTitle('active') ?? '', /unfollow/)
  assert.match(followTitle('pending') ?? '', /cancel/)
})

test('a private account explains what the visitor can and cannot see', () => {
  assert.equal(privateNote(false, 5), null)
  assert.equal(privateNote(false, null), null)
  assert.match(privateNote(true, null) ?? '', /once your request is approved/)
  assert.match(privateNote(true, 3) ?? '', /need approval/)
})

test('follower counts pluralise', () => {
  assert.equal(followerCountLabel(0), 'followers')
  assert.equal(followerCountLabel(1), 'follower')
  assert.equal(followerCountLabel(2), 'followers')
})
