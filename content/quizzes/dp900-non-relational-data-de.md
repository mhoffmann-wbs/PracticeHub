---
id: dp900-non-relational-data-de
title: "DP-900: Nicht-relationale Daten"
description: Azure Blob Storage, Azure Files und Table Storage, Zugriffsebenen und Redundanz, Azure Cosmos DB mit seinen APIs und Konsistenzebenen sowie Sicherheitsprinzipien wie die geringste Berechtigung.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: de
translationOf: dp900-non-relational-data
set: azure-data-fundamentals
order: 3
visibility: hidden
---

## Was erhältst du, wenn du für Azure Blob Storage die Zugriffsebene „Cool“ verwendest? {#q-2waf .single}

- [ ] Die kostengünstigste Speicherung pro GB in Azure
- [x] Günstigere Speicherung pro GB, aber höhere Kosten für den Zugriff auf die Datei
- [ ] Der schnellste Abruf von Dateien für hohe Leistungsanforderungen
- [ ] Eine Archivierung für Notfälle, bei der der Abruf mehrere Stunden dauern kann

## Welche Art nicht-relationaler Daten speichert große Binärdateien oder Blobs wie Bilder, Videos, Textdateien und Audiodateien? {#q-azik .single}

- [ ] Dokumentdaten
- [ ] Schlüssel-Wert-Daten
- [x] Objektdaten
- [ ] Graphdaten

## Welcher Nachteil kann bei einem nicht-relationalen Datenspeicher gegenüber einer relationalen Datenbank auftreten? {#q-y1a9 .single}

- [x] Der Datenspeicher erzwingt keinen konsistenten Datenzustand innerhalb der Datenbank
- [ ] Das Datenschema lässt sich schwerer ändern
- [ ] Relationale Datenspeicher eignen sich besser für extrem hohen Durchsatz
- [ ] Der Datenspeicher unterstützt keine unterschiedlichen Speichertypen

## Wie viele Datenbanken kannst du in einem einzelnen Cosmos-DB-Konto erstellen? {#q-pm8j .single}

- [ ] 10
- [ ] 100
- [ ] 1
- [x] Unbegrenzt

## Welche der folgenden Gruppen besteht ausschließlich aus nicht-relationalen Datenspeichern, die Daten als Schlüssel-Wert-Paare speichern? {#q-gpot .single}

- [x] Cosmos DB Table API, Azure Cache for Redis, Table Storage
- [ ] Cosmos DB
- [ ] Azure SQL Database, SQL Server auf einer VM, SQL Managed Instance
- [ ] Azure Database for MySQL, PostgreSQL und MariaDB

## Was bedeutet bei der Datensicherheit das Prinzip der geringsten Berechtigung (Least Privilege)? {#q-nhgt .single}

- [x] Nutzende haben nur die Berechtigungen, die sie für ihre Arbeit benötigen – und keine weiteren.
- [ ] Nutzende erhalten nur während der Ausführung einer bestimmten Aufgabe Berechtigungen dafür.
- [ ] Administrierende müssen bei der Anmeldung MFA verwenden.

## Wie viele Kopien deiner Daten speichert Azure bei Zone Redundant Storage (ZRS)? {#q-2bj3 .single}

- [ ] Drei Kopien in jeder Verfügbarkeitszone
- [ ] Eine
- [ ] Sechs
- [x] Drei

## Welcher der folgenden IP-Adressbereiche ist im CIDR-Format gültig? {#q-pksm .single}

- [x] `110.0.0.0/8`
- [ ] `110.0.0.0-255`
- [ ] `110.0.0.*`
- [ ] `110.0.0.0-110.0.0.255`

## Welche Technik ist ein Beispiel für den Zugriff mit den geringstmöglichen Berechtigungen? {#q-uniu .single}

- [ ] Führungskräfte prüfen regelmäßig die Zugriffsrechte ihrer Mitarbeitenden.
- [x] Just-in-Time-Zugriff (JIT)
- [ ] Überwachung und Protokollierung aktivieren
- [ ] Nutzende prüfen regelmäßig ihre eigenen Zugriffsrechte.

## Welcher Anwendungsfall passt am besten zu Azure Cosmos DB? {#q-3fnf .single}

- [ ] Trendberichte für ein historisches Data Warehouse
- [ ] Gemeinsam genutzter Speicher für Abteilungsdateien
- [x] Warenkorbdaten mit globaler Verteilung
- [ ] Gehaltsabrechnung mit festem Schema auf SQL-Server-VMs

## Die Azure-Cosmos-DB-API für Apache Cassandra unterstützt die Cassandra Query Language (CQL) und ist für Cassandra-kompatible Wide-Column-Workloads vorgesehen. {#q-xdb2 .single}

- [x] Richtig
- [ ] Falsch

## Wenn eine Anwendung stark verknüpfte Daten als Knoten und Kanten speichern und durchlaufen muss, ist die am besten geeignete Azure-Cosmos-DB-API die API für ______ {#q-bo05 .single}

- [ ] Table
- [ ] MongoDB
- [x] Apache Gremlin
- [ ] Apache Cassandra

