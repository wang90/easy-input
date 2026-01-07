// Easy Input Chrome Extension - Config Manager

import type { EasyInputConfig, ApiTokens, EasyInputConfigManager } from './types';

const CONFIG_KEY = 'easyInputConfig';
const DEFAULT_CONFIG: EasyInputConfig = {
  enabled: true,
  blockedDomains: [],
  blockedUrls: [],
  language: 'auto', // 语言选择：auto, zh, en, ja, ko, fr, de, es, etc.
  model: 'gpt-3.5-turbo', // 模型选择
  apiTokens: {
    openai: '', // OpenAI API Key
    anthropic: '', // Anthropic (Claude) API Key
    google: '' // Google (Gemini) API Key
  }
};

/**
 * 获取配置
 */
async function getConfig(): Promise<EasyInputConfig> {
  return new Promise<EasyInputConfig>((resolve) => {
    chrome.storage.sync.get([CONFIG_KEY], (result: { [key: string]: any }) => {
      const config = result[CONFIG_KEY] as Partial<EasyInputConfig> | undefined;
      if (!config) {
        resolve(DEFAULT_CONFIG);
        return;
      }
      
      // 确保配置结构完整
      resolve({
        enabled: config.enabled !== undefined ? config.enabled : DEFAULT_CONFIG.enabled,
        blockedDomains: config.blockedDomains || [],
        blockedUrls: config.blockedUrls || [],
        language: config.language || DEFAULT_CONFIG.language,
        model: config.model || DEFAULT_CONFIG.model,
        apiTokens: config.apiTokens || DEFAULT_CONFIG.apiTokens
      });
    });
  });
}

/**
 * 保存配置
 */
async function saveConfig(config: EasyInputConfig): Promise<void> {
  return new Promise<void>((resolve) => {
    chrome.storage.sync.set({ [CONFIG_KEY]: config }, () => {
      resolve();
    });
  });
}

/**
 * 检查当前页面是否被禁用
 */
async function isPageBlocked(): Promise<boolean> {
  const config = await getConfig();
  
  // 如果插件被全局禁用
  if (!config.enabled) {
    return true;
  }

  const currentUrl = window.location.href;
  const currentDomain = window.location.hostname;

  // 检查域名是否在禁止列表中
  for (const blockedDomain of config.blockedDomains) {
    if (blockedDomain && currentDomain.includes(blockedDomain)) {
      return true;
    }
  }

  // 检查完整 URL 是否在禁止列表中
  for (const blockedUrl of config.blockedUrls) {
    if (blockedUrl && currentUrl.includes(blockedUrl)) {
      return true;
    }
  }

  return false;
}

/**
 * 添加禁止的域名
 */
async function addBlockedDomain(domain: string): Promise<void> {
  const config = await getConfig();
  if (!config.blockedDomains.includes(domain)) {
    config.blockedDomains.push(domain);
    await saveConfig(config);
  }
}

/**
 * 移除禁止的域名
 */
async function removeBlockedDomain(domain: string): Promise<void> {
  const config = await getConfig();
  config.blockedDomains = config.blockedDomains.filter(d => d !== domain);
  await saveConfig(config);
}

/**
 * 添加禁止的 URL
 */
async function addBlockedUrl(url: string): Promise<void> {
  const config = await getConfig();
  if (!config.blockedUrls.includes(url)) {
    config.blockedUrls.push(url);
    await saveConfig(config);
  }
}

/**
 * 移除禁止的 URL
 */
async function removeBlockedUrl(url: string): Promise<void> {
  const config = await getConfig();
  config.blockedUrls = config.blockedUrls.filter(u => u !== url);
  await saveConfig(config);
}

/**
 * 设置插件启用状态
 */
async function setEnabled(enabled: boolean): Promise<void> {
  const config = await getConfig();
  config.enabled = enabled;
  await saveConfig(config);
}

const configManager: EasyInputConfigManager = {
  getConfig,
  saveConfig,
  isPageBlocked,
  addBlockedDomain,
  removeBlockedDomain,
  addBlockedUrl,
  removeBlockedUrl,
  setEnabled
};

// 导出函数供 React 组件使用
export { getConfig, saveConfig, isPageBlocked };

// 导出到全局作用域（用于 content script）
if (typeof window !== 'undefined') {
  window.EasyInputConfig = configManager;
}

// 如果是 background script 或 options page，也导出
declare const module: NodeJS.Module | undefined;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = configManager;
}

