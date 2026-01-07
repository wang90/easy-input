// Easy Input Chrome Extension - Options Page Script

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

// DOM 元素
const enabledSwitch = document.getElementById('enabledSwitch') as HTMLInputElement | null;
const languageSelect = document.getElementById('languageSelect') as HTMLSelectElement | null;
const modelSelect = document.getElementById('modelSelect') as HTMLSelectElement | null;
const openaiToken = document.getElementById('openaiToken') as HTMLInputElement | null;
const anthropicToken = document.getElementById('anthropicToken') as HTMLInputElement | null;
const googleToken = document.getElementById('googleToken') as HTMLInputElement | null;
const openaiTokenStatus = document.getElementById('openaiTokenStatus') as HTMLElement | null;
const anthropicTokenStatus = document.getElementById('anthropicTokenStatus') as HTMLElement | null;
const googleTokenStatus = document.getElementById('googleTokenStatus') as HTMLElement | null;
const domainInput = document.getElementById('domainInput') as HTMLInputElement | null;
const addDomainBtn = document.getElementById('addDomainBtn') as HTMLButtonElement | null;
const domainList = document.getElementById('domainList') as HTMLElement | null;
const urlInput = document.getElementById('urlInput') as HTMLInputElement | null;
const addUrlBtn = document.getElementById('addUrlBtn') as HTMLButtonElement | null;
const urlList = document.getElementById('urlList') as HTMLElement | null;
const addCurrentBtn = document.getElementById('addCurrentBtn') as HTMLButtonElement | null;
const addCurrentDomainBtn = document.getElementById('addCurrentDomainBtn') as HTMLButtonElement | null;
const openDomainManagerBtn = document.getElementById('openDomainManagerBtn') as HTMLButtonElement | null;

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
 * 渲染域名列表
 */
async function renderDomainList(): Promise<void> {
  if (!domainList) return;
  
  const config = await getConfig();
  domainList.innerHTML = '';

  if (config.blockedDomains.length === 0) {
    domainList.innerHTML = '<div class="empty-state">暂无禁止的域名</div>';
    return;
  }

  config.blockedDomains.forEach(domain => {
    const item = document.createElement('div');
    item.className = 'list-item';
    item.innerHTML = `
      <span class="list-item-text">${escapeHtml(domain)}</span>
      <div class="list-item-actions">
        <button class="btn-danger btn-small" data-domain="${escapeHtml(domain)}">删除</button>
      </div>
    `;
    const button = item.querySelector('button');
    if (button) {
      button.addEventListener('click', () => {
        removeDomain(domain);
      });
    }
    domainList.appendChild(item);
  });
}

/**
 * 渲染 URL 列表
 */
async function renderUrlList(): Promise<void> {
  if (!urlList) return;
  
  const config = await getConfig();
  urlList.innerHTML = '';

  if (config.blockedUrls.length === 0) {
    urlList.innerHTML = '<div class="empty-state">暂无禁止的 URL</div>';
    return;
  }

  config.blockedUrls.forEach(url => {
    const item = document.createElement('div');
    item.className = 'list-item';
    item.innerHTML = `
      <span class="list-item-text">${escapeHtml(url)}</span>
      <div class="list-item-actions">
        <button class="btn-danger btn-small" data-url="${escapeHtml(url)}">删除</button>
      </div>
    `;
    const button = item.querySelector('button');
    if (button) {
      button.addEventListener('click', () => {
        removeUrl(url);
      });
    }
    urlList.appendChild(item);
  });
}

/**
 * 添加域名
 */
async function addDomain(): Promise<void> {
  if (!domainInput) return;
  
  const domain = domainInput.value.trim();
  if (!domain) {
    alert('请输入域名');
    return;
  }

  const config = await getConfig();
  if (!config.blockedDomains.includes(domain)) {
    config.blockedDomains.push(domain);
    await saveConfig(config);
    domainInput.value = '';
    renderDomainList();
  } else {
    alert('该域名已在禁止列表中');
  }
}

/**
 * 移除域名
 */
async function removeDomain(domain: string): Promise<void> {
  const config = await getConfig();
  config.blockedDomains = config.blockedDomains.filter(d => d !== domain);
  await saveConfig(config);
  renderDomainList();
}

/**
 * 添加 URL
 */
async function addUrl(): Promise<void> {
  if (!urlInput) return;
  
  const url = urlInput.value.trim();
  if (!url) {
    alert('请输入 URL');
    return;
  }

  const config = await getConfig();
  if (!config.blockedUrls.includes(url)) {
    config.blockedUrls.push(url);
    await saveConfig(config);
    urlInput.value = '';
    renderUrlList();
  } else {
    alert('该 URL 已在禁止列表中');
  }
}

/**
 * 移除 URL
 */
async function removeUrl(url: string): Promise<void> {
  const config = await getConfig();
  config.blockedUrls = config.blockedUrls.filter(u => u !== url);
  await saveConfig(config);
  renderUrlList();
}

/**
 * 添加当前页面
 */
async function addCurrentPage(): Promise<void> {
  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    if (tabs[0]?.url) {
      const url = new URL(tabs[0].url);
      const path = url.pathname + url.search;
      const config = await getConfig();
      if (!config.blockedUrls.includes(path)) {
        config.blockedUrls.push(path);
        await saveConfig(config);
        renderUrlList();
        alert(`已添加: ${path}`);
      } else {
        alert('该 URL 已在禁止列表中');
      }
    }
  });
}

