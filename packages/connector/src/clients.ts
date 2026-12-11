/**
 * Apps allowed to connect to the account address (README 7.6, decision
 * 2026-12-10). To add an app: add one entry below, add its row to the
 * README section 4 decision log, and the test in tests/connector-clients.test.ts
 * covers every entry automatically. When an app is refused, the Worker's
 * error page prints the rejected redirect address.
 *
 * A redirect is accepted when it equals an entry in `exact`, or when it is
 * `prefix` followed by plain path segments (no query, fragment or userinfo).
 * Loopback redirects are handled separately in oauth.ts (any port).
 */
export interface ClientApp {
  id: string
  name: string
  exact?: string[]
  prefix?: string[]
}

export const CLIENT_APPS: ClientApp[] = [
  {
    id: 'claude',
    name: 'Claude',
    exact: [
      'https://claude.ai/api/mcp/auth_callback',
      'https://claude.com/api/mcp/auth_callback',
    ],
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    exact: ['https://chatgpt.com/connector_platform_oauth_redirect'],
    prefix: ['https://chatgpt.com/connector/oauth/'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    prefix: [
      'https://oauth-redirect.googleusercontent.com/r/',
      'https://oauth-redirect.googleusercontent.com/a/',
      'https://oauth-redirect-sandbox.googleusercontent.com/r/',
      'https://oauth-redirect-sandbox.googleusercontent.com/a/',
      'https://oauth-redirect-test.googleusercontent.com/r/',
      'https://oauth-redirect-test.googleusercontent.com/a/',
    ],
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    exact: ['https://vertexaisearch.cloud.google.com/oauth-redirect'],
  },
  {
    id: 'cursor',
    name: 'Cursor',
    exact: [
      'cursor://anysphere.cursor-mcp/oauth/callback',
      'https://www.cursor.com/agents/mcp/oauth/callback',
    ],
  },
  {
    id: 'vscode',
    name: 'VS Code and GitHub Copilot',
    exact: [
      'https://vscode.dev/redirect',
      'https://insiders.vscode.dev/redirect',
    ],
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    exact: [
      'https://www.perplexity.ai/rest/connections/oauth_callback',
      'https://enterprise.perplexity.ai/rest/connections/oauth_callback',
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral Le Chat',
    exact: ['https://callback.mistral.ai/v1/integrations_auth/oauth2_callback'],
  },
  {
    id: 'copilot-studio',
    name: 'Microsoft Copilot Studio',
    exact: ['https://global.consent.azure-apim.net/redirect'],
    prefix: ['https://global.consent.azure-apim.net/redirect/'],
  },
]

const SEGMENTS = /^[A-Za-z0-9_.~-]+(?:\/[A-Za-z0-9_.~-]+)*$/

/** True when the address belongs to a listed app (loopback excluded). */
export function listedRedirect(uri: string): boolean {
  for (const app of CLIENT_APPS) {
    if (app.exact?.includes(uri)) return true
    for (const prefix of app.prefix ?? []) {
      const rest = uri.startsWith(prefix) ? uri.slice(prefix.length) : ''
      if (
        SEGMENTS.test(rest) &&
        !rest.split('/').some((part) => part === '.' || part === '..')
      )
        return true
    }
  }
  return false
}
