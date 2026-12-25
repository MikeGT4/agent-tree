<h1 align="center">Agent Tree</h1>

<p align="center"><b>Seitenleiste für Claude Code, die die Agenten einer Sitzung als lebenden Baum zeigt.</b></p>

<p align="center"><a href="README.md">English</a> · Deutsch</p>

<p align="center">
  <a href="https://peerlist.io/mikepollow/project/agent-tree"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/peerlist-de-dark.svg"><img src="docs/brand/peerlist-de-light.svg" alt="Peerlist Launchpad: Platz 17 von 400 Projekten" width="281" height="90"></picture></a>
</p>

<p align="center">
  <a href="https://alternativeto.net/software/agent-tree/about/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/alternativeto-dark.svg"><img src="docs/brand/alternativeto-light.svg" alt="Agent Tree on AlternativeTo" width="159" height="54"></picture></a>
  <a href="https://www.producthunt.com/products/agent-tree"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.producthunt.com/widgets/embed-image/v1/follow.svg?product_id=1437085&amp;theme=dark"><img src="https://api.producthunt.com/widgets/embed-image/v1/follow.svg?product_id=1437085&amp;theme=light" alt="Agent Tree bei Product Hunt" width="250" height="54"></picture></a>
  <a href="https://www.saashub.com/digitalroots-agent-tree"><img src="https://cdn-b.saashub.com/img/badges/approved-color.png?v=1" alt="Agent Tree on SaaSHub" width="162" height="54"></a>
</p>

<p align="center">
  <a href="https://devhunt.org/tool/agent-tree"><img src="https://img.shields.io/badge/bei-DevHunt-b4531a?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei DevHunt"></a>
  <a href="https://www.uneed.best/tool/agent-tree"><img src="https://img.shields.io/badge/bei-Uneed-6f42c1?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei Uneed"></a>
  <a href="https://www.libhunt.com/r/agent-tree"><img src="https://img.shields.io/badge/bei-LibHunt-2f7f62?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei LibHunt"></a>
  <a href="https://github.com/slavakurilyak/awesome-ai-agents"><img src="https://img.shields.io/badge/bei-Awesome_AI_Agents-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei Awesome AI Agents"></a>
  <a href="https://github.com/karanb192/awesome-claude-code-mods"><img src="https://img.shields.io/badge/bei-Awesome%20Claude%20Code%20Mods-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei Awesome Claude Code Mods"></a>
  <a href="https://github.com/hamzafer/claude-code-mods"><img src="https://img.shields.io/badge/bei-Claude%20Code%20Mods-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei Claude Code Mods"></a>
  <a href="https://github.com/jamesmurdza/awesome-ai-devtools"><img src="https://img.shields.io/badge/bei-Awesome%20AI%20Devtools-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei Awesome AI Devtools"></a>
  <a href="https://github.com/rohitg00/awesome-claude-code-toolkit"><img src="https://img.shields.io/badge/bei-Awesome%20Claude%20Code%20Toolkit-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei Awesome Claude Code Toolkit"></a>
  <a href="https://claudemods.app/mods/agent-tree"><img src="https://img.shields.io/badge/bei-claudemods.app-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei claudemods.app"></a>
  <a href="https://mods4claude.com/mods/mikegt4-agent-tree"><img src="https://img.shields.io/badge/bei-mods4claude.com-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei mods4claude.com"></a>
  <a href="https://mods.aidojo.si/"><img src="https://img.shields.io/badge/bei-mods.aidojo.si-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="Agent Tree bei mods.aidojo.si"></a>
  <a href="https://toolindex.org/tools/agent-tree/"><img src="https://img.shields.io/badge/bei-ToolIndex-3d3a38?style=for-the-badge&amp;labelColor=1f2328" alt="Listed in ToolIndex"></a>
</p>

<p align="center">
  <a href="https://github.com/MikeGT4/agent-tree/stargazers"><img src="https://img.shields.io/github/stars/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=Sterne&amp;color=96591f" alt="Sterne"></a>
  <a href="https://github.com/MikeGT4/agent-tree/releases/latest"><img src="https://img.shields.io/github/v/release/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=Version&amp;color=2f5f8f" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=Lizenz&amp;color=59636e" alt="Lizenz"></a>
</p>

Laufende Unteragenten stoppen und korrigieren, Modell und Denkstufe wechseln, auch für die Hauptsitzung, das Aussehen ändern, die Limits sehen.

**Zurück aus der Pause?** Claude Code hält dein Gespräch in einem Prompt-Cache, im Abo eine Stunde, sonst meist fünf Minuten. Danach liest deine nächste Nachricht den ganzen Kontext neu ein, und das kostet Tokens und Zeit. Agent Tree zählt die restlichen Minuten herunter, damit du vorher noch schreiben oder verdichten kannst.

**Hat der Agent es wirklich getan?** Ein fertiger Agent zeigt seine geänderten Dateien und den letzten Testlauf. Für eine nur behauptete Änderung, rote Tests oder eine fehlende Datei gibt es ein ⚠, und „Nachhaken“ schickt ihn zurück an die Arbeit.

**Wer feststeckt, fragt dich zuerst:** bevor derselbe Aufruf zum vierten Mal hintereinander scheitert oder sobald ein Agent die Kostengrenze erreicht, die du unter `m` setzt.

Fragt ein Agent oder wartet etwas fünf Minuten, bekommst du in iTerm2, Ghostty und Kitty eine Meldung. In anderen Terminals stellst du unter `/config` „Local notifications“ auf `terminal_bell`.

