-- Revoke the implicit EXECUTE grant that PUBLIC holds on has_role, so anon
-- can no longer call it via /rest/v1/rpc/has_role. Authenticated + service_role
-- keep explicit grants.
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;