# Der Posteingang für Meldungen

Studierende melden Probleme in Fragen, Karten, Aufgaben und ganzen Seiten. Du findest sie unter **Meldungen** in der Navigation. Eine Markierung dort zeigt, wie viele offen sind. Die Sicht der Studierenden beschreibt [Probleme melden](#/guide/students/reports).

## Eine Meldung lesen

Der Posteingang hat zwei Tabs: **Offen** mit einer Zahl und **Beantwortet**. Die Meldungen sind nach Inhalt gruppiert, die neuesten zuerst. Jede Meldung zeigt den Namen der meldenden Person, die Kategorie, die Details und den Text des Inhalts zum Zeitpunkt der Meldung. Hat sich der Inhalt seitdem geändert, steht dort „Inhalt seitdem geändert“. Eine Meldung zu einer ganzen Seite trägt das Label **Ganze Seite**. Beantwortete Meldungen entfernst du mit **Löschen**; wer sie geschickt hat, sieht sie und deine Antwort dann nicht mehr.

::example report

## Den Inhalt korrigieren

Drücke auf **Im Editor öffnen**. Der Editor öffnet sich bei der gemeldeten Frage, Karte oder Aufgabe und hebt sie hervor. Bei einer Meldung zur ganzen Seite öffnet er einfach den Inhalt. Korrigiere und veröffentliche wie gewohnt; die Beschreibung des Pull Requests nennt die Meldungs-IDs, die er beantwortet (siehe [Inhalte erstellen](#/guide/instructors/content)).

Wenn du aus einer Meldung heraus veröffentlichst, werden die Meldungen mit dem Pull Request verknüpft und zeigen dir und der Person „Korrektur in Prüfung: Pull Request #N“.

## Antworten

Setze unter jeder Meldung den **Status**:

- **Offen**: noch zu tun.
- **Behoben**: Der Inhalt ist korrigiert.
- **Wird nicht geändert**: Du hast entschieden, es zu lassen.

Schreibe optional eine **Antwort an die Person** und drücke auf **Speichern**. Die Person sieht Status und Antwort unter **Deine Meldungen**, mit einer Markierung am Avatar für neue Antworten.

## Meldungen schließen, wenn die Korrektur übernommen ist

Du musst nach dem Merge nicht zurückkommen. Wenn du den Posteingang mit verbundenem GitHub öffnest, fragt er GitHub nach den Pull Requests, auf die offene Meldungen warten. Ein gemergter Pull Request setzt seine Meldungen auf Behoben und ergänzt die Antwort „In der Bibliothek korrigiert (Pull Request #N)“, wo du noch keine geschrieben hattest. Ein ohne Merge geschlossener Pull Request wird gelöst, und die Meldungen bleiben offen. Ohne verbundenes GitHub sagt der Posteingang, wie viele Pull Requests warten, und bietet an, GitHub zu verbinden.

Diese Prüfung läuft, sobald irgendeine Lehrkraft den Posteingang öffnet. Eine auf GitHub gemergte Korrektur erscheint also beim nächsten Besuch, nicht sofort.
