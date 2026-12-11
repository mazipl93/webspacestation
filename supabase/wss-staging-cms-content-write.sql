-- The application authorizes each staff request before using this Worker binding.
BEGIN;

GRANT INSERT (
  id, slug, title, subtitle, excerpt, "socialCardTitle", "socialCardHook",
  content, "contextNote", "coverImage", "coverImageCredit", "authorByline",
  "bylineUserId", status, featured, "heroPosition", "weekTopicPosition",
  "weekTopic", score, "readingTime", tags, source, "originalUrl", "categoryId",
  "authorId", "contentOrigin", "contentKind", "publishedAt", "publishAt", "createdAt", "updatedAt"
) ON public.articles TO wss_staging_cms;

GRANT UPDATE (
  slug, "previousSlug", title, subtitle, excerpt, "socialCardTitle", "socialCardHook",
  content, "contextNote", "coverImage", "coverImageCredit", "authorByline",
  "bylineUserId", status, featured, "heroPosition", "weekTopicPosition",
  "weekTopic", score, "readingTime", tags, source, "originalUrl", "categoryId",
  "contentKind", "publishedAt", "publishAt", "updatedAt"
) ON public.articles TO wss_staging_cms;

CREATE POLICY wss_cms_insert_editorial ON public.articles
  FOR INSERT TO wss_staging_cms
  WITH CHECK ("contentOrigin" = 'EDITORIAL' AND status = 'DRAFT');

CREATE POLICY wss_cms_update_editorial ON public.articles
  FOR UPDATE TO wss_staging_cms
  USING ("contentOrigin" <> 'RSS')
  WITH CHECK ("contentOrigin" <> 'RSS');

GRANT INSERT (id, slug, "catalogueKey", category, name, status, version, "updatedAt")
  ON public.atlas_entries TO wss_staging_cms;
GRANT UPDATE ("catalogueKey", name, status, version, "updatedAt", "publishedRevisionId")
  ON public.atlas_entries TO wss_staging_cms;
GRANT INSERT (id, "entryId", number, "editorId", operation, name, "searchText", content, "createdAt")
  ON public.atlas_revisions TO wss_staging_cms;
GRANT SELECT, INSERT ON public.atlas_measurements TO wss_staging_cms;

CREATE POLICY wss_cms_insert_atlas_entries ON public.atlas_entries
  FOR INSERT TO wss_staging_cms
  WITH CHECK (status IN ('DRAFT', 'REVIEW') AND version = 1 AND "publishedRevisionId" IS NULL);
CREATE POLICY wss_cms_update_atlas_entries ON public.atlas_entries
  FOR UPDATE TO wss_staging_cms USING (true)
  WITH CHECK (status <> 'PUBLISHED' OR "publishedRevisionId" IS NOT NULL);
CREATE POLICY wss_cms_insert_atlas_revisions ON public.atlas_revisions
  FOR INSERT TO wss_staging_cms WITH CHECK (true);
CREATE POLICY wss_cms_read_atlas_measurements ON public.atlas_measurements
  FOR SELECT TO wss_staging_cms USING (true);
CREATE POLICY wss_cms_insert_atlas_measurements ON public.atlas_measurements
  FOR INSERT TO wss_staging_cms WITH CHECK (true);

-- The live revision remains visible while an editor prepares a new revision.
ALTER POLICY wss_staging_atlas_published_entries ON public.atlas_entries
  USING ("publishedRevisionId" IS NOT NULL);

COMMIT;
