/*
# Inventory reorder planning + utang data-privacy consent

1. Modified Tables
- `inventory`
  - `avg_daily_sales` (numeric, default 0): average units sold per day, used to size reorders.
  - `lead_time_days` (integer, default 3): days it takes for a restock to arrive.
  - `safety_stock` (integer, nullable): buffer units kept to survive demand spikes.
  - `reorder_point` (integer, nullable): stock level that triggers a reorder.
  - `reorder_quantity` (integer, nullable): suggested units per reorder.
- `customers`
  - `consent_given` (boolean, default false): whether the suki agreed that their
    name/phone are stored temporarily for the utang ledger only.
  - `consent_at` (timestamptz, nullable): when consent was given.

2. Security
- No new tables; RLS and existing policies on both tables remain in force.
- New nullable/defaulted columns need no extra grants beyond the existing
  table-level grants already held by `authenticated`.

3. Notes
- Columns are additive and nullable/defaulted, so no existing data changes.
- The app erases a paid-off suki's personal data (name/phone/notes) when their
  utang reaches zero, honoring the promised prompt erasure.
*/

ALTER TABLE inventory
  ADD COLUMN IF NOT EXISTS avg_daily_sales NUMERIC NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lead_time_days INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS safety_stock INTEGER,
  ADD COLUMN IF NOT EXISTS reorder_point INTEGER,
  ADD COLUMN IF NOT EXISTS reorder_quantity INTEGER;

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ;
