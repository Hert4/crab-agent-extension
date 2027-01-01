# Claude Code and Codex

![Guide](https://img.shields.io/badge/guide-claude%20code%20%26%20codex-7c3aed?style=flat-square)

Let Claude Code or Codex give tasks to Crab, like writing to a colleague. Crab does the work in your Chrome, in a background tab of its own, and sends the answer back.

Needs Crab-Agent 3.1 or newer, macOS or Linux, and [Node.js](https://nodejs.org).

## Set It Up Once

**1. Install the plugin**

Claude Code:

```
claude plugin marketplace add Hert4/crab-agent-extension
claude plugin install crab-agent@crab-agent
```

Codex:

```
codex plugin marketplace add Hert4/crab-agent-extension
codex plugin add crab-agent@crab-agent
```

Start a new session afterwards.

**2. Switch it on in Crab**

Open **Settings**, then **Claude Code and Codex**, and turn on **Let them give the crab tasks**. It is off until you do this.

**3. Connect them**

The same place shows a sentence with your extension id. Paste it into Claude Code or Codex:

```
Set up Crab, the extension id is abcdefghijklmnopabcdefghijklmnop
```

Keep the Settings open for a few seconds. It says **Ready for tasks** when it works.

## Use It

```
Ask Crab to open our staging site, log in page, and tell me if the new banner shows up
```

```
Tell Crab to check the second supplier too
```

| Tool | What it does |
|---|---|
| `crab_task` | Starts a task in a new background tab |
| `crab_message` | Answers Crab's question, corrects it, or continues the conversation |
| `crab_wait` | Waits for a task that takes longer |
| `crab_stop` | Stops the task |
| `crab_setup` | The one-time connection from step 3 |

## Good to Know

- Crab works with **your logins**. Any program on your computer that runs as you can use the connection while it is on. Turn it off when you do not need it.
- Permission questions come to you, in the side panel. Claude Code and Codex cannot answer them.
- It uses the model and API key set in Crab.
- Crab does one task at a time. A task from outside never replaces one that is running.
- No network port is opened: it uses Chrome's native messaging and a private socket in `~/.crab-agent`.

## Remove It

Turn the switch off and uninstall the plugin. To remove the rest, delete `~/.crab-agent` and `com.crab_agent.bridge.json` from Chrome's `NativeMessagingHosts` folder.
