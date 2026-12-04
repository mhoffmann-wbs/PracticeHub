---
id: dp900-non-relational-data
title: "DP-900: Non-relational data"
description: Azure Blob, File and Table storage, access tiers and redundancy, Azure Cosmos DB and its APIs and consistency levels, and security principles such as least privilege.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: en
set: azure-data-fundamentals
order: 3
visibility: hidden
---

## What do you get when you use the Cool access tier for Azure Blob Storage? {#q-2waf .single}

- [ ] The most expensive way to store files per GB in Azure
- [x] Less expensive per GB to store the file, and more expensive to access the file
- [ ] The fastest way to retrieve files in Azure for high-performance needs
- [ ] A way to archive files that are needed only in emergencies, but take a few hours to recover if you need them

## What type of non-relational data revolves around storing and retrieving large binary files or blobs, such as images, videos, text files and audio files? {#q-azik .single}

- [ ] Document data
- [ ] Key-value data
- [x] Object data
- [ ] Graph data

## Which of the following is considered a downside to using a non-relational data store compared to a relational database? {#q-y1a9 .single}

- [x] A non-relational data store does not enforce a consistent data state within the database
- [ ] It's harder to modify the data schema of a non-relational data store
- [ ] Relational data stores are better for extremely high throughput
- [ ] A non-relational data store does not support different data storage types

## How many databases can you create in a single Cosmos DB account? {#q-pm8j .single}

- [ ] 10
- [ ] 100
- [ ] 1
- [x] Unlimited

## Which of the following are all non-relational data stores that store data as key-value pairs? {#q-gpot .single}

- [x] Cosmos DB Table API, Azure Cache for Redis, Table Storage
- [ ] Cosmos DB
- [ ] Azure SQL Database, SQL Server in a VM, SQL Managed Instance
- [ ] Azure Database for MySQL, Azure Database for PostgreSQL, Azure Database for MariaDB

## When it comes to data security, what is the principle of least privilege? {#q-nhgt .single}

- [x] Users only have the permissions they need to complete their job, and no more.
- [ ] Users are only granted permissions for the specific task that they are trying to do, at the moment they are trying to do it.
- [ ] Administrative users should be forced to use MFA when logging in.

## When deploying an Azure Storage account, and you choose Zone Redundant Storage (ZRS), how many copies of your data does Azure keep? {#q-2bj3 .single}

- [ ] 3 copies in each availability zone
- [ ] 1
- [ ] 6
- [x] 3

## Which of the following is a valid IP address range using the CIDR address method? {#q-pksm .single}

- [x] `110.0.0.0/8`
- [ ] `110.0.0.0-255`
- [ ] `110.0.0.*`
- [ ] `110.0.0.0-110.0.0.255`

## Which of the following techniques is an example of least privileged access? {#q-uniu .single}

- [ ] Have managers regularly review their employees' access using access reviews.
- [x] Just-In-Time (JIT) access
- [ ] Enable auditing and logging.
- [ ] Have users regularly review their own access using access reviews.

## Which use case is the strongest fit for Azure Cosmos DB? {#q-3fnf .single}

- [ ] Historical warehouse trend reporting
- [ ] Shared departmental file storage
- [x] Globally distributed shopping-cart data
- [ ] Fixed-schema payroll system on SQL Server VMs

## The Azure Cosmos DB API for Apache Cassandra supports Cassandra Query Language (CQL) and is intended for Cassandra-compatible wide-column workloads. {#q-xdb2 .single}

- [x] True
- [ ] False

## When an application needs to store and traverse highly connected data as vertices and edges, the most suitable Azure Cosmos DB API is the API for ______ {#q-bo05 .single}

- [ ] Table
- [ ] MongoDB
- [x] Apache Gremlin
- [ ] Apache Cassandra

## True or False: Azure Blob storage is primarily intended for storing relational rows in fixed-schema tables. {#q-11po .single}

- [ ] True
- [x] False

## Which statement best describes Azure Blob storage? {#q-rgcs .single}

- [ ] Network file shares for SMB access
- [x] Object storage for unstructured data
- [ ] Managed relational tables with SQL
- [ ] NoSQL key/value store with APIs

## Review the following Azure storage pairings. Some correctly match a Blob-related capability, and some do not. Which THREE pairings are mismatched? {#q-imhc .multi}

- [ ] Azure Blob Storage → object storage for images and video
- [x] Hot tier → offline storage with hours-long retrieval
- [ ] Append blob → optimized for append operations
- [x] Azure Files → best service for browser-served blob objects
- [ ] Archive tier → suited to rarely accessed data with flexible latency
- [x] Page blob → ideal for append-only logging

## Which capability best describes Azure File storage? {#q-2lee .single}

- [ ] A globally distributed JSON document database
- [ ] Massively scalable object storage for unstructured data
- [x] Shared SMB or NFS file storage
- [ ] A fully managed relational database service

## True or False: Azure File storage is primarily designed for relational table workloads that require rows, columns, and SQL joins. {#q-u38b .single}

- [ ] True
- [x] False

## Complete the sentence: Azure ______ provides fully managed cloud file shares that applications can access by using standard file-sharing protocols. {#q-4jd0 .single}

- [ ] Blobs
- [ ] Tables
- [ ] Cosmos DB
- [x] Files

## True or False: Azure Table storage requires every entity in the same table to use the exact same set of properties as a relational table schema. {#q-9h7d .single}

- [ ] True
- [x] False

## Which statement best describes Azure Table storage? {#q-oejb .single}

- [ ] Shared SMB file service
- [x] NoSQL key-attribute store
- [ ] Fully relational SQL database
- [ ] Columnar analytics warehouse service

## In Azure Table storage, the combination of ______ and `RowKey` uniquely identifies an entity. {#q-k1hb .single}

- [x] `PartitionKey`
- [ ] `FileName`
- [ ] `BlobType`
- [ ] `ShareName`

## Which statement is correct? {#q-0mhz .single}

- [ ] Azure Cosmos DB is a managed SMB and NFS file-sharing service for cloud file servers.
- [ ] Azure Cosmos DB is a relational database service designed mainly for fixed-schema SQL joins.
- [x] Azure Cosmos DB is a globally distributed NoSQL database service.
- [ ] Azure Cosmos DB is an access tier within Azure Blob Storage for geographically replicated archives.

## Which statement is correct? {#q-n8hw .single}

- [ ] Strong consistency is the only level supported for globally distributed data.
- [x] Consistency levels let you balance consistency guarantees against latency and availability trade-offs.
- [ ] Every consistency level guarantees identical read behavior immediately across all regions and replicas.
- [ ] Consistency levels in Azure Cosmos DB are configured separately for each individual item by default.

## A team is reviewing which Azure Cosmos DB API best aligns to each data model. Some of the mappings in the review sheet are incorrect. Which THREE pairings are mismatched? {#q-0shd .multi}

- [ ] NoSQL (formerly SQL/Core) → document data queried with SQL-like syntax
- [x] MongoDB → graph relationships with vertices and edges
- [ ] Cassandra → wide-column data model
- [x] Gremlin → relational tables with joins
- [ ] Table → key/value-style table entities
- [x] NoSQL (formerly SQL/Core) → client compatibility based on MongoDB wire protocol
