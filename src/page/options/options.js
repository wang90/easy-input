// Easy Input Chrome Extension - Options Page Script

(function() {
  'use strict';

  const CONFIG_KEY = 'easyInputConfig';
  const DEFAULT_CONFIG = {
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
  const enabledSwitch = document.getElementById('enabledSwitch');
  const languageSelect = document.getElementById('languageSelect');
  const modelSelect = document.getElementById('modelSelect');
  const openaiToken = document.getElementById('openaiToken');
  const anthropicToken = document.getElementById('anthropicToken');
  const googleToken = document.getElementById('googleToken');
  const openaiTokenStatus = document.getElementById('openaiTokenStatus');
  const anthropicTokenStatus = document.getElementById('anthropicTokenStatus');
  const googleTokenStatus = document.getElementById('googleTokenStatus');
  const domainInput = document.getElementById('domainInput');
  const addDomainBtn = document.getElementById('addDomainBtn');
  const domainList = document.getElementById('domainList');
  const urlInput = document.getElementById('urlInput');
  const addUrlBtn = document.getElementById('addUrlBtn');
  const urlList = document.getElementById('urlList');
  const addCurrentBtn = document.getElementById('addCurrentBtn');
  const addCurrentDomainBtn = document.getElementById('addCurrentDomainBtn');
  const openDomainManagerBtn = document.getElementById('openDomainManagerBtn');

  /**
   * 获取配置
   */
  async function getConfig() {
    return new Promise((resolve) => {
      chrome.storage.sync.get([CONFIG_KEY], (result) => {
        const config = result[CONFIG_KEY] || DEFAULT_CONFIG;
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
  async function saveConfig(config) {
    return new Promise((resolve) => {
      chrome.storage.sync.set({ [CONFIG_KEY]: config }, () => {
        resolve();
      });
    });
  }

  /**
   * 渲染域名列表
   */
  async function renderDomainList() {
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
      item.querySelector('button').addEventListener('click', () => {
        removeDomain(domain);
      });
      domainList.appendChild(item);
    });
  }

  /**
   * 渲染 URL 列表
   */
  async function renderUrlList() {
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
      item.querySelector('button').addEventListener('click', () => {
        removeUrl(url);
      });
      urlList.appendChild(item);
    });
  }

  /**
   * 添加域名
   */
  async function addDomain() {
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
  async function removeDomain(domain) {
    const config = await getConfig();
    config.blockedDomains = config.blockedDomains.filter(d => d !== domain);
    await saveConfig(config);
    renderDomainList();
  }

  /**
   * 添加 URL
   */
  async function addUrl() {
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
  async function removeUrl(url) {
    const config = await getConfig();
    config.blockedUrls = config.blockedUrls.filter(u => u !== url);
    await saveConfig(config);
    renderUrlList();
  }

  /**
   * 添加当前页面
   */
  async function addCurrentPage() {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]) {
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
  async function addCurrentDomain() {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]) {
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
  function updateTokenStatus(token, statusElement) {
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
  function toggleTokenVisibility(targetId) {
    const input = document.getElementById(targetId);
    if (input.type === 'password') {
      input.type = 'text';
    } else {
      input.type = 'password';
    }
  }

  /**
   * 转义 HTML
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * 初始化
   */
  async function init() {
    const config = await getConfig();
    enabledSwitch.checked = config.enabled;
    languageSelect.value = config.language || DEFAULT_CONFIG.language;
    modelSelect.value = config.model || DEFAULT_CONFIG.model;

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
    enabledSwitch.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.enabled = e.target.checked;
      await saveConfig(config);
    });

    languageSelect.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.language = e.target.value;
      await saveConfig(config);
    });

    modelSelect.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.model = e.target.value;
      await saveConfig(config);
    });

    // API Token 输入事件
    if (openaiToken) {
      openaiToken.addEventListener('input', async (e) => {
        const config = await getConfig();
        if (!config.apiTokens) {
          config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
        }
        config.apiTokens.openai = e.target.value;
        await saveConfig(config);
        updateTokenStatus(e.target.value, openaiTokenStatus);
      });
    }

    if (anthropicToken) {
      anthropicToken.addEventListener('input', async (e) => {
        const config = await getConfig();
        if (!config.apiTokens) {
          config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
        }
        config.apiTokens.anthropic = e.target.value;
        await saveConfig(config);
        updateTokenStatus(e.target.value, anthropicTokenStatus);
      });
    }

    if (googleToken) {
      googleToken.addEventListener('input', async (e) => {
        const config = await getConfig();
        if (!config.apiTokens) {
          config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
        }
        config.apiTokens.google = e.target.value;
        await saveConfig(config);
        updateTokenStatus(e.target.value, googleTokenStatus);
      });
    }

    // Token 显示/隐藏切换
    document.querySelectorAll('.token-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        toggleTokenVisibility(targetId);
      });
    });

    addDomainBtn.addEventListener('click', addDomain);
    domainInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addDomain();
      }
    });

    addUrlBtn.addEventListener('click', addUrl);
    urlInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        addUrl();
      }
    });

    addCurrentBtn.addEventListener('click', addCurrentPage);
    addCurrentDomainBtn.addEventListener('click', addCurrentDomain);
    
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

})();

