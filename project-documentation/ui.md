# Web-UI

## Grundanforderungen

React-Webanwendung. Jede neu implementierte Funktion wird direkt über die Oberfläche nutzbar und manuell überprüfbar gemacht (UI-first). Oberfläche beim ersten Inkrement responsiv, zweisprachig und themenfähig einrichten.

- Vollständige Bedienbarkeit auf PC und Smartphone, ggf. Tablet.
- Gemeinsame Codebasis für alle Geräte. Layout passt sich an Bildschirmgröße an. Maus, Tastatur und Touch unterstützen; keine ausschließlich per Hover erreichbaren Funktionen.
- Vorschau mit Zoom, Seitenwechsel, verständlichen Bedienelementen; Dokumentfarben nicht an UI-Theme anpassen.
- Stimmige Kontraste, sichtbare Zustände, verständliche Fehler und Ladeanzeigen.
- Interne UI-Kommunikation über Server Actions gemäß Projektarchitektur. Polling/frameworkeigene Aktualisierung prüfen; keine separate interne REST-API.
- Keine offene UI für fortlaufende Verarbeitung erforderlich.

## Navigation und Funktionsbereiche

Die genaue Gestaltung bleibt frei; keine feste Seitenstruktur/layout vorgegeben. Folgende Funktionen müssen über die UI erreichbar sein:

| Bereich | Funktionen |
|---|---|
| Dashboard | Scannerstatus, beide AI-Modellstatus, Queue und letzte Dokumente; primäre Aktion „Dokument scannen“ |
| Scannen | Scanner wählen/konfigurieren, Scan starten, Kamera, Fotoupload |
| Vorschau | Seiten anzeigen/zoomen, drehen, entfernen/wiederherstellen, umordnen, erneut scannen/fotografieren |
| Analyse | Transcript je Seite/Dokument, erkannte Metadaten, Warnungen und Unsicherheiten, manuelle Korrekturen |
| Gruppierung | Dokumentgrenzen und Reihenfolge prüfen/anpassen; fehlende Seiten anzeigen |
| Ablage | Dateiname, Pfad, Links, Zielmedium, Bestätigung/automatische Ablage, Download |
| Fristen & Handlungsbedarf | erkannte Fristen, Belege, Empfehlungen zur Aufbewahrung |
| Queue | Fortschritt je Stufe, wartende/aktive Jobs, Fehler, manuelle Wiederholung und Überprüfung |
| Import | einzelne/mehrere PDFs, Ordner, Dry Run und vorgeschlagene Neuordnung |
| Einstellungen | Quellen, Scannerprofil/Trigger, AI-Modelle, Regeln, Dateinamensschema, Speicherziele, Betriebsmodi, UI-Präferenzen und Cookies |

Interaktiv kann der Nutzer Vorschau, Transcript, Gruppierung, Analyse und Ablageplan prüfen und vor Speichern verändern. Erneute Analyse oder nur Neuklassifizierung ermöglichen. Headless-Jobs laufen ohne Browser; ihre Ergebnisse/Probleme können später in der UI geprüft werden.

## Statusanzeige

Scanner und Storage sichtbar anzeigen. AI-Status pro Rolle DocumentReading und DocumentClassification, unabhängig konfigurierbar, verständlich benannt. Bei Ollama darf der Providername angezeigt werden. Alle Farben mit Text/Icon kombinieren.

| Farbe | Zustand | Beispiel |
|---|---|---|
| Grün | Dienst/Modell verfügbar, keine eigenen ausstehenden oder aktiven Jobs | Ollama verfügbar – 0 Dokumente warten |
| Gelb | Dienst verfügbar, eigene Verarbeitung läuft oder wartet | Ollama beschäftigt – 12 Dokumente in der Warteschlange |
| Rot | benötigter Dienst/Modell nicht verfügbar | Ollama nicht verfügbar – 12 Dokumente warten |

