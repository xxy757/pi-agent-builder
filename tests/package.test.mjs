import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkTool, runPi } from "../skills/pi-agent-builder/scripts/check-tool.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const skill = join(repo, "skills/pi-agent-builder");
const demo = join(skill, "examples/latency");
const extension = join(demo, "extension.ts");
const cases = JSON.parse(await readFile(join(demo, "cases.json"), "utf8"));

test("Pi installs one Skill, expands its body and receives the user's request", async () => {
	const user = "我想做一个读书助手，帮我选最小实现。";
	const run = await runPi({
		setup: ({ root, env }) => {
			execFileSync("pi", ["install", repo], { cwd: root, env, timeout: 20000 });
		},
		flags: ["--no-builtin-tools"],
		prompt: "/skill:pi-agent-builder " + user,
	});
	const commands = run.events.find(e => e.command === "get_commands").data.commands;
	assert.deepEqual(commands.filter(x => x.source === "skill").map(x => x.name), ["skill:pi-agent-builder"]);
	const request = run.requests[0];
	assert.deepEqual(request.tools ?? [], [], "The sample must not register on install");
	const msg = request.messages.find(x => x.role === "user");
	const text = typeof msg.content === "string" ? msg.content : msg.content[0].text;
	const body = (await readFile(join(skill, "SKILL.md"), "utf8")).split("\n---\n").slice(1).join("\n---\n");
	assert(body.trim().length > 0 && text.includes(body.trim()) && text.endsWith(user));
});

test("the example can be opened without the coding tools", async () => {
	const run = await runPi({
		flags: ["--no-extensions", "--no-skills", "--no-builtin-tools", "--tools", cases[0].tool,
			"--system-prompt", join(demo, "agent.md"), "-e", extension],
		prompt: "请计算 P95", call: cases[0],
	});
	assert.deepEqual(run.requests[0].tools.map(t => t.function.name), [cases[0].tool]);
	const system = run.requests[0].messages.find(m => m.role === "system").content;
	assert(system.includes((await readFile(join(demo, "agent.md"), "utf8")).trim()));
	assert(run.requests[1].messages.some(m => m.role === "tool" && m.content.includes("400 ms")));
});

for (const entry of cases) {
	test(entry.name, () => checkTool(extension, entry));
}

test("wrong P90 expectations are caught by the probe", async () => {
	await assert.rejects(checkTool(extension, { ...cases[1], contains: ["P90 = 400 ms"] }), /缺少预期内容/);
});

test("relative Markdown links, including links shipped with the skill, resolve", async () => {
	for (const file of await readdir(repo, { recursive: true })) {
		if (!file.endsWith(".md") || file.includes(".git") || file.includes("node_modules")) continue;
		const text = await readFile(join(repo, file), "utf8");
		for (const [, href] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
			if (href.startsWith("https:") || href.startsWith("#")) continue;
			const dest = resolve(repo, dirname(file), href.split("#")[0]);
			await readFile(dest);
		}
	}
});

for (const file of ["README.md", "README.en.md"]) {
	test(`${file} prompts activate the skill when pasted verbatim`, async () => {
		const markdown = await readFile(join(repo, file), "utf8");
		const examples = [...markdown.matchAll(/^```text\n(\/skill:[\s\S]*?)\n```/gm)];
		assert(examples.length > 0);
		for (const [, prompt] of examples) {
			const run = await runPi({
				flags: ["--no-tools", "--no-extensions", "--no-skills", "--skill", skill],
				prompt,
			});
			const message = run.requests[0].messages.find(m => m.role === "user");
			const text = typeof message.content === "string" ? message.content : message.content[0].text;
			assert(text.includes('<skill name="pi-agent-builder"'), prompt);
			assert(text.endsWith(prompt.slice("/skill:pi-agent-builder".length).trim()));
		}
	});
}
