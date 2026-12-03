# Das Dashboard

Das Dashboard zeigt, wie es einem Batch geht: wer was geübt hat, wo Studierende Schwierigkeiten haben und wer still geworden ist. Öffne **Batches**, wähle einen Batch und nutze die Tabs **Überblick**, **Schwache Themen** und **Mitglieder & Passwörter**.

## Der Überblick

Der **Überblick** ist eine Tabelle Studierende × Inhalte. Jede Zeile ist eine Person, jede Spalte ein Inhalt, den der Batch genutzt hat oder der für ihn freigegeben ist. Die ersten Spalten zeigen **Fortschritt**, **Punkte**, Zeit, letzte Aktivität und Serie jeder Person. Für den Batch freigegebene Inhalte tragen die Markierung **freigegeben**.

Jede Zelle ist danach eingefärbt, wie weit die Person mit dem Inhalt gekommen ist. Die Legende zeigt, was die Stufen bedeuten; eine kleine Zahl in der Zelle sind die Punkte eines Quiz, ein Haken bedeutet erledigt. Zellen von Inhalten, die noch nicht begonnen wurden, sind leer. Fahre über eine Zelle, um Details zu sehen. Die letzte Zeile, **Gruppe**, zeigt pro Inhalt, wie viele ihn geöffnet und wie viele ihn erledigt haben.

::example dashboard-legend

Mit den Filtern über der Tabelle grenzt du ein: nach **Art**, Kurs und Thema, nach den Daten **Aktiv ab** und **Aktiv bis** oder mit **Nur freigegebene**. **Sortieren nach** geht nach Name, letzter Aktivität, Fortschritt oder Punkten. Der Zeitraum bezieht sich auf die letzte Aktivität jedes Inhalts, denn die Zusammenfassungen speichern keinen Verlauf. Die Seite sagt dir auch, aus wie vielen Dokumenten sie geladen wurde, und mit **Aktualisieren** lädst du sie neu.

## Schwache Themen

Der Tab **Schwache Themen** ordnet die Themen-Tags der Inhalte des Batches, die schwächsten zuerst, mit Richtigkeit und Fortschritt für jedes. Inhalte, die niemand begonnen hat, zählen als Fortschritt null.

Standardmäßig kommt die Richtigkeit aus den Punkten der Inhalte. Mit **Ergebnisse pro Frage verwenden** liest die Seite jeden Quiz-Versuch des Batches und nutzt stattdessen das Ergebnis jeder Frage, das ist genauer, braucht aber länger zum Laden. Unter der Rangliste zeigt eine Heatmap **Themen × Teilnehmende**. Die Seite eines Themas listet alles auf, was damit getaggt ist, so kannst du einen passenden Inhalt als Nachbereitung mit dem Batch teilen.

::example weak-topics

## Seiten einzelner Studierender

Wähle den Namen einer Person, um ihre Seite zu sehen: Zeit pro Bereich, begonnene und erledigte Inhalte, ihre Quiz-Versuche (selbstständig, mit Zeitlimit oder live) und eine Zeitleiste der letzten Aktivität. Das hilft für ein Gespräch über eine einzelne Person.

## Seiten einzelner Inhalte

Wähle den Titel einer Inhaltsspalte, um ihre Seite zu öffnen. **Ergebnisse der Gruppe** zeigt, was für die jeweilige Art typisch ist:

- Quizze: wie viele es versucht haben, das letzte und beste Ergebnis jeder Person, neu bewertet mit dem Lösungsschlüssel, und Statistiken pro Frage.
- Kartenstapel: eine Liste **Schwierigste Karten**, geordnet danach, wie oft Studierende sie vergessen haben.
- Warm-ups: Aufgaben mit den meisten fehlgeschlagenen Prüfungen und angesehenen Lösungen zuerst.

Darunter siehst du Fortschritt, Punkte, Zeit und letzte Aktivität jeder Person bei diesem Inhalt, und **Öffnen** führt zum Inhalt selbst.

## Inaktive Teilnehmende

Unter dem Überblick listet **Inaktive Teilnehmende** auf, wer seit einigen Tagen nicht geübt hat. Den Zeitraum wählst du unter **Nicht geübt seit**. Wer noch nie geübt hat, wird entsprechend aufgeführt.

## Exporte

Überblick, schwache Themen und die anderen Tabellen haben einen Button **CSV herunterladen**. Wähle vorher das **CSV-Format**: Komma passt für Google Sheets und die meisten Excel-Installationen, Semikolon für deutsches Excel.

## Gäste

Gäste erscheinen mit ihrem Alias und dem Etikett **Gast**. Ihr Lernfortschritt bleibt in ihrem eigenen Browser, deshalb steht in ihrer Zeile im Überblick, dass er nicht geteilt wird. Gäste zählen nicht bei den Summen des Batches, den schwachen Themen und der Liste der Inaktiven, aber auf ihrer Seite siehst du ihre Zeitquizze und Live-Sitzungen. CSV-Exporte haben eine Spalte **Gast**.

Zurück zu den [Batches](#/guide/instructors/batches) oder weiter zu [Inhalte erstellen](#/guide/instructors/content).
