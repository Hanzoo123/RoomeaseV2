# RoomEase online payments

**Status — Future proposal.** RoomEase currently records reservation requests and the agreed charges. Boarders settle payments directly with landlords. No payment provider, commission, or rollout date has been selected.

**Recommended first release —** Let a boarder pay the agreed move-in charges online after landlord approval. Keep direct payment available. Start with one landlord and one end-to-end sandbox booking, including a refund, before adding monthly rent.

## Start here when the team is ready

1. Decide who receives the money and who handles refunds. This determines the type of provider account RoomEase needs.
2. Confirm that a provider supports the chosen arrangement for independent landlords in the Philippines. Request sandbox access and check onboarding requirements before building checkout.
3. Agree on the payment deadline, cancellation terms, and what the advance covers. Show these terms before the boarder commits.
4. Create a dedicated branch such as `feature/online-payments` from the latest `feature/tailwind-site`. Keep online payments disabled by default during development.

## How funds could move

| Approach | How it works | What to verify |
| --- | --- | --- |
| Direct to landlord | Each landlord receives payments through their own connected merchant account. | Can individual landlords qualify? Who can issue refunds? |
| Marketplace | An approved provider manages collection and settlement to verified landlords. | Confirm payout timing, fees, disputes, and responsibility for losses. |

**Recommended combination.** Use provider-managed settlement if approved, alongside cash or direct payment. Landlords who have yet to complete onboarding can keep using the existing flow. Avoid pooling rent in a general RoomEase account for manual redistribution.

### Providers to investigate

