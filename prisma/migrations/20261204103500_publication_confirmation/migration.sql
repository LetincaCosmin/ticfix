BEGIN;
ALTER TABLE "User" ADD COLUMN "emailConfirmedAt" TIMESTAMPTZ(3);
UPDATE public."User" u SET "emailConfirmedAt"=a.email_confirmed_at FROM auth.users a WHERE a.id=u."authId" AND a.email_confirmed_at IS NOT NULL AND lower(a.email)=lower(u.email);
COMMIT;
