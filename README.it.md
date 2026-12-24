# Editor Immagini

[English](README.md) · **Italiano**

Un editor di collage e convertitore di immagini che gira tutto nel browser. Disponi le foto su un canvas, esporta il risultato in PNG, JPG o WEBP, oppure converti singole immagini. I file non lasciano mai il tuo dispositivo.

**[Provalo online](https://lorenzodam99.github.io/image-editor/)**. Non hai foto a portata di mano? Clicca *Prova con un esempio*.

![Editor Immagini](docs/screenshot.jpg)

## Funzioni

- **Libreria**: aggiungi immagini trascinandole, scegliendole dal computer o da un URL, e converti ognuna in PNG, JPG o WEBP
- **Canvas**: sposta, ridimensiona e ruota le immagini, con aggancio a bordi e centri e una modalità che blocca le sovrapposizioni
- **Layout**: due colonne, tre colonne o griglia, mantenendo sempre le proporzioni originali
- **Dimensioni**: 16:9, Full HD, quadrato, verticale o personalizzate, più un biglietto A4 piegato con guide di piega e margini che non vengono esportate
- **Modifica precisa**: posizione, dimensione e rotazione si possono scrivere come numeri e i livelli si possono riordinare
- **Esportazione**: PNG, JPG o WEBP con qualità regolabile

Funziona con mouse, tastiera e tocco, su computer, tablet e telefono. L'interfaccia è disponibile in italiano e in inglese.

## Scorciatoie

| Tasti | Azione |
|---|---|
| Frecce | Sposta la selezione di 1 px (10 px con `Shift`) |
| Trascina un angolo | Ridimensiona mantenendo le proporzioni (`Shift` per farlo liberamente) |
| Trascina la maniglia rotonda | Ruota (`Shift` per scattare ogni 15°) |
| `PagSu` / `PagGiù`, oppure `]` / `[` | Porta in primo piano / manda sullo sfondo |
| `Canc` | Rimuove la selezione |

## Uso in locale

Non c'è niente da installare o compilare. Clona il repository e apri `index.html` in un browser recente.

```bash
git clone https://github.com/LorenzoDam99/image-editor.git
```

Scritto in HTML, CSS e JavaScript, senza librerie.

## Limiti

- Le immagini da URL funzionano solo se il sito che le ospita permette ad altre pagine di leggerle. In caso contrario, salva l'immagine e caricala dal computer.
- Non c'è l'annulla, e il collage si perde chiudendo la pagina.
