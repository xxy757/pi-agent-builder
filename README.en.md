<p align="center">
  <img src="assets/hero.svg" alt="Pi Agent Builder" width="100%">
</p>

<p align="center">
  <strong>Describe a task. Build a custom Pi agent. Try it on a new problem.</strong>
</p>

<p align="center">
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <a href="#quick-start">Quick start</a> &nbsp;·&nbsp; <a href="#see-it-work">Example</a> &nbsp;·&nbsp; <a href="#let-pi-build-a-missing-tool">Self-extension</a> &nbsp;·&nbsp; <a href="skills/pi-agent-builder/SKILL.md">Skill source</a>
</p>

## Quick start

With [Pi](https://pi.dev/) and Git installed, run these commands in your terminal.

```sh
pi install git:github.com/xxy757/pi-agent-builder
pi
```

The skill is written in Chinese. Ask Pi to guide you in English.

```text
/skill:pi-agent-builder Guide me in English. Build a scheduling assistant.
Find the first 30-minute opening for three people using fictional calendars.
Check a fully booked day too. Don't send invitations.
```

Pi helps you decide what to build and how to check it. In this example, a tool computes the overlap, Pi interprets follow-up questions, and sending an invitation requires separate authorization.

<details>
<summary><strong>Try it once, update or remove it</strong></summary>

The package loads the skill only. The sample tool stays off until you load it. Start a new session or enter `/reload` in your current session. Real conversations use your configured model.

**Try it once** without adding a package to your settings.

```sh
git clone https://github.com/xxy757/pi-agent-builder.git
cd pi-agent-builder
pi --skill ./skills/pi-agent-builder
```

**Update** the unpinned Git package.

```sh
pi update git:github.com/xxy757/pi-agent-builder
```

**Remove** the skill. Files you created in your projects remain in place.

```sh
pi remove git:github.com/xxy757/pi-agent-builder
```

</details>

## See it work

**Ask for P95. Then ask “What about P90?”**

The example agent works with ten requests that took `10, 20, 30, 40, 50, 60, 70, 80, 90, 400` milliseconds. By nearest rank, P95 selects the tenth value and P90 selects the ninth.

![P95 is 400 ms. P90 is 90 ms for the same ten requests.](assets/percentiles.svg)

That follow-up catches a subtle bug. A tool might keep calculating P95 while the model changes the label to P90. Check the arguments and the value returned to the model.

| File | What to look for |
| --- | --- |
| [Agent instructions](skills/pi-agent-builder/examples/latency/agent.md) | When to explain, calculate or ask for clarification |
| [Calculation tool](skills/pi-agent-builder/examples/latency/extension.ts) | How the agent distinguishes a zero measurement from an empty sample |
| [Seven cases](skills/pi-agent-builder/examples/latency/cases.json) | What happens when the data, percentile or input validity changes |

**[Build your first agent · Chinese guide →](skills/pi-agent-builder/references/first-agent.md)**

<details>
<summary><strong>Run the example locally · offline checks or a live conversation</strong></summary>

Review the example source first. From the root of a local clone, run the checks without an API key.

```sh
cd skills/pi-agent-builder
node scripts/check-tool.mjs --show examples/latency/extension.ts examples/latency/cases.json
```

Expect seven `PASS` lines and the corresponding tool responses. This starts real Pi processes with a local scripted model endpoint. To see whether your configured model selects the tool, run this command in the same directory.

```sh
pi --no-session --no-context-files --no-extensions --no-mcp --no-skills \
  --no-builtin-tools --tools latency_percentile \
  --system-prompt ./examples/latency/agent.md -e ./examples/latency/extension.ts
```

Give the model the ten samples above. Ask for P95, then P90, then try an empty sample. Exit Pi to unload the tool.

</details>

## Pick a starting point

| What you want | Start with | Example |
| --- | --- | --- |
| Repeat a fixed request | Prompt template | Format a weekly report |
| Teach a workflow | Skill | Take notes with source citations |
| Give the model a callable action | Extension tool | Compute overlapping time slots |
| React to a command or event | Command / hook | Switch modes |
| Connect an existing system | CLI / MCP | Query a calendar service |
| Embed Pi in a product | SDK / RPC | Use a Node host or drive a subprocess from Python |

Ask Pi to walk through the tradeoffs before writing code.

```text
/skill:pi-agent-builder Explain in English how to build a reading assistant.
When is a skill enough? When would I need an extension? Don't edit files yet.
```

[Architecture guide](skills/pi-agent-builder/references/architecture.md) · [Check your own tools](skills/pi-agent-builder/references/verification.md)

## Let Pi build a missing tool

Reuse existing capabilities first. If a task lacks data or authorization, explain the gap. If a recurring operation is missing, let Pi propose a tool.

```text
/skill:pi-agent-builder Each week I get an unordered export of tickets.
Use the highest revision of each ID and count open tickets by queue.
Check my existing tools first. If you build one, stop for review before loading it.
```

**Write → Review → Load → Try new inputs.** Check the actual file and its permissions. Load reviewed code in a disposable environment. Try a new queue, a different export and a fresh session before sharing it.

[Read the full workflow · Chinese guide →](skills/pi-agent-builder/references/self-extension.md)

<details>
<summary><strong>Test environment and further reading</strong></summary>

Verified locally on macOS with Node.js 24 and Pi 1.11.0. Run `npm test` in the repository root without installing npm dependencies. Offline tests cover skill discovery, prompt expansion and tool behavior. They do not evaluate a live model.

- [Pi customization guide](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/quickstart.md#choose-how-to-customize-pi) · [Extension examples](https://github.com/earendil-works/pi/tree/main/packages/coding-agent/examples/extensions)
- [Mario Zechner on Pi's design](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/) · [Armin Ronacher on writing extensions](https://lucumr.pocoo.org/2026/1/31/pi/)

</details>

<p align="center">
  <a href="https://github.com/xxy757/pi-agent-builder/issues/new">Report an issue</a> &nbsp;·&nbsp; <a href="https://pi.dev/">Pi website</a> &nbsp;·&nbsp; <a href="README.md">简体中文</a>
</p>
