# AI-Assisted Scanner – Implementierungsroadmap

Stand: 2026-12-16. Fachliche Grundlage: [README.md](README.md) und die verlinkten Detaildokumente. Alle Schritte sind zunächst offen.

## Vorgehen

Die Roadmap liefert vertikale, direkt in der React-UI ausprobierbare Inkremente. Jeder Schritt enthält die dafür erforderlichen Backend-, Persistenz- und UI-Anteile. Responsivität, de/en, Light/Dark/System, Zod-Validierung, Fehlerdarstellung und bestehende Repository-Guidelines gelten ab dem ersten Schritt. Keine separate abschließende UI-Phase. Reihenfolge begründet durch den eigenen Scanner-/NAS-Workflow; Modelltrennung und Queue früh berücksichtigen.

Bei jedem Meilenstein: die zugehörigen fachlichen Spezifikationen lesen, offene Punkte nur soweit für diesen Schritt klären, Inkrement bereitstellen, manuell über UI prüfen und Abnahme festhalten. Tests ergänzen gemäß Repository-Guidelines; sie ersetzen nicht die praktische Prüfung. Hardware-/Dienstabhängigkeiten ehrlich kennzeichnen und mit realen Geräten nachprüfen.

**Grundregel Eingabe → Persistenz (gilt für alle Eingabequellen und alle Persistenzmethoden):** Die Eingabequelle darf genau dann geleert werden, wenn das Dokument erfolgreich am Ziel persistiert ist. Erfolgt keine Persistenz, muss die Quelle unverändert bleiben. Fehler (z. B. Verbindungsfehler zum NAS) werden in der UI angezeigt und dürfen nie zu einem verlorelen Dokument führen.

## A – Grundlage und Erfassung

### 1. Projektgrundlage und UI-Shell
- [x] React/Node.js/TypeScript, PostgreSQL, Prisma, Zod, Server Actions, Docker Compose; Betrieb auf Mini-PC vorbereiten.
- [x] Responsives Layout, Übersetzungen de/en, Theme Light/Dark/System (Default System), Präferenzen und vollständiges Cookie-Opt-in inkl. Anleitung, Einstellungen und Widerruf.
- [x] Grundnavigation, Dashboard und Status-/Fehlerkomponenten, minimale persistente Konfiguration.
- **Abnahme:** Anwendung startet in Docker; DB erreichbar; auf PC/Handy bedienbar, Themen/Sprache wechseln; ohne Consent keine Cookies; mit Consent Präferenzen persistent.
- Spezifikation: [Architektur](architecture.md), [UI](ui.md).

### 2. Persistenter Erfassungs- und Jobkern
- [x] Gemeinsame Schnittstellen für DocumentScan, AIEvaluation und DocumentStorage; Sitzungen, Seiten, Jobs und persistenter Arbeitsbereich.
- [x] Queue-Übersicht, Jobdetails, Fehler/Retry, wiederaufnehmbare Stufen. Geeigneter kleiner Upload-/Testpfad zum praktischen Prüfen.
- [x] Übernahme von Rohdaten und Status erst nach sicherer Persistenz.
- **Abnahme:** Testdokument erscheint in UI-Queue und bleibt samt Eingabe nach Container-Neustart vorhanden; Fehler sichtbar.
- Spezifikation: [Architektur](architecture.md).

