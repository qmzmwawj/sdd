# SDD

面向**前后端分离的单体工程**的文档驱动开发（Spec-Driven Development）框架。轻量 CLI + AI IDE中的 斜杠命令。

---

## 背景

### 角色的变化

```text
传统开发 ｜ AI Coding
PM+RD+QA ｜ AI + Human Input
```

### 不变的是项目流程

```text
MRD -> PRD -> Architecture -> Design -> Coding -> Testing
```

### 输入的源头是 MRD

可粗可细，类似老板告诉你我要一个什么产品功能。

### AI 需要具备 PM+RD+QA 的认知和能力

### Supervisor（PM+RD+QA）= 总控

需要知道业务背景，业务流程，开发框架，技术栈，之前做了什么，老板现在要我做什么，能够拆解出需求文档，架构文档，概要设计文档，详细设计文档。

### AI 对于业务和系统的认知来源于文档

各类文档（MRD、supervisor doc、PRD、design、changelog）都有版本概念（v1，v2 …），也要随迭代不断累加整体知识（各目录下的 readme 文档）。

### doc-front-backend-mapping

业务知识与系统知识的对应关系，系统前后端以及存储的对应关系，是高质量代码生成的前提，需要支持过程的实时更新。针对每个功能点都需要有这层知识才能保证改后端不考虑前端，改了 A 功能影响 B 功能。

### doc verify

只有生成后才可能知道是否符合需求，所以对生成的 doc 需要支持 verify（校验），renew（重新生成），rollback（回滚）。

### test verify

测试覆盖可校验，测试覆盖完整是基于测试修复代码产出高质量代码的前提。

### memory

记忆你澄清和确认过的内容，保证纠正过的错不再犯，确认过的内容严格执行。

### fix

AI 在复杂场景下不会给你 100 分的输出，类比上线后的 bugfix 或者产品优化，可以基于 fix 输入信息重跑项目需求、开发、测试全流程。

### renew

低质量 AI 输出的重新生成，因改动量大，需要先备份再生成。

### rollback

基于 renew 的回滚。

### init

基于指定工程名创建 doc、memory 等默认目录 ； AI coding IDE 的自我感知，对应生成针对以上功能的 skill。

### config

配置用户名、使用技术栈。

这就是 SDD 开发框架的背后逻辑，思路来源于近期开发**通用 AI 业务评测平台**的项目实践。

---

## 命令使用说明

### 推荐工作流（一次完整迭代）

按阶段顺序推进（`→` 表示建议顺序，并非每一步都必须执行）：

```text
sdd config
  → sdd init
  → doc（/doc generate）
  → doc verify（/doc verify）
  → code（/code all 或 /code all func only、/code all test only）
  → test（/test all）
  → test verify（/test verify）
  → doc fix（/doc fix，按需）
  → code fix（/code fix，按需）
  → renew（/doc renew，低质量输出时）
  → rollback（sdd rollback 或 /doc rollback）
```

下表对应**实际入口**：粗体为 CLI，其余在 Cursor / Claude Code 等 IDE 中通过 **`sdd init` 生成的斜杠命令**执行。

| 阶段 | 入口 | 作用简述 |
| --- | --- | --- |
| 配置 | **`sdd config`** | 用户名、是否记 memory、技术栈等 |
| 初始化 | **`sdd init`** | 创建 `docs` / `memory` / `config`，生成 AI 斜杠命令 |
| 总控 | `/init supervisor` | 从 MRD 生成 Supervisor（首次会需要用户提供业务背景，业务流程以及系统架构的信息输入，后续自动更新） |
| 文档生成 | `/doc generate` | PRD → 架构 → 设计 → changelog（详细设计） |
| 文档校验 | `/doc verify` | 对照 MRD/总控校验文档，输出 fix 建议 |
| 代码生成 | `/code all` 等 | 按 Story 生成前后端代码与测试 |
| 测试执行 | `/test all` 或 **`sdd test all`** | 单测 → 起服务 → E2E |
| 测试校验 | `/test verify` | 校验测试覆盖是否满足 MRD/changelog/integration |
| 文档修复 | `/doc fix` | 按 fix 文档修复 PRD/设计/changelog |
| 代码修复 | `/code fix` | 按 fix 或最近文档变更修复代码 |
| 重新生成 | `/doc renew` | 低质量文档片段：先 backup 再生成 |
| 回滚 | **`sdd rollback`** 或 `/doc rollback` | 回滚 renew 产生的 backup/update 标记 |

代码阶段的质量，通常由**单测结果**、**`/test verify`** 与 **`/code fix`** 共同闭环；文档阶段由 **`/doc verify`** 与 **`/doc fix`** 闭环。

### CLI 与斜杠命令分工

**仅以下能力提供 CLI**（确定性、可脚本化）：

