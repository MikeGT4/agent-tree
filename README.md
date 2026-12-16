<h1 align="center">Agent Tree</h1>

<p align="center"><b>A side pane for Claude Code that shows a session's agents as a live tree.</b></p>

<p align="center">English · <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://peerlist.io/mikepollow/project/agent-tree"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/peerlist-dark.svg"><img src="docs/brand/peerlist-light.svg" alt="Peerlist Launchpad: rank 17 of 400 projects" width="281" height="90"></picture></a>
</p>

<p align="center">
  <a href="https://github.com/MikeGT4/agent-tree/stargazers"><img src="https://img.shields.io/github/stars/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=stars&amp;color=96591f" alt="stars"></a>
  <a href="https://github.com/MikeGT4/agent-tree/releases/latest"><img src="https://img.shields.io/github/v/release/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=release&amp;color=2f5f8f" alt="release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=license&amp;color=59636e" alt="license"></a>
</p>

Stop and correct running sub-agents, switch model and effort for them and the main session, toggle the advisor, change the look, watch your limits.

Tabs: full reports, files, log, cost, terminals.

Optional: Claude Code hands simple tasks to your [local model](docs/LOCAL.md) (Ollama, LM Studio) and saves tokens.

![Demo: live agent tree, stop, Terminals tab](https://github.com/MikeGT4/agent-tree/releases/download/v0.7.21/agent-tree-demo.gif)

https://github.com/user-attachments/assets/ae84d4ac-bdbd-45cb-a55b-3330a5ebf2e0

## Install

In your terminal:

```bash
claude plugin install agent-tree --marketplace MikeGT4/agent-tree
```

Then start Claude Code; the pane opens.

Inside a session: `/plugin install agent-tree --marketplace MikeGT4/agent-tree`

Needs Claude Code 2.1.292+, tested with 2.1.328.

## Keys

| Key | Action |
|---|---|
| `ctrl+x`, then `tab` | Move the focus into the pane |
| `Tab`, `Enter` | Go to the next box or button, open it |
| `s` | Stop the selected sub-agent |
| `e` | Model and effort of the main session |
| `m` | Model and effort for new sub-agents |
| `0` to `5` | Choose a model or effort level in the open menu |
| `a` | Change the look |
| `f` | Fast mode on or off, where available |
| `x` | Close the open menu |

The mouse works too: click a box, and its buttons let you stop the agent, write to it or switch its model.

## What it runs

Once a day it reads the latest version from raw.githubusercontent.com and, if newer, runs `plugin update agent-tree`. Beyond that it sends only the tasks for a local model you set ([PRIVACY.md](PRIVACY.md)).

[Guide](docs/GUIDE.md) · [PDF](https://github.com/MikeGT4/agent-tree/releases/download/v0.7.20/agent-tree-guide.pdf)

MIT, © 2026 Mike Pollow, [Digitalroots](https://www.digitalroots.de/en/leistungen/software/agent-tree/)
