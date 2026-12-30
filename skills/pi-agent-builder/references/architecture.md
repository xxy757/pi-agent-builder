# 把 Agent 放在哪里

先画出一个请求的路径。以会议安排为例，用户说“找一个三人都空闲的半小时”，模型识别参会人和日期，日历工具提供忙碌时段，程序求交集，用户看到可选时间。若还要发邀请，日历服务在用户确认具体时间和收件人后执行写入，并处理重复请求。

## 怎样选 Pi 的层次

| 已有环境 | 推荐起点 | 宿主要负责的事 |
|---|---|---|
| 个人日常使用 Pi | Skill、模板或扩展 | 选资源、设作用域、检查工具实际可用 |
| 脚本每次问一件事 | `pi -p`，要过程事件用 `pi --mode json` | 传入任务、读完整输出、处理退出状态 |
| Python、Go、桌面外壳需要多轮会话 | `pi --mode rpc` | 启停进程、匹配请求 ID、持续读取事件、取消和恢复 |
| Node 或 Bun 应用直接管理 Pi 会话 | Coding Agent SDK 的 `createAgentSession` | 设定工作目录、资源、模型、会话存储和订阅 |
| 自己已经有消息模型、工具注册与状态系统 | Agent Core 的 `Agent` | 组织消息和工具，自己接入隔离、持久化、权限和渲染 |

**一个常见选择**：现有 Python 服务对外提供查询接口，可以保留它，在 Pi 侧写一个薄工具或接入 MCP。如果 Python 进程还要发起对话、接收事件和控制取消，再让它通过 RPC 驱动 Pi。两条路径可以共存。

单独传入一个工具函数不会自动带上扩展的命令、事件和 UI。要复用整套 Pi 资源时，核对 Coding Agent SDK 的 `DefaultResourceLoader`、`extensionFactories` 和 `additionalExtensionPaths`。CLI 和 SDK 的默认资源可能不同。先查实际宿主，再决定是否需要为 MCP、工具搜索或其他能力增加适配。

## 约定数据和状态的归属

- **身份与写入**：宿主从可信会话获得身份，数据所属服务检查权限。模型只传业务参数。把写入确认绑定到具体对象、版本与预览，超时后先核实结果。不要把令牌放进提示词、示例或工具回执。
- **状态**：把临时进度和可恢复事实分开。需要跟随分支的扩展状态可写进会话条目，再从当前分支重建。热加载能保留会话标识，插件闭包里的变量可能重置。连接、计时器和订阅要在关闭时释放。两个用户、两条分支分别验证。
- **跨进程**：按换行读取 JSONL，把调试日志写到 stderr。RPC 返回“已接收”后继续等该轮完成。区分断开连接、模型中止、工具失败和业务操作已经提交。
- **模型上下文**：只给本轮需要的信息。对大结果标明筛选范围、截断和下一页。新问题能独立开始，追问只继承未改条件。长期事实不应由进程内变量或模型猜测替代。

## 什么时候才动内核

记录一个公开接口无法实现的具体行为，写出最小复现。先核对目标版本的扩展点、SDK 和进程接入选项。确需 fork 时列出修改点、上游同步成本和升级回归用例。不要为增加一个工具先维护另一套调用循环。

进一步查阅 [官方入门选型](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/quickstart.md#choose-how-to-customize-pi)、[CLI 模式](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/cli-integration.md)、[RPC](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/rpc.md)、[Coding Agent SDK](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md)、[Agent Core](https://github.com/earendil-works/pi/tree/main/packages/agent) 和 [MCP](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/mcp.md)。链接指向上游主分支，复现时对齐自己的版本。
