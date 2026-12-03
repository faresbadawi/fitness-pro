# Abgleich über Google Drive einrichten

Die App speichert die Daten jedes Nutzers in **seinem eigenen** Google Drive, in einem versteckten App-Ordner.
Es gibt keinen eigenen Server und keine Datenbank. Der Entwickler sieht keine Nutzerdaten.
Die App bekommt nur die Berechtigung `drive.appdata`: Sie sieht nur ihren eigenen Ordner, keine anderen Dateien.
Google stuft diese Berechtigung als **nicht sensibel** ein, deshalb ist keine aufwendige Prüfung durch Google nötig.

Einmalig wird dafür eine **OAuth-Client-ID** gebraucht (kostenlos). Das geht am besten am PC:

1. **Projekt anlegen**
   [console.cloud.google.com](https://console.cloud.google.com) öffnen, mit deinem Google-Konto anmelden.
   Oben auf die Projektauswahl → „Neues Projekt“ → Name: `Fitness Pro` → „Erstellen“.

2. **Google Drive API einschalten**
   Menü → „APIs und Dienste“ → „Bibliothek“ → nach **Google Drive API** suchen → „Aktivieren“.

3. **Zustimmungsbildschirm (Google Auth Platform)**
   Menü → „Google Auth Platform“ → „Jetzt starten“ bzw. „Branding“:
   - App-Name: `Fitness Pro`, Support-E-Mail: deine Adresse
   - Zielgruppe: **Extern**
   - Kontaktdaten: deine Adresse → fertigstellen

4. **Berechtigung eintragen**
   „Datenzugriff“ → „Bereiche hinzufügen oder entfernen“ → `https://www.googleapis.com/auth/drive.appdata` auswählen → speichern.

5. **Client anlegen**
   „Clients“ → „Client erstellen“ → Anwendungstyp **Webanwendung**, Name `Fitness Pro Web`.
   Unter **Autorisierte JavaScript-Quellen** eintragen:
   - `https://faresbadawi.github.io`
   - `http://localhost:8791` (nur zum Testen am PC)

   Weiterleitungs-URIs bleiben leer. „Erstellen“.

6. **Client-ID kopieren**
   Sie endet auf `.apps.googleusercontent.com`. Die ID ist **nicht geheim** (sie steht in jeder Web-App im Code).
   Sie kommt in `js/config.js` → `GOOGLE_CLIENT_ID`. Kein „Clientschlüssel“ (Secret) nötig – den nicht weitergeben.

7. **Für alle freigeben**
   „Zielgruppe“ → „App veröffentlichen“ → Status **In Produktion**.
   Solange die App im Status „Testen“ ist, können sich nur eingetragene Testnutzer anmelden.

## So funktioniert der Abgleich in der App

- Einstellungen → „Abgleich mit Google Drive“ → „Mit Google verbinden“. Beim ersten Mal fragt Google nach der Erlaubnis.
- Solange die App offen ist, wird jede Änderung nach ein paar Sekunden hochgeladen.
- Google gibt der App jeweils nur 1 Stunde Zugriff. Danach erscheint auf der Startseite „Mit Google Drive abgleichen“ – einmal tippen genügt (ohne erneute Rückfrage).
- Neues Gerät: Beim Einrichten „Schon Nutzer? Daten aus Google Drive holen“ tippen.
- Zusammenführen: Trainings und Körpergewicht von allen Geräten werden vereinigt, bei Programmen und Profil gewinnt der neuere Stand, Gelöschtes bleibt gelöscht. Einstellungen (Sprache, Klang, Design) bleiben pro Gerät.
- „Alle Daten löschen“ löscht nur dieses Gerät und trennt die Verbindung; die Kopie im Drive bleibt.
- Nutzer können den Zugriff jederzeit unter myaccount.google.com → „Sicherheit“ → „Drittanbieter-Apps“ entfernen.
