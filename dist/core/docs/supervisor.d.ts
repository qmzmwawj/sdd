import { type Story } from './story.js';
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
export declare function initSupervisor(input: InitSupervisorInput): Promise<InitSupervisorResult>;
