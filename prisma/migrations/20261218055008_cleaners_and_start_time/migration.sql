-- Replace the old time windows with a start time. Existing visits keep their approximate start.
ALTER TABLE "Booking" ADD COLUMN "startTime" TEXT NOT NULL DEFAULT '08:00';
UPDATE "Booking" SET "startTime" = CASE
  WHEN "timeWindow" = 'afternoon' THEN '12:00'
  WHEN "timeWindow" = 'evening' THEN '15:00'
  ELSE '08:00'
END;
ALTER TABLE "Booking" DROP COLUMN "timeWindow";

-- CreateTable
CREATE TABLE "Cleaner" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cleaner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingCleaner" (
    "bookingId" TEXT NOT NULL,
    "cleanerId" TEXT NOT NULL,

    CONSTRAINT "BookingCleaner_pkey" PRIMARY KEY ("bookingId","cleanerId")
);

-- CreateIndex
CREATE INDEX "BookingCleaner_cleanerId_idx" ON "BookingCleaner"("cleanerId");

-- AddForeignKey
ALTER TABLE "BookingCleaner" ADD CONSTRAINT "BookingCleaner_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingCleaner" ADD CONSTRAINT "BookingCleaner_cleanerId_fkey" FOREIGN KEY ("cleanerId") REFERENCES "Cleaner"("id") ON DELETE CASCADE ON UPDATE CASCADE;
