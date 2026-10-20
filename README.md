# Giro: Pasta Night 🍝

Ein experimentelles Koch-Partyspiel als **Progressive Web App (PWA)**.

Die App unterstützt das Partyspiel **Giro: Pasta Night**, bei dem Spieler versteckte Rezepte kochen und andere versuchen, diese zu erraten.

---

## 🎮 Spielidee

Spieler ziehen eine **Nudelsorte** und ein **Rezept** und kochen das Gericht.
Die anderen Spieler versuchen währenddessen zu erraten, welches Rezept gekocht wird.

Punkte gibt es für:

* richtige Tipps (+2)
* falsche Tipps (−1)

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

Die Web-App funktioniert auch als **installierbare PWA** auf Smartphones, Tablets und Laptops.
Anleitung zum Weitergeben (Link, „Zum Home-Bildschirm“, Kurzregeln): **[SPIELEN.md](SPIELEN.md)**.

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
GiroPastaNight-Web/
   index.html            Markup aller Bildschirme und Dialoge
   privacy.html, support.html
   vite.config.mjs       Build + Liste der Dateien für den Offline-Speicher
   vercel.json           Hosting-Einstellungen inkl. Sicherheitsregeln (CSP)
   assets_source/recipes/  Original-Rezeptbilder
   src/
      main.js           Einstieg
      app/              Spielsteuerung (Ablauf, Zustand, Darstellung)
      ui/               Klick- und Tastatur-Ereignisse je Bildschirm
      lib/              reine Logik (Punkte, Rezepte, Zuschauer-Link, lokaler QR)
      data/             Rezepte
      dom/              Verweise auf HTML-Elemente
      styles/app.css    Gestaltung (hell/dunkel)
   public/
      manifest.json
      service-worker.js Offline-Betrieb
      assets/
   test/                 automatische Tests (node --test)
   docs/archiv/          alte Statusnotizen (Stand März 2026)
```

## 🛠️ Entwicklung

```bash
npm install
npm run dev      # lokal starten
npm run check    # Lint + Tests + Build – vor jedem Deploy
```

Deploy auf Vercel: `scripts/deploy_fast.sh`.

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
