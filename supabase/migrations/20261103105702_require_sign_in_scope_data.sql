/*
# Require sign-in and scope all KahaTrack data to each account

1. Summary
- The app now requires every user to sign in before seeing any data.
- Each user only sees and changes rows whose session_id matches their own account ID.

2. Modified tables
- transactions, inventory, customers, recurring_bills: anonymous access removed.

3. Security changes
- Removed the old policies that let anonymous visitors read and write any "demo_" session.
- Revoked all table access from the anonymous role.
- Granted read and write access to the signed-in role only.
- New policies per table (SELECT, INSERT, UPDATE, DELETE) require auth.uid() to match session_id.

4. Important notes
- Rows created before this change under "demo_" session IDs are kept, but are no longer visible to any account.
- No data is deleted or altered.
*/

DROP POLICY IF EXISTS "select_own_session_txns" ON transactions;
DROP POLICY IF EXISTS "insert_own_session_txns" ON transactions;
DROP POLICY IF EXISTS "update_own_session_txns" ON transactions;
DROP POLICY IF EXISTS "delete_own_session_txns" ON transactions;
DROP POLICY IF EXISTS "select_own_session_inv" ON inventory;
DROP POLICY IF EXISTS "insert_own_session_inv" ON inventory;
DROP POLICY IF EXISTS "update_own_session_inv" ON inventory;
DROP POLICY IF EXISTS "delete_own_session_inv" ON inventory;
DROP POLICY IF EXISTS "select_own_session_cust" ON customers;
DROP POLICY IF EXISTS "insert_own_session_cust" ON customers;
DROP POLICY IF EXISTS "update_own_session_cust" ON customers;
DROP POLICY IF EXISTS "delete_own_session_cust" ON customers;
DROP POLICY IF EXISTS "select_own_session_bills" ON recurring_bills;
DROP POLICY IF EXISTS "insert_own_session_bills" ON recurring_bills;
DROP POLICY IF EXISTS "update_own_session_bills" ON recurring_bills;
DROP POLICY IF EXISTS "delete_own_session_bills" ON recurring_bills;

REVOKE ALL ON transactions, inventory, customers, recurring_bills FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions, inventory, customers, recurring_bills TO authenticated;

DROP POLICY IF EXISTS "owner_select_txns" ON transactions;
CREATE POLICY "owner_select_txns" ON transactions FOR SELECT
  TO authenticated USING (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_insert_txns" ON transactions;
CREATE POLICY "owner_insert_txns" ON transactions FOR INSERT
  TO authenticated WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_update_txns" ON transactions;
CREATE POLICY "owner_update_txns" ON transactions FOR UPDATE
  TO authenticated USING (auth.uid()::text = session_id) WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_delete_txns" ON transactions;
CREATE POLICY "owner_delete_txns" ON transactions FOR DELETE
  TO authenticated USING (auth.uid()::text = session_id);

DROP POLICY IF EXISTS "owner_select_inv" ON inventory;
CREATE POLICY "owner_select_inv" ON inventory FOR SELECT
  TO authenticated USING (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_insert_inv" ON inventory;
CREATE POLICY "owner_insert_inv" ON inventory FOR INSERT
  TO authenticated WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_update_inv" ON inventory;
CREATE POLICY "owner_update_inv" ON inventory FOR UPDATE
  TO authenticated USING (auth.uid()::text = session_id) WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_delete_inv" ON inventory;
CREATE POLICY "owner_delete_inv" ON inventory FOR DELETE
  TO authenticated USING (auth.uid()::text = session_id);

DROP POLICY IF EXISTS "owner_select_cust" ON customers;
CREATE POLICY "owner_select_cust" ON customers FOR SELECT
  TO authenticated USING (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_insert_cust" ON customers;
CREATE POLICY "owner_insert_cust" ON customers FOR INSERT
  TO authenticated WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_update_cust" ON customers;
CREATE POLICY "owner_update_cust" ON customers FOR UPDATE
  TO authenticated USING (auth.uid()::text = session_id) WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_delete_cust" ON customers;
CREATE POLICY "owner_delete_cust" ON customers FOR DELETE
  TO authenticated USING (auth.uid()::text = session_id);

DROP POLICY IF EXISTS "owner_select_bills" ON recurring_bills;
CREATE POLICY "owner_select_bills" ON recurring_bills FOR SELECT
  TO authenticated USING (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_insert_bills" ON recurring_bills;
CREATE POLICY "owner_insert_bills" ON recurring_bills FOR INSERT
  TO authenticated WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_update_bills" ON recurring_bills;
CREATE POLICY "owner_update_bills" ON recurring_bills FOR UPDATE
  TO authenticated USING (auth.uid()::text = session_id) WITH CHECK (auth.uid()::text = session_id);
DROP POLICY IF EXISTS "owner_delete_bills" ON recurring_bills;
CREATE POLICY "owner_delete_bills" ON recurring_bills FOR DELETE
  TO authenticated USING (auth.uid()::text = session_id);
