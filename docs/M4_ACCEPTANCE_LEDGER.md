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
