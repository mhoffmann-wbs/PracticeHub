---
id: dp900-core-data-concepts-de
title: "DP-900: Grundlegende Datenkonzepte"
description: Strukturierte, semistrukturierte und unstrukturierte Daten, Dateiformate wie CSV, JSON und Parquet, transaktionale und analytische Workloads, ACID, Batch- und Streaming-Verarbeitung, Data Engineers und Microsoft Fabric.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: de
translationOf: dp900-core-data-concepts
set: azure-data-fundamentals
order: 1
visibility: hidden
---

## Wie werden tabellarische Daten bezeichnet, die durch Zeilen und Spalten dargestellt werden? {#q-309j .single}

- [ ] Unstrukturierte Daten
- [x] Strukturierte Daten
- [ ] Semistrukturierte Daten

## Ein Schlüssel-Wert-Speicher (Key-Value Store) ähnelt einer relationalen Tabelle, mit dem Unterschied, dass jede Zeile eine beliebige Anzahl von Spalten haben kann. {#q-1k39 .single}

- [ ] WAHR
- [x] FALSCH

## Was sind Beispiele für unstrukturierte Daten? {#q-l6yn .multi}

- [x] Videodateien
- [ ] Tabellen
- [x] Bilder
- [x] Dokumente

## Wo werden strukturierte Daten typischerweise gespeichert? {#q-lp57 .single}

- [ ] Azure Blob Storage
- [ ] Azure Cosmos DB
- [ ] OneLake
- [x] Azure SQL-Datenbank

## Das Aufteilen von Daten in schmale, klar definierte Tabellen mit Verweisen wird als Normalisierung bezeichnet. {#q-qzq1 .single}

- [x] WAHR
- [ ] FALSCH

## Im Kontext transaktionaler Datenbanken muss eine Transaktion den ACID-Prinzipien folgen, um Zuverlässigkeit zu gewährleisten. Wofür steht ACID? {#q-guf3 .multi}

- [ ] Autonomous (Autonom)
- [x] Consistency (Konsistenz)
- [x] Durability (Dauerhaftigkeit)
- [ ] Independence (Unabhängigkeit)
- [ ] Concurrency (Nebenläufigkeit)
- [x] Isolation (Isolierung)
- [x] Atomicity (Atomarität)

## Welche der folgenden Aussagen sind Vorteile der Batchverarbeitung (Batch Processing)? {#q-9hlc .multi}

- [ ] Echtzeitanalyse (Real-time Analysis)
- [x] Große Datenmengen werden zu einem günstigen Zeitpunkt verarbeitet
- [x] Sie kann so geplant werden, dass sie zu einer Zeit ausgeführt wird, zu der Computer oder Systeme andernfalls im Leerlauf wären.

## Was ist ein Beispiel für ein Streaming-Dataset? {#q-5wy0 .single}

- [ ] Liste von Mitarbeitenden
- [x] Daten von Sensoren
- [ ] Verkaufsdaten des letzten Monats

## Strukturierte Daten erfordern nicht, dass Datensätze einen einheitlichen Satz von Feldern verwenden. {#q-2zqg .single}

- [ ] WAHR
- [x] FALSCH

## Welche Aussage ist richtig? {#q-j04e .single}

- [ ] Transaktionale Workloads sind hauptsächlich für lang laufende Zusammenfassungsabfragen über viele Jahre von Daten konzipiert.
- [x] Transaktionale Workloads priorisieren in der Regel die schnelle Verarbeitung aktueller operativer Datensätze.
- [ ] Transaktionale Workloads ersetzen üblicherweise die Notwendigkeit separater Analysesysteme.
- [ ] Transaktionale Workloads zeichnen sich dadurch aus, dass sie nur unstrukturierte Dateien speichern.

## Welche Aussage ist richtig? {#q-drww .single}

- [ ] Strukturierte Daten weisen in der Regel keine einheitlichen Felder über Datensätze hinweg auf.
- [ ] Strukturierte Daten werden ausschließlich dadurch definiert, dass sie in Dateien gespeichert werden.
- [x] Strukturierte Daten verwenden in der Regel ein vordefiniertes Schema.
- [ ] Strukturierte Daten können nicht mit SQL-Tools abgefragt werden.

