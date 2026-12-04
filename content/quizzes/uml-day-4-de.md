---
id: uml-day-4-de
title: "UML Tag 4: Dimensionsreduktion"
description: Wofür PCA und t-SNE verwendet werden, wie sie sich unterscheiden und welche Annahmen hinter der Rauschunterdrückung mit PCA stehen.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, dimensionality-reduction]
lang: de
translationOf: uml-day-4
set: unsupervised-ml
order: 4
visibility: hidden
---

## Wofür ist PCA nützlich? {#q-yxdu .multi}

- [x] Rauschunterdrückung
- [x] Hochdimensionale Datensätze visualisierbar machen
- [x] Den Fluch der Dimensionalität vermeiden
- [x] Dimensionen reduzieren und dabei die Varianz erhalten

## Wofür wird t-SNE hauptsächlich verwendet? {#q-mm0w .single}

- [ ] Rauschunterdrückung
- [x] Hochdimensionale Datensätze visualisierbar machen
- [ ] Den Fluch der Dimensionalität vermeiden
- [ ] Dimensionen reduzieren und dabei die Varianz erhalten

## Was kann t-SNE, was PCA nicht kann? {#q-koyy .single}

- [x] Nichtlineare Transformationen
- [ ] Die Anzahl der Dimensionen reduzieren
- [ ] t-SNE kann als Clustering-Algorithmus verwendet werden
- [ ] Komponenten mit der höchsten Varianz auswählen

## Was erhält PCA beim Reduzieren der Dimensionen maximal? {#q-dywz .multi}

- [ ] Information
- [x] Varianz
- [x] Die Fähigkeit, verschiedene Daten voneinander zu unterscheiden
- [ ] Aussagekräftige Beziehungen zwischen den Daten

## Welche Annahmen treffen wir, wenn wir PCA zur Rauschunterdrückung verwenden? {#q-34bp .multi}

- [x] Nützliche Informationen im Datensatz sind linear strukturiert
- [x] Geringe Varianz ist ein Zeichen dafür, dass eine Dimension nicht informativ ist
- [ ] Die Daten lassen sich sauber clustern
- [ ] Der Datensatz enthält viel Rauschen
