# Google Search Console Action Plan

**Property:** `sc-domain:wordcy.com`  
**Baseline date:** August 28, 2026; refreshed September 20, 2026
**Primary goal:** Increase qualified organic visits that lead to quote saves, shares, or sign-ups—not raw indexed-page count.  
**Scope:** Repository changes, production verification, and read-only GSC monitoring. Deployment and Search Console mutations require explicit approval.

## Status Legend

| Status | Meaning |
|---|---|
| ✅ Done | Completed and verified |
| 🔄 In progress | Actively being worked on |
| ⏳ Waiting | Blocked by recrawl, validation, or measurement window |
| ⚠️ Decision | Requires an explicit product or SEO decision |
| ⬜ Not started | Ready to begin |

## Verified Baseline

Performance filters: Web search, all countries, devices, and search appearances.

| Metric | Current period: May 27–Aug 26, 2026 | Previous period: Feb 24–May 26, 2026 | Status |
|---|---:|---:|---|
| Clicks | 0 | 1 | ✅ Recorded |
| Impressions | 1,170 | 338 | ✅ Recorded |
| CTR | 0% | 0.3% | ✅ Recorded |
| Average position | 49.9 | 30.4 | ✅ Recorded |

| Additional evidence | Value | Status |
|---|---:|---|
| Available long-range performance, Jan 12–Aug 26, 2026 | 22 clicks / 4,493 impressions / 0.5% CTR / position 29.5 | ✅ Recorded |
| Indexed pages | 1,891 | ✅ Recorded |
| Not indexed pages | 3,586 | ✅ Recorded |
| Crawled, currently not indexed | 3,495 | ✅ Recorded; GSC validation started Aug 26 |
| Current live sitemap inventory | 366 URLs across six child sitemaps | ✅ Verified live |
| Core Web Vitals | Insufficient CrUX data for mobile and desktop | ⏳ Waiting for traffic volume |
| HTTPS | 18 HTTPS pages, 0 non-HTTPS | ✅ Healthy |
| Breadcrumb enhancement | 16 valid, 0 invalid | ✅ Healthy |

### September 20 update

GSC last updated September 14: 1.84K indexed pages and 4.7K not indexed. Of those exclusions, 2,362 are **Crawled - currently not indexed** (validation failed September 5) and 2,249 are **Discovered - currently not indexed**. GSC's fresh examples are predominantly `/q/[id]` pages; three checked examples were crawled September 10–15 and each is a Goodreads-imported “Wordcy library” quote page.

For June 18–September 17, Web Search reported 0 clicks, 919 impressions, 0% CTR, and average position 55.7. The leading demand remains self-discovery queries; `/topics/self-discovery` received 455 impressions and 0 clicks, while the leading quote page received 101 impressions and 0 clicks.

## Traffic Diagnosis

Google can crawl and index Wordcy, but the indexed inventory produces almost no qualified traffic. Individual quote pages mostly satisfy exact-quotation searches without a click, while aggregate book pages show stronger click behavior.

- `/book/the-correspondent-evans`: 10 clicks, 137 impressions, 7.3% CTR, position 9.8 over the available long-range period.
- `/q/69204e66-6dae-4746-8c03-da7674b96ada`: 101 impressions, 0 clicks, position 3.9 in the latest three months; its queries are exact quotation lookups.
- `/topics/self-discovery`: 455 impressions, 0 clicks, position 70.1 in the latest three months.

The plan therefore prioritizes aggregate book/topic pages and index quality before adding any new programmatic URL type.

## Progress Tracker

