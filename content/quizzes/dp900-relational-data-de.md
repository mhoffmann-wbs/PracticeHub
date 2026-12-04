---
id: dp900-relational-data-de
title: "DP-900: Relationale Daten"
description: Tabellen, Schlüssel, Sichten, Indizes und grundlegende SQL-Anweisungen, Absicherung von Daten bei der Speicherung und Übertragung sowie die Azure-SQL-Familie und verwaltete MySQL- und PostgreSQL-Dienste.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: de
translationOf: dp900-relational-data
set: azure-data-fundamentals
order: 2
visibility: hidden
---

## In einer relationalen Tabelle wird häufig ein ______ verwendet, um jede Zeile eindeutig zu identifizieren. {#q-j1kk .single}

- [ ] Fremdschlüssel (Foreign Key)
- [ ] Sicht (View)
- [x] Primärschlüssel (Primary Key)
- [ ] Index

## Welches gängige relationale Datenbankobjekt wird primär verwendet, um Daten in Zeilen und Spalten zu speichern? {#q-9ng1 .single}

- [ ] Sicht (View)
- [x] Tabelle (Table)
- [ ] Gespeicherte Prozedur (Stored Procedure)
- [ ] Gefilterter nicht gruppierter Index (Filtered Nonclustered Index)

## Sieh dir die folgenden Zuordnungen gängiger relationaler Datenbankobjekte an. Einige sind richtig und einige falsch zugeordnet. Welche DREI Zuordnungen sind falsch? {#q-nohc .multi}

- [ ] Tabelle → speichert Zeilen mit Geschäftsdaten
- [ ] Sicht (View) → virtuelles Resultset einer Abfrage
- [ ] Gespeicherte Prozedur → wiederverwendbare SQL-Logik
- [x] Index → speichert Geschäftsdatensätze dauerhaft als Zeilen
- [x] Primärschlüssel → verweist auf eine verknüpfte Zeile in einer anderen Tabelle
- [x] Fremdschlüssel → identifiziert jede Zeile in derselben Tabelle eindeutig

## Wahr oder Falsch: Eine Sicht (View) ist das Datenbankobjekt, das typischerweise verwendet wird, um die Eindeutigkeit von Zeilen in einer relationalen Tabelle zu erzwingen. {#q-lqh5 .single}

- [ ] Wahr
- [x] Falsch

## Worin besteht der Unterschied zwischen einem gruppierten (Clustered) und einem nicht gruppierten (Nonclustered) Index in SQL Server? {#q-pwwn .single}

- [ ] Beim Einfügen von Daten in eine Tabelle mit einem gruppierten Index entstehen keine Leistungseinbußen, während das Einfügen bei einem nicht gruppierten Index aufwendiger ist.
- [ ] Ein gruppierter Index verwendet eine einzelne Spalte als Schlüssel, während ein nicht gruppierter Index mehrere Spalten verwendet.
- [ ] Ein nicht gruppierter Index sortiert und speichert die Datenzeilen basierend auf ihren Schlüsselwerten. Gruppierte Indizes haben eine von den Datenzeilen getrennte Struktur.
- [x] Ein gruppierter Index sortiert und speichert die Datenzeilen basierend auf ihren Schlüsselwerten. Nicht gruppierte Indizes haben eine von den Datenzeilen getrennte Struktur.

## Welche der folgenden Aussagen ist eine Konsequenz einer Fremdschlüsselbeziehung (Foreign Key) zwischen zwei relationalen Tabellen? {#q-it2j .single}

- [ ] Du kannst eine Zeile einer Tabelle löschen (`DELETE`), von der mehrere andere Zeilen in anderen Tabellen als Fremdschlüssel abhängen.
- [ ] Wenn jemand versucht, Daten in eine Tabelle einzufügen (`INSERT`), und der Fremdschlüssel in der anderen Tabelle nicht existiert, fügt die Datenbank automatisch eine neue Zeile dafür in der anderen Tabelle ein.
- [x] Eine `INSERT`-Anweisung schlägt fehl, wenn der Wert der Fremdschlüsselspalte (außer `NULL`) in der anderen Tabelle nicht existiert.

## Wie kannst du alle Daten sichern, die an ein Azure-Speicherkonto (Azure Storage Account) gesendet und von diesem empfangen werden? {#q-tvfx .single}

- [ ] Dynamic Data Masking
- [x] Die Eigenschaft „Sichere Übertragung erforderlich“ (Secure transfer required) für das Speicherkonto aktivieren
- [ ] Die Always-Encrypted-Clientbibliothek verwenden
- [ ] Den primären Zugriffsschlüssel (Primary Access Key) neu generieren

## Welches Feature von Azure SQL-Datenbank stellt sicher, dass Daten Ende-zu-Ende verschlüsselt werden können und außerhalb des Clientcomputers zu keinem Zeitpunkt entschlüsselt vorliegen? {#q-3itu .single}

