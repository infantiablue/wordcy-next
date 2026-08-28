# Google Search Console Action Plan

**Property:** `sc-domain:wordcy.com`  
**Baseline date:** August 28, 2026  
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

## Traffic Diagnosis

Google can crawl and index Wordcy, but the indexed inventory produces almost no qualified traffic. Individual quote pages mostly satisfy exact-quotation searches without a click, while aggregate book pages show stronger click behavior.

- `/book/the-correspondent-evans`: 10 clicks, 137 impressions, 7.3% CTR, position 9.8 over the available long-range period.
- `/q/69204e66-6dae-4746-8c03-da7674b96ada`: 266 impressions, 0 clicks, position 2.6 in the latest three months; its queries are exact quotation lookups.
- `/topics/self-discovery`: 601 impressions, 0 clicks, position 70.0 in the latest three months.

The plan therefore prioritizes aggregate book/topic pages and index quality before adding any new programmatic URL type.

## Progress Tracker

| ID | Priority | Task | Owning layer | Status | Acceptance check |
|---|---|---|---|---|---|
| T1 | P1 | Remove the duplicate `| Wordcy` suffix from topic titles | `lib/seo/topic-mapping.js` and root title template | 🔄 In progress | Ready Vercel deployment has one suffix; `wordcy.com` still renders `| Wordcy | Wordcy` because its live route is stale |
| T2 | P1 | Make missing quote URLs return an unambiguous 404/noindex response | `proxy.js` and `app/(main)/q/[id]/page.js` | ⏳ Waiting | Ready deployment `dpl_9MbLHnk8Uwq8XGETcLdEfiCHZSZ3` returns HTTP 404 with `X-Robots-Tag: noindex, follow` and a noindex meta tag; verify once the custom domain is reachable and fresh |
| T3 | P1 | Define which individual quote pages deserve indexing | Quote metadata and sitemap eligibility | ⚠️ Decision | Written rule approved; sample eligible/ineligible URLs behave consistently |
| T4 | P1 | Align quote sitemap inclusion with the approved indexability rule | `app/(main)/sitemap-quotes.xml/route.js` | ⬜ Not started | Sitemap contains only canonical, public, indexable quote URLs |
| T5 | P1 | Strengthen the self-discovery topic page with differentiated editorial value | Topic mapping and topic page content | 🔄 In progress | Ready deployment contains the editorial context; custom domain still serves the prior page response |
| T6 | P2 | Keep `/api/og/` crawlable for social bots but remove its general-crawler allow rule | `app/robots.js` | 🔄 In progress | Ready deployment blocks general `/api/` and still allows named social bots; custom domain serves the older rule |
| T7 | P2 | Stop giving unchanged static pages deployment-time `lastmod` values | `lib/seo/sitemap-utils.js` | 🔄 In progress | Ready deployment omits static `lastmod`; custom domain serves the older sitemap response |
| T8 | P2 | Verify sitemap-child recognition after the active GSC validation settles | GSC Sitemaps and URL Inspection | ⏳ Waiting | Representative topic, book, and quote URLs show the correct referring sitemap |
| T9 | P2 | Submit individual child sitemaps once only if T8 still shows no attribution | GSC mutation | ⏳ Waiting / approval required | Exact child sitemap list approved before submission; each reports Success |
| T10 | P2 | Expand the strongest aggregate book/author pages based on demonstrated demand | Editorial content and internal links | ⏳ Waiting | Need the GSC Queries and Pages exports for the demonstrated-demand pages; do not expand catalog pages blindly |
| T11 | P3 | Recheck historical OG-image 5xx examples | Production and GSC | ⏳ Waiting | Need the historical affected OG-image URL samples from GSC before a meaningful recheck |
| T12 | P3 | Establish organic conversion reporting | GA4 or existing analytics owner | 🔄 In progress | GA4 receives `quote_saved`, `quote_shared`, and standard `sign_up` events; mark them as key events and verify production collection |

## Recommended Indexability Rule for Decision T3

Default recommendation: keep aggregate topic, book, and author pages indexable; keep individual quote pages indexable only when they demonstrate durable value beyond being a standalone quotation.

A quote page should be eligible only when all required conditions pass:

1. The quote and its book are public and still exist.
2. The page has a self-referencing canonical and a valid 200 response.
3. The quote is not a near-duplicate of another canonical quote.
4. The page has durable engagement or verified search demand; recency alone is not sufficient.

Do not implement this rule until representative URLs and the expected affected count have been reviewed. Removing large groups from the index is reversible, but recrawl recovery is slow.

## Execution Order

### Phase 1 — Technical correctness

Complete T1, T2, T6, and T7. Run the smallest relevant tests, `npm run lint`, `npm run build`, and `git diff --check`. Verify served status codes, titles, robots directives, canonicals, and sitemap XML before deployment.

### Phase 2 — Index quality

Approve T3, then implement T4 at the same owning rule so metadata and sitemap eligibility cannot drift. Do not add another hand-maintained URL list.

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
| 2026-08-28 | Deployed and verified T2 at Vercel | Production deployment `dpl_9MbLHnk8Uwq8XGETcLdEfiCHZSZ3` is Ready. Its direct deployment response for a nonexistent quote is HTTP 404 with `X-Robots-Tag: noindex, follow` and the matching HTML meta directive. This sandbox could not resolve `wordcy.com`; custom-domain verification remains pending. |
| 2026-08-28 | Completed local T2 verification | The proxy checks quote availability before Next.js starts streaming. A missing quote returns HTTP 404, `X-Robots-Tag: noindex, follow`, and a noindex meta tag; database errors fail open rather than producing a false 404. Production verification waits for fresh custom-domain routing. |
| 2026-08-28 | Diagnosed deployment/domain mismatch | Vercel deployment `dpl_7Bn3iEGnChejZDccafpywD7z8vag` is Ready and has the expected T1/T5/T6/T7 output. Vercel lists `wordcy.com` as its alias, but the domain uses Cloudflare nameservers and still serves the prior response, including with cache-busting URLs. Resolve Cloudflare-to-Vercel routing before live acceptance checks. |
| 2026-08-28 | Verified `wordcy.com` after reported deployment | Production still serves the previous SEO output: duplicate topic suffix, general `/api/og/` allow rule, static sitemap `lastmod` values, and indexed HTTP 200 missing quote response. The repository commit is not yet reflected on the custom domain. |
| 2026-08-28 | Implemented T5 and started T12 | T5 adds self-discovery-specific editorial context in the existing mapping and passes the local build. T12 reuses consent-gated GA4 tracking for saves and shares, and adds the standard `sign_up` event after a new OAuth signup reaches onboarding. GA4 key-event configuration and production collection remain to verify. |
| 2026-08-28 | Updated local verification statuses and started T5 | T1, T6, and T7 are implemented and awaiting deployment. T2 reaches the 404 boundary and emits `noindex`, but Next.js currently streams its HTTP response as 200. T5 adds self-discovery-specific editorial context without a new URL type. |
| 2026-08-28 | Implemented T1, T2, T6, and T7 | Local production output confirms one topic title suffix, static sitemap entries without `lastmod`, and `/api/` blocked for general crawlers. Missing quotes now emit `noindex`, but the dynamic route still streams with HTTP 200, so T2 remains in progress. |
| 2026-08-28 | Created plan from authenticated GSC data, live production checks, and repository tracing | Baseline complete; implementation not started |
