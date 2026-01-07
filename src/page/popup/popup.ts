// Easy Input Chrome Extension - Popup Script

import type { EasyInputConfig } from '../../types';

const CONFIG_KEY = 'easyInputConfig';
const DEFAULT_CONFIG: EasyInputConfig = {
  enabled: true,
  blockedDomains: [],
  blockedUrls: [],
  language: 'auto',
  model: 'gpt-3.5-turbo',
  apiTokens: {
    openai: '',
    anthropic: '',
    google: ''
  }
};

const enabledSwitch = document.getElementById('enabledSwitch') as HTMLInputElement | null;
const openOptionsBtn = document.getElementById('openOptionsBtn') as HTMLButtonElement | null;
const blockCurrentBtn = document.getElementById('blockCurrentBtn') as HTMLButtonElement | null;
const blockCurrentDomainBtn = document.getElementById('blockCurrentDomainBtn') as HTMLButtonElement | null;
const currentPageInfo = document.getElementById('currentPageInfo') as HTMLElement | null;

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
 * 更新当前页面信息
 */
function updateCurrentPageInfo(): void {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0] && currentPageInfo) {
      const url = new URL(tabs[0].url!);
      currentPageInfo.textContent = `当前页面: ${url.hostname}${url.pathname}`;
    }
  });
}

/**
 * 初始化
 */
async function init(): Promise<void> {
  const config = await getConfig();
  if (enabledSwitch) {
    enabledSwitch.checked = config.enabled;
  }

  // 更新当前页面信息
  updateCurrentPageInfo();

  // 事件监听
  if (enabledSwitch) {
    enabledSwitch.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.enabled = (e.target as HTMLInputElement).checked;
      await saveConfig(config);
    });
  }

  if (openOptionsBtn) {
    openOptionsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  if (blockCurrentBtn) {
    blockCurrentBtn.addEventListener('click', async () => {
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs[0]) {
          const url = new URL(tabs[0].url!);
          const path = url.pathname + url.search;
          const config = await getConfig();
          if (!config.blockedUrls.includes(path)) {
            config.blockedUrls.push(path);
            await saveConfig(config);
            alert(`已禁用: ${path}`);
          } else {
            alert('该页面已被禁用');
          }
        }
      });
    });
  }

  if (blockCurrentDomainBtn) {
    blockCurrentDomainBtn.addEventListener('click', async () => {
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs[0]) {
          const url = new URL(tabs[0].url!);
          const domain = url.hostname;
          const config = await getConfig();
          if (!config.blockedDomains.includes(domain)) {
            config.blockedDomains.push(domain);
            await saveConfig(config);
            alert(`已禁用: ${domain}`);
          } else {
            alert('该域名已被禁用');
          }
        }
      });
    });
  }
}

// 页面加载时初始化
init();

