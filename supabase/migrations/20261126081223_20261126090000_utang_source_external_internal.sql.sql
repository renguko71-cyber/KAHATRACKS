/*
# Utang source: external (customer credit) vs internal (cash taken from business)

1. Modified Tables
- `transactions`
  - `utang_source` (text, nullable): for `sale_utang` records —
    'external' = customer credit, goods leave but business cash is untouched;
    'internal' = utang taken from the business itself (e.g., owner/suki taking
    cash or goods for personal use), which DOES reduce business cash on hand.
- `customers`
  - `utang_source` (text, nullable): whether this suki's ledger utang is
    external credit or internal cash taken, used when recording their initial
    balance from the utang ledger.

2. Security
- No new tables; RLS and existing policies remain in force. Nullable columns
  need no extra grants beyond existing table grants.

3. Notes
- Existing rows keep NULL (treated as external) so historical data is unchanged.
*/

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS utang_source TEXT;

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS utang_source TEXT;
