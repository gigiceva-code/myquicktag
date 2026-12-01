-- ============================================================
-- TOCCO DELLE FESTE (01/12/2026): sfondo festivo scelto dal titolare (feste.js)
-- ============================================================
-- Valori: 'nessuno' oppure il nome del tema ('broccato', 'filigrana', 'notte'; in futuro quelli di Capodanno ed Epifania).
-- Il server accetta solo i valori previsti (api/update-profile.js); la tag lo mostra solo nel periodo giusto.
alter table public.tags add column if not exists tocco_feste text
  check (tocco_feste is null or tocco_feste ~ '^[a-z]{1,20}$');
