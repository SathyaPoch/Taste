CREATE TYPE "FarmerVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'FLAGGED');

CREATE TABLE "FarmerVerification" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "lastName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254),
    "businessName" VARCHAR(150) NOT NULL,
    "farmLocation" VARCHAR(200) NOT NULL,
    "documents" TEXT[] NOT NULL,
    "comments" VARCHAR(500),
    "status" "FarmerVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmerVerification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FarmerVerification_userId_key" ON "FarmerVerification"("userId");
CREATE INDEX "FarmerVerification_status_submittedAt_idx" ON "FarmerVerification"("status", "submittedAt");

ALTER TABLE "FarmerVerification"
ADD CONSTRAINT "FarmerVerification_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
