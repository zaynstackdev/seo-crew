---
name: listing-seo
description: SEO for ZaynStack product listings and backlinks - keyword targets per product, which directory links are worth having, listing copy that ranks, and tracking results in Search Console. Use with directory-listing, or for "SEO for MirrorDroid/ZaynCleaner/Drift", "backlinks", "keywords for my listing". For on-site SEO of zaynstack.com use the SEO kit (seo-audit, seo-page-audit, seo-fix-plan, technical-seo-code-audit, search-console-data-review).
---

# Listing SEO

The goal is people finding and downloading the apps, with zaynstack.com gaining authority as a
side effect. Directory links are a small ranking signal, but a good listing on a real directory
(AlternativeTo, MacUpdate, Product Hunt) can itself rank for "<competitor> alternative"
searches. Optimise for that first.

## Keywords
- Each product kit has a `keywords:` list. Every listing uses the top 1-2 keywords naturally in
  the tagline and the first sentence. No keyword stuffing.
- Chase intent keywords people actually search:
  - "<competitor> alternative for Mac" (Vysor, AirDroid, CleanMyMac, DaisyDisk, Hatch)
  - "how to <job> on Mac" (mirror Android on Mac, clean Claude Code cache)
  - "free <category> Mac"
- Store apps (BabyDrift, NightDrift, PomoDrift, LearnQuest) follow their App Store ASO (`/aso`). Web
  listings echo the App Store subtitle and keywords; links go to the zaynstack.com app page.

## Which links are worth it
1. Real users and real reviews: Product Hunt, AlternativeTo, MacUpdate, Softpedia, DevHunt,
   Uneed, Indie Hackers, Homebrew cask.
2. Relevant directories with a free dofollow link and DA above 30: BuildVoyage, Dofollow.tools,
   Launch Vault, Uno, Webspot and the rest of tier A.
3. Avoid sites that require a reciprocal backlink in zaynstack.com's footer, adult or spam
   categories (basedtools.ai), DA below 10, and pay-to-list sites with no traffic proof. These
   add risk and no visitors.
- Spread the work out: a few submissions a day over weeks, not 100 in one afternoon.
- Same name, company and URL everywhere ("ZaynStack", https://zaynstack.com), so search
  engines join the mentions together.

## Copy that ranks and converts
- Open with the benefit plus the keyword ("Mirror and control Android on your Mac"), then what
  makes it different (no setup, bundled scrcpy), then proof (features), then the CTA link.
- Name the alternatives on sites that ask. Comparison pages rank.
- Every link points at the zaynstack.com product page, not straight at the DMG, so the authority
  lands on a page that can rank. Add `?ref=<site>`.

## Track
- Google Search Console for zaynstack.com: watch impressions and clicks for the target keywords
  on each product URL, and the Links report for new referring domains.
- Cloudflare Web Analytics (or Sentry) referrers, filtered by `ref=`, show which directories send
  visitors. Drop the tier-B sites that send nobody after 30 days.
- Each month, check `log/submissions.csv` for rows with status submitted that never went live.
  Chase or drop them.
