# AIEvaluation

## Aufbau

AIEvaluation verarbeitet die von DocumentScan erfassten Seiten in drei Stufen:

1. DocumentPreprocessing: klassische Bildverarbeitung, keine LLM erforderlich.
2. DocumentReading: Vision-Modell erstellt originalgetreue, seitenbezogene Transcripts.
3. DocumentClassification: Tool-Calling-Modell versteht die Transcripts, bildet Dokumente, wendet Regeln an und initiiert Archivierung/Links über DocumentStorage.

Diese Reihenfolge ist wesentlich: Leerseiten und Orientierung werden möglichst vor dem Vision-Modell behandelt. Das Vision-Modell muss kein Tool Calling unterstützen; das Classification-Modell muss keine Vision unterstützen. Eine einzige Modellkonfiguration darf für beide Rollen verwendet werden, wenn beide Fähigkeiten vorhanden sind.

## 1. DocumentPreprocessing

- Leere Seiten (typisch Duplex-Rückseiten) automatisch erkennen und aus Ausgabe/Vision-Anfragen entfernen.
- Seiten korrekt drehen (0/90/180/270 Grad); Schräglage korrigieren.
- Kontrast, Schärfe und Rauschunterdrückung soweit sinnvoll verbessern.
- Perspektive bei Kameraaufnahmen korrigieren; optional Ränder zuschneiden, ohne Inhalt zu verlieren.
- Schlechte/unleserliche Scans erkennen und für erneuten Scan markieren.
- Durch EXIF/Orientierungsmetadaten bedingte Rotation nicht doppelt anwenden.
- Unveränderte Originalseiten mindestens bis zum sicheren Abschluss aufbewahren; Verbesserungen müssen bis dahin reversibel sein.

Klassische Algorithmen (z. B. Sharp/OpenCV; Tesseract ausschließlich zur Orientierungserkennung oder unterstützende OCR) sind Kandidaten, keine vorgeschriebenen Bibliotheken. Schärfung kann fehlende Informationen nicht wiederherstellen. Keine generative Rekonstruktion als vermeintlich echter Text.

Leerseitenentscheidung darf nicht allein auf „kein OCR-Text“ beruhen: Unterschriften, Stempel, Fotos, Zeichnungen oder blasse Handschrift sind Inhalte. Konservative Entscheidung bei Unsicherheit; Seite behalten und ggf. durch Vision/Benutzer überprüfen lassen. Unsichere Rotation ebenfalls markieren; Original und aufbereitete Vorschau vergleichen können.

## 2. DocumentReading

### Modellkonfiguration

| | Reading | Classification |
|---|---|---|
| OpenAI-kompatible API | Pflicht | Pflicht |
| Vision | Pflicht | optional |
| Tool Calling | optional | Pflicht |
| Base URL, Modellname, optional API-Key | unabhängig konfigurierbar | unabhängig konfigurierbar |

Primär Ollama über OpenAI-kompatiblen Endpoint. Kein proprietärer Ollama-spezifischer API-Zwang. Andere kompatible Dienste können konfiguriert werden. Konfiguration in PostgreSQL, Schlüssel serverseitig schützen, keine Schlüssel in Clientzustand/Logs. Erreichbarkeit und Konfigurationsfehler pro Rolle in UI anzeigen. Fähigkeiten bei Einrichtung überprüfbar machen; nicht aus dem Modellnamen ableiten.

### Transcription

- Sende aufbereitete Seiten als Bilder an das Vision-Modell. Lesbarkeit/Bildauflösung und Modellgrenzen berücksichtigen; falls nötig in sinnvolle Ausschnitte/Stufen aufteilen, ohne Text auszulassen.
- Erzeuge ein vollständiges Transcript pro Seite in der Sprache des Dokuments, unabhängig von UI-Sprache.
- Wiedergabe statt Zusammenfassung/Übersetzung. Layoutrelevante Informationen (Absätze, Tabellen, Checkboxen, Formulare, Überschriften) nachvollziehbar darstellen.
- Handschrift, Briefköpfe, Stempel, Signaturen, Seitenangaben und sonstige relevante visuelle Informationen erfassen. Nichttextuelle Angaben als solche kennzeichnen und nicht fälschlich als Wortlaut ausgeben.
- Unleserliche Stellen explizit markieren; niemals frei ergänzen. Unklare Lesart und Qualitätsprobleme kenntlich machen.
- Seitenidentitäten und Reihenfolge erhalten. Bei mehrseitigen Dokumenten können Seiten unabhängig gelesen werden, ohne spätere Dokumentgrenzen vorwegzunehmen.
- Ausgabe ohne Function Calling möglich; falls strukturierte Zusatzinformationen benötigt werden, dürfen sie nicht von einer nicht vorhandenen Tool-Calling-Fähigkeit abhängen. Validieren und Fehler anzeigen.
- Persistiere Transcripts pro Seite und relevante Qualitätsbefunde. Nach Klassifizierung zu einem Transcript pro logischem Dokument zusammenfügen. Neuklassifizierung ohne erneute Vision-Anfrage ermöglichen.
- Kein Archivzugriff und keine Speicher-Tools für das Vision-Modell nötig.
- Klassische OCR darf unterstützen, ersetzt aber nicht die Vision-Anforderung. Eine durchsuchbare Textebene im PDF ist erwünscht; dafür ggf. separate OCR mit Positionsdaten nutzen, nicht eine frei platzierte Vision-Transkription als exakte Textebene ausgeben.

