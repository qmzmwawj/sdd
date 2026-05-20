# SDD 开源工程详细设计方案

## 1. 文档信息

| 项目 | 内容 |
| --- | --- |
| 文档名称 | SDD 开源工程详细设计方案 |
| 创建日期 | 2026-05-18 |
| 输入文档 | `sdd/mrd.md` |
| OpenSpec 参考版本 | `@fission-ai/openspec@1.3.1` |
| 技术选型 | 与 OpenSpec 保持一致：TypeScript + Node.js CLI |

## 2. 技术选型

### 2.1 运行时与语言

参照 OpenSpec `package.json`：

- 语言：TypeScript
- 运行时：Node.js `>=20.19.0`
- 模块系统：ESM，`"type": "module"`
- 包管理：优先使用 pnpm，兼容 npm/yarn/bun
- CLI 入口：`bin/sdd.js`
- 构建方式：TypeScript 编译到 `dist`

核心依赖参照 OpenSpec：

- `commander`：CLI 命令注册。
- `zod`：配置、schema、命令参数运行时校验。
- `yaml`：读取和写入结构化配置。
- `fast-glob`：扫描 docs、memory、命令模板、文档产物。
- `@inquirer/prompts`：交互式确认和选择。
- `chalk`：终端输出着色。
- `ora`：长流程执行进度。
- `vitest`：单元测试。
- `eslint` + `typescript-eslint`：代码规范。

### 2.2 包结构

OpenSpec 的核心结构是 `src/cli`、`src/core`、`src/commands`、`src/core/templates`、`src/core/command-generation`。SDD 开源工程沿用该结构：

```text
sdd-open/
├── bin/
│   └── sdd.js
├── schemas/
│   └── sdd-doc-driven/
│       ├── schema.yaml
│       └── templates/
├── src/
│   ├── cli/
│   │   └── index.ts
│   ├── commands/
│   │   ├── config.ts
│   │   ├── init.ts
│   │   ├── doc.ts
│   │   ├── code.ts
│   │   └── test.ts
│   ├── core/
│   │   ├── config.ts
│   │   ├── init.ts
│   │   ├── project-config.ts
│   │   ├── command-generation/
│   │   ├── artifact-graph/
│   │   ├── templates/
│   │   ├── validation/
│   │   ├── memory/
│   │   ├── docs/
│   │   ├── codegen/
│   │   └── test-runner/
│   ├── utils/
│   │   ├── file-system.ts
│   │   ├── version.ts
│   │   └── markdown.ts
│   └── index.ts
├── package.json
└── README.md
```

## 3. OpenSpec 核心设计参考

### 3.1 CLI 注册机制

参照 OpenSpec 功能点：`openspec init`、`openspec status`、`openspec instructions`、`openspec validate`、`openspec archive`。

参照源码：

- `src/cli/index.ts`
- `src/commands/workflow/status.ts`
- `src/commands/config.ts`

OpenSpec 使用 `commander` 统一注册 CLI，并在命令执行前后挂载全局 hook，用于处理全局参数和 telemetry：

```ts
const program = new Command();

program
  .name('openspec')
  .description('AI-native system for spec-driven development')
  .version(version);

program.hook('preAction', async (thisCommand, actionCommand) => {
  const commandPath = getCommandPath(actionCommand);
  await trackCommand(commandPath, version);
});

program
  .command('init [path]')
  .description('Initialize OpenSpec in your project')
  .action(async (targetPath = '.', options) => {
    const { InitCommand } = await import('../core/init.js');
    await new InitCommand(options).execute(targetPath);
  });
```

SDD 设计：

- CLI 名称：`sdd`
- slash command 生成前缀：默认 `/sdd:*`
- 顶层 CLI 命令用于本地初始化和更新：`sdd init`、`sdd update`、`sdd validate`、`sdd status`
- AI 工具中的 slash command 负责执行 SDD 工作流：`/config`、`/init proj`、`/init supervisor`、`/doc generate` 等

### 3.2 工程初始化机制

参照 OpenSpec 功能点：`openspec init`

参照源码：

- `src/core/init.ts`
- `src/utils/file-system.ts`
- `src/core/config.ts`

OpenSpec 初始化时创建 `openspec/specs`、`openspec/changes`、`openspec/changes/archive`：

```ts
private async createDirectoryStructure(openspecPath: string, extendMode: boolean): Promise<void> {
  const directories = [
    openspecPath,
    path.join(openspecPath, 'specs'),
    path.join(openspecPath, 'changes'),
    path.join(openspecPath, 'changes', 'archive'),
  ];

  for (const dir of directories) {
    await FileSystemUtils.createDirectory(dir);
  }
}
```

SDD 设计：

- `/init proj` 复用该初始化模式，但目录从 OpenSpec 三段式扩展为 v3 总控定义的 `docs` 分层目录。
- 初始化需要同时创建 `config.md`、`memory` 子目录和技术栈工程骨架。
- `extendMode` 逻辑保留：如果目标工程已有 SDD 目录，仅补齐缺失目录，不覆盖用户已有文档。

### 3.3 多工具命令生成机制

参照 OpenSpec 功能点：为 Cursor、Claude、Codex 等工具生成 slash commands 和 skills。

参照源码：

