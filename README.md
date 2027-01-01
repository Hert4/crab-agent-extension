# Crab-Agent

![Version](https://img.shields.io/badge/version-3.2.0-7c3aed?style=flat-square)
![Chrome](https://img.shields.io/badge/Chrome-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)
![Status](https://img.shields.io/badge/status-stable-success?style=flat-square)

A Chrome extension that turns your browser into an AI agent. Type a command in plain language and the agent clicks, types, navigates, reads pages, and finishes the task for you.

It works in its own tab. You keep browsing in yours, and look over whenever you like.

![The side panel: start screen, working, and waiting for an answer](documents/images/panel.png)

## Documentation

New to Crab-Agent? Start with the guides below.

| Guide | Description |
|---|---|
| [Getting Started](documents/getting-started.md) | Installation, setup, and your first task |
| [Use Cases](documents/use-cases.md) | Copy-paste examples for search, email, forms, scraping, and more |
| [Workflows](documents/workflows.md) | Record and replay browser actions like macros |
| [Memory and Rules](documents/memory-and-rules.md) | How Crab learns and remembers across sessions |
| [Scheduling](documents/scheduling.md) | Timers, reminders, and recurring tasks |
| [Helper Crabs](documents/helper-crabs.md) | Several crabs that read and compare at the same time |
| [Canvas and Design](documents/canvas-and-design.md) | Posters, generative art, and Figma or Miro workflows |
| [Providers](documents/providers.md) | Choose and set up your AI provider |
| [Tips and Troubleshooting](documents/tips-and-troubleshooting.md) | Best practices, common errors, and fixes |

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions` (Chrome 116 or newer) and enable **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Open any website, then click the Crab-Agent icon to open the side panel.
5. Go to **Settings** and enter your chosen provider's API key, or pick **ChatGPT (Sign in)** to authenticate with OAuth.

## Usage

Open the side panel on any page, type what you want done, and send. The agent will:

1. Take a screenshot of the tab you sent the message from. That becomes its tab.
2. Read the page DOM and accessibility tree.
3. Call the LLM with the screenshot and page context.
4. Execute the chosen action (click, type, scroll, navigate).
5. Repeat until the task is complete.

Switch tabs freely meanwhile. The bar at the bottom of the panel shows which tab the agent is in, takes you there with one click, and has the Stop button.

## Permission Modes

| Mode | Description |
|---|---|
| **Ask on sensitive sites** (default) | Asks once per site before acting on sign-in, bank and payment sites |
| **Ask every time** | Asks before every action that changes or opens a page. Scheduled tasks cannot act in this mode |
| **Never ask** | Runs without prompting |

A confirmation dialog that the page shows because of the agent's own click is accepted, and the agent is told about it.

## Workflows

Record a sequence of browser actions, then replay it with different parameters.

1. Click record, perform the actions, click stop, save the workflow.
2. When you enter a related command later, the agent matches and runs the saved workflow.
3. The AI auto-detects which values should be parameters (names, emails, URLs) so the same recording works with different inputs.

See [Workflows](documents/workflows.md) for the full guide.

## Memory

The agent remembers information you share across sessions (name, preferences, site-specific rules). After several sessions it cleans up duplicates automatically through a process called **Dream Consolidation**.

See [Memory and Rules](documents/memory-and-rules.md) for the full guide.

## Scheduler

Schedule tasks to run once at a future time, or on a recurring cron schedule. Tasks run headlessly through Chrome alarms and survive browser restarts.

See [Scheduling](documents/scheduling.md) for the full guide.

## Helper Crabs

For jobs with separate parts, such as comparing five products, Crab can call in helpers. Each one reads in its own background tab, they share notes, and Crab puts the answer together. Off by default. See the [guide](documents/helper-crabs.md).

## Claude Code and Codex

Give Crab tasks from Claude Code or Codex: it does the browser work in your Chrome, in its own tab, and reports back. Off by default. See the [guide](documents/claude-code-and-codex.md).

```
claude plugin marketplace add Hert4/crab-agent-extension
claude plugin install crab-agent@crab-agent
```

## LLM Providers

| Provider | Notes |
|---|---|
| **Anthropic** | Best tool-use accuracy. Recommend Claude Sonnet 5.6 or Opus 5.6 |
| **OpenAI** | Strong general performance across recent GPT models |
| **Google Gemini** | Good balance of speed and quality |
| **OpenRouter** | One key, many models (Claude, GPT, Gemini, Llama, and more) |
| **Ollama** | Local and free; full privacy |
| **OpenAI-compatible** | Any endpoint that follows the OpenAI chat completions format |
| **ChatGPT (Sign in)** | OAuth to your ChatGPT account; no API key needed |

See [Providers](documents/providers.md) for setup instructions and model recommendations.

## Recommended Models

Top-tier models give the fewest hallucinated tool calls, the strongest multi-step planning, and the best handling of edge cases.

Smaller or older models can still work for simple tasks but tend to make more mistakes on long sequences.

## Tools

The agent picks the right tool at each step. Categories below.

| Category | Tools |
|---|---|
| Browser | click, type, scroll, drag, navigate, back, forward, create or switch or close tab |
| Page | read DOM, find element, extract text, read console, inspect network, fill form |
| File | upload, download, image upload |
| Advanced | JavaScript execution, canvas toolkit, code editor, document generator (DOCX, HTML), GIF recorder, SVG visualizer |
| Agent | memory CRUD, rule suggestion, task scheduling, workflow execution |

There are close to 30 tools in total. See the developer docs in the source repository for the full list.

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 18 |
| Language | TypeScript |
| Build | Vite with @crxjs/vite-plugin |
| Styling | Tailwind CSS |
| State | Zustand |
| Platform | Chrome MV3 |

## Credits

Crab would look a lot sadder without other people's art. Thank you!

- **Clawd**, the little crab, is the mascot of Claude Code by [Anthropic](https://www.anthropic.com). The character belongs to them. This is a fan project, not made or endorsed by Anthropic.
- **[Clawd Tank](https://github.com/marciogranzotto/clawd-tank)** by Marcio Granzotto Rodrigues: the pixel crab in the panel header and the SVG animations (MIT, see `licenses/`).
- **Crab stickers** (chef, DJ, skater, king and friends): fan art of Clawd, taken from my game [Anh Hùng Bàn Phím](https://github.com/Hert4/anh-hung-ban-phim).
- **Fonts**: [Be Vietnam Pro](https://fonts.google.com/specimen/Be+Vietnam+Pro) and [Handjet](https://fonts.google.com/specimen/Handjet), both under the SIL Open Font License (see `licenses/`).
- **Claude Computer Use** by Anthropic, for the idea of the agent loop.

Is some of this yours, and the credit is missing or wrong, or you would rather not see it here? Please [open an issue](https://github.com/Hert4/crab-agent-extension/issues) and I will fix it or take it out.

## License

MIT. Built by [Hert4](https://github.com/Hert4).

*Prohibit any action that is dangerous or harmful.*
*The user is solely responsible for any misuse of the software or any use for malicious or unlawful purposes.*