## Welches Merkmal ist am stärksten mit einem transaktionalen Workload verknüpft? {#q-upua .single}

- [ ] Lang laufende Abfragen über große historische Datasets
- [ ] Periodische Aggregation für Trendberichte
- [x] Viele kleine, gleichzeitige Datenänderungen
- [ ] Denormalisierte Speicherung für hohe Dashboard-Geschwindigkeit

## Wahr oder Falsch: Transaktionale Workloads umfassen in der Regel viele kurze Vorgänge, die kleine Mengen aktueller Daten einfügen, aktualisieren oder abrufen. {#q-x6n3 .single}

- [x] Wahr
- [ ] Falsch

## Ein Team muss Bestelldatensätze mit festen Spalten speichern und SQL-Abfragen darauf ausführen. Welcher Azure-Dienst eignet sich am besten? {#q-6c2p .single}

- [x] Azure SQL-Datenbank
- [ ] Azure Blob Storage
- [ ] Azure Files
- [ ] Azure Data Explorer

## Welches Merkmal trifft häufig auf strukturierte Daten zu? {#q-f60l .single}

- [ ] Werden primär als rohe Sprachaufzeichnungen analysiert
- [x] Unterstützen definierte Datentypen
- [ ] Erfordern keine wiederholten Feldnamen
- [ ] Ändern das Datensatzlayout unvorhersehbar

## Wahr oder Falsch: Semistrukturierte Daten müssen in jedem Datensatz demselben festen Spaltenlayout folgen. {#q-ns0r .single}

- [ ] Wahr
- [x] Falsch

## Vervollständige den Satz: Daten, die aus gescannten Dokumenten, Fotos und Audioclips bestehen und nicht in ein festes tabellarisches Schema passen, werden in der Regel als ______ klassifiziert. {#q-5ll5 .single}

- [ ] relational
- [ ] normalisiert
- [x] unstrukturiert
- [ ] tabellarisch

## Ein Data Engineer erstellt in der Regel Daten-______, die Daten erfassen (Ingest), transformieren und für die nachgelagerte Nutzung laden. {#q-yi47 .single}

- [ ] Dashboards
- [x] Pipelines
- [ ] Berichte (Narratives)
- [ ] Scorecards

## Wahr oder Falsch: Parquet ist ein gängiges Dateiformat, das Daten spaltenorientiert speichert und häufig für analytische Workloads verwendet wird. {#q-q8b0 .single}

- [x] Wahr
- [ ] Falsch

## Welche Aussage ist richtig? {#q-5ifs .single}

- [ ] CSV ist hauptsächlich für geschachtelte Objekte und Arrays konzipiert.
- [ ] Parquet ist primär ein Protokoll für den gemeinsamen Dateizugriff.
- [x] JSON stellt häufig semistrukturierte Daten dar.
- [ ] Azure Files ist ein Standard-Datendateiformat.

## Ein Dateiformat, das häufig geschachtelte Name-Wert-Paare mithilfe von geschweiften und eckigen Klammern speichert, ist ______. {#q-yxee .single}

- [ ] CSV
- [ ] Parquet
- [x] JSON
- [ ] TSV

## Ein analytischer Workload verwendet in der Regel ______ Daten, um Muster im Zeitverlauf zu erkennen. {#q-ovjj .single}

- [x] historische
- [ ] verschlüsselte
- [ ] duplizierte
- [ ] flüchtige (transiente)

## Eine relationale Datenbank eignet sich in der Regel am besten, wenn jeder Datensatz einen sehr unterschiedlichen Satz von Attributen aufweisen kann und sich das Schema häufig ändern muss. {#q-06kw .single}

- [ ] Wahr
- [x] Falsch

## In Microsoft Fabric speichern alle Workloads Daten über ______ und greifen darüber auf sie zu. {#q-aq26 .single}

- [ ] Eventhouse
- [x] OneLake
- [ ] Azure Files
- [ ] SQL Warehouse
