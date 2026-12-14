# DocumentStorage

## Aufgabe

DocumentStorage setzt die vom Classification-Agenten angeforderten und vom Backend validierten Archivierungsaktionen um. Das Modul entscheidet nicht selbst über die Klassifizierung und kennt keine Scannerlogik.

Eingabe: logisch gruppiertes Dokument mit aufbereiteten Seiten/Original-PDF, vollständigem Transcript, Analyse, Name, logischem primärem Zielpfad und optionalen weiteren Linkpfaden. Ausgabe: überprüfbares Ergebnis mit Referenz auf gespeicherte Dateien/Links oder einen bereitgestellten Export. Bei interaktiver Freigabe zunächst nur Vorschau des Plans.

## Archivformat

- Fertiges Dokument als PDF, in korrekter Seitenreihenfolge und Orientierung, ohne als leer bestätigte Seiten.
- Transcript pro Dokument als lesbare Begleitdatei mit gleichem Basisnamen. Format (TXT oder Markdown) noch festzulegen.
- PDF-Metadaten nach Regelsatz (z. B. Titel, Tags, Absender, Datum). Unbekannte Werte nicht erfinden; Dokumentdatum nicht als tatsächliches PDF-Erstellungsdatum ausgeben.
- Strukturierte Zusatzdaten wie Fristen, Handlungsbedarf und Aufbewahrungsempfehlungen werden persistent in der Anwendung erfasst; zusätzliches Metadaten-Begleitformat ist offen. Durchsuchbare PDF-Textebene soweit sinnvoll und technisch zuverlässig.
- Dokumente nach dem Export ohne AI-Assisted Scanner lesbar und sinnvoll abgelegt. Das Archiv ist das Ziel-Dateisystem bzw. der jeweilige Speicherdienst, nicht die Anwendungsdatenbank.
- Bestehende PDF-Dokumente nicht unnötig rasterisieren; aufbereitete Scans ohne unnötigen Qualitätsverlust erzeugen.

Beispiel (kein verbindlicher Namensstandard):

```text
Versicherungen/KFZ/2026/
  2026-12-11 Beitragsrechnung.pdf
  2026-12-11 Beitragsrechnung.txt
Fahrzeuge/Auto/
  [Verweis auf 2026-12-11 Beitragsrechnung.pdf]
```

## Zielpfade und Verlinkung

Ein Dokument besitzt einen primären Ablageort und kann Referenzen an weiteren fachlich sinnvollen Orten erhalten. Es soll nicht einfach mehrfach als unabhängige Kopie gespeichert werden.

- Logische Pfade sind relativ zum für den Auftrag ausgewählten Archivstamm; physischer NAS-Pfad und Cloud-spezifische IDs bleiben Adapterdetails.
- Alle Pfadbestandteile, Dateinamen und Linkziele serverseitig validieren. Keine absoluten Pfade, Traversal, unzulässigen Namen oder Symlink-/Shortcut-Ausbrüche. Auch bei ZIP keine unsicheren Einträge.
- Namenskollisionen erkennen, nicht stillschweigend überschreiben; sichere Disambiguierung oder Benutzerprüfung. Genaue Regel offen.
- Linkziele nur in zugelassenen Bereichen; auf bereits erfolgreich abgelegte Originaldatei bzw. geplante Datei desselben Exports beziehen.
- Adapter unterscheiden sich in Linkfähigkeiten. NAS kann je nach Dateisystem relative Symlinks oder Hardlinks ermöglichen; Google Drive native Shortcuts; OneDrive konkrete unterstützte Mechanismen prüfen. ZIP-Verlinkung ist plattformabhängig. Keine fiktiven Links als Erfolg melden.
- Wenn ein Speicherziel keine geeigneten Links unterstützt, Fähigkeit und Einschränkung anzeigen; konkrete Fallback-Strategie vor Implementierung entscheiden.
- Nicht ungefragt bestehende Archivstruktur verschieben oder Dateien löschen. Bei Batch-Neuordnung explizit gewähltes Verschieben erst nach verifiziertem Erfolg der Zielablage ausführen.

## 1. Server-Dateisystem / NAS (höchste Priorität)

- Server speichert in einem administrativ konfigurierten, für den Container eingebundenen Archivstamm. Das NAS wird typischerweise per SMB/NFS am Host gemountet; keine separate SMB-Cliententwicklung nötig, solange Dateisystemzugriff genügt.
- Unterstützt automatisches Anlegen benötigter zulässiger Unterordner, Schreiben des PDFs und Transcripts, Metadaten und Links.
- Headless-fähig ohne Browser.
- Mount-Verfügbarkeit prüfen; ein ausgefallener NAS-Mount darf nicht versehentlich als lokales Ersatzverzeichnis beschrieben werden.
- Speicherzugriffe, verfügbare Kapazität/Fehler soweit möglich anzeigen. Bei fehlendem Schreibrecht, offline NAS oder vollem Datenträger Job mit Daten erhalten und nachvollziehbar fortsetzen.
- Dateien zunächst gesichert bereitstellen und nach erfolgreichem Schreiben abschließen; Integrität prüfen, Teilzustände/Idempotenz bei Neustart berücksichtigen. Keine unkontrollierten Duplikate.

