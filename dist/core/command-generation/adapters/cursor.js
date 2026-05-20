import path from 'node:path';
function escapeYamlValue(value) {
    const needsQuoting = /[:\n\r#{}[\],&*!|>'"%@`]|^\s|\s$/.test(value);
    if (!needsQuoting) {
        return value;
    }
    const escaped = value
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\n/g, '\\n');
    return `"${escaped}"`;
}
export const cursorAdapter = {
    toolId: 'cursor',
    getFilePath(commandId) {
        return path.join('.cursor', 'commands', `sdd-${commandId}.md`);
    },
    formatFile(content) {
        return `---
name: /sdd-${content.id}
id: sdd-${content.id}
category: ${escapeYamlValue(content.category)}
description: ${escapeYamlValue(content.description)}
---

${content.body.trim()}
`;
    },
};
//# sourceMappingURL=cursor.js.map