BEGIN;
ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public._prisma_migrations FROM PUBLIC,anon,authenticated;
-- Inspection found residual TRUNCATE/REFERENCES/TRIGGER defaults on the Prisma
-- tracking table. Prevent these defaults leaking onto later application tables.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon,authenticated;
-- Optional server-only group, never granted to anon/authenticated. A separately
-- provisioned login can inherit it; the current user's URLs are left untouched.
CREATE ROLE ticfix_app NOLOGIN NOINHERIT NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO ticfix_app;
DO $$ DECLARE t text; BEGIN
 FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('_prisma_migrations','LocalSession') LOOP
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO ticfix_app',t);
  EXECUTE format('CREATE POLICY ticfix_server ON public.%I FOR ALL TO ticfix_app USING (true) WITH CHECK (true)',t);
 END LOOP;
END $$;
REVOKE UPDATE,DELETE ON public."AuditLog" FROM ticfix_app;
REVOKE UPDATE,DELETE ON public."UserRole" FROM ticfix_app;
REVOKE INSERT,UPDATE,DELETE ON public."Invoice",public."InvoiceLine" FROM ticfix_app;
COMMIT;
