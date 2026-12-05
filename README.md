# Baltimore Therapy Center: website rebuild

Phase 3 ("core pages") of the [revamp plan](Baltimore_Therapy_Center_Revamp_Plan_Rev2.pdf), built with
**Astro 7**, TypeScript (strictest), content collections and modern CSS. The output is a static site with almost no JavaScript.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # type-check + static build into dist/
npm run preview    # serve dist/
npm run test:a11y  # with preview running: axe-core WCAG 2.2 AA scan + screenshots of every page
```

## What's built

| Page | URL | Notes |
|---|---|---|
| Home | `/` | Plan's 9-section blueprint: hero with real H1, static trust ribbon, "What brings you here?", 3 steps, team, video facade, FAQ, closing CTA |
| Audience hubs | `/individuals` `/couples` `/families` `/groups` `/professionals` | One template; issue cards and matched therapists come from content |
| Service page | `/couples-counseling-baltimore` | The couples template from the plan; the live URL is kept |
| Team | `/team`, `/team/[id]` | Cards with specialties, format and availability chips. Filters switch on automatically at 8+ clinicians |
| Rates | `/rates` | Rate table, "why private pay", superbills, Good Faith Estimate panel |
| Contact | `/contact` → `/contact/thanks` | **Tier-1 intake only** (see below) |
| Compliance | `/good-faith-estimate`, `/policies` | GFE notice is the standard No Surprises Act wording; policies are placeholders to migrate |
| Blog | `/blog` | Stub; migration is phase 4 |

## How it's put together

- `src/data/site.ts`: every practice fact (phone, address, hours, rates, badges, hubs, FAQ). Change facts here only.
- `src/content/services/*.md`: one file per service. A service gets a page only when it has a `page:` block (see `couples.md`); the rest show as unlinked cards until phase 4.
- `src/content/therapists/*.md`: one file per clinician. Schemas live in `src/content.config.ts`, and the build fails on a missing or wrong field.
- `src/styles/global.css`: design tokens from the plan, in cascade layers (`reset, tokens, base, layout, components, utilities`).
- Modern platform features instead of JS libraries:
  - the native `popover` API for the mega menu and mobile drawer;
  - exclusive `<details name>` accordions;
  - `:has()` and container queries;
  - `@starting-style`;
  - cross-document view transitions;
  - Astro prefetch.
- SEO: JSON-LD on every page (`MedicalBusiness`, plus `FAQPage`, `BreadcrumbList` and `Person` where relevant), canonical URLs, a sitemap, and no trailing slashes so URLs match the live Wix site.

## Contact form: why it asks so little

The form collects only name, email/phone, preferred contact method, times and session format, plus an optional note marked "no health details". This is deliberate. It is posted with **Netlify Forms**, which is not covered by a HIPAA Business Associate Agreement, so it must never collect clinical information. Clinical intake happens after the consultation call, in the practice's HIPAA-ready system (tier 2 in the plan). Do not add issue or symptom questions to this form unless it is moved onto a BAA-covered tool.

Do not load analytics or ad pixels on `/contact` or `/contact/thanks`.

## Before launch: things to confirm or replace

**Facts from public directory listings (confirm with the practice):** phone, address wording (Baltimore vs Pikesville), hours, $120 rate, sliding scale, payment methods, the "same or next-day" claim, and the online service area (`practice.onlineServiceArea`).

**Placeholders:**
- `src/content/therapists/sample-*.md`: four sample profiles, flagged "Sample profile" on the page, `noindex`, and left out of the sitemap. Replace them with real clinicians (photo, credentials, licence number, bio).
- `PhotoSlot` illustrations stand in for the phase-2 photo shoot. Swap each one for `<Image>` from `astro:assets`.
- Home video: set `data-video-id` in `src/pages/index.astro` to the YouTube ID; until then the play button is disabled.
- `trust.rating` and `mentions` in `site.ts` are empty or unverified, so they don't render. Fill them in only with a documented source and link.
- Service slugs other than `couples-counseling-baltimore` are best guesses. Match them to the live URLs in phase 4, or add 301 redirects in `netlify.toml`.
- Policies page text, the cancellation policy details in the rates FAQ, and all draft copy need owner approval (plan: keep the humour and plain language).

## Deploy

`netlify.toml` is included: the build command, Node 22, security headers and a place for 301 redirects. Any static host works if you replace Netlify Forms with another form endpoint, under the same no-clinical-data rule.
