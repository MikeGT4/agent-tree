<h1 align="center">Agent Tree</h1>

<p align="center"><b>A side pane for Claude Code that shows a session's agents as a live tree.</b></p>

<p align="center">English · <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://peerlist.io/mikepollow/project/agent-tree"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/peerlist-dark.svg"><img src="docs/brand/peerlist-light.svg" alt="Peerlist Launchpad: rank 17 of 400 projects" width="281" height="90"></picture></a>
</p>

<p align="center">
  <a href="https://alternativeto.net/software/agent-tree/about/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/brand/alternativeto-dark.svg"><img src="docs/brand/alternativeto-light.svg" alt="Agent Tree on AlternativeTo" width="159" height="54"></picture></a>
  <a href="https://www.producthunt.com/products/agent-tree"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.producthunt.com/widgets/embed-image/v1/follow.svg?product_id=1437085&amp;theme=dark"><img src="https://api.producthunt.com/widgets/embed-image/v1/follow.svg?product_id=1437085&amp;theme=light" alt="Agent Tree on Product Hunt" width="250" height="54"></picture></a>
  <a href="https://www.saashub.com/digitalroots-agent-tree"><img src="https://cdn-b.saashub.com/img/badges/approved-color.png?v=1" alt="Agent Tree on SaaSHub" width="162" height="54"></a>
</p>

<p align="center">
  <a href="https://devhunt.org/tool/agent-tree"><img src="https://img.shields.io/badge/listed_on-DevHunt-b4531a?style=for-the-badge&amp;labelColor=1f2328" alt="listed on DevHunt"></a>
  <a href="https://www.uneed.best/tool/agent-tree"><img src="https://img.shields.io/badge/listed_on-Uneed-6f42c1?style=for-the-badge&amp;labelColor=1f2328" alt="listed on Uneed"></a>
  <a href="https://www.libhunt.com/r/agent-tree"><img src="https://img.shields.io/badge/listed_on-LibHunt-2f7f62?style=for-the-badge&amp;labelColor=1f2328" alt="listed on LibHunt"></a>
  <a href="https://github.com/slavakurilyak/awesome-ai-agents"><img src="https://img.shields.io/badge/listed_on-Awesome_AI_Agents-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on Awesome AI Agents"></a>
  <a href="https://github.com/karanb192/awesome-claude-code-mods"><img src="https://img.shields.io/badge/listed_on-Awesome%20Claude%20Code%20Mods-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on Awesome Claude Code Mods"></a>
  <a href="https://github.com/hamzafer/claude-code-mods"><img src="https://img.shields.io/badge/listed_on-Claude%20Code%20Mods-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on Claude Code Mods"></a>
  <a href="https://github.com/jamesmurdza/awesome-ai-devtools"><img src="https://img.shields.io/badge/listed_on-Awesome%20AI%20Devtools-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on Awesome AI Devtools"></a>
  <a href="https://github.com/rohitg00/awesome-claude-code-toolkit"><img src="https://img.shields.io/badge/listed_on-Awesome%20Claude%20Code%20Toolkit-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on Awesome Claude Code Toolkit"></a>
  <a href="https://claudemods.app/mods/agent-tree"><img src="https://img.shields.io/badge/listed_on-claudemods.app-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on claudemods.app"></a>
  <a href="https://mods4claude.com/mods/mikegt4-agent-tree"><img src="https://img.shields.io/badge/listed_on-mods4claude.com-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on mods4claude.com"></a>
  <a href="https://mods.aidojo.si/"><img src="https://img.shields.io/badge/listed_on-mods.aidojo.si-1b5a63?style=for-the-badge&amp;labelColor=1f2328" alt="listed on mods.aidojo.si"></a>
  <a href="https://toolindex.org/tools/agent-tree/"><img src="https://img.shields.io/badge/listed_on-ToolIndex-3d3a38?style=for-the-badge&amp;labelColor=1f2328" alt="Listed in ToolIndex"></a>
</p>

<p align="center">
  <a href="https://github.com/MikeGT4/agent-tree/stargazers"><img src="https://img.shields.io/github/stars/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=stars&amp;color=96591f" alt="stars"></a>
  <a href="https://github.com/MikeGT4/agent-tree/releases/latest"><img src="https://img.shields.io/github/v/release/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=release&amp;color=2f5f8f" alt="release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/MikeGT4/agent-tree?style=for-the-badge&amp;labelColor=1f2328&amp;label=license&amp;color=59636e" alt="license"></a>
</p>

