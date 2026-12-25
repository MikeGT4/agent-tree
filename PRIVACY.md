# Privacy

Agent Tree keeps session events in memory. No telemetry, account or cookie.

When a session starts or you search in the pane, it looks for local models at 127.0.0.1:11434, 127.0.0.1:1234 and the address you entered. Your chosen model gets tasks there.

Once a day it checks raw.githubusercontent.com for a newer version (GitHub sees your IP address) and lets Claude Code install it. The Auto-update option, DO_NOT_TRACK=1, DISABLE_AUTOUPDATER, DISABLE_UPDATES and Claude Code's switch for nonessential traffic turn this off.

Local plugin storage keeps settings, update state, hint counts and, for the Terminals tab, each session's ID, start time, folder, branch, open changes, running agents, cost, whether it waits for you and changed file names. Only Markdown paths stay readable, others are hashed. Entries go when the session ends or are found an hour old.

Notifications name folder and task. Messages to agents appear in the transcript ([more](README.md#what-it-runs)).

Questions: github.com/MikeGT4/agent-tree/issues
