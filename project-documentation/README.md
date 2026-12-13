# AI-Assisted Scanner – Entwicklungsdokumentation

Stand: 2026-12-11. Diese Dokumentation ist die fachliche Grundlage für die Implementierung durch GitHub Copilot. Sie beschreibt eine geplante Anwendung, keinen bereits implementierten Zustand.

## Produktziel

Papier einlegen, Scan-Taste drücken und ein sauber aufbereitetes, verstandenes, sinnvoll benanntes und richtig abgelegtes Dokument erhalten. Die Anwendung ist scanner-first, lokal betreibbar und auch ohne geöffnete UI funktionsfähig. PDF-Import dient vor allem der Neuordnung vorhandener Archive; Smartphone-Kamera und Fotoupload ermöglichen das gelegentliche Scannen unterwegs.

Primär wird das Projekt für den eigenen Bedarf entwickelt: Mini-PC im Dauerbetrieb, Canon MAXIFY MB5150, Ollama auf dem zeitweise eingeschalteten Gaming-PC und NAS als Archiv. Weitere Scanner, Speicherziele und optional eine öffentliche Veröffentlichung sollen möglich sein, haben aber keine Vorrangstellung gegenüber dem zuverlässigen eigenen Workflow. Einnahmen sind optional.

## Lesereihenfolge

| Datei | Inhalt |
|---|---|
| [ROADMAP.md](ROADMAP.md) | Reihenfolge, Inkremente und praktisch prüfbare Abnahmen |
| [docs/architecture.md](docs/architecture.md) | Stack, Modulgrenzen, Workflow, Persistenz, Queue, Sicherheit |
| [docs/document-scan.md](docs/document-scan.md) | Scanner, Trigger, Kamera, Upload und Import |
| [docs/ai-evaluation.md](docs/ai-evaluation.md) | Bildverarbeitung, Vision-Transcript, Tool-Calling-Agent und Klassifizierung |
| [docs/document-storage.md](docs/document-storage.md) | NAS, Dateiformate, Links, PDF-/ZIP-Export, Cloud-Speicher |
| [docs/ui.md](docs/ui.md) | Responsivität, Sprache, Themes, Cookies, Status und Bedienung |
| [docs/open-decisions.md](docs/open-decisions.md) | Noch offene Entscheidungen und explizite Abgrenzungen |

## Leseregeln für Copilot

- Die fachlichen Dokumente definieren die Anforderungen; die Roadmap organisiert die Umsetzung. Sie ist keine alternative Spezifikation.
- Muss-Anforderungen sind verbindlich. Als „Vorschlag“, „Option“ oder „offen“ bezeichnete Details sind keine bereits getroffenen fachlichen Entscheidungen.
- Die vorhandenen Repository-Guidelines gelten. Diese Dokumentation wiederholt sie nicht.
- UI-first: Jedes Inkrement wird direkt über die Weboberfläche bedienbar und praktisch überprüfbar gemacht; die UI wird nicht auf einen abschließenden Implementierungsschritt verschoben.
- Bevor eine offene fachliche Entscheidung die Umsetzung blockiert, kläre sie zum jeweiligen Meilenstein. Reversible technische Details können im Rahmen der Repository-Guidelines gewählt werden. Halte die getroffene Entscheidung und neue Erkenntnisse in der Dokumentation fest.
- Diese Dokumentation ersetzt ältere Entwürfe im Chat: insbesondere kein Python/FastAPI-Backend, kein SQLite, keine interne REST-API und kein Zwang zu einem einzigen Modell mit Vision UND Tool Calling.

## Definition of Done

Der Hauptworkflow funktioniert im Dauerbetrieb auch mit ausgeschaltetem Gaming-PC und ohne Browser: Scannen, persistentes Warten, automatische Fortsetzung, Aufbereitung, Vision-Transcript, agentengesteuerte Einordnung und Speicherung im NAS. Die responsive UI ermöglicht interaktive Prüfung, manuelle Korrekturen und die Anzeige des Zustandes. Weitere Eingabequellen und Speicherziele werden gemäß Roadmap ergänzt. Fertige Dokumente bleiben auch ohne die Anwendung lesbar und sinnvoll organisiert; die Datenbank ist kein proprietäres Dokumentenarchiv.
