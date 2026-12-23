# Fitness Pro

Fitness-App als Web-App (PWA) in **Deutsch, Englisch, Arabisch und Türkisch** (Arabisch von rechts nach links). Läuft im Browser, lässt sich auf Android und iPhone installieren und funktioniert nach dem ersten Öffnen offline. Version 3.0: Sport-Konzept mit Startseite „Heute“ und einem großen START-Knopf, Übersicht vor jedem Training, klarer Trainingsablauf (Satz fertig → Pause → Weiter) und 3D-Animationen in 360 px (Originale statt hochgerechnet). Version 3.1: Bilder im Training immer ganz sichtbar, START-Knopf wieder in der Mitte der Leiste, vier Klangpakete (Sport, Arcade, Boxring, Sanft) mit Applaus am Ende, 47 neue Übungen (Körpergewicht, Zuhause, Zusatzgewicht, Geräte) – insgesamt 383. Version 3.2: KI-Coach (Fragen mit Auswahl → fertiger Plan; mit Grok-Schlüssel von xAI auch Rückfragen, Auswertung und Änderungen per Text, ohne Schlüssel nach festen Regeln), eigene Zahlentastatur für Gewicht und Wiederholungen (auf den Wert tippen; + / − gedrückt halten zählt schnell), 117 neue Übungen vor allem für zuhause mit Kurzhanteln, Langhantel/SZ-Stange, Bank und Bändern – insgesamt 500. Der Grok-Schlüssel bleibt nur auf dem Gerät (eigener Speicher, nicht in der Sicherung). Version 3.3: 41 neue Übungen – mehr Bänder und 26 Körpergewichtsübungen als Variante mit Gewichtsweste (gleiche 3D-Animation, eigener Hinweis und Startgewicht), insgesamt 541; Klänge neu (Intervall-Uhr, Trainerpfiff, Boxring, Sanft) mit ruhigem Abschluss-Klang statt Applaus, auch wenn ein Plan erstellt wird; Signatur „Idee und Design: Fares Badawi – Entwickelt mit Claude“ am Ende der Einstellungen. Version 3.4: PC-Ansicht als ruhige Spalte statt zwei Spalten; Fortschritt oben farbig (fertig rot, aktuelle Übung füllt sich grün, Pause füllt sich blau); Start/Pause-Knopf in der Mitte zwischen −/+ statt in der Uhr; Sprachansagen „Bereit machen“, „Pause“, „Geschafft“ in DE/EN/AR (aus der Stretching-App) und TR (Piper, Stimme dfki), siehe assets/voice/QUELLE.txt; KI-Bereich zum Aufklappen mit Schritt-für-Schritt-Anleitung. Version 3.5: KI-Coach nutzt jetzt **Groq** (groq.com, kostenlose Stufe, Schlüssel beginnt mit gsk_) statt Grok von xAI; das Modell wird automatisch gewählt (bevorzugt llama-3.3-70b-versatile), der Übungskatalog wird kompakt geschickt, damit er in die Gratis-Grenzen passt. Version 3.6: Abgleich über das **eigene Google Drive** des Nutzers (versteckter App-Ordner, kein eigener Server, siehe GOOGLE-DRIVE.md); Trainings und Körpergewicht werden zusammengeführt, Gelöschtes bleibt gelöscht, Einstellungen bleiben pro Gerät; ±-Kacheln: Zahl passt sich der Breite an, auf Handys steht sie über den Knöpfen. Version 3.7: Pistol Squat, drei Arm-Übungen und 34 weitere Übungen mit Gewichtsweste für zu Hause, insgesamt 579. Version 3.8: Muskel-Figur (vorne und hinten, selbst gezeichnet in js/body.js) bei jeder Übung, in Plänen und Programmen und am Ende des Trainings; je mehr Sätze ein Muskel abbekommt, desto kräftiger rot. Design (Schrift Barlow, lokal eingebunden), dunkel oder hell, Rot oder Gold. Nichts scrollt seitlich; eigene Layouts für Handy (nur hochkant), Tablet hochkant/quer und PC.

## Was die App kann

