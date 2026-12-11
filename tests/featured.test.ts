import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FeaturedSection } from '../src/components/home/FeaturedSection'
import {
  currentFeaturedWeek,
  loadFeatured,
  type FeaturedFeed,
} from '../src/lib/featured'
import { RouterProvider } from '../src/router/Router'

Object.assign(globalThis, {
  window: { location: { pathname: '/', search: '' } },
})

const now = new Date('2026-11-23T20:00:00Z')
const item: FeaturedFeed['items'][number] = {
  kind: 'agent',
  id: 'story-continuity-editor',
  version: '1.0.0',
  name: 'Story Continuity Editor',
  description: 'Track details across drafts.',
  author_handle: 'agentforge',
  note: 'Start here.',
}
const signal = new AbortController().signal

async function renderFeatured() {
  const featured = await loadFeatured(signal, now)
  return renderToStaticMarkup(
    createElement(RouterProvider, {
      children: createElement(FeaturedSection, { featured }),
    }),
  )
}

test('featured weeks start on Monday in UTC', () => {
  assert.equal(currentFeaturedWeek(now), '2026-11-23')
  assert.equal(
    currentFeaturedWeek(new Date('2026-11-22T23:59:59Z')),
    '2026-11-16',
  )
  assert.equal(
    currentFeaturedWeek(new Date('2027-01-01T00:00:00Z')),
    '2026-12-28',
  )
})

test('the home view hides invalid featured feeds', async (t) => {
  for (const [name, feed] of Object.entries({
    'future week': { week_of: '2026-11-30', items: [item] },
    'null week': { week_of: null, items: [item] },
    'malformed week': { week_of: '2026-11-22', items: [item] },
    'empty list': { week_of: '2026-11-23', items: [] },
    'oversized list': { week_of: '2026-11-23', items: Array(4).fill(item) },
    'malformed item': {
      week_of: '2026-11-23',
      items: [item, { ...item, name: null }],
    },
  })) {
    await t.test(name, async (subtest) => {
      const request = subtest.mock.method(globalThis, 'fetch', async () =>
        Response.json(feed),
      )
      assert.equal(await renderFeatured(), '')
      assert.deepEqual(request.mock.calls[0].arguments, [
        '/featured.json',
        { signal },
      ])
    })
  }
})

test('the home view hides featured picks when the fetch fails', async (t) => {
  for (const [name, response] of [
    ['network error', () => Promise.reject(new Error('Offline'))],
    ['HTTP error', () => Promise.resolve(new Response(null, { status: 503 }))],
    ['invalid JSON', () => Promise.resolve(new Response('<html>'))],
  ] as const) {
    await t.test(name, async (subtest) => {
      subtest.mock.method(globalThis, 'fetch', response)
      assert.equal(await renderFeatured(), '')
    })
  }
})

test('the current featured week is labeled This week', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now })
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ week_of: '2026-11-23', items: [item] }),
  )
  const html = await renderFeatured()
  assert.match(html, /<\/h2><p[^>]*>This week<\/p>/)
  assert.match(html, /<time dateTime="2026-11-23">November 23<\/time>/)
})

test('weeks-old featured picks stay visible with their date, saved order, and notes', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now })
  const feed: FeaturedFeed = {
    week_of: '2026-11-02',
    items: [
      { ...item, kind: 'skill', id: 'public-skill', name: 'Public Skill' },
      item,
    ],
  }
  t.mock.method(globalThis, 'fetch', async () => Response.json(feed))
  assert.deepEqual(await loadFeatured(signal, now), feed)
  const html = await renderFeatured()
  assert.match(html, /<\/h2><p[^>]*>Recent picks<\/p>/)
  assert.match(html, /<time dateTime="2026-11-02">November 2<\/time>/)
  assert.match(html, /Public Skill.*Story Continuity Editor/)
  assert.match(html, /Start here\./)
})

test('a saved pick is live, waiting for the export, or not public', async () => {
  const { featuredPickStatus } = await import('../src/lib/featured')
  const live = new Set(['agent:a'])
  const published = new Set(['agent:a', 'skill:b'])
  assert.equal(featuredPickStatus('agent:a', live, published), 'live')
  assert.equal(featuredPickStatus('skill:b', live, published), 'waiting')
  assert.equal(featuredPickStatus('council:c', live, published), 'not-public')
  assert.equal(featuredPickStatus('council:c', null, published), null)
})