- [ ] Sicherheit auf Zeilenebene (Row-Level Security)
- [x] Always Encrypted
- [ ] Dynamic Data Masking
- [ ] Azure Threat Detection

## Welche der folgenden Methoden wird häufig zum Schützen von Daten während der Übertragung (Data in Transit) verwendet? {#q-j4qd .single}

- [ ] Festplattenverschlüsselung (Hard Disk Encryption)
- [ ] Microsoft Entra ID (ehemals Azure Active Directory)
- [x] Site-to-Site-VPN
- [ ] Benutzer-ID und Kennwort

## Ein Team benötigt verwaltete relationale Azure-Standarddienste für zwei Anwendungsgruppen. Eine Gruppe verwendet MySQL und die andere PostgreSQL. Wähle zwei Antworten aus. {#q-h9w9 .multi}

- [ ] Azure SQL-Datenbank
- [ ] Azure Blob Storage
- [x] Azure Database for MySQL
- [ ] SQL Server auf virtuellen Azure-Computern
- [x] Azure Database for PostgreSQL

## Welche Aussage ist richtig? {#q-8h2c .single}

- [ ] `DELETE` ruft Zeilen ab, während `SELECT` sie aus einer Tabelle entfernt.
- [ ] `UPDATE` fügt neue Zeilen hinzu, `DELETE` ändert Werte und `INSERT` entfernt Zeilen aus einer Tabelle.
- [x] `INSERT` fügt Zeilen hinzu, `UPDATE` ändert vorhandene Werte und `DELETE` entfernt Zeilen.
- [ ] `INSERT` wird hauptsächlich verwendet, um Tabellenbeziehungen zwischen Fremdschlüsseln zu definieren.

## Eine Verkaufstabelle (Sales) speichert CustomerID und eine Kundentabelle (Customer) speichert CustomerName. Um jeden Verkauf neben dem zugehörigen Kundennamen zurückzugeben, verwendet die Abfrage eine ______ {#q-5tb7 .single}

- [ ] `WHERE`-Klausel zum Filtern von Zeilen
- [ ] `GROUP BY`-Aggregationsklausel
- [x] `JOIN`-Klausel
- [ ] `ORDER BY`-Klausel zum Sortieren

## Welches Produkt der Azure-SQL-Produktfamilie bietet dir die größte Kontrolle über das Betriebssystem und die vollständige SQL-Server-Instanz? {#q-99so .single}

- [ ] Eine Einzeldatenbank in Azure SQL-Datenbank (Single Azure SQL Database)
- [ ] Eine Azure SQL Managed Instance
- [x] Ein SQL Server auf einem virtuellen Azure-Computer (SQL Server on Azure VM)
- [ ] Ein Pool für elastische Datenbanken in Azure SQL-Datenbank (Elastic Pool)

## Für eine moderne Cloudanwendung, die eine vollständig verwaltete relationale Datenbank ohne Verwaltung auf Instanzebene benötigt, ist ______ in der Regel die beste Wahl. {#q-v4p6 .single}

- [ ] SQL Server auf virtuellen Azure-Computern
- [ ] Azure Blob Storage
- [ ] Azure SQL Managed Instance
- [x] Azure SQL-Datenbank

## Welche ZWEI Zuordnungen sind falsch? {#q-vxkm .multi}

- [x] Azure SQL-Datenbank → Am besten geeignet, wenn Zugriff auf Windows Server benötigt wird
- [ ] Azure SQL Managed Instance → Verwalteter Dienst mit hoher SQL-Server-Kompatibilität
- [ ] SQL Server auf virtuellen Azure-Computern → Vollständiger SQL Server auf einer Azure-VM
- [ ] Azure SQL-Datenbank → Vollständig verwalteter relationaler Datenbankdienst
- [x] Azure SQL Managed Instance → Erfordert kundenseitiges Patchen des Betriebssystems

## SQL Server auf virtuellen Azure-Computern ist die Option der Azure-SQL-Produktfamilie, die dir die größte Kontrolle über das Betriebssystem und die SQL-Server-Instanz bietet. {#q-eplc .single}

- [x] Wahr
- [ ] Falsch

## Welche Aussage ist richtig? {#q-y1yw .single}

- [ ] Bei Azure SQL-Datenbank musst du das Betriebssystem manuell patchen und Sicherungen manuell planen.
- [ ] Azure SQL Managed Instance ist ein IaaS-Produkt, da es in Azure ausgeführt wird.
- [ ] SQL Server auf virtuellen Azure-Computern eliminiert den Großteil des Verwaltungsaufwands, da Microsoft standardmäßig sowohl Windows als auch SQL Server als verwalteten Dienst für dich patcht.
- [x] Azure SQL-Datenbank und Azure SQL Managed Instance sind PaaS-Angebote, während SQL Server auf virtuellen Azure-Computern ein IaaS-Angebot ist.
