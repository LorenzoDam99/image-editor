# Editor Immagini

Un editor di collage e conversione immagini completamente client-side, senza dipendenze esterne.

## Funzionalità

**Libreria immagini (pannello sinistro)**
- Caricamento tramite drag-and-drop o URL
- Badge formato, dimensioni e anteprime
- Conversione formato individuale (PNG / JPG / WEBP)

**Canvas / Editor collage (pannello centrale)**
- Aggiunta immagini dalla libreria con drag-and-drop
- Strumenti di trasformazione: sposta, ridimensiona, ruota
- Snap intelligente ai bordi e al centro del canvas
- Rilevamento collisioni con feedback visivo
- Modalità "Evita sovrapposizione"
- Layout rapidi: 2 colonne, 3 colonne, griglia, libero
- Gestione layer con tasti `[` / `]`

**Export e impostazioni (pannello destro)**
- Preset dimensioni: 1280×720, 1920×1080, 1080×1080, 1080×1920 + personalizzato
- Esportazione collage in PNG, JPG o WEBP
- Controllo qualità per JPG e WEBP
- Inspector di selezione con valori numerici editabili

## Scorciatoie da tastiera

| Tasto | Azione |
|-------|--------|
| Frecce | Sposta selezione di 1px |
| Shift + Frecce | Sposta selezione di 10px |
| `[` / `]` | Porta avanti / indietro il layer |
| Shift + trascina | Ridimensionamento libero (senza proporzioni) |
| Shift + ruota | Snap a 15° |
| Canc | Rimuove elemento selezionato |

## Utilizzo

Nessuna installazione richiesta. Apri `Editor Immagini.html` direttamente nel browser.

## Stack tecnologico

- HTML5, CSS3, JavaScript vanilla (ES6+)
- Canvas API, File API, Drag & Drop API
- Font: IBM Plex Sans / IBM Plex Mono (Google Fonts)
- Nessun framework, nessun bundler

## Browser supportati

Chrome, Firefox, Edge, Safari — versioni recenti.
