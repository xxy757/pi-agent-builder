// 真实 Pi 进程，本机固定响应代替模型。工具本身仍会执行，只运行已审过的只读代码。
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

function completion(call, response) {
	const delta = call
		? { role: "assistant", tool_calls: [{ index: 0, id: "call_sample", type: "function",
			function: { name: call.tool, arguments: JSON.stringify(call.args) } }] }
		: { role: "assistant", content: "done" };
	response.writeHead(200, { "Content-Type": "text/event-stream" });
	for (const [chunk, reason] of [[delta, null], [{}, call ? "tool_calls" : "stop"]]) {
		const body = { id: "chatcmpl-local", object: "chat.completion.chunk", model: "local",
			created: 1, choices: [{ index: 0, delta: chunk, finish_reason: reason }] };
		response.write("data: " + JSON.stringify(body) + "\n\n");
	}
	response.end("data: [DONE]\n\n");
}

// RPC 使用 LF 分隔的 JSON 记录，不能把字符串中的 Unicode 分隔符当成一条新记录。
async function* records(stream) {
	stream.setEncoding("utf8");
	let pending = "";
	for await (const text of stream) {
		pending += text;
		let n;
		while ((n = pending.indexOf("\n")) !== -1) {
			const line = pending.slice(0, n).trim();
			pending = pending.slice(n + 1);
			if (line) yield JSON.parse(line);
		}
	}
}

export async function runPi({ flags, prompt, call, setup, cwd }) {
	const root = await mkdtemp(join(tmpdir(), "pi-local-"));
	const config = join(root, "agent");
	const requests = [];
	const events = [];
	const server = createServer(async (req, res) => {
		if (req.method !== "POST" || req.url !== "/v1/chat/completions" || requests.length >= 2) {
			res.writeHead(400).end();
			return;
		}
		try {
			let body = "";
			req.setEncoding("utf8");
			for await (const chunk of req) body += chunk;
			requests.push(JSON.parse(body));
			completion(requests.length === 1 ? call : undefined, res);
		} catch {
			res.writeHead(400).end();
		}
	});
	let child;
	let timer;
	let stderr = "";
	try {
		await mkdir(config);
		server.listen(0, "127.0.0.1");
		await once(server, "listening");
		const provider = { baseUrl: "http://127.0.0.1:" + server.address().port + "/v1",
			api: "openai-completions", apiKey: "offline-only", models: [{ id: "local" }] };
		await writeFile(join(config, "models.json"), JSON.stringify({ providers: { fixture: provider } }));
		await writeFile(join(config, "settings.json"), '{"retry":{"enabled":false}}');
		const env = { PATH: process.env.PATH, HOME: root, TMPDIR: root, PI_OFFLINE: "1",
			PI_CODING_AGENT_DIR: config, NO_PROXY: "127.0.0.1,localhost" };
		if (setup) await setup({ root, config, env });
		child = spawn("pi", ["--agent-dir", config, "--mode", "rpc", "--offline", "--no-approve",
			"--no-context-files", "--no-session", "--no-mcp", "--no-prompt-templates", "--no-themes",
			"--provider", "fixture", "--model", "local", "--thinking", "off", ...flags],
			{ cwd: cwd || root, env, stdio: ["pipe", "pipe", "pipe"] });
		await once(child, "spawn");
		child.stderr.on("data", text => { stderr = (stderr + text).slice(-1200); });
		timer = setTimeout(() => child.kill("SIGKILL"), 30000);
		child.stdin.write('{"type":"get_commands"}\n');
		child.stdin.write(JSON.stringify({ type: "prompt", message: prompt }) + "\n");
		for await (const e of records(child.stdout)) {
			if (e.type === "response" && !e.success) throw new Error(e.error);
			events.push(e);
			if (e.type === "agent_settled") return { requests, events };
		}
		throw new Error("Pi 未正常结束本轮。检查版本、扩展加载和模型配置。 " + stderr);
	} finally {
		clearTimeout(timer);
		if (child?.pid && child.exitCode === null && !child.signalCode) {
			const exited = once(child, "close");
			child.kill();
			const stop = setTimeout(() => child.kill("SIGKILL"), 1500);
			await exited;
			clearTimeout(stop);
		}
		server.close();
		server.closeAllConnections();
		await rm(root, { recursive: true, force: true });
	}
}

export async function checkTool(extension, entry, cwd) {
	assert.equal(typeof entry.tool, "string");
	assert(entry.args && typeof entry.args === "object" && !Array.isArray(entry.args));
	assert(entry.error === true || entry.contains?.length, "成功用例要填写 contains");
	const { requests, events } = await runPi({
		flags: ["--no-extensions", "--no-skills", "--no-builtin-tools", "--tools", entry.tool,
			"-e", resolve(extension)],
		prompt: "Run the local example.", call: entry, cwd,
	});
	assert(requests[0]?.tools?.some(t => t.function.name === entry.tool), "模型看不到目标工具");
	const ends = events.filter(e => e.type === "tool_execution_end" && e.toolName === entry.tool);
	assert.equal(ends.length, 1, "目标工具应有一个终态");
	assert.equal(ends[0].isError, entry.error ?? false, "工具错误标记不符");
	if (entry.executed !== undefined) {
		assert.equal(ends[0].durationMs !== undefined, entry.executed, "实际执行状态不符");
	}
	const msg = requests[1]?.messages.find(m => m.role === "tool" && m.tool_call_id === "call_sample");
	assert(msg, "没有收到工具返回后的模型请求");
	const text = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
	for (const word of entry.contains ?? []) assert(text.includes(word), "缺少预期内容 " + word);
	for (const word of entry.absent ?? []) assert(!text.includes(word), "出现禁止内容 " + word);
	return text;
}

async function main() {
	const args = process.argv.slice(2);
	const show = args[0] === "--show";
	if (show) args.shift();
	const [extension, casesPath, cwd] = args;
	assert(extension && casesPath, "用法 node check-tool.mjs [--show] extension.ts cases.json [样本目录]");
	const cases = JSON.parse(await readFile(casesPath, "utf8"));
	assert(Array.isArray(cases) && cases.length, "用例数组为空");
	for (const entry of cases) {
		try {
			const observed = await checkTool(extension, entry, cwd);
			console.log("PASS", entry.name);
			if (show) console.log("    " + observed);
		} catch (error) {
			console.error("FAIL", entry.name, error.message);
			process.exitCode = 1;
		}
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
	main().catch(e => { console.error(e.message); process.exitCode = 1; });
}
