# DocumentScan

## Ziel und Modulgrenze

Erfasst Dokumente aus verschiedenen Quellen und stellt sie in einer einheitlichen Form für AIEvaluation bereit. Scannen ist der Hauptanwendungsfall; Uploads und Importe sind zusätzliche Eingangswege, keine gesonderten Analyseverfahren.

## Scan-Server (gemeinsamer Ordner)

Der Scan-Vorgang selbst verbleibt bei einem separaten Scan-Server. Diese Anwendung kennt den Scanner weder, detektiert ihn nicht und startet Scans nicht aktiv an. Der Scan-Server legt fertige Dokumente als Dateien in einen gemeinsam gemounteten Ordner ab; diese Anwendung übernimmt ab diesem Punkt den kompletten Weg bis zur Ablage im Ziel.

- Gemeinsamer Ordner: auf dem Host aktuell `/srv/scan-inbox`, im App-Container unter `SCAN_INPUT_DIR` (Default `/scan-inbox`) erreichbar. Die Anwendung benötigt lediglich Lese-/Berechtigung auf diesen Ordner; keine USB-/Netzwerk-Scanneranbindung und keine Scanner-Treiber.
- Eine abgelegte Datei entspricht einem Dokument. Reihenfolge und Mehrseitigkeit legt der Scan-Server über Dateinamen/Benennung fest; die Anwendung erhält die Datei(en) und führt sie als ein Dokument ein.
- Zuverlässige Erkennung neuer Dateien im Ordner; Aufnahme erfolgt ohne offenen Browser (dauerhafter Ordner-Listener, siehe Roadmap-Punkt 4).
- Doppelte/parallele Aufnahme desselben Dokuments ausgeschlossen; Aufnahme wird serialisiert. Neustarts der Anwendung verlieren keine Dokumente (Grundregel Eingabe → Persistenz).
- Fehler (z. B. NAS nicht erreichbar) werden in der UI angezeigt, sind nach Wiederherstellung wiederholbar; es gibt keinen verlorenen oder lokal ersetzten Dokumentpfad.
- Unlesbare, ungültige oder unerwartete Dateien werden mit verständlichem Fehler markiert und nicht stillschweigend verworfen.

### Ablauf (Scan-Ordner → Ziel)

1. Scan-Server legt fertiges Dokument als Datei im Scan-Ordner ab.
2. Ordner-Listener erkennt die Datei und führt sie als `SCAN`-Erfassung im Kopflosmodus (`HEADLESS`) ein: Datei wird in den persistenten Arbeitsbereich übernommen und ein Job in `PREPROCESSING` angelegt.
3. Der Job durchläuft die Stufen bis zur Ablage im konfigurierten Ziel (z. B. NAS-Stamm unter `STORAGE_ROOT`).
4. Erst wenn die Ablage erfolgreich war, wird die Quelldatei aus dem Scan-Ordner entfernt (Grundregel Eingabe → Persistenz). Bei Fehlgeschlagenem bleibt die Datei unverändert im Scan-Ordner.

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

- Scan-Server legt fertiges Dokument im Scan-Ordner ab: die Anwendung erkennt die Datei, nimmt sie als ein Dokument auf und zeigt die Seiten in richtiger Erfassungsreihenfolge.
- Dokument im Scan-Ordner ablegen bei geschlossenem Browser: die Anwendung nimmt es automatisch auf und verarbeitet es bis zur Ablage; der Scan-Ordner wird erst nach erfolgreicher Ablage geleert.
- NAS trennen: Fehler wird sichtbar, Dokument verbleibt unverändert im Scan-Ordner; NAS wieder verbinden: Ablage gelingt, Quelle ist leer.
- Konkurrierende/parallele Erkennung desselben Dokuments erzeugt keine doppelten Jobs.
- Smartphone: Foto aufnehmen, zweites hinzufügen, Reihenfolge ändern, hochladen und gemeinsam verarbeiten.
- Ordner mit mehreren PDFs importieren, fehlerhafte PDF sichtbar markieren, übrige verarbeiten; Dry Run ändert keine Quelle.
