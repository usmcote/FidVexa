-- =============================================================================
-- FidVexa — private Storage bucket for customer-submitted media
-- Media (photos/videos texted by customers) is stored privately. The owner app
-- never reads the bucket directly; the server mints short-lived signed URLs with
-- the service-role key. No public/anon access policies are granted on purpose.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('lead-media', 'lead-media', false)
on conflict (id) do nothing;

-- No SELECT/INSERT policies for the anon/authenticated roles: access to this
-- bucket is exclusively server-side via the service role (which bypasses RLS)
-- and exposed to owners only through signed URLs.
