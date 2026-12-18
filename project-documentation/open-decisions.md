# Offene Entscheidungen und bewusst nachgelagerte Themen

Die folgenden Punkte werden beim jeweiligen Modul entschieden. Sie sind keine Aufforderung, vor dem ersten Inkrement sämtliche Details festzulegen. Die im Haupttext festgelegten Anforderungen gelten weiterhin.

## Fachliche Fragen

| Thema | Zu klären | Spätestens vor |
|---|---|---|
| Archivregeln | Regelsyntax, Priorität, Konfliktauflösung, Fallbacks, wie viel Freiheit der Agent bei neuen Ordnern erhält | Klassifizierung |
| Dateinamensschema | Platzhalter, Format, Umgang mit unbekanntem Datum, Kollisionen | Klassifizierung/Storage |
| Transcript | TXT oder Markdown, Darstellung von Tabellen/Seitenübergängen | Reading |
| Qualitätsprüfung | Schwellwerte, automatische Ablage mit Warnung vs. manuelle Prüfung, Rescan-Verhalten | Preprocessing/Headless |
| Gruppierung | Dokumentgrenzen in Stapeln/Importen; Zusammenführung über verschiedene Scan-Sitzungen hinweg | Classification |
| Aufbewahrung | Fachliche Hinweise/Belege, Rechtsraum und Nutzerkontext; ausschließlich beratend, niemals automatische Vernichtung | Classification |
| Metadaten | PDF-Felder und ggf. offene JSON-/andere Begleitdatei | Storage |
| Links | NAS-Linktyp, portable ZIP-Links/Referenzformat, Cloud-Fähigkeiten und Fallback | Jeweiliger Adapter |
| Batch-Neuordnung | Rekursion, Konflikte, Umgang mit schon richtig abgelegten Dokumenten, Umfang der Move-Funktion | Batch |
| Browser-Export | Auswahl/Bündelung von Exporten, vorgeschlagener Downloadpfad, ggf. optionaler Verzeichniszugriff | Browser Storage |
| Job-/Dateiaufbewahrung | Cleanup, Wiederaufnahmefenster, Dauer von vorbereiteten Downloads, Historie | Queue/Storage |
| Mehrbenutzerbetrieb | Authentifizierung ohne Cookie-Zwang, Zugriffs-/Datentrennung, eigene Regeln/Storage, sichere Freigabe für Freunde | Vor Freigabe für Dritte |
| Fristen/Handlungen | Anzeige ist vorgesehen; Erinnerungen, Kalender/Home Assistant sind zusätzliche mögliche Features, noch nicht beschlossen | Bei Erweiterung |

## Technische Fragen

- React-Framework mit passendem Server-Action-Konzept; Mechanismus für Statusaktualisierung und Dateiübertragungen unter Einhaltung der bestehenden Repository-Guidelines.
- Benennung/Dateischema der fertigen Dokumente im gemeinsamen Scan-Ordner (eine Datei = ein Dokument, Reihenfolge/Mehrseitigkeit, Metadaten) und Abgleich mit dem separaten Scan-Server. Die Anbindung selbst erfolgt über den gemeinsamen Ordner (`SCAN_INPUT_DIR`), nicht über eine Scanner-API.
- Bildverarbeitungsbibliotheken und geeignete Rotationserkennung (z. B. Tesseract als Hilfswerkzeug). Keine Festlegung auf OCR statt Vision.
- PDF-Rendering und PDF-Generierung, Textebene/Positionsdaten, Erhalt bereits bestehender PDF-Inhalte.
- Queue-Implementierung auf PostgreSQL, Recovery/Locking, Retry-Strategie, Worker-Topologie und Modellwechselstrategie.
- Konkrete OpenAI-kompatible Modellnamen und Fähigkeitenchecks, Bild-/Kontextlimits, genaue Tool-Schemas, Agentenschleifen. Getrennte Endpoints müssen möglich bleiben; Tool Calling ausschließlich für Classification verpflichtend, Vision ausschließlich für Reading verpflichtend.
- Cloud-Adapter: API vs. Mount, Authentifizierung und konkrete Providerfähigkeiten.
- Cookie-Namen, Ablaufzeiten/Attribute, aktuelle browserspezifische Ausnahme-Anleitungen und UI-Bibliothek/i18n. Vollständiges Opt-in, kein Tracking und System-Theme als Default stehen bereits fest.

## Nicht Teil des primären MVP

- Scanner-Hardware und deren Treiber/Scanneranbindung liegen beim separaten Scan-Server, nicht in dieser Anwendung; diese kennt nur den gemeinsamen Ordner.
- Plugin-SDK, Marketplace, universelle Import-/DMS-Plattform, native Desktop-/Mobile-App.
- Monetarisierung, SaaS oder öffentlicher Betrieb, automatische Werbung/Tracking (Letzteres ausdrücklich nicht erwünscht).
- Automatische WoL-Steuerung des Gaming-PCs, externe Scheduler/GPU-Lastregeln: nicht erforderlich; offline Queue ist der beschlossene Workflow.
- Unaufgefordert externe Nachrichten, Zahlungen, Kalenderereignisse oder Löschung von Archiv-/Papieroriginalen aufgrund KI-erkannten Handlungsbedarfs.
- Eventuelle Features wie Hot Folder, E-Mail-Import, Barcodes, Duplikaterkennung über semantische Ähnlichkeit, Versionierung, CLI und Home-Assistant-Anbindung wurden als Ideen diskutiert, nicht als verbindlicher Umfang beschlossen.

## Entscheidungen dokumentieren

Ergänze bei Umsetzung eines offenen Punkts das betroffene Fachmodul und halte Entscheidung, Gründe und Auswirkungen fest. Widerspreche nicht bestehenden Anforderungen, ohne die fachliche Änderung zu klären. Die Roadmap darf in kleinere Schritte zerlegt werden, solange jeder Schritt UI-first bleibt und das Hauptziel priorisiert.
