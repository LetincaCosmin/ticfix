-- CreateTable
CREATE TABLE "LocalSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LocalSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "LocalSession_tokenHash_key" ON "LocalSession"("tokenHash");

-- CreateIndex
CREATE INDEX "LocalSession_userId_idx" ON "LocalSession"("userId");

-- CreateIndex
CREATE INDEX "LocalSession_expiresAt_idx" ON "LocalSession"("expiresAt");
