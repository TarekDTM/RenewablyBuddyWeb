# Renewable Buddy web

The web app for Renewable Buddy. Built with Next.js 16 (App Router), React 19, Chakra UI v3 and
TanStack Query. It talks to the Go API in `../RenewableBuddyServer`.

You need Node.js 24 and pnpm.

## Running locally

1. Start the API stack. In `../RenewableBuddyServer` run `docker compose up -d`. This starts the
   API on port 4000 and Mailpit on http://localhost:8025, where activation and password-reset
   emails arrive.
2. Install and run the web app:

   ```sh
   pnpm install
   pnpm dev
   ```

3. Open http://localhost:3000. You land on `/en` or `/ar` (see [Languages](#languages)).

`.env.development` points the app at `http://localhost:4000/v1`. To use another API, set
`NEXT_PUBLIC_API_URL`, for example in `.env.local`. The API only accepts browser requests from
the origins in its `TRUSTED_CORS_ORIGINS`, and its `FRONTEND_URL` must point here so the links in
emails open this app.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | [oxlint](https://oxc.rs) with the React, Next.js, accessibility and import rules (`.oxlintrc.json`). Errors fail; warnings are suggestions |
| `pnpm test` | Unit tests (Vitest, `tests/`): sizing helpers, locale paths and redirects, dictionaries, and wording API errors by code |

CI (`.github/workflows/ci.yml`) runs install, typecheck, lint, test and build. pnpm's version
comes from `packageManager` in `package.json`, in CI and in the Dockerfile.

Lint uses oxlint rather than ESLint because `typescript-eslint` (and so `eslint-config-next`)
doesn't support TypeScript 7 yet. `jsx-a11y/prefer-tag-over-role` is off: the segmented controls
are custom radio groups with their own keyboard handling.

## Languages

The app is in English and Arabic. Every page lives under a language prefix, `/en/...` or
`/ar/...`; Arabic pages render right to left (`<html lang="ar" dir="rtl">`).

- `proxy.ts` redirects a URL without a prefix (such as the `/activate?token=…` and
  `/reset-password?token=…` links in the API's emails) to the visitor's language, keeping the
  query. It uses the `NEXT_LOCALE` cookie set by the language switch, then the browser's
  `Accept-Language`, then English. A URL under another language or a regional variant
  (`/fr/projects`, `/en-US/projects`, `/ar-EG`) moves to the matching language, else the
  visitor's, instead of a 404.
- All text lives in `i18n/dictionaries/en.ts` and `ar.ts`. `ar.ts` is typed as the English
  dictionary, so a missing or extra key fails `pnpm typecheck`. Entries that include figures are
  functions, e.g. `t.dashboard.hi(name)`.
- Client components call `useI18n()` for `t` (the dictionary), `f` (number, money and date
  formatters) and `locale`. Server components use `dictionaryFor(locale)`.
- Links and redirects use `Link`, `useRouter` and `usePathname` from `i18n/navigation`, which
  add the current prefix, so code keeps writing `/dashboard`.
- Numbers use Western digits in Arabic too (`ar-EG-u-nu-latn`), and EGP reads as ج.م. Change
  `intlLocale` in `i18n/config.ts` for Arabic-Indic digits.
- Charts stay left to right (time runs left to right in both languages). Page transitions and
  "back" chevrons (`.rb-flip-rtl`) mirror.
- Panel-health findings are worded by the app from their `code` and `params`, so they are
  translated too.
- The API's error messages are English, but each comes with a stable `code` and, for a field,
  the figures in it (`{"code": "too_long", "params": {"max": 100, "unit": "characters"}}`).
  `t.errors.api(code, params)` words them and `t.errors.field(name)` names the field;
  `errorMessage(error, t)` and `fieldMessage(error, field, t)` in `network/responses.ts` use
  them. A code `ar.ts` doesn't know shows the API's English message, so add new codes there (the
  API lists them in `internal/validator/codes.go`).
- Arabic text uses IBM Plex Sans Arabic, loaded with `next/font`.

To add a language: add it to `locales` in `i18n/config.ts`, add a dictionary typed as
`Dictionary`, and register it in `i18n/dictionaries/index.ts`.

## Pages

Paths below are shown without the language prefix.

| Route | |
|---|---|
| `/` | Landing page |
| `/signup`, `/login` | Account creation and sign-in |
| `/activate` | Opened from the activation email; also accepts a pasted code and resends the email |
| `/forgot-password`, `/reset-password` | Password reset by email |
| `/dashboard` | The user's projects |
| `/onboarding` | Five steps: site, bill and tariff, location, appliances, review. Creates a project |
| `/projects/[id]` | Solar plan estimate, live readings, power and battery charts, monthly savings, devices, edit and delete |
| `/loadCalculator` | Stand-alone appliance load calculator |
| `/profile` | Account details, password change and sign-out |

Signed-in pages are wrapped in `components/auth/RequireAuth`. It sends signed-out visitors to
`/login?next=…` and asks unactivated users to activate first. The session token never reaches
the page: sign-in asks the API for a cookie session, so the token lives in an httpOnly cookie
and every request is sent with credentials. `lib/session.ts` keeps only the session's expiry in
`localStorage`, to choose between the sign-in page and loading the user; it holds nothing secret.
Any 401 from the API clears it. The API must be on the same site as the app (see the API's
README, "Signing in"), and the app's origin in `TRUSTED_CORS_ORIGINS`. `lib/safeRedirect.ts` only
follows `?next=` paths on this site, so a link can't redirect to another site after sign-in.

## Code layout

| Path | Contents |
|---|---|
| `app/[lang]/` | Routes (App Router) under the language segment. `app/[lang]/projects/[id]/` holds the project page's sections: plan, live status, power charts, savings, panel health, devices, edit |
| `components/auth/` | `RequireAuth` and the sign-in page layout |
| `components/layout/` | App shell (header, navigation) and logo |
| `components/charts/` | Time-series and monthly bar charts |
| `components/motion/` | Page transitions, rolling values, segmented control |
| `components/ui/` | Chakra provider, colour mode, toaster, form pieces, the load calculator |
| `hooks/api/` | TanStack Query hooks for auth and projects |
| `network/` | API client, response handling and API types |
| `lib/` | Session storage, solar maths (tiered and grouped tariffs), safe redirects, the query client |
| `i18n/` | Languages, dictionaries, formatters, the `useI18n` provider and locale-aware navigation |
| `proxy.ts` | Redirects URLs without a language prefix |

## Estimates

The suggested system size is daily use ÷ the location's yield per kWp. Daily use comes from the
appliance list when there is one, otherwise from the monthly bill converted to kWh with the
project's tariff. The API does that conversion (`POST /v1/tariff-quote`, through
`useMonthlyKWhFromBill`), so the app never repeats the pricing rules: progressive tiers, or
consumption groups with their own tiers and monthly fee, the consumption stamp and the
zero-consumption fee.

When the site's location is known, the yield comes from PVGIS through the API's
`/v1/solar-estimate`, for example 4.99 kWh per kWp per day in Cairo after losses. The project page
also shows the expected output for each month against the site's use. If an installed size
(`system_kwp`) is set, it compares this month's actual solar output with the expected output for
the days that have readings, after at least 3 days. It warns below 80%.

Without a location, or when PVGIS is unavailable, `lib/solar.ts` falls back to 5.5 peak sun hours ×
75% efficiency (4.1 kWh per kWp per day), and the page says which basis it used. The stand-alone
load calculator has no location, so it always uses the fallback.

## Panel health

The project page's **Panel health** section shows `GET /projects/:id/health` for the last 2, 7 or
14 days:
- a status, and the performance against the measured sunlight;
- string, inverter and temperature figures;
- each finding with what to do;
- a table of the strings;
- daily performance.

Live readings from the monitoring board (sunlight, panel temperature, each string) appear under
"Right now".

## Motion

`app/motion.css` and `components/motion/` follow iOS conventions:

- **Navigation:** opening something pushes the new page in from the right, and the "‹ Projects"
  back link pops it. These use React's `<ViewTransition>` with `nav-forward`/`nav-back` link
  transition types. The header's sections crossfade (`nav-tab`), and the header itself stays put.
  A project's title flies from its card on the dashboard into the page heading.
- **Touch and controls:** buttons and cards sink slightly when pressed and spring back. Time-range
  choices are segmented controls with a sliding thumb.
- **Arrival and live data:** page sections rise in one after another. Live values roll into place
  when they change. Bars grow from the baseline and lines draw in.
- **Header:** the header is translucent and blurs the content scrolling under it.

Curves and durations are CSS variables (`--ease-ios`, `--ease-spring`, `--dur-nav`). Everything
is switched off when the system asks for reduced motion. On Windows that includes turning off
Settings → Accessibility → Visual effects → **Animation effects**, so turn it on to see any of this.

Browser Back and Forward don't animate; React skips view transitions on history navigation.

## Docker

```sh
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/v1 -t renewable-buddy-web .
docker run -p 3000:3000 renewable-buddy-web
```

`NEXT_PUBLIC_API_URL` is compiled into the browser bundle, so changing it needs a rebuild.

## License

[MIT](LICENSE)
