# Pi Agent Builder

[中文](README.md) · [Skill instructions](skills/pi-agent-builder/SKILL.md) · [Example tool](skills/pi-agent-builder/examples/latency/extension.ts)

Describe the job you want Pi to do. This Chinese-language skill helps you choose a customization, build one working action, and check it with fresh inputs. You can ask Pi to guide you in English.

## Install

With [Pi](https://pi.dev/) and Git available, run the following commands. The package exposes the skill only. It does not activate the sample extension.

```sh
pi install git:github.com/xxy757/pi-agent-builder
pi
```

Enter this in Pi with your configured model.

```text
/skill:pi-agent-builder Guide me in English. I need an agent to find the earliest shared 30-minute opening for three people. Use synthetic calendars. Check adjacent events and a fully booked day. Don't send invitations.
```

To try the skill without adding a package to your settings, clone this repository and run `pi --skill ./skills/pi-agent-builder` from its root.

## Pick a starting point

| What you want | Start with |
|---|---|
| Repeat a fixed request | Prompt template |
| Teach Pi a specialized workflow | Skill |
| Give the model a callable operation | Extension tool |
| Respond to a user command or runtime event | Extension command or hook |
| Access an existing service | Its CLI or MCP tools |
| Embed Pi in an application | Coding Agent SDK in Node or Bun, RPC for a separate process |

If an operation is missing, have Pi propose a candidate and stop after writing it. Review its code and dependencies before loading it. If the missing piece is permission or data, creating a tool cannot supply either.

## Run the example

The [example](skills/pi-agent-builder/examples/latency/agent.md) computes latency percentiles using nearest rank. With ten samples, changing P95 to P90 should select the ninth value instead of the tenth. An empty sample must stay distinct from a measurement of zero.

From the repository root, run the local check after reviewing the code.

```sh
cd skills/pi-agent-builder
node scripts/check-tool.mjs --show examples/latency/extension.ts examples/latency/cases.json
```

This starts real Pi processes with a local scripted model endpoint. It needs no API key. Extensions still execute with the host process's permissions. To let your configured model choose the tool in an actual conversation, use the following command from the same directory.

```sh
pi --no-session --no-context-files --no-extensions --no-mcp --no-skills \
  --no-builtin-tools --tools latency_percentile \
  --system-prompt ./examples/latency/agent.md -e ./examples/latency/extension.ts
```

Ask for P95 of `10,20,30,40,50,60,70,80,90,400` milliseconds, then ask for P90 of the same batch. Expect 400 ms and 90 ms. Verify the actual tool arguments and output too.

Tested locally on macOS with Node.js 24 and Pi 1.11.0. Run `npm test` at the repository root. To remove the user-level Git package, run `pi remove git:github.com/xxy757/pi-agent-builder`. Removing the skill does not erase files you created in your own projects.
