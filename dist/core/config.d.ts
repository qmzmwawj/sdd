export declare const SDD_DIR_NAME = "sdd";
export declare const DEFAULT_SCHEMA = "sdd-doc-driven";
export declare const DEFAULT_CONFIG: {
    readonly username: "AI";
    readonly memory: false;
    readonly debug: true;
    readonly schema: "sdd-doc-driven";
    readonly backendTech: "Spring Boot + MyBatis";
    readonly frontendTech: "Vue + ElementUI";
};
export declare const DEFAULT_BACKEND_TECH: "Spring Boot + MyBatis";
export declare const DEFAULT_FRONTEND_TECH: "Vue + ElementUI";
export declare const DOC_DIRS: readonly ["architecture", "changelog", "common", "design", "fix", "integration", "iterations", "prd", "supervisor"];
export declare const VERSIONED_DOC_DIRS: ("architecture" | "changelog" | "design" | "fix" | "integration" | "iterations" | "prd" | "supervisor")[];
export declare const MEMORY_DIRS: readonly ["history", "confirm", "reclaim"];
export interface AiToolOption {
    name: string;
    value: string;
    skillsDir?: string;
}
export declare const AI_TOOLS: AiToolOption[];