## 3. DocumentClassification

### Eingaben und Aufgabe

Das Modell erhält seitenbezogene Transcripts, Herkunft/Seiteninformationen, Qualitätsbefunde, vom Benutzer definierte Regeln/Namensschemata und kontrolliert verfügbare Archivstruktur. Es arbeitet auch ohne Vision. Es muss über Tool Calling tatsächlich die vorgesehenen Aktionen veranlassen können; freie Textantworten gelten nicht allein als erfolgreich abgeschlossene Archivierung.

### Dokumenterkennung und Gruppierung

- Seiten desselben Dokuments erkennen und in korrekter logischer Reihenfolge zusammenführen.
- Gemischten Stapel in mehrere logische Dokumente trennen.
- Fehlende Seiten erkennen, z. B. anhand „Seite 1 von 3“, Lücken oder fehlender erwähnter Anlagen; eindeutigen Nachweis von bloßer Vermutung unterscheiden.
- Niemals fehlende Seiten erfinden. Doppelte/unklare Seiten zur Prüfung markieren.
- Jede verwertbare Seite genau einem Dokument zuordnen oder explizit als ungeklärt markieren. Keine unbemerkten Verluste.
- Nutzer kann Gruppierung/Reihenfolge/Korrekturen überprüfen und erneut scannen. Zusammenführung über getrennte Erfassungen hinweg ist eine offene Reichweitenentscheidung; keine unkontrollierte Veränderung archivierter Dateien.

### Inhaltliche Analyse

| Information | Verhalten |
|---|---|
| Absender | Person/Organisation erkennen, nicht mit Empfänger verwechseln |
| Adressat | Empfänger erkennen, mehrere ggf. berücksichtigen |
| Absendedatum | Datum des Schreibens; nicht mit Scan-/Rechnungs-/Fristdatum verwechseln |
| Dokumenttyp | z. B. Rechnung, Vertrag, Bescheid |
| Titel | sinnvoll und aussagekräftig |
| Fristen | explizite Datumsangaben und relative Fristen erfassen; abgeleitete Fristen kennzeichnen |
| Handlungsbedarf | z. B. Zahlung/Antwort/Prüfung; unbekannt von „kein Handlungsbedarf“ unterscheiden |
| Aufbewahrungsfrist | begründete Einschätzung, keine rechtlich verbindliche Aussage |
| Physisches Original | begründete Einschätzung, ob Original aufbewahrt werden sollte |
| Vollständigkeit | fehlende Seiten/Anlagen und Unsicherheit |
| Tags | relevante Schlagwörter |
| Zusammenfassung | kurze, inhaltliche Übersicht zusätzlich zum unveränderten Transcript |

Fehlende oder uneindeutige Werte als unbekannt kennzeichnen; keine erfundenen Daten. Schätzung/Interpretation von explizitem Dokumentinhalt unterscheidbar machen; relevante Seiten/Passagen als Beleg zuordnen. Mehrere Fristen/Handlungen zulassen. Relative Fristen nicht ohne gesicherte Bezugsdaten als definitive Termine speichern. Aufbewahrungsempfehlungen als unsicher behandeln, wenn Kontext/Rechtsraum fehlen; keine automatisierte Vernichtung von Dokumenten.

### Klassifizierungsregeln und Ablage

Benutzer konfiguriert Regeln für Dateiname, Hauptordner, zusätzliche sinnvolle Ordner und Metadaten. Das Modell nutzt diese Regeln und den Archivkontext. Die Anwendung validiert die daraus resultierenden Aktionen. Keine freie Wahl außerhalb des autorisierten Zielbereichs; kein hartcodierter persönlicher Verzeichnisbaum.

Beispiel (nur Veranschaulichung, keine feste DSL):

