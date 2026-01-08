# Wordcy Product Launch Plan

> **Goal**: Engagement & retention-focused launch
> **Timeline**: Ready now
> **Budget**: Zero (organic only)

## Executive Summary

Wordcy is a beautifully designed quote collection app with unique differentiators: **Zen Mode** for immersive reading, **smart duplicate detection**, and a focus on typography/reading experience.

This plan prioritizes **attracting quality users who will stay engaged** over vanity metrics. Target niche communities of serious readers who will appreciate the craftsmanship.

---

## Core Positioning

**Tagline options:**
- "Your personal quote sanctuary"
- "Save quotes. Read mindfully."
- "Where book lovers collect wisdom"

**Unique hooks (in order of impact):**
1. **Zen Mode** - "Netflix for quotes" - the killer feature nobody else has
2. **Typography obsession** - 14+ fonts for the perfect reading experience
3. **Smart duplicate detection** - "Never save the same quote twice"
4. **Clean, focused design** - No ads, no noise, just quotes

---

## Week 1: Immediate Launch Actions

### Day 1-2: Content & Twitter Setup

**1. Seed quality content**
- Ensure Explore page has 200+ diverse, high-quality quotes
- Focus on: classic literature, popular non-fiction, philosophy, self-help
- Quality > quantity - curate memorable quotes, not filler

**2. Activate Twitter auto-posting**
- Enable automated posting (feature already built)
- Schedule 3-4 quotes/day at peak times (9am, 12pm, 6pm, 9pm)
- Use hashtags: #BookQuotes #AmReading #BookTwitter #Quotes
- Include Wordcy link in profile bio

### Day 3-4: Reddit Launch (Highest ROI)

**Target subreddits (post ONE at a time, space out by 24-48 hours):**

| Subreddit | Angle | Post Type |
|-----------|-------|-----------|
| r/books | "I built an app for collecting book quotes with a distraction-free reading mode" | Show & Tell |
| r/quotes | Share a beautiful quote + "I made this app to collect quotes like this" | Value-first |
| r/InternetIsBeautiful | Focus on Zen Mode UI/UX | Visual showcase |
| r/SideProject | Indie hacker story | Journey post |

**Reddit posting tips:**
- Lead with value (share interesting quote or insight)
- Be authentic about being the creator
- Respond to every comment within first 2 hours
- Don't be salesy - let the product speak

### Day 5-7: Book Communities Deep Dive

**Discord servers to join:**
- BookClub servers (search Discord server lists)
- Reading challenge communities
- Indie author communities

**Goodreads outreach:**
- Join book discussion groups
- Share thoughtful comments with Wordcy link in signature
- Don't spam - contribute genuinely first

---

## Week 2: Amplification

### ProductHunt Launch

**Best timing**: Tuesday or Wednesday, 12:01 AM PST

**Assets needed (create with free tools):**
- 4-5 screenshots showing: Zen Mode, quote cards, font customization, mobile view
- GIF or short video (use Loom free tier) showing Zen Mode in action
- Compelling description focusing on Zen Mode as hero feature

**Launch day checklist:**
- [ ] Post early (12:01 AM PST)
- [ ] Share on Twitter immediately
- [ ] Post in relevant subreddits (r/SideProject)
- [ ] Respond to every ProductHunt comment
- [ ] Ask friends/network for genuine feedback (not fake upvotes)

### Hacker News (Show HN)

**Angle**: Technical story about building quote duplicate detection with PostgreSQL pg_trgm

**Title format**: "Show HN: Wordcy – Quote collection app with fuzzy duplicate detection"

**Post in comments**: Technical details about the architecture, Zen Mode implementation

---

## Week 3+: Retention & Growth Loop

### Built-in Viral Mechanics (Already Exist)

1. **Public profiles** (`/u/username`) - users share their collections
2. **Quote sharing** - each share drives traffic back
3. **Twitter auto-posting** - passive content marketing

### Engagement Tactics

**Weekly rituals:**
- "Quote of the Week" feature on Twitter (highlight user submissions)
- Respond to all Twitter mentions and DMs
- Check ProductHunt/Reddit for mentions

**Community building:**
- Create a simple Discord for power users
- Ask for feature requests publicly (shows you care)
- Share development updates ("just shipped X feature")

---

## Key Metrics to Track

**Week 1 targets:**
- 50-100 sign-ups
- 10+ quotes saved per active user
- 5+ minute average Zen Mode session

**Ongoing health metrics:**

| Metric | Target | Why It Matters |
|--------|--------|----------------|
| 7-day retention | >25% | Users coming back = product value |
| Quotes/user | >10 | Investment in platform |
| Zen Mode usage | >30% of sessions | Differentiator engagement |
| Share rate | >5% | Organic growth |

---

## What NOT to Do

- Post in multiple subreddits same day (looks spammy)
- Ask friends for fake ProductHunt upvotes (algorithmic penalty)
- Focus on vanity metrics (sign-ups without engagement)
- Spend money on ads (not yet - validate product-market fit first)
- Build new features before getting user feedback

---

## Immediate Checklist

**Today - Content & SEO:**
- [ ] Verify Explore page has quality quotes seeded
- [ ] Set up Twitter account if not done
- [ ] Enable Twitter auto-posting feature

**Day 2 - Launch Prep:**
- [ ] Draft first Reddit post for r/books
- [ ] Prepare screenshots for ProductHunt

**This week:**
- [ ] Post to Reddit (1 subreddit per day)
- [ ] Respond to all comments/feedback
- [ ] Prepare ProductHunt assets
- [ ] Launch on ProductHunt mid-week

**Ongoing:**
- [ ] Daily: Check Twitter mentions, respond to comments
- [ ] Weekly: Review metrics, adjust posting times
- [ ] Monthly: Assess what channels drive engaged users

---

## SEO Strategy

### Already Implemented
- Root metadata with keywords and descriptions
- Dynamic OG images for quote pages (`/q/[id]`)
- Sitemap with public quotes and profiles
- JSON-LD structured data for quotes and profiles
- Canonical URLs for dynamic pages
- robots.txt with proper disallow rules

### High Priority - Quick Wins

**Add metadata to public pages:**

| Page | Description |
|------|-------------|
| `/explore` | "Explore quotes from thousands of books" |
| `/zen` | "Zen Mode - Immersive quote reading experience" |
| `/auth/login` | "Sign in to Wordcy" |
| `/auth/signup` | "Create your Wordcy account" |

### Future Growth Opportunities

**Content SEO:**
- Create `/explore/[topic]` pages (e.g., `/explore/stoicism`, `/explore/philosophy`)
- Blog posts: "Best quotes from [Popular Book]" for organic search

**Book pages SEO:**
- Consider SSR for public book pages
- Generate OG images using book covers

---

## Technical Features Supporting Launch

### Zen Mode (Hero Feature)
- Auto-play quotes with configurable interval
- Keyboard shortcuts (Space, F, N, Arrow keys, Esc)
- Multiple background modes (animated gradient, Unsplash photos)
- Ambient audio player
- Quote sources: Explore (public), Personal (saved), All

### Smart Duplicate Detection
- PostgreSQL pg_trgm extension for fuzzy text matching
- Match types: same_book, same_edition, same_author, other
- Users can save existing quote instead of creating duplicate

### Automated Twitter/X Posting
- Schedule posts at configurable times via pg_cron
- Admin dashboard for configuration and manual posting
- Tracks posted quotes to prevent duplicates
