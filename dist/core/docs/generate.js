import path from 'node:path';
import { FileSystemUtils } from '../../utils/file-system.js';
import { readSupervisorDocument } from './version.js';
export async function generateDocPlaceholders(input) {
    const supervisor = await readSupervisorDocument(input.projectRoot, input.version);
    const version = supervisor.version;
    const outputs = [];
    for (const docType of ['prd', 'architecture', 'design', 'changelog']) {
        const filePath = path.join(input.projectRoot, 'docs', docType, version, `${version}-${docType}.md`);
        if (!(await FileSystemUtils.fileExists(filePath))) {
            await FileSystemUtils.writeFile(filePath, renderPlaceholder(docType, version, supervisor.path));
        }
        outputs.push({ type: docType, path: filePath });
    }
    return outputs;
}
function renderPlaceholder(docType, version, supervisorPath) {
    return `# ${version} ${docType}

## 修订记录

| 版本 | 日期 | 说明 |
| --- | --- | --- |
| ${version} | ${new Date().toISOString().slice(0, 10)} | 初始化 ${docType} 文档 |

## 说明

该文件是 SDD CLI 基于 \`${supervisorPath}\` 生成的 ${docType} 占位文档。正式内容应由 AI 命令 \`/doc generate\` 结合总控文档、MRD、readme、confirm/reclaim 记忆生成，并在保存前等待用户确认。
`;
}
//# sourceMappingURL=generate.js.map