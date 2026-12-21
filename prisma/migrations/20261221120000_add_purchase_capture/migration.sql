-- AlterTable
ALTER TABLE "users" ADD COLUMN "capture_key_hash" TEXT,
ADD COLUMN "last_capture_at" TIMESTAMP(3),
ADD COLUMN "time_zone" TEXT;

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN "capturedAt" TIMESTAMP(3),
ADD COLUMN "needsReview" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "storeKey" TEXT,
ADD COLUMN "storeName" TEXT;

-- CreateTable
CREATE TABLE "stores" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "userId" INTEGER NOT NULL,
    "categoryId" INTEGER,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stores_userId_key_key" ON "stores"("userId", "key");

-- CreateIndex
CREATE INDEX "transactions_userId_storeKey_idx" ON "transactions"("userId", "storeKey");

-- CreateIndex
CREATE UNIQUE INDEX "users_capture_key_hash_key" ON "users"("capture_key_hash");

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Supabase exposes every table without row level security through its public API
ALTER TABLE "stores" ENABLE ROW LEVEL SECURITY;
