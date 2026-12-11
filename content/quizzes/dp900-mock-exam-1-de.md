---
id: dp900-mock-exam-1-de
title: DP-900-Probeprüfung 1
description: Gemischte Übungsfragen für die Prüfung Azure Data Fundamentals zu Datenberufen, DDL und DML, Azure Data Studio und SSMS, Azure Cosmos DB und seinen APIs, relationalen Konzepten, Azure Databricks und Azure Data Factory.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: de
translationOf: dp900-mock-exam-1
set: azure-data-fundamentals
order: 5
visibility: hidden
---

## Bei der Batchverarbeitung können alle Daten im Dataset verarbeitet werden. Die Streamverarbeitung hat in der Regel nur Zugriff auf die zuletzt empfangenen Daten. {#q-qrxn .single}

- [x] WAHR
- [ ] FALSCH

## Welche der folgenden Rollen sind Berufsrollen im Datenbereich? Wähle drei. {#q-1azs .multi}

- [ ] Systemadministrator bzw. Systemadministratorin (System Administrator)
- [x] Datenanalyst bzw. Datenanalystin (Data Analyst)
- [x] Datenbankadministrator bzw. Datenbankadministratorin (Database Administrator)
- [x] Data Engineer
- [ ] Power Platform Engineer

## Welcher der folgenden Befehle ist ein DDL-SQL-Befehl? {#q-myjg .single}

- [ ] `INSERT`
- [x] `CREATE`
- [ ] `SELECT`
- [ ] `UPDATE`

## Bei einer JSON-Struktur in Azure Cosmos DB sollst du den JSON-Objekttyp bestimmen, der in einer der APIs verwendet wird. {#q-ira2 .single}

![JSON-Dokument mit id, Namen, einem Adressobjekt (markiert) und einem Array von Telefonnummern](images/cosmos-json.png)

- [x] Geschachteltes Objekt (Nested Object)
- [ ] Geschachteltes Array (Nested Array)
- [ ] Stammobjekt (Root Object)

## Auf welcher Ebene in Azure Cosmos DB kannst du mehrere Schreib- und Leseregionen konfigurieren? {#q-odpd .single}

- [ ] Partition
- [ ] Datenbank
- [ ] Sammlung (Collection)
- [ ] Dataset
- [x] Konto (Account)

## Welches Tool bietet eine grafische Benutzeroberfläche zur Verwaltung vieler verschiedener Datenbanksysteme, ohne dass du dich bei jedem System einzeln anmelden musst? {#q-chl9 .single .hidden}

- [ ] SSMS (SQL Server Management Studio)
- [x] Azure Data Studio
- [ ] Microsoft Azure Storage Explorer
- [ ] Azure CLI
- [ ] Azure Cosmos DB

## Mit Azure Data Studio kann eine Azure-SQL-Datenbank von einem Gerät mit macOS aus abgefragt werden. {#q-cvhg .single .hidden}

- [x] Ja
- [ ] Nein

## Mit SQL Server Management Studio (SSMS) können Nutzende SQL-Notebooks erstellen und verwenden. {#q-3o97 .single}

- [ ] Ja
- [x] Nein

## Mit Azure Data Studio kann eine Datenbank wiederhergestellt werden. {#q-2yld .single .hidden}

- [x] Ja
- [ ] Nein

## Azure Databricks basiert auf Apache Spark. {#q-ut17 .single}

- [x] Ja
- [ ] Nein

## Welche Aussage ist richtig? {#q-l9xy .single}

- [ ] Azure SQL-Datenbank ist der verwaltete PostgreSQL-Dienst von Microsoft.
- [ ] Azure Blob Storage ist die bevorzugte verwaltete Engine für MySQL-Anwendungen.
- [ ] Azure Database for PostgreSQL ist ein dokumentorientierter NoSQL-Dienst.
- [x] Azure Database for MySQL unterstützt MySQL-Workloads.

## Welches Paar nennt verwaltete Azure-Datenbankdienste für relationale Open-Source-Datenbank-Engines? {#q-pt2t .single}

- [ ] Azure SQL-Datenbank und Azure SQL Managed Instance
- [x] Azure Database for MySQL und Azure Database for PostgreSQL
- [ ] Azure Blob Storage und Azure Files
- [ ] Azure Cosmos DB und Azure Table Storage

## Welche Azure-Cosmos-DB-API ist dafür ausgelegt, dass eine bestehende MongoDB-Anwendung MongoDB-Treiber und -Tools mit minimalen Codeänderungen weiterverwenden kann? {#q-6n5b .single}

- [ ] API für Table
- [x] API für MongoDB
- [ ] API für Apache Gremlin
- [ ] API für Apache Cassandra

