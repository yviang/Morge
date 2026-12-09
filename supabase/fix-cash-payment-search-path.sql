begin;

create extension if not exists pgcrypto with schema extensions;

alter function public.record_cash_payment(uuid, bigint, public.payment_kind, uuid, text)
  set search_path = 'public, extensions, pg_catalog';

alter function public.record_pre_need_cash_payment(uuid, bigint, public.payment_kind, uuid, text)
  set search_path = 'public, extensions, pg_catalog';

commit;
