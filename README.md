# Agent Tree

[Deutsch](README.de.md)

A side pane for Claude Code that shows a session's agents as a live tree.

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
