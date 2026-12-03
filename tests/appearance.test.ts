import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  ACCENTS,
  DARK_BACKGROUNDS,
  DEFAULT_STATE,
  KEYS,
  LIGHT_BACKGROUNDS,
  contrast,
  defaultTokenSets,
  derive,
  findPreset,
  guardAccent,
  guardBackground,
  loadState,
  parseHex,
  mix,
  prePaintDefaults,
  refreshCache,
  resolveColors,
  resetState,
  saveState,
  textOnAccent,
  tokensFor,
  type AppearanceState,
  type Mode,
  type Rgb,
  type StorageLike,
} from '../src/theme/appearance'

function memoryStorage(
  initial: Record<string, string> = {},
): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

/** Storage whose every call throws, like a browser with site data blocked. */
const throwingStorage: StorageLike = {
  getItem() {
    throw new Error('blocked')
  },
  setItem() {
    throw new Error('blocked')
  },
  removeItem() {
    throw new Error('blocked')
  },
}

const state = (patch: Partial<AppearanceState>): AppearanceState => ({
  ...DEFAULT_STATE,
  ...patch,
})

test('preset lookup finds the owner-chosen colors', () => {
  assert.deepEqual(findPreset(DARK_BACKGROUNDS, 'black')?.rgb, [10, 10, 10])
  assert.deepEqual(findPreset(DARK_BACKGROUNDS, 'charcoal')?.rgb, [24, 24, 27])
  assert.deepEqual(findPreset(DARK_BACKGROUNDS, 'midnight')?.rgb, [12, 18, 34])
  assert.deepEqual(findPreset(LIGHT_BACKGROUNDS, 'cream')?.rgb, [246, 241, 231])
  assert.equal(findPreset(LIGHT_BACKGROUNDS, 'cream')?.label, 'Cream')
  assert.deepEqual(findPreset(DARK_BACKGROUNDS, 'espresso')?.rgb, [28, 24, 20])
  assert.equal(findPreset(DARK_BACKGROUNDS, 'espresso')?.label, 'Espresso')
  // The older presets stay.
  assert.deepEqual(findPreset(LIGHT_BACKGROUNDS, 'white')?.rgb, [255, 255, 255])
  assert.deepEqual(
    findPreset(LIGHT_BACKGROUNDS, 'soft-gray')?.rgb,
    [244, 244, 245],
  )
  assert.deepEqual(findPreset(ACCENTS, 'lemon')?.rgb, [250, 214, 40])
  assert.deepEqual(findPreset(ACCENTS, 'purple')?.rgb, [97, 66, 255])
  assert.equal(findPreset(ACCENTS, 'nope'), undefined)
  // Light backgrounds are not offered in dark mode and the reverse.
  assert.equal(findPreset(DARK_BACKGROUNDS, 'white'), undefined)
})

test('defaults are light, cream, espresso, and lemon + purple', () => {
  assert.equal(DEFAULT_STATE.mode, 'light')
  assert.equal(DEFAULT_STATE.accent, 'lemon-purple')
  const { bg, accent } = resolveColors(DEFAULT_STATE)
  assert.deepEqual(bg, [246, 241, 231])
  assert.deepEqual(accent, [250, 214, 40])
  const dark = resolveColors({ ...DEFAULT_STATE, mode: 'dark' })
  assert.deepEqual(dark.bg, [28, 24, 20])
  assert.deepEqual(dark.accent, [250, 214, 40])
})

test('lemon + purple fills with lemon and writes text in purple', () => {
  const light = tokensFor(DEFAULT_STATE).tokens
  assert.equal(light['--lm-accent'], '#fad628')
  assert.equal(light['--lm-accent-ink'], '#000000')
  assert.equal(light['--lm-accent-text'], '#573be6')
  const dark = tokensFor({ ...DEFAULT_STATE, mode: 'dark' }).tokens
  assert.equal(dark['--lm-accent'], '#fad628')
  assert.equal(dark['--lm-accent-ink'], '#000000')
  assert.equal(dark['--lm-accent-text'], '#a391ff')
})

test('cream and espresso derive the surfaces and lines of the design tokens', () => {
  const near = (a: string, b: string) => {
    const x = parseHex(a)!
    const y = parseHex(b)!
    return x.every((c, i) => Math.abs(c - y[i]) <= 2)
  }
  const light = tokensFor(DEFAULT_STATE).tokens
  const dark = tokensFor({ ...DEFAULT_STATE, mode: 'dark' }).tokens
  for (const [tokens, page, surface, surface2, line] of [
    [light, '#f6f1e7', '#ece7de', '#e2ded5', '#dcd7ce'],
    [dark, '#1c1814', '#2a2622', '#35312e', '#36322d'],
  ] as const) {
    assert.ok(near(tokens['--lm-bg'], page), tokens['--lm-bg'])
    assert.ok(near(tokens['--lm-surface'], surface), tokens['--lm-surface'])
    assert.ok(
      near(tokens['--lm-surface-2'], surface2),
      tokens['--lm-surface-2'],
    )
    assert.ok(near(tokens['--lm-border'], line), tokens['--lm-border'])
  }
  assert.equal(light['--lm-shadow'], '0 18px 40px -20px rgb(28 24 20 / 0.28)')
  assert.equal(dark['--lm-shadow'], '0 18px 40px -18px rgb(0 0 0 / 0.8)')
})

