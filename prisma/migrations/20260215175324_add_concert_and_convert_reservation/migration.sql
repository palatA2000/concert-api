-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('RESERVE', 'CANCELLED');

-- CreateTable
CREATE TABLE "concerts" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "total_seats" INTEGER NOT NULL,
    "available_seats" INTEGER NOT NULL,
    "is_delete" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "concerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concert_reserve_transactions" (
    "id" SERIAL NOT NULL,
    "concert_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'RESERVE',
    "reserved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "concert_reserve_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "concert_reserve_transactions_concert_id_status_idx" ON "concert_reserve_transactions"("concert_id", "status");

-- CreateIndex
CREATE INDEX "concert_reserve_transactions_user_id_status_idx" ON "concert_reserve_transactions"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "concert_reserve_transactions_concert_id_user_id_key" ON "concert_reserve_transactions"("concert_id", "user_id");

-- AddForeignKey
ALTER TABLE "concert_reserve_transactions" ADD CONSTRAINT "concert_reserve_transactions_concert_id_fkey" FOREIGN KEY ("concert_id") REFERENCES "concerts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concert_reserve_transactions" ADD CONSTRAINT "concert_reserve_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
