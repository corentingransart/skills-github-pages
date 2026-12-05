-- Alerte du Security Advisor Supabase : les fonctions SECURITY DEFINER de trigger
-- étaient appelables via /rest/v1/rpc par anon et authenticated.
-- Les triggers continuent de fonctionner : le droit EXECUTE n'est vérifié qu'à la création du trigger.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.tasks_after_insert() from public, anon, authenticated;
revoke execute on function public.tasks_before_update() from public, anon, authenticated;