| ID | Priority | Task | Owning layer | Status | Acceptance check |
|---|---|---|---|---|---|
| T1 | P1 | Remove the duplicate `| Wordcy` suffix from topic titles | `lib/seo/topic-mapping.js` and root title template | ✅ Done | `wordcy.com/topics/self-discovery` serves one `| Wordcy` suffix and its canonical |
| T2 | P1 | Make missing quote URLs return an unambiguous 404/noindex response | `proxy.js` and `app/(main)/q/[id]/page.js` | ✅ Done | `wordcy.com/q/00000000-0000-0000-0000-000000000000` returns HTTP 404 with `X-Robots-Tag: noindex, follow` and a noindex meta tag |
| T3 | P1 | Define which individual quote pages deserve indexing | Quote metadata and sitemap eligibility | 🔄 In progress — deployment pending | Index original public quotes only; crawled third-party quotes serve `noindex, follow`; keep topic, book, and author pages indexable |
| T4 | P1 | Align quote sitemap inclusion with the approved indexability rule | `app/(main)/sitemap-quotes.xml/route.js` | 🔄 In progress — deployment pending | Sitemap lists only original public quotes, beyond Supabase's 1,000-row response cap |
| T5 | P1 | Strengthen the self-discovery topic page with differentiated editorial value | Topic mapping and topic page content | 🔄 In progress — deployment pending | Query-aligned H1, original editorial context, and source-diverse featured quotes are implemented locally |
| T6 | P2 | Keep `/api/og/` crawlable for social bots but remove its general-crawler allow rule | `app/robots.js` | ✅ Done | `wordcy.com/robots.txt` blocks general `/api/` and preserves named social-bot allow rules |
| T7 | P2 | Stop giving unchanged static pages deployment-time `lastmod` values | `lib/seo/sitemap-utils.js` | ✅ Done | `wordcy.com/sitemap-static.xml` serves static URLs without synthetic `lastmod` values |
| T8 | P2 | Verify sitemap-child recognition after the active GSC validation settles | GSC Sitemaps and URL Inspection | ⏳ Waiting | All child sitemaps are live and return HTTP 200; authenticated GSC access is required to verify referring-sitemap attribution |
| T9 | P2 | Submit individual child sitemaps once only if T8 still shows no attribution | GSC mutation | ⏳ Waiting / approval required | Exact child sitemap list approved before submission; each reports Success |
| T10 | P2 | Expand the strongest aggregate book/author pages based on demonstrated demand | Editorial content and internal links | ⏳ Waiting — scheduled for 3 months | Review GSC Queries and Pages exports at the scheduled checkpoint; do not expand catalog pages blindly |
| T11 | P3 | Recheck historical OG-image 5xx examples | Production and GSC | ⏳ Waiting | A current public quote image returns HTTP 200 PNG (1200×675); historical affected URL samples from GSC are still required |
| T12 | P3 | Establish organic conversion reporting | GA4 or existing analytics owner | ⏳ Waiting | Code sends consent-gated `quote_saved`, `quote_shared`, and standard `sign_up` events; mark them as GA4 key events and verify production collection |

## Approved Indexability Rule (T3)

Keep topic, book, and author pages indexable. An individual quote page is indexable when its quote is public and has a valid linked book. This is deliberately broader than the initial recommendation: engagement, recency, and duplicate status are not eligibility gates.

## Execution Order

### Phase 1 — Technical correctness

Complete T1, T2, T6, and T7. Run the smallest relevant tests, `npm run lint`, `npm run build`, and `git diff --check`. Verify served status codes, titles, robots directives, canonicals, and sitemap XML before deployment.

### Phase 2 — Index quality

T3 is approved. Complete T4 at the same owning rule so metadata and sitemap eligibility cannot drift. Do not add another hand-maintained URL list.

### Phase 3 — Qualified landing pages

Complete T5 first, then select book/author pages for T10 from GSC demand rather than catalog size. Preserve current URLs and strengthen internal links to useful save/share/sign-up actions.

### Phase 4 — Search Console follow-up

Wait for the validation started August 26 before starting another validation. Complete T8, and perform T9 only if the attribution problem remains and explicit approval is given. Do not bulk-request indexing.

## Organic Conversion Reporting (T12)

The application now sends GA4 events only after analytics consent:

| Product action | Event | Parameters | GA4 follow-up |
|---|---|---|---|
| Save a quote | `quote_saved` | `quote_id` | Mark as a key event if saves are a primary success measure |
| Share a quote | `quote_shared` | `platform`, `has_quote_id` | Mark as a key event if shares are a primary success measure |
| Complete OAuth signup | `sign_up` | `method: oauth` | Mark as a key event |

Use GA4 acquisition reporting filtered to `Session default channel group = Organic Search`, and compare these events to GSC clicks by the same date range. Event collection and key-event configuration require production verification in GA4; do not infer their completion from source code.

## Measurement Checkpoints

| Checkpoint | What to measure | Success signal | Status |
|---|---|---|---|
| 7 days after deployment | Live status, title, robots, canonical, sitemap contents, representative URL Inspection | Technical fixes are served and crawlable as intended | ⬜ Not started |
| 28 days | Clicks, impressions, CTR, and position for topic/book pages; indexed and crawled-not-indexed counts | Aggregate pages gain visibility without index bloat increasing | ⬜ Not started |
| 90 days | Qualified organic clicks plus organic saves, shares, and sign-ups | Organic traffic produces measurable product actions | ⬜ Not started |

Use the same GSC property and filters as the baseline. Record absolute values and changes; do not treat a successful sitemap or a lower exclusion count as traffic growth by itself.

## Change Log