test('text on accent is black or white, whichever contrasts more', () => {
  assert.deepEqual(textOnAccent([250, 214, 40]), [0, 0, 0])
  assert.deepEqual(textOnAccent([97, 66, 255]), [255, 255, 255])
  assert.deepEqual(textOnAccent([255, 255, 255]), [0, 0, 0])
  assert.deepEqual(textOnAccent([0, 0, 0]), [255, 255, 255])
  // Whatever the accent, the pick reaches AA for normal text.
  for (let r = 0; r <= 255; r += 51) {
    for (let g = 0; g <= 255; g += 51) {
      for (let b = 0; b <= 255; b += 51) {
        const fill: Rgb = [r, g, b]
        assert.ok(contrast(fill, textOnAccent(fill)) >= 4.5, `rgb(${fill})`)
      }
    }
  }
})

test('contrast ratio matches the WCAG reference values', () => {
  assert.equal(Math.round(contrast([0, 0, 0], [255, 255, 255])), 21)
  assert.equal(contrast([255, 255, 255], [255, 255, 255]), 1)
})

test('contrast guard moves a custom accent that is too close to the background', () => {
  const darkBg: Rgb = [10, 10, 10]
  const tooDark = guardAccent([20, 20, 20], darkBg)
  assert.ok(tooDark.warning, 'warns')
  assert.ok(contrast(tooDark.rgb, darkBg) >= 3)
  // It lightened, because the page is dark.
  assert.ok(tooDark.rgb[0] > 20)

  const lightBg: Rgb = [255, 255, 255]
  const tooLight = guardAccent([250, 250, 200], lightBg)
  assert.ok(tooLight.warning, 'warns')
  assert.ok(contrast(tooLight.rgb, lightBg) >= 3)
  assert.ok(tooLight.rgb[0] < 250)

  const fine = guardAccent([97, 66, 255], darkBg)
  assert.equal(fine.warning, null)
  assert.deepEqual(fine.rgb, [97, 66, 255])
})

test('the guard runs on a custom accent chosen in the app state', () => {
  const resolved = resolveColors(
    state({ mode: 'dark', accent: 'custom', customAccent: '#111111' }),
  )
  assert.equal(resolved.warnings.length, 1)
  assert.ok(contrast(resolved.accent, resolved.bg) >= 3)
  const { warnings } = tokensFor(
    state({ mode: 'dark', accent: 'custom', customAccent: '#111111' }),
  )
  assert.equal(warnings.length, 1)
})

test('a custom background stays on the right side of its mode', () => {
  assert.equal(guardBackground([20, 20, 30], 'dark').warning, null)
  const lightInDark = guardBackground([240, 240, 240], 'dark')
  assert.ok(lightInDark.warning)
  assert.ok(lightInDark.rgb[0] < 120)
  const darkInLight = guardBackground([20, 20, 30], 'light')
  assert.ok(darkInLight.warning)
  assert.ok(darkInLight.rgb[0] > 150)
})

const ACCENT_CHOICES = [...ACCENTS.map((preset) => preset.id), 'custom']

function allCombinations(): AppearanceState[] {
  const combos: AppearanceState[] = []
  const customs: Record<Mode, string[]> = {
    dark: ['#05030c', '#faf6ec', '#808080', '#595959', '#f02919'],
    light: ['#05030c', '#faf6ec', '#808080', '#0068ff', '#ffe9a0'],
  }
  for (const mode of ['dark', 'light'] as const) {
    const presets = mode === 'dark' ? DARK_BACKGROUNDS : LIGHT_BACKGROUNDS
    const choices = [
      ...presets.map((preset) => ({ id: preset.id, hex: '' })),
      ...customs[mode].map((hex) => ({ id: 'custom', hex })),
    ]
    for (const bg of choices) {
      for (const accent of ACCENT_CHOICES) {
        combos.push({
          ...DEFAULT_STATE,
          mode,
          bg: { ...DEFAULT_STATE.bg, [mode]: bg.id },
          customBg: {
            ...DEFAULT_STATE.customBg,
            [mode]: bg.hex || DEFAULT_STATE.customBg[mode],
          },
          accent,
          customAccent: '#e11d9a',
        })
      }
    }
  }
  return combos
}