- `src/core/command-generation/registry.ts`
- `src/core/command-generation/generator.ts`
- `src/core/command-generation/adapters/cursor.ts`
- `src/core/config.ts`

OpenSpec 通过 adapter 把工具无关的命令内容转换为不同 AI 工具的命令文件：

```ts
export function generateCommand(
  content: CommandContent,
  adapter: ToolCommandAdapter
): GeneratedCommand {
  return {
    path: adapter.getFilePath(content.id),
    fileContent: adapter.formatFile(content),
  };
}
```

Cursor 适配器生成 `.cursor/commands/opsx-${commandId}.md`：

```ts
export const cursorAdapter: ToolCommandAdapter = {
  toolId: 'cursor',

  getFilePath(commandId: string): string {
    return path.join('.cursor', 'commands', `opsx-${commandId}.md`);
  },

  formatFile(content: CommandContent): string {
    return `---
name: /opsx-${content.id}
id: opsx-${content.id}
category: ${escapeYamlValue(content.category)}
description: ${escapeYamlValue(content.description)}
---

${content.body}
`;
  },
};
```

SDD 设计：

- 复用 adapter registry 模式，生成不同工具下的 SDD 命令。
- Cursor 命令路径：`.cursor/commands/sdd-${commandId}.md`
- 命令名称：`/sdd-${commandId}`，同时在命令内容中支持用户输入 MRD 约定中的自然命令别名，例如 `/doc generate`。
- 第一阶段支持 Cursor、Claude Code、Codex；后续沿用 OpenSpec adapter 扩展更多工具。

### 3.4 Artifact Graph 与命令指令加载

参照 OpenSpec 功能点：`/opsx:propose`、`openspec status`、`openspec instructions`

参照源码：

- `src/core/artifact-graph/instruction-loader.ts`
- `schemas/spec-driven/schema.yaml`
- `src/core/templates/workflows/propose.ts`

OpenSpec 用 schema 定义 artifact 依赖关系：

```yaml
name: spec-driven
artifacts:
  - id: proposal
    generates: proposal.md
    requires: []
  - id: specs
    generates: "specs/**/*.md"
    requires:
      - proposal
  - id: design
    generates: design.md
    requires:
      - proposal
  - id: tasks
    generates: tasks.md
    requires:
      - specs
      - design
apply:
  requires: [tasks]
```

OpenSpec 指令加载会把 schema、模板、上下文、规则和依赖文件组合成 artifact instructions：

```ts
export function generateInstructions(
  context: ChangeContext,
  artifactId: string,
  projectRoot?: string
): ArtifactInstructions {
  const artifact = context.graph.getArtifact(artifactId);
  const templateContent = loadTemplate(context.schemaName, artifact.template, context.projectRoot);
  const dependencies = getDependencyInfo(artifact, context.graph, context.completed);
  const projectConfig = readProjectConfig(effectiveProjectRoot);

  return {
    artifactId: artifact.id,
    outputPath: artifact.generates,
    resolvedOutputPath: path.join(context.changeDir, artifact.generates),
    instruction: artifact.instruction,
    context: projectConfig?.context,
    rules: projectConfig?.rules?.[artifactId],
    template: templateContent,
    dependencies,
  };
}
```

SDD 设计：

- 新增 schema：`schemas/sdd-doc-driven/schema.yaml`
- 将 MRD 中的 SDD 文档链路抽象为 artifacts：
  - `mrd`
  - `supervisor`
  - `prd`
  - `architecture`
  - `design`
  - `changelog`
  - `integration`
  - `code`
  - `unit-test`
  - `e2e-test`
- 不直接照搬 OpenSpec 的 `proposal/specs/design/tasks`，而是复用它的 artifact graph、status、instructions 机制。

SDD schema 设计：

```yaml
name: sdd-doc-driven
version: 1
description: SDD workflow - MRD → supervisor → prd → architecture → design → changelog → code → test
artifacts:
  - id: supervisor
    generates: "docs/supervisor/{version}/prompt_{version}.md"
    template: supervisor.md
    requires: []
  - id: prd
    generates: "docs/prd/{version}/**/*.md"
    template: prd.md
    requires: [supervisor]
  - id: architecture
    generates: "docs/architecture/{version}/**/*.md"
    template: architecture.md
    requires: [prd]
  - id: design
    generates: "docs/design/{version}/**/*.md"
    template: design.md
    requires: [architecture]
  - id: changelog
    generates: "docs/changelog/{version}/**/*.md"
    template: changelog.md
    requires: [design]
  - id: code
    generates: "src/**/*"
    template: code.md
    requires: [changelog]
  - id: test
    generates: "**/*.{test,spec}.*"
    template: test.md
    requires: [code]
apply:
  requires: [changelog]
```

## 4. 功能点详细设计

### 4.1 开源工程形态

MRD 功能点：将本工程 SDD 模式抽象为开源工程，产品形态参照 OpenSpec，提示词逻辑参照 v3 总控文档。

参照 OpenSpec 功能点：

- `openspec init`
- `openspec update`
- 多工具 slash command/skill 生成
- `openspec/config.yaml`
- `schemas/spec-driven/schema.yaml`

参照核心代码：

- `src/cli/index.ts`：注册 CLI。
- `src/core/init.ts`：初始化目录、配置、工具命令。
- `src/core/command-generation/registry.ts`：工具适配器注册。
- `src/core/project-config.ts`：项目配置读取和校验。

