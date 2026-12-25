# M4 — Acceptance Ledger

**Status:** In progress — domain implementation and CI hardening underway.  
**Branch:** `feat/m4-payments-distribution`  
**Remote Supabase:** no M4 migration applied.  
**Deployment / merge:** none authorized or performed.

## Scope and current evidence

| Area | Status | Evidence / notes |
|---|---|---|
| Charge schema | Implemented, pending CI/database validation | `rental_charges`, tenant composite FK, issued-contract-only RPC |
| Payment records and proof metadata | Implemented, pending CI/database validation | `rental_payment_transactions`, `rental_payment_proofs`, private bucket |
| Customer proof submission | Implemented, pending CI/database validation | Token-scoped route, 8 MB allowlist, SHA-256 metadata; submission does not confirm payment |
| Manual review | Implemented, pending CI/database validation | Confirm/reject RPC, rejection reason, overpayment guard, audit event |
| Distribution rules and ledger | Implemented, pending CI/database validation | 10,000 bps total, period overlap guard, deterministic split, idempotency guard |
| Finance role and access | Hardened, pending CI/database validation | `canManagePayments`; API guards; finance-scoped RLS; private proof reads via signed URLs |
| Business workspace | Implemented, pending UX/CI validation | Payment page and finance-only navigation |
| M-Pesa C2B | Not integrated | No provider credentials, approved technical contract or sandbox; no real transaction initiated |
| Settlement / transfer of funds | Out of scope | Distribution is an internal calculation only; no wallet, payout or movement of money |
| Database generated types | Updated | Five M4 tables and six RPC signatures added to `database.types.ts` |
| Domain tests / CI | Added, run pending | `tests/m4-payments-distribution.test.mjs`; `.github/workflows/m4-validation.yml` |

## Security invariants

- Every M4 table enables and forces RLS.
- Direct client writes are revoked; state transitions occur through validated RPCs.
- Financial reads are limited to owner/admin/manager/finance roles.
- Customer access uses a revocable, expiring token hash and is scoped to the linked issued contract.
- Proof files stay in a private bucket; authorized finance roles receive short-lived signed URLs.
- Proof submission never confirms payment automatically.
- Confirmation is serialized against the charge and cannot exceed the charge total.
- Distribution uses a locked payment row, a deterministic active rule, and idempotent ledger rows.
- Distribution calculations do not move funds.

## External / later validation

- Run migration and SQL contract against an isolated local Supabase instance only; do not use paid Supabase branches.
- Review Supabase advisors and storage RLS behaviour before any remote migration.
- Test authenticated owner/admin/manager/finance/operations/viewer sessions and cross-tenant isolation.
- M-Pesa integration requires provider agreement, credentials and sandbox access.
- Real settlement, payout, escrow, deposits or custody require separate commercial and legal approval.
- M7 retains cross-platform E2E and integrated multi-tenant acceptance.

## Change control

No remote migration, deployment, preview, merge, or production promotion is part of this work. M4 remains open until CI, database contract tests, access-boundary tests, and end-to-end journeys pass.

## E2E block — customer payment proof submission (2026-12-25)

- [x] Revalidated token-scoped customer payment lookup and submission route.
- [x] Revalidated private bucket, MIME allowlist, 8 MB cap, file-signature checks, SHA-256 metadata, token/contract/charge scoping, and database-side amount guard.
- [x] Added compensating storage cleanup after an RPC error or thrown network/runtime exception following a successful upload.
- [x] Added a regression contract test for both cleanup paths and the successful-registration preservation path.
- [ ] CI on the consolidated head commit: pending; the preceding run was cancelled during dependency installation when a newer branch commit superseded it.
- [ ] Executed route-level integration test with mocked storage/RPC failures: pending.
- [ ] Local Supabase migration + SQL contract execution: pending; no paid branch and no remote migration.

Current implementation commits: `55df36b` (compensation) and `4fae012` (regression assertion).

## E2E block — finance permissions and distribution-rule creation (2026-12-25)