Du siehst, welches Terminal auf dich wartet, und bis zu 64 Agenten auf einen Blick. Kurz vor Auto-Compact zeigt die Leiste, wie viele Tokens noch bleiben; ein Klick verdichtet sofort. Ab zehn Agenten werden die Kästen zu einer Liste mit Aufgabe und Kontext, bei genug Breite auch mit dem laufenden Schritt.

Warum fehlt der Berater-Knopf? Claude Code schaltet den Berater am 5. Januar 2027 selbst ab. Laut seiner Dokumentation ist es inzwischen darauf ausgelegt, ohne Berater zu arbeiten, und empfiehlt stattdessen ein einziges starkes Modell. Das wählst du weiterhin direkt in der Leiste.

Tabs: ganzer Bericht jedes Agenten, Dateien, Verlauf, Kosten, andere Terminals.

Wahlweise gibt Claude Code einfache Aufgaben an dein [lokales Modell](docs/LOCAL.de.md) (Ollama, LM Studio) und spart Tokens.

![Demo: Ein Agent gibt mit roten Tests ab, Nachhaken, Tests grün](https://github.com/MikeGT4/agent-tree/releases/download/v1.0.0/agent-tree-demo.gif)

https://github.com/user-attachments/assets/37d59bbc-dfed-406f-85db-a2080dbf9085

## Installation

Im Terminal:

```bash
claude plugin install agent-tree --marketplace MikeGT4/agent-tree
```

Danach Claude Code starten, die Leiste öffnet sich.

In einer Sitzung: `/plugin install agent-tree --marketplace MikeGT4/agent-tree`

Braucht Claude Code 2.1.326+ (Prompt-Cache und Wartemarke: 2.1.333+), getestet mit 2.1.358.

## Tasten

| Taste | Wirkung |
|---|---|
| `Strg+X`, dann `Tab` | Fokus in die Leiste setzen |
| `Tab`, `Enter` | zum nächsten Kasten oder Knopf, öffnen |
| `s` | gewählten Unteragenten stoppen |
| `e` | Modell und Denkstufe der Hauptsitzung |
| `m` | Modell und Denkstufe für neue Unteragenten, Kostengrenze je Agent |
| `0` bis `5` | Modell oder Denkstufe im offenen Menü wählen |
| `a` | Aussehen ändern: acht Stile, vier Farbschemata |
| `c` | Kontext jetzt verdichten, sichtbar kurz vor Auto-Compact oder wenn ein großer Prompt-Cache abläuft |
| `f` | Fast Mode an oder aus, wo verfügbar |
| `x` | offenes Menü schließen |

Die Maus geht auch: Klick auf einen Kasten, dann kannst du über seine Knöpfe den Agenten stoppen, ihm schreiben oder sein Modell wechseln.

## Was es ausführt

**Netz:** Einmal am Tag liest es seine neueste Versionsnummer von raw.githubusercontent.com. Beim Start einer Sitzung und bei einer Suche in der Leiste sucht es lokale Modelle unter 127.0.0.1:11434 (Ollama), 127.0.0.1:1234 (LM Studio) und unter der Adresse, die du einträgst. Wählst du ein lokales Modell, bekommt Claude Code das Werkzeug `local_model`, und dessen Aufgaben gehen an diese Adresse. Agent Tree selbst fragt sonst nirgends an ([PRIVACY.md](PRIVACY.md)).

**Programme:** Für die tägliche Prüfung startet es `plugin list --json` von Claude Code und bei einer neueren Version `plugin update agent-tree`. Alle 30 Sekunden startet es `git rev-parse` und `git status`, damit der Reiter Fenster Zweig und offene Änderungen zeigen kann.

**Befehle:** `/fast`, `/model` und das Verdichten laufen nur, wenn du sie in der Leiste wählst. Einige Knöpfe füllen außerdem das Eingabefeld oder kopieren einen Link.

**Was seine Hooks ändern**

- Die Hauptsitzung bekommt die Denkstufe, die du gewählt hast, Agenten dein Modell und deine Denkstufe. Nennt der Aufruf eines neuen Agenten selbst ein Modell, gilt das.
- Ein Agent, den du stoppst, ruft kein Werkzeug mehr auf. Er gibt einen kurzen Bericht zurück, das ist der einzige Werkzeugaufruf, den Agent Tree hinzufügt.
- Will ein Agent fertig melden, während deine Nachricht noch wartet, wird er einmal angehalten und liest sie zuerst.
- Eine Änderung an einer Datei, die die Hauptsitzung oder ein anderer laufender Agent schon geändert hat, wird einmal mit einem Hinweis angehalten. Das gilt auch für die Hauptsitzung.
- Nachrichten, die du an Agenten schickst, auch über „Nachhaken“, werden im Transkript vermerkt.
- Ein Aufruf, der gerade dreimal hintereinander gescheitert ist oder über deiner Kostengrenze liegt, wartet auf deine Antwort. Wegklicken heißt weiter. Agenten in Workflows haben keine Kostengrenze.
- Agent Tree sieht nach, ob die bearbeiteten Dateien eines fertigen Agenten da sind. Änderungen durch Shell-Befehle zählt es nicht.
- Agent Tree gibt nie einen Werkzeugaufruf für dich frei.

[Anleitung](docs/GUIDE.de.md) · [PDF](https://github.com/MikeGT4/agent-tree/releases/download/v1.0.0/agent-tree-anleitung.pdf)

MIT, © 2026 Mike Pollow, [Digitalroots](https://www.digitalroots.de/leistungen/software/agent-tree/)
