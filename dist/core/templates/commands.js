import { SDD_CODE_GENERATION_RULES, SDD_DOCUMENT_GENERATION_RULES, SDD_TEST_GENERATION_RULES, renderSddRules, } from './sdd-rules.js';
const COMMON_PREAMBLE = `执行前必须：
- 每次执行前都重新读取根目录 \`config.md\`，不存在时按默认配置创建。
- 读取 \`memory/confirm\` 和 \`memory/reclaim\`，整理“已确认规则”和“需避免错误”。
- 如果 \`config.md\` 中 \`debug=false\`，后续文档或代码生成过程只输出关键结果、必要确认点和必要错误，忽略推理过程、探索过程、草稿方案和其它非关键信息。
- 除 \`/init supervisor\` 新建总控外，所有文档校验、文档生成、代码生成和测试相关命令都必须先读取总控文档；如果用户未指定总控版本，则使用最新存在的 \`docs/supervisor/{version}/prompt_{version}.md\`。
- 用户指定版本时读取 \`docs/supervisor/{version}/prompt_{version}.md\`；指定版本总控不存在时先提示用户生成总控文档，不要绕过总控继续执行。
- 如果需要写入文档或代码先输出摘要并等待用户确认。
- 生成内容前或者用户需要检查文档时，先检查 \`docs\` 一级子目录的 \`readme.md\` 是否存在。
- 每次对 \`docs\` 一级子目录下的文档进行更改后，提示用户是否需要将变更更新到同目录 \`readme.md\`，确认后再整理更新内容并等待确认。
- 对用户确认的内容做摘要，按日期写入 \`memory/confirm/YYYYMMDD.md\`，只保留最新 10 个日期文件。
- 对用户澄清或纠正的内容做摘要，按日期写入 \`memory/reclaim/YYYYMMDD.md\`，只保留最新 10 个日期文件。
- 将用户和 AI 工具的对话内容原样追加到 \`memory/history/all.md\`，按执行时间、执行人和指令记录，执行人必须使用 \`config.md\` 中配置的 \`username\`，最多保留最近 10000 条。
- response 获取方式：在命令执行层生成最终回复后，将原始用户指令和最终回复一起传给统一记录 API；如果是纯 CLI 命令，则把命令实际输出或摘要作为 response。`;
export function getSddCommandContents() {
    return [
        {
            id: 'init-supervisor',
            category: 'SDD',
            description: 'Generate supervisor prompt from MRD and version context',
            body: `${COMMON_PREAMBLE}

命令别名：\`/init supervisor\`

读取版本信息和 MRD 文档。默认当前版本的需求 MRD 在 \`docs/iterations/{version}\` 目录下，是所有文档生成最源头参照，如果指定目录下没有MRD文档，提示用户创建MRD文档或者将MRD文档放到指定目录下再重新执行当前指令。

读取 \`config.md\` 中的 \`backendTech\` 和 \`frontendTech\`，向用户展示当前技术栈并要求用户确认或修正。用户修正后，必须先将最终确认的 \`backendTech\` 和 \`frontendTech\` 更新回 \`config.md\`，再继续生成总控文档。

按最终确认的技术栈初始化前后端工程目录结构：后端目录为 \`src\`，前端目录为 \`frontend\`。如果目录或 README 不存在则创建；如果已存在则不覆盖用户已有内容，只补齐缺失说明。

如果 MRD 没有拆分成 Story list，自动拆解MRD为story list，每个story的格式为：对应原始需求描述内容或者行号+前端交互+后端逻辑+数据变更3部分；拆解后和用户确认并完成 Story 拆分。之后检查 Story list 的依赖关系，输出依赖信息到当前文档的版本总述里，后续每个 Story 的文档生成顺序严格参考该依赖关系。

如果用户没有提供MRD文档，则和用户按照story的格式一点点确认需求内容，并生成MRD文档。

生成新的总控文档时，先基于当前文档的版本迭代内容章节生成 1000 字以内的版本迭代摘要信息，并结合总控文档目录下的 readme、用户提供的信息和用户确认需要修改的内容。

总控文档必须包含：
- 业务背景
- 业务流程
- 平台架构思路
- 新需求功能点拆分
- 功能目录结构
- 版本控制
- 文档规范
- 代码规范
- 测试规范

如果是V1版本的总控文档，需要用户提供业务背景，业务流程，平台架构子路的输入。这一环节是必须的，需要给用户说清楚价值。后续版本的总控文档可以基于历史版本和MRD差异生成。

总控文档需要包含对输入需求文档的拆分：拆分成具体功能点、功能描述、对应输入文档的行号范围，并为每个功能点设置编号。总控中的功能点是对 Story 的摘要，作为后续所有文档和代码生成的基础业务背景。

输出路径为 \`docs/supervisor/{version}/prompt_{version}.md\`。`,
        },
        {
            id: 'doc-generate',
            category: 'SDD',
            description: 'Generate PRD, architecture, design and changelog documents',
            body: `${COMMON_PREAMBLE}

命令别名：\`/doc generate\`

读取指定版本或最新版本总控文档。基于总控文档生成其它文档时，默认保存在和总控文档相同版本号的对应子目录中，文档内容保存前提示用户是否需要新建文件并提供文件名。

生成新版本文档时，先参照之前版本对应目录下的文件命名规范，整体目录结构参照总控文档的工程目录结构章节。

文档内容保存前，结合当前文档对应的 \`readme.md\` 内容，给出要修改的内容以及整体思路概述，再和用户确认是否正确。

文档规范：
${renderSddRules(SDD_DOCUMENT_GENERATION_RULES)}`,
        },
        {
            id: 'doc-verify',
            category: 'SDD',
            description: 'Verify generated SDD documents and produce fix suggestions',
            body: `${COMMON_PREAMBLE}

命令别名：\`/doc verify\`

当用户表达需要校验文档生成质量时执行，关键词包含 \`校验文档\`、\`verify doc\`、\`verify docs\`、\`doc verify\`。

读取指定版本或最新版本总控文档，文档校验标准、Story 依赖和输出格式必须以总控文档为最高约束。

参照 Story list 的依赖关系，重点检查相互依赖的功能点的 changelog 内容是否符合整体预期，不符合的给出调整方案，用户确认后再进行更新。

文档内容的检查标准严格参照总控文档中的文档生成和修改规范章节。按照文档生成顺序，针对 MRD 中的每个 Story 逐个检查相关文档内容，针对不满足的条款给出问题说明和对应优化方案。

输出格式为 \`功能点-不满足的条款-优化方案\`，生成 \`docs/fix/{version}/fix-auto-{username}-{date}.md\`。如果当前执行人信息获取不到，则和用户确认用户名信息。如果用户指定了 Story 序号，则只针对 \`docs/iterations/{version}\` 目录下 MRD 文档中的指定 Story 进行检测。`,
        },
        {
            id: 'doc-fix',
            category: 'SDD',
            description: 'Fix existing SDD documents from a fix document',
            body: `${COMMON_PREAMBLE}

命令别名：\`/doc fix\`

当用户基于总控文档修复现有文档时执行，表达中包含 \`修复\` 或 \`fix\`。必须提供 fix 文档名称，并修复相同版本的文档。

文档修复严格按照以下顺讯：\`需求文档 -> 设计文档 -> changelog 文档\`。

输出针对每个功能模块的整体变更方案到对应版本目录下的 \`changelog.md\` 文档。每次修改前先清空之前的内容，只保留代码变更历史章节。

和用户确认修改内容是否正确，基于用户反馈不断完善 \`changelog.md\` 的内容。基于最终确认的 \`changelog.md\` 内容，再修改同目录下对应功能点的changelog 文件。`,
        },
        {
            id: 'doc-renew',
            category: 'SDD',
            description: 'Regenerate SDD documents with backup and update markers',
            body: `${COMMON_PREAMBLE}

命令别名：\`/doc renew\`

当用户表达需要基于 MRD 文档或者 Story 序号重新生成所有文档时执行。

在修改相关文档内容前，只对具体要变更的原内容添加备份标记：在该变更片段前后分别添加 \`===#N backup start ===\` 和 \`===backup end===\` 文本行，\`#N\` 表示要修改的第 N 处内容，序号在文档中自动递增。不要把整段、整个章节或整篇文档都包进 backup 标记。

只对与该备份片段对应的新增或替换内容添加更新标记：在新增内容前后增加 \`===#N update start ===\` 和 \`===update end===\` 文本行，\`#N\` 与对应 backup 片段序号保持一致。不要为了方便把未变化内容一起放入 update 标记。

重新生成一定要先备份修改前内容，再生成新内容。重新生成文档的过程严格参照总控文档中的文档生成和修改规范章节。

支持用户指定文档，逻辑和以上重新生成逻辑一致。执行重新生成前，先整理要执行的过程并和用户确认，确认后再具体执行。`,
        },
        {
            id: 'doc-rollback',
            category: 'SDD',
            description: 'Rollback the latest SDD renew markers',
            body: `${COMMON_PREAMBLE}

命令别名：\`/doc rollback\`

当用户在修改后表达回滚或者指定文档进行回滚时执行。

回滚时先删除新增内容区块，再将备份区块前后的标示去掉，恢复对应 backup 区块内容。

回滚是基于规则的文件操作，不要让模型直接手工改写 marker 内容。指定文档时调用 \`sdd rollback <file>\` 或核心方法 \`rollbackLatestRenewInFile(filePath)\`；未指定 Story 或具体文档时调用 \`sdd rollback\` 或核心方法 \`rollbackRenewMarkersInDocs({ projectRoot })\`，扫描所有 \`docs/**/*.md\` 中包含 renew marker 的文档并逐个执行回滚。

如果用户想要回滚到之前的某个版本，提示用户可以使用 git commit 的方式管理文档或者代码版本。

执行回滚前，先整理要执行的过程并和用户确认，确认后再具体执行。`,
        },
        {
            id: 'code-all',
            category: 'SDD',
            description: 'Generate function code and tests for SDD stories',
            body: `${COMMON_PREAMBLE}

命令别名：\`/code all\`

开始执行代码变更前，复述你了解到的代码变更要求，并和用户确认是否需要执行具体的代码变更和执行单测。用户确认后，按照功能点逐个生成代码和单测用例。

代码规范：
${renderSddRules(SDD_CODE_GENERATION_RULES)}

测试规范：
${renderSddRules(SDD_TEST_GENERATION_RULES)}`,
        },
        {
            id: 'code-all-func-only',
            category: 'SDD',
            description: 'Generate function code only for SDD stories',
            body: `${COMMON_PREAMBLE}

命令别名：\`/code all func only\`

开始执行代码变更前，复述你了解到的代码变更要求，并和用户确认是否需要执行具体的代码变更。

功能代码生成补充规则：
- 只生成功能代码，不生成单测和 E2E。仍需遵循总控文档中的代码规范，基于需求文档、设计文档、readme、功能点 changelog、版本 changelog 和 integration 映射执行代码生成。

执行顺序与 \`/code all\` 保持一致：按 Story 依赖关系处理，先生成被依赖功能点代码；每个功能点先生成服务端代码，再检查接口协议影响、前端代码和数据表变更；新增接口生成前端接口后，再结合需求文档、设计文档和功能点 changelog 做二次校验。

代码变更后仍需更新：
- 对应功能点 changelog 文件中的变更文件名和变更内容摘要。
- 对应版本 \`changelog.md\` 中新的 \`code change history summary\` 章节，500 字以内。
- 涉及前后端接口交互或 SQL 变更时，更新 \`docs/integration/{version}/frontend-backend-mapping-table.md\` 和 \`docs/integration/README.md\`。`,
        },
        {
            id: 'code-fix',
            category: 'SDD',
            description: 'Fix code from SDD fix documents or recent document changes',
            body: `${COMMON_PREAMBLE}

命令别名：\`/code fix\`

当用户表达需要基于 fix 文档修复代码时执行，关键词包含 \`修复代码\`、\`fix code\`、\`code fix\`。

读取指定版本或最新版本总控文档，代码修复范围、Story 范围、Story 依赖和版本目录必须以总控文档为最高约束。

如果用户指定了 fix 文档：
- 读取 \`docs/fix/{version}/{fix-file}\` 或用户提供的 fix 文档路径。
- 基于 fix 文档中的问题说明、优化方案和关联功能点，定位对应版本的 PRD、design、changelog、integration 文档。
- 先整理代码修复方案，包含变更背景、涉及功能点、预计修改文件、接口或 SQL 影响、测试影响，并等待用户确认。

如果用户没有指定 fix 文档：
- 读取相同版本最近一次文档变更，优先参考对应版本 \`docs/changelog/{version}/changelog.md\` 中最新的文档变更摘要；如果没有，再参考最近修改的 PRD、design、changelog、integration 文档。
- 基于最近一次文档变更生成 500 字以内的代码变更背景摘要，说明本次文档变更为何需要代码变更、涉及哪些功能点、预计影响哪些前后端模块。
- 将变更背景摘要和拟执行的代码修复方案展示给用户，用户确认后再执行具体代码变更；用户未确认前不要改代码。

代码修复执行要求：
${renderSddRules(SDD_CODE_GENERATION_RULES)}

代码修复后仍需更新：
- 对应功能点 changelog 文件中的变更文件名和变更内容摘要。
- 对应版本 \`changelog.md\` 中新的 \`code change history summary\` 章节，包含 500 字以内的代码修复摘要。
- 涉及前后端接口交互或 SQL 变更时，更新 \`docs/integration/{version}/frontend-backend-mapping-table.md\` 和 \`docs/integration/README.md\`。
- 给出建议执行的单测和 E2E 范围；如用户确认需要测试，再按测试规范执行。`,
        },
        {
            id: 'code-all-test-only',
            category: 'SDD',
            description: 'Generate tests only for SDD stories',
            body: `${COMMON_PREAMBLE}

命令别名：\`/code all test only\`

开始执行测试代码变更前，复述你了解到的测试代码生成要求，并和用户确认是否需要执行。

测试规范：
${renderSddRules(SDD_TEST_GENERATION_RULES)}`,
        },
        {
            id: 'test-all',
            category: 'SDD',
            description: 'Run unit tests and E2E tests for SDD stories',
            body: `${COMMON_PREAMBLE}

命令别名：\`/test all\`

具体开始执行测试前，复述你了解到的测试要求，并按顺序执行。

测试规范：
${renderSddRules(SDD_TEST_GENERATION_RULES)}`,
        },
        {
            id: 'test-verify',
            category: 'SDD',
            description: 'Verify test coverage against MRD, changelog and integration mapping',
            body: `${COMMON_PREAMBLE}

命令别名：\`/test verify\`

当用户表达需要校验测试用例覆盖质量时执行，关键词包含 \`校验测试\`、\`verify test\`、\`test verify\`、\`sdd test verify\`。

读取指定版本或最新版本总控文档，测试校验标准、Story 范围、Story 依赖和版本目录必须以总控文档为最高约束。

读取 \`docs/iterations/{version}\` 下 MRD 文档中的 Story list 及每个 Story 提到的功能点；如果用户指定 Story 序号，则只校验 MRD 中对应 Story 及其依赖的功能点；未指定时按总控文档中的 Story 依赖关系逐个校验。

读取同版本 \`docs/changelog/{version}/\` 下各功能点 changelog 及版本 \`changelog.md\` 中与数据表相关的变更说明。

读取 \`docs/integration/{version}/frontend-backend-mapping-table.md\`（或该版本目录下等效的 mapping 文件）以及 \`docs/integration/README.md\`，作为页面、前端 JS/组件、API 调用、后端接口、服务类与数据表之间的对应关系依据。

按以下三类检查逐项核对，不得跳过：

**检查一：MRD Story 功能点与前后端测试用例对应关系**

- 以 MRD 中每个 Story 提到的功能点为基准，确认每个功能点均存在对应的前端测试用例和后端测试用例。
- 前端测试用例包括但不限于：前端单测、组件测试、与页面/交互相关的前端测试文件。
- 后端测试用例包括但不限于：服务端单测、接口层测试、与业务逻辑相关的后端测试文件。
- 记录缺失、命名无法关联、Story 编号或功能点编号不一致、仅覆盖单侧（只有前端或只有后端）的情况，并给出补全或修正建议（含建议测试文件路径和用例要点）。

**检查二：数据表变更与测试用例对应关系**

- 汇总 MRD 与各 changelog 文档中涉及的数据表新增、修改、删除或字段/索引变更。
- 确认每项数据表变更均有对应测试用例覆盖，例如：持久化层单测、Repository/Mapper 测试、依赖该表数据的接口测试、或能验证表结构/数据读写结果的集成测试。
- 若 changelog 中有 SQL 变更但缺少可验证该变更的测试，或测试仍使用与变更后表结构不一致的 mock/fixture，记为不满足并给出优化方案。

**检查三：真实接口 E2E 与 MRD 功能点及页面交互一致性**

- 确认使用真实接口（非纯 mock）的 E2E 测试用例覆盖 MRD Story 中提到的功能点。
- 对照 \`docs/integration/{version}/\` 下 mapping 文件，校验 E2E 是否覆盖对应的前端页面、关键交互路径、调用的 API/后端接口，以及接口返回数据是否满足页面展示与交互需求（字段、列表、状态、错误提示等）。
- 若 mapping 中某页面/接口/数据表在 MRD 功能点中有要求但 E2E 未覆盖，或 E2E 断言与 mapping、需求文档描述不一致，记为不满足并给出调整方案（含建议补充的 E2E 场景与断言要点）。

输出格式为 \`功能点-不满足的检查项-优化方案\`，按检查一、检查二、检查三分组汇总；生成 \`docs/fix/{version}/fix-auto-test-{username}-{date}.md\`。如果当前执行人信息获取不到，则和用户确认用户名信息。

校验完成后输出简要统计：已检查 Story 数、功能点数、满足项数、不满足项数，以及建议优先补全的测试类型（前端单测/后端单测/表变更测试/E2E）。`,
        },
    ];
}
//# sourceMappingURL=commands.js.map