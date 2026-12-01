// A quiz with every question type, shared by the quiz tests.
export const SAMPLE = `---
id: kmeans-basics
title: KMeans basics
courses: [data-science]
topics: [machine-learning]
---

Answer on your own first.

## Instructions {#s-01 .info}
We discuss after each question.

## Which of these can unsupervised learning do? {#q-3f9a .multi}
- [x] Clustering data into groups
- [x] Identifying anomalies in the dataset
- [ ] Training a classifier on labelled data

> Supervised learning needs labels;
> the other two find structure without them.

## What kind of algorithm is KMeans? {#q-71c0 .single points=2 time=20}
- [ ] Classification
- [x] Clustering

## Which language do you like most? {#q-po01 .poll}
- [ ] Python
- [ ] SQL

## One word for "scaling"? {#q-wc01 .wordcloud max=2}

## How confident are you? {#q-sc01 .scale min=1 max=5 low="Not at all" high=Very}

## Order the KMeans steps {#q-rk01 .rank scoring=partial}
1. Choose k
2. Initialise centroids
3. Assign points

## Name the within-cluster sum of squares {#q-tx01 .text}
\`\`\`python
model.______
\`\`\`
accept: inertia | WCSS

## How many clusters? {#q-nm01 .number}
answer: 4 ± 0.5
`;
