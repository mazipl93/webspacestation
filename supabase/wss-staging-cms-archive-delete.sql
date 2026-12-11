BEGIN;

-- Database enforcement in addition to the ADMIN guard in the CMS.
GRANT DELETE ON public.articles TO wss_staging_cms;

CREATE POLICY wss_cms_delete_archived_editorial ON public.articles
  FOR DELETE TO wss_staging_cms
  USING (status = 'ARCHIVED' AND "contentOrigin" <> 'RSS');

COMMIT;