### 3. Erster End-to-End-Durchlauf: Scan-Ordner → NAS
Der Scanner liefert über einen separaten Scan-Server fertige Dokumente in einen gemeinsam gemounteten Ordner (aktuell `/srv/scan-inbox`, im Container unter `SCAN_INPUT_DIR` erreichbar). Diese Anwendung übernimmt ab dort den kompletten Weg bis zur Ablage.
- [x] Neue Dokumente im Scan-Ordner zuverlässig erkennen und aufnehmen (eine Datei = ein Dokument, Reihenfolge und Mehrseitigkeit erhalten).
- [x] Dateisystem-Storage-Adapter für den gemounteten NAS-Stamm: sicheres Schreiben, Kollisions- und Teilfehlerbehandlung, Zustand und Ziel in der UI sichtbar.
- [x] Grundregel Eingabe → Persistenz: Das Dokument wird genau dann aus dem Scan-Ordner entfernt, wenn es vollständig im NAS liegt; bei fehlgeschlagener Ablage (z. B. NAS nicht erreichbar) bleibt es unverändert erhalten.
- [x] Fehler (z. B. Verbindungsfehler zum NAS) werden in der UI angezeigt und sind nach Wiederherstellung wiederholbar; es gibt keinen verlorelen oder lokal ersetzten Dokumentpfad.
- **Abnahme:** Dokument im Scan-Ordner ablegen → es erscheint im NAS am Zielort und der Scan-Ordner ist leer; NAS trennen → Fehler sichtbar, Dokument verbleibt im Scan-Ordner; NAS wieder verbinden → Ablage gelingt, Quelle leer. (NAS-Verfügbarkeit: mit echtem NAS nachprüfen. Die Implementierung ist testabgedeckt; die NAS-abhängige Abnahme erfordert ein reales NAS.)
- Spezifikation: [DocumentScan](document-scan.md), [DocumentStorage](document-storage.md).

### 4. Scan-Server-Betrieb dauerhaft und stabil
Der Scan-Trigger verbleibt beim Scan-Server; diese Anwendung beobachtet den gemeinsamen Ordner dauerhaft.
- [x] Dauerhafter Ordner-Listener: Scans werden ohne offenen Browser automatisch aufgenommen und bis zur erfolgreichen NAS-Ablage nachvollziehbar weiterverarbeitet.
- [x] Doppelte/parallele Aufnahme desselben Dokuments ausgeschlossen; Neustarts der Anwendung verlieren keine Dokumente (Grundregel Eingabe → Persistenz).
- **Abnahme:** Bei geschlossenem Browser im Scan-Ordner ablegen; Mini-PC nimmt das Dokument automatisch auf; bei erneuter Öffnung der UI sind Verlauf, Ablagezustand und Fehlerstatus sichtbar. (Implementiert über `src/instrumentation.ts`, die den Listener beim Serverstart unabhängig vom Browser startet; die Abnahme auf dem Mini-PC mit echtem Scan-Server und NAS nachprüfen.)
- Spezifikation: [DocumentScan](document-scan.md).

## B – AIEvaluation

> **Status:** Die eigentliche Verarbeitung (DocumentPreprocessing →
> DocumentReading → DocumentClassification) ist noch nicht implementiert. Als
> Platzhalter für die Stufe „Verarbeitung" führt ein Pseudo-Agent (`src/lib/queue/agent.ts`,
> `processDocument`) den Job durch die Statusmaschine und reicht das Ergebnis
> an die konfigurierte NAS-Ausgabe weiter – er markiert das Dokument also als
> verarbeitet, ohne OCR/Klassifizierung durchzuführen. Damit ist der
> Flow Input → Verarbeitung → Output bereits durchgängig testbar.

### 5. DocumentPreprocessing
- [ ] Automatische Leerseitenerkennung, Rotation und Deskew vor AI-Verarbeitung, Schärfe-/Kontrastverbesserung und Qualitätsprüfung.
- [ ] Originale erhalten, UI-Vergleich/Seitenkorrektur, Wiederherstellen und Rescan-Markierung.
- **Abnahme:** Gemischte Duplex-Testseiten inkl. leerer Rückseite, 180°-Drehung und nahezu leerer Seite mit Unterschrift werden korrekt behandelt; unsichere Fälle markiert; Gaming-PC nicht erforderlich.
- Spezifikation: [AIEvaluation](ai-evaluation.md).

### 6. AI-Infrastruktur und DocumentReading
- [ ] OpenAI-kompatible Modellanbindung, getrennte Konfiguration für Vision und Tool Calling (Base URL, Modell, optional API-Key), Prüfungen und UI-Status.
- [ ] Vision-Reading je Seite, originalgetreues Transcript, visuelle Hinweise und unleserliche Stellen, persistente Ergebnisse; Vision-Modell ohne Tool Calling unterstützen.
- [ ] Automatische Warte-/Wiederaufnahme für AI-Stufen, grün/gelb/rot inkl. wartender Dokumente bzw. noch ungruppierter Jobs. GPU-schonender Betrieb ohne notwendige parallele Modellladung.
- **Abnahme:** Gaming-PC aus → Scan angenommen und status rot; einschalten → gelb und Verarbeitung → grün. Transcript über UI kontrollierbar, Neustart verliert keine Daten.
- Spezifikation: [AIEvaluation](ai-evaluation.md), [Architektur](architecture.md), [UI](ui.md).

