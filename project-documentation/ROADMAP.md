# AI-Assisted Scanner – Implementierungsroadmap

Stand: 2026-12-11. Fachliche Grundlage: [README.md](README.md) und die verlinkten Detaildokumente. Alle Schritte sind zunächst offen.

## Vorgehen

Die Roadmap liefert vertikale, direkt in der React-UI ausprobierbare Inkremente. Jeder Schritt enthält die dafür erforderlichen Backend-, Persistenz- und UI-Anteile. Responsivität, de/en, Light/Dark/System, Zod-Validierung, Fehlerdarstellung und bestehende Repository-Guidelines gelten ab dem ersten Schritt. Keine separate abschließende UI-Phase. Reihenfolge begründet durch den eigenen Scanner-/NAS-Workflow; Modelltrennung und Queue früh berücksichtigen.

Bei jedem Meilenstein: die zugehörigen fachlichen Spezifikationen lesen, offene Punkte nur soweit für diesen Schritt klären, Inkrement bereitstellen, manuell über UI prüfen und Abnahme festhalten. Tests ergänzen gemäß Repository-Guidelines; sie ersetzen nicht die praktische Prüfung. Hardware-/Dienstabhängigkeiten ehrlich kennzeichnen und mit realen Geräten nachprüfen.

## A – Grundlage und Erfassung

### 1. Projektgrundlage und UI-Shell
- [x] React/Node.js/TypeScript, PostgreSQL, Prisma, Zod, Server Actions, Docker Compose; Betrieb auf Mini-PC vorbereiten.
- [x] Responsives Layout, Übersetzungen de/en, Theme Light/Dark/System (Default System), Präferenzen und vollständiges Cookie-Opt-in inkl. Anleitung, Einstellungen und Widerruf.
- [x] Grundnavigation, Dashboard und Status-/Fehlerkomponenten, minimale persistente Konfiguration.
- **Abnahme:** Anwendung startet in Docker; DB erreichbar; auf PC/Handy bedienbar, Themen/Sprache wechseln; ohne Consent keine Cookies; mit Consent Präferenzen persistent.
- Spezifikation: [Architektur](docs/architecture.md), [UI](docs/ui.md).

### 2. Persistenter Erfassungs- und Jobkern
- [x] Gemeinsame Schnittstellen für DocumentScan, AIEvaluation und DocumentStorage; Sitzungen, Seiten, Jobs und persistenter Arbeitsbereich.
- [x] Queue-Übersicht, Jobdetails, Fehler/Retry, wiederaufnehmbare Stufen. Geeigneter kleiner Upload-/Testpfad zum praktischen Prüfen.
- [x] Übernahme von Rohdaten und Status erst nach sicherer Persistenz.
- **Abnahme:** Testdokument erscheint in UI-Queue und bleibt samt Eingabe nach Container-Neustart vorhanden; Fehler sichtbar.
- Spezifikation: [Architektur](docs/architecture.md).

### 3. DocumentScan – Scannerintegration
- [ ] Scanneradapter mit Capability-Erkennung, erster echter Scanner Canon MB5150 (SANE bevorzugt).
- [ ] UI für Erkennung, Auswahl, DPI, Farbe, Duplex, ADF/Flachbett etc. gemäß Geräten.
- [ ] Scan starten, Originalseiten speichern, Vorschau/Zoom/Reihenfolge, Status und Hardwarefehler.
- **Abnahme:** Am Canon über UI scannen, inklusive Duplex und mehrseitigem ADF; Seiten sind persistent abrufbar.
- Spezifikation: [DocumentScan](docs/document-scan.md).

### 4. DocumentScan – Scanner-Hardwaretrigger
- [ ] Früh den realen Button-Event und Scanstart testen; Listener dauerhaft ausführen, Trigger-Profil in UI konfigurieren.
- [ ] Wiederverbindung und Schutz gegen parallele Scans/Doppeltrigger.
- **Abnahme:** Bei geschlossenem Browser Scan-Taste drücken; Mini-PC übernimmt Job; bei erneuter Öffnung der UI ist Scan sichtbar. Falls konkrete Canon-Technik noch nicht funktioniert, Blocker dokumentieren und UI-Scan-Pfad weiterentwickeln; Meilenstein bleibt offen.
- Spezifikation: [DocumentScan](docs/document-scan.md).

## B – AIEvaluation

### 5. DocumentPreprocessing
- [ ] Automatische Leerseitenerkennung, Rotation und Deskew vor AI-Verarbeitung, Schärfe-/Kontrastverbesserung und Qualitätsprüfung.
- [ ] Originale erhalten, UI-Vergleich/Seitenkorrektur, Wiederherstellen und Rescan-Markierung.
- **Abnahme:** Gemischte Duplex-Testseiten inkl. leerer Rückseite, 180°-Drehung und nahezu leerer Seite mit Unterschrift werden korrekt behandelt; unsichere Fälle markiert; Gaming-PC nicht erforderlich.
- Spezifikation: [AIEvaluation](docs/ai-evaluation.md).