| Date | Update | Result |
|---|---|---|
| 2026-09-20 | Strengthened the self-discovery landing page locally | The H1 now targets “self-discovery quotes,” a short original explanatory section adds useful context, and featured cards/JSON-LD select unique quote text and books, prioritizing saves then likes. Public content no longer waits behind the client auth-session spinner. Focused tests, lint, build, and post-deploy verification remain pending. |
| 2026-09-20 | Revised quote-page indexability from current GSC evidence | GSC reports 2,362 crawled-not-indexed and 2,249 discovered-not-indexed URLs; representative crawled exclusions are Goodreads-imported quote pages, with live `200`, self-canonical, and `index, follow` responses. Local changes now noindex crawled quotes and exclude them from the quote sitemap. Focused tests and lint pass; deployment and recrawl remain pending. |
| 2026-08-28 | Scheduled T10 review | Review demonstrated-demand book and author pages after a three-month measurement window, using GSC Queries and Pages exports. |
| 2026-08-28 | Verified deployed pagination and remaining waiting tasks | `sitemap-quotes.xml` now returns 4,263 URLs; all child sitemaps return HTTP 200. A current public quote OG image returns HTTP 200 PNG at 1200×675. The available browser session remains unauthenticated for GSC/GA4, so T8 attribution, T10 demand analysis, and T12 collection/key-event checks cannot be verified. T9 was not submitted because its GSC condition and explicit exact-list approval are still pending. |
| 2026-08-28 | Updated T12 status | Source confirms `quote_saved` after a successful save, `quote_shared` after a share action, and `sign_up` after a new OAuth user reaches onboarding. Events fire only after analytics consent. GA4 DebugView/Realtime collection and key-event configuration require access to the GA4 property. |
| 2026-08-28 | Reopened T4 during T8 preflight | All seven sitemap endpoints return HTTP 200, but `sitemap-quotes.xml` contained exactly 1,000 URLs. The former query relied on Supabase's default response limit. Added deterministic pagination for every public quote with a linked book; 7 focused tests, lint, production build, and `git diff --check` pass. Deployment and live recount are next. |
| 2026-08-28 | Completed live acceptance checks for T1, T2, T5, T6, and T7 | `wordcy.com` now serves the current deployment: one topic-title suffix and canonical, the self-discovery editorial introduction, general `/api/` disallow with social-bot exceptions, static sitemap XML without `lastmod`, and a missing quote as HTTP 404 with both HTTP and HTML `noindex, follow` directives. |
| 2026-08-28 | Deployed and verified T4 at Vercel | Production deployment `dpl_6KGtsLtSbeVjn7wy5yXPrmBkU7GD` is Ready and returns `sitemap-quotes.xml` as HTTP 200 XML. It also preserves T2: a nonexistent quote returns HTTP 404 with `X-Robots-Tag: noindex, follow`. The available browser session is not signed into Search Console, so T8 and GA4 verification remain unavailable. |
| 2026-08-28 | Completed T4 locally | Quote retrieval and the quote sitemap now require `is_public = true` and an existing linked book. The sitemap no longer excludes public quotes due to recency, engagement, or an arbitrary 1,500-URL cap. Focused tests, lint, production build, and `git diff --check` pass. |
| 2026-08-28 | Approved T3 and started T4 | Approved rule: index individual quotes only when public and linked to a valid book; topic, book, and author pages remain indexable. Removed sitemap engagement/recency prioritization so its eligibility matches quote-page retrieval. |
| 2026-08-28 | Deployed and verified T2 at Vercel | Production deployment `dpl_9MbLHnk8Uwq8XGETcLdEfiCHZSZ3` is Ready. Its direct deployment response for a nonexistent quote is HTTP 404 with `X-Robots-Tag: noindex, follow` and the matching HTML meta directive. This sandbox could not resolve `wordcy.com`; custom-domain verification remains pending. |
| 2026-08-28 | Completed local T2 verification | The proxy checks quote availability before Next.js starts streaming. A missing quote returns HTTP 404, `X-Robots-Tag: noindex, follow`, and a noindex meta tag; database errors fail open rather than producing a false 404. Production verification waits for fresh custom-domain routing. |
| 2026-08-28 | Diagnosed deployment/domain mismatch | Vercel deployment `dpl_7Bn3iEGnChejZDccafpywD7z8vag` is Ready and has the expected T1/T5/T6/T7 output. Vercel lists `wordcy.com` as its alias, but the domain uses Cloudflare nameservers and still serves the prior response, including with cache-busting URLs. Resolve Cloudflare-to-Vercel routing before live acceptance checks. |
| 2026-08-28 | Verified `wordcy.com` after reported deployment | Production still serves the previous SEO output: duplicate topic suffix, general `/api/og/` allow rule, static sitemap `lastmod` values, and indexed HTTP 200 missing quote response. The repository commit is not yet reflected on the custom domain. |
| 2026-08-28 | Implemented T5 and started T12 | T5 adds self-discovery-specific editorial context in the existing mapping and passes the local build. T12 reuses consent-gated GA4 tracking for saves and shares, and adds the standard `sign_up` event after a new OAuth signup reaches onboarding. GA4 key-event configuration and production collection remain to verify. |
| 2026-08-28 | Updated local verification statuses and started T5 | T1, T6, and T7 are implemented and awaiting deployment. T2 reaches the 404 boundary and emits `noindex`, but Next.js currently streams its HTTP response as 200. T5 adds self-discovery-specific editorial context without a new URL type. |
| 2026-08-28 | Implemented T1, T2, T6, and T7 | Local production output confirms one topic title suffix, static sitemap entries without `lastmod`, and `/api/` blocked for general crawlers. Missing quotes now emit `noindex`, but the dynamic route still streams with HTTP 200, so T2 remains in progress. |
| 2026-08-28 | Created plan from authenticated GSC data, live production checks, and repository tracing | Baseline complete; implementation not started |