test('ink reaches 7:1 and secondary text reaches 4.5:1 on all surfaces', () => {
  const combos = allCombinations()
  assert.ok(combos.length > 60)
  for (const combo of combos) {
    const resolved = resolveColors(combo)
    const d = derive(
      resolved.bg,
      resolved.accent,
      combo.mode,
      resolved.accentLightSeed,
      resolved.accentTextSeed,
    )
    const label = `${combo.mode} bg=${combo.bg[combo.mode]} accent=${combo.accent}`
    const check = (name: string, fg: Rgb, bgs: Rgb[], min = 4.5) => {
      for (const bg of bgs) {
        const ratio = contrast(fg, bg)
        assert.ok(
          ratio >= min,
          `${label}: ${name} ${ratio.toFixed(2)} on rgb(${bg})`,
        )
      }
    }
    const surfaces = [d.bg, d.surface, d.surface2]
    check('ink', d.text, surfaces, 7)
    check('muted', d.muted, [d.bg, d.surface, d.surface2])
    check('accent text', d.accentText, [d.bg, d.surface, d.surface2])
    check('text on accent', d.accentInk, [d.accent])
    check('success text', d.successText, surfaces)
    check('danger text', d.dangerText, surfaces)
    check('warning text', d.warningText, surfaces)
    check(
      'warning text on its tint',
      d.warningText,
      surfaces.map((surface) => mix(surface, [250, 214, 40], 0.12)),
    )
  }
})

test('cream and espresso ink match the design within two RGB steps', () => {
  const expected = {
    light: { '--lm-text': '#1c1814', '--lm-muted': '#635f59' },
    dark: { '--lm-text': '#f6f1e7', '--lm-muted': '#aca79f' },
  }
  for (const mode of ['light', 'dark'] as const) {
    const { tokens } = tokensFor({ ...DEFAULT_STATE, mode })
    for (const [name, hex] of Object.entries(expected[mode])) {
      const actual = parseHex(tokens[name])!
      assert.ok(
        actual.every((value, i) => Math.abs(value - parseHex(hex)![i]) <= 2),
        name,
      )
    }
  }
})

test('only backgrounds that need more contrast move body ink past the warm endpoint', () => {
  for (const preset of [...LIGHT_BACKGROUNDS, ...DARK_BACKGROUNDS]) {
    const mode = LIGHT_BACKGROUNDS.includes(preset) ? 'light' : 'dark'
    const { tokens } = tokensFor({
      ...DEFAULT_STATE,
      mode,
      bg: { ...DEFAULT_STATE.bg, [mode]: preset.id },
    })
    assert.equal(tokens['--lm-text'], mode === 'light' ? '#1c1814' : '#f6f1e7')
  }
  const dark = tokensFor({
    ...DEFAULT_STATE,
    mode: 'dark',
    bg: { ...DEFAULT_STATE.bg, dark: 'custom' },
    customBg: { ...DEFAULT_STATE.customBg, dark: '#595959' },
  }).tokens
  assert.equal(dark['--lm-bg'], '#595959')
  assert.notEqual(dark['--lm-text'], '#f6f1e7')
  assert.ok(
    contrast(parseHex(dark['--lm-text'])!, parseHex(dark['--lm-surface-2'])!) >=
      7,
  )
})

test('the default lemon text on white is darkened until it is readable', () => {
  const light = resolveColors({
    ...DEFAULT_STATE,
    mode: 'light',
    bg: { ...DEFAULT_STATE.bg, light: 'white' },
    accent: 'lemon',
  })
  const d = derive(light.bg, light.accent, 'light', light.accentLightSeed)
  // The owner's seed, rgb(202,160,0), is only 2.5:1 on white, so it moves darker.
  assert.ok(contrast([202, 160, 0], [255, 255, 255]) < 3)
  assert.ok(contrast(d.accentText, [255, 255, 255]) >= 4.5)
  assert.ok(d.accentText[0] <= 202 && d.accentText[1] <= 160)
})

test('saved choices round-trip through storage', () => {
  const storage = memoryStorage()
  const chosen = state({
    mode: 'light',
    bg: { dark: 'midnight', light: 'cream' },
    accent: 'purple',
  })
  saveState(storage, chosen)
  for (const key of Object.keys(storage.data)) assert.ok(key)
  for (const key of storage.data.keys()) {
    assert.match(key, /^agentlemon[.:]/)
  }
  assert.deepEqual(loadState(storage), chosen)
  // The pre-paint cache holds ready-to-apply variables.
  const cache = JSON.parse(storage.data.get(KEYS.cache)!)
  assert.equal(cache.mode, 'light')
  assert.equal(cache.dark, false)
  assert.equal(cache.tokens['--lm-accent'], '#6142ff')
})