详细设计：

1. `sdd init` 初始化当前项目的 SDD 能力，不直接生成业务文档。
2. `/init proj` 是 AI 命令层的工程初始化，负责创建完整 `docs`、`memory` 和业务工程骨架。
3. `sdd update` 刷新 AI 工具命令和模板，类似 OpenSpec 更新 agent instructions。
4. `schemas/sdd-doc-driven/schema.yaml` 是 SDD 文档链路的元数据定义。
5. 模板目录提供 supervisor、prd、architecture、design、changelog、fix、integration、code、test 的默认模板。

核心模块：

```ts
export class SddInitCommand {
  async execute(targetPath: string): Promise<void> {
    const projectPath = path.resolve(targetPath);
    await this.createSddStructure(projectPath);
    await this.createDefaultConfig(projectPath);
    await this.generateSkillsAndCommands(projectPath);
  }
}
```

### 4.2 `/config`

MRD 功能点：配置用户名、记忆、debug、统计能力。

参照 OpenSpec 功能点：

- `openspec config`
- `openspec/config.yaml`
- project config 的 `schema/context/rules`
- CLI preAction/postAction telemetry hook

参照核心代码：

- `src/commands/config.ts`
- `src/core/project-config.ts`
- `src/core/config.ts`
- `src/telemetry/index.ts`

OpenSpec 配置校验使用 Zod：

```ts
export const ProjectConfigSchema = z.object({
  schema: z.string().min(1),
  context: z.string().optional(),
  rules: z.record(z.string(), z.array(z.string())).optional(),
});
```

SDD 详细设计：

- MRD 要求配置文件为根目录 `config.md`，为兼容机器读取，设计为 Markdown + YAML frontmatter。
- frontmatter 存放结构化配置，正文存放用户可读说明。
- 读取逻辑优先解析 frontmatter；如果不存在，则尝试解析 Markdown 表格；解析失败时按默认值重建。

配置结构：

```ts
export const SddConfigSchema = z.object({
  username: z.string().default('AI'),
  memory: z.boolean().default(false),
  debug: z.boolean().default(true),
  schema: z.string().default('sdd-doc-driven'),
});
```

`config.md` 示例：

```md
---
username: AI
memory: false
debug: true
schema: sdd-doc-driven
---

# SDD Config
```

命令执行流程：

1. 解析 `/config --username xxx --memory true --debug false`。
2. 读取现有 `config.md`。
3. 合并用户指定参数和默认值。
4. 通过 `SddConfigSchema.safeParse` 校验。
5. 写回 `config.md`。
6. 确保 `memory/history`、`memory/confirm`、`memory/reclaim` 存在。

核心模块：

```ts
export async function runConfigCommand(args: ConfigArgs): Promise<void> {
  const current = await readSddConfig(process.cwd());
  const next = SddConfigSchema.parse({ ...current, ...args });
  await writeSddConfig(process.cwd(), next);
  await ensureMemoryDirs(process.cwd());
}
```

### 4.3 `/init proj`

MRD 功能点：初始化 SDD 工程、docs 目录、默认 v1、readme、后端/前端技术栈。

参照 OpenSpec 功能点：

- `openspec init [path]`
- `InitCommand.createDirectoryStructure`
- `FileSystemUtils.createDirectory`
- 工具检测与命令生成

参照核心代码：

- `src/core/init.ts`
- `src/utils/file-system.ts`
- `src/core/shared/tool-detection.ts`
- `src/core/command-generation/generator.ts`

详细设计：

1. 校验目标路径是否存在，不存在时创建。
2. 如果没有 `config.md` 和 `memory`，先执行默认 `/config` 初始化。
3. 创建 `docs` 下 v3 总控要求的一级目录。
4. 每个文档一级目录创建 `readme.md`。
5. 除 `common` 外，版本化目录默认创建 `v1`。
6. 初始化后端 `src` 和前端 `frontend`。
7. 检查本地基础环境：
   - Node.js 是否满足版本。
   - 如果使用默认 Java 技术栈，检查 Java、Maven。
   - 如果前端使用 Vue，检查 npm/pnpm。
8. 缺失环境时只输出安装方案，不擅自安装。

目录创建设计：

```ts
const DOC_DIRS = [
  'architecture',
  'changelog',
  'common',
  'design',
  'fix',
  'integration',
  'iterations',
  'prd',
  'supervisor',
];

async function createDocsStructure(root: string): Promise<void> {
  for (const name of DOC_DIRS) {
    await FileSystemUtils.createDirectory(path.join(root, 'docs', name));
    await FileSystemUtils.writeFile(
      path.join(root, 'docs', name, 'readme.md'),
      buildDefaultReadme(name)
    );
    if (name !== 'common') {
      await FileSystemUtils.createDirectory(path.join(root, 'docs', name, 'v1'));
    }
  }
}
```

### 4.4 `/init supervisor`

MRD 功能点：基于版本信息和 MRD 生成总控文档；MRD 无 Story 时通过对话拆分并回写。

参照 OpenSpec 功能点：

- `/opsx:propose`
- `openspec new change`
- `openspec status --json`
- `openspec instructions --json`
- artifact 依赖顺序生成

参照核心代码：

