---
id: dp900-mock-exam-1
title: DP-900 mock exam 1
description: Mixed practice for the Azure Data Fundamentals exam covering data job roles, DDL and DML, Azure Data Studio and SSMS, Azure Cosmos DB and its APIs, relational concepts, Azure Databricks and Azure Data Factory.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: en
set: azure-data-fundamentals
order: 5
visibility: hidden
---

## Batch data can process all the data in the dataset. Stream processing typically only has access to the most recent data received. {#q-qrxn .single}

- [x] TRUE
- [ ] FALSE

## Which of the following roles are data job roles? Choose three. {#q-1azs .multi}

- [ ] System Administrator
- [x] Data Analyst
- [x] Database Administrator
- [x] Data Engineer
- [ ] Power Platform Engineer

## Which of the following is a DDL SQL command? {#q-myjg .single}

- [ ] `INSERT`
- [x] `CREATE`
- [ ] `SELECT`
- [ ] `UPDATE`

## Given a JSON structure in Azure Cosmos DB, you need to identify the JSON object type that will be used in one of the APIs. {#q-ira2 .single}

![JSON document with a customer's id, name, an address object (highlighted) and an array of phone numbers](images/cosmos-json.png)

- [x] Nested Object
- [ ] Nested Array
- [ ] Root Object

## At which level in Azure Cosmos DB can you configure multiple write regions and read regions? {#q-odpd .single}

- [ ] Partition
- [ ] Database
- [ ] Collection
- [ ] Dataset
- [x] Account

## Which tool provides a graphical user interface for managing many different database systems without logging in to each system separately? {#q-chl9 .single .hidden}

- [ ] SSMS (SQL Server Management Studio)
- [x] Azure Data Studio
- [ ] Microsoft Azure Storage Explorer
- [ ] Azure CLI
- [ ] Azure Cosmos DB

## Azure Data Studio can be used to query an Azure SQL database from a device that runs macOS. {#q-cvhg .single .hidden}

- [x] Yes
- [ ] No

## SQL Server Management Studio (SSMS) enables users to create and use SQL notebooks. {#q-3o97 .single}

- [ ] Yes
- [x] No

## Azure Data Studio can be used to restore a database. {#q-2yld .single .hidden}

- [x] Yes
- [ ] No

## Azure Databricks is based on Apache Spark. {#q-ut17 .single}

- [x] Yes
- [ ] No

## Which statement is correct? {#q-l9xy .single}

- [ ] Azure SQL Database is Microsoft’s managed PostgreSQL service.
- [ ] Azure Blob Storage is the preferred managed engine for MySQL applications.
- [ ] Azure Database for PostgreSQL is a document-oriented NoSQL service.
- [x] Azure Database for MySQL supports MySQL workloads.

## Which pair identifies Azure managed database services for open-source relational database engines? {#q-pt2t .single}

- [ ] Azure SQL Database and Azure SQL Managed Instance
- [x] Azure Database for MySQL and Azure Database for PostgreSQL
- [ ] Azure Blob Storage and Azure Files
- [ ] Azure Cosmos DB and Azure Table Storage

## Which Azure Cosmos DB API is designed to let an existing MongoDB application continue using MongoDB drivers and tools with minimal code changes? {#q-6n5b .single}

- [ ] API for Table
- [x] API for MongoDB
- [ ] API for Apache Gremlin
- [ ] API for Apache Cassandra

## Which statement is correct? {#q-xr24 .single}

- [ ] The API for MongoDB is the Azure Table Storage-compatible API in Azure Cosmos DB.
- [ ] The API for Apache Gremlin is designed mainly for CQL-based wide-column workloads.
- [ ] The API for Table is the graph API used for relationship traversal.
- [x] The API for Table Storage is identified by a `PartitionKey` and `RowKey`.

## When an application needs to store and traverse highly connected data as vertices and edges, the most suitable Azure Cosmos DB API is the API for ______ {#q-mlt6 .single}

- [ ] Table
- [ ] MongoDB
- [x] Apache Gremlin
- [ ] Apache Cassandra

## The Azure Cosmos DB API for Apache Cassandra supports Cassandra Query Language (CQL) and is intended for Cassandra-compatible wide-column workloads. {#q-9bi3 .single}

- [x] TRUE
- [ ] FALSE

## Power BI is the primary Microsoft cloud service used to ingest millions of device events per second from applications and IoT devices. {#q-k9a0 .single}

- [ ] TRUE
- [x] FALSE

## Which characteristic is a core feature of relational data? {#q-coid .single}

- [x] Rows and columns
- [ ] Nested arrays with variable fields
- [ ] Audio files in blob containers
- [ ] Free-text paragraphs without schema

## Review the following pairings about data representation. Which THREE pairings are mismatched? {#q-0uuz .multi}

- [ ] Structured data → predefined columns
- [ ] JSON document → semi-structured data
- [x] Schema → field names that can change unpredictably in each row
- [ ] Relational table → rows and columns
- [x] JPEG image → structured business record format
- [x] CSV file → nested arrays with variable properties

## A learner is reviewing common relational database terms before an exam. Some pairings correctly describe relational features, while others do not. Which THREE pairings are mismatched? {#q-7z8h .multi}

- [ ] Primary key → uniquely identifies a row
- [ ] Table → stores data in rows and columns
- [ ] Foreign key → links to a key in another table
- [x] Column → a collection of related tables
- [x] Schema → data with no defined structure
- [x] Row → a field definition used for every table

## Which type of analytics helps answer questions about what has happened in the past? {#q-glyj .single}

- [x] Descriptive analytics
- [ ] Prescriptive analytics
- [ ] Predictive analytics
- [ ] Cognitive analytics

## Which of the following is based on a column-family database? {#q-q63g .single}

- [ ] Gremlin
- [x] Apache Cassandra
- [ ] SQL
- [ ] Table API

## You integrate the company’s on-premises SQL Server data with Azure SQL Database. The data must be transformed incrementally. Which approach is appropriate? {#q-0szx .single}

- [ ] Use the Copy Data tool with a Blob storage linked service as the source
- [ ] Use Azure PowerShell with a SQL Server linked service as the source
- [x] Use the Azure Data Factory UI with a Blob storage linked service as the source
- [ ] Use the .NET Data Factory API with a Blob storage linked service as the source

## You would like to consume data in Azure Databricks from different services. Can Azure Databricks consume data from Azure Cosmos DB? {#q-o90l .single}

- [x] Yes
- [ ] No