- [x] Rechecked API permission guard for distribution-rule GET/POST.
- [x] Rechecked shared `canManagePayments` role matrix: owner/admin/manager/finance allowed; operations/viewer denied.
- [x] Found and corrected mismatch: API allowed `manager`, but SQL RPC allowed only owner/admin/finance.
- [x] Added regression assertion tying the SQL RPC role guard to the shared permission contract.
- [ ] CI on latest consolidated commit: pending.
- [ ] Live role-session tests and cross-tenant negative tests: pending for isolated/local DB and M7 integration.

## E2E interface alignment — finance workspace and customer portal (2026-12-25)

- [x] Reworked finance workspace to use the platform's typography, cards, labels, status badges, form grid, spacing, and responsive breakpoints.
- [x] Reworked customer payment portal with consistent charge/payment status labels, localized MZN formatting, pt-MZ dates, payment history, and submission feedback.
- [x] Added shared responsive finance styles for desktop and mobile; focus-visible and disabled states included.
- [x] Replaced raw contract UUID in the finance list with the human contract number using the contracts API response.
- [x] Kept the existing API and permission boundaries; no direct client-side financial writes.
- [ ] Visual browser validation at desktop/tablet/mobile breakpoints: pending.
- [ ] CI and TypeScript/build on consolidated UI commit: pending.
- [ ] Authenticated tenant and finance-role E2E: pending.

- [x] Added regression checks for localized currency/date labels, human contract references, and responsive shared styling.
- [ ] Confirm latest interface commit CI result before acceptance.

## E2E block — commercial model and charge balance controls (2026-12-25)

- [x] Customer payment summary now distinguishes billed, confirmed, pending-review and outstanding amounts.
- [x] Pending proof submissions reserve the charge balance in the database under the charge row lock, preventing over-submission under concurrency.
- [x] Customer UI caps submitted amount at the outstanding balance and hides submission at zero balance.
- [x] Business UI uses commercial terms "platform commission" and "lessor share"; no longer presents a generic payout promise.
- [x] Payment instructions state direct tenant-to-lessor payment; RentFlow records proof and status, does not collect/custody/transfer funds.
- [x] Guarantee/deposit charge creation is blocked in SQL pending a specific legal review; removed from the UI options.
- [ ] CI, SQL execution and authenticated end-to-end validation: pending.
- [ ] Validate commercial commission base, tax treatment, invoicing and settlement terms with business/legal decision before operational launch.

- [x] Added database-contract assertions for pending reservation and outstanding balance projection.
- [x] Added responsive balance summary cards to both finance and customer experiences.

- [x] Business finance API now returns per-charge confirmed, pending and outstanding amounts; the workspace shows consolidated portfolio totals.

## Cross-milestone interface alignment — M1 and M3 (2026-12-25)

- [x] M1 onboarding: validate business membership records before rendering, and safely handle empty display names.
- [x] M3 Customer Portal: replace raw checklist JSON with readable checklist rows and translated inspection states.
- [x] M3 Customer Portal: stop presenting raw contract snapshot JSON as a substitute for an issued document; show a clear customer-facing message instead.
- [x] M3 Contract archive: display human reservation context (vehicle, customer and date) where available instead of truncated reservation UUID.
- [x] Added shared responsive styles for onboarding/workspace and customer contract/inspection presentation.
- [x] Added cross-milestone regression assertions.
- [ ] Visual and authenticated role validation remains pending; no prior milestone is being re-accepted by these UI-only changes.

- [x] M2 fleet UI: translated operational states, summarized available/rented/maintenance/inactive vehicles, and guided empty state.


## E2E block — rejection feedback and corrective resubmission (2026-12-25)

- [x] Customer token-scoped payment projection returns the rejection reason only when a payment is rejected.
- [x] Customer portal displays the lessor's reason and explains that a corrected proof can be submitted against the remaining outstanding balance.
- [x] Added regression coverage for SQL projection, typed portal payload and customer-visible correction path.
- [ ] CI and TypeScript/build validation pending.
- [ ] Authenticated customer-link + finance-role end-to-end execution pending.

