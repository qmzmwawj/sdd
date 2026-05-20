import path from 'node:path';
import { DOC_DIRS } from '../config.js';
import { FileSystemUtils } from '../../utils/file-system.js';
import { getSupervisorPath, readSupervisorDocument, resolveLatestVersion, } from '../docs/version.js';
export async function validateDocs(projectRoot, version) {
    const currentVersion = version ?? await resolveLatestVersion(projectRoot);
    const issues = [];
    let supervisorContent = '';
    try {
        const supervisor = await readSupervisorDocument(projectRoot, version);
        supervisorContent = supervisor.content;
    }
    catch {
        issues.push({
            level: 'ERROR',
            filePath: getSupervisorPath(projectRoot, currentVersion),
            message: `${currentVersion} 总控文档不存在，无法执行基于总控规则的文档校验`,
            suggestion: '先执行 /init supervisor 或 sdd supervisor init 生成对应版本总控文档。',
        });
    }
    for (const dir of DOC_DIRS) {
        const readmePath = path.join(projectRoot, 'docs', dir, 'readme.md');
        if (!(await FileSystemUtils.fileExists(readmePath))) {
            issues.push({
                level: 'ERROR',
                filePath: readmePath,
                message: `docs/${dir} 缺少 readme.md`,
                suggestion: '执行 sdd init 补齐目录 readme，或手动创建目录摘要。',
            });
        }
    }
    for (const dir of ['prd', 'architecture', 'design', 'changelog']) {
        const versionDir = path.join(projectRoot, 'docs', dir, currentVersion);
        if (!(await FileSystemUtils.directoryExists(versionDir))) {
            issues.push({
                level: 'ERROR',
                filePath: versionDir,
                message: `${dir} 缺少版本目录 ${currentVersion}`,
                suggestion: '执行 /doc generate 或 sdd docs generate 初始化对应版本文档。',
            });
        }
    }
    if (supervisorContent) {
        for (const section of ['文档规范', '代码规范', '测试规范', '新需求功能点拆分', '版本控制']) {
            if (!supervisorContent.includes(`## ${section}`)) {
                issues.push({
                    level: 'WARNING',
                    filePath: getSupervisorPath(projectRoot, currentVersion),
                    message: `${currentVersion} 总控文档缺少「${section}」章节`,
                    suggestion: '补齐总控文档章节后，再按总控规则校验 PRD、架构、设计和 changelog 文档。',
                });
            }
        }
    }
    return issues;
}
//# sourceMappingURL=doc-validator.js.map