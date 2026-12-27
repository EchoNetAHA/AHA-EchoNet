-- AHA Notes: catalog-only prerequisite audit, ONLY for separate AHA Staging
-- project sstuzwppsheivczyqrim. Do not run in production or another project.
-- Returns fixed check names and PASS/BLOCK, never queries application data.
-- A green catalog check is not authorization, migration, or real-user isolation proof.
BEGIN READ ONLY;
SET LOCAL search_path = pg_catalog;

WITH role_info AS (
  SELECT to_regrole('authenticated')::oid AS auth_role,
         to_regrole('anon')::oid AS anon_role,
         (SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
           WHERE n.nspname='auth' AND p.proname='uid' AND p.pronargs=0
             AND p.prorettype=to_regtype('uuid')::oid AND p.prokind='f') AS auth_uid,
         (SELECT n.oid FROM pg_namespace n WHERE n.nspname='auth') AS auth_schema
),
expected_tables(table_name,owner_column) AS (
 VALUES ('aha_profiles','id'),('aha_notes','profile_id')
),
legacy AS (
 SELECT e.*,c.oid,c.relrowsecurity
 FROM expected_tables e
 LEFT JOIN pg_namespace n ON n.nspname='public'
 LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=e.table_name AND c.relkind IN ('r','p')
),
expected_columns(table_name,column_name,type_name) AS (
 VALUES ('aha_profiles','id','uuid'),
 ('aha_notes','id','text'),('aha_notes','profile_id','uuid'),
 ('aha_notes','title','text'),('aha_notes','text','text'),
 ('aha_notes','tags','jsonb'),('aha_notes','created_at','timestamp with time zone'),
 ('aha_notes','updated_at','timestamp with time zone'),('aha_notes','deleted_at','timestamp with time zone'),
 ('aha_notes','last_source_event_id','text')
),
column_checks AS (
 SELECT e.table_name,e.column_name,
        coalesce(a.atttypid=to_regtype(e.type_name)::oid,false) AS matches
 FROM expected_columns e
 JOIN legacy l USING(table_name)
 LEFT JOIN pg_attribute a ON a.attrelid=l.oid AND a.attname=e.column_name
    AND a.attnum>0 AND NOT a.attisdropped
),
primary_key_checks AS (
 SELECT l.table_name,EXISTS(
   SELECT 1 FROM pg_constraint k
   JOIN pg_attribute a ON a.attrelid=l.oid AND a.attname='id'
      AND a.attnum>0 AND NOT a.attisdropped
   WHERE k.conrelid=l.oid AND k.contype='p' AND k.conkey=ARRAY[a.attnum]
 ) AS matches
 FROM legacy l
),
legacy_access AS (
 SELECT l.table_name,
   CASE WHEN l.oid IS NOT NULL AND r.auth_role IS NOT NULL
     THEN has_table_privilege(r.auth_role,l.oid,'SELECT')
     ELSE false END AS authenticated_select,
   CASE WHEN l.oid IS NOT NULL AND r.anon_role IS NOT NULL
     THEN NOT (has_table_privilege(r.anon_role,l.oid,'SELECT')
               OR has_any_column_privilege(r.anon_role,l.oid,'SELECT'))
     ELSE false END AS no_anon_select
 FROM legacy l CROSS JOIN role_info r
),
legacy_policy AS (
 SELECT l.table_name,
   count(p.policyname) FILTER(WHERE p.cmd IN ('SELECT','ALL'))=1
   AND coalesce(bool_or(
     p.cmd='SELECT' AND p.permissive='PERMISSIVE'
     AND p.roles=ARRAY['authenticated']::name[]
     AND lower(regexp_replace(coalesce(p.qual,''),'[[:space:]()]','','g')) IN (
       l.owner_column||'=auth.uid',
       l.owner_column||'=selectauth.uid',
       l.owner_column||'=selectauth.uidasuid'
     )
   ),false) AS exact_owner_select,
   NOT coalesce(bool_or('public'=ANY(p.roles) OR 'anon'=ANY(p.roles)),false) AS no_public_policy
 FROM legacy l LEFT JOIN pg_policies p ON p.schemaname='public' AND p.tablename=l.table_name
 GROUP BY l.table_name,l.owner_column
),
checks(check_name,ok) AS (
 SELECT 'required_roles_and_auth',CASE WHEN auth_role IS NOT NULL AND anon_role IS NOT NULL AND auth_uid IS NOT NULL AND auth_schema IS NOT NULL THEN has_schema_privilege(auth_role,auth_schema,'USAGE') AND has_function_privilege(auth_role,auth_uid,'EXECUTE') ELSE false END FROM role_info
 UNION ALL SELECT 'legacy_tables',bool_and(oid IS NOT NULL) FROM legacy
 UNION ALL SELECT 'legacy_column_contract',bool_and(matches) FROM column_checks
 UNION ALL SELECT 'legacy_primary_keys',bool_and(matches) FROM primary_key_checks
 UNION ALL SELECT 'legacy_profile_reference',EXISTS(
   SELECT 1 FROM legacy n,legacy p
   JOIN pg_attribute pa ON pa.attrelid=p.oid AND pa.attname='id' AND NOT pa.attisdropped
   JOIN pg_constraint k ON k.confrelid=p.oid AND k.contype='f'
    AND k.confkey=ARRAY[pa.attnum]
   JOIN pg_attribute na ON na.attrelid=k.conrelid AND na.attname='profile_id' AND NOT na.attisdropped
    AND k.conkey=ARRAY[na.attnum]
   WHERE n.table_name='aha_notes' AND p.table_name='aha_profiles' AND k.conrelid=n.oid
 )
 UNION ALL SELECT 'legacy_rls',bool_and(coalesce(relrowsecurity,false)) FROM legacy
 UNION ALL SELECT 'legacy_authenticated_select',bool_and(authenticated_select) FROM legacy_access
 UNION ALL SELECT 'legacy_no_anon_select',bool_and(no_anon_select) FROM legacy_access
 UNION ALL SELECT 'legacy_select_owner_policy',bool_and(exact_owner_select) FROM legacy_policy
 UNION ALL SELECT 'legacy_no_public_policy',bool_and(no_public_policy) FROM legacy_policy
 UNION ALL SELECT 'new_notebook_objects_absent',
   NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
     WHERE n.nspname='public' AND c.relname IN ('aha_notebook_workspaces_v1','aha_notebook_workspace_revisions_v1'))
   AND NOT EXISTS (SELECT 1 FROM pg_namespace n WHERE n.nspname='aha_notebook_internal')
)
SELECT check_name,CASE WHEN ok THEN 'PASS' ELSE 'BLOCK' END AS audit_status FROM checks
UNION ALL
SELECT 'overall', CASE WHEN bool_and(coalesce(ok,false)) THEN 'READY_FOR_SEPARATE_REVIEW' ELSE 'BLOCKED' END
FROM checks
ORDER BY check_name;

COMMIT;