Zähler für wartende Dokumente, aktive Verarbeitung separat; vor Dokumentgruppierung ggf. Anzahl der Scan-Jobs ausdrücklich als solche kennzeichnen. Rot priorisieren. Fremdbelegung durch andere Apps nur behaupten, wenn nachweisbar. Ein neuer Scan bleibt auch dann möglich, wenn rot oder gelb angezeigt wird. Wartegrund und Fortschritt erklären, damit eine Verzögerung nicht als Hänger wahrgenommen wird.

## Internationalisierung

- UI-Kataloge liegen als `translations/<locale>.json`; die verfügbaren Locale-IDs werden aus den JSON-Dateinamen erkannt.
- UI auf Deutsch (`de_DE`) und Englisch (`en_GB`).
- Zentral verwaltete Übersetzungen für sämtliche sichtbaren Texte, Tooltips, Status, Fehler, Zod-/Validierungsmeldungen und Dialoge.
- Sprache jederzeit in UI umschaltbar. Default aus Browsersprache; Englisch als Fallback, falls weder Deutsch noch Englisch erkannt wird.
- Datum/Zeit/Zahlen lokalisiert anzeigen; interne Datenformate unabhängig davon.
- Weitere Sprachen später ohne Architekturumbau möglich.
- Dokument-/Transcript-Sprache unabhängig von UI. Transcript nicht übersetzen. Namen/Ablageregeln nicht automatisch durch Sprachwechsel verändern.
- Sprache mit Consent in Cookie speichern, ohne Consent nur flüchtig.

## Themes

| Auswahl | Verhalten |
|---|---|
| System (Default) | übernimmt Farbschema des Betriebssystems/Browsers über prefers-color-scheme |
| Light | überschreibt System mit hellem Theme |
| Dark | überschreibt System mit dunklem Theme |

- System ist bei Erstbesuch und fehlendem/ungültigem Cookie der Default.
- In System-Modus Änderungen unmittelbar übernehmen, ohne Reload.
- Manuelle Auswahl gilt bis zur expliziten Rückkehr zum System-Modus bzw. Verlust der Einstellung.
- Mit Consent browser-/gerätespezifisch in Cookie speichern; ohne Consent flüchtig.
- Zentrale Theme-Tokens, Kontraste und Statusfarben in allen Modi. Beim initialen Rendern Aufblitzen des falschen Themes vermeiden. Dokumentenvorschau bleibt farblich originalgetreu.

## Cookies und Consent

### Prinzip

Kein Marketing, keine Analyse, kein Tracking. Cookie-Banner dient primär der Information über tatsächliche gespeicherte Werte und Hilfe zur dauerhaften Aufbewahrung im Browser. Consent ist zusätzlich verbindlich. Ohne explizite Zustimmung keinerlei Cookies setzen, ausdrücklich auch keine technisch notwendigen. Keine Umgehung durch LocalStorage, SessionStorage oder alternative persistente Client-Speicher für diese Präferenzen.

Serverseitige notwendige Jobpersistenz (PostgreSQL/Arbeitsvolume) ist unabhängig von Cookie-Consent, denn sie gehört zum Dokumentenworkflow. Ohne Cookies bleibt die Anwendung grundsätzlich nutzbar. Zugangskontrolle für spätere Mehrbenutzerbereitstellung muss so gestaltet werden, dass Consent nicht erzwungen und kein technisches Cookie ungefragt gesetzt wird; konkrete Lösung vor Freigabe klären.

### Vorgesehene Cookies

| Information | Zweck | Ohne Consent / fehlendes Cookie |
|---|---|---|
| Theme | system/light/dark merken | system |
| UI-Sprache | de/en merken | Browsersprache/Fallback |
| Consent | ausdrückliche Zustimmung merken | keine Zustimmung |
| Weitere technische Cookies | nur falls tatsächlich benötigt, transparent dokumentieren | nicht setzen |

Keine Dummy-Cookies. Cookie-Beschreibung (Name, Inhalt, Zweck, Laufzeit) muss der tatsächlichen Implementierung entsprechen. Keine Dokumentinhalte oder Zugangsdaten in Präferenzcookies. Ablaufzeiten und technische Cookieattribute beim Modul festlegen.

