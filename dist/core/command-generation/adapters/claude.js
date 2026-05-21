import { formatSddCommandFile, getSddCommandFilePath } from './shared.js';
export const claudeAdapter = {
    toolId: 'claude',
    getFilePath(commandId) {
        return getSddCommandFilePath('.claude', commandId);
    },
    formatFile(content) {
        return formatSddCommandFile(content);
    },
};
//# sourceMappingURL=claude.js.map