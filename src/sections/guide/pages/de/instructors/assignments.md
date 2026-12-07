# Aufgaben

Gib einem Batch eine Aufgabe, sammle Texte und Dateien, bewerte sie und schicke sie mit Feedback zurück. Du findest sie unter **Aufgaben** in der Navigation, mit den Tabs **Meine Aufgaben** und **Alle**. Abgaben, die auf deine Bewertung warten, stehen unter **Bewertungen** im Lehrkraft-Teil der Navigation, deren Markierung sie zählt.

## Eine Aufgabe erstellen

Wähle **Neue Aufgabe** oder **Neue Aufgabe** auf der Karte **Aufgaben** der Batch-Übersicht. Das Formular fragt nach:

- **Batch** und **Titel**.
- **Aufgabe (Markdown)**: der Aufgabentext.
- **Frist** (optional): Verspätete Abgaben werden angenommen und als **Verspätet** markiert.
- **Freiwillig (Studierende können abgeben, müssen aber nicht)**: Eine freiwillige Aufgabe ist nie verspätet oder fehlend.
- **Studierende antworten mit**: **Text**, **Dateien** oder **Text und Dateien**. Bei Dateien hakst du die **Erlaubten Dateitypen** an; ohne Haken sind alle erlaubt.
- **Bewertung den Studierenden zeigen**: Feedback sehen sie immer, die Bewertung nur mit diesem Haken. Nimmst du ihn später weg, sehen sie auch schon vergebene Bewertungen nicht mehr.
- **Material**: Verlinke Inhalte der Bibliothek mit **Inhalt aus der Bibliothek verlinken…** und **Hinzufügen**.
- Eine Startdatei zum Herunterladen für Studierende, bis 1 MB komprimiert.
- **Bewertende**: siehe unten.
- **Gruppenabgabe** und **Peer-Review**: siehe unten.

Wähle **Veröffentlichen**, um die Aufgabe auszuteilen, oder **Als Entwurf speichern**, um später weiterzumachen. Einen Entwurf entfernst du mit **Entwurf löschen**. Veröffentlichte Aufgaben werden nicht gelöscht, sondern mit **Archivieren** archiviert; **Archivierte zeigen** listet sie, und **Wiederherstellen** holt eine zurück. **In Batch kopieren…** kopiert eine Aufgabe als Entwurf in einen anderen Batch, ohne Gruppen und Peer-Reviews: Prüfe sie und veröffentliche sie.

## Bewertende

Füge Co-Lehrkräfte unter **Bewertende** hinzu. Nur Bewertende sehen die Abgaben der Aufgabe unter **Bewertungen** und an deren Zähler, und nur sie können die Aufgabe bearbeiten und bewerten. Alle anderen Lehrkräfte können die Aufgabe und die Abgaben trotzdem lesen, sehen aber einen Hinweis, dass sie nicht zu den Bewertenden gehören.

## Gruppen

Hake **Gruppenabgabe (eine Abgabe pro Gruppe)** an, damit Studierende in Gruppen abgeben. Lege die **Anzahl der Gruppen** fest und wähle **Zufällige Gruppen bilden**, oder füge Gruppen hinzu und ordne jede Person von Hand zu. Alle Mitglieder können die eine Abgabe der Gruppe abgeben und ändern, und die Bewertung gilt für alle. Wer in keiner Gruppe ist, wird aufgelistet, damit du die Person hinzufügen kannst. Sobald abgegeben wurde, lässt sich nicht mehr zwischen Gruppen- und Einzelabgabe wechseln, und Gruppen, die abgegeben haben, sind gesperrt: Niemand wechselt in sie hinein oder aus ihnen heraus (ihre Abgabe gehört ihren Mitgliedern).

## Peer-Review

Wähle unter **Peer-Review**, wie viele Reviews jede Person schreibt, von 0 bis 3. Es passiert nichts, bis du auf der Aufgabenseite **Peer-Reviews austeilen** drückst, wofür mindestens zwei Abgaben nötig sind. Nur wer abgegeben hat, macht mit, die Reviews sind gegenseitig anonym, und das Austeilen lässt sich nicht wiederholen.

## Die Abgaben verfolgen

Die Aufgabenseite zeigt alle Studierenden oder alle Gruppen mit einem Status: **Offen**, **Abgegeben**, **Bewertet**, **Zurückgegeben** und die Markierung **Verspätet**. Mit **Nach Status filtern** grenzt du die Liste ein, und du kannst sie als CSV exportieren. **Bewerten** öffnet eine Abgabe.

