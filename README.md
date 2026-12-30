# Pi Agent Builder

[English](README.en.md) · [打开 Skill](skills/pi-agent-builder/SKILL.md) · [动手做第一个 Agent](skills/pi-agent-builder/references/first-agent.md) · [让 Pi 自己补工具](skills/pi-agent-builder/references/self-extension.md)

**用一句真实需求开始，让 Pi 带你做出自己的 Agent。** 你描述想完成的任务，Skill 帮你选实现方式、做出最小版本，并验证它换个条件还能不能用。

例如你说：“我想做个排期助手。给它三个人的日程，帮我找出最早能开半小时会的时间。先别发邀请。” 它会把问题拆成三件事。Pi 负责理解参会人和追问，工具负责计算共同空档，日历服务负责实际的预约权限。第一版只需要算出一个可核对的时间。

## 安装后，先问一句

需要 [Pi Coding Agent](https://pi.dev/) 和 Git。下列命令将 Skill 加到 Pi 的用户配置。包只声明 Skill，示例代码不会随安装自动启用。

```sh
pi install git:github.com/xxy757/pi-agent-builder
pi
```

在 Pi 对话框中输入下面任意一句。已打开的会话可先输入 `/reload`。第一次调用真实模型前，请确认 Pi 已配置模型。

**想弄懂 Pi 怎么二开**

```text
/skill:pi-agent-builder 我想做一个读书助手，能按我的习惯整理笔记。先帮我判断要不要写插件，用一个例子讲明白，暂时不改文件。
```

**想直接做出一个 Agent**

```text
/skill:pi-agent-builder 帮我做一个会议排期助手。输入三个人的忙碌区间，返回最早能开 30 分钟会的时间。只用虚构数据，验证边界刚好相接和没有共同空档的情况。给我运行命令。
```

**想让 Pi 按任务主动补工具**

```text
/skill:pi-agent-builder 每周我要核对一份乱序工单。每个编号只认最大版本，统计指定队列里未关闭的工单。先判断现有能力是否足够，缺能力就自己设计候选，写完停下来让我检查。换一个队列再验一次。
```

只想试一次，可以克隆后显式加载，不新增用户级包。

```sh
git clone https://github.com/xxy757/pi-agent-builder.git
cd pi-agent-builder
pi --skill ./skills/pi-agent-builder
```

## 先决定改哪一层

| 需求 | 优先选择 | 例子 |
|---|---|---|
| 固定的一段输入 | Prompt template | 每次手动发起相同格式的周报 |
| 一套按需读取的工作方法 | Skill | 读书笔记的结构、引用和复核步骤 |
| 模型可以调用的动作 | Extension tool | 找到多人日程的交集 |
| 用户主动触发或响应事件 | Extension command 或 hook | 输入命令切换工作模式 |
| 已有程序或外部系统 | CLI 或 MCP | 复用已有日历查询接口 |
| 自己的应用、会话和前端 | SDK 或 RPC | 在 Node 应用中嵌入 Pi，或让 Python 控制 Pi 子进程 |

工具可以独立测试，Skill 解释什么情况下该用它。同一个 Agent 可以组合多种资源。要自行接管执行循环或维护 fork，先证明现有接口确实缺了什么。[查看各层的职责和取舍](skills/pi-agent-builder/references/architecture.md)

## 看清一个 Agent 是怎么做出来的

仓库自带一个延迟分析助手。它的[行为说明](skills/pi-agent-builder/examples/latency/agent.md)决定何时追问，[计算工具](skills/pi-agent-builder/examples/latency/extension.ts)负责排序和取值，[用例](skills/pi-agent-builder/examples/latency/cases.json)负责抓住错误。

| 你问 | 正确行为 |
|---|---|
| “P95 是什么意思？” | 解释概念，无需调用计算工具 |
| “请求耗时为 10、20、30、40、50、60、70、80、90、400 毫秒，P95 呢？” | 升序第 10 项，400 ms |
| “同一批，改成 P90。” | 重新计算第 9 项，90 ms |
| “下一批是空的。” | 说明没有样本，不沿用上一批数字 |

从仓库根目录运行以下命令。无需 API Key。它会启动真实 Pi，在本机用固定的模拟模型响应触发示例工具，验证七个输入和返回。阅读源码后再运行任何扩展。

```sh
cd skills/pi-agent-builder
node scripts/check-tool.mjs --show examples/latency/extension.ts examples/latency/cases.json
```

想体验完整对话，保持在同一目录，用已配置的真实模型启动。此时只有示例工具可供模型调用。退出进程即可撤下该临时工具。

```sh
pi --no-session --no-context-files --no-extensions --no-mcp --no-skills \
  --no-builtin-tools --tools latency_percentile \
  --system-prompt ./examples/latency/agent.md -e ./examples/latency/extension.ts
```

[跟着教程换成自己的需求](skills/pi-agent-builder/references/first-agent.md) · [把检查脚本用到自己的工具上](skills/pi-agent-builder/references/verification.md)

## 让 Pi 自己补能力，需要在哪一步停下来？

```mermaid
flowchart TD
    A[用户提出任务] --> B{现有条件够吗？}
    B -->|已有能力| C[直接完成]
    B -->|缺数据或授权| D[说明缺口，保留未完成项]
    B -->|缺少可复用操作| E[Pi 写出候选文件]
    E --> F[检查源码、依赖与读写范围]
    F -->|通过| G[在独立环境加载]
    G --> H[执行原任务，再换数据和参数]
    H -->|不一致| I[给出失败证据]
    I --> E
    H -->|证据一致| J[保留验证结果，决定是否分发]
```

这条流程有两个容易忽略的地方。

- **写完文件要停一下。** 让 Pi 报告候选路径、名称和访问范围，再核对文件是否存在。工具列表和 Pi 进程本身的系统权限是两回事。
- **换个条件再试。** 一个只会算 P95 的工具可能报出正确的 P95，却把 P90 也算成 P95。查调用参数和工具回执，再看最终答复。保留新会话和失败反例。

[复制一段通用开发指令](skills/pi-agent-builder/references/self-extension.md)。本仓库提供指导和验收工具，不包含自动安装候选代码的后台服务。

## 验证与移除

在 macOS、Node.js 24、Pi 1.11.0 上验证。仓库的本地验收使用 Node.js 标准库和已安装的 Pi CLI，无需先运行 npm install。从仓库根目录执行 `npm test`。离线检查不评价真实模型的自主选工具能力。

用 Git 包安装时，以下命令移除指导 Skill。已经生成到你项目里的文件由你单独管理。

```sh
pi remove git:github.com/xxy757/pi-agent-builder
```

## 继续阅读

- [Pi 官方定制入口](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/quickstart.md#choose-how-to-customize-pi)和[扩展示例](https://github.com/earendil-works/pi/tree/main/packages/coding-agent/examples/extensions)提供具体 API 和可运行代码。
- [Mario Zechner 的设计文章](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/)解释了小内核的取舍。[Armin Ronacher 的实践](https://lucumr.pocoo.org/2026/1/31/pi/)讲了如何边用边写扩展。
- [社区扩展开发指南](https://github.com/romiluz13/pi-agent-skills/tree/main/pi-skills/pi-extension-authoring)、[常见反模式](https://github.com/Dwsy/pi-extensions-skill)和[升级维护清单](https://github.com/hu3rror/my-skills/tree/main/skills/self/my-pi-extension-maintenance)适合按需参考。版本差异以自己的安装包为准。
