-- ============================================================
-- GIAT PostgreSQL Row-Level Security (RLS) Policy Template
-- ============================================================
-- Apply manually in production using a superuser/owner role:
--   psql "$DATABASE_URL" -f prisma/rls.sql
--
-- Before querying through Prisma with a non-superuser role, set
-- per-transaction session context:
--   SET LOCAL app.user_id = '<authenticated_user_id>';
--   SET LOCAL app.user_role = 'USER' | 'ADMIN';
-- ============================================================

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Activity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Participant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TaskItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Expense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityMessage" ENABLE ROW LEVEL SECURITY;

-- User: users can only read/update their own profile (or ADMIN)
DROP POLICY IF EXISTS user_self_select ON "User";
CREATE POLICY user_self_select ON "User"
  FOR SELECT
  USING (
    id = current_setting('app.user_id', true)
    OR current_setting('app.user_role', true) = 'ADMIN'
  );

DROP POLICY IF EXISTS user_self_update ON "User";
CREATE POLICY user_self_update ON "User"
  FOR UPDATE
  USING (id = current_setting('app.user_id', true))
  WITH CHECK (id = current_setting('app.user_id', true));

-- Activity: public read; only host or ADMIN can update/delete
DROP POLICY IF EXISTS activity_public_read ON "Activity";
CREATE POLICY activity_public_read ON "Activity"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS activity_host_write ON "Activity";
CREATE POLICY activity_host_write ON "Activity"
  FOR UPDATE
  USING (
    "hostId" = current_setting('app.user_id', true)
    OR current_setting('app.user_role', true) = 'ADMIN'
  );

DROP POLICY IF EXISTS activity_host_delete ON "Activity";
CREATE POLICY activity_host_delete ON "Activity"
  FOR DELETE
  USING (
    "hostId" = current_setting('app.user_id', true)
    OR current_setting('app.user_role', true) = 'ADMIN'
  );

-- Participant: only activity host or ADMIN can modify/delete entries
DROP POLICY IF EXISTS participant_public_read ON "Participant";
CREATE POLICY participant_public_read ON "Participant"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS participant_host_manage ON "Participant";
CREATE POLICY participant_host_manage ON "Participant"
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM "Activity" a
      WHERE a.id = "Participant"."activityId"
        AND (
          a."hostId" = current_setting('app.user_id', true)
          OR current_setting('app.user_role', true) = 'ADMIN'
        )
    )
  );

-- Expense: public read for transparency; only host or ADMIN can insert/delete
DROP POLICY IF EXISTS expense_public_read ON "Expense";
CREATE POLICY expense_public_read ON "Expense"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS expense_host_manage ON "Expense";
CREATE POLICY expense_host_manage ON "Expense"
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM "Activity" a
      WHERE a.id = "Expense"."activityId"
        AND (
          a."hostId" = current_setting('app.user_id', true)
          OR current_setting('app.user_role', true) = 'ADMIN'
        )
    )
  );

-- TaskItem: public read; host/admin manage deletes
DROP POLICY IF EXISTS task_public_read ON "TaskItem";
CREATE POLICY task_public_read ON "TaskItem"
  FOR SELECT USING (true);

-- ActivityMessage: public read; host/admin can moderate deletes
DROP POLICY IF EXISTS message_public_read ON "ActivityMessage";
CREATE POLICY message_public_read ON "ActivityMessage"
  FOR SELECT USING (true);

DROP POLICY IF EXISTS message_host_delete ON "ActivityMessage";
CREATE POLICY message_host_delete ON "ActivityMessage"
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "Activity" a
      WHERE a.id = "ActivityMessage"."activityId"
        AND (
          a."hostId" = current_setting('app.user_id', true)
          OR current_setting('app.user_role', true) = 'ADMIN'
        )
    )
  );
