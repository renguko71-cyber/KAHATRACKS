
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY,
  session_id TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  type TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  category TEXT NOT NULL DEFAULT 'general',
  note TEXT NOT NULL DEFAULT '',
  customer_name TEXT,
  product_name TEXT,
  quantity INTEGER,
  cost_price NUMERIC(12,2),
  receipt_url TEXT,
  is_paid BOOLEAN DEFAULT true,
  due_date TEXT
);

CREATE TABLE IF NOT EXISTS inventory (
  id UUID PRIMARY KEY,
  session_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  cost_price NUMERIC(12,2) NOT NULL,
  selling_price NUMERIC(12,2) NOT NULL,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'pcs',
  min_threshold INTEGER NOT NULL DEFAULT 5,
  last_restocked TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY,
  session_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  total_utang NUMERIC(12,2) NOT NULL DEFAULT 0,
  last_purchase_date TIMESTAMPTZ,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS recurring_bills (
  id UUID PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  due_day_of_month INTEGER NOT NULL DEFAULT 1,
  category TEXT NOT NULL DEFAULT 'other',
  frequency TEXT NOT NULL DEFAULT 'monthly',
  weekly_day INTEGER,
  notes TEXT
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_bills ENABLE ROW LEVEL SECURITY;

-- No-auth demo app: allow anon+authenticated to manage their own session_id data
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON inventory TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON customers TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON recurring_bills TO anon, authenticated;

CREATE POLICY "select_own_session_txns" ON transactions FOR SELECT
  TO anon, authenticated USING (auth.uid()::text = session_id OR session_id LIKE 'demo_%');
CREATE POLICY "insert_own_session_txns" ON transactions FOR INSERT
  TO anon, authenticated WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "update_own_session_txns" ON transactions FOR UPDATE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id) WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "delete_own_session_txns" ON transactions FOR DELETE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);

CREATE POLICY "select_own_session_inv" ON inventory FOR SELECT
  TO anon, authenticated USING (auth.uid()::text = session_id OR session_id LIKE 'demo_%');
CREATE POLICY "insert_own_session_inv" ON inventory FOR INSERT
  TO anon, authenticated WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "update_own_session_inv" ON inventory FOR UPDATE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id) WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "delete_own_session_inv" ON inventory FOR DELETE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);

CREATE POLICY "select_own_session_cust" ON customers FOR SELECT
  TO anon, authenticated USING (auth.uid()::text = session_id OR session_id LIKE 'demo_%');
CREATE POLICY "insert_own_session_cust" ON customers FOR INSERT
  TO anon, authenticated WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "update_own_session_cust" ON customers FOR UPDATE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id) WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "delete_own_session_cust" ON customers FOR DELETE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);

CREATE POLICY "select_own_session_bills" ON recurring_bills FOR SELECT
  TO anon, authenticated USING (auth.uid()::text = session_id OR session_id LIKE 'demo_%');
CREATE POLICY "insert_own_session_bills" ON recurring_bills FOR INSERT
  TO anon, authenticated WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "update_own_session_bills" ON recurring_bills FOR UPDATE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id) WITH CHECK (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
CREATE POLICY "delete_own_session_bills" ON recurring_bills FOR DELETE
  TO anon, authenticated USING (session_id LIKE 'demo_%' OR auth.uid()::text = session_id);