- [x] M2 reservation workspace: workload summary, human-readable unknown status fallback, and contextual empty/filter states.
- [x] M2 customer workspace: loading/empty/search/success states, local client-side search, and guarded edit/remove controls.
- [ ] CI, responsive browser checks and role-session E2E remain pending.

- [x] M4 distribution uses the rule effective at payment confirmation time, preventing delayed calculation from retroactively changing the commercial commission.
- [x] Business finance forms preserve entered values after server-side rejection and only clear fields after a successful save.
- [ ] CI and SQL contract validation for this correction pending.

- [x] M4 distribution-rule interface now supports optional end-of-validity dates, validates period order, and converts datetime-local values using the user's local timezone.
- [ ] CI and responsive browser validation for this interface correction pending.

- [x] M4 finance/customer interfaces now use safe human-readable fallbacks for unknown payment/charge statuses and payment methods; customer empty state explains when charges become available.
- [ ] CI and responsive visual checks pending.

- [x] M4 Business App (native mobile): added role-gated finance workspace using the same tenant-scoped Core APIs as Web; supports charge creation, distribution-rule configuration, signed proof access, manual confirmation/rejection and distribution calculation.
- [ ] Mobile package TypeScript/build and device layout validation pending.

- [x] Security minimisation: customer payment token response no longer exposes internal business_id or contract_id; customer receives the human contract number and charge data only.
- [x] Native Business App finance list uses human contract number rather than truncated contract UUID.
- [ ] CI, mobile typecheck and SQL contract validation pending.

- [x] Native finance resolves each charge's contract ID against the tenant's contract list and displays the human contract number; no UUID fragments are exposed.

- [x] M4 CI expanded to typecheck both native Business and Customer Apps in the mobile package without writing an untracked package lock.
- [ ] Mobile typecheck result pending.


## E2E interface block — native Customer App payments (2026-12-25)

- [x] Added a dedicated native customer finance surface mounted inside the existing secure rental-link journey.
- [x] Reads charges, payment history, confirmed/pending/outstanding balances and rejection reasons through the existing token-scoped customer API.
- [x] Allows selecting or photographing a JPEG proof, locally compresses it, and submits amount/reference/file to the existing server route.
- [x] Enforces the displayed outstanding balance client-side; database row-lock and server validation remain authoritative.
- [x] Refreshes the portal after successful submission; shows explicit pending manual review and corrective resubmission guidance.
- [x] Keeps internal business and contract UUIDs out of the customer app contract; no direct client-side database access or financial state transition.
- [x] Adds M4 regression assertions for the native customer payment journey.
- [ ] CI, native TypeScript and Android export on consolidated commit pending.
- [ ] Visual device validation, authenticated customer-link upload, and manual finance review E2E pending.
- [ ] Local Supabase migration/SQL contract validation pending; no remote migration applied.


## Cross-milestone audit — M5/M6 requirements and M7 governance UI (2026-12-25)

- [x] Rechecked the consolidated branch tree and current milestone documentation for M5/M6 acceptance specifications; no authoritative M5 or M6 requirements/acceptance document is present in the inspected source tree.
- [x] Inspected the current M7 admin route and Core admin identity endpoint on the M7 base branch.
- [x] Confirmed the admin route validates the server-side `is_global_admin` RPC and redirects non-admin users; global identity is not derived from editable user metadata.
- [x] Confirmed the visible admin page is still an identity/status shell and governance placeholder; it does not yet provide business/user management, support actions, or audit exploration.
- [ ] Do not design or implement M5/M6 business journeys from assumptions; recover the approved milestone definitions/acceptance criteria before changing those surfaces.
- [ ] M7 governance modules require explicit API/RPC contracts, scoped permissions, audit events and tests before actionable controls are added.
- [ ] M7 real Auth, cross-tenant isolation and database/RLS validation remain pending as recorded in `docs/M7_E2E_PLATFORM.md` on the M7 base.
