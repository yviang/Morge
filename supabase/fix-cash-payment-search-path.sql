begin;

create extension if not exists pgcrypto with schema extensions;

grant usage on schema extensions to authenticated, service_role;

create or replace function public.gen_random_bytes(integer)
returns bytea
language sql
volatile
strict
as $function$
  select extensions.gen_random_bytes($1)
$function$;

grant execute on function public.gen_random_bytes(integer) to authenticated, service_role;

alter function public.record_cash_payment(uuid, bigint, public.payment_kind, uuid, text)
  set search_path = 'public, extensions, pg_catalog';

alter function public.record_pre_need_cash_payment(uuid, bigint, public.payment_kind, uuid, text)
  set search_path = 'public, extensions, pg_catalog';

commit;