## Richtig oder falsch: Azure Blob Storage ist hauptsächlich für relationale Zeilen in Tabellen mit festem Schema vorgesehen. {#q-11po .single}

- [ ] Richtig
- [x] Falsch

## Welche Aussage beschreibt Azure Blob Storage am besten? {#q-rgcs .single}

- [ ] Netzwerkdateifreigaben für SMB-Zugriff
- [x] Objektspeicher für unstrukturierte Daten
- [ ] Verwaltete relationale Tabellen mit SQL
- [ ] NoSQL-Schlüssel-Wert-Speicher mit APIs

## Sieh dir die folgenden Azure-Speicherzuordnungen an. Einige passen korrekt zu einer Blob-bezogenen Funktion, andere nicht. Welche DREI Zuordnungen sind falsch? {#q-imhc .multi}

- [ ] Azure Blob Storage → Objektspeicher für Bilder und Videos
- [x] Hot-Ebene → Offline-Speicher mit stundenlangem Abruf
- [ ] Append Blob → für Anfügevorgänge optimiert
- [x] Azure Files → bester Dienst für browsergestützte Blob-Objekte
- [ ] Archive-Ebene → für selten abgerufene Daten mit flexibler Latenz
- [x] Page Blob → ideal für Protokolle, die nur erweitert werden

## Welche Funktion beschreibt Azure File Storage am besten? {#q-2lee .single}

- [ ] Global verteilte JSON-Dokumentdatenbank
- [ ] Hoch skalierbarer Objektspeicher für unstrukturierte Daten
- [x] Gemeinsam genutzter SMB- oder NFS-Dateispeicher
- [ ] Vollständig verwalteter relationaler Datenbankdienst

## Richtig oder falsch: Azure File Storage ist hauptsächlich für relationale Tabellen mit Zeilen, Spalten und SQL-Verknüpfungen ausgelegt. {#q-u38b .single}

- [ ] Richtig
- [x] Falsch

## Ergänze den Satz: Azure ______ bietet vollständig verwaltete Cloud-Dateifreigaben, auf die Anwendungen über Standardprotokolle zugreifen können. {#q-4jd0 .single}

- [ ] Blobs
- [ ] Tables
- [ ] Cosmos DB
- [x] Files

## Richtig oder falsch: Azure Table Storage verlangt, dass jede Entität in derselben Tabelle genau dieselben Eigenschaften wie in einem relationalen Tabellenschema hat. {#q-9h7d .single}

- [ ] Richtig
- [x] Falsch

## Welche Aussage beschreibt Azure Table Storage am besten? {#q-oejb .single}

- [ ] Gemeinsam genutzter SMB-Dateidienst
- [x] NoSQL-Speicher für Schlüssel und Attribute
- [ ] Vollständig relationale SQL-Datenbank
- [ ] Spaltenorientierter Analytics-Warehouse-Dienst

## Welche Kombination aus ______ und `RowKey` identifiziert in Azure Table Storage eine Entität eindeutig? {#q-k1hb .single}

- [x] `PartitionKey`
- [ ] `FileName`
- [ ] `BlobType`
- [ ] `ShareName`

## Welche Aussage ist richtig? {#q-0mhz .single}

- [ ] Azure Cosmos DB ist ein verwalteter SMB- und NFS-Dateifreigabedienst für Cloud-Dateiserver.
- [ ] Azure Cosmos DB ist ein relationaler Datenbankdienst für SQL-Verknüpfungen mit festem Schema.
- [x] Azure Cosmos DB ist ein global verteilter NoSQL-Datenbankdienst.
- [ ] Azure Cosmos DB ist eine Zugriffsebene in Azure Blob Storage für geografisch replizierte Archive.

## Welche Aussage ist richtig? {#q-n8hw .single}

- [ ] Für global verteilte Daten wird nur starke Konsistenz unterstützt.
- [x] Konsistenzebenen ermöglichen einen Ausgleich zwischen Konsistenzgarantien, Latenz und Verfügbarkeit.
- [ ] Alle Konsistenzebenen garantieren sofort dasselbe Leseverhalten in allen Regionen und Replikaten.
- [ ] Konsistenzebenen werden standardmäßig für jedes einzelne Element separat konfiguriert.

## Ein Team prüft, welche Azure-Cosmos-DB-API zu welchem Datenmodell passt. Einige Zuordnungen im Prüfbogen sind falsch. Welche DREI Zuordnungen sind falsch? {#q-0shd .multi}

- [ ] NoSQL (früher SQL/Core) → Dokumentdaten mit SQL-ähnlichen Abfragen
- [x] MongoDB → Graphbeziehungen mit Knoten und Kanten
- [ ] Cassandra → Wide-Column-Datenmodell
- [x] Gremlin → relationale Tabellen mit Verknüpfungen
- [ ] Table → Tabellenentitäten im Schlüssel-Wert-Stil
- [x] NoSQL (früher SQL/Core) → Clientkompatibilität über das MongoDB-Wire-Protokoll