### 6. AI-Infrastruktur und DocumentReading
- [ ] OpenAI-kompatible Modellanbindung, getrennte Konfiguration für Vision und Tool Calling (Base URL, Modell, optional API-Key), Prüfungen und UI-Status.
- [ ] Vision-Reading je Seite, originalgetreues Transcript, visuelle Hinweise und unleserliche Stellen, persistente Ergebnisse; Vision-Modell ohne Tool Calling unterstützen.
- [ ] Automatische Warte-/Wiederaufnahme für AI-Stufen, grün/gelb/rot inkl. wartender Dokumente bzw. noch ungruppierter Jobs. GPU-schonender Betrieb ohne notwendige parallele Modellladung.
- **Abnahme:** Gaming-PC aus → Scan angenommen und status rot; einschalten → gelb und Verarbeitung → grün. Transcript über UI kontrollierbar, Neustart verliert keine Daten.
- Spezifikation: [AIEvaluation](docs/ai-evaluation.md), [Architektur](docs/architecture.md), [UI](docs/ui.md).

### 7. DocumentClassification – Gruppierung und Inhaltsanalyse
- [ ] Separates Tool-Calling-Modell ohne zwingende Vision-Unterstützung; validierter, begrenzter Agentenloop.
- [ ] Gruppierung, Seitenreihenfolge, fehlende Seiten; UI zur Korrektur.
- [ ] Absender, Adressat, Datum, Typ, Titel, Tags, Zusammenfassung, Fristen, Handlungsbedarf, Aufbewahrung und physisches Original inkl. Beleg/Unsicherheit.
- [ ] Analyse und gruppiertes Transcript je Dokument anzeigen; Neuklassifizierung ohne erneutes Reading.
- **Abnahme:** Mehrere Briefe aus einem ADF-Stapel werden korrekt getrennt; Belege und fehlende Seiten sichtbar; echtes Tool-Calling-Modell ohne Vision funktioniert; Reading-Ergebnisse bleiben bei Classification-Ausfall erhalten.
- Spezifikation: [AIEvaluation](docs/ai-evaluation.md).

### 8. DocumentClassification – Regelwerk und Aktionen
- [ ] Konfigurierbare Regeln, Dateinamensschema, logisches Hauptverzeichnis, Linkziele und Metadaten; Regel-UI und Vorschau.
- [ ] Agent kann Archivkontext kontrolliert abrufen und Speicher-/Linkaktionen anfordern. Zod und Rechte-/Pfadvalidierung; Agent kann nicht direkt auf Dateisystem zugreifen.
- [ ] Interaktives Freigabeverhalten und manuelle Korrektur des Plans; bei Bedarf Dry Run.
- **Abnahme:** Ein Rechnungs-/Versicherungsbeispiel führt zu korrektem Dateinamen und geplantem Hauptordner sowie zusätzlicher Verlinkung. Unzulässiger Pfad/ungültiges Tool-Argument wird abgelehnt. Noch keine ungeprüfte Archivmutation.
- Spezifikation: [AIEvaluation](docs/ai-evaluation.md), [DocumentStorage](docs/document-storage.md).

## C – Erster vollständiger Hauptworkflow

### 9. DocumentStorage – NAS
- [ ] Dateisystemadapter, gemounteter NAS-Stamm, PDF und Transcript, Metadaten, Verlinkungen nach gewähltem Verfahren.
- [ ] Ausführung der Agenten-Tools durch Storage, sicheres Schreiben und Kollisions-/Teilfehlerbehandlung, Zustand und Ziel in UI.
- **Abnahme:** Aus UI-Scan entsteht ein korrekt benanntes, mehrseitiges PDF mit Transcript und Verweisen im NAS. Datei außerhalb der App öffnen. NAS-Ausfall erhält Job, kein falscher lokaler Ersatzpfad.
- Spezifikation: [DocumentStorage](docs/document-storage.md).

### 10. Headless-Gesamtworkflow und eigener MVP
- [ ] Triggerprofil mit automatischer Archivierung und Regeln, ohne Vorschau-/Bestätigungspflicht im Normalfall.
- [ ] Warnungs-/Prüfstatus und nachträgliche Überprüfung bei unleserlichen/fehlenden Seiten; Fehler und Retry-End-to-End.
- [ ] Durchlauf bei ausgeschaltetem Gaming-PC, System-/Containerneustart und zwischenzeitlich offline NAS; anschließend automatische Fortsetzung.
- **Abnahme (persönliches MVP):** Papierstapel in Canon, Taste drücken, Browser geschlossen, Gaming-PC aus. Später Gaming-PC hochfahren: vorbereitete Seiten werden gelesen, logisch gruppiert, klassifiziert und auf NAS gespeichert; begleitende Transcripts und Links korrekt. Keine verlorenen oder doppelten Dokumente. UI erklärt jeden Wartezustand.
- Spezifikation: alle Kernmodule.

