# Odyra: sede 3D (branch di sviluppo)

Branch separato da `main` per costruire la nuova esperienza: la sede virtuale 3D di Odyra.
La produzione (`main`) non si tocca fino al passaggio finale, in cui si conservano indirizzi,
redirect 301, sitemap, `llms.txt`, dati strutturati e versioni Markdown del sito attuale.

## Fasi
0. Direzione artistica (personaggi, edificio, colori del marchio)
1. Prototipo tecnico con forme provvisorie (telecamera, navigazione, ascensore, prestazioni)
2. Personaggio
3. Vertical slice (esterno, reception, ascensore, una stanza, voce reale)
4. Comunicazione e contenuti
5. Resto dell'edificio
6. Passaggio in produzione

## Regole
- Gli elementi provvisori stanno in cartelle `provvisorio/` e sono dichiarati come tali.
- Ogni stanza ha anche una pagina HTML con il testo leggibile senza 3D.
- Colori del marchio: blu notte `#071A3A`, ciano `#5CCBF0` (vedi `static/odyra.css` su `main`).

## Fase 1: prototipo a scatole grigie

    npm install
    npm run dev          # sviluppo
    npm run build        # controllo tipi + build in dist/
    npm test             # test nel browser (Playwright)

- Indirizzi: `/`, `/reception/`, `/tecnologia/`, `/experience/`. Ogni pagina ha il suo testo in HTML.
- Parametri utili: `?misure` (pannello fps, draw call, triangoli; tasto **m**), `?continuo` (rende ogni fotogramma, per misurare),
  `?qualita=high|medium|low`, `?lento=3000` (simula un piano che carica piano), `?senza3d` (pagina normale).
- **Esc** o il pulsante *Salta* portano subito a destinazione.
- Struttura: `src/config/stanze.ts` (stanze e punti della telecamera), `src/camera/regista.ts` (percorsi e ascensore),
  `src/core/` (motore, profili grafici, animazioni), `src/nav/router.ts` (indirizzi e cronologia), `src/mondo/` (scena;
  tutto ciò che sta in `provvisorio/` verrà sostituito dai modelli definitivi).
