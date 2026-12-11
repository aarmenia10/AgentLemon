import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CLIENT_APPS } from '../packages/connector/src/clients'
import { READ } from '../src/services/connectorConfig'
import {
  CALLBACK,
  ORIGIN,
  VERIFIER,
  accountFixture,
  connectorClient,
  rpc,
  toolBody,
} from './connectorFixture'

const register = (
  client: ReturnType<typeof connectorClient>,
  redirect_uris: string[],
  extra: object = {},
) => client.json('/register', { redirect_uris, ...extra })

test('every listed app registers, and prefix entries take path segments only', async () => {
  const client = connectorClient()
  for (const app of CLIENT_APPS) {
    for (const uri of app.exact ?? [])
      assert.equal((await register(client, [uri])).status, 201, uri)
    for (const prefix of app.prefix ?? []) {
      assert.equal((await register(client, [`${prefix}app1`])).status, 201)
      assert.equal((await register(client, [`${prefix}a/b-c_d`])).status, 201)
      for (const bad of [
        prefix,
        `${prefix}a?x=1`,
        `${prefix}a#x`,
        `${prefix}../x`,
        `${prefix}a//b`,
        prefix.replace('https://', 'http://') + 'a',
        prefix.replace('https://', 'https://u:p@') + 'a',
      ])
        assert.equal((await register(client, [bad])).status, 400, bad)
    }
  }
})

test('unlisted apps, look-alike hosts, and plain http are refused', async () => {
  const client = connectorClient()
  for (const uri of [
    'https://example.com/callback',
    'https://claude.ai.evil.test/api/mcp/auth_callback',
    'https://evil.test/https://claude.ai/api/mcp/auth_callback',
    'https://oauth-redirect.googleusercontent.com.evil.test/r/x',
    'https://oauth-redirect.googleusercontent.com/x/app',
    'http://vscode.dev/redirect',
    'cursor://evil.app/oauth/callback',
    'javascript:alert(1)',
  ]) {
    const response = await register(client, [uri])
    assert.equal(response.status, 400, uri)
    assert.equal((await response.json()).error, 'invalid_redirect_uri')
  }
})

test('Gemini registers six redirects with client_secret_post and gets a verifiable secret', async () => {
  const client = connectorClient()
  const gemini = [
    'oauth-redirect',
    'oauth-redirect-sandbox',
    'oauth-redirect-test',
  ].flatMap((host) =>
    ['r', 'a'].map(
      (path) => `https://${host}.googleusercontent.com/${path}/APP1`,
    ),
  )
  const response = await register(client, gemini, {
    client_name: 'Gemini',
    token_endpoint_auth_method: 'client_secret_post',
    grant_types: ['authorization_code', 'refresh_token'],
  })
  assert.equal(response.status, 201)
  const body = await response.json()
  assert.equal(body.token_endpoint_auth_method, 'client_secret_post')
  assert.match(body.client_secret, /^[A-Za-z0-9_-]{43}$/)
  assert.equal(body.client_secret_expires_at, 0)
  assert.equal(body.redirect_uris.length, 6)
  const authorize = await client.authorize(body.client_id, {
    redirect_uri: gemini[0],
  })
  assert.equal(authorize.status, 302)

  const token = (fields: Record<string, string>, headers?: HeadersInit) =>
    client.request('/token', {
      method: 'POST',
      headers,
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: 'bogus',
        code_verifier: 'A'.repeat(43),
        redirect_uri: gemini[0],
        ...fields,
      }),
    })
  const missing = await token({ client_id: body.client_id })
  assert.equal(missing.status, 401)
  assert.equal((await missing.json()).error, 'invalid_client')
  assert.equal(
    (await token({ client_id: body.client_id, client_secret: 'x'.repeat(43) }))
      .status,
    401,
  )
  // A secret from another client does not work.
  const other = await (
    await register(client, [CALLBACK], {
      token_endpoint_auth_method: 'client_secret_basic',
    })
  ).json()
  assert.equal(
    (
      await token({
        client_id: body.client_id,
        client_secret: other.client_secret,
      })
    ).status,
    401,
  )
  // Right secret reaches the code check (a bogus code is invalid_grant).
  const post = await token({
    client_id: body.client_id,
    client_secret: body.client_secret,
  })
  assert.equal(post.status, 400)
  assert.equal((await post.json()).error, 'invalid_grant')
  const basic = `Basic ${btoa(`${other.client_id}:${other.client_secret}`)}`
  const viaBasic = await token(
    { redirect_uri: CALLBACK },
    { Authorization: basic },
  )
  assert.equal(viaBasic.status, 400)
  assert.equal((await viaBasic.json()).error, 'invalid_grant')
})

