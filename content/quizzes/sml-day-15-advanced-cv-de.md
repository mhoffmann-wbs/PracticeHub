---
id: sml-day-15-advanced-cv-de
title: "SML Tag 15: Fortgeschrittene Kreuzvalidierung"
description: "Welche Kreuzvalidierung wann: ShuffleSplit, StratifiedKFold, GroupKFold und TimeSeriesSplit."
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
lang: de
translationOf: sml-day-15-advanced-cv
set: supervised-ml
order: 16
visibility: hidden
authors: [mhoffmann-wbs]
---

## Welche der folgenden Anwendungen des maschinellen Lernens erfordern eine gruppenbewusste Kreuzvalidierung? {#q-grp1 .multi}

- [x] Hauspreise in neuen Vierteln vorhersagen, die nicht in den Trainingsdaten vorkamen
- [ ] Kundenabwanderung (Churn) anhand demografischer Daten und der Transaktionshistorie vorhersagen
- [ ] Nutzer:innen Produkte auf Basis ihrer Kaufhistorie empfehlen
- [x] Wiedereinweisungen ins Krankenhaus anhand von Patientenakten aus nur einem Teil der Krankenhäuser vorhersagen

## Welche Kreuzvalidierungsmethode ist wichtig, wenn es seltene Klassen in der Zielvariable gibt? {#q-aff1 .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode kann bei großen Datensätzen Trainingszeit sparen? {#q-pb2l .single}

- [x] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode bewertet Modelle nur danach, wie gut sie Ereignisse vorhersagen, die nach den Daten liegen, auf denen sie trainiert wurden? {#q-v29r .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [x] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode hilft zu messen, ob Modelle auf Gruppen extrapolieren können, die sie noch nie gesehen haben? {#q-lyvb .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [x] GroupKFold
- [ ] TimeSeriesSplit
