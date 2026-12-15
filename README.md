# Northline Circle tier watch

Loyalty analysis for a fictional multi-city retailer. 2,400 members, snapshot 31 March 2026.

The question: who loses a tier in the next 30 days, and who should get a points reminder before they go quiet.

- Dashboard: filters, tier chart, member list, and the call rule
- Excel: `public/Northline-Circle-Tier-Watch.xlsx` — Data sheet formulas drive the Dashboard

## Rules

| Tier | Spend required to keep it |
| --- | --- |
| Silver | ₹25,000 trailing 12 months |
| Gold | ₹75,000 |
| Platinum | ₹2,00,000 |

Drop risk = anniversary within 30 days and spend under that floor.

Expire risk = at least 500 points expiring in 30 days and no purchase in 45 days.

## Headline

- 133 members about to drop, ₹5,586,347 of trailing spend
- 379 redeem reminders, 1,867,092 points
- 35 members on both lists

See `NOTE.md` for the recommendation.

```bash
npm install
npm run dev
```
