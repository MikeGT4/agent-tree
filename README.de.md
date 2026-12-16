<h1 align="center">Agent Tree</h1>

<p align="center"><b>Seitenleiste für Claude Code, die die Agenten einer Sitzung als lebenden Baum zeigt.</b></p>

<p align="center"><a href="README.md">English</a> · Deutsch</p>

<p align="center">
  <a href="https://peerlist.io/mikepollow/project/agent-tree"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/peerlist-de-dark.svg"><img src="docs/brand/peerlist-de-light.svg" alt="Peerlist Launchpad: Platz 17 von 400 Projekten" width="281" height="90"></picture></a>
</p>

<p align="center">
  <a href="https://github.com/MikeGT4/agent-tree/stargazers"><img src="https://img.shields.io/github/stars/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=Sterne&amp;color=96591f" alt="Sterne"></a>
  <a href="https://github.com/MikeGT4/agent-tree/releases/latest"><img src="https://img.shields.io/github/v/release/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=Version&amp;color=2f5f8f" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=Lizenz&amp;color=59636e" alt="Lizenz"></a>
</p>

Laufende Unteragenten stoppen und korrigieren, Modell und Denkstufe wechseln, auch für die Hauptsitzung, den Berater umschalten, das Aussehen ändern, die Limits sehen.

Tabs: ganzer Bericht jedes Agenten, Dateien, Verlauf, Kosten, andere Terminals.

Wahlweise gibt Claude Code einfache Aufgaben an dein [lokales Modell](docs/LOCAL.de.md) (Ollama, LM Studio) und spart Tokens.

![Demo: Agenten als Baum, Stopp, Reiter Terminals](https://github.com/MikeGT4/agent-tree/releases/download/v0.7.21/agent-tree-demo.gif)

https://github.com/user-attachments/assets/ae84d4ac-bdbd-45cb-a55b-3330a5ebf2e0

## Installation

Im Terminal:

```bash
claude plugin install agent-tree --marketplace MikeGT4/agent-tree
```

Danach Claude Code starten, die Leiste öffnet sich.

In einer Sitzung: `/plugin install agent-tree --marketplace MikeGT4/agent-tree`

Braucht Claude Code 2.1.292+, getestet mit 2.1.328.

## Tasten

| Taste | Wirkung |
|---|---|
| `Strg+X`, dann `Tab` | Fokus in die Leiste setzen |
| `Tab`, `Enter` | zum nächsten Kasten oder Knopf, öffnen |
| `s` | gewählten Unteragenten stoppen |
| `e` | Modell und Denkstufe der Hauptsitzung |
| `m` | Modell und Denkstufe für neue Unteragenten |
| `0` bis `5` | Modell oder Denkstufe im offenen Menü wählen |
| `a` | Aussehen ändern |
| `f` | Fast Mode an oder aus, wo verfügbar |
| `x` | offenes Menü schließen |

Die Maus geht auch: Klick auf einen Kasten, dann kannst du über seine Knöpfe den Agenten stoppen, ihm schreiben oder sein Modell wechseln.

## Was es ausführt

Einmal am Tag liest es die neueste Version von raw.githubusercontent.com und startet bei einer neueren `plugin update agent-tree`. Sonst sendet es nur die Aufgaben an ein lokales Modell, das du einträgst ([PRIVACY.md](PRIVACY.md)).

[Anleitung](docs/GUIDE.de.md) · [PDF](https://github.com/MikeGT4/agent-tree/releases/download/v0.7.20/agent-tree-anleitung.pdf)

MIT, © 2026 Mike Pollow, [Digitalroots](https://www.digitalroots.de/leistungen/software/agent-tree/)
