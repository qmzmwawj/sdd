import path from 'node:path';
import { FileSystemUtils } from '../../utils/file-system.js';
import { readSupervisorDocument } from './version.js';

export interface GenerateDocsInput {
  projectRoot: string;
  version?: string;
}

export interface GeneratedDoc {
  type: string;
  path: string;
}

export async function generateDocPlaceholders(input: GenerateDocsInput): Promise<GeneratedDoc[]> {
  const supervisor = await readSupervisorDocument(input.projectRoot, input.version);
  const version = supervisor.version;
  const outputs: GeneratedDoc[] = [];

  for (const docType of ['prd', 'architecture', 'design', 'changelog']) {
    const filePath = path.join(input.projectRoot, 'docs', docType, version, `${version}-${docType}.md`);
    if (!(await FileSystemUtils.fileExists(filePath))) {
      await FileSystemUtils.writeFile(filePath, renderPlaceholder(docType, version, supervisor.path));
    }
    outputs.push({ type: docType, path: filePath });
  }

  return outputs;
}

function renderPlaceholder(docType: string, version: string, supervisorPath: string): string {
  return `# ${version} ${docType}

## 修订记录

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| ${version} | ${new Date().toISOString().slice(0, 10)} | 初始化 ${docType} 文档 |

## 说明

该文件是 SDD CLI 基于 \`${supervisorPath}\` 生成的 ${docType} 占位文档。正式内容应由 AI 命令 \`/doc generate\` 结合总控文档、MRD、readme、confirm/reclaim 记忆生成，并在保存前等待用户确认。
`;
}