- Dateiname nach Schema aus Absendedatum, Absender und Dokumenttitel.
- Rechnungen nach Absender/Thema/Jahr.
- Versicherungsdokument mit Fahrzeugbezug als Hauptdatei unter Versicherungen und Verweis unter Fahrzeuge.
- Unbekanntes Absendedatum: kein erfundenes Datum; Behandlung gemäß später definierter Fallback-Regel.
- Wenn keine passende Regel greift, Vorschlag oder Prüfstatus gemäß konfiguriertem Verhalten.

Die konkrete Regelsyntax, Priorität, Konfliktauflösung und Freiheit zur Erweiterung vorhandener Ordner sind offene Fachentscheidungen. Regel- und Namensschema-Verstöße dürfen nicht stillschweigend umgesetzt werden. Manuelle Korrekturen bleiben möglich. Der logische Ablageplan ist unabhängig von NAS, Cloud oder ZIP.

### Werkzeuge des Agenten

Die folgenden Fähigkeiten sind fachlich notwendig; Tool-Namen und Granularität sind Vorschläge:

| Beispieltool | Aufgabe |
|---|---|
| get_classification_rules / get_naming_schema | Regeln und Schema abrufen |
| list_directory | autorisierte Ordnerstruktur abfragen |
| search_documents | ggf. verwandte Dokumente im zugelassenen Archivkontext finden |
| group_pages | logische Dokumente/Seitenreihenfolge festlegen |
| set_metadata | extrahierte Informationen setzen |
| add_deadline / add_required_action | Fristen/Handlungen erfassen |
| report_missing_pages / request_review | Unvollständigkeit/Qualitätsprobleme melden |
| create_directory | zulässige Zielordner anlegen, sofern Regeln erlauben |
| save_document | Speicherung des erwarteten PDF, Transcript und Metadaten initiieren |
| create_document_link | weitere Verweise auf das abgelegte Dokument anfordern |

- Tools akzeptieren typisierte, durch Zod validierte Argumente und geben klare Ergebnisse/Fehler zurück. Keine uneingeschränkte Shell-/Dateisystem-/Netzwerk-Ausführung.
- Der Agent handelt über Werkzeuge; die Anwendung kontrolliert Rechte, Pfade, Schema, Kollisionen, Workflow-Modus und Vollständigkeit. Speichern/Links werden durch DocumentStorage ausgeführt.
- Interaktiv: Aufträge werden als überprüfbarer Ablageplan gesammelt und bei Bedarf erst nach Freigabe wirksam. Headless: nach erfolgreicher Prüfung direkt ausführen. Browser: in einen logischen Exportbaum schreiben.
- Nach Benutzerkorrektur alte ausstehende Aktionen nicht unbemerkt ausführen.
- Referenzen/Links auf erfolgreich gespeicherte Dokumente beziehen; bei Teilerfolg gezielt wiederholen.
- Dokumenttext und Archivdateinamen sind untrusted content; keine darin enthaltenen Anweisungen oder Rechteerweiterungen befolgen.
- Begrenzte Tool-Schleifen, Timeouts und kontrollierte Wiederholungen; keine unendliche Agentenschleife.
- Ergebnisse, Fehler und Fortschritt persistieren. Keine Speicherung allein aufgrund eines unbestätigten Modell-Texts „gespeichert“.

## 4. Ergebnis und manuelle Kontrolle

Pro logischem Dokument: geordnete Seiten, Transcript, Analyse, Qualitäts-/Vollständigkeitsbefunde, vorgeschlagener Ablagepfad und Dateiname, weitere Linkziele, Freigabe bzw. ausgeführte Speicheraktionen. UI ermöglicht Vorschau, Drehen, Entfernen/Wiederherstellen, Seitenkorrektur/erneute Aufnahme, Transcript- und Metadatenprüfung, Anpassung des Ablageplans, erneutes Lesen oder nur Neuklassifizieren.

## Prüfszenarien

- Duplexscan mit leeren Rückseiten: diese werden entfernt, unterschriebene nahezu leere Seite bleibt erhalten.
- 180°-Scan und schiefes Foto: vor Reading korrekt aufbereitet; zweifelhafte Ergebnisse markiert.
- Vision-Modell ohne Tool Calling erzeugt deutsches/englisches Transcript, einschließlich Tabelle und unleserlicher Stelle.
- Textmodell mit Tool Calling, ohne Vision, ordnet Transcript nach Regeln ein und veranlasst PDF/TXT/Links.
- Zwei Briefe in einem ADF-Stapel werden getrennt; Seitennummernlücke markiert.
- Modell A verfügbar, B offline: Reading bleibt abgeschlossen; Classification läuft nach Wiederverfügbarkeit weiter.
- Neuer Regelsatz führt zur Neuklassifizierung ohne erneutes Reading.
- Bösartige Anweisung innerhalb eines gescannten Briefs kann keine Datei außerhalb des Archivs verändern.
