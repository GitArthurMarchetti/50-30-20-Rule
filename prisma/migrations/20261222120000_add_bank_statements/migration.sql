-- CreateTable
CREATE TABLE "bank_statements" (
    "id" SERIAL NOT NULL,
    "account" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "movements" TEXT NOT NULL,
    "balance" DECIMAL(10,2),
    "userId" INTEGER NOT NULL,

    CONSTRAINT "bank_statements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_entries" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "isIncoming" BOOLEAN NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "isPending" BOOLEAN NOT NULL DEFAULT true,
    "statementId" INTEGER NOT NULL,
    "transactionId" INTEGER,
    "userId" INTEGER NOT NULL,

    CONSTRAINT "bank_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bank_statements_userId_account_receivedAt_key" ON "bank_statements"("userId", "account", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "bank_entries_transactionId_key" ON "bank_entries"("transactionId");

-- CreateIndex
CREATE INDEX "bank_entries_userId_isPending_idx" ON "bank_entries"("userId", "isPending");

-- AddForeignKey
ALTER TABLE "bank_statements" ADD CONSTRAINT "bank_statements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_statementId_fkey" FOREIGN KEY ("statementId") REFERENCES "bank_statements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_entries" ADD CONSTRAINT "bank_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Supabase exposes every table without row level security through its public API
ALTER TABLE "bank_statements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "bank_entries" ENABLE ROW LEVEL SECURITY;
