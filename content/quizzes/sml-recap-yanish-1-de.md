---
id: sml-recap-yanish-1-de
title: SML-Wiederholung Teil 1 (Yanish)
description: "Wiederholung der ersten Wochen: überwachtes Lernen, Baselines, Bias und Varianz, Data Leakage, Kreuzvalidierung und Encoding."
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-recap-yanish-1
set: sml-instructor-quizzes
order: 2
visibility: hidden
authors: [mhoffmann-wbs]
---

## Wie unterscheidet sich überwachtes maschinelles Lernen von klassischer Programmierung? {#q-v8z1 .single}

- [x] Bei klassischer Programmierung codieren wir die Regeln für Vorhersagen selbst, bei SML geben wir der Maschine Beispiele und sie findet die Regeln selbst
- [ ] Bei klassischer Programmierung schreiben wir Code, bei maschinellem Lernen müssen wir nicht mehr programmieren
- [ ] Klassische Programmierung nutzen wir, um Dinge in Kategorien einzuteilen, maschinelles Lernen, um konkrete Zahlen vorherzusagen
- [ ] Klassische Programmierung nutzen wir, wenn ein Problem zu komplex für maschinelles Lernen ist

## Welche der folgenden Aussagen beschreiben den Unterschied zwischen unüberwachtem und überwachtem maschinellem Lernen korrekt? {#q-47sy .multi}

- [x] SML setzt voraus, dass die Daten mit den richtigen Vorhersagen gelabelt sind
- [x] Wir können messen, wie „korrekt“ ein SML-Modell ist
- [ ] SML und UML können dieselben Aufgaben lösen, aber SML hat in der Regel eine höhere Performance
- [ ] UML läuft ohne Überwachung, während SML einen Menschen braucht, der jede Vorhersage des Modells bewertet

## Wie lernen Algorithmen des überwachten maschinellen Lernens? {#q-r4tv .single}

- [x] Der Algorithmus erkennt Muster, die die Prädiktoren mit den Labels verbinden
- [ ] Der Algorithmus nutzt ein vorprogrammiertes Weltverständnis, um die Daten zu interpretieren
- [ ] Der Algorithmus ist eine Black Box, wir wissen nicht, wie er lernt
- [ ] Der Algorithmus errät intuitiv den Zusammenhang zwischen Features und Labels

## Was ist der Unterschied zwischen Prädiktoren und Zielvariablen? {#q-rfmt .single}

- [ ] Prädiktoren sind numerisch, Zielvariablen sind kategorial
- [ ] Prädiktoren sind kategorial, Zielvariablen sind numerisch
- [x] Mit Prädiktoren sagt man die Zielvariablen voraus
- [ ] Mit Zielvariablen sagt man die Prädiktoren voraus

## Was ist ein Train-Test-Split? {#q-c662 .single}

- [x] Eine Methode, um zu testen, ob ein Modell generalisieren kann: Ein Teil der Daten wird zurückgehalten, das Modell wird darauf nicht trainiert, sondern getestet
- [ ] Eine Art von Machine-Learning-Algorithmus, der die Daten wiederholt in Gruppen aufteilt
- [ ] Der Schritt, in dem wir die Prädiktoren von ihren Labels trennen
- [ ] Die Unterscheidung zwischen der Phase, in der wir Modelle trainieren, und der Phase, in der wir sie in der echten Welt einsetzen

## Was sind Beispiele für Baseline-Modelle? {#q-jrdm .multi}

- [x] Dummy-Modelle, die immer einfach die häufigste Klasse in den Trainingsdaten vorhersagen
- [x] Heuristische Modelle, die von Hand auf Basis von Domänenwissen und/oder einfacher Datenexploration gebaut werden
- [x] Sehr einfache ML-Modelle wie ein kleiner Entscheidungsbaum
- [ ] Hauptkomponentenanalyse zur Dimensionsreduktion

## Wozu dient ein heuristisches Modell? {#q-b60o .multi}

- [x] Um festzustellen, ob maschinelles Lernen überhaupt nötig ist
- [x] Um eine Baseline bereitzustellen, mit der man die Modellperformance vergleichen kann
- [x] Um ein Gefühl für das Problem zu bekommen, das der Algorithmus lösen muss
- [ ] Um deine Fähigkeiten als Analyst:in zu testen

## Was ist Imputation? {#q-yx5e .single}

- [x] Die Methode, fehlende Werte für Modelle aufzufüllen, die nicht damit umgehen können
- [ ] Die Methode, nicht-numerische Daten in Zahlen umzuwandeln
- [ ] Die Methode, Daten so zu skalieren, dass sie alle auf einer vergleichbaren Skala liegen
- [ ] Die Methode, ein Modell an Daten anzupassen, damit es Vorhersagen treffen kann

