# Warm-ups

Warm-ups sind kurze SQL- oder Python-Übungen, die direkt in deinem Browser auf echten Daten laufen. Du schreibst Code, führst ihn aus und vergleichst ihn mit der Musterlösung. Öffne [Warm-ups](#/warmups), um die Liste zu sehen. Gehören Warm-ups zu einem **Set**, etwa die Warm-ups eines Kurses, kannst du die Liste danach filtern.

## So sieht ein Warm-up aus

Ein Warm-up hat eine Einleitung und mehrere Aufgaben. Jede Aufgabe hat eine Beschreibung, einen Code-Editor und eine Reihe von Buttons:

::example warmup-task

Warm-ups können zu einer Reihe gehören, sodass du von einem Teil zum nächsten wechseln kannst. Oben siehst du, wie viele Aufgaben du schon gelöst hast.

## SQL-Warm-ups

SQL-Warm-ups nutzen einen Datensatz über Museen. Die Datenbank läuft in deinem Browser (SQLite über sql.js), es wird also nichts versendet. Beim ersten Besuch wird die Datenbank geladen, das kann kurz dauern; danach behält dein Browser sie. Über der ersten Aufgabe stehen die Tabellen mit ihren Spalten; **Vorschau** zeigt die ersten Zeilen einer Tabelle, **Vorschau ausblenden** schließt sie wieder. **Diagramm anzeigen** zeichnet, wie die Tabellen zusammengehören:

::example schema-diagram

Jeder Kasten ist eine Tabelle mit ihren Spalten: **PK** markiert den Primärschlüssel, **FK** einen Fremdschlüssel, der auf den Schlüssel einer anderen Tabelle verweist (**PF** ist beides). Eine Linie verbindet einen Fremdschlüssel mit dem Schlüssel, auf den er verweist. An der Tabelle mit dem Fremdschlüssel bedeutet die Gabel „viele Zeilen hier können zu einer Zeile dort gehören“; am anderen Ende bedeutet ein Strich „genau eine“ und ein Kreis „möglicherweise keine“ (der Schlüssel darf leer sein). Verbinde Tabellen entlang dieser Linien, zum Beispiel `works.artist_id = artists.artist_id`. Deklariert eine Datenbank keine Fremdschlüssel, sind die Linien gestrichelt: Sie sind aus Spaltennamen wie `artist_id` erraten.

Beachte: Der Browser nutzt SQLite, nicht MySQL. Die meisten Datums- und Textfunktionen gehen, Stored Procedures, `CALL` oder Benutzervariablen dagegen nicht; die Seite warnt dich, wenn du so etwas verwendest.

## Python-Warm-ups

Python-Warm-ups laufen in Pyodide, einem Python, das in deinem Browser lebt. Der erste Start dauert etwas (die Seite nennt jedes Paket, das sie lädt), spätere Besuche sind schneller. Gut zu wissen:

- Ein Setup-Block läuft automatisch und wird eingeklappt gezeigt.
- Alle Aufgaben teilen sich einen Notebook-Namensraum: Eine Variable aus Aufgabe 1 gibt es auch in Aufgabe 2.
- Diagramme mit matplotlib oder seaborn erscheinen unter dem Code.
- Datensätze sind Dateien unter `/data/`, zum Beispiel `pd.read_csv("/data/example.csv")`. Den Dateinamen nennt die Aufgabe oder das Setup.
- Wenn du **Stopp** drückst, ein Lauf das Zeitlimit überschreitet oder du **Python neu starten** wählst, ist der Namensraum wieder leer. Aufgaben, die auf früheren aufbauen, bieten dann **Alle darüber ausführen** an.
- Python-Warm-ups brauchen eine Verbindung, weil Pyodide von einem CDN geladen wird.

## Ausführen, prüfen, lösen

Schreib deinen Code und drück **Ausführen** oder **Strg+Enter** (**Cmd+Enter** auf dem Mac). Du siehst das Ergebnis als Tabelle, Textausgabe oder Abbildung. Fehlermeldungen kommen mit einem Hinweis, worauf du achten solltest, etwa Tabellen- oder Spaltenname.

**Prüfen** vergleicht deine Arbeit mit der Musterlösung. Bei SQL ist das das Ergebnis; du erfährst, ob Spalten, Zeilen oder die Reihenfolge abweichen. Bei Python wird eine Variable verglichen, die Textausgabe oder die eigenen Prüfungen der Aufgabe laufen, und du siehst, was anders ist. Besteht sie, wird die Aufgabe als **Gelöst** markiert. Manche Aufgaben haben keine automatische Prüfung; dort drückst du selbst **Als erledigt markieren**.

## Tipps und Lösungen

**Tipp** öffnet einen kleinen Hinweis. **Lösung zeigen** zeigt die Musterlösung (und Alternativen), nachdem gefragt wurde, ob du sie vor einem eigenen Versuch sehen willst. **In den Editor kopieren** übernimmt sie in deinen Editor, **Lösung ausblenden** schließt sie wieder. Deine Lehrkräfte sehen, wie viele Prüfungen und angesehene Lösungen es pro Aufgabe gibt. Nutze sie also ruhig, wenn du feststeckst.

## Bonusaufgaben

Aufgaben mit dem Etikett **Bonus** sind freiwillige Extras. Sie zählen nicht zu den 100 Prozent eines Warm-ups.

## Wo dein Code gespeichert wird

Dein Code pro Aufgabe wird beim Tippen in diesem Browser gespeichert, du kannst den Tab also schließen und später weitermachen. Welche Aufgaben du gelöst hast, gehört zu deinem Fortschritt (siehe [Fortschritt](#/guide/students/progress)). Auf anderen Geräten ist dein Code nicht vorhanden.

Um ein Warm-up noch einmal von vorn zu machen, drücke **Neu beginnen** neben der Zahl der gelösten Aufgaben. Dein Code wird auf die Vorlagen zurückgesetzt und keine Aufgabe zählt mehr als gelöst, daher erscheint das Warm-up nicht mehr unter **Weitermachen** auf [Heute](#/guide/students/today). Deine Lehrkräfte sehen weiterhin die Prüfungen und Lösungen, die du vorher angesehen hast. Ein abgeschlossenes Warm-up behält sein Ergebnis und hat kein **Neu beginnen**.
