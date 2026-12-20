# Reel «Ognuno ha qualcosa da condividere» (20/12/2026)

Primo Reel della campagna nuova. 19,5 s, 1080×1920, 30 fps. Niente voce; la musica la scelgono il titolare e Muse.

- `reel-ognuno-ha-qualcosa-con-clic-9x16.mp4`: un solo clic leggero quando il dito tocca ESPLORA TAG (9,4 s).
- `reel-ognuno-ha-qualcosa-senza-audio-9x16.mp4`: traccia muta, per metterci la musica.
- `copertina-reel-ognuno-ha-qualcosa-9x16.png`: fotogramma a 2,6 s (la frase d'apertura).

Versione 2 (20/12): telefono appoggiato su una superficie scura (tavolo.png, generata), ripreso dall alto, con ombra,
bordo metallico e riflesso; la camera si avvicina piano.

Lo schermo del telefono è la tag vera (tag.html del sito) con i dati pubblici di @myquicktag, vista da un visitatore
(niente GESTISCI), con la data fissata a gennaio (niente neve) e senza l'annuncio flash di Natale.

Come si rifà:
1. `node test/finto-supabase.mjs` (porta 8788); copiare `avatar-myquicktag.png` nella radice del progetto come
   `avatar-reel-tmp.png`, poi `node seed.mjs` e `node registra.mjs` (registrazione dell'apertura, cartella rec/).
2. `node rendi.mjs` (fotogrammi in o/), poi ffmpeg con libx264 crf 17 e aac 192k.