## Welche Aussage ist richtig? {#q-xr24 .single}

- [ ] Die API für MongoDB ist die mit Azure Table Storage kompatible API in Azure Cosmos DB.
- [ ] Die API für Apache Gremlin ist hauptsächlich für CQL-basierte Wide-Column-Workloads gedacht.
- [ ] Die API für Table ist die Graph-API, die für das Durchlaufen von Beziehungen verwendet wird.
- [x] Die API für Table Storage wird durch einen `PartitionKey` und einen `RowKey` identifiziert.

## Wenn eine Anwendung stark verknüpfte Daten als Knoten und Kanten speichern und durchlaufen muss, ist die am besten geeignete Azure-Cosmos-DB-API die API für ______ {#q-mlt6 .single}

- [ ] Table
- [ ] MongoDB
- [x] Apache Gremlin
- [ ] Apache Cassandra

## Die Azure-Cosmos-DB-API für Apache Cassandra unterstützt die Cassandra Query Language (CQL) und ist für Cassandra-kompatible Wide-Column-Workloads vorgesehen. {#q-9bi3 .single}

- [x] WAHR
- [ ] FALSCH

## Power BI ist der primäre Microsoft-Clouddienst, um Millionen von Geräteereignissen pro Sekunde aus Anwendungen und IoT-Geräten zu erfassen. {#q-k9a0 .single}

- [ ] WAHR
- [x] FALSCH

## Welches Merkmal ist ein Kernmerkmal relationaler Daten? {#q-coid .single}

- [x] Zeilen und Spalten
- [ ] Geschachtelte Arrays mit variablen Feldern
- [ ] Audiodateien in Blobcontainern
- [ ] Freitextabsätze ohne Schema

## Sieh dir die folgenden Zuordnungen zur Datendarstellung an. Welche DREI Zuordnungen sind falsch? {#q-0uuz .multi}

- [ ] Strukturierte Daten → vordefinierte Spalten
- [ ] JSON-Dokument → semistrukturierte Daten
- [x] Schema → Feldnamen, die sich in jeder Zeile unvorhersehbar ändern können
- [ ] Relationale Tabelle → Zeilen und Spalten
- [x] JPEG-Bild → strukturiertes Geschäftsdatensatzformat
- [x] CSV-Datei → geschachtelte Arrays mit variablen Eigenschaften

## Eine lernende Person wiederholt vor einer Prüfung gängige Begriffe relationaler Datenbanken. Einige Zuordnungen beschreiben relationale Merkmale richtig, andere nicht. Welche DREI Zuordnungen sind falsch? {#q-7z8h .multi}

- [ ] Primärschlüssel → identifiziert eine Zeile eindeutig
- [ ] Tabelle → speichert Daten in Zeilen und Spalten
- [ ] Fremdschlüssel → verweist auf einen Schlüssel in einer anderen Tabelle
- [x] Spalte → eine Sammlung zusammengehöriger Tabellen
- [x] Schema → Daten ohne definierte Struktur
- [x] Zeile → eine Felddefinition, die für jede Tabelle verwendet wird

## Welche Art von Analyse hilft dabei, Fragen dazu zu beantworten, was in der Vergangenheit passiert ist? {#q-glyj .single}

- [x] Deskriptive Analyse
- [ ] Präskriptive Analyse
- [ ] Prädiktive Analyse
- [ ] Kognitive Analyse

## Was basiert auf einer Column-Family-Datenbank? {#q-q63g .single}

- [ ] Gremlin
- [x] Apache Cassandra
- [ ] SQL
- [ ] Table API

## Du integrierst die lokalen (On-Premises) SQL-Server-Daten des Unternehmens in Azure SQL-Datenbank. Die Daten müssen inkrementell transformiert werden. Welcher Ansatz ist geeignet? {#q-0szx .single}

- [ ] Das Tool „Daten kopieren“ (Copy Data) mit einem verknüpften Blob-Storage-Dienst als Quelle verwenden
- [ ] Azure PowerShell mit einem verknüpften SQL-Server-Dienst als Quelle verwenden
- [x] Die Azure-Data-Factory-Benutzeroberfläche mit einem verknüpften Blob-Storage-Dienst als Quelle verwenden
- [ ] Die .NET-Data-Factory-API mit einem verknüpften Blob-Storage-Dienst als Quelle verwenden

## Du möchtest in Azure Databricks Daten aus verschiedenen Diensten verwenden. Kann Azure Databricks Daten aus Azure Cosmos DB nutzen? {#q-o90l .single}

- [x] Ja
- [ ] Nein
