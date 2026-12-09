begin;

alter function public.record_cash_payment(uuid, bigint, public.payment_kind, uuid, text)
  set search_path = 'pg_catalog, extensions';

alter function public.record_pre_need_cash_payment(uuid, bigint, public.payment_kind, uuid, text)
  set search_path = 'pg_catalog, extensions';

commit;
