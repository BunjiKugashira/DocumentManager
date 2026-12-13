# DocumentScan

## Ziel und Modulgrenze

Erfasst Dokumente aus verschiedenen Quellen und stellt sie in einer einheitlichen Form für AIEvaluation bereit. Scannen ist der Hauptanwendungsfall; Uploads und Importe sind zusätzliche Eingangswege, keine gesonderten Analyseverfahren.

## Hardware-Scanner

- Scannererkennung in der UI; verfügbare Geräte und unterstützte Einstellungen ermitteln.
- Erster Zielscanner: Canon MAXIFY MB5150 unter Linux. SANE ist die bevorzugte Ausgangsbasis; konkrete Integration aus Node.js prüfen.
- Manuelles Starten über die UI.
- Auswahl von Scanner, DPI, Farbmodus, Papierformat, ADF/Flachbett und Simplex/Duplex soweit vom Gerät unterstützt.
- Unterschiede zwischen Scannern mittels Adapter und Capability-Ermittlung abstrahieren. Fehlende Fähigkeiten deaktivieren/ausblenden statt voraussetzen.
- Netzwerk- und/oder USB-Anbindung entsprechend der tatsächlichen Hardware ermöglichen; Container nur erforderliche Zugriffsrechte geben.
- Status, Fortschritt, Verbindungsfehler, Papierstau, fehlendes Papier und abgebrochene/teilweise Scans verständlich anzeigen, soweit erkennbar. Teilergebnisse nicht unbemerkt als vollständigen Scan behandeln.

### Hardware-Trigger

Ein dauerhaft laufender Listener reagiert auf die Scan-Taste am Gerät und startet einen Scan aktiv vom Backend aus. Er muss unabhängig vom Browser und dessen Cookie-Zustand arbeiten.

Bei früheren Versuchen wurde nach Erinnerung des Nutzers die Betätigung der Taste erkannt, aber kein Scan daraus gestartet. Die tatsächliche Trigger-Schnittstelle, das Verhalten des MB5150 und die Möglichkeit, anschließend einen Scan zu initiieren, müssen am Gerät ermittelt werden; sie sind nicht als bereits verifiziert anzusehen.

- Listener auch nach Neustart und Verbindungsunterbrechung verfügbar machen.
- Benutzbare Scannerprofile für den Hardwaretrigger (z. B. Duplex/ADF, DPI, automatischer Archivierungsmodus, Standard-Storage).
- Ein Auslösen soll nicht doppelt erfasste Jobs erzeugen. Scannerzugriff serialisieren.
- Button-Trigger und UI-Scan verwenden denselben Scanpfad.
- Auch bei ausgeschaltetem AI-Rechner erfassen und persistieren.
- Wenn ein Gerät keinen unterstützten Button-Trigger bietet, bleibt manuelles Scannen in der UI möglich.

## Kamera und Foto-Upload

- Auf Smartphones und PCs direkt aus der Web-UI aufnehmen, soweit eine Kamera vorhanden ist.
- Browserberechtigung erst bei beabsichtigtem Kamerazugriff anfordern.
- Mehrere Fotos als geordnete Seiten erfassen; Vorschau, erneute Aufnahme, Entfernen und Umordnen ermöglichen.
- Bestehende Fotos hochladen, auch mehrere.
- Unterstützte Formate und Dateigrößen offen definieren; unlesbare oder ungültige Dateien mit verständlichem Fehler zurückweisen.
- Mobile Nutzung über HTTPS/VPN berücksichtigen. Keine separate native App erforderlich.
- EXIF-Orientierung berücksichtigen; inhaltliche Rotation, Perspektivkorrektur und Qualitätsverbesserung übernimmt DocumentPreprocessing.

## PDF- und Ordnerimport

- Einzelne PDF, mehrere PDFs, ganze Ordner importieren; Drag & Drop als komfortabler Eingabeweg.
- Vorhandene Dokumente erneut analysieren und anhand aktueller Regeln neu einordnen.
- Dieselbe Pipeline benutzen; kein Hardware-Scan für vorhandene Dateien. PDFs seitenbezogen zugänglich machen, beim Lesen ggf. rendern. Bestehende Textebene und Qualität möglichst erhalten.
- Serverordner können nur innerhalb administrativ freigegebener Wurzeln ausgewählt werden. Browser-Ordneruploads verwenden Dateien, auf die der Nutzer Zugriff gewährt; unterscheiden sich vom direkten Server-Dateizugriff.
- Simulation (Dry Run) ohne Modifikation des Archivs, Vorschau von altem/neuem Pfad, danach Kopieren oder ausdrücklich gewähltes Verschieben. Hochgeladene Browser-Quelldateien werden nicht serverseitig gelöscht.
- Fortschritt pro Batch und pro Dokument, wiederaufnehmbar nach Fehler oder Neustart.
- Bestehende Dateinamen/Pfade sind Kontext, nicht zwingend richtige Klassifizierungen.

## Gemeinsames Erfassungsresultat

Jede Erfassung hat eine stabile ID, Quelle, Zeit, Zuordnung zum Workflow/Storage und eine geordnete Menge von Seitenreferenzen mit Originaldaten. Eine Erfassung darf mehrere logische Dokumente enthalten; nicht voraussetzen, dass ein Scanjob genau ein PDF ergibt. Die Gruppierung ist Aufgabe von AIEvaluation.

Eingabedaten dauerhaft sichern, bevor ein Auftrag als angenommen angezeigt wird. Keine rein flüchtige Queue. Fehlgeschlagene Dateien/Seiten einzeln kenntlich machen. Originale während der Verarbeitung für Wiederholung und Vergleich verfügbar halten.

## Prüfszenarien

- Scanner erkennen, Einstellungen ändern, einseitig und duplex scannen; Vorschau zeigt Seiten in richtiger Erfassungsreihenfolge.
- Scan-Taste auslösen, Browser geschlossen, Gaming-PC aus: Erfassung wird persistent angenommen; nach Modellstart wird sie verarbeitet.
- Konkurrierende Trigger/UI-Scan verursachen keinen gleichzeitigen unkontrollierten Zugriff.
- Smartphone: Foto aufnehmen, zweites hinzufügen, Reihenfolge ändern, hochladen und gemeinsam verarbeiten.
- Ordner mit mehreren PDFs importieren, fehlerhafte PDF sichtbar markieren, übrige verarbeiten; Dry Run ändert keine Quelle.