| CLI | 说明 |
| --- | --- |
| `sdd config` | 更新根目录 `config.md` |
| `sdd init [path]` | 初始化工程结构与 AI 命令；`--tools` 可指定 cursor / claude / all |
| `sdd rollback [file]` | 回滚 renew 标记；省略文件时扫描 `docs/**/*.md` |
| `sdd test all` | 引导使用 `/test all` |
| `sdd test verify` | 引导使用 `/test verify` |

总控生成、文档生成/校验/修复、代码生成/修复等，均在 IDE 中通过斜杠命令完成。

### 快速开始

**环境**：Node.js `>= 20.19.0`

**安装**
npm install -g git+ssh://git@github.com:qmzmwawj/sdd.git#msz_2026  --install-links=true

或者基于源码安装
```bash
git clone git+ssh://git@github.com:qmzmwawj/sdd.git#msz_2026
cd sdd
npm install
npm run build
npm install -g .   # 可选：全局安装
```
检查是否安装成功： sdd --verison

**在业务项目中**：

```bash
cd your-project 也可直接创建新项目

sdd config --username your-name --memory true \
  --backend-tech "Spring Boot + MyBatis" --frontend-tech "Vue + ElementUI"

**memory打开之后会按配置的username记录用户的所有操作和AI输出概述，多人协作的项目非常有价值，可以知道每个人都做了哪些操作AI当时改了什么**


sdd init （如果新建项目使用sdd init --project-name <项目名称>）

# 随后在 IDE 中：/init supervisor → /doc generate → …
```

初始化后典型目录：

```text
your-project/
├── config.md
├── memory/confirm|reclaim|history/
├── docs/
│   ├── iterations/      # 把你的MRD放这就可以开始了，不提供后续可对话输入
│   ├── supervisor/      # 总控 prompt_v1.md
│   ├── prd|architecture|design|changelog|fix|integration/
│   └── …/readme.md + v1|v2|…
├── src/  frontend/
├── .cursor/commands/sdd-*.md
└── .claude/commands/sdd-*.md   # 按 init 检测结果生成
```

---

## 具体讲解

### MRD：一切输入的源头

MRD（`docs/iterations/{version}/`）是需求的起点，可粗可细：

- 粗：「做一个评测报表导出能力」
- 细：带 Story list、依赖关系、表复用/新建说明
- 如果不提供此文档，后序生称总控文档时会以对话形式确认需求内容

后续 PRD、架构、设计、代码、测试都应对齐 MRD 中的 Story 与功能点。

### Supervisor：PM + RD + QA 的总控

Supervisor（`docs/supervisor/{version}/prompt_{version}.md`）扮演**总控**角色，需要同时掌握：

- 业务背景、业务流程
- 开发框架与技术栈（来自 `config.md`）
- 之前做了什么、本轮要做什么
- 如何把 MRD 拆解为 PRD、架构、概要设计、changelog 等产物
- 文档规范、代码规范、测试规范（与命令模板一致）

通过 `/init supervisor` 基于 MRD 生成或更新总控；未指定版本时，其它命令默认引用**最新总控**。

### 版本化文档与 readme：累加的整体认知

各类文档（MRD、supervisor、PRD、design、changelog 等）按 **`v1`、`v2`…** 版本管理。每个 `docs` 一级目录还有 **`readme.md`**，沉淀跨版本的摘要知识。

AI 对「业务和系统」的理解，来自**当前版本文档 + 目录 readme + memory**，并随迭代持续累加，而不是每次从零对话。

### Integration 映射：业务知识与系统知识的对应

`docs/integration/{version}/frontend-backend-mapping-table.md`（及目录 readme）描述：

- 前端页面、JS/组件
- API 调用、后端接口、服务类
- 数据表

针对**每个功能点**维护这层映射，是高质量代码生成的前提：改后端时会想到前端，改 A 功能时会评估对 B 的影响。`/code all` 与 `/test verify` 都会参照该映射。

### 文档校验与生命周期：verify、renew、rollback

文档**生成之后**才能判断是否贴合需求，因此需要：

| 能力 | 命令 | 说明 |
| --- | --- | --- |
| 校验 | `/doc verify` | 按总控与 Story 检查 PRD/设计/changelog 等，输出 `docs/fix/.../fix-auto-*.md` |
| 重新生成 | `/doc renew` | 对低质量片段先打 `backup` 标记再生成 `update` 内容 |
| 回滚 | `sdd rollback` / `/doc rollback` | 规则化恢复 backup、删除 update（勿手工改 marker） |

### 代码与测试

- **代码**：`/code all`（功能+测试）、`/code all func only`、`/code all test only`；修复用 `/code fix`。
- **测试执行**：`/test all` — 单测通过后起服务，跑真实接口 E2E。
- **测试校验**：`/test verify` — 确认 MRD 功能点有前后端用例；表变更有用例覆盖；E2E 覆盖真实接口且符合 integration 映射与页面交互。

