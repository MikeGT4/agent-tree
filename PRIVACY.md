# Privacy

Agent Tree keeps session events in memory. No telemetry, account or cookie.

When an interactive session starts, or when you search in the pane, it looks for local models on your computer (127.0.0.1, ports 11434 and 1234) and at the address you entered. A model you pick gets its tasks there.

Once a day it reads its latest version from raw.githubusercontent.com (GitHub sees your IP address) and lets Claude Code install a newer one. The Auto-update option, DO_NOT_TRACK=1, DISABLE_AUTOUPDATER, DISABLE_UPDATES and Claude Code's switch for nonessential traffic turn this off.

Local plugin storage keeps settings, update state, a star-hint count and, for the Terminals tab, each session's ID, start time, folder, branch, open changes, running agents, cost, whether it waits for you and changed file names. Only Markdown paths are kept in full, others are hashed. An entry goes when the session ends or another session finds it an hour old.

Messages to agents are noted in the transcript. More: [What it runs](README.md#what-it-runs)

Questions: github.com/MikeGT4/agent-tree/issues