- `src/core/templates/workflows/propose.ts`
- `src/commands/workflow/new-change.ts`
- `src/core/artifact-graph/instruction-loader.ts`
- `schemas/spec-driven/schema.yaml`

OpenSpec `/opsx:propose` 的关键逻辑：

```ts
// 1. 创建 change 目录
openspec new change "<change-name>"

// 2. 获取 artifact 构建顺序
openspec status --change "<change-name>" --json

// 3. 对每个 ready artifact 获取 instructions
openspec instructions <artifact-id> --change "<change-name>" --json
```

SDD 详细设计：

1. 解析输入版本和 MRD 路径。
2. 如果未指定版本：
   - 扫描 `docs/supervisor` 下历史版本。
   - 存在历史版本时生成下一版本。
   - 不存在时默认为 `v1`。
3. 读取 MRD。
4. 检测 MRD 是否包含 Story list：
   - 有 Story：解析 Story 编号、名称、描述、依赖。
   - 无 Story：通过交互问题拆解 Story，并写回 MRD。
5. 生成 `docs/supervisor/{version}/prompt_{version}.md`。
6. 总控内容必须包含 v3 总控要求的章节。
7. 写入前展示摘要并等待用户确认。

核心模块：

```ts
export async function initSupervisor(input: InitSupervisorInput): Promise<void> {
  const version = await resolveTargetVersion(input.version);
  const mrd = await readMarkdown(input.mrdPath);
  const storyList = hasStoryList(mrd)
    ? parseStoryList(mrd)
    : await askAndPersistStoryList(input.mrdPath, mrd);

  const supervisor = renderSupervisor({
    version,
    mrd,
    storyList,
    template: await loadTemplate('supervisor.md'),
  });

  await confirmBeforeWrite(supervisor.summary);
  await writeSupervisor(version, supervisor.content);
}
```

### 4.5 `/doc generate`

MRD 功能点：按总控生成 PRD、Architecture、Design、Changelog。

参照 OpenSpec 功能点：

- artifact graph 依赖控制。
- `openspec instructions` 提供每个 artifact 的模板、依赖、规则。
- `/opsx:propose` 按依赖顺序生成全部 artifacts。

参照核心代码：

- `schemas/spec-driven/schema.yaml`
- `src/core/artifact-graph/graph.ts`
- `src/core/artifact-graph/instruction-loader.ts`
- `src/core/templates/workflows/propose.ts`

详细设计：

1. 解析总控版本，默认取最新版本。
2. 读取总控、MRD、同目录 `readme.md`。
3. 构建文档生成上下文：
   - Story list
   - Story 依赖关系
   - 文档生成规范
   - 历史 confirm/reclaim 摘要
4. 按顺序生成：
   - PRD：每个 Story 的需求点说明，包含前端交互和系统功能改造。
   - Architecture：非必要不升级架构，涉及性能/存储等关键升级时给建议。
   - Design：概要设计，不写接口实现细节。
   - Changelog：每个功能点一个 changelog，包含前端、接口、数据表变更。
5. 每个文档写入前确认。
6. 每个一级目录变更后提示是否更新 `readme.md`。

核心模块：

```ts
const DOC_BUILD_ORDER = ['prd', 'architecture', 'design', 'changelog'] as const;

export async function generateDocs(ctx: DocGenerateContext): Promise<void> {
  for (const artifactId of DOC_BUILD_ORDER) {
    const instructions = await loadSddArtifactInstructions(ctx, artifactId);
    const content = await renderArtifact(instructions);
    await confirmBeforeWrite(buildDocSummary(artifactId, content));
    await writeArtifactOutput(instructions.resolvedOutputPath, content);
    await offerReadmeUpdate(artifactId, content);
  }
}
```

### 4.6 `/doc verify`

MRD 功能点：校验文档质量，输出 fix 文档。

参照 OpenSpec 功能点：

- `openspec validate`
- `/opsx:verify`
- Validator 对 spec/change 的结构化校验。

参照核心代码：

- `src/core/validation/validator.ts`
- `src/core/templates/workflows/verify-change.ts`
- `src/commands/validate.ts`

OpenSpec 校验模式：

```ts
const result = SpecSchema.safeParse(spec);
if (!result.success) {
  issues.push(...this.convertZodErrors(result.error));
}
issues.push(...this.applySpecRules(spec, content));
```

SDD 详细设计：

1. 读取指定版本总控，默认最新。
2. 解析 Story list 和依赖关系。
3. 如果指定 Story，只校验该 Story 及其依赖链；否则按依赖顺序校验全部 Story。
4. 校验维度：
   - PRD 是否按 Story 拆分。
   - Architecture 是否说明是否需要架构升级。
   - Design 是否包含前端交互、接口、数据表概要，且不包含实现细节。
   - Changelog 是否包含前端页面、接口协议、核心逻辑、数据表变更。
   - 文档是否包含修订记录。
   - 是否遵循 MRD 中指定的新建/复用接口和数据表约束。
5. 输出 `docs/fix/{version}/fix-auto-{username}-{date}.md`。

核心模块：

```ts
export class SddDocValidator {
  async validateStory(ctx: VerifyContext, story: Story): Promise<VerifyIssue[]> {
    return [
      ...await this.validatePrd(ctx, story),
      ...await this.validateArchitecture(ctx, story),
      ...await this.validateDesign(ctx, story),
      ...await this.validateChangelog(ctx, story),
    ];
  }
}
```

