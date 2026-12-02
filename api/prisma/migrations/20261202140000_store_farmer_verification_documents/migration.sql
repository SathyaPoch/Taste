ALTER TABLE "FarmerVerification"
ALTER COLUMN "documents" TYPE JSONB USING to_jsonb("documents");
