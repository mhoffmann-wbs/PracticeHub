PracticeHub ist eine Übungsplattform der WBS Coding School für ihre Teilnehmenden und Dozierenden. Diese Seite erklärt, was die App über dich speichert, wozu, und was du tun kannst. Sie ist ein Entwurf: Die offizielle Datenschutzerklärung der WBS hat Vorrang.

## Was wir speichern

- **Dein Konto** (E-Mail-Adresse, Passwort-Hash, Anzeigename, Anmeldezeiten) in Firebase Authentication, einem Dienst von Google. Google verarbeitet diese Daten in den USA.
- **Dein Profil** (Anzeigename, Sprache, ob du in Bestenlisten erscheinst) und **deine Batch-Mitgliedschaften** in Cloud Firestore, gespeichert in der Europäischen Union.
- **Deinen Übungsfortschritt** (welche Inhalte du geöffnet und abgeschlossen hast, Antworten, Punkte und Übungszeit), sobald diese Funktionen verfügbar sind, ebenfalls in Cloud Firestore.
- **Was du bei Aufgaben abgibst** (deinen Text und die hochgeladenen Dateien, komprimiert), Bewertungen und Feedback deiner Lehrkräfte sowie die Peer-Reviews, die du schreibst und erhältst, ebenfalls in Cloud Firestore. Lehrkräfte sehen deinen Namen bei Abgaben und Peer-Reviews; Mitstudierende, die deine Arbeit bewerten, sehen ihn nicht, und du siehst ihre Namen nicht.
- **Live-Quizze, an denen du teilnimmst**: deine Antworten mit Zeitpunkt, deine Punkte und Platzierung, gesendete Reaktionen und gestellte Fragen (für andere Teilnehmende anonym; die Urheberschaft bleibt gespeichert, damit Dozierende moderieren können).
- **Nur bei Dozierenden:** das verbundene GitHub-Konto (Nutzer-ID und öffentlicher Name), über das sie als Dozierende erkannt werden.
- **Einstellungen in deinem Browser** (Design, Sprache, eine Kopie des Inhaltskatalogs, die Wahl von Mikrofon und Kamera und ein Schlüssel, der deinen Browser in Live-Sprache und -Chat erkennbar macht) bleiben auf deinem Gerät.

Die Lerninhalte selbst (Quizze, Karteikarten, Warm-ups, Material) sind öffentlich auf GitHub und enthalten keine personenbezogenen Daten.

**Sprache, Video und Chat in Live-Quizzen** werden nirgends gespeichert. Sie laufen direkt zwischen den Browsern der Session (Peer-to-Peer, verschlüsselt). Um sich zu finden, tauschen die Browser Verbindungsdaten über öffentliche Relay-Server aus; dieser Austausch ist mit einem Schlüssel verschlüsselt, den nur die Teilnehmenden der Session haben, aber die Relays und die Browser der anderen Teilnehmenden sehen deine IP-Adresse. Deine Dozierenden können den Chat einer Session am Ende als Datei herunterladen.

## Gäste ohne Konto

Wenn dein Batch es erlaubt, kannst du statt mit einem Konto mit dem Batch-Passwort und einem Alias teilnehmen. Firebase gibt deinem Browser dann eine anonyme Anmeldung (ohne E-Mail und Passwort). Bei uns gespeichert werden nur: dein Alias und wann du beigetreten bist (in deinem Batch), deine Antworten, Punkte und Reaktionen in Live-Quizzen und die Quizze mit Zeitlimit, die du abgibst. Dein Übungsfortschritt, deine Serien und die Ergebnisse selbst gestarteter Quizze bleiben in deinem Browser und erreichen uns nie; sie gehen verloren, wenn du die Browserdaten löschst. Deine Dozierenden sehen deinen Alias, als Gast gekennzeichnet, bei deinen Ergebnissen in Live-Quizzen und Quizzen mit Zeitlimit; andere Teilnehmende sehen deinen Alias in Live-Bestenlisten. **Gastzugang beenden** im Kontomenü löscht all das. **Konto erstellen** im selben Menü macht aus deinem Gastzugang ein Konto (oder überträgt deinen Fortschritt in dein bestehendes Konto); ab dann gilt, was oben über Konten steht. Der Gastzugang endet, wenn der Batch archiviert wird, und Dozierende können die Gastdaten eines Batches jederzeit löschen.

## Öffentliche Live-Quizze

Dozierende können ein Live-Quiz für alle mit dem Link öffnen, etwa bei einer Veranstaltung. Du machst dann mit einem selbst gewählten Namen mit, und Firebase gibt deinem Browser eine anonyme Anmeldung (ohne E-Mail und Passwort). Bei uns gespeichert werden nur: dein Name und wann du beigetreten bist sowie deine Antworten, Punkte, Reaktionen und Fragen in diesem Live-Quiz, aufbewahrt mit der Quiz-Session, bis die Dozierenden sie löschen. Die Dozierenden sehen deinen Namen und deine Antworten; andere Mitspielende sehen deinen Namen in der Bestenliste. Bei uns entsteht kein Verlauf und kein Fortschritt. **Verlassen** im Kontomenü löscht deinen Namen und deine Antworten sofort. Sprache, Video und Chat laufen direkt zwischen den Browsern und werden nicht gespeichert, wie oben beschrieben.

## Wozu

Damit du dich anmelden kannst, die Inhalte deines Batches und deinen eigenen Fortschritt siehst und deine Dozierenden verfolgen können, wie es im Batch läuft, um dich zu unterstützen.

## Wer es sehen kann

- **Du** siehst deine eigenen Daten.
- **Dozierende** der WBS Coding School (eine feste Liste von Mitarbeitenden, veröffentlicht als GitHub-Konten im Repository der App) sehen Profile, Batch-Mitgliedschaften und Fortschritt der Teilnehmenden.
- **Andere Teilnehmende** sehen deine Daten nie, außer deinem Anzeigenamen in der Bestenliste eines Live-Quiz – das kannst du in deinem Profil abschalten. In Chat und Sprache einer Live-Session sehen die anderen deinen Anzeigenamen und was du schreibst, hören dich bei eingeschaltetem Mikrofon und sehen dich bei eingeschalteter Kamera.

## Deine Möglichkeiten

In deinem Profil kannst du deinen Anzeigenamen ändern, dich aus Bestenlisten ausblenden, **alle deine Daten als Datei herunterladen** und **dein Konto löschen** – dabei werden Profil, Mitgliedschaften und Fortschritt entfernt.

## Kontakt

Fragen zu deinen Daten richtest du an die Datenschutz-Ansprechperson der WBS Coding School.
