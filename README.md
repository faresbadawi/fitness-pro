# Fitness Pro

Fitness-App als Web-App (PWA) in **Deutsch, Englisch und Arabisch** (Arabisch von rechts nach links). Läuft im Browser, lässt sich auf Android und iPhone installieren und funktioniert nach dem ersten Öffnen offline. Design wie Judo Pro Timer: dunkel, Rot oder Gold.

## Was die App kann

- **Einrichtung:** Sprache → Name, Körpergewicht, Größe → Geräte (ohne Geräte / Zuhause / Fitnessstudio oder einzeln) → Ziel und Erfahrung → „Geschafft!“ mit einem ersten passenden Programm.
- **Bibliothek:** 160 Übungen mit animierten GIFs, je 20 aus 8 Gruppen: Aufwärmen & Dehnen, Körpergewicht, Kurzhanteln, Langhantel, Kettlebell, Widerstandsband, Kabelzug, Maschinen. Suche, Filter nach Art und Muskelgruppe, „Nur meine Geräte“.
- **Übungsdetail:** GIF, Zielmuskeln, Anleitung, eigene Entwicklung als Kurve, Verlauf, „Zu Programm hinzufügen“.
- **Programme:** eigene Programme und 9 Vorlagen. Blöcke Aufwärmen / Hauptteil / Abwärmen. Jede Übung nach **Wiederholungen oder Zeit**, optional **mit Zusatzgewicht**, dazu Sätze und Pause. Trainingstage pro Woche. „Aufwärmen vorschlagen“.
- **Training:** Satz-Tabelle, Gewicht und Wiederholungen anpassen, **Pausen-Uhr** mit ±15 s, Zeit-Übungen mit eigener Uhr, Piepton bei 3-2-1, Sprachansagen, Vibration, Bildschirm bleibt an. **Steigerungsvorschlag**, wenn beim letzten Mal alles geschafft wurde und es nicht „Schwer“ war. Ende mit Zusammenfassung, neuen Bestwerten und „Wie war's?“.
- **Fortschritt:** Volumen und Trainings pro Woche/Monat, Muskelgruppen, pro Programm, Bestwerte, Körpergewicht-Kurve.
- **Einstellungen:** Sprache, Hell/Dunkel, Rot/Gold, Tippgeräusche, Vibration, Sprachansagen, Bildschirm anlassen, Sicherung speichern/laden, alles löschen.

Alle Daten bleiben im Browser des Geräts (localStorage).

## Starten

```bash
python3 -m http.server 8000      # dann http://localhost:8000 öffnen
node tools/check.mjs             # prüft Code, Vorlagen, GIFs und Übersetzungen
```

Kein Build-Schritt nötig (reines HTML/CSS/JavaScript mit ES-Modulen).

## Übungen ändern oder ergänzen

1. `tools/exercisedb-selected.json` enthält die ausgewählten Übungen aus ExerciseDB.
2. Deutsche und arabische Namen und Anleitungen stehen in `tools/translations-1.txt` und `tools/translations-2.txt` (eine Zeile pro Übung).
3. `python3 tools/build-exercises.py` erzeugt daraus `js/data/exercises.js`.
4. GIFs liegen unter `assets/gif/<id>.gif`.

## Veröffentlichen

Wie bei Judo Pro Timer über GitHub Pages: Repository anlegen, hochladen, unter *Settings → Pages* den Branch `main` wählen. Nach Änderungen in `sw.js` die `VERSION` erhöhen, damit der Offline-Speicher erneuert wird.

`node tools/bundle-artifact.mjs` erzeugt `dist-artifact/index.html`, eine Ein-Datei-Version für die Vorschau als Claude-Artifact (ohne Offline-Modus und ohne Sicherung speichern).

## Lizenz der Übungsdaten

Übungen und GIFs stammen aus dem kostenlosen Datensatz von **ExerciseDB** (oss.exercisedb.dev, Code unter AGPL-3.0). Für eine private Nutzung ist das unproblematisch. **Vor einer öffentlichen oder kommerziellen Veröffentlichung** die Nutzungsbedingungen von ExerciseDB für die GIFs prüfen.
