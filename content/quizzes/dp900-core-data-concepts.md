---
id: dp900-core-data-concepts
title: "DP-900: Core data concepts"
description: Structured, semi-structured and unstructured data, file formats such as CSV, JSON and Parquet, transactional and analytical workloads, ACID, batch and streaming, data engineers and Microsoft Fabric.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: en
set: azure-data-fundamentals
order: 1
visibility: hidden
---

## What is tabular data represented by rows and columns called? {#q-309j .single}

- [ ] Unstructured data
- [x] Structured data
- [ ] Semi-structured data

## A key-value store is similar to a relational table except that each row can have any number of columns. {#q-1k39 .single}

- [ ] TRUE
- [x] FALSE

## What are examples of unstructured data? {#q-l6yn .multi}

- [x] Video files
- [ ] Tables
- [x] Images
- [x] Documents

## Structured data is typically stored in? {#q-lp57 .single}

- [ ] Azure Blob Storage
- [ ] Azure Cosmos DB
- [ ] OneLake
- [x] Azure SQL Database

## Splitting data into narrow, well-defined tables with references is called normalization. {#q-qzq1 .single}

- [x] TRUE
- [ ] FALSE

## In the context of transactional databases, a transaction must follow the ACID principles to ensure reliability. What does ACID stand for? {#q-guf3 .multi}

- [ ] Autonomous
- [x] Consistency
- [x] Durability
- [ ] Independence
- [ ] Concurrency
- [x] Isolation
- [x] Atomicity

## Which of the following are advantages of batch processing? {#q-9hlc .multi}

- [ ] Real-time analysis
- [x] Large volumes processed at a convenient time
- [x] It can be scheduled to run at a time when computers or systems might otherwise be idle.

## What is an example of a streaming dataset? {#q-5wy0 .single}

- [ ] List of employees
- [x] Data from sensors
- [ ] Sales data for the past month

## Structured data does not require records to use a consistent set of fields. {#q-2zqg .single}

- [ ] TRUE
- [x] FALSE

## Which statement is correct? {#q-j04e .single}

- [ ] Transactional workloads are mainly designed for long-running summary queries across many years of data.
- [x] Transactional workloads commonly prioritize fast processing of current operational records.
- [ ] Transactional workloads usually replace the need for separate analytical systems.
- [ ] Transactional workloads are defined by storing only unstructured files.

## Which statement is correct? {#q-drww .single}

- [ ] Structured data usually has no consistent fields across records.
- [ ] Structured data is defined only by being stored in files.
- [x] Structured data usually uses a predefined schema.
- [ ] Structured data cannot be queried with SQL tools.

## Which feature is most strongly associated with a transactional workload? {#q-upua .single}

- [ ] Long-running queries over large historical datasets
- [ ] Periodic aggregation for trend reporting
- [x] Many small, concurrent data changes
- [ ] Denormalized storage for dashboard speed

## True or False: Transactional workloads usually involve many short operations that insert, update, or retrieve small amounts of current data. {#q-x6n3 .single}

- [x] True
- [ ] False

## A team needs to store order records with fixed columns and run SQL queries against them. Which Azure service is the best fit? {#q-6c2p .single}

- [x] Azure SQL Database
- [ ] Azure Blob Storage
- [ ] Azure Files
- [ ] Azure Data Explorer

## Which characteristic commonly applies to structured data? {#q-f60l .single}

- [ ] Primarily analyzed as raw speech recordings
- [x] Supports defined data types
- [ ] Requires no repeated field names
- [ ] Changes record layout unpredictably

## True or False: Semi-structured data must follow the same fixed column layout in every record. {#q-ns0r .single}

- [ ] True
- [x] False

## Complete the sentence: Data made up of scanned documents, photographs, and audio clips that do not fit a fixed tabular schema is usually classified as ______ {#q-5ll5 .single}

- [ ] relational
- [ ] normalized
- [x] unstructured
- [ ] tabular

## A data engineer typically builds data ______ that ingest, transform, and load data for downstream use. {#q-yi47 .single}

- [ ] dashboards
- [x] pipelines
- [ ] narratives
- [ ] scorecards

## True or False: Parquet is a common file format that stores data in a columnar layout and is often used for analytical workloads. {#q-q8b0 .single}

- [x] True
- [ ] False

## Which statement is correct? {#q-5ifs .single}

- [ ] CSV is designed mainly for nested objects and arrays.
- [ ] Parquet is primarily a shared file access protocol.
- [x] JSON commonly represents semi-structured data.
- [ ] Azure Files is a standard data file format.

## A file format that commonly stores nested name-value pairs by using braces and brackets is ______. {#q-yxee .single}

- [ ] CSV
- [ ] Parquet
- [x] JSON
- [ ] TSV

## An analytical workload usually uses ______ data to identify patterns over time. {#q-ovjj .single}

- [x] historical
- [ ] encrypted
- [ ] duplicated
- [ ] transient

## A relational database is usually the best fit when each record can have a very different set of attributes and the schema must change frequently. {#q-06kw .single}

- [ ] True
- [x] False

## In Microsoft Fabric, all workloads store and access data through ______ {#q-aq26 .single}

- [ ] Eventhouse
- [x] OneLake
- [ ] Azure Files
- [ ] SQL Warehouse