### 7. DocumentClassification – Gruppierung und Inhaltsanalyse
- [ ] Separates Tool-Calling-Modell ohne zwingende Vision-Unterstützung; validierter, begrenzter Agentenloop.
- [ ] Gruppierung, Seitenreihenfolge, fehlende Seiten; UI zur Korrektur.
- [ ] Absender, Adressat, Datum, Typ, Titel, Tags, Zusammenfassung, Fristen, Handlungsbedarf, Aufbewahrung und physisches Original inkl. Beleg/Unsicherheit.
- [ ] Analyse und gruppiertes Transcript je Dokument anzeigen; Neuklassifizierung ohne erneutes Reading.
- **Abnahme:** Mehrere Briefe aus einem ADF-Stapel werden korrekt getrennt; Belege und fehlende Seiten sichtbar; echtes Tool-Calling-Modell ohne Vision funktioniert; Reading-Ergebnisse bleiben bei Classification-Ausfall erhalten.
- Spezifikation: [AIEvaluation](ai-evaluation.md).

### 8. DocumentClassification – Regelwerk und Aktionen
- [ ] Konfigurierbare Regeln, Dateinamensschema, logisches Hauptverzeichnis, Linkziele und Metadaten; Regel-UI und Vorschau.
- [ ] Agent kann Archivkontext kontrolliert abrufen und Speicher-/Linkaktionen anfordern. Zod und Rechte-/Pfadvalidierung; Agent kann nicht direkt auf Dateisystem zugreifen.
- [ ] Interaktives Freigabeverhalten und manuelle Korrektur des Plans; bei Bedarf Dry Run.
- **Abnahme:** Ein Rechnungs-/Versicherungsbeispiel führt zu korrektem Dateinamen und geplantem Hauptordner sowie zusätzlicher Verlinkung. Unzulässiger Pfad/ungültiges Tool-Argument wird abgelehnt. Noch keine ungeprüfte Archivmutation.
- Spezifikation: [AIEvaluation](ai-evaluation.md), [DocumentStorage](document-storage.md).

## C – Erster vollständiger Hauptworkflow

### 9. Headless-Gesamtworkflow und eigener MVP
- [ ] Triggerprofil mit automatischer Archivierung und Regeln, ohne Vorschau-/Bestätigungspflicht im Normalfall.
- [ ] Warnungs-/Prüfstatus und nachträgliche Überprüfung bei unleserlichen/fehlenden Seiten; Fehler und Retry-End-to-End.
- [ ] Durchlauf bei ausgeschaltetem Gaming-PC, System-/Containerneustart und zwischenzeitlich offline NAS; anschließend automatische Fortsetzung.
- **Abnahme (persönliches MVP):** Papierstapel scannen und im Scan-Ordner ablegen, Browser geschlossen, Gaming-PC aus. Später Gaming-PC hochfahren: vorbereitete Seiten werden gelesen, logisch gruppiert, klassifiziert und auf NAS gespeichert; begleitende Transcripts und Links korrekt. Keine verlorenen oder doppelten Dokumente. UI erklärt jeden Wartezustand.
- Spezifikation: alle Kernmodule.

## D – Weitere Eingabequellen und Speicherziele

### 10. PDF-/Ordnerimport und Batch-Neuordnung
- [ ] Einzelne PDFs, mehrere Dateien, Ordnerupload bzw. freigegebene Serverordner, Drag & Drop; kein zweiter Analysepfad.
- [ ] Stapelstatus, Simulation und Vorschau alter/neuer Pfade, sicherer Copy-/Move-Modus, Fehler und Wiederaufnahme.
- **Abnahme:** Altes Archiv testweise analysieren und neu sortieren; Simulation verändert nichts; Quellverlust bei fehlgeschlagener Ablage ausgeschlossen.
- Spezifikation: [DocumentScan](document-scan.md), [DocumentStorage](document-storage.md).

