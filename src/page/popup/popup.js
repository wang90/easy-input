// Easy Input Chrome Extension - Popup Script

(function() {
  'use strict';

  const CONFIG_KEY = 'easyInputConfig';
  const DEFAULT_CONFIG = {
    enabled: true,
    blockedDomains: [],
    blockedUrls: [],
    language: 'auto',
    model: 'gpt-3.5-turbo'
  };

  const enabledSwitch = document.getElementById('enabledSwitch');
  const openOptionsBtn = document.getElementById('openOptionsBtn');
  const blockCurrentBtn = document.getElementById('blockCurrentBtn');
  const blockCurrentDomainBtn = document.getElementById('blockCurrentDomainBtn');
  const currentPageInfo = document.getElementById('currentPageInfo');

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
          model: config.model || DEFAULT_CONFIG.model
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
   * 更新当前页面信息
   */
  function updateCurrentPageInfo() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        const url = new URL(tabs[0].url);
        currentPageInfo.textContent = `当前页面: ${url.hostname}${url.pathname}`;
      }
    });
  }

  /**
   * 初始化
   */
  async function init() {
    const config = await getConfig();
    enabledSwitch.checked = config.enabled;

    // 更新当前页面信息
    updateCurrentPageInfo();

    // 事件监听
    enabledSwitch.addEventListener('change', async (e) => {
      const config = await getConfig();
      config.enabled = e.target.checked;
      await saveConfig(config);
    });

    openOptionsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });

    blockCurrentBtn.addEventListener('click', async () => {
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs[0]) {
          const url = new URL(tabs[0].url);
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

    blockCurrentDomainBtn.addEventListener('click', async () => {
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs[0]) {
          const url = new URL(tabs[0].url);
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

  // 页面加载时初始化
  init();

})();

