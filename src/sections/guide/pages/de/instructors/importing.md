# Inhalte importieren

Du musst nicht alles selbst tippen. Die App importiert Quizze, Karteikarten, Warm-ups und Datensätze aus Dateien, die du schon hast, prüft sie in deinem Browser und veröffentlicht sie als Pull Request. Wie das Veröffentlichen funktioniert, steht unter [Inhalte erstellen und veröffentlichen](#/guide/instructors/content).

## Mentimeter-Quizze

Exportiere deine Ergebnisse aus Mentimeter als Excel-Datei (.xlsx). In der App öffnest du auf [Veröffentlichen](#/publishing) **Neues Bibliotheks-Quiz** und wechselst zum Reiter **Importieren**, neben **Formular** und **Markdown**. Wähle die Datei, und das Quiz öffnet sich im Formular. Fragen, Antworten und richtige Lösungen werden übernommen (Auswahl- und Quiz-Wettbewerbsfolien), Stimmen nicht. Hat in einer Sitzung niemand zu einer Folie abgestimmt, kommen ihre Antworten aus einer anderen Sitzung derselben Datei. Ergänze Kurse und Themen, prüfe die Antworten und nutze **In der Bibliothek veröffentlichen**.

Im Terminal geht dasselbe mit einem Skript:

```bash
npm run import:mentimeter -- export.xlsx content/quizzes/my-quiz.md --title "My quiz" --strip-hints
```

Danach setzt du Kurse und Themen im Kopf der Datei und führst `npm run content:check` aus. Der Reiter **Importieren** nimmt auch eine Quiz-Datei (.md) an, zum Beispiel eine, die jemand mit dir geteilt hat. **Importieren** auf der Quiz-Seite macht dasselbe für deine eigenen Quizze; von dort übernimmt **In der Bibliothek veröffentlichen** ein Quiz in die Bibliothek.

## Quiz einer teilnehmenden Person

Teilnehmende können eigene Quizze als Link teilen. Öffnest du so einen Link, steht dir der Button **Zur Bibliothek hinzufügen …** zur Verfügung. Er öffnet den Editor mit dem Quiz, auf versteckt gesetzt und ohne die Person als Autor:in, mit einem Hinweis, Fragen, Antworten, Kurse und Themen zu prüfen. Das Veröffentlichen öffnet einen Pull Request mit einer neuen Quiz-Datei; teile es mit einem Batch oder mach es öffentlich, sobald du zufrieden bist.

## Karteikarten

Unter [Karteikarten](#/flashcards) nimmt **Importieren** an:

- JSON-Dateien aus Prep-Apps oder einen GitHub-Ordner damit (du wählst ein Unterthema pro Lernziel oder pro Aufgabe)
- eine Karteikarten-Webseite auf einer Seite (.html)
- CSV oder TSV aus Anki oder Quizlet, mit Vorderseite, Rückseite und optional einem Unterthema
- eine Stapeldatei (.zip), aus PracticeHub heruntergeladen, mit ihren Bildern

Du kannst Dateien laden oder einen Link einfügen. Nach dem Import behält **In meinen Stapeln speichern** den Stapel in deinem Browser; **Bearbeiten und in der Bibliothek veröffentlichen** öffnet ihn im Stapel-Editor, wo du Titel korrigierst, Karten neu gruppierst und veröffentlichst. Ein Stapel aus einem Link merkt sich diesen, und das Feld **Quelle** kann den Link später auf Änderungen prüfen und ausgewählte übernehmen.

## Warm-ups

Wähle auf der Warm-up-Seite **Warm-ups importieren**. Du kannst mitbringen:

- ein SQL-Skript mit einem Block pro Kurstag (`-- SQL-2 Warmup: …`) und nummerierten Aufgaben-Kommentaren
- ein Jupyter- oder Colab-Notebook (.ipynb) oder eine `.py`-Datei mit `# %%`-Zellen und Überschriften wie „Exercise 1: …“

Füge unter **Mit Lösungen (optional)** dieselbe Datei mit Lösungen hinzu, um sie ebenfalls zu importieren. Notebooks dürfen auch Überschriften wie „Question 1: …“ oder einfach „1. …“ verwenden. Die importierten Warm-ups erscheinen mit ihrer Aufgabenzahl. **Aus Sicht der Studierenden testen** zeigt eines so, wie Studierende es sehen: Ausführen, Prüfen, Tipps und Lösungen funktionieren, gespeichert wird nichts. **Im Editor öffnen** öffnet es als Entwurf; **Zurück zum Import** führt zur Liste, wie du sie verlassen hast, und das Warm-up ist als „im Editor bearbeitet“ markiert (veröffentlicht wird sein Entwurf). **Als Entwürfe speichern** behält alle in deinem Browser, um sie später fertigzustellen, **Herunterladen** gibt dir die Dateien, und **Alle als einen Pull Request veröffentlichen** veröffentlicht sie. Prüfe die Aufgaben vorher: Gib an, welche Spalten ein Ergebnis haben soll (SQL) oder welche Variable es enthält (Python), damit **Prüfen** vergleichen kann.

Liest das Setup eines Notebooks Daten von Webadressen (auch Links zu Google Drive und Google Sheets), bietet der Abschnitt **Daten** zwei Wege, das Warm-up davon unabhängig zu machen:

- **Ein neuer Datensatz mit einer Kopie der Daten**: **Kopie herunterladen** für jede Adresse, oder **Datei hochladen**, wenn der Download verweigert wird (Google Drive verweigert ihn). Die Kopien kommen als neuer Datensatz in denselben Pull Request. Bestätige, dass die Daten keine personenbezogenen Daten enthalten, denn das Repository ist öffentlich.
- **Ein Datensatz, der schon in der Bibliothek ist**: Wähle den Datensatz und für jede Adresse die Datei mit denselben Daten.

In beiden Fällen liest das Setup danach die Dateien unter `/data/` statt der Adressen. Der neue Datensatz kommt auch mit in den Editor.

Ein Notebook ohne Lösungen kann sie später bekommen: Öffne das Warm-up im Editor und wähle **Lösungen aus einem Notebook** mit dem Notebook, das sie enthält. Sie werden den Aufgaben nach Reihenfolge zugeordnet; Aufgaben mit Lösung behalten sie.

## Datensätze

Öffne **Datensätze** auf der Warm-up-Seite und wähle **Neuer Datensatz**. Unter **Daten** kannst du hochladen:

- einen MySQL-Dump (.sql) für SQL-Warm-ups
- Datendateien (.csv, .tsv, .json, .txt) für Python, das sie unter `/data/` liest
- CSV-Dateien oder eine Excel-Arbeitsmappe (eine CSV pro Blatt), die zu SQL-Tabellen werden

Alles wird in deinem Browser umgewandelt und geprüft; du siehst Tabellen, Zeilenzahlen und Datenbankgröße (**Diagramm anzeigen** zeichnet die Tabellen mit ihren Schlüsseln und Beziehungen) sowie Probleme wie fehlschlagende Anweisungen, bevor du veröffentlichst. Bestätige, dass du die Daten auf personenbezogene Daten geprüft hast, und veröffentliche. Der Ordnername wird zur ID des Datensatzes und ändert sich später nicht, weil Warm-ups sich darauf beziehen.