Stop and correct running sub-agents, switch model and effort for them and the main session, change the look, watch your limits.

**Back from a break?** Claude Code keeps your conversation in a prompt cache, for one hour on a subscription and usually five minutes otherwise. Once that time is up, your next message reads the whole context again, which costs tokens and time. Agent Tree counts down the minutes left, so you can send that message or compact before the cache is gone.

**Did the agent really do it?** A finished agent shows its changed files and last test run. Claims without a change, failed tests or a missing file get a ⚠, and Follow up sends it back.

**Stuck agents ask you first:** before the same call fails a fourth time, or once an agent reaches the cost limit you set under `m`.

A notification tells you when an agent asks or something has waited five minutes. It needs iTerm2, Ghostty, Kitty or the `terminal_bell` setting in `/config`.

See which terminal waits for you, and up to 64 agents at a glance. Close to auto-compact, the pane shows how many tokens are left; one click compacts now. From ten agents on, the boxes turn into a list with task and context, plus the current step where there is room.

Why is the advisor button gone? Claude Code itself turns the advisor off on January 5, 2027. According to its documentation it has been optimized to run without one and recommends a single strong model instead, which you still choose right in the pane.

Tabs: full reports, files, log, cost, terminals.

Optional: Claude Code hands simple tasks to your [local model](docs/LOCAL.md) (Ollama, LM Studio) and saves tokens.

![Demo: an agent hands back with failed tests, Follow up, tests pass](https://github.com/MikeGT4/agent-tree/releases/download/v1.0.0/agent-tree-demo.gif)

https://github.com/user-attachments/assets/1944edd2-1098-4a1b-bc9b-048c35bb7781

## Install

In your terminal:

```bash
claude plugin install agent-tree --marketplace MikeGT4/agent-tree
```

Then start Claude Code; the pane opens.

Inside a session: `/plugin install agent-tree --marketplace MikeGT4/agent-tree`

Needs Claude Code 2.1.326+ (prompt cache and waiting mark: 2.1.333+), tested with 2.1.358.

## Keys

| Key | Action |
|---|---|
| `ctrl+x`, then `tab` | Move the focus into the pane |
| `Tab`, `Enter` | Go to the next box or button, open it |
| `s` | Stop the selected sub-agent |
| `e` | Model and effort of the main session |
| `m` | Model and effort for new sub-agents, cost limit per agent |
| `0` to `5` | Choose a model or effort level in the open menu |
| `a` | Change the look: eight styles, four color schemes |
| `c` | Compact the context now, shown close to auto-compact or when a large prompt cache is about to expire |
| `f` | Fast mode on or off, where available |
| `x` | Close the open menu |

The mouse works too: click a box, and its buttons let you stop the agent, write to it or switch its model.

## What it runs

**Network:** Once a day it reads its latest version number from raw.githubusercontent.com. When a session starts, or when you search in the pane, it looks for local models at 127.0.0.1:11434 (Ollama), 127.0.0.1:1234 (LM Studio) and at the address you entered. If you pick a local model, Claude Code gets a `local_model` tool, and its tasks go to that address. Agent Tree itself contacts nothing else ([PRIVACY.md](PRIVACY.md)).

**Programs:** For the daily check it runs `plugin list --json` of Claude Code, and `plugin update agent-tree` if there is a newer version. Every 30 seconds it runs `git rev-parse` and `git status`, so the Terminals tab can show your branch and open changes.

**Commands:** `/fast`, `/model` and compacting run only when you choose them in the pane. Some buttons also fill the prompt field or copy a link.

**What its hooks change**

- The main session gets the effort you picked, and agents get your model and effort. A model named in the call for a new agent wins.
- An agent you stop makes no more tool calls. It hands back a short report, the only tool call Agent Tree makes for it.
- An agent that wants to finish while your message is still waiting is held back once, so it reads the message first.
- An edit to a file that the main session or another running agent has already changed is held back once, with a note about it. This also applies to the main session.
- Messages you send to agents, Follow up included, are noted in the transcript.
- A call that has just failed three times in a row, or one past your cost limit, waits for your answer. Closing the question means keep going. Workflow agents have no limit.
- Agent Tree checks whether a finished agent's edited files exist. It cannot count shell changes.
- Agent Tree never approves a tool call for you.

[Guide](docs/GUIDE.md) · [PDF](https://github.com/MikeGT4/agent-tree/releases/download/v1.0.0/agent-tree-guide.pdf)

MIT, © 2026 Mike Pollow, [Digitalroots](https://www.digitalroots.de/en/leistungen/software/agent-tree/)