fix 输出格式：

```md
# fix-auto-AI-20260518

## Story 1

- 功能点：xxx
- 不满足的条款：设计文档缺少数据表概要说明
- 优化方案：在 `docs/design/vX/...` 中补充数据表复用/新增说明
```

### 4.7 `/doc fix`

MRD 功能点：根据 fix 文档修复已有文档，不生成新文档。

参照 OpenSpec 功能点：

- `/opsx:apply` 按任务逐项处理并更新 task checkbox。
- `/opsx:feedback` 作为用户反馈入口。
- artifact 更新允许在执行中回写文档。

参照核心代码：

- `src/core/templates/workflows/apply-change.ts`
- `src/core/templates/workflows/feedback.ts`
- `src/utils/file-system.ts`

详细设计：

1. 校验必须提供 fix 文档。
2. 读取 fix 文档并解析问题项。
3. 按 v3 总控要求修复顺序执行：
   - 需求文档
   - 设计文档
   - changelog 文档
4. 先生成整体变更方案到 `docs/changelog/{version}/changelog.md`。
5. 用户确认后修改具体功能点 changelog。
6. 每项修复完成后更新 fix 处理状态。

核心模块：

```ts
export async function fixDocs(input: DocFixInput): Promise<void> {
  const fixPlan = await parseFixDocument(input.fixPath);
  const changePlan = buildChangePlan(fixPlan);
  await writeVersionChangelogPlan(input.version, changePlan);
  await confirmBeforeWrite(changePlan.summary);

  for (const item of fixPlan.items) {
    await applyFixItem(item);
  }
}
```

### 4.8 `/doc renew`

MRD 功能点：基于 MRD 或 Story 重新生成文档，修改前备份，修改后保留 update 标记。

参照 OpenSpec 功能点：

- `FileSystemUtils.updateFileWithMarkers`
- OpenSpec marker block 更新能力。

参照核心代码：

- `src/utils/file-system.ts`

OpenSpec marker 更新：

```ts
static async updateFileWithMarkers(
  filePath: string,
  content: string,
  startMarker: string,
  endMarker: string
): Promise<void> {
  // 找到 marker 后替换 marker 中间内容；
  // 没有 marker 时在文件顶部插入 marker block。
}
```

SDD 详细设计：

1. 执行前解析更新范围：
   - 只指定 MRD：更新总控和所有 Story 相关文档。
   - 指定 MRD + Story：更新总控中的该 Story 以及该 Story 相关文档。
2. 每个待修改区块先插入，标记只包裹具体要变更的原内容，不包裹整段、整个章节或整篇文档：
   - `===#N backup start ===`
   - `===backup end===`
3. 新生成内容插入，标记只包裹与 backup 对应的新增或替换内容，不包含未变化内容：
   - `===#N update start ===`
   - `===update end===`
4. backup/update 的 N 必须一一对应。
5. 执行前展示更新范围和方案，用户确认后执行。

核心模块：

```ts
export async function renewBlock(filePath: string, target: MarkdownRange, nextContent: string): Promise<void> {
  const content = await FileSystemUtils.readFile(filePath);
  const backupId = nextBackupId(content);
  const replaced = replaceRangeWithBackupAndUpdate(content, target, backupId, nextContent);
  await FileSystemUtils.writeFile(filePath, replaced);
}
```

### 4.9 `/doc rollback`

MRD 功能点：按规则回滚 renew 标记；指定文档时回滚该文档最新 renew，未指定 Story 时处理所有包含 renew 标记的文档。

参照 OpenSpec 功能点：

- `removeMarkerBlock`
- marker block 移除。

参照核心代码：

- `src/utils/file-system.ts`

OpenSpec marker 移除逻辑：

```ts
export function removeMarkerBlock(
  content: string,
  startMarker: string,
  endMarker: string
): string {
  const startIndex = findMarkerIndex(content, startMarker);
  const endIndex = findMarkerIndex(content, endMarker, startIndex + startMarker.length);
  // 删除 marker block 并清理多余空行
}
```

SDD 详细设计：

1. 查找最新编号的 backup/update 区块。
2. 通过规则方法执行文件操作；指定文档时优先调用 `rollbackLatestRenewInFile(filePath)` 或 CLI `sdd docs rollback <file>`，未指定 Story 或具体文档时调用 `rollbackRenewMarkersInDocs({ projectRoot })` 或 CLI `sdd docs rollback`，不要让模型直接手工改写 marker 内容。
3. 删除对应 update 区块。
4. 将 backup 区块内容恢复到原位置，并移除 backup 标记。
5. 如果指定 Story，只处理该 Story 相关文档。
6. 如果未指定 Story，处理所有包含 renew 标记的文档，而不是只处理最新文档。
7. 单个文档内只回滚最新编号的 backup/update 成对标记；更早版本提示使用 Git。

核心模块：

```ts
export async function rollbackLatestRenew(filePath: string): Promise<void> {
  const content = await FileSystemUtils.readFile(filePath);
  const latest = findLatestBackupUpdatePair(content);
  const restored = restoreBackupAndRemoveUpdate(content, latest);
  await FileSystemUtils.writeFile(filePath, restored);
}
```

### 4.10 `/code all`