test('public clients stay public, and unknown auth methods are refused', async () => {
  const client = connectorClient()
  const response = await register(client, [CALLBACK])
  const body = await response.json()
  assert.equal(body.client_secret, undefined)
  assert.equal(body.token_endpoint_auth_method, 'none')
  for (const method of ['private_key_jwt', 'client_secret_jwt', 5])
    assert.equal(
      (
        await register(client, [CALLBACK], {
          token_endpoint_auth_method: method,
        })
      ).status,
      400,
    )
})

test('loopback redirects accept /callback, /oauth/callback and / on any port, and match per path', async () => {
  const client = connectorClient()
  for (const uri of [
    'http://localhost:8787/callback',
    'http://127.0.0.1:33418/',
    'http://127.0.0.1/',
    'http://localhost:43111/oauth/callback',
  ])
    assert.equal((await register(client, [uri])).status, 201, uri)
  for (const uri of [
    'http://localhost:8787/other',
    'http://127.0.0.2:1/',
    'http://localhost:70000/callback',
  ])
    assert.equal((await register(client, [uri])).status, 400, uri)
  // VS Code registers port 33418 but authorizes on a different loopback port.
  const id = await (
    await register(client, ['http://127.0.0.1/', 'http://127.0.0.1:33418/'])
  ).json()
  assert.equal(
    (
      await client.authorize(id.client_id, {
        redirect_uri: 'http://127.0.0.1:59656/',
      })
    ).status,
    302,
  )
  assert.equal(
    (
      await client.authorize(id.client_id, {
        redirect_uri: 'http://127.0.0.1:59656/callback',
      })
    ).status,
    400,
  )
})

test('discovery aliases serve the same metadata and list every auth method', async () => {
  const client = connectorClient()
  const main = await (
    await client.request('/.well-known/oauth-authorization-server')
  ).json()
  assert.deepEqual(main.token_endpoint_auth_methods_supported, [
    'none',
    'client_secret_post',
    'client_secret_basic',
  ])
  for (const path of [
    '/.well-known/openid-configuration',
    '/.well-known/oauth-authorization-server/account/mcp',
    '/.well-known/openid-configuration/account/mcp',
  ]) {
    const response = await client.request(path)
    assert.equal(response.status, 200, path)
    assert.deepEqual(await response.json(), main)
  }
  assert.equal(main.issuer, ORIGIN)
})

test('a Gemini-shaped sign-in (secret in the form, no scope, no resource) reaches the account tools', async () => {
  const client = accountFixture()
  const redirect = 'https://oauth-redirect.googleusercontent.com/r/APP1'
  const registered = await (
    await client.json('/register', {
      redirect_uris: [redirect],
      client_name: 'Gemini',
      token_endpoint_auth_method: 'client_secret_post',
    })
  ).json()
  const authorize = await client.authorize(registered.client_id, {
    redirect_uri: redirect,
    scope: null,
    resource: null,
  })
  assert.equal(authorize.status, 302)
  const hash = new URL(authorize.headers.get('Location')!).hash.slice(1)
  const r = new URLSearchParams(hash).get('r')!
  const cookie = authorize.headers.get('Set-Cookie')!.split(';')[0]
  const finished = await client.finish(
    await client.complete(r, 'firebase-initial', [READ]),
    cookie,
  )
  const code = new URL(finished.headers.get('Location')!).searchParams.get(
    'code',
  )!
  const token = await client.request('/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: registered.client_id,
      client_secret: registered.client_secret,
      code,
      code_verifier: VERIFIER,
      redirect_uri: redirect,
    }),
  })
  assert.equal(token.status, 200)
  const issued = await token.json()
  assert.equal(issued.scope, READ)
  const call = async (name: string, args: object = {}) =>
    toolBody(
      await client.send(rpc(name, args), '/account/mcp', issued.access_token),
    )
  const status = await call('account_status')
  assert.equal(status.handle, 'alice')
  assert.ok(status.tools.includes('get_my_stack'))
  assert.ok(!status.tools.includes('save_skill'))
  assert.ok(Array.isArray((await call('list_my_items')).items))
  // Gemini is not a stack app yet, so it is asked to name a stack.
  const stack = await call('get_my_stack')
  assert.equal(stack.stack ?? null, null)
  // A read-only grant refuses writes with a scope challenge, not a crash.
  const write = await client.send(
    rpc('save_skill', {}),
    '/account/mcp',
    issued.access_token,
  )
  assert.equal(write.status, 403)
})