- **Einrichtung:** Sprache → Name, Körpergewicht, Größe → Geräte (ohne Geräte / Zuhause / Fitnessstudio oder einzeln) → Ziel und Erfahrung → „Geschafft!“ mit einem ersten passenden Programm.
- **Bibliothek:** 336 Übungen mit animierten 3D-Figuren (ExerciseDB, auf 360 px hochgerechnet und nachgeschärft, als WebP), inkl. Gewichtsweste/Zusatzgewicht, aus allen Bereichen: Aufwärmen, Dehnen, Körpergewicht, Kurzhanteln, Langhantel/SZ, Kettlebell, Widerstandsband, Kabelzug, Maschinen, Medizinball, Explosivkraft. Suche, Filter nach Art und Muskelgruppe, „Nur meine Geräte“.
- **Übungsdetail:** GIF, Zielmuskeln, Anleitung, eigene Entwicklung als Kurve, Verlauf, „Zu Programm hinzufügen“.
- **Trainingspläne:** 13 Pläne nach bewährten Vorbildern (Einsteiger-Kraft 5×5 wie StrongLifts, Push/Pull/Beine, Oberkörper/Unterkörper wie PHUL, Maximalkraft 5×3, Explosivkraft, Körpergewicht wie die Reddit-Routine, Kurzhanteln zuhause, Maschinen-Einsteiger, Kettlebell, Band, HIIT, Bauch, Mobilität). Jeder Trainingstag hat Aufwärmen, Hauptteil und Cooldown.
- **Maximalwerte (1RM):** eintragen oder aus dem Verlauf schätzen lassen (Epley-Formel); Pläne rechnen das Trainingsgewicht als % vom Maximum.
- **Wochenplan:** auf dem Startbildschirm; jeden Tag antippen und Trainings zuordnen.
- **Programme:** eigene Programme und übernommene Pläne. Blöcke Aufwärmen / Hauptteil / Abwärmen. Jede Übung nach **Wiederholungen oder Zeit**, optional **mit Zusatzgewicht**, dazu Sätze und Pause. Trainingstage pro Woche. „Aufwärmen vorschlagen“.
- **Supersätze:** im Editor zwei oder mehr Übungen verbinden; im Training wechseln sie sich ab (A1 → B1 → Pause → A2 → B2 …).
- **Training:** Fokus-Ansicht mit großem Bild, Kacheln für kg und Wiederholungen, einem großen „Satz erledigt“, Zeit-Übungen per Antippen des Kreises; Satz-Tabelle, Gewicht und Wiederholungen anpassen, Hinweise zur Gewichtswahl, **Pausen-Uhr** mit ±15 s, Zeit-Übungen mit eigener Uhr, Übung überspringen, Ablauf-Liste mit Bildern (antippen springt zur Übung), Piepton bei 3-2-1, Vibration, Bildschirm bleibt an. **Steigerungsvorschlag**, wenn beim letzten Mal alles geschafft wurde und es nicht „Schwer“ war. Ende mit Zusammenfassung, neuen Bestwerten und „Wie war's?“.
- **Fortschritt:** Volumen und Trainings pro Woche/Monat, Muskelgruppen, pro Programm, Bestwerte, Körpergewicht-Kurve.
- **Einstellungen** (Zahnrad oben rechts): Sprache, Hell/Dunkel, Rot/Gold, Tippgeräusche, Vibration, Bildschirm anlassen, Maximalwerte, Sicherung speichern/laden, alles löschen. Trainings im Verlauf lassen sich löschen.

Alle Daten bleiben im Browser des Geräts (localStorage).

## Starten

```bash
python3 -m http.server 8000      # dann http://localhost:8000 öffnen
node tools/check.mjs             # prüft Code, Vorlagen, GIFs und Übersetzungen
```

Kein Build-Schritt nötig (reines HTML/CSS/JavaScript mit ES-Modulen).

## Laufen (Version 3.9)

