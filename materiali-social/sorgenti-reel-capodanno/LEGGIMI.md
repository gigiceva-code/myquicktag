# Reel di Capodanno «Di' solo il tuo nome» (28/12/2026)

22 secondi, 30 fps, 1080×1920. Gli ultimi 15 secondi dell'anno si accendono attorno alle frasi; a mezzanotte compare la tag
@myquicktag con lo stile festivo «Mezzanotte». Testo approvato dal titolare (tranne «Prenota il tuo, prima di un altro.», aggiunta da Claude).

- tag.mjs: registra la tag vera dal finto server (180 fotogrammi in `tag/`), a partire dalla mezzanotte. I percorsi sono di quella sessione.
- video.html: disegno e testi, tempi in `FR`, `MEZ`, `FINE`. rendi.mjs: fotogrammi in `o/` (`node rendi.mjs 1,5` per le prove).
- audio.py: musica sintetizzata (musica.wav). Font: `inter-latin.woff2` accanto a video.html.
- Montaggio: ffmpeg libx264 crf 17, aac 192k, `+faststart`.
