-- The same migration can be applied on Supabase before Prisma deploys the app.
DO $atlas_cms$
BEGIN
  IF to_regclass('public.atlas_entries') IS NOT NULL THEN
    IF to_regclass('public.atlas_revisions') IS NULL
      OR to_regclass('public.atlas_measurements') IS NULL
      OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'media' AND column_name = 'objectKey'
      )
    THEN
      RAISE EXCEPTION 'Atlas CMS schema is only partially present';
    END IF;
    RETURN;
  END IF;

  -- CreateEnum
  CREATE TYPE "AtlasStatus" AS ENUM ('DRAFT', 'REVIEW', 'PUBLISHED');

  -- CreateTable
  CREATE TABLE "atlas_entries" (
      "id" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "catalogueKey" TEXT,
      "category" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "status" "AtlasStatus" NOT NULL DEFAULT 'DRAFT',
      "version" INTEGER NOT NULL DEFAULT 1,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      "publishedRevisionId" TEXT,

      CONSTRAINT "atlas_entries_pkey" PRIMARY KEY ("id")
  );

  -- CreateTable
  CREATE TABLE "atlas_revisions" (
      "id" TEXT NOT NULL,
      "entryId" TEXT NOT NULL,
      "number" INTEGER NOT NULL,
      "editorId" TEXT NOT NULL,
      "operation" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "searchText" TEXT NOT NULL,
      "content" JSONB NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "atlas_revisions_pkey" PRIMARY KEY ("id")
  );

  -- CreateTable
  CREATE TABLE "atlas_measurements" (
      "id" TEXT NOT NULL,
      "revisionId" TEXT NOT NULL,
      "parameter" TEXT NOT NULL,
      "value" DOUBLE PRECISION,
      "unit" TEXT,
      "uncertaintyLow" DOUBLE PRECISION,
      "uncertaintyHigh" DOUBLE PRECISION,
      "sourceUrl" TEXT,
      "qualification" TEXT,

      CONSTRAINT "atlas_measurements_pkey" PRIMARY KEY ("id")
  );

  -- CreateIndex
  CREATE UNIQUE INDEX "atlas_entries_slug_key" ON "atlas_entries"("slug");

  -- CreateIndex
  CREATE UNIQUE INDEX "atlas_entries_catalogueKey_key" ON "atlas_entries"("catalogueKey");

  -- CreateIndex
  CREATE UNIQUE INDEX "atlas_entries_publishedRevisionId_key" ON "atlas_entries"("publishedRevisionId");

  -- CreateIndex
  CREATE INDEX "atlas_entries_status_updatedAt_idx" ON "atlas_entries"("status", "updatedAt");

  -- CreateIndex
  CREATE UNIQUE INDEX "atlas_revisions_entryId_number_key" ON "atlas_revisions"("entryId", "number");

  -- CreateIndex
  CREATE INDEX "atlas_measurements_revisionId_parameter_idx" ON "atlas_measurements"("revisionId", "parameter");

  -- CreateIndex
  CREATE INDEX "atlas_measurements_parameter_unit_value_idx" ON "atlas_measurements"("parameter", "unit", "value");

  -- AddForeignKey
  ALTER TABLE "atlas_entries" ADD CONSTRAINT "atlas_entries_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "atlas_revisions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

  -- AddForeignKey
  ALTER TABLE "atlas_revisions" ADD CONSTRAINT "atlas_revisions_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "atlas_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

  -- AddForeignKey
  ALTER TABLE "atlas_measurements" ADD CONSTRAINT "atlas_measurements_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "atlas_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


  -- Atlas tables are accessed by the server, not directly by Supabase client roles.
  ALTER TABLE "atlas_entries" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "atlas_revisions" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "atlas_measurements" ENABLE ROW LEVEL SECURITY;

  ALTER TABLE "atlas_measurements" ADD CONSTRAINT "atlas_measurement_requires_source"
    CHECK ("value" IS NULL OR (NULLIF(trim("unit"), '') IS NOT NULL AND NULLIF(trim("sourceUrl"), '') IS NOT NULL)),
    ADD CONSTRAINT "atlas_measurement_uncertainty_nonnegative"
    CHECK (("uncertaintyLow" IS NULL OR "uncertaintyLow" >= 0)
       AND ("uncertaintyHigh" IS NULL OR "uncertaintyHigh" >= 0));

  ALTER TABLE "media"
    ADD COLUMN "objectKey" TEXT,
    ADD COLUMN "width" INTEGER,
    ADD COLUMN "height" INTEGER,
    ADD COLUMN "caption" TEXT,
    ADD COLUMN "credit" TEXT,
    ADD COLUMN "license" TEXT,
    ADD COLUMN "sourceUrl" TEXT;
  CREATE UNIQUE INDEX "media_objectKey_key" ON "media"("objectKey");
END
$atlas_cms$;

REVOKE ALL ON public.atlas_entries, public.atlas_revisions, public.atlas_measurements
  FROM PUBLIC, anon, authenticated;