## Was passiert, wenn wir .fit( ) ausführen, und welche Parameter werden benötigt? {#q-jf4w .single}

- [ ] Das Modell trifft mit den X-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X-Daten ein Modell (Mustererkennung)
- [ ] Das Modell trifft mit den X- und y-Daten eine Vorhersage (Musterausnutzung)
- [x] Der Algorithmus trainiert mit den X- und y-Daten ein Modell (Mustererkennung)

## Was passiert, wenn wir .predict( ) ausführen, und welche Parameter werden benötigt? {#q-he7k .single}

- [x] Das Modell trifft mit den X-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X-Daten ein Modell (Mustererkennung)
- [ ] Das Modell trifft mit den X- und y-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X- und y-Daten ein Modell (Mustererkennung)

## Was passiert, wenn ein Entscheidungsbaum zur Vorhersage von Daten verwendet wird? {#q-zrcs .single}

- [x] Jeder Entscheidungsknoten stellt den Daten eine Frage, die bestimmt, welchem Ast sie folgen. Am Ende wird das häufigste Label im Blattknoten vorhergesagt
- [ ] Jedem Datenpunkt werden alle Fragen des Baums gestellt. Vorhergesagt wird dann das häufigste Label unter allen Knoten, bei denen die Antwort „ja“ war
- [ ] Der Algorithmus erstellt für jeden Datenpunkt einen neuen Baum und sagt den Durchschnitt der Antworten der Blattknoten voraus
- [ ] Mit den Daten wird der Baum gegossen. Die Vorhersage hängt davon ab, ob der Baum wächst oder verwelkt

## Wenn die Trainings-Accuracy deutlich höher ist als die Test-Accuracy, ist das ein Zeichen dafür, dass … {#q-kuft .single}

- [x] das Modell overfittet hat
- [ ] das Modell underfittet hat
- [ ] das Modell noch nicht an die Trainingsdaten angepasst wurde
- [ ] beim Train-Test-Split ein Fehler passiert ist

## Was bedeutet es, wenn ein Algorithmus einen hohen Bias hat? {#q-dipt .single}

- [ ] Das Modell macht systematische Fehler, es hat overfittet
- [x] Das Modell macht systematische Fehler, es hat underfittet
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb underfittet es
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb overfittet es

## Was bedeutet es, wenn ein Algorithmus eine hohe Varianz hat? {#q-2zb0 .single}

- [ ] Der Bias des Modells ist zu niedrig, deshalb underfittet es
- [ ] Der Bias des Modells ist zu hoch, deshalb overfittet es
- [ ] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat underfittet
- [x] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat overfittet

## Was ist Rauschen? {#q-t071 .single}

- [x] Rauschen sind unregelmäßige Schwankungen in den Daten, die keinen erkennbaren, für die gesamte Population geltenden Mustern folgen
- [ ] Rauschen ist notwendig, damit das Modell verallgemeinerte Vorhersagen treffen kann
- [ ] Rauschen beschreibt, wie unsicher ein Modell bei seinen Vorhersagen ist
- [ ] Rauschen ist eine Leistungsmetrik, die bewertet, wie gut das Modell mit Randfällen und Ausreißern umgeht

## Welche der folgenden Dinge sind Quellen von Rauschen? {#q-7xx3 .multi}

- [x] Abweichungen von Mustern durch Zufall
- [x] Ursachen, die einem Muster folgen, aber im vorliegenden Datensatz nicht erkennbar sind
- [x] Instanzen, die zu spezifisch sind, um zu generalisieren
- [ ] Data Leakage

## Was passiert, wenn wir in unseren Modellen mehr Komplexität zulassen? {#q-73vm .multi}

- [x] Die Trainings-Accuracy steigt (fast) immer
- [ ] Die Test-Accuracy sinkt (fast) immer
- [x] Das Modell overfittet mit höherer Wahrscheinlichkeit
- [x] Das Modell kann nuanciertere Muster in den Daten erkennen

## Wozu dient max_depth? {#q-76wq .single}

- [ ] max_depth maximiert die Anzahl der Fragen, die der Baum stellen kann, und erhöht so seine Komplexität
- [x] max_depth begrenzt die Komplexität eines Entscheidungsbaums und reduziert so Overfitting
- [ ] max_depth setzt eine feste Obergrenze für die Größe der Blattknoten eines Entscheidungsbaums
- [ ] max_depth legt im Voraus eine bestimmte Anzahl an Fragen fest, die der Baum den Daten stellt