- `js/track.js` rechnet (Strecke, Zeit, Kilometerzeiten, Auto-Pause, Intervalle) und ist ohne Browser prüfbar: `node tools/check-run.mjs`.
- `js/run.js` steuert GPS, Bildschirm-wach-halten, Ansagen und die Sicherung bei Absturz. `js/runviews.js` enthält die Bildschirme, `js/map.js` die Karte.
- Karte: MapLibre GL 4.7.1 (`vendor/`, BSD-3-Lizenz) mit Vektorkacheln von OpenFreeMap (kostenlos, ohne Schlüssel). Der Stil stammt aus Tourplan und ist fürs Laufen umgebaut. Der Herkunftshinweis auf der Karte muss stehen bleiben.
- Läufe liegen als `kind: "run"` in `D.history` und zählen dadurch bei Serie, Wochenleiste, Statistik und Drive-Abgleich mit.
- Geplante Läufe stehen in `D.runDays` (Wochentag 0 = Montag → Ziel in Metern, 0 = frei) und werden im Tages-Fenster des Wochenplans eingetragen (seit 3.10).
- Laufpläne und Rekorde (seit 3.12): `js/runplan.js` enthält die Pläne (5 km, 10 km, Halbmarathon) und rechnet Rekorde aus dem Verlauf. Der laufende Plan steht in `D.runPlan` (`at` = nächste Einheit); verpasste Tage verschieben ihn nur. Einheiten mit Gehpausen laufen als fester Ablauf (`steps`) in `js/track.js`.
- Herausforderungen (seit 3.13): `js/duel.js` packt Art, Wert und Vorname in einen Link (`#duell/…`), die Antwort kommt genauso zurück. Kein Server, keine Anmeldung. Links kommen von Fremden, deshalb wird alles beim Lesen geprüft. Liste in `D.duels`; gezählt werden nur Läufe nach dem Empfang.
- Bild zum Teilen (seit 3.11, `js/share.js`): wird auf dem Gerät gezeichnet, nichts wird hochgeladen. Start und Ziel sind voreingestellt ausgeblendet (mindestens 150 m Abstand), die Karte dahinter (`mapShot` in `js/map.js`) hat keine Straßennamen und ist abschaltbar.
- Grenze einer Web-App: Das GPS läuft nur bei eingeschaltetem Bildschirm und offener App.

## Übungen ändern oder ergänzen

1. `tools/exercisedb-selected.json` und `tools/exercisedb-selected-2.json` enthalten die ausgewählten Übungen aus ExerciseDB.
2. Namen und Anleitungen stehen in `tools/translations-*.txt` (eine Zeile pro Übung; `translations-tr-*` ergänzt Türkisch für die ersten 160).
3. Die Trainingspläne stehen in `js/plans.js`.
4. `python3 tools/upscale-anim.py` rechnet neue GIFs aus `assets/gif/` in scharfe 360-px-WebP-Animationen (`assets/anim/`) um.
5. `python3 tools/build-exercises.py` erzeugt daraus `js/data/exercises.js`.
6. Original-GIFs liegen unter `assets/gif/<id>.gif`, die App nutzt `assets/anim/<id>.webp`.
7. Bilder mit sichtbarer Gewichtsweste liegen unter `assets/anim/weste-<Grund-ID>.webp` (mit Codex, Runway und Higgsfield aus dem Bild der Grundübung bearbeitet). `tools/build-exercises.py` benutzt sie automatisch; fehlt eins, zeigt die App das Bild ohne Weste.

## Veröffentlichen

Wie bei Judo Pro Timer über GitHub Pages: Repository anlegen, hochladen, unter *Settings → Pages* den Branch `main` wählen. Nach Änderungen in `sw.js` die `VERSION` erhöhen, damit der Offline-Speicher erneuert wird.

`node tools/bundle-artifact.mjs` erzeugt `dist-artifact/index.html`, eine Ein-Datei-Version für die Vorschau als Claude-Artifact (ohne Offline-Modus und ohne Sicherung speichern).

## Lizenz der Übungsdaten

Übungen und GIFs stammen aus dem kostenlosen Datensatz von **ExerciseDB** (oss.exercisedb.dev, Code unter AGPL-3.0). Für eine private Nutzung ist das unproblematisch. **Vor einer öffentlichen oder kommerziellen Veröffentlichung** die Nutzungsbedingungen von ExerciseDB für die GIFs prüfen.