MRD 功能点：基于文档和 integration 生成业务代码、测试代码和 SQL 变更建议。

参照 OpenSpec 功能点：

- `/opsx:apply`
- tasks checklist 驱动实现。
- 读取 contextFiles 后逐项执行。

参照核心代码：

- `src/core/templates/workflows/apply-change.ts`
- `src/core/artifact-graph/instruction-loader.ts`

OpenSpec apply 核心逻辑：

```text
1. openspec status --change "<change>" --json
2. openspec instructions apply --change "<change>" --json
3. 读取 contextFiles
4. 遍历 pending tasks
5. 每完成一项，将 - [ ] 改为 - [x]
```

SDD 详细设计：

1. 解析总控版本和 Story 序号。
2. 读取上下文：
   - 需求文档
   - 设计文档
   - readme
   - 功能点 changelog
   - integration 映射
   - confirm/reclaim 摘要
3. 根据 Story 依赖关系先生成被依赖功能。
4. 每个 Story 生成顺序：
   - 服务端代码
   - 前端接口/页面
   - 数据表变更建议
   - 单测
   - E2E
5. 更新功能点 changelog。
6. 更新版本 `changelog.md`。
7. 更新 `docs/integration/{version}/frontend-backend-mapping-table.md` 和 integration readme。

核心模块：

```ts
export async function generateAllCode(input: CodeAllInput): Promise<void> {
  const ctx = await loadCodeContext(input);
  const stories = await resolveStoriesByDependency(ctx, input.storyNo);

  for (const story of stories) {
    await generateBackendCode(ctx, story);
    await generateFrontendCode(ctx, story);
    await generateSqlChange(ctx, story);
    await generateUnitTests(ctx, story);
    await generateE2eTests(ctx, story);
    await updateTraceDocs(ctx, story);
  }
}
```

### 4.11 `/code all func only`

MRD 功能点：只生成功能代码，不生成测试代码。

参照 OpenSpec 功能点：

- `/opsx:apply` 的 task 子集执行。
- status/instructions 提供上下文，具体执行由 command prompt 约束。

参照核心代码：

- `src/core/templates/workflows/apply-change.ts`

详细设计：

1. 与 `/code all` 共享上下文加载和 Story 依赖解析。
2. 执行项仅包含：
   - 服务端代码
   - 前端接口/页面
   - 数据表变更建议
3. 不生成单测和 E2E。
4. 仍更新功能点 changelog、版本 `changelog.md`、integration 映射。
5. 输出中明确说明测试未生成。

核心模块：

```ts
export async function generateFunctionOnly(input: CodeInput): Promise<void> {
  await generateCodeByMode(input, {
    backend: true,
    frontend: true,
    sql: true,
    unitTest: false,
    e2eTest: false,
  });
}
```

### 4.12 `/code all test only`

MRD 功能点：只生成测试代码。

参照 OpenSpec 功能点：

- `/opsx:verify` 的 scenario coverage 思路。
- `/opsx:apply` 的 contextFiles 读取方式。

参照核心代码：

- `src/core/templates/workflows/verify-change.ts`
- `src/core/templates/workflows/apply-change.ts`

详细设计：

1. 读取需求、设计、changelog、integration、已有代码。
2. 不修改功能代码。
3. 生成：
   - 后端单测
   - 前端 mock 单测
   - 使用真实接口的 E2E
4. 如果发现必须修改功能代码才能测试通过，先暂停并提示用户确认。
5. 输出测试覆盖关系，说明每个测试对应的 Story/验收点/接口。

核心模块：

```ts
export async function generateTestOnly(input: CodeInput): Promise<void> {
  const ctx = await loadCodeContext(input);
  const stories = await resolveStoriesByDependency(ctx, input.storyNo);
  for (const story of stories) {
    await generateUnitTests(ctx, story);
    await generateE2eTests(ctx, story);
  }
}
```

### 4.13 `/test all`

MRD 功能点：执行单测、启动服务、执行真实接口 E2E，并根据结果修复。

参照 OpenSpec 功能点：

- `/opsx:verify` 的完整性、正确性、协调性检查。
- `validate` 的结构化报告输出。

参照核心代码：

- `src/core/templates/workflows/verify-change.ts`
- `src/core/validation/validator.ts`

详细设计：

1. 解析 Story 序号，未指定时执行所有 Story。
2. 先执行前后端单元测试。
3. 单测失败时，允许在当前 Story 范围内自动修复。
4. 单测全部通过后启动前后端服务。
5. 如涉及 SQL 变更，提示用户先执行 SQL，并等待确认。
6. 执行真实接口 E2E。
7. 对比 E2E 与 mock 单测差异。
8. 输出测试报告：
   - 通过数/失败数
   - 失败原因
   - 关联 Story
   - 修复计划

核心模块：

```ts
export async function runAllTests(input: TestAllInput): Promise<TestReport> {
  const unit = await runUnitTests(input);
  if (!unit.success) {
    await autoFixUnitFailures(unit);
  }

  await ensureServicesStarted(input);
  await waitForSqlConfirmationIfNeeded(input);

  const e2e = await runE2eTests(input);
  return buildTestReport(unit, e2e);
}
```

## 5. 全局上下文设计

MRD 功能点：所有命令执行前、执行中、执行后加载配置上下文。

参照 OpenSpec 功能点：

