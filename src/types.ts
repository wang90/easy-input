// Type definitions for Easy Input Chrome Extension

export interface ApiTokens {
  openai: string;
  anthropic: string;
  google: string;
}

export interface EasyInputConfig {
  enabled: boolean;
  blockedDomains: string[];
  blockedUrls: string[];
  language: string;
  model: string;
  apiTokens: ApiTokens;
}

export interface EasyInputConfigManager {
  getConfig(): Promise<EasyInputConfig>;
  saveConfig(config: EasyInputConfig): Promise<void>;
  isPageBlocked(): Promise<boolean>;
  addBlockedDomain(domain: string): Promise<void>;
  removeBlockedDomain(domain: string): Promise<void>;
  addBlockedUrl(url: string): Promise<void>;
  removeBlockedUrl(url: string): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
}

declare global {
  interface Window {
    EasyInputConfig?: EasyInputConfigManager;
  }
}

