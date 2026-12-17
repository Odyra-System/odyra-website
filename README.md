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
