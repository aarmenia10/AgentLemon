# Site-wide style verification

Playwright captured 118 PNGs in Chrome at device scale factor 2 against the Firebase Auth and Firestore emulators and a Vite practice preview.

| Theme | 1440 × 1000 viewport | 390 × 844 viewport |
| --- | --- | --- |
| Cream, Lemon + purple | [28 captures](cream-1440/) | [28 captures](cream-390/) |
| Espresso, Lemon + purple | [28 captures](espresso-1440/) | [28 captures](espresso-390/) |
| White, Teal | [3 captures](white-1440/) | [3 captures](white-390/) |

Each default-theme set covers all 23 route entries and patterns in the route table, including the index alias and a not-found URL. The five additional captures show the sign-in dialog, account sidebar, Request a Demo dialog, agent Advanced Options tab, and its install configuration. The White/Teal sets show Settings, Agents, and Home after changing the options in Settings and navigating.

The seeded practice accounts cover signed-in and reviewer-only screens. The public catalog includes a sample council and skill. The demo inbox shows a seeded request. Playwright supplies a fixture for the connector describe response because the connector worker runs outside the practice emulators. Connector sign-in uses Firebase Auth in practice mode.

Playwright checked the theme colors, viewport, device scale factor, and horizontal overflow for each capture. It also checked 13/21 JetBrains Mono in the install configuration, footer links against the floating demo button at the bottom of Enterprise, and zero Firestore requests on the signed-out home route and index alias in both default themes at both viewport sizes.