### Memory：纠正过的不再犯，确认过的严格执行

`config.md` 中 `memory: true` 时：

| 目录 | 作用 |
| --- | --- |
| `memory/confirm/` | 你已确认的规则与方案 |
| `memory/reclaim/` | 你澄清或纠正过的内容 |
| `memory/history/` | 指令与响应记录（团队可追溯） |

每次执行斜杠命令前会加载 confirm/reclaim，减少重复沟通与重复错误。

### Fix：复杂场景下的「修 bug / 优化」

AI 在复杂场景下很难一次满分。`docs/fix/{version}/` 记录校验或人工发现的问题与方案，类比上线后的 bugfix：

- `/doc fix` — 按 fix 文档修文档
- `/code fix` — 按 fix 或最近文档变更修代码

可基于 fix **重跑**需求→文档→代码→测试的局部闭环。

### Init 与 Config

| 能力 | 入口 | 说明 |
| --- | --- | --- |
| **init** | `sdd init` | 按工程名/路径创建 `docs`、`memory` 等；检测 Cursor/Claude 并生成 `sdd-*.md` 斜杠命令（AI IDE 的「自我感知」） |
| **config** | `sdd config` | 配置 `username`、`memory`、`debug`、`backendTech`、`frontendTech` |

### AI 工具检测（`sdd init`）

未传 `--tools` 时，在 **projectRoot** 下自动判断：

1. 若存在 `.cursor` / `.claude` 目录 → 按目录确定（**不再**查进程）
2. 否则按系统进程关键词检测 Cursor / Claude Code
3. 仍未命中 → 默认 `cursor`，并提示可用 `sdd init --tools claude` 等覆盖

| `--tools` | 生成位置 |
| --- | --- |
| `cursor` | `.cursor/commands/sdd-*.md` |
| `claude` | `.claude/commands/sdd-*.md` |
| `cursor,claude` / `all` | 多套同时生成 |

实现见 `src/core/shared/resolve-init-tools.ts`。

### 文档版本链与目录职责

```text
MRD → Supervisor（总控）→ PRD → Architecture → Design → Changelog → Code → Test
                              ↘ Fix（问题与修复方案）↗
```

```mermaid
flowchart LR
  MRD[MRD]
  SUP[Supervisor]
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

| 层级 | 目录 | 作用 |
| --- | --- | --- |
| MRD | `docs/iterations/{version}/` | 业务需求源头、Story list |
| Supervisor | `docs/supervisor/{version}/` | 总控：背景、流程、规范、功能点拆分 |
| PRD | `docs/prd/{version}/` | 按 Story 的产品需求 |
| Architecture | `docs/architecture/{version}/` | 架构说明与升级建议 |
| Design | `docs/design/{version}/` | 概要设计（接口/表概要） |
| Changelog | `docs/changelog/{version}/` | 功能点级变更与接口协议 |
| Fix | `docs/fix/{version}/` | 校验/修复记录与方案 |
| Integration | `docs/integration/{version}/` | 前后端页面、API、表映射 |

### 斜杠命令一览

| 斜杠别名 | 说明 |
| --- | --- |
| `/init supervisor` | 确认技术栈、生成总控 |
| `/doc generate` | 生成 PRD → 架构 → 设计 → changelog |
| `/doc verify` | 文档校验，输出 fix 建议 |
| `/doc fix` | 按 fix 修复文档 |
| `/doc renew` | 带标记重新生成文档片段 |
| `/doc rollback` | 回滚 renew（亦可 `sdd rollback`） |
| `/code all` | 功能代码 + 单测 + E2E |
| `/code all func only` | 仅功能代码 |
| `/code all test only` | 仅测试代码 |
| `/code fix` | 修复代码 |
| `/test all` | 执行测试 |
| `/test verify` | 校验测试覆盖 |

更新模板后执行 `sdd init .` 可刷新命令文件。

### 适用场景

| 维度 | 说明 |
| --- | --- |
| 工程形态 | 前后端分离单体（`src/` + `frontend/`） |
| 典型用途 | 内部系统、测试平台、AI 评测平台等 |
| AI 工具 | Cursor、Claude Code 等（`sdd init` 生成命令） |

### 本仓库结构

```text
sdd/
├── bin/sdd.js
├── src/cli/              # config、init、rollback、test
├── src/core/
│   ├── init.ts
│   ├── shared/resolve-init-tools.ts
│   ├── templates/commands.ts
│   └── command-generation/   # cursor / claude adapter
├── schemas/sdd-doc-driven/
├── mrd.md
└── design.md
```

---

## 开发

```bash
npm install
npm run build
npm run typecheck
npm test
node bin/sdd.js --help
```


