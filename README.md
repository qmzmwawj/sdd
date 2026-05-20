# SDD

面向**前后端分离单体工程**的文档驱动开发（Spec-Driven Development）框架。适用于**内部系统**、**测试平台**等需要长期维护需求、设计、代码与测试一致性的场景。

产品形态参考 [OpenSpec](https://github.com/Fission-AI/OpenSpec) 的轻量 CLI + AI 斜杠命令；流程内核保留企业级 SDD 实践：总控文档驱动、版本化文档链、Story 依赖、changelog 追溯与记忆上下文。

## 适用场景

| 维度 | 说明 |
| --- | --- |
| 工程形态 | 前后端分离的单体应用（`src/` 后端 + `frontend/` 前端） |
| 典型用途 | 内部管理系统、测试平台、评测平台等 |
| 协作方式 | 文档与代码同仓，AI 辅助生成，团队可回溯指令与结论 |
| AI 工具 | Cursor、Claude Code、Codex 等（通过生成的斜杠命令接入） |

## 核心思路

1. **文档先行**：先沉淀 MRD → PRD → 架构 → 设计 → changelog，再生成代码与测试。
2. **总控驱动**：每个版本一份总控文档（`supervisor`），统一业务背景、流程、工程结构及文档/代码/测试规范。
3. **严格版本链**：需求与产物按 `v1 / v2 / v3...` 管理，未指定版本时默认使用**最新总控**。
4. **双层视角**：每类文档既有目录级 `readme.md`（全局摘要），也有版本子目录（版本视角）。
5. **长期记忆**：用户确认与纠正写入 `memory`，跨会话减少重复沟通与重复错误。
6. **可修复、可回滚**：支持 fix 文档修复、renew 重生成与 rollback 回滚。
7. **操作可追溯**：可记录指令与响应摘要，便于团队协作与过程可视化（需开启 `memory`）。

## 文档版本链

SDD 严格遵循以下文档链路（`fix` 为校验或人工介入后的修复记录，不替代主链顺序）：

```text
MRD → Supervisor（总控）→ PRD → Architecture → Design → Changelog → Code → Test
                              ↘ Fix（问题与修复方案）↗
```

```mermaid
flowchart LR
  MRD[MRD<br/>docs/iterations]
  SUP[Supervisor<br/>总控]
  PRD[PRD]
  ARCH[Architecture]
  DESIGN[Design]
  CL[Changelog]
  CODE[Code]
  TEST[Test]
  FIX[Fix]

  MRD --> SUP
  SUP --> PRD --> ARCH --> DESIGN --> CL --> CODE --> TEST
  FIX -.-> PRD
  FIX -.-> DESIGN
  FIX -.-> CL
  FIX -.-> CODE
```

### 各层职责

| 层级 | 目录 | 作用 |
| --- | --- | --- |
| MRD | `docs/iterations/{version}/` | 当前版本业务需求源头，含 Story list 与依赖 |
| Supervisor | `docs/supervisor/{version}/` | 业务介绍、业务流程、工程介绍、功能点拆分、文档/代码/测试规范 |
| PRD | `docs/prd/{version}/` | 按 Story 拆分的产品需求 |
| Architecture | `docs/architecture/{version}/` | 架构说明与升级建议 |
| Design | `docs/design/{version}/` | 功能点概要设计（接口/表概要，非实现细节） |
| Changelog | `docs/changelog/{version}/` | 功能点级变更与接口协议说明 |
| Fix | `docs/fix/{version}/` | 校验或修复产生的问题与优化方案 |
| Integration | `docs/integration/{version}/` | 前后端页面、API、服务、数据表映射 |

每个 `docs` 一级目录均包含 **`readme.md`**（全局视角）；版本化内容放在 **`v1/v2/...`** 子目录（版本视角）。

## 总控文档（Supervisor）

总控文档路径：`docs/supervisor/{version}/prompt_{version}.md`

必须包含：

- 业务背景、业务流程、平台架构思路
- 新需求功能点拆分（对应 MRD Story 与行号范围）
- 功能目录结构、版本控制说明
- **文档规范**、**代码规范**、**测试规范**（与命令模板 `commands.ts` 中共享规则一致）

`/init supervisor` 时会：

1. 读取并确认 `config.md` 中的 `backendTech` / `frontendTech`，修正后写回配置；
2. 按确认的技术栈初始化 `src/`、`frontend/` 工程目录说明（不覆盖已有内容）；
3. 基于 MRD 生成或更新总控文档。

后续 **文档校验、文档生成、代码生成、测试** 均以总控为最高约束；未指定版本时使用**最新存在的总控文件**。

## 记忆与协作

根目录 `config.md`（YAML frontmatter + 说明表）：

| 配置项 | 说明 | 默认值 |
| --- | --- | --- |
| `username` | 执行人标识，用于记录与 fix 文档命名 | `AI` |
| `memory` | 是否记录确认/纠正摘要 | `false` |
| `debug` | 是否输出过程信息 | `true` |
| `backendTech` | 后端技术栈 | `Spring Boot + MyBatis` |
| `frontendTech` | 前端技术栈 | `Vue + ElementUI` |

`memory/` 目录：

| 子目录 | 内容 |
| --- | --- |
| `memory/confirm/` | 用户已确认的规则与方案摘要（按日 `YYYYMMDD.md`，保留最近 10 个文件） |
| `memory/reclaim/` | 用户澄清或纠正的摘要（同上） |
| `memory/history/` | 指令与响应记录（`all.md`，最多 10000 条，便于团队查看操作历史） |

AI 命令执行前会加载 `confirm` / `reclaim` 作为长期上下文；开启 `memory` 后持续沉淀团队共识。

## 重新生成与回滚

| 能力 | 命令 | 说明 |
| --- | --- | --- |
| 重新生成 | `/doc renew` | 对变更片段打 `backup` / `update` 标记，先备份再生成 |
| 回滚 | `/doc rollback` 或 `sdd docs rollback` | 规则化删除 `update` 块并恢复 `backup` 内容 |
| CLI 回滚 | `sdd docs rollback [file]` | 扫描 `docs/**/*.md` 中带 renew 标记的文档 |

历史版本建议使用 Git 管理；SDD 侧重**单次 renew 片段**的回滚。

## 架构概览

```text
sdd（CLI）
├── init / config          # 工程初始化、全局配置（含技术栈）
├── supervisor init        # 从 MRD 生成总控（CLI）
├── docs generate|verify|rollback
└── code / test            # 引导使用 AI 斜杠命令

AI 斜杠命令（.cursor/commands/sdd-*.md）
├── 由 init 从 src/core/templates/commands.ts 生成
└── 执行文档/代码/测试工作流（需配合总控 + memory）
```

- **CLI**：确定性操作（目录、`config.md`、占位文档、renew 回滚、校验报告）。
- **AI 命令**：复杂生成与确认流程（MRD 拆解、文档生成、代码修复等）。
- **共享规则**：`src/core/templates/sdd-rules.ts` 统一文档/代码/测试规范，写入总控与各命令正文。

## 快速开始

### 环境要求

- Node.js `>= 20.19.0`

### 安装

```bash
# 本地开发
git clone <your-repo-url>
cd sdd
npm install
npm run build

# 全局安装（示例）
npm install -g .
```

### 在目标项目中初始化

```bash
cd your-project

# 初始化 docs、memory、config 与 Cursor 命令
sdd init .

# 配置执行人、记忆、技术栈等
sdd config --username your-name --memory true
sdd config --backend-tech "Spring Boot + MyBatis" --frontend-tech "Vue + ElementUI"

# 从 MRD 生成总控（示例）
sdd supervisor init docs/iterations/v1/mrd.md --version v1
```

初始化后典型结构：

```text
your-project/
├── config.md
├── memory/
│   ├── confirm/
│   ├── reclaim/
│   └── history/
├── docs/
│   ├── architecture/   readme.md + v1/
│   ├── changelog/
│   ├── design/
│   ├── fix/
│   ├── integration/
│   ├── iterations/     # MRD
│   ├── prd/
│   └── supervisor/     # 总控 prompt_v1.md
├── src/                # 总控确认技术栈后创建
├── frontend/
└── .cursor/commands/   # sdd-*.md 斜杠命令
```

## CLI 命令

| 命令 | 作用 |
| --- | --- |
| `sdd init [path]` | 创建 `docs` / `memory` / `config`，生成 AI 命令文件 |
| `sdd config` | 更新 `config.md`（`--username` `--memory` `--debug` `--backend-tech` `--frontend-tech`） |
| `sdd supervisor init <mrd>` | 生成总控文档；`--version` / `--next` |
| `sdd docs generate` | 按总控版本生成 PRD/架构/设计/changelog 占位文档 |
| `sdd docs verify` | 校验文档结构并输出 `docs/fix/{version}/fix-auto-*.md` |
| `sdd docs rollback [file]` | 回滚 renew 标记 |
| `sdd code *` / `sdd test` | 提示在 IDE 中使用对应斜杠命令 |

执行 `sdd config` / `sdd init` 后会打印各参数的 **input / default / effective**，便于核对。

## AI 斜杠命令（Cursor 等）

由 `sdd init` 生成，命令 ID 与文件对应关系示例：`code-fix` → `.cursor/commands/sdd-code-fix.md`，正文别名 `/code fix`。

| 斜杠别名 | 说明 |
| --- | --- |
| `/init supervisor` | 确认技术栈、生成总控、初始化前后端目录说明 |
| `/doc generate` | 按总控生成 PRD → 架构 → 设计 → changelog |
| `/doc verify` | 按总控与 Story 校验文档，输出 fix 建议 |
| `/doc fix` | 按 fix 文档修复需求/设计/changelog |
| `/doc renew` | 带 backup/update 标记重生成文档 |
| `/doc rollback` | 回滚最近一次 renew |
| `/code all` | 功能代码 + 单测 + E2E |
| `/code all func only` | 仅功能代码 |
| `/code all test only` | 仅测试代码 |
| `/code fix` | 按 fix 文档修复代码；未指定 fix 时基于最近文档变更摘要，确认后执行 |
| `/test all` | 单测 → 起服务 → E2E |

`config` 与 `init proj` 仅由 **CLI** 提供（`sdd config`、`sdd init`），不生成对应斜杠命令。

更新命令模板后，在目标项目重新执行：

```bash
sdd init .
```

即可刷新 `.cursor/commands/`（含新增命令如 `sdd-code-fix.md`）。

## 仓库结构（本框架源码）

```text
sdd/
├── bin/sdd.js              # CLI 入口
├── src/
│   ├── cli/                # Commander 注册
│   ├── commands/           # config、init、doc 等
│   └── core/
│       ├── init.ts         # 工程初始化
│       ├── project-config.ts
│       ├── docs/           # 总控、版本、生成、回滚
│       ├── validation/
│       ├── memory/
│       ├── templates/      # commands.ts、sdd-rules.ts
│       └── command-generation/
├── schemas/sdd-doc-driven/ # 文档链路 schema 与模板
├── mrd.md                  # 产品需求说明
└── design.md               # 详细设计
```

## 开发

```bash
npm install
npm run build
npm run typecheck
node bin/sdd.js --help
```

## 相关文档

- [mrd.md](./mrd.md) — 产品需求与命令需求
- [design.md](./design.md) — 详细设计与 OpenSpec 对照
- [SDD_OpenSpec_对比分析.md](./SDD_OpenSpec_对比分析.md) — 与 OpenSpec 的差异分析

## License

MIT
