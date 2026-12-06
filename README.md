# Baltimore Therapy Center: Astro rebuild

A faithful rebuild of [baltimoretherapycenter.com](https://www.baltimoretherapycenter.com) in
[Astro](https://astro.build). It keeps the original pages, copy, photos, logo, colours, fonts and
URLs, and fixes what Wix could not: speed, accessibility, mobile layout and structured data.

## What matches the original

- **Same URLs**: `/`, `/couples-counseling-baltimore`, `/staff`, `/rates-payments`, `/contact`, `/faq`, and all
  28 other "What We Do" pages (individual, anxiety, depression, life coaching, anger management, adoption,
  addiction, dating, ESA letters, bariatric evaluations, other services, infidelity, premarital, co-parenting,
  long-distance, family, sibling, parent coaching, in-laws, parenting classes, friendship, Keep the Change,
  home management, workplace mediation, supervision, webinars, therapy for therapists, careers),
  `/testimonials`, `/policies-forms`, `/blog` (with `/blog/page/2` … as on Wix), the 16 topic pages
  (`/blog/tags/infidelity` …, Wix's addresses), **all 217 blog posts at
  their original root-level URLs** (e.g. `/how-to-deal-with-toxic-parents`), the 17 guest articles under
  `/blogposts/`, the 9 terms and consent pages under `/legal/`, and `/forms/dss-referral`. The practice's
  PDFs (Notice of Privacy Practices) are served from the same `/_files/ugd/…pdf` paths as on Wix.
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
| SEO | Basic | JSON-LD: MedicalBusiness, Service, FAQPage, Person, OfferCatalog, BlogPosting, CollectionPage, BreadcrumbList; sitemap; canonical URLs on `www.` as on Wix; every post keeps its URL, title tag and description; Wix's old-address 301s carried over |
| Mobile | Wix mobile layout | Fluid layout, sticky "Connect" + call bar |
| Compliance | – | Good Faith Estimate page, 988 crisis line in the footer and next to the form |

Pages not rebuilt yet are linked to the live site through `href()` in `src/data/site.ts`, so nothing
dead-ends before launch. Add a path to the `built` set there when its page is migrated; service pages,
blog posts, topic pages and legal pages are added automatically. Links inside blog posts follow the same
rule (`src/lib/markdown-links.mjs`). Both also read `public/_redirects`, so a link to an old address
(`/our-staff`, `/marriage-couples-counseling` …) goes straight to the page it now redirects to.

Still on Wix (linked from rebuilt pages; they will 404 once the domain moves unless they are rebuilt or
redirected): `/our-office` and `/directions` (footer, every page), `/should-i-leave-my-marriage-quiz`,
`/online-prep`, `/release` and `/release-minors` (Policies & Forms), `/signup`, `/pay`,
`/private-practice-documents`, `/anger-management-group`, four older posts kept as Wix pages
(`/the-truth-about-married-sex`, `/the-science-of-trust-in-relationships`,
`/the-mama-bear-effect-child-sexual-abuse-prevention-coloring-pages`,
`/dos-and-don-ts-of-helping-a-partner-through-addiction-recovery`), and the webinar video pages under
`/webinars/`, `/webinar/`, `/webinar1/` … listed in the Wix sitemap. Wix also lists `/thank-you`,
`/private-pay`, `/ai-information-page`, `/copy-of-intake-form` and `/general-6` ("Family AI"); decide
whether each should be rebuilt, redirected or dropped.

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

## Blog, guest articles and legal pages

Each post is a Markdown file you can edit in any text editor:

- `src/content/blog/<slug>.md`: blog posts, served at `/<slug>`. The front matter holds the title, the
  original `<title>` tag (`seoTitle`), description, author, published/updated dates, read time, topics
  and cover photo. Set `draft: true` to hide a post. Photos are in `src/assets/blog/`.
- `src/content/blogposts/<slug>.md`: guest articles (`/blogposts/<slug>`).
- `src/content/legal/<slug>.md`: terms, consents and policies (`/legal/<slug>`), with their "Last
  updated" dates in the front matter.

To add a post, copy an existing file, change the front matter and write the body in Markdown. Posts by
a clinician get their photo, a link to their profile and an "About the author" box automatically.
The blog index puts the newest post first and pages 15 at a time. Every topic in the posts' `tags` gets
a page at Wix's address ("Divorce & Breakup" → `/blog/tags/divorce-breakup`), linked from the topic bar
above the posts and from each post's header. Testimonials are in
`src/data/testimonials.json`.

To pull articles from the live Wix site again:

```bash
node scripts/wix-import/scrape-articles.mjs blog /how-to-deal-with-toxic-parents   # or: page /legal/consent
node scripts/wix-import/convert-articles.mjs     # writes src/content/, downloads photos and PDFs
```

The import turns the Wix contact form embedded in 21 posts into a consultation call-out, and plays the
two YouTube videos from youtube-nocookie.com.

Four guest-article URLs contained `?`, `:` or `’`, which can't be file names; they now have clean
slugs, and `public/_redirects` sends the old addresses there (Netlify and Cloudflare Pages read it).
The import rewrites only its own marked block in that file.

Fixes over the original: a few post links were already broken on Wix and now work (`/co-parenting`,
the consent form's "Notice of Privacy Practices" link, which led to an empty Wix page, and photos that
linked to full-size files from the old WordPress site, which now return errors).

Known gaps: 33 posts end with a Wix-hosted HTML widget (`usrfiles.com`) that couldn't be read from the
build machine. It is kept as it was and still loads from Wix, but replace or remove it before the Wix
account closes. On the original, "Check out the Labor Law Posters for Employees here" links to nothing;
the rebuild matches it.

## Before launch: please confirm

1. **"As Seen On" logos and "5 Stars on Google!"** are shown as on the original. Check each mention is
   real and current (FTC endorsement rules).
2. **Explainer video**: the original embeds it through a Wix iframe that could not be read. Put its
   YouTube ID in `videoId` at the top of `src/pages/index.astro` (it loads only on click).
3. **Psychology Today badge** on the contact page was not copied; add their official embed code.
4. **"Click here to learn 3 things about …"** links on the team page were not copied (target unknown).
5. One typo was fixed in the couples copy: "can't seem to a day" → "can't seem to go a day".
6. **Privacy Policy** names Wix as the website host and Usercentrics for cookie consent. Update it
   (and its "Last updated" date) for the new host before launch; the text is the practice's own and
   has not been changed.
7. **The Wix widget** at the end of 33 blog posts (see above).
8. **Redirects**: `public/_redirects` holds the 45 Wix 301s that rebuilt pages link through, found by
   asking the live site. Wix may hold more (old WordPress addresses with backlinks). Export the full
   list from Wix (Marketing & SEO > SEO > URL Redirect Manager) and add the missing ones, or search
   rankings for those addresses are lost when the domain moves.
9. **Pages still on Wix** (see "What is better underneath"): rebuild or redirect each one first.
10. **Domain**: keep `www.baltimoretherapycenter.com` as the primary domain (the canonical URLs and
    sitemap use it, as on Wix) and redirect the bare domain to it.

## Commands

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # type-check + static build into dist/
npx astro preview    # serve dist/ (stop with: npx astro preview stop)
npm run test:a11y    # axe WCAG 2.2 AA + overflow check + screenshots/ (needs preview running)
ALL_POSTS=1 npm run test:a11y   # the same, on all 217 blog posts (default: 8 representative ones)
```

Deploy `dist/` to any static host. `netlify.toml` sets security headers.

## Where things live

- `src/data/site.ts`: practice facts, menus, services, team, rates, `href()` and `img()` helpers.
- `src/data/service-text.json`, `src/data/faqs.json`: original service and FAQ copy.
- `src/data/services/`: one JSON file per service page; photos in `src/assets/services/`.
- `src/content/`: blog posts, guest articles and legal pages (Markdown); schema in `src/content.config.ts`.
- `src/lib/blog.ts`: post list, bylines, dates, related posts, paging, topics. `src/lib/markdown-links.mjs`:
  link and image rules for the Markdown. `src/lib/urls.mjs`: redirect lookup and topic slugs, shared by both.
- `src/components/`: Header, Footer, TrustRibbon, Marquee, AsSeenOn, ServiceItems, Swoosh, Banner, CtaStrip,
  Faq, Icon, PostCard, PostIndex (a page of posts with its pager), TopicNav, ArticleBody.
- `src/pages/`: one file per page; `[service].astro`, `[post].astro`, `blog/` (index and `tags/`), `blogposts/`,
  `legal/` are templates.
- `public/_files/ugd/`: the practice's PDFs, at their Wix URLs.
- `public/_redirects`: every redirect from an old address (Netlify / Cloudflare Pages format).

CSS minification is off in `astro.config.mjs` on purpose: both Vite CSS minifiers fold
`animation-timeline` into the `animation` shorthand, which browsers reject, and that silently
disables every scroll-driven animation.
