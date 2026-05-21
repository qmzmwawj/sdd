import { formatSddCommandFile, getSddCommandFilePath } from './shared.js';
export const cursorAdapter = {
    toolId: 'cursor',
    getFilePath(commandId) {
        return getSddCommandFilePath('.cursor', commandId);
    },
    formatFile(content) {
        return formatSddCommandFile(content);
    },
};
//# sourceMappingURL=cursor.js.map