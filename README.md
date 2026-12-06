# Baltimore Therapy Center: Astro rebuild

A faithful rebuild of [baltimoretherapycenter.com](https://www.baltimoretherapycenter.com) in
[Astro](https://astro.build). It keeps the original pages, copy, photos, logo, colours, fonts and
URLs, and fixes what Wix could not: speed, accessibility, mobile layout and structured data.

## What matches the original

- **Same URLs**: `/`, `/couples-counseling-baltimore`, `/staff`, `/rates-payments`, `/contact`, `/faq`, and all
  28 other "What We Do" pages (individual, anxiety, depression, life coaching, anger management, adoption,
  addiction, dating, ESA letters, bariatric evaluations, other services, infidelity, premarital, co-parenting,
  long-distance, family, sibling, parent coaching, in-laws, parenting classes, friendship, Keep the Change,
  home management, workplace mediation, supervision, webinars, therapy for therapists, careers).
- **Same sections in the same order** on every rebuilt page, with the original wording and images
  (in `src/assets/site/`, downloaded from the live site and resized).
- **Same look**: Roboto, the violet `#4D06FF` "Connect with a specialist" button in Sriracha, blue
  `#1551A3` headings with the hand-drawn swoosh arrow, peach trust ribbon, sky and cyan bands,
  the blue footer with the BTC hands logo and the map.
- **Same navigation**: Home, What We Do and About open on hover like the original. The mega menu has
  the same cyan group headers and icons, the same item names and order (including "Other Services"
  and "We're hiring!") and column dividers. About lists the same 8 links, including Contact Us.
- **Same data**: the 8 clinicians, their bios, licences, availability and rates ($140–$200), and the
  existing Jotform contact form and Brevo newsletter form.

## What is better underneath

| Area | Original (Wix) | Rebuild |
| --- | --- | --- |
| Accessibility | White text on cyan (1.9:1), carousel, no tab semantics | Every page passes axe WCAG 2.2 AA; navy on cyan (7.5:1), real ARIA tabs, keyboard menus, skip link |
| Headings | Hero headline not an H1 | One H1 per page, logical outline |
| Motion | Auto-scrolling ribbon and logo carousel with no way to stop them | The same moving ribbon and logo strip, now with a pause button and pause-on-hover (WCAG 2.2.2); scroll reveals, swoosh arrows that draw in, parallax, a reading-progress line, and a pinned sideways card track on the couples page. All CSS scroll-driven, and all of it is off (static, wrapped rows) when the visitor has "reduce motion" turned on |
| Images | Full-size uploads | AVIF/WebP, responsive `srcset`, lazy loading, total ~6.5 MB of sources |
| SEO | Basic | JSON-LD: MedicalBusiness, Service, FAQPage, Person, OfferCatalog; sitemap; canonical URLs |
| Mobile | Wix mobile layout | Fluid layout, sticky "Connect" + call bar |
| Compliance | – | Good Faith Estimate page, 988 crisis line in the footer and next to the form |

Pages not rebuilt yet (Testimonials, Blog, Policies & Forms, Our Office, the webinar videos, and so on)
are linked to the live site through `href()` in `src/data/site.ts`, so nothing dead-ends. Add a path to
the `built` set there when its page is migrated; service pages are added automatically.

## Service pages

The 28 "What We Do" pages (all but couples counseling, which has its own file) are one template,
`src/pages/[service].astro`, filled from `src/data/services/<slug>.json`. Each data file holds the
original page's sections in order: wording (with its links and bold text), photos, section colours,
side-by-side columns as on the original, the consultation strips, "As Seen On" and the FAQ accordion.

To change a page's text, edit its JSON file. To pull a page from the live Wix site again:

```bash
node scripts/wix-import/scrape.mjs /anxiety-therapy-baltimore   # saves to .wix-dump/
python3 scripts/wix-import/convert.py anxiety-therapy-baltimore  # writes src/data/services/ and downloads photos
node scripts/wix-import/compress.mjs                             # shrinks new photos
```

Known gaps on these pages: the careers page's Wix video and any Wix-only widgets are not copied;
photo alt text comes from the original where it was meaningful, otherwise the photo is treated as
decorative. One typo was fixed ("Maryalnd" on the bariatric evaluations page).

## Before launch: please confirm

1. **"As Seen On" logos and "5 Stars on Google!"** are shown as on the original. Check each mention is
   real and current (FTC endorsement rules).
2. **Explainer video**: the original embeds it through a Wix iframe that could not be read. Put its
   YouTube ID in `videoId` at the top of `src/pages/index.astro` (it loads only on click).
3. **Psychology Today badge** on the contact page was not copied; add their official embed code.
4. **"Click here to learn 3 things about …"** links on the team page were not copied (target unknown).
5. One typo was fixed in the couples copy: "can't seem to a day" → "can't seem to go a day".

## Commands

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # type-check + static build into dist/
npx astro preview    # serve dist/ (stop with: npx astro preview stop)
npm run test:a11y    # axe WCAG 2.2 AA + overflow check + screenshots/ (needs preview running)
```

Deploy `dist/` to any static host. `netlify.toml` sets security headers.

## Where things live

- `src/data/site.ts`: practice facts, menus, services, team, rates, `href()` and `img()` helpers.
- `src/data/service-text.json`, `src/data/faqs.json`: original service and FAQ copy.
- `src/data/services/`: one JSON file per service page; photos in `src/assets/services/`.
- `src/components/`: Header, Footer, TrustRibbon, Marquee, AsSeenOn, ServiceItems, Swoosh, Banner, CtaStrip, Faq, Icon.

CSS minification is off in `astro.config.mjs` on purpose: both Vite CSS minifiers fold
`animation-timeline` into the `animation` shorthand, which browsers reject, and that silently
disables every scroll-driven animation.
- `src/pages/`: one file per page.