/**
 * 添加当前域名
 */
async function addCurrentDomain(): Promise<void> {
  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    if (tabs[0]?.url) {
      const url = new URL(tabs[0].url);
      const domain = url.hostname;
      const config = await getConfig();
      if (!config.blockedDomains.includes(domain)) {
        config.blockedDomains.push(domain);
        await saveConfig(config);
        renderDomainList();
        alert(`已添加: ${domain}`);
      } else {
        alert('该域名已在禁止列表中');
      }
    }
  });
}

/**
 * 更新 Token 状态显示
 */
function updateTokenStatus(token: string, statusElement: HTMLElement | null): void {
  if (!statusElement) return;
  
  if (!token || token.trim() === '') {
    statusElement.textContent = '未配置';
    statusElement.className = 'token-status empty';
  } else if (token.length < 10) {
    statusElement.textContent = '格式可能不正确';
    statusElement.className = 'token-status invalid';
  } else {
    statusElement.textContent = '已配置';
    statusElement.className = 'token-status valid';
  }
}

/**
 * 切换 Token 显示/隐藏
 */
function toggleTokenVisibility(targetId: string): void {
  const input = document.getElementById(targetId) as HTMLInputElement | null;
  if (input) {
    input.type = input.type === 'password' ? 'text' : 'password';
  }
}

/**
 * 转义 HTML
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * 初始化
 */
async function init(): Promise<void> {
  const config = await getConfig();
  
  if (enabledSwitch) {
    enabledSwitch.checked = config.enabled;
  }
  if (languageSelect) {
    languageSelect.value = config.language || DEFAULT_CONFIG.language;
  }
  if (modelSelect) {
    modelSelect.value = config.model || DEFAULT_CONFIG.model;
  }

  // 初始化 API Tokens
  if (openaiToken && config.apiTokens) {
    openaiToken.value = config.apiTokens.openai || '';
    updateTokenStatus(openaiToken.value, openaiTokenStatus);
  }
  if (anthropicToken && config.apiTokens) {
    anthropicToken.value = config.apiTokens.anthropic || '';
    updateTokenStatus(anthropicToken.value, anthropicTokenStatus);
  }
  if (googleToken && config.apiTokens) {
    googleToken.value = config.apiTokens.google || '';
    updateTokenStatus(googleToken.value, googleTokenStatus);
  }

  // 事件监听
  if (enabledSwitch) {
    enabledSwitch.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.enabled = (e.target as HTMLInputElement).checked;
      await saveConfig(config);
    });
  }

  if (languageSelect) {
    languageSelect.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.language = (e.target as HTMLSelectElement).value;
      await saveConfig(config);
    });
  }

  if (modelSelect) {
    modelSelect.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.model = (e.target as HTMLSelectElement).value;
      await saveConfig(config);
    });
  }

  // API Token 输入事件
  if (openaiToken && openaiTokenStatus) {
    openaiToken.addEventListener('input', async (e) => {
      const config = await getConfig();
      if (!config.apiTokens) {
        config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
      }
      config.apiTokens.openai = (e.target as HTMLInputElement).value;
      await saveConfig(config);
      updateTokenStatus(config.apiTokens.openai, openaiTokenStatus);
    });
  }

  if (anthropicToken && anthropicTokenStatus) {
    anthropicToken.addEventListener('input', async (e) => {
      const config = await getConfig();
      if (!config.apiTokens) {
        config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
      }
      config.apiTokens.anthropic = (e.target as HTMLInputElement).value;
      await saveConfig(config);
      updateTokenStatus(config.apiTokens.anthropic, anthropicTokenStatus);
    });
  }

  if (googleToken && googleTokenStatus) {
    googleToken.addEventListener('input', async (e) => {
      const config = await getConfig();
      if (!config.apiTokens) {
        config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
      }
      config.apiTokens.google = (e.target as HTMLInputElement).value;
      await saveConfig(config);
      updateTokenStatus(config.apiTokens.google, googleTokenStatus);
    });
  }

  // Token 显示/隐藏切换
  document.querySelectorAll('.token-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = (btn as HTMLElement).dataset.target;
      if (targetId) {
        toggleTokenVisibility(targetId);
      }
    });
  });

  if (addDomainBtn) {
    addDomainBtn.addEventListener('click', addDomain);
  }
  if (domainInput) {
    domainInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addDomain();
      }
    });
  }

  if (addUrlBtn) {
    addUrlBtn.addEventListener('click', addUrl);
  }
  if (urlInput) {
    urlInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addUrl();
      }
    });
  }

  if (addCurrentBtn) {
    addCurrentBtn.addEventListener('click', addCurrentPage);
  }
  if (addCurrentDomainBtn) {
    addCurrentDomainBtn.addEventListener('click', addCurrentDomain);
  }
  
  if (openDomainManagerBtn) {
    openDomainManagerBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('src/page/domain-manager/domain-manager.html') });
    });
  }

  // 渲染列表
  renderDomainList();
  renderUrlList();
}

// 页面加载时初始化
init();

