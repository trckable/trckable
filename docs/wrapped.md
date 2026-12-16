---
title: "Wrapped"
description: "A site's year in review, as a story of eight slides, in December and January."
---

In December (for the year that is ending) and January (for the year that just ended), a site that has at least 14 days of people in that year gets a small **Your year Wrapped** button in the header. It opens a story of eight slides, five seconds each: the intro, the day it started, the people of the year (and how much more than in its first full month, when that is a real change), the best day, the top source and top country, the milestones unlocked that year (left out when there are none), a title, and a summary. Tap the left or right of the picture, or use the arrow keys, to move; Space pauses; Escape closes. With reduced motion on, nothing moves by itself. The button can be hidden for a site and year.

The title is one of four, from the first rule that holds: **Fast Grower** (people grew at least twice, from the first full month to the last), **Global Reach** (ten or more countries), **Search Favourite** (search brought at least 40% of the people), otherwise **Steady Builder**.

Every slide can be saved as a picture, **Post** (1200 × 627) or **Square** (1080 × 1080), copied, or sent to X or LinkedIn. On the free plan the pictures carry the small "Powered by trckable" line; a site that hides trckable's branding leaves it off.

The numbers come from `GET /api/v1/sites/{site}/wrapped?year=2026` (read-only; the running year or the one before it). It answers `available: false` for a site with less than 14 days, and carries nothing else then.