test('an app that sends no scope is offered read and save, and the person can still decline saving', async () => {
  const client = connectorClient()
  const id = await client.register()
  const response = await client.authorize(id, { scope: null })
  assert.equal(response.status, 302)
  const r = new URLSearchParams(
    new URL(response.headers.get('Location')!).hash.slice(1),
  ).get('r')!
  const described = await (await client.consent('describe', { r })).json()
  assert.deepEqual(described.scopes, [READ, 'items:write'])
  // Asking only for a read scope still gets read only.
  const readOnly = await client.authorize(id, { scope: READ })
  const r2 = new URLSearchParams(
    new URL(readOnly.headers.get('Location')!).hash.slice(1),
  ).get('r')!
  assert.deepEqual(
    (await (await client.consent('describe', { r: r2 })).json()).scopes,
    [READ],
  )
})

test('the MCP address answers a client that sends a narrow Accept header', async () => {
  const client = connectorClient()
  const init = JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'probe', version: '1' },
    },
  })
  for (const path of ['/mcp', '/account/mcp'])
    for (const accept of ['application/json', '*/*', undefined]) {
      const response = await client.request(path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accept && { Accept: accept }),
        },
        body: init,
      })
      assert.equal(response.status, 200, `${path} ${accept}`)
      assert.equal(
        (await response.json()).result.serverInfo.name,
        'agentlemon-connector',
      )
    }
})

test('Gemini (User-Agent: Google) gets shallow tool schemas; other clients get the full ones', async () => {
  const client = connectorClient()
  const list = async (agent?: string) => {
    const response = await client.request('/account/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...(agent && { 'User-Agent': agent }),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    })
    return (await response.json()).result.tools as {
      name: string
      inputSchema: unknown
    }[]
  }
  const depth = (value: unknown): number =>
    value && typeof value === 'object'
      ? 1 + Math.max(0, ...Object.values(value).map((item) => depth(item)))
      : 0
  const has = (value: unknown, word: string): boolean =>
    JSON.stringify(value).includes(`"${word}"`)
  const full = await list('Mozilla')
  const gemini = await list('Google')
  assert.equal(gemini.length, full.length)
  assert.deepEqual(
    gemini.map(({ name }) => name),
    full.map(({ name }) => name),
  )
  const big = (tools: typeof full) =>
    tools.find(({ name }) => name === 'save_council')!.inputSchema
  assert.ok(has(big(full), 'oneOf'))
  assert.ok(!has(big(gemini), 'oneOf'))
  assert.ok(depth(big(gemini)) < depth(big(full)))
  assert.ok(depth(big(gemini)) <= 10)
  for (const tool of gemini) assert.ok(!has(tool.inputSchema, '$schema'))
  // Small tools are untouched, apart from the dropped $schema key.
  const { $schema, ...small } = full.find(
    ({ name }) => name === 'get_my_stack',
  )!.inputSchema as Record<string, unknown>
  assert.ok($schema)
  assert.deepEqual(
    gemini.find(({ name }) => name === 'get_my_stack')!.inputSchema,
    small,
  )
})