- CLI `preAction` 和 `postAction`
- project config `context/rules` 注入 instructions
- telemetry command tracking

参照核心代码：

- `src/cli/index.ts`
- `src/core/project-config.ts`
- `src/core/artifact-graph/instruction-loader.ts`

详细设计：

1. 所有命令入口统一包裹 `withSddContext`。
2. `withSddContext` 负责：
   - 读取 `config.md`。
   - 缺失时初始化默认配置。
   - 读取 memory 摘要。
   - 根据 debug 控制过程输出；`debug=false` 时，文档或代码生成过程只输出关键结果、必要确认点和必要错误，忽略推理过程、探索过程、草稿方案和其它非关键信息。
   - 命令完成后记录历史。

核心模块：

```ts
export async function withSddContext<T>(
  commandName: string,
  input: unknown,
  fn: (ctx: SddRuntimeContext) => Promise<T>
): Promise<T> {
  const config = await ensureAndReadSddConfig(process.cwd());
  const memory = await loadRelevantMemory(process.cwd(), commandName, input);
  const ctx = { config, memory, commandName, input };

  await recordHistoryBefore(ctx);
  const result = await fn(ctx);
  return result;
}
```

## 6. 确认与纠错记忆设计

MRD 功能点：文档或代码生成前读取 `memory/confirm` 和 `memory/reclaim`，避免重复错误。

参照 OpenSpec 功能点：

- `openspec/config.yaml` 中 `context` 注入所有 artifact instructions。
- `rules` 按 artifact 注入约束。
- artifact dependency files 在生成前读取。

参照核心代码：

- `src/core/project-config.ts`
- `src/core/artifact-graph/instruction-loader.ts`

OpenSpec 指令注入方式：

```ts
const configContext = projectConfig?.context?.trim() || undefined;
const rulesForArtifact = projectConfig?.rules?.[artifactId];

return {
  context: configContext,
  rules: rulesForArtifact,
  template: templateContent,
  dependencies,
};
```

SDD 详细设计：

1. `memory/confirm` 表示稳定约束，等价于 OpenSpec `context`。
2. `memory/reclaim` 表示反例和禁忌，等价于 artifact-specific `rules`。
3. 生成前按优先级加载：
   - 当前命令 + 当前版本 + 当前 Story
   - 当前日期
   - 最近 N 天
   - 全局通用规则
4. 最新用户输入优先级最高，可以覆盖历史确认。
5. 新的用户纠正写入 `memory/reclaim`。

核心模块：

```ts
export async function loadRelevantMemory(
  root: string,
  commandName: string,
  input: unknown
): Promise<SddMemoryContext> {
  const confirms = await readMemoryFiles(root, 'confirm');
  const reclaims = await readMemoryFiles(root, 'reclaim');
  return summarizeMemory({ confirms, reclaims, commandName, input });
}
```

## 7. 文档生命周期设计

MRD 功能点：生成、校验、修复、重生成、回滚。

参照 OpenSpec 功能点：

- `proposal/specs/design/tasks` 的 artifact 生成链路。
- `validate` 的结构化校验。
- `archive` 的完成态归档。
- marker block 更新能力。

参照核心代码：

- `schemas/spec-driven/schema.yaml`
- `src/core/validation/validator.ts`
- `src/core/archive.ts`
- `src/utils/file-system.ts`

详细设计：

1. 文档生成以 `SddArtifactGraph` 控制顺序。
2. 文档校验以 `SddDocValidator` 输出结构化 issues。
3. 文档修复以 `FixPlan` 驱动具体文档修改。
4. 文档重生成以 backup/update marker 保留可回滚状态。
5. 文档回滚只恢复最新一组 marker。

核心数据结构：

```ts
export interface SddArtifact {
  id: 'supervisor' | 'prd' | 'architecture' | 'design' | 'changelog' | 'code' | 'test';
  generates: string;
  requires: string[];
  template: string;
  instruction: string;
}

export interface SddVerifyIssue {
  level: 'ERROR' | 'WARNING' | 'INFO';
  storyNo?: string;
  docType: string;
  filePath: string;
  message: string;
  suggestion: string;
}
```

## 8. 代码与测试闭环设计

MRD 功能点：基于 SDD 文档生成代码、测试，并更新 changelog 与 integration。

参照 OpenSpec 功能点：

- `/opsx:apply` 读取 planning artifacts 后逐项实现。
- `/opsx:verify` 校验实现和 artifact 是否一致。
- tasks checkbox 表示实现进度。

参照核心代码：

- `src/core/templates/workflows/apply-change.ts`
- `src/core/templates/workflows/verify-change.ts`
- `src/core/artifact-graph/instruction-loader.ts`

详细设计：

1. SDD 不把实现任务只放在 `tasks.md`，而是从 Story、changelog、integration 生成 `ImplementationPlan`。
2. 每个 Story 形成一组可执行任务：
   - backend
   - frontend
   - sql
   - unit-test
   - e2e-test
   - trace-doc-update
3. 每完成一项，更新内存态和追溯文档。
4. 测试失败时生成修复计划，必要时进入 fix 流程。

核心模块：