## Was ist Regularisierung? {#q-8jzw .single}

- [x] Eine Methode, Overfitting zu reduzieren, indem man die Komplexität des Modells begrenzt
- [ ] Eine Vorverarbeitungsmethode, die die Varianz der Daten verringert
- [ ] Eine Methode, bei der der Data Scientist einen Teil der Daten als „Validierungsdaten“ zurückhält, um Overfitting zu reduzieren
- [ ] Eine Vorverarbeitungsmethode, die die Varianz in den Daten erhöht

## Welche drei davon sind die wichtigsten Fehlerquellen? (wähle drei) {#q-jiiy .multi}

- [x] Bias
- [x] Varianz
- [x] Rauschen
- [ ] Data Leakage

## Was ist Data Leakage? {#q-yjby .single}

- [x] Wenn das Modell irgendwie Zugriff auf Informationen über den Test bekommt, die es bei Vorhersagen in der echten Welt nicht hätte
- [ ] Wenn Informationen im gelabelten Datensatz beschädigt werden oder verloren gehen
- [ ] Wenn das Modell die Trainingsdaten falsch klassifiziert
- [ ] Wenn Daten anfangen, aus dem Computer zu tropfen

## Wie können wir Data Leakage verhindern? {#q-uxcy .multi}

- [x] Indem wir die Testdaten bei der Datenexploration nicht ansehen
- [ ] Indem wir die Modellkomplexität beschränken (Regularisierung)
- [x] Indem wir das Modell nicht als Reaktion auf die Testperformance verändern
- [x] Indem wir mit Kreuzvalidierung die Fähigkeit des Modells zu generalisieren bewerten, ohne die Testdaten zu verwenden

## Was ist Kreuzvalidierung? {#q-e517 .single}

- [ ] Eine Methode, die Hyperparameter automatisch einstellt
- [ ] Ein Optimierungsalgorithmus, der Modellparameter effizient anpasst, damit sie zu den Daten passen
- [ ] Eine Methode, bei der wir einen Teil der Daten als „Validierungsdaten“ zurückhalten und unsere Modelle für den Rest des Tuning-Prozesses darauf testen
- [x] Eine Methode, bei der wir Modelle mit denselben Hyperparametern auf verschiedenen Teilmengen der Trainingsdaten trainieren und auf den übrigen Trainingsdaten testen

## Warum ist Kreuzvalidierung für das Hyperparameter-Tuning hilfreich? {#q-kr4c .single}

- [ ] Sie erzeugt das beste Modell, indem sie es durch wiederholtes Training verfeinert
- [ ] Sie erzeugt viele Modelle mit unterschiedlichen Hyperparametern und liefert uns das beste
- [x] Wir können die Generalisierungsleistung messen, ohne die Testdaten zu verwenden
- [ ] Sie kann uns sagen, ob ein mit bestimmten Hyperparametern trainiertes Modell underfittet hat, indem man die Scores aller Fits mit diesen Einstellungen vergleicht

## Was ist Encoding? {#q-id0y .single}

- [ ] Der Prozess, für jede Kategorie einer kategorialen Spalte eine neue Spalte zu erstellen
- [ ] Der Prozess, Daten zu kategorisieren
- [ ] Der Prozess, fehlende Werte in einem Datensatz aufzufüllen
- [x] Der Prozess, nicht-numerische Features in Zahlen umzuwandeln

## Wann verwendest du One-Hot-Encoding? {#q-2rpv .multi}

- [x] Wenn alle zu encodenden Kategorien gleich verschieden voneinander sind
- [ ] Wenn du die Reihenfolge der Kategorien erhalten willst
- [x] Wenn die Kategorien keine Reihenfolge haben
- [x] Wenn du nicht-numerische Daten numerisch darstellen willst

## Wenn wir eine Spalte mit 5 Kategorien ordinal encoden, was bedeutet das für den Computer? {#q-9gou .single}

- [x] Kategorie 1 ist Kategorie 2 ähnlicher als Kategorie 5
- [ ] Alle Kategorien sind sich gleich unähnlich
- [ ] Kategorie 1 ist mit niedrigeren Werten der Zielvariable verbunden als Kategorie 5
- [ ] Fehlende Daten werden als Kategorie 3 encodet

## Wenn wir eine Spalte ordinal encoden, welche zusätzliche Information braucht der Computer, die er beim One-Hot-Encoding nicht braucht? {#q-19jg .single}

- [ ] Die Reihenfolge der kategorialen Spalten
- [ ] Die Namen der zu encodenden Spalten
- [x] Die Reihenfolge der Kategorien
- [ ] Die Trainingsdaten