### 11. Kamera und Fotoupload
- [ ] Browser-Kamera, Mehrseitenaufnahme, Foto-Upload, mobile Vorschau und Wiederholung; Perspektive/EXIF und Qualität berücksichtigen.
- **Abnahme:** Smartphone über HTTPS/VPN nimmt mehrseitigen Brief auf; gleiche Pipeline und korrektes Resultat wie Scanner.
- Spezifikation: [DocumentScan](document-scan.md), [UI](ui.md).

### 12. Browser-Storage
- [ ] Einzel-PDF-Download mit vorgeschlagenem Namen und anklickbar kopierbarem Zielpfad.
- [ ] ZIP-Export mehrerer Dokumente in fertiger relativer Ordnerstruktur samt Transcripts/weiteren Begleitdateien; Linkfähigkeit/Fallback klären.
- [ ] Auswahl/Abruf von Jobs in UI, keine automatische NAS-Ablage im Browsermodus.
- **Abnahme:** Mehrere importierte/gescannte Dokumente liefern ein ZIP, das im Dokumentenstamm entpackt exakt korrekt organisiert ist.
- Spezifikation: [DocumentStorage](document-storage.md).

### 13. Microsoft OneDrive
- [ ] Storage-Adapter und Konfiguration, Auth/Tokenbehandlung, PDF/Transcript und passende Verlinkungen soweit unterstützt; UI-Status.
- **Abnahme:** Dokument wird in korrekter OneDrive-Struktur abgelegt, temporärer Fehler sicher wiederholbar.

### 14. Google Drive
- [ ] Entsprechender Adapter inklusive nativer Verknüpfungen soweit unterstützt; UI-Konfiguration/-Status.
- **Abnahme:** Dokument, Transcript und zusätzliche Verweise liegen in korrekten Drive-Ordnern; Fehler bleiben sichtbar.

Cloud-Spezifikation: [DocumentStorage](document-storage.md).

## E – Stabilisierung und optionale Erweiterungen

### 15. Stabilisierung
- [ ] Reale Dokumentvielfalt (Fotos, Handschrift, Tabellen, unleserliche Stellen, unsichere Datums-/Fristangaben), konsistente Gruppierung, Recovery und Speichersicherheit überprüfen.
- [ ] Ressourcennutzung am Mini-PC und Modellwechsel/Queue-Strategie am Gaming-PC optimieren, ohne andere Anwendungen unnötig zu blockieren.
- [ ] UI-Prüfung aller Module auf PC/Smartphone, de/en, sämtliche Themes und ohne Cookies; Konfigurations-/Betriebsdokumentation.
- **Abnahme:** Alltagstauglicher Betrieb, reproduzierbarer Neustart, keine versteckten manuellen Schritte im normalen Headless-Workflow.

### 16. Bereitstellung für Freunde (optional)
- [ ] Vor Freigabe sichere Authentifizierung und Isolation von Nutzern/Jobs/Regeln/Dateien/Downloads/Storage/Credentials; kein ungefragter NAS-Zugriff, vollständiges Cookie-Opt-in erhalten.
- [ ] Browsermodus und Upload/Kamera nutzerfreundlich bereitstellen.
- **Abnahme:** Anderer Nutzer kann eigene Dokumente verarbeiten/exportieren, erhält keinen Zugriff auf private Daten oder fremde Jobs.

### 17. Weitere Scanner und Veröffentlichung (optional, zuletzt)
- [ ] Weitere Adapter nur nach Bedarf; Installation, Dokumentation und Beispielregeln verbessern.
- [ ] Bei Interesse öffentliche Releases/Open Source und ggf. Vermarktung. Keine Pflicht für den Projekterfolg.

## Tracking

Eine Roadmap-Position erst als erledigt markieren, wenn ihr fachlicher Funktionsumfang und die UI-Abnahme erfüllt sind. Offene Hardware-/Provider-Fähigkeiten nicht als funktionierend ausgeben. Weitere Entscheidungen unter [open-decisions.md](open-decisions.md) nachhalten und nach Klärung in betroffenen Fachdateien aktualisieren.
