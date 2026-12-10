-- Pagamenti (IBAN da copiare, link PayPal / Satispay / Revolut) e Listino prezzi (10/12/2026).
-- Testo JSON come gallery_data; li scrive api/update-profile.js (lib/pagamenti.js). Piano PREMIUM e GOLD.
alter table public.tags add column if not exists pagamenti_data text;
alter table public.tags add column if not exists listino_data text;
