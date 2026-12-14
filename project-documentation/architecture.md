# Architektur und übergreifende Anforderungen

## Verbindlicher Stack

| Bereich | Festlegung |
|---|---|
| Frontend | React, responsive |
| Laufzeit Backend | Node.js |
| Programmiersprache | TypeScript für Frontend und Backend |
| Persistenz | PostgreSQL |
| ORM | Prisma |
| Datenvalidierung | Zod |
| Interne UI-Kommunikation | Server Actions |
| Externe Kommunikation | APIs, soweit erforderlich |
| Deployment | Docker Compose, dauerhaft laufend auf Mini-PC |
| AI | OpenAI-kompatible Schnittstelle, unabhängig konfigurierbare Modelle für Reading und Classification |
| Primärer AI-Host | Ollama auf Gaming-PC, nicht dauerhaft verfügbar |

Das React-Framework, die genaue Prozessaufteilung, Bibliotheken und der Mechanismus für Statusaktualisierung sind Implementierungsentscheidungen. Die interne UI-Kommunikation erfolgt gemäß Repository-Guidelines über Server Actions; keine parallele allgemeine REST-API für die UI. APIs sind für externe Anwendungen/Dienste gedacht. Prüfe erforderliche frameworkeigene Mechanismen für Dateiübertragungen und Status im Rahmen der Guidelines. Datenbankzugriffe erfolgen serverseitig über Prisma. Validiere Systemgrenzen, Upload-Metadaten, Konfiguration, Server-Action-Eingaben, Modellantworten und Tool-Argumente mit Zod.

## Fachliche Module

```text
React UI (PC / Smartphone)
        | Server Actions
Node.js – Orchestrierung, Konfiguration, Jobs
        |
DocumentScan
        | Rohseiten / importierte Dokumente
AIEvaluation
  ├─ DocumentPreprocessing (klassische Bildverarbeitung)
  ├─ DocumentReading (Vision-Modell)
  └─ DocumentClassification (Tool-Calling-Modell)
        | validierte Tool Calls / Ablageoperationen
DocumentStorage
        | PDF + Transcript + Metadaten + Verweise
NAS / Browser-Export / OneDrive / Google Drive
```

- **DocumentScan:** Erfassung, Quelladapter und Übergabe geordneter Seiten bzw. importierter Dokumente. Keine Klassifizierung oder Archivierung.
- **AIEvaluation:** Aufbereitung, Lesen und agentische Auswertung. Der Klassifizierungsagent veranlasst via Tools die Speicherung und Links; er erhält keinen direkten Dateisystemzugriff.
- **DocumentStorage:** Ausführung kontrollierter Speicheroperationen, ohne selbst fachlich zu klassifizieren. Alle Pfade sind logisch relativ zu einem autorisierten Archiv-Stamm.
- **Gemeinsame Infrastruktur:** Jobs, Persistenz, Zugriffskontrolle, Konfiguration, Status und Lifecycle liegen außerhalb der drei Fachmodule. Module kommunizieren über typisierte Schnittstellen.
- Scanner- und Storage-Adapter kapseln anbieterspezifische Details. Fähigkeiten können optional sein. Keine universelle Plugin-Plattform als Voraussetzung für den ersten funktionierenden Workflow.

## Ablauf und Betriebsmodi

1. Erfasse Seiten oder importiere PDF/Bilder. Weise IDs zu und speichere die Eingaben dauerhaft im Arbeitsbereich.
2. Bereite die Seiten ohne LLM auf (Rotation, Blank Detection, Qualitätsprüfung, etc.).
3. Vision-Modell liest die aufbereiteten Seiten und erstellt seitenbezogene Transcripts.
4. Tool-Calling-Modell gruppiert Seiten zu logischen Dokumenten, prüft Vollständigkeit, extrahiert Informationen, wendet Regeln an und veranlasst kontrollierte Speicheroperationen.
5. Interaktiver Modus: zeige Vorschau und Analyse; ermögliche Änderungen; führe die Ablage nach konfigurierter Freigabe aus. Headless: keine UI-Bestätigung im normalen Erfolgsfall.
6. Storage speichert PDF, Transcript und ggf. Metadaten/Links oder erstellt ein herunterladbares Exportergebnis.
7. Markiere erst nach verifiziertem Erfolg als abgeschlossen; bewahre Fehler und offene Prüfungen auf.

