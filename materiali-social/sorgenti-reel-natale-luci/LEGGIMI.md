# Reel di Natale «L'albero che si accende» (24/12/2026)

Sfondo nero, albero di luci oro e smeraldo: a ogni dedica si accende una parte delle luci, su «Buon Natale» si accende la stella.
Testo approvato dal titolare il 24/12/2026. 44 secondi, 30 fps, 1080×1920.

- over.html: disegno (canvas) e testi; tempi delle frasi nell'elenco FR, stella a STAR.
- rendi.mjs: fotogrammi con Playwright (`node rendi.mjs - 0/4` … `3/4` in parallelo).
- audio.py: pianoforte, pad e campanelle sintetizzati (musica.wav).
- Montaggio: `ffmpeg -framerate 30 -i o/%04d.jpg -i musica.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart`.
- Font: Cormorant Garamond corsivo e Inter (copiare corm-500i.woff2, corm-600i.woff2, inter-latin.woff2 accanto a over.html).
- over45.html / rendi45.mjs: stessa animazione in 4:5 (1080×1350) per Facebook e LinkedIn.
- overst.html / rendist.mjs: versione per le Storie (9:16 con albero e testi fuori dalle zone coperte da barra in alto e risposta in basso).
