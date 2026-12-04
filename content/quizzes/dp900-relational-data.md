---
id: dp900-relational-data
title: "DP-900: Relational data"
description: Tables, keys, views, indexes and basic SQL statements, securing data at rest and in transit, and the Azure SQL family and managed MySQL and PostgreSQL services.
courses: [data-science, data-analytics]
topics: [azure, certification]
lang: en
set: azure-data-fundamentals
order: 2
visibility: hidden
---

## In a relational table, a ______ is commonly used to uniquely identify each row. {#q-j1kk .single}

- [ ] foreign key
- [ ] view
- [x] primary key
- [ ] index

## Which common relational database object is primarily used to store data in rows and columns? {#q-9ng1 .single}

- [ ] View
- [x] Table
- [ ] Stored procedure
- [ ] Filtered nonclustered index

## Review the following common relational database object pairings. Some are matched correctly and some are mismatched. Which THREE pairings are mismatched? {#q-nohc .multi}

- [ ] Table → stores rows of business data
- [ ] View → virtual result set from a query
- [ ] Stored procedure → reusable SQL logic
- [x] Index → permanently stores business records as rows
- [x] Primary key → references a related row in another table
- [x] Foreign key → uniquely identifies every row in the same table

## True or False: A view is the database object typically used to enforce row uniqueness in a relational table. {#q-lqh5 .single}

- [ ] True
- [x] False

## What is the difference between a clustered and a nonclustered index in SQL Server? {#q-pwwn .single}

- [ ] There is no performance cost to inserting data into a table with a clustered index, while inserting data into a table with a nonclustered index is an expensive operation.
- [ ] A clustered index uses a single column as a key, while a nonclustered index uses multiple columns.
- [ ] A nonclustered index sorts and stores the data rows based on their key values. Clustered indexes have a structure separate from the data rows.
- [x] A clustered index sorts and stores the data rows based on their key values. Nonclustered indexes have a structure separate from the data rows.

## Which of the following is a consequence of having a foreign key relationship between two relational data tables? {#q-it2j .single}

- [ ] You can `DELETE` a row of a data table that has several other rows in other tables dependent on it as a foreign key.
- [ ] If the user attempts to `INSERT` data into one table, and the foreign key doesn't exist in the other table, the database will insert a new row for it in the other table.
- [x] An `INSERT` statement will fail if the value of the foreign key column, other than `NULL`, doesn't exist in the other table.

## What is one way that you can secure all data coming to and from an Azure Storage account? {#q-tvfx .single}

- [ ] Dynamic Data Masking
- [x] Enable the "Secure transfer required" property for the storage account
- [ ] Use the Always Encrypted client library
- [ ] Regenerate the primary access key

## What feature of SQL Database ensures that data can be encrypted end to end, and never in a decrypted state at any time outside the client machine? {#q-3itu .single}

- [ ] Row-level security
- [x] Always Encrypted
- [ ] Dynamic Data Masking
- [ ] Azure Threat Detection

## Which of the following methods is commonly used to secure data in transit? {#q-j4qd .single}

- [ ] Hard disk encryption
- [ ] Microsoft Entra ID (formerly Azure Active Directory)
- [x] Site-to-site VPN
- [ ] User ID and password

## A team wants standard Azure managed relational services for two application groups. One group uses MySQL and the other uses PostgreSQL. Select two. {#q-h9w9 .multi}

- [ ] Azure SQL Database
- [ ] Azure Blob Storage
- [x] Azure Database for MySQL
- [ ] SQL Server on Azure Virtual Machines
- [x] Azure Database for PostgreSQL

## Which statement is correct? {#q-8h2c .single}

- [ ] `DELETE` retrieves rows, while `SELECT` removes them from a table.
- [ ] `UPDATE` adds new rows, `DELETE` changes values, and `INSERT` removes rows from a table.
- [x] `INSERT` adds rows, `UPDATE` changes existing values, and `DELETE` removes rows.
- [ ] `INSERT` is used mainly to define table relationships between foreign keys.

## A sales table stores CustomerID, and a customer table stores CustomerName. To return each sale beside the matching customer name, the query uses a ______ {#q-5tb7 .single}

- [ ] `WHERE` clause for row filtering
- [ ] `GROUP BY` aggregation clause
- [x] `JOIN` clause
- [ ] `ORDER BY` clause for sorting

## Which Azure SQL family product gives you the greatest control over the operating system and the full SQL Server instance? {#q-99so .single}

- [ ] A single Azure SQL Database
- [ ] An Azure SQL Managed Instance
- [x] A SQL Server on Azure VM
- [ ] An Azure SQL Database elastic pool

## For a modern cloud application that needs a fully managed relational database without instance-level administration, ______ is usually the best fit. {#q-v4p6 .single}

- [ ] SQL Server on Azure Virtual Machines
- [ ] Azure Blob Storage
- [ ] Azure SQL Managed Instance
- [x] Azure SQL Database

## Which TWO pairings are mismatched? {#q-vxkm .multi}

- [x] Azure SQL Database → Best when you need Windows Server access
- [ ] Azure SQL Managed Instance → Managed service with high SQL Server compatibility
- [ ] SQL Server on Azure Virtual Machines → Full SQL Server in an Azure VM
- [ ] Azure SQL Database → Fully managed relational database service
- [x] Azure SQL Managed Instance → Requires customer-managed OS patching

## SQL Server on Azure Virtual Machines is the Azure SQL family option that gives you the most control over the operating system and SQL Server instance. {#q-eplc .single}

- [x] True
- [ ] False

## Which statement is correct? {#q-y1yw .single}

- [ ] Azure SQL Database requires you to patch the operating system and schedule backups manually.
- [ ] Azure SQL Managed Instance is an IaaS product because it runs in Azure.
- [ ] SQL Server on Azure VM removes most administration because Microsoft patches both Windows and SQL Server for you by default as a managed service.
- [x] Azure SQL Database and Azure SQL Managed Instance are PaaS offerings, while SQL Server on Azure Virtual Machines is an IaaS offering.
