-- Pagina Numeri: una tag è completa anche con la sola frase sotto il nome (stessa regola di lib/email.js → partiMancanti).
-- Cambia solo il conteggio 'tag_complete': nessun dato viene toccato, i permessi della funzione restano quelli di prima.
create or replace function public.numeri_lancio(p_giorni integer default 30)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with dal as (select ((now() at time zone 'Europe/Rome')::date - greatest(1, least(p_giorni, 366))) as d)
  select jsonb_build_object(
    'eventi', coalesce((select jsonb_agg(jsonb_build_object('giorno', c.giorno, 'evento', c.evento, 'conteggio', c.conteggio) order by c.giorno)
                          from public.contatori c, dal where c.giorno > dal.d), '[]'::jsonb),
    'account', coalesce((select jsonb_agg(jsonb_build_object('giorno', g, 'conteggio', n) order by g) from (
                          select (u.created_at at time zone 'Europe/Rome')::date g, count(*) n from auth.users u, dal
                           where u.email_confirmed_at is not null and (u.created_at at time zone 'Europe/Rome')::date > dal.d group by 1) x), '[]'::jsonb),
    'prenotazioni', coalesce((select jsonb_agg(jsonb_build_object('giorno', g, 'conteggio', n) order by g) from (
                          select (t.created_at at time zone 'Europe/Rome')::date g, count(*) n from public.tags t, dal
                           where (t.created_at at time zone 'Europe/Rome')::date > dal.d group by 1) x), '[]'::jsonb),
    'attivazioni', coalesce((select jsonb_agg(jsonb_build_object('giorno', g, 'conteggio', n) order by g) from (
                          select t.data_inizio g, count(*) n from public.tags t, dal
                           where t.stato = 'attivo' and t.data_inizio > dal.d group by 1) x), '[]'::jsonb),
    'totali', jsonb_build_object(
      'account', (select count(*) from auth.users u where u.email_confirmed_at is not null),
      'account_attivi_7_giorni', (select count(*) from auth.users u where u.last_sign_in_at > now() - interval '7 days'),
      'tag_attive', (select count(*) from public.tags t where t.stato = 'attivo'),
      'tag_complete', (select count(*) from public.tags t where t.stato = 'attivo'
                         and coalesce(t.avatar_url, '') <> '' and (coalesce(t.bio, '') <> '' or coalesce(t.sottotitolo, '') <> '')
                         and (coalesce(t.email, '') <> '' or coalesce(t.modulo_vcf, '') like '%"telefono1":"_%' or coalesce(t.config_canali, '[]') <> '[]')),
      'tag_con_quickgift', (select count(*) from public.tags t where t.stato = 'attivo'
                         and coalesce(t.quickpass_premio_a, '') <> '' and coalesce(t.quickpass_premio_b, '') <> '')
    )
  );
$$;
