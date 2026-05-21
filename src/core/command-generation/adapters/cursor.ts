import type { CommandContent, ToolCommandAdapter } from '../types.js';
import { formatSddCommandFile, getSddCommandFilePath } from './shared.js';

export const cursorAdapter: ToolCommandAdapter = {
  toolId: 'cursor',

  getFilePath(commandId: string): string {
    return getSddCommandFilePath('.cursor', commandId);
  },

  formatFile(content: CommandContent): string {
    return formatSddCommandFile(content);
  },
};