::example task-list

Das Beispiel zeigt, wie Studierende ihre Liste sehen, mit denselben Markierungen. Im Batch hat die Übersicht eine Karte **Aufgaben**, und die Seite jeder Person listet ihre Aufgaben mit Status und Bewertung. Siehe [das Dashboard](#/guide/instructors/dashboard).

## Speicher

Abgegebene Dateien liegen in der Datenbank der App, deren kostenloser Tarif insgesamt 1 GiB fasst. Die Karte **Speicher** einer Aufgabe schätzt, wie viel sie belegt (komprimierte Dateien aller Runden plus Texte) und welcher Anteil des 1 GiB das ist. In der Liste der Aufgaben zählt **Speicher schätzen** alle Aufgaben zusammen und zeigt den Anteil jeder einzelnen.

**Alle Dateien herunterladen** speichert die aktuellen Dateien jeder Abgabe als ein Zip, mit einem Ordner pro Person oder Gruppe. Sobald eine Aufgabe archiviert ist, entfernt **Dateien löschen…** ihre Dateien in allen Runden, um Speicher freizugeben; Texte, Bewertungen und Feedback bleiben, und eine gelöschte Datei sagt das, wenn jemand sie öffnet. Lade die Dateien vorher herunter, wenn du sie behalten willst.

## Automatische Checks

Bei Python- und SQL-Aufgaben kann die App jede Abgabe prüfen. Wähle im Formular unter **Automatische Checks** **Python** oder **SQL**, einen **Datensatz** und bei Python die **Pakete**, und füge dann Checks hinzu:

- **Python:** Zuerst läuft der Code der Person (ihre `.py`-Dateien, sonst die Codezellen ihres Notebooks, sonst Python-Codeblöcke im Text, mit den Dateien des Datensatzes unter `/data/`). Danach prüfen die Asserts jedes Checks ihre Variablen, zum Beispiel `assert len(df) == 120, "120 Zeilen erwartet"`.
- **SQL:** Das SQL der Person (ihre `.sql`-Dateien, sonst SQL-Codeblöcke im Text) wird in Anweisungen zerlegt. Jeder Check nennt eine **Anweisung** und vergleicht ihr Ergebnis mit deiner Lösungsabfrage; hake bei Bedarf **Reihenfolge der Zeilen zählt** oder **Spalten nach Namen zuordnen** an.

Die Checks laufen in deinem Browser, eine Abgabe nach der anderen, wenn eine bewertende Lehrkraft die Aufgabe oder eine Abgabe öffnet; sie laufen erneut, wenn jemand eine neue Runde abgibt oder du die Checks änderst. Die Aufgabenseite zeigt eine Spalte **Checks** (zum Beispiel 3/4), und die Bewertungsseite listet jeden Check mit dem fehlgeschlagenen Assert oder dem Unterschied auf, dazu einen Button **Erneut ausführen**. Studierende sehen weder die Checks noch ihre Ergebnisse: Sie schlagen eine Bewertung vor, du entscheidest.

## Bewerten

Die Bewertungsseite zeigt die Antwort: Text wird dargestellt, und Dateien lassen sich in der App anzeigen (Code hervorgehoben, Notebooks mit ihren Ausgaben, CSV als Tabelle, Markdown, Bilder) oder herunterladen. Wähle eine **Bewertung**, schreibe **Feedback** und drücke **Bewertung speichern**.

::example task-rating

- **Richtig/Vollständig**, **Teilweise** und **Falsch/Fehlt** sind die drei Bewertungen. Auch wer nichts abgegeben hat, lässt sich bewerten, zum Beispiel mit **Falsch/Fehlt**.
- **Bewerten und zurückgeben** schickt die Abgabe mit einer **Neuen Frist** zurück: Die Person gibt eine weitere Runde ab, frühere Runden bleiben sichtbar.
- Bei Peer-Reviews erscheinen die Reviews dieser Abgabe mit den Namen der Schreibenden. Studierende sehen sie nur anonym.
- Links mit den Namen der vorherigen und nächsten Person führen durch die Abgaben. Nach dem Speichern springt die Seite zur nächsten Abgabe, die auf dich wartet.

Die Seite der Studierenden steht unter [Aufgaben](#/guide/students/assignments).
