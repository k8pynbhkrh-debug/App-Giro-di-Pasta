# Giro: Pasta Night 🍝

Ein experimentelles Koch-Partyspiel als **Progressive Web App (PWA)**.

Die App unterstützt das Partyspiel **Giro: Pasta Night**, bei dem Spieler versteckte Rezepte kochen und andere versuchen, diese zu erraten.

---

## 🎮 Spielidee

Spieler ziehen eine **Nudelsorte** und ein **Rezept** und kochen das Gericht.
Die anderen Spieler versuchen währenddessen zu erraten, welches Rezept gekocht wird.

Punkte gibt es für:

* richtige Tipps
* falsche Tipps (Minus)
* besonders gut verschleierte Rezepte

Das Spiel endet, wenn alle satt sind.

Mehr Details im offiziellen Regelblatt.

---

## 📖 Regeln

Die vollständigen Regeln findest du hier:

📄 **Giro: Pasta Night – Regelblatt**


---

## 📱 Web App

Die App ist hier erreichbar:

**https://giro-pasta-night.vercel.app/**

Die Web-App funktioniert auch als **installierbare PWA** auf Smartphones.

---

## ⚙️ Technik

Die App ist bewusst **extrem einfach gebaut**:

* HTML
* Vanilla JavaScript (ES Modules)
* Vite als Build- und Dev-Tool
* Service Worker (Offlinefähigkeit)
* Web App Manifest

Kein UI-Framework.

---

## 📂 Projektstruktur

```text
giro_pwa/
   index.html
   privacy.html
   support.html
   assets_source/
      recipes/
   src/
      main.js
      data/
      dom/
      lib/
   public/
      manifest.json
      service-worker.js
      assets/
   test/
```

## 🛠️ Entwicklung

```bash
npm install
npm run test
npm run dev
```

Für einen Produktions-Build:

```bash
npm run build
```

Die Quellbilder für Rezeptkarten liegen unter `assets_source/recipes/`. Ausgeliefert werden nur die optimierten Web-Versionen unter `public/assets/recipes_optimized/`.

---

## 🚀 Ziel des Projekts

Ziel ist es, ein **spielerisches Party-Kochspiel** zu entwickeln, das:

* mit echten Zutaten funktioniert
* improvisiert gespielt wird
* soziale Interaktion fördert

---

## 🧪 Projektstatus

Prototype – Phase 1 / Phase 2

Aktuell wird getestet:

* Spielmechanik
* App-Flow
* Kartenstruktur
* Kochzeit-Dynamik

---

## 👨‍🍳 Autor

Projekt von **Giro: Pasta Night**.