- [PayMongo](https://developers.paymongo.com/) for hosted checkout and available payment methods.
- [Xendit](https://docs.xendit.co/) for marketplace onboarding and landlord settlement.
- [Maya Business](https://developers.maya.ph/) as another checkout candidate.

Check current Philippine eligibility, GCash, Maya, cards, bank transfers, transaction fees, refund support, settlement times, and sandbox limitations directly with each provider. A payment method advertised on a listing does not establish online checkout support. The team still needs to decide whether RoomEase charges a service fee and who pays processing fees.

## What a boarder would experience

1. **Request a room.** Review the monthly rent, move-in breakdown, due date rules, and refund policy. Submitting a request costs nothing.
2. **Receive approval.** The landlord accepts and the existing reservation flow holds one bed. For bookings requiring online payment, show the exact deadline in Philippine time and the amount due.
3. **Choose how to pay.** Offer **Pay online** for eligible listings and **Pay directly** where allowed. Explain who will confirm a direct payment.
4. **Complete checkout.** Open the provider’s hosted page. On return, show **Checking payment** until the server verifies the result. A boarder who closes the page can resume from **Payments**.
5. **Get confirmation.** Show a payment receipt, reference, remaining balance, and move-in instructions. Notify the landlord. Record actual move-in separately.

### Example move-in breakdown

Assume the agreed monthly rent is ₱3,500 and one month of advance rent covers the first month.

| Item | Due at move-in | How to account for it |
| --- | ---: | --- |
| Advance rent | ₱3,500 | Credit the first rental period once |
| Refundable security deposit | ₱3,500 | Track separately until returned or applied under the agreed terms |
| Other required fees | ₱0 | Show each agreed fee if applicable |
| **Total due** | **₱7,000** | **The next rent invoice starts with month two** |

Use the accepted quote in `reservation_terms` even if the landlord edits the listing later. A zero charge is confirmed free. A missing quote or unknown charge needs clarification and boarder agreement before checkout.

## Dashboard changes

| User | Proposed tools |
| --- | --- |
| Boarder | **Payments** with amount due, deadline, checkout, retry, receipts, rent history, and refund status |
| Landlord | **Finances** with account onboarding, balances by property and room, direct payment confirmation, payout history, and export |
| Admin and super admin | Restricted transaction lookup, unmatched payments, disputes, refund approvals, and audit history in the existing AdminLTE interface |

## Implementation notes

Keep booking, payment, and payout states separate. An accepted reservation can still have an unpaid invoice. A successful payment can still be awaiting settlement to the landlord.

- **React** displays the server-calculated breakdown and requests checkout for an invoice ID. Keep payment credentials and secret keys out of the frontend.
- **PHP API** checks ownership, calculates the amount from agreed terms, and creates a hosted checkout session. Store amounts in Philippine centavos or exact decimal fields. Never use floating-point arithmetic for balances.
- **Payment confirmation** comes from a verified provider webhook or server-side provider lookup. Match the merchant, invoice reference, amount, currency, and successful status. A browser redirect or uploaded screenshot alone cannot confirm payment.
- **MariaDB** should enforce unique provider event and payment IDs. Process payment, invoice, and hold updates in a transaction. Make repeated checkout requests and event deliveries safe to retry.
- **Direct payments** need a dated landlord confirmation and audit entry. Keep them distinguishable from provider-verified payments. Reconcile any pending online attempt before accepting a second payment.
- **Reconciliation** should compare RoomEase records with provider transactions and payouts. Flag discrepancies for review and keep sensitive payment data out of logs.

### Proposed tables

| Tables | Purpose |
| --- | --- |
| `payment_accounts` | Landlord onboarding and provider account references |
| `invoices`, `invoice_items` | Charges, rental periods, due dates, and advance credits |
| `payments`, `payment_events` | Payment attempts, direct confirmations, verified events, and deduplication |
| `refunds`, `payouts` | Refunds to boarders and settlements to landlords |
| `financial_audit_logs` | Who authorized or changed a financial record, when, and why |

Use additive migrations. Preserve existing reservations and direct-payment arrangements. See the [current schema](../database/roomease.sql) and [reservation pricing and inventory safeguards](boarder-landlord-fixes.md).

## Delivery checklist

- [ ] **1. Architecture and data.** Choose the funds flow, define permissions and state transitions, and prepare migrations.
- [ ] **2. Dashboard prototype.** Review the boarder and landlord journeys on mobile and desktop with sample data.
- [ ] **3. Sandbox checkout.** Create one invoice, verify provider confirmation, and test a refund.
- [ ] **4. Reservation holds.** Add payment deadlines for eligible bookings and safely release expired unpaid holds.
- [ ] **5. Rent and cash.** Add monthly invoices, advance credits, reminders, and direct payment records.
- [ ] **6. Receipts and alerts.** Send one confirmation per payment and keep receipts accessible.
- [ ] **7. Settlements and reports.** Show gross payments, fees, refunds, and net payouts by property.
- [ ] **8. Refunds and disputes.** Cover cancellations, no-shows, refundable deposits, and disputed transactions.
- [ ] **9. Admin controls.** Restrict financial actions by role and record approvals in the audit history.
- [ ] **10. Release review.** Complete sandbox checks, reconcile test payouts, confirm merchant approval and applicable legal and accounting requirements, then pilot with an opted-in landlord.

## Tests before accepting real money

| Scenario | Expected result |
| --- | --- |
| Two boarders request the last bed | Only one approval holds the bed. Payment confirmation consumes no additional slot. |
| A landlord edits rent after approval | Checkout retains the agreed quote. |
| A boarder taps Pay twice or retries after a timeout | Reuse or check the existing attempt before creating another charge. |
| Checkout fails or the boarder closes the page | The invoice remains recoverable and the boarder can check status before retrying. |
| A webhook is delayed, repeated, or arrives out of order | Record the correct balance, issue one receipt, and avoid reverting a confirmed payment to pending. |
| A confirmation has an invalid signature or mismatched details | Leave the invoice unpaid and flag the discrepancy. |
| Hold expiry and payment happen together | Check provider status and resolve the race once. A late payment goes to review or refund if the bed was released. |
| Cash is recorded while an online payment is pending | Prevent duplicate credit and surface any overpayment for review. |
| A booking is cancelled after payment | Apply the agreed refund policy and track the refund separately from the bed release. |
| A user opens another account’s invoice | Deny access and reveal no payment details. |
| A legacy booking has no online invoice | Existing reservation, move-in, and move-out actions still work. |
