export interface ProcessSourceParams {
  sourceId: string;
  itemId: string;
}

export interface KnowledgeEnv {
  ASSETS?: Fetcher;
  DB: D1Database;
  KNOWLEDGE_FILES?: R2Bucket;
  AI: Ai;
  PROCESS_SOURCE?: Workflow<ProcessSourceParams>;
  ENVIRONMENT?: string;
  ACCESS_AUD?: string;
  ACCESS_TEAM_DOMAIN?: string;
}