```ts
export interface ImplementationTask {
  id: string;
  storyNo: string;
  type: 'backend' | 'frontend' | 'sql' | 'unit-test' | 'e2e-test' | 'trace';
  description: string;
  status: 'pending' | 'done' | 'blocked';
}

export async function buildImplementationPlan(ctx: CodeContext): Promise<ImplementationTask[]> {
  const stories = await resolveStoriesByDependency(ctx);
  return stories.flatMap((story) => buildStoryTasks(ctx, story));
}
```

## 9. 命令模板设计

参照 OpenSpec 功能点：

- `src/core/templates/workflows/propose.ts`
- `src/core/templates/workflows/apply-change.ts`
- `src/core/templates/workflows/verify-change.ts`

SDD 每个 slash command 都生成为独立 markdown 文件，文件内容包含：

1. 命令用途。
2. 输入参数。
3. 执行前上下文加载规则。
4. v3 总控对应章节的执行规则。
5. 输出格式。
6. guardrails。

Cursor 命令文件示例：

```md
---
name: /sdd-doc-generate
id: sdd-doc-generate
category: SDD
description: Generate PRD, architecture, design and changelog documents from supervisor
---

执行 `/doc generate`。

必须先读取 `config.md`、`memory/confirm`、`memory/reclaim`。
必须按 `需求文档 -> 架构文档 -> 设计文档 -> changelog 文档` 顺序生成。
```

## 10. 模块边界

### 10.1 `src/core/config`

职责：

- 定义 SDD 常量。
- 定义支持的 AI 工具。
- 定义默认 schema、默认技术栈。

### 10.2 `src/core/project-config`

职责：

- 读取和写入 `config.md`。
- 校验配置。
- 为 runtime context 提供结构化配置。

### 10.3 `src/core/memory`

职责：

- 通过统一 `recordConversation` API 记录 history、confirm、reclaim。
- response 由命令执行层在最终回复生成后传入；纯 CLI 命令使用实际输出或输出摘要作为 response。
- history 记录中的执行人统一取当前 `config.md` 中的 `username`。
- 按命令、版本、Story 加载相关记忆。
- 输出“已确认规则”和“需避免错误”摘要。

### 10.4 `src/core/docs`

职责：

- 解析 MRD、Story、总控。
- 生成 PRD、Architecture、Design、Changelog。
- 校验和修复文档。
- renew/rollback marker 操作。

### 10.5 `src/core/codegen`

职责：

- 加载代码生成上下文。
- 根据 Story 依赖构建实现计划。
- 驱动后端、前端、SQL、测试生成。
- 更新 changelog 和 integration。

### 10.6 `src/core/test-runner`

职责：

- 执行前后端单元测试。
- 启动服务并执行 E2E。
- 汇总测试报告。
- 生成修复计划。

## 11. 关键验收映射

| MRD 验收点 | OpenSpec 参考 | SDD 设计落点 |
| --- | --- | --- |
| 初始化 SDD 工程 | `openspec init` | `SddInitCommand` + `/init proj` |
| 生成总控 | `/opsx:propose` artifact 生成 | `/init supervisor` |
| 文档生成 | `schema.yaml` artifact graph | `/doc generate` + `sdd-doc-driven` schema |
| 文档校验 | `openspec validate`、`/opsx:verify` | `SddDocValidator` + `/doc verify` |
| 文档修复 | `/opsx:apply` task loop | `/doc fix` |
| 重生成 | `updateFileWithMarkers` | `/doc renew` |
| 回滚 | `removeMarkerBlock` | `/doc rollback` |
| 代码生成 | `/opsx:apply` | `/code all` 系列 |
| 测试执行 | `/opsx:verify` | `/test all` |
| 配置上下文 | `project-config.ts` | `config.md` + `SddRuntimeContext` |
| 确认/纠错记忆 | `context/rules` instruction injection | `memory/confirm` + `memory/reclaim` |

## 12. 风险与处理

1. MRD 要求 `config.md`，OpenSpec 使用 `config.yaml`。设计上保留 `config.md`，但用 YAML frontmatter 保证机器可读。
2. SDD 文档链路比 OpenSpec 更重，不能完全照搬 `proposal/specs/design/tasks`。设计上复用 artifact graph 和 instruction loader，而不是照搬 artifact 名称。
3. 代码生成依赖 AI 工具执行，CLI 不直接内置 LLM。设计上生成命令模板和上下文，让 AI agent 根据命令执行。
4. `memory/reclaim` 修正 MRD 早期拼写错误，初始化时兼容迁移旧的 `memory/relaim` 目录。
5. renew/rollback 基于 marker 操作，容易因手工编辑造成标记不匹配。设计中需要在执行前校验 marker 成对性。

## 13. 第一阶段实现建议

第一阶段优先实现：

1. TypeScript CLI 骨架。
2. `sdd init` 和 `/init proj`。
3. `config.md` 与 `memory` 管理。
4. 命令模板生成，先支持 Cursor。
5. `schemas/sdd-doc-driven/schema.yaml`。
6. `/init supervisor`、`/doc generate`、`/doc verify`。

第二阶段实现：

1. `/doc fix`、`/doc renew`、`/doc rollback`。
2. changelog 与 integration 追溯更新。
3. `/code all` 系列命令模板。
4. `/test all` 命令模板和测试执行封装。

第三阶段实现：

1. 多 AI 工具 adapter。
2. Workspace/multi-repo 支持。
3. memory 语义检索。
4. 统计报告和可视化。