Eine Scan-Sitzung kann mehrere Dokumente enthalten; ein Dokument kann mehrere Seiten haben. Die Quelle (Scan/Import/Kamera) bestimmt nicht die spätere Verarbeitung. Bestehende PDF-Dateien sollen nicht unnötig rasterisiert oder in Qualität verschlechtert werden.

| Modus | Auslöser | Interaktion | Ausgabe |
|---|---|---|---|
| Interaktiv | UI, optional Hardware-Taste | Vorschau/Korrektur; Freigabe konfigurierbar | gewähltes Ziel |
| Headless | Scanner-Hardwaretrigger | keine UI erforderlich | NAS oder später geeignetes anderes serverseitiges Ziel |
| Browser | Kamera, Upload, ggf. serverseitiger Scan | Vorschau und Export | PDF bzw. ZIP |
| Batch | PDFs/Ordner | zunächst Analyse und Vorschau; danach gewählte Aktion | geordnete Dokumente oder ZIP |

Headless benötigt kein geöffnetes Browserfenster. Bei nicht ausreichend zuverlässiger Verarbeitung kann ein Dokument zur späteren Überprüfung zurückgehalten werden; der genaue Freigabemechanismus ist offen. Browser-Export erfordert zum Abruf einen Browser und ersetzt keine automatische NAS-Ablage.

## Persistenz und Datenmodell

PostgreSQL hält den verbindlichen Anwendungszustand, vermittelt durch Prisma. Das folgende Modell beschreibt fachliche Inhalte, keine fest vorgeschriebenen Tabellennamen:

- Erfassungssitzung/Importbatch: Quelle, Zeit, Modus, gewähltes Speicherziel, ursprüngliche Reihenfolge und Referenzen auf Eingaben.
- Seite: stabile ID, Originalreferenz, aufbereitete Referenz, Quellen-PDF und Seitennummer (sofern verfügbar), Rotation, Leerseitenentscheidung, Qualitätsbefunde, Transcript, Zuordnung und Reihenfolge im Dokument.
- Dokument: zugeordnete Seiten, Transcript, strukturierte Analyse, Warnungen, Freigabestatus, vorgeschlagener/überarbeiteter Ablageplan, Speicherergebnis.
- Job: Verarbeitungsstufe, Status, Versuche, Fehlergrund, Zeitpunkte, Abhängigkeiten, Zuordnung zu Sitzung/Dokument, Wiederaufnahmeinformation.
- Konfiguration: Scanner, Regeln, Namensschema, AI-Modelle, Speicherziele, Betriebsmodi. Zugangsdaten gesondert schützen.
- Historie: relevante Modell-/Regelkonfiguration (Version/Referenz), Ergebnisse, Korrekturen, Tool-Ergebnisse, Exportbelege und Fehler.

Empfohlene physische Speicherung: große PDF- und Bilddateien in persistenten Docker-Volumes, referenziert aus PostgreSQL; keine Verpflichtung zu Datenbank-BLOBs. Originalscans und Zwischenstände mindestens bis zum sicheren Abschluss erhalten, damit Fehler, entfernte Leerseiten oder Rotationen korrigierbar bleiben. Archivdateien liegen im gewählten Speicherziel. Retention für temporäre Daten und Jobhistorie ist noch zu entscheiden.

## Persistente Warteschlange

Der Mini-PC läuft permanent, der Gaming-PC ist optional verfügbar. Scanner, Upload und klassische Vorverarbeitung müssen unabhängig von Ollama funktionieren. Auch wenn ein Modell nicht erreichbar ist, bleibt der Job inkl. Daten erhalten und wird bei Wiederverfügbarkeit automatisch fortgesetzt.

Beispielzustände (Bezeichner sind Vorschläge):
```text
RECEIVED -> PREPROCESSING -> WAITING_FOR_READING -> READING
         -> WAITING_FOR_CLASSIFICATION -> CLASSIFYING
         -> READY_FOR_STORAGE (ggf. NEEDS_REVIEW)
         -> STORING -> COMPLETED
                      oder READY_FOR_DOWNLOAD (Browser)
```
Zusätzliche Warte-/Fehlerzustände für Quellen, Modell, Storage und manuelle Prüfung sind möglich. Eine Sitzung mit mehreren Dokumenten kann unterschiedliche Dokumentzustände besitzen.

