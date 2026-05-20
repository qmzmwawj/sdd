import path from 'node:path';
import { FileSystemUtils } from '../../utils/file-system.js';
import { parseStoryList, type Story } from './story.js';
import { resolveLatestVersion, resolveNextVersion } from './version.js';
import { ensureSddConfig } from '../project-config.js';
import {
  SDD_CODE_GENERATION_RULES,
  SDD_DOCUMENT_GENERATION_RULES,
  SDD_TEST_GENERATION_RULES,
  renderSddRules,
} from '../templates/sdd-rules.js';

export interface InitSupervisorInput {
  projectRoot: string;
  mrdPath: string;
  version?: string;
  next?: boolean;
}

export interface InitSupervisorResult {
  version: string;
  outputPath: string;
  stories: Story[];
}

export async function initSupervisor(input: InitSupervisorInput): Promise<InitSupervisorResult> {
  const version = input.version
    ?? (input.next ? await resolveNextVersion(input.projectRoot) : await resolveLatestVersion(input.projectRoot));
  const mrd = await FileSystemUtils.readFile(path.resolve(input.projectRoot, input.mrdPath));
  const stories = parseStoryList(mrd);
  const outputPath = path.join(
    input.projectRoot,
    'docs',
    'supervisor',
    version,
    `prompt_${version}.md`
  );

  const content = renderSupervisor(version, input.mrdPath, stories);
  await FileSystemUtils.writeFile(outputPath, content);
  await createProjectSkeletonFromConfig(input.projectRoot);

  return { version, outputPath, stories };
}

async function createProjectSkeletonFromConfig(projectRoot: string): Promise<void> {
  const config = await ensureSddConfig(projectRoot);

  const srcReadme = path.join(projectRoot, 'src', 'README.md');
  if (!(await FileSystemUtils.fileExists(srcReadme))) {
    await FileSystemUtils.writeFile(
      srcReadme,
      `# Backend\n\nBackend tech: ${config.backendTech}\n`
    );
  }

  const frontendReadme = path.join(projectRoot, 'frontend', 'README.md');
  if (!(await FileSystemUtils.fileExists(frontendReadme))) {
    await FileSystemUtils.writeFile(
      frontendReadme,
      `# Frontend\n\nFrontend tech: ${config.frontendTech}\n`
    );
  }
}

function renderSupervisor(version: string, mrdPath: string, stories: Story[]): string {
  const storyLines = stories.length > 0
    ? stories.map((story) => `- Story ${story.no}: ${story.title}${story.dependsOn.length ? `（依赖：${story.dependsOn.join(', ')}）` : ''}`).join('\n')
    : '- 当前 MRD 未解析到 Story list，需要在正式生成前通过对话拆解 Story 并回写 MRD。';

  return `# SDD 总控提示词 ${version}

## 修订记录

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| ${version} | ${new Date().toISOString().slice(0, 10)} | 基于 MRD 初始化总控 |

## 业务背景

业务内容来源于 \`${mrdPath}\`。

## 业务流程

待根据 MRD 和用户确认内容补充。

## 平台架构思路

默认沿用既有架构，非必要不升级架构。

## 新需求功能点拆分

${storyLines}

## 功能目录结构

遵循 SDD 标准目录：\`docs/architecture\`、\`docs/changelog\`、\`docs/common\`、\`docs/design\`、\`docs/fix\`、\`docs/integration\`、\`docs/iterations\`、\`docs/prd\`、\`docs/supervisor\`。

## 版本控制

所有文档按 \`v1/v2/v3...\` 管理，后续版本基于历史版本和 MRD 差异生成。

## 文档规范

${renderSddRules(SDD_DOCUMENT_GENERATION_RULES)}

## 代码规范

${renderSddRules(SDD_CODE_GENERATION_RULES)}

## 测试规范

${renderSddRules(SDD_TEST_GENERATION_RULES)}
`;
}