## 2. Browser-Download und ZIP

Für Nutzer ohne Zugriff auf das NAS (z. B. Freunde). Dokumente werden im persistenten Arbeitsbereich vorbereitet, nicht automatisch im privaten NAS des Hosts abgelegt.

### Einzelnes Dokument

- Download mit vorgeschlagenem Dateinamen.
- Logischen Zielordner neben der Vorschau anzeigen; Klick kopiert den Pfad in die Zwischenablage. Pfad muss auch ohne Clipboard-Unterstützung auswählbar bleiben.
- Pfad und Dateiname können getrennt kopiert werden; geeignete UX beim Modul klären.
- Klassischer Download darf keinen beliebigen Zielordner des Client-Dateisystems voraussetzen. Die Möglichkeit, einen Download-Dialog besser vorzubelegen, oder einen vom Nutzer gewährten Verzeichniszugriff zu nutzen, ist ein späteres Komfortdetail (Browserkompatibilität prüfen).
- PDF-Einzeldownload möglich; wenn Transcript/weitere Begleitdateien gemeinsam gewünscht sind, vollständiges ZIP anbieten.

### Mehrere Dokumente und Batch-Export

- Mehrere logische Dokumente (aus einem oder mehreren Scans/Uploads/Importen) im selben Export bündeln.
- ZIP mit dem vollständigen vorgeschlagenen relativen Ordnerbaum erzeugen. PDF, Transcript und ggf. weitere Begleitdaten enthalten; Verlinkung nur soweit ein portables, definiertes Format existiert.
- Dateien verbleiben im korrekten Verzeichnis, keine flache Sammlung.
- Benutzer kann das ZIP im eigenen Archivstamm entpacken. Keine absoluten Serverpfade oder internen Verzeichnisinformationen offenlegen.
- Exportumfang und tatsächliche enthaltene Dokumente anzeigen; Fehler/noch wartende Dokumente nicht als vollständigen Export ausgeben. Export bei Bedarf erneut abrufbar, ohne erneut zu analysieren.
- ZIP-Erzeugung bei großen Mengen ressourcenschonend ausführen; keine komplette Menge unnötig im RAM halten. Lebensdauer von Exportartefakten bleibt zu klären.
- Downloadberechtigung auf den jeweiligen Nutzer/Job beschränken, bevor Mehrbenutzerbetrieb freigegeben wird.

Beispiel:
```text
AI-Assisted-Scanner-Export.zip
  Rechnungen/Strom/2026/Stadtwerke.pdf
  Rechnungen/Strom/2026/Stadtwerke.txt
  Versicherungen/KFZ/2026/Beitrag.pdf
  Versicherungen/KFZ/2026/Beitrag.txt
```

## 3. Microsoft OneDrive

Als nachgelagerter Storage-Adapter. Konfigurierbarer Archivstamm, Anlegen von Ordnern, Ablage von PDF und Transcript, Metadaten/Links soweit tatsächlich unterstützt. Direkte API-Anbindung oder bereits gemountetes Dateisystem als Implementierungsoption prüfen; keine feste Auswahl vorab. Authentifizierung, Tokenverwaltung, Providerlimits, Konflikte, Retry und Berechtigungen berücksichtigen. Autonome Ablage nach Einrichtung, ohne dass UI permanent offen sein muss.

## 4. Google Drive

Gleiche fachliche Anforderungen wie OneDrive, ggf. Google-Drive-spezifische native Verknüpfungen. Implementierungsdetails und API-Fähigkeiten zum Zeitpunkt der Umsetzung prüfen.

## Adapterfähigkeiten und Ergebnisse

Typisierte Schnittstellen für Lesen/Auflisten der erlaubten Archivstruktur, Schreiben, Anlegen von Ordnern, Verlinken und Export, soweit unterstützt. Ein Aufruf muss eindeutig zwischen nicht unterstützt, temporär fehlgeschlagen und erfolgreich unterscheiden. Speicherergebnis enthält tatsächliches Ziel und Referenzen. Persistente Jobverwaltung darf erst dann Abschluss melden, wenn alle erforderlichen Bestandteile erfolgreich erstellt wurden. Teilerfolge sichtbar abbilden, inkrementell wiederholen. Keine Quelle löschen, wenn die Sicherung nur teilweise gelungen ist.

## Prüfszenarien

- NAS: PDF, Transcript und korrekte Verlinkung; Kollision überschreibt keine vorhandene Datei.
- NAS ausgesteckt: Auftrag bleibt erhalten; Wiederanbindung setzt Ablage fort; kein versehentlich beschriebener lokaler Mountpunkt.
- Browser: Einzel-PDF mit korrektem Namen und kopierbarem Pfad; privates NAS unverändert.
- ZIP mit mehreren Dokumenten: entpackte relative Ordnerstruktur und Begleitdateien stimmen exakt; keine Traversal-Einträge.
- Batch-Simulation verändert keine Dateien; Kopieren erhält Quelle; Verschieben erhält Daten bei Teilausfall.
- Cloud: jeweiliger Dienst nicht erreichbar/Token abgelaufen; Job bleibt erhalten und Fehler ist korrigierbar.