- Stufenfortschritt persistent speichern. Nach Neustart incomplete Jobs sicher wiederaufnehmen, ohne bereits erfolgreich abgelegte Dokumente zu duplizieren.
- Scanneraufnahme nicht durch laufende Klassifizierung blockieren; Hardware exklusiv verwenden und konkurrierende Scananfragen geordnet behandeln.
- Reading und Classification dürfen unabhängig warten. Ein bereits gespeichertes Transcript kann ohne erneutes Lesen klassifiziert werden.
- Keine Annahme gleichzeitig geladener Modelle. Ressourcenschonender sequenzieller Betrieb ist die Ausgangsbasis; Batch-Lesen vor Klassifikation ist eine spätere Optimierung.
- Modell-/Endpoint-Ausfälle, Timeouts und temporäre Storage-Fehler mit angemessener Retry-Strategie behandeln; permanente Fehler sichtbar machen. Kein schneller Endlos-Retry.
- Speichervorgänge idempotent gestalten; Erfolg bzw. Teilerfolg dokumentieren. Daten erst löschen, wenn kein Verlust mehr droht.
- Queue-Zähler zeigen wartende Dokumente verständlich an, aktive Verarbeitung getrennt. Bei noch nicht gruppierten Seiten ist die exakte Anzahl logischer Dokumente unbekannt; in diesem Fall erfasste Scan-/Importjobs als solche zählen und bezeichnen.

## Status und Monitoring

Verfügbarkeit jeder Modellkonfiguration unabhängig prüfen (OpenAI-kompatible Schnittstelle; genauer Check ist Implementierungsentscheidung). Endpoint-Erreichbarkeit allein beweist weder korrekte Modellkonfiguration noch erforderliche Fähigkeiten. Unterscheide Netzwerkfehler, nicht verfügbares Modell, Authentifizierungsfehler und sonstige Fehler. Gesundheitsprüfung soll möglichst keine Modellladung/unnötige schwere Inferenz erzwingen.

- Grün: verfügbar und keine eigene aktive/ausstehende Evaluation für diese Stufe.
- Gelb: verfügbar, eigene Arbeit läuft oder wartet, mit Anzahl der wartenden Dokumente.
- Rot: erforderlicher Dienst/Modell nicht verfügbar, mit Anzahl wartender Dokumente und verständlichem Grund.
- Rot hat Vorrang vor Gelb. Der Busy-Status basiert mindestens auf eigenen Jobs. Fremdlast anderer Ollama-Clients nur anzeigen, wenn zuverlässig nachweisbar.
- Wenn beide Stufen denselben AI-Server verwenden, darf die Anwendung Ressourcen nicht unbeabsichtigt doppelt belegen. Status zeigt je Stufe/Modell den tatsächlichen eigenen Zustand.
- Scanner, Speicher und Jobs werden ebenfalls überwacht. UI zeigt Fehler und bietet Wiederholung bzw. Überprüfung.

## Betrieb und Schutz der Daten

- Primär lokale Verarbeitung im Heimnetz/VPN, keine ungewollte Cloud-Übertragung oder Telemetrie. Andere OpenAI-kompatible Anbieter und Cloud Storage können bewusst konfiguriert werden und würden Dokumentinhalte an diese Anbieter übertragen.
- AI-Endpunkte, Speicherziele und Regeln werden administrativ konfiguriert, nicht von Dokumentinhalten.
- Dokumente, Transcripts und Tool-Argumente sind nicht vertrauenswürdig. Keine Anweisungen aus Dokumenten ausführen; keine unbeschränkten Dateisystem-, Shell- oder Netzwerk-Tools.
- Zugangs- und Cloud-Tokens nur serverseitig; Logs dürfen keine Schlüssel oder unnötige sensible Dokumentinhalte enthalten.
- Alle Dateioperationen auf autorisierte Stammverzeichnisse bzw. Storage-Kontexte beschränken (auch Symlinks, Pfadnormalisierung und ZIP).
- Private Bereitstellung ist initialer Fokus. Vor Zugriff durch Freunde: Zugriffstrennung zwischen Nutzern, Jobs, Regeln, Downloads, Speicherzielen und Credentials sowie Authentifizierung klären. Keine implizite Freigabe des privaten NAS/Ordners.
- HTTPS für mobilen Kamerazugriff und sichere Nutzung einplanen; bestehender Reverse Proxy/VPN kann eingebunden werden.
- Keine automatische Löschung physischer Originale oder irreversiblen Aktionen aufgrund reiner AI-Einschätzung.