### Banner und Bedienung

- Bei Erstbesuch bzw. fehlendem Consent-Cookie anzeigen; keine Cookies vor ausdrücklicher Zustimmung.
- Übersichtlich erklären, welche Cookies gespeichert werden, wozu sie dienen und dass es kein Tracking/Marketing gibt.
- Zwei verständliche Optionen: „Cookies erlauben“ / „Ohne Cookies fortfahren“, beide auf Mobilgerät und Desktop gut zugänglich.
- Ablehnung ausschließlich im flüchtigen Zustand des aktuellen Besuchs halten. Da sie nicht in einem Cookie gespeichert wird, kann Banner nach Reload/erneutem Besuch wieder erscheinen (bewusst akzeptiert).
- Einstellungen für Theme und Sprache auch ohne Consent wechselbar; Persistenz erst nach Zustimmung. Beim Erteilen soll die derzeit gewählte Einstellung gespeichert werden.
- Nach Zustimmung Banner schließen und nur die dokumentierten Cookies setzen. Consent-Persistenz selbst ist erst nach Zustimmung erlaubt.
- In Einstellungen jederzeit erneut aufrufen, Zustimmung widerrufen oder erteilen. Widerruf löscht alle von der App gesetzten Cookies und verhindert erneutes Setzen. Kein Dokumentverlust beim Widerruf.
- Beide Sprachen, Light/Dark/System, responsives Layout bereits im ersten Meilenstein.

### Browser-Anleitung (Kernfunktion des Banners)

Viele Nutzer löschen Cookies/Website-Daten automatisch beim Beenden des Browsers. Das Banner erläutert, wie sie die Anwendung – sofern vom Browser unterstützt – gezielt als Ausnahme konfigurieren können, damit Sprache, Theme und Zustimmung erhalten bleiben.

- Anleitung für Firefox, Chrome, Edge, Safari, Brave und Samsung Internet (Desktop/Mobil je nach Plattform).
- Browser nach Möglichkeit erkennen und relevante Anleitung vorauswählen; manuelle Browser-/Plattformauswahl immer ermöglichen.
- Konkrete Schritte für den jeweiligen Browser und seine aktuelle UI erst bei Umsetzung anhand der tatsächlichen Einstellungen/dokumentierten Möglichkeiten überprüfen.
- Die aktuelle Website-Adresse gut sichtbar und kopierbar anbieten, keine konkrete private Domain hardcoden.
- Wenn der Browser keine entsprechende Ausnahme bietet, transparent erklären und geeignete Hinweise geben (z. B. Privatmodus-Einschränkungen); keine nicht vorhandenen Optionen erfinden.
- Keine Änderung von Browsereinstellungen durch die Webanwendung; Anleitung ist freiwillig. Keine globale Lockerung des Datenschutzes erforderlich.
- Hilfe jederzeit erneut über die Cookie-Einstellungen erreichbar.

## Abnahmeszenarien

- Desktop und Handy: Scan, Vorschau, Einstellungen und Download ohne abgeschnittene Bedienelemente; Tastatur-/Touch-Bedienung.
- Wechsel de/en, alle Texte einschließlich Fehlermeldungen wechseln; deutsches UI übersetzt englisches Transcript nicht.
- Erstbesuch ohne Cookies: System-Theme korrekt; keinerlei Cookie-Setzung vor Zustimmung. System-Wechsel ohne Reload. Light/Dark überschreibt System.
- Ablehnung: volle wesentliche Dokumentfunktion, keine persistenten Präferenzdaten; bei neuem Besuch Banner erneut.
- Zustimmung: Theme und Sprache über Reload erhalten, Cookie-Liste korrekt; Widerruf entfernt alle App-Cookies.
- Browser-Anleitungen auswählbar, richtige Website-Adresse, kein falsches Versprechen für nicht unterstützte Browser.
- Gaming-PC aus: Status rot mit Queue; beim Einschalten automatisch gelb während Verarbeitung, danach grün; neue Scans blockieren nicht.
