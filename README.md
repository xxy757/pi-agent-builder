<p align="center">
  <img src="assets/hero.svg" alt="Pi Agent Builder" width="100%">
</p>

<p align="center">
  <strong>用一句话描述任务，让 Pi 带你做出自己的 Agent。</strong>
</p>

<p align="center">
  <a href="README.en.md">English</a>　·　<a href="#快速开始">快速开始</a>　·　<a href="#看个例子">看个例子</a>　·　<a href="skills/pi-agent-builder/references/self-extension.md">自主扩展</a>　·　<a href="skills/pi-agent-builder/SKILL.md">Skill 源码</a>
</p>

## 快速开始

在安装了 [Pi](https://pi.dev/) 和 Git 的终端中运行以下命令。

```sh
pi install git:github.com/xxy757/pi-agent-builder
pi
```

进入 Pi，把你想解决的问题写在命令后面。

```text
/skill:pi-agent-builder 帮我做一个排期助手。
从三个人的日程里找出最早能开半小时会的时间。
用虚构数据试一下，没空档时也要能说清楚。先别发邀请。
```

Pi 会帮你拆清任务边界、选择实现方式，再用反例检查结果。上面的任务里，工具负责计算空档，Pi 负责理解追问，发邀请需要你另行授权。

<details>
<summary><strong>临时试用、更新与卸载</strong></summary>

安装包只加载指导 Skill。示例扩展需要你单独启用。已打开的 Pi 会话可以输入 `/reload`。实际对话需要已配置的模型。

**临时试用**　从仓库根目录显式加载，退出即结束本次使用。

```sh
git clone https://github.com/xxy757/pi-agent-builder.git
cd pi-agent-builder
pi --skill ./skills/pi-agent-builder
```

**更新**　使用未固定版本的 Git 安装时，用下列命令只更新本包。

```sh
pi update git:github.com/xxy757/pi-agent-builder
```

**卸载**　移除指导 Skill。已生成在项目中的文件仍由你管理。

```sh
pi remove git:github.com/xxy757/pi-agent-builder
```

</details>

## 看个例子

**同一批请求，先问 P95，再追问“那 P90 呢？”**

示例助手拿到的十个耗时是 `10, 20, 30, 40, 50, 60, 70, 80, 90, 400` 毫秒。按最近秩计算，P95 取第 10 项，P90 取第 9 项。

![延迟分析示例。同样的十个样本，P95 为 400 毫秒，P90 为 90 毫秒。](assets/percentiles.svg)

这个追问能查出一种常见错误。工具仍在算 P95，模型却把标签改成了 P90。打开下面三个文件，可以看到这一步该怎么验。

| 文件 | 它决定什么 |
| --- | --- |
| [行为说明](skills/pi-agent-builder/examples/latency/agent.md) | 哪些问题直接解释，什么时候调用工具，追问时沿用什么 |
| [计算工具](skills/pi-agent-builder/examples/latency/extension.ts) | 怎样排序、取值，区分零延迟和空样本 |
| [七个用例](skills/pi-agent-builder/examples/latency/cases.json) | 换数据、改参数或传入非法值后，模型收到的结果是否正确 |

**[跟着教程做第一个 Agent →](skills/pi-agent-builder/references/first-agent.md)**

<details>
<summary><strong>在本机跑示例 · 离线检查或真实对话</strong></summary>

先克隆仓库，阅读示例源码。从仓库根目录运行以下命令，无需 API Key。

```sh
cd skills/pi-agent-builder
node scripts/check-tool.mjs --show examples/latency/extension.ts examples/latency/cases.json
```

预期看到七行 `PASS` 和实际返回的文本。脚本启动真实 Pi 进程，在本机模拟模型调用。要验证模型能否自主选工具，请留在同一目录，用已配置的模型启动对话。

```sh
pi --no-session --no-context-files --no-extensions --no-mcp --no-skills \
  --no-builtin-tools --tools latency_percentile \
  --system-prompt ./examples/latency/agent.md -e ./examples/latency/extension.ts
```

依次问“这批样本的 P95 是多少”“同一批改成 P90 呢”“下一批是空的呢”。第一问记得附上样本和单位。退出进程即可撤下临时加载的示例工具。

</details>

## 该从哪一层开始？

| 你想让 Pi 做什么 | 优先选用 | 例子 |
| --- | --- | --- |
| 重复一段固定指令 | Prompt template | 按固定格式写周报 |
| 掌握一种工作方法 | Skill | 整理读书笔记，标出引用出处 |
| 执行一次可验证的操作 | Extension tool | 计算多人共同空档 |
| 响应用户命令或运行事件 | Command / Hook | 手动切换工作模式 |
| 访问已有系统 | CLI / MCP | 查询日历服务 |
| 接入自己的应用 | SDK / RPC | 嵌入 Node 应用或由 Python 控制子进程 |

不确定要不要写代码？先让 Pi 用你的需求做一次选型。

```text
/skill:pi-agent-builder 我想让 Pi 按我的习惯整理读书笔记。
请举例说明用 Skill 能做到哪一步，什么时候需要插件。先不改文件。
```

[查看各层的职责与取舍](skills/pi-agent-builder/references/architecture.md)　·　[用自己的工具做验收](skills/pi-agent-builder/references/verification.md)

## 让 Pi 自己补工具

已有工具能做就复用。缺数据或权限时，先说明缺口。只有反复需要的操作确实缺失时，再让 Pi 写候选扩展。

```text
/skill:pi-agent-builder 每周我都要核对一批乱序的工单。
每个编号只认最大版本，统计指定队列里未关闭的工单。
先检查现有能力。需要补工具就自己设计，写完停下来让我检查。
```

**写完 → 审阅 → 加载 → 换题验证。** 核对候选文件和访问范围，再在独立环境加载。换个队列、换份数据、开个新会话，看它能否复用同一个工具。

[复制完整开发指令与验收步骤 →](skills/pi-agent-builder/references/self-extension.md)

<details>
<summary><strong>测试环境与参考资料</strong></summary>

已在 macOS、Node.js 24、Pi 1.11.0 上验证。从仓库根目录执行 `npm test`，无需先安装 npm 依赖。离线测试覆盖包发现、Skill 展开和工具调用，不评价在线模型的回答质量。

- [Pi 官方选型指南](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/quickstart.md#choose-how-to-customize-pi) · [官方扩展示例](https://github.com/earendil-works/pi/tree/main/packages/coding-agent/examples/extensions)
- [Mario Zechner 的设计思路](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/) · [Armin Ronacher 的扩展实践](https://lucumr.pocoo.org/2026/1/31/pi/)
- [社区开发指南](https://github.com/romiluz13/pi-agent-skills/tree/main/pi-skills/pi-extension-authoring) · [常见反模式](https://github.com/Dwsy/pi-extensions-skill) · [升级维护清单](https://github.com/hu3rror/my-skills/tree/main/skills/self/my-pi-extension-maintenance)

</details>

<p align="center">
  <a href="https://github.com/xxy757/pi-agent-builder/issues/new">反馈问题</a>　·　<a href="https://pi.dev/">Pi 官网</a>　·　<a href="README.en.md">English</a>
</p>