## D – Weitere Eingabequellen und Speicherziele

### 11. PDF-/Ordnerimport und Batch-Neuordnung
- [ ] Einzelne PDFs, mehrere Dateien, Ordnerupload bzw. freigegebene Serverordner, Drag & Drop; kein zweiter Analysepfad.
- [ ] Stapelstatus, Simulation und Vorschau alter/neuer Pfade, sicherer Copy-/Move-Modus, Fehler und Wiederaufnahme.
- **Abnahme:** Altes Archiv testweise analysieren und neu sortieren; Simulation verändert nichts; Quellverlust bei fehlgeschlagener Ablage ausgeschlossen.
- Spezifikation: [DocumentScan](docs/document-scan.md), [DocumentStorage](docs/document-storage.md).

### 12. Kamera und Fotoupload
- [ ] Browser-Kamera, Mehrseitenaufnahme, Foto-Upload, mobile Vorschau und Wiederholung; Perspektive/EXIF und Qualität berücksichtigen.
- **Abnahme:** Smartphone über HTTPS/VPN nimmt mehrseitigen Brief auf; gleiche Pipeline und korrektes Resultat wie Scanner.
- Spezifikation: [DocumentScan](docs/document-scan.md), [UI](docs/ui.md).

### 13. Browser-Storage
- [ ] Einzel-PDF-Download mit vorgeschlagenem Namen und anklickbar kopierbarem Zielpfad.
- [ ] ZIP-Export mehrerer Dokumente in fertiger relativer Ordnerstruktur samt Transcripts/weiteren Begleitdateien; Linkfähigkeit/Fallback klären.
- [ ] Auswahl/Abruf von Jobs in UI, keine automatische NAS-Ablage im Browsermodus.
- **Abnahme:** Mehrere importierte/gescannte Dokumente liefern ein ZIP, das im Dokumentenstamm entpackt exakt korrekt organisiert ist.
- Spezifikation: [DocumentStorage](docs/document-storage.md).

### 14. Microsoft OneDrive
- [ ] Storage-Adapter und Konfiguration, Auth/Tokenbehandlung, PDF/Transcript und passende Verlinkungen soweit unterstützt; UI-Status.
- **Abnahme:** Dokument wird in korrekter OneDrive-Struktur abgelegt, temporärer Fehler sicher wiederholbar.

### 15. Google Drive
- [ ] Entsprechender Adapter inklusive nativer Verknüpfungen soweit unterstützt; UI-Konfiguration/-Status.
- **Abnahme:** Dokument, Transcript und zusätzliche Verweise liegen in korrekten Drive-Ordnern; Fehler bleiben sichtbar.

Cloud-Spezifikation: [DocumentStorage](docs/document-storage.md).

## E – Stabilisierung und optionale Erweiterungen

### 16. Stabilisierung
- [ ] Reale Dokumentvielfalt (Fotos, Handschrift, Tabellen, unleserliche Stellen, unsichere Datums-/Fristangaben), konsistente Gruppierung, Recovery und Speichersicherheit überprüfen.
- [ ] Ressourcennutzung am Mini-PC und Modellwechsel/Queue-Strategie am Gaming-PC optimieren, ohne andere Anwendungen unnötig zu blockieren.
- [ ] UI-Prüfung aller Module auf PC/Smartphone, de/en, sämtliche Themes und ohne Cookies; Konfigurations-/Betriebsdokumentation.
- **Abnahme:** Alltagstauglicher Betrieb, reproduzierbarer Neustart, keine versteckten manuellen Schritte im normalen Headless-Workflow.

### 17. Bereitstellung für Freunde (optional)
- [ ] Vor Freigabe sichere Authentifizierung und Isolation von Nutzern/Jobs/Regeln/Dateien/Downloads/Storage/Credentials; kein ungefragter NAS-Zugriff, vollständiges Cookie-Opt-in erhalten.
- [ ] Browsermodus und Upload/Kamera nutzerfreundlich bereitstellen.
- **Abnahme:** Anderer Nutzer kann eigene Dokumente verarbeiten/exportieren, erhält keinen Zugriff auf private Daten oder fremde Jobs.

### 18. Weitere Scanner und Veröffentlichung (optional, zuletzt)
- [ ] Weitere Adapter nur nach Bedarf; Installation, Dokumentation und Beispielregeln verbessern.
- [ ] Bei Interesse öffentliche Releases/Open Source und ggf. Vermarktung. Keine Pflicht für den Projekterfolg.

## Tracking

Eine Roadmap-Position erst als erledigt markieren, wenn ihr fachlicher Funktionsumfang und die UI-Abnahme erfüllt sind. Offene Hardware-/Provider-Fähigkeiten nicht als funktionierend ausgeben. Weitere Entscheidungen unter [docs/open-decisions.md](docs/open-decisions.md) nachhalten und nach Klärung in betroffenen Fachdateien aktualisieren.
