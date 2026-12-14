-- 0002_grants.sql: explicit API permissions (row-level security still applies)
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

grant select on public.categories, public.products, public.product_images,
  public.product_variants, public.delivery_zones, public.store_settings to anon;

grant insert on public.newsletter_subscribers to anon;
