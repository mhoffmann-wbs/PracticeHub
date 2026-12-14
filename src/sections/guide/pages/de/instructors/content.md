# Inhalte erstellen und veröffentlichen

Alle Übungsinhalte liegen als Dateien im Ordner `content/` des GitHub-Repositorys des Projekts: Markdown mit einem kleinen YAML-Kopf für Quizze, Material und Warm-ups, ein Ordner pro Kartenstapel oder Datensatz. Du kannst alles in der App erstellen und bearbeiten. Beim Veröffentlichen öffnet die App einen Pull Request auf GitHub mit denselben Dateien, für Teilnehmende ändert sich also erst etwas, wenn er gemergt ist.

## In der App erstellen

Öffne [Veröffentlichen](#/publishing). Unter **Erstellen** findest du die Editoren für Bibliotheksinhalte:

- **Neues Bibliotheks-Quiz**: ein Formular (**Formular**), die Quiz-Datei selbst (**Markdown**) oder eine Datei als Ausgangspunkt (**Importieren**: ein Mentimeter-Export oder eine Quiz-Datei), mit Fragetypen wie Einfachauswahl, Mehrfachauswahl, Wortwolke, Skala, Rangfolge, Text und Zahl. Du legst Titel, Kurse, Themen, **Sichtbarkeit** und die Verwendung fest (im eigenen Tempo, mit Zeitfenster, live). **Set** und **Reihenfolge im Set** ordnen es einer Gruppe zu, nach der Teilnehmende filtern können (die Sets stehen in `content/sets.yml`); **Neues Set** fügt dort im selben Pull Request eines hinzu. Für eine Übersetzung wählst du ihre **Sprache** und unter **Übersetzung von** das übersetzte Quiz: Listen zeigen dann beide als eine Karte mit einer Flagge pro Sprache. Eine Übersetzung behält die Fragen des Originals (gleiche Fragen-IDs), mit gleich vielen Optionen, den richtigen an denselben Stellen und denselben Punkten; die Inhaltsprüfung meldet jede Abweichung. Nur so können Teilnehmende ein geteiltes oder Live-Quiz in beiden Sprachen spielen. Das Feld **Bilder** fügt Bilder hinzu, **Bilder hinzufügen** lädt sie hoch; in einer Frage, einer Option oder einer Erklärung zeigst du eines mit `![Beschreibung](images/name.png)`. Hake bei einer Frage **Vor Studierenden verstecken** an, um sie für dich zu behalten: Studierende bekommen das Quiz in jedem Modus ohne sie, und sie zählt nicht in ihren Punkten. Lehrkräfte sehen sie weiterhin, markiert mit **Für Studierende versteckt**, unter **Alle Fragen und Antworten** auf der Quizseite und im Editor. Eine Übersetzung muss dieselben Fragen verstecken wie ihr Original.
- **Neue Materialseite**: Markdown-Text; Überschriften ergeben das Inhaltsverzeichnis, ein Link allein in einem Absatz wird zur Link-Karte. Es gibt eine **Vorschau**.
- **Neuer Bibliotheksstapel**: Unterthemen mit Karten, eine Einleitung und **Neue Karten pro Tag**. Das Feld **Bilder** fügt Bilder hinzu, **Bilder hinzufügen** lädt sie hoch; auf einer Karte zeigst du eines mit `![Beschreibung](images/name.png)`.
- **Neues Warm-up**: Angaben als Formular, Aufgaben als Markdown und **Lösungen prüfen**, was jede Lösung auf dem Datensatz in deinem Browser ausführt. **Set** funktioniert wie bei Quizzen (mit **Neues Set**); **Reihe** verlinkt Warm-ups, die aufeinander folgen, und **Position in der Reihe oder im Set** ordnet sie. **Aus Sicht der Studierenden testen** zeigt das Warm-up vor dem Veröffentlichen so, wie Studierende es sehen (**Vorschau aktualisieren** nach Änderungen). Ein neues Warm-up ist beim Arbeiten ein Entwurf in deinem Browser: Es steht unter **Entwürfe** auf der Warm-up-Seite, wo du es öffnen oder löschen kannst, **Entwurf speichern** speichert es sofort, und **Herunterladen** gibt dir die Datei (mit ihrem neuen Datensatz, falls es einen hat), um sie selbst ins Repository zu legen.
- **Neuer Datensatz**: siehe [Importieren](#/guide/instructors/importing).

Neue Quizze, Karteikartenstapel und Warm-ups (auch importierte und kopierte) haben zunächst die **Sichtbarkeit** versteckt: Gib sie für Batches frei oder stelle sie auf öffentlich (siehe [Freigeben](#/guide/instructors/sharing)).

Um bestehende Inhalte zu ändern, öffne sie und nutze den Bearbeiten-Button. Um ein neues Quiz aus einem bestehenden zu beginnen, öffne das Quiz und wähle **Kopieren**: Der Editor öffnet ein neues Bibliotheks-Quiz mit dessen Fragen, Einstellungen und Bildern, betitelt „Kopie von …“. Gib ihm einen eigenen Titel (der Dateiname folgt ihm) und veröffentliche es wie jedes neue Quiz.

Antworten von Studierenden werden pro Antwortoption gespeichert. Korrigierst du den Wortlaut einer Option im Quiz-Formular, bleibt es dieselbe Option, und die Antworten zählen weiter. Um eine andere Antwort an ihre Stelle zu setzen, lösche die Option und füge eine neue hinzu: Antworten auf die alte Option zählen dann in den Ergebnissen nicht mehr (die Frage fällt für sie heraus, weder richtig noch falsch).

## Entwürfe

Beim Bearbeiten werden deine unveröffentlichten Änderungen in diesem Browser gespeichert. Schließt du den Tab, bietet der Editor beim nächsten Mal **Wiederherstellen** oder **Verwerfen** an. Entwürfe verlassen deinen Browser nie. Ist sein Speicher voll, sagt der Editor es dir: Veröffentliche oder lade deine Arbeit dann herunter, oder lösche alte Entwürfe.

## Als Pull Request veröffentlichen

Drück **Veröffentlichen…**. Beim ersten Mal bittet **GitHub verbinden** dich, Schreibzugriff mit dem GitHub-Konto zu erlauben, das mit deinem Profil verknüpft ist. Der Dialog zeigt dann den Titel des Pull Requests und eine optionale Notiz für Reviewer; **Pull Request erstellen** öffnet ihn.

Der Pull Request wird automatisch von der CI geprüft. Sobald ihn jemand mergt, ist die Änderung nach dem nächsten Deployment live, meist nach wenigen Minuten. Deine letzten Pull Requests und ihr Stand (offen, gemergt, geschlossen) stehen auf der Seite Veröffentlichen.

Hat jemand dieselbe Datei auf GitHub geändert, während du bearbeitet hast, siehst du beide Versionen. Du kannst **GitHub-Version in den Editor laden** oder **Meine trotzdem veröffentlichen**, was die andere ersetzt.

### Ohne Schreibzugriff auf das Repository

Direkt ins Repository gehen Pull Requests nur bei seinen Collaborators. Ist dein GitHub-Konto keiner, sagt der Dialog das und bietet bei jedem Veröffentlichen stattdessen drei Wege an:

- **Aus meinem Fork veröffentlichen** legt beim ersten Mal eine Kopie des Repositorys in deinem GitHub-Konto an und öffnet den Pull Request von dort. Er wird wie jeder andere geprüft und gemergt und steht auch auf der Seite Veröffentlichen.
- **Zugang anfordern** öffnet eine Anfrage auf GitHub. Steht dein GitHub-Konto auf der Liste der Lehrkräfte (`content/instructors.yml` oder die Organisation `INSTRUCTOR_ORG`), bekommst du in ein, zwei Minuten eine Einladung. Nimm sie mit **Einladung öffnen** an: Der Dialog prüft alle 15 Sekunden (oder drück **Jetzt prüfen**) und veröffentlicht ab dann direkt. Alle anderen Anfragen warten auf die Inhaberin oder den Inhaber des Repositorys.
- **Als ZIP herunterladen** speichert deine Änderungen in einer Datei. Schick sie jemandem mit Zugang: Auf der Seite Veröffentlichen nimmt **Änderungen von Kolleg:innen veröffentlichen** die Datei, zeigt, was sie ändert und löscht, und **Pull Request öffnen** öffnet ihn mit dir als Autor:in.

Hier siehst du eine Quiz-Datei neben ihrer Darstellung in der App:

::example quiz-source

## Inhalte löschen

Öffne das Quiz, den Kartenstapel, das Warm-up oder die Materialseite und drück **Löschen**. Wie jede Änderung läuft auch das Löschen über einen Pull Request: Der Dialog zeigt, was mitgelöscht wird, und **Pull Request erstellen** öffnet einen, der alle Dateien entfernt (bei einem Stapel den ganzen Ordner, bei einem Quiz die Bilder) und den Inhalt in `content/deleted.yml` einträgt. Für Teilnehmende ändert sich nichts, bis er gemergt ist.

- Löschst du ein Original-Quiz, werden seine Übersetzungen mitgelöscht; löschst du eine Übersetzung, bleibt das Original.
- Bei einem Warm-up, dessen Datensatz kein anderes Warm-up nutzt, kannst du den Datensatz im selben Pull Request löschen. Prüf vorher, dass ihn keine automatischen Prüfungen einer Aufgabe nutzen.

Sobald der Pull Request gemergt und ausgeliefert ist, räumt die App alles auf, was sie dazu gespeichert hat: wo es geteilt ist (mit den veröffentlichten Ergebnissen zeitgesteuerter Quizze), Problemmeldungen dazu, Live-Sitzungen damit (die App jeder Lehrkraft entfernt ihre eigenen) sowie Versuche und Fortschritt der Teilnehmenden (die App jeder Person entfernt ihre, sobald sie sie das nächste Mal öffnet). Damit verdiente XP, Serien und Abzeichen bleiben. Ein alter Link zeigt, dass der Inhalt gelöscht wurde, und seine ID kann nie wieder verwendet werden, damit nichts Altes an einem neuen Inhalt hängen bleibt.

## Dateien direkt schreiben

Du kannst die Dateien im Repository auch selbst bearbeiten. Die Formate stehen in `content/README.md`. Vor dem Push führst du aus:

```bash
npm run content:check
```

Das prüft jede Datei und meldet Fehler mit Datei und Zeile. Lass bei neuen Fragen die IDs weg und führ `npm run content:ids` aus, das ergänzt sie.

## Gut zu wissen

- IDs ändern sich nie. Fortschritt, Verlauf und Meldungen sind an der ID gespeichert, also bleibt eine veröffentlichte ID bestehen, auch wenn du den Inhalt umbenennst.
- Richtige Antworten stehen nicht in dem, was Teilnehmende herunterladen: Sie liegen in getrennten Lösungsdateien und werden nur beim Prüfen einer Antwort verwendet.
- Versteckte Inhalte sehen nur Batches, mit denen sie geteilt sind; siehe [Teilen](#/guide/instructors/sharing). Teilst du eine Sprachfassung eines Quiz, teilst du alle.
- Von Teilnehmenden gemeldete Karten, Fragen und Aufgaben erscheinen im [Meldungseingang](#/guide/instructors/reports) mit einem Link zum passenden Editor.
