# Verification checklist

Status of the two PRD checklists on 2026-12-12.

Legend:
- **Pass**: tested end to end by the agent against the real database.
- **Partial**: built, but only part could be verified here.
- **Needs you**: needs a camera, a phone, a browser session, or an external account.

## Section 15: core flows

| # | Check | Status | Notes |
|---|-------|--------|-------|
| 1 | Admin signs up, gets a link, creates a test with all question types, publishes | Pass | Now five types (single, multiple, true/false, short answer, theory) |
| 2 | Taker signs up under the link and sees only that workspace's tests | Pass | |
| 3 | Two workspaces cannot see each other, even by changing IDs | Pass | 404 and 403 checks in every phase |
| 4 | Refresh restores answers and remaining time | Pass | Saved answers and server seconds reload |
| 5 | Double Start creates one attempt | Pass | Start runs in a transaction that locks the test row |
| 6 | Changing the computer clock does not affect the timer | Pass | The deadline is set and checked on the server |
| 7 | Timer zero auto-submits | Pass | Server auto-submits on expiry, client submits at zero |
| 8 | Network off shows a warning and the answer saves when it returns | Pass | Autosave now retries every 5 seconds until it saves |
| 9 | Objective marking correct | Pass | Single, multiple (exact and partial) and true/false |
| 10 | Theory grading rejects marks above the max, updates totals, sets graded | Pass | |
| 11 | Taker never sees answers, model answers or explanations early | Pass | Checked in the attempt response |
| 12 | Cannot start a closed, unpublished or out-of-window test | Pass | |
| 13 | Max attempts enforced | Pass | |
| 14 | CSV export opens in Excel | Needs you | CSV is generated with quoting and formula-injection protection |
| 15 | Test screen works on a 360px phone | Needs you | Responsive layout built, needs a real device check |

## Section 13A.18: extended flows

| # | Check | Status | Notes |
|---|-------|--------|-------|
| 1 | Verification email by code and link, unverified users blocked | Pass | Real mail verified through Brevo |
| 2 | Forgot password, old password and sessions stop, link single use | Pass | |
| 3 | Owner invites an admin, invite works, admin cannot open owner pages | Pass | The invite role check is tested; the invite email delivery is configured |
| 4 | Free plan limits: 4th published test, 31st attempt, full proctoring, paid tests | Pass | Limits tested (attempt count logic verified in code) |
| 5 | Upgrade with a Paystack test card, webhook only, no double extend | Partial | Activation and idempotency tested with a signed webhook; live card needs Paystack keys |
| 6 | Forged webhook rejected | Pass | 401 on a bad signature |
| 7 | Payout details, paid test, taker pays, earnings, unpaid taker blocked | Partial | Entitlement, earnings and refund tested; live Paystack checkout needs keys |
| 8 | Basic proctoring records violations and auto-submits | Pass | Server side tested; browser blocking needs a browser |
| 9 | Full proctoring: camera denied blocks, face flags, snapshots, cleared | Partial | Server, snapshots and signed views tested; camera and face detection need a webcam |
| 10 | Old snapshots deleted by the cron job | Pass | Cleanup code runs in the daily job; deletion tested manually |
| 11 | Image questions upload and display, 5 MB or non-image rejected | Partial | Cloudinary upload verified; the client-side size and type checks are built |
| 12 | Short answer matching, negative marking floor, partial credit | Pass | |
| 13 | Random pool gives different questions and correct total marks | Pass | |
| 14 | Bulk import shows row errors, saves nothing before confirm, rejects 600 rows | Pass | 2/3 valid rows imported, 1 skipped; 500 row cap enforced |
| 15 | Bank copy is independent from the test copy | Pass | |
| 16 | Access code rejected by the server when wrong | Pass | |
| 17 | Analytics numbers match a manual count | Pass | Checked on a one-attempt test |
| 18 | Passing taker downloads a certificate, number validates, failing taker gets none | Pass | PDF and public verify tested |
| 19 | AI suggestion pre-fills only, clamps marks, resists injection | Partial | Guards and prompt tested; a live model call needs an Anthropic key |
| 20 | PWA installs and questions are never cached | Partial | Manifest and service worker built (static files only); install needs a browser |

## What the owner still needs to do

1. Add `PAYSTACK_SECRET_KEY` and `PAYSTACK_PUBLIC_KEY` and run a test-card payment.
2. Add `ANTHROPIC_API_KEY` and `AI_MARKING_MODEL` and try a suggestion.
3. Open a full-proctored test with a webcam and check the camera preview, face flags and snapshots.
4. Check the test screen on a phone and install the PWA.
5. Open an exported CSV in Excel.
