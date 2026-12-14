# Erste Schritte als Lehrkraft

Lehrkräfte nutzen dieselbe App wie die Studierenden, mit zusätzlichen Werkzeugen: Batches, Freigaben, Dashboard, Live-Quizze, Meldungen und Veröffentlichen. Diese Seite erklärt, wie du Lehrkraft wirst und was sich dann ändert.

## So funktioniert die Rolle

PracticeHub erkennt Lehrkräfte an ihrem GitHub-Konto. Im Repository gibt es eine Liste erlaubter GitHub-Konten (`content/instructors.yml`). Innerhalb der App kann sich niemand selbst zur Lehrkraft machen.

Um aufgenommen zu werden, bitte eine Maintainer:in, `npm run instructors:add -- <dein GitHub-Login>` auszuführen und die Änderung zu mergen. Die Sicherheitsregeln werden mit dem nächsten Release veröffentlicht, danach wird dein Konto erkannt.

Alternativ kann eine Maintainer:in die Repository-Variable `INSTRUCTOR_ORG` auf eine GitHub-Organisation (`org`) oder eines ihrer Teams (`org/team`) setzen. Alle Mitglieder sind dann zusätzlich zur Liste Lehrkräfte. Die Regeln werden mit jedem Release und einmal täglich aktualisiert, wer der Organisation oder dem Team beitritt oder es verlässt, wird also beim nächsten Durchlauf berücksichtigt. Private Mitgliedschaften sieht PracticeHub nur, wenn das Secret `INSTRUCTOR_ORG_TOKEN` (ein Token mit `read:org`) gesetzt ist; sonst zählen nur öffentliche Mitglieder. Sind auch Studierende Mitglieder der Organisation, nimm ein Team statt der ganzen Organisation. Die Mitglieder melden sich trotzdem mit GitHub an oder verbinden es im Profil, wie unten beschrieben.

Als Lehrkraft bist du noch kein Collaborator im GitHub-Repository. Niemand wird vorab eingeladen: Wähle beim ersten Veröffentlichen im Dialog **Zugang anfordern**, dann bekommt eine Lehrkraft in ein, zwei Minuten eine Einladung. Dafür braucht es das Secret `COLLABORATOR_TOKEN` (ein fein abgestimmtes Token der Inhaberin oder des Inhabers des Repositorys mit Schreibrechten für „Administration“ und „Issues“); ohne es wartet die Anfrage auf sie oder ihn. Bis dahin kannst du aus deinem Fork veröffentlichen oder deine Änderungen als ZIP herunterladen ([Als Pull Request veröffentlichen](#/guide/instructors/content)).

## Registrieren und GitHub verbinden

Am schnellsten: Wähle auf der Anmeldeseite **Weiter mit GitHub** und melde dich mit dem GitHub-Konto von der Liste an. Damit entsteht dein Konto, und GitHub ist in einem Schritt verbunden.

Hast du schon ein Konto mit E-Mail und Passwort, verbinde GitHub stattdessen damit:

1. Öffne dein [Profil](#/account/profile) und such den Abschnitt **GitHub**.
2. Wähle **GitHub verbinden** und melde dich mit dem GitHub-Konto von der Liste an.

**Weiter mit GitHub** wird abgelehnt, wenn es schon ein Konto mit der E-Mail-Adresse deines GitHub-Kontos gibt; verbinde GitHub dann wie oben mit diesem Konto.

Steht das Konto auf der Liste, zeigt das Profil, dass es verbunden ist. Heißt es, das Konto stehe nicht auf der Liste der Dozierenden, ist die Änderung noch nicht veröffentlicht, oder du hast ein anderes GitHub-Konto benutzt.

## Wenn GitHub nicht mehr geht

Die Verbindung teilen sich alle Editoren im selben Browser-Tab. Lehnt GitHub sie ab, vergisst PracticeHub sie überall, und die Editoren bitten dich, dich erneut zu verbinden. Kann ein Editor etwas nicht laden, nennt er den Grund (zum Beispiel das Limit von GitHub mit der Zeit, zu der es zurückgesetzt wird, oder dass die Datei noch nicht auf main ist) und bietet **Noch einmal versuchen** und **GitHub neu verbinden** an.

Geht die Verbindung nach einiger Zeit verloren, liegt es wahrscheinlich daran, dass GitHub pro Person, App und Scope höchstens 10 Tokens behält. Wer sich in vielen Tabs verbindet, entwertet die älteren. Arbeite in einem Tab und wähle **GitHub neu verbinden**, wenn du gefragt wirst.

## Was du zusätzlich siehst

Sobald du als Lehrkraft erkannt wirst, hat die Navigation fünf weitere Einträge. Sie stehen in einer eigenen Gruppe unten in der Navigation, unter der Überschrift **Lehrkraft**:

- **Batches**: deine Klassen, ihre Passwörter, Mitglieder und das Dashboard.
- **Live**: Live-Quizze und Spielmodi durchführen.
- **Bewertungen**: Abgaben zu den Aufgaben, die du bewertest, die auf deine Bewertung warten.
- **Meldungen**: der Posteingang für Probleme, die Studierende bei Fragen, Karten und Aufgaben melden.
- **Veröffentlichen**: Bibliotheksinhalte erstellen und bearbeiten.

Auf den Seiten von Bibliotheksinhalten findest du außerdem einen Link **Bearbeiten**, der den Inhalt im Editor öffnet, und ein Feld, um den Inhalt mit Batches zu teilen. Jede Änderung, die du veröffentlichst, wird ein Pull Request auf GitHub, deshalb brauchst du für das Veröffentlichen auch die GitHub-Verbindung aus deinem Profil.

## Das steht in diesem Tutorial

- [Batches](#/guide/instructors/batches): einen Batch anlegen, Studierenden ein Passwort geben, Gäste zulassen.
- [Freigeben und Zeitquizze](#/guide/instructors/sharing): versteckte Inhalte, Fristen und Zeitquizze mit Ergebnissen.
- [Das Dashboard](#/guide/instructors/dashboard): sehen, wie es deinen Studierenden geht.
- [Inhalte erstellen](#/guide/instructors/content): Quizze, Karten, Warm-ups und Material schreiben und veröffentlichen.
- [Importieren](#/guide/instructors/importing): vorhandenes Material übernehmen.
- [Live-Quizze](#/guide/instructors/live): ein Quiz im Unterricht durchführen.
- [Spielmodi](#/guide/instructors/games): Teams, Board, Rennen, Bosskampf und Bingo.
- [Meldungen](#/guide/instructors/reports): Problemmeldungen von Studierenden bearbeiten.

Ein guter erster Schritt ist, deinen ersten [Batch](#/guide/instructors/batches) anzulegen.