test('invalid saved values fall back to the defaults', () => {
  const storage = memoryStorage({
    [KEYS.mode]: 'purple',
    [KEYS.bgDark]: 'chartreuse',
    [KEYS.accent]: '<script>',
    [KEYS.customAccent]: 'not-a-color',
  })
  assert.deepEqual(loadState(storage), DEFAULT_STATE)
})

test('a new visitor with nothing saved gets light, cream, and lemon + purple', () => {
  assert.deepEqual(loadState(memoryStorage()), DEFAULT_STATE)
  assert.deepEqual(loadState(null), DEFAULT_STATE)
})

test('localStorage that throws never throws out of this module', () => {
  assert.deepEqual(loadState(throwingStorage), DEFAULT_STATE)
  assert.doesNotThrow(() => saveState(throwingStorage, DEFAULT_STATE))
  assert.doesNotThrow(() => saveState(null, DEFAULT_STATE))
})

test('reset returns to cream and lemon + purple', () => {
  assert.deepEqual(resetState(), DEFAULT_STATE)
  const { tokens } = tokensFor(resetState())
  assert.equal(tokens['--lm-bg'], '#f6f1e7')
  assert.equal(tokens['--lm-accent'], '#fad628')
})

test('choices saved under the old defaults keep their look', () => {
  // A visitor who once saved dark, black, and lemon (the old defaults).
  const old = memoryStorage({
    [KEYS.mode]: 'dark',
    [KEYS.bgDark]: 'black',
    [KEYS.bgLight]: 'white',
    [KEYS.customBgDark]: '#0a0a0a',
    [KEYS.customBgLight]: '#ffffff',
    [KEYS.accent]: 'lemon',
    [KEYS.customAccent]: '#fad628',
  })
  const loaded = loadState(old)
  assert.equal(loaded.mode, 'dark')
  assert.deepEqual(loaded.bg, { dark: 'black', light: 'white' })
  assert.equal(loaded.accent, 'lemon')
  const { tokens } = tokensFor(loaded)
  assert.equal(tokens['--lm-bg'], '#0a0a0a')
  assert.equal(tokens['--lm-accent-text'], '#fad628')
  // Only the mode saved (the first theme toggle): the mode stays, colors are new.
  const modeOnly = loadState(memoryStorage({ [KEYS.mode]: 'dark' }))
  assert.equal(modeOnly.mode, 'dark')
  assert.equal(modeOnly.bg.dark, 'espresso')
})

test('the pre-paint cache is refreshed only when one is saved', () => {
  const none = memoryStorage()
  refreshCache(none, DEFAULT_STATE)
  assert.equal(none.data.size, 0)
  const stale = memoryStorage({
    [KEYS.cache]: JSON.stringify({ mode: 'light', dark: false, tokens: {} }),
  })
  refreshCache(stale, DEFAULT_STATE)
  const cache = JSON.parse(stale.data.get(KEYS.cache)!)
  assert.equal(cache.tokens['--lm-bg'], '#f6f1e7')
  assert.equal(stale.data.size, 1)
  assert.doesNotThrow(() => refreshCache(throwingStorage, DEFAULT_STATE))
})

test('the pre-paint defaults cover both modes', () => {
  const sets = defaultTokenSets()
  assert.equal(sets.dark.dark, true)
  assert.equal(sets.light.dark, false)
  assert.equal(sets.dark.tokens['--lm-bg'], '#1c1814')
  assert.equal(sets.light.tokens['--lm-bg'], '#f6f1e7')
  assert.equal(sets.light.tokens['--lm-accent'], '#fad628')
  assert.equal(prePaintDefaults().mode, 'light')
})

test('the CSS fallbacks paint the light default before any script runs', () => {
  const css = readFileSync(
    join(import.meta.dirname, '..', 'src', 'theme', 'tokens.css'),
    'utf8',
  )
  const root = /:root \{([^}]*)\}/.exec(css)?.[1] ?? ''
  const { tokens } = tokensFor(DEFAULT_STATE)
  for (const name of Object.keys(tokens))
    assert.ok(root.includes(`${name}: ${tokens[name]};`), name)
  const html = readFileSync(
    join(import.meta.dirname, '..', 'index.html'),
    'utf8',
  )
  assert.match(html, /Instrument\+Sans:wght@400;500;600/)
  assert.match(html, /JetBrains\+Mono:wght@400;600;700/)
  assert.doesNotMatch(html, /Inter\+Tight|Chakra/)
})

test('hex parsing accepts six digits and rejects the rest', () => {
  assert.deepEqual(parseHex('#fad628'), [250, 214, 40])
  assert.deepEqual(parseHex('FAD628'), [250, 214, 40])
  assert.equal(parseHex('#fff'), null)
  assert.equal(parseHex(42), null)
})
