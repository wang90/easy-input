// Easy Input Chrome Extension - Domain Manager Script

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
  const urlInput = document.getElementById('urlInput');
  const addUrlBtn = document.getElementById('addUrlBtn');
  const domainList = document.getElementById('domainList');
  const urlList = document.getElementById('urlList');
  const searchInput = document.getElementById('searchInput');
  const totalDomains = document.getElementById('totalDomains');
  const totalUrls = document.getElementById('totalUrls');
  const addCurrentPageBtn = document.getElementById('addCurrentPageBtn');
  const addCurrentDomainBtn = document.getElementById('addCurrentDomainBtn');
  const importBtn = document.getElementById('importBtn');
  const exportBtn = document.getElementById('exportBtn');
  const clearAllBtn = document.getElementById('clearAllBtn');
  const editModal = document.getElementById('editModal');
  const editInput = document.getElementById('editInput');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const saveEditBtn = document.getElementById('saveEditBtn');
  const bulkActions = document.getElementById('bulkActions');
  const selectAll = document.getElementById('selectAll');
  const selectedCount = document.getElementById('selectedCount');
  const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');

  let currentConfig = null;
  let editingItem = null;
  let editingType = null; // 'domain' or 'url'
  let selectedItems = new Set();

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
   * 更新统计信息
   */
  function updateStats() {
    if (currentConfig) {
      totalDomains.textContent = currentConfig.blockedDomains.length;
      totalUrls.textContent = currentConfig.blockedUrls.length;
    }
  }

  /**
   * 渲染域名列表
   */
  function renderDomainList(filter = '') {
    if (!currentConfig) return;

    domainList.innerHTML = '';
    const domains = currentConfig.blockedDomains.filter(domain => 
      domain.toLowerCase().includes(filter.toLowerCase())
    );

    if (domains.length === 0) {
      domainList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🌐</div>
          <div class="empty-state-text">暂无禁用的域名</div>
          <div class="empty-state-hint">添加域名后，该域名下的所有页面都将禁用插件</div>
        </div>
      `;
      return;
    }

    domains.forEach((domain, index) => {
      const item = document.createElement('div');
      item.className = 'domain-item';
      item.dataset.domain = domain;
      const isSelected = selectedItems.has(`domain:${domain}`);
      
      item.innerHTML = `
        <div class="domain-info">
          <input type="checkbox" class="item-checkbox" data-type="domain" data-value="${escapeHtml(domain)}" ${isSelected ? 'checked' : ''}>
          <div class="domain-text">${escapeHtml(domain)}</div>
          <span class="domain-badge">域名</span>
        </div>
        <div class="domain-actions">
          <button class="btn-icon btn-edit" data-type="domain" data-value="${escapeHtml(domain)}">编辑</button>
          <button class="btn-icon btn-delete" data-type="domain" data-value="${escapeHtml(domain)}">删除</button>
        </div>
      `;

      // 复选框事件
      const checkbox = item.querySelector('.item-checkbox');
      checkbox.addEventListener('change', (e) => {
        const key = `domain:${domain}`;
        if (e.target.checked) {
          selectedItems.add(key);
        } else {
          selectedItems.delete(key);
        }
        updateBulkActions();
      });

      // 编辑按钮
      item.querySelector('.btn-edit').addEventListener('click', () => {
        openEditModal('domain', domain);
      });

      // 删除按钮
      item.querySelector('.btn-delete').addEventListener('click', () => {
        removeDomain(domain);
      });

      domainList.appendChild(item);
    });
  }

  /**
   * 渲染 URL 列表
   */
  function renderUrlList(filter = '') {
    if (!currentConfig) return;

    urlList.innerHTML = '';
    const urls = currentConfig.blockedUrls.filter(url => 
      url.toLowerCase().includes(filter.toLowerCase())
    );

    if (urls.length === 0) {
      urlList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔗</div>
          <div class="empty-state-text">暂无禁用的 URL</div>
          <div class="empty-state-hint">添加 URL 后，包含该 URL 的页面将禁用插件</div>
        </div>
      `;
      return;
    }

    urls.forEach((url, index) => {
      const item = document.createElement('div');
      item.className = 'domain-item';
      item.dataset.url = url;
      const isSelected = selectedItems.has(`url:${url}`);
      
      item.innerHTML = `
        <div class="domain-info">
          <input type="checkbox" class="item-checkbox" data-type="url" data-value="${escapeHtml(url)}" ${isSelected ? 'checked' : ''}>
          <div class="domain-text">${escapeHtml(url)}</div>
          <span class="domain-badge">URL</span>
        </div>
        <div class="domain-actions">
          <button class="btn-icon btn-edit" data-type="url" data-value="${escapeHtml(url)}">编辑</button>
          <button class="btn-icon btn-delete" data-type="url" data-value="${escapeHtml(url)}">删除</button>
        </div>
      `;

      // 复选框事件
      const checkbox = item.querySelector('.item-checkbox');
      checkbox.addEventListener('change', (e) => {
        const key = `url:${url}`;
        if (e.target.checked) {
          selectedItems.add(key);
        } else {
          selectedItems.delete(key);
        }
        updateBulkActions();
      });

      // 编辑按钮
      item.querySelector('.btn-edit').addEventListener('click', () => {
        openEditModal('url', url);
      });

      // 删除按钮
      item.querySelector('.btn-delete').addEventListener('click', () => {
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

    // 简单验证域名格式
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/.test(domain) && 
        !/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?$/.test(domain)) {
      if (!confirm('域名格式可能不正确，是否继续添加？')) {
        return;
      }
    }

    const config = await getConfig();
    if (!config.blockedDomains.includes(domain)) {
      config.blockedDomains.push(domain);
      await saveConfig(config);
      currentConfig = config;
      domainInput.value = '';
      renderDomainList(searchInput.value);
      updateStats();
    } else {
      alert('该域名已在禁止列表中');
    }
  }

  /**
   * 移除域名
   */
  async function removeDomain(domain) {
    if (!confirm(`确定要删除域名 "${domain}" 吗？`)) {
      return;
    }

    const config = await getConfig();
    config.blockedDomains = config.blockedDomains.filter(d => d !== domain);
    await saveConfig(config);
    currentConfig = config;
    selectedItems.delete(`domain:${domain}`);
    renderDomainList(searchInput.value);
    updateStats();
    updateBulkActions();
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
      currentConfig = config;
      urlInput.value = '';
      renderUrlList(searchInput.value);
      updateStats();
    } else {
      alert('该 URL 已在禁止列表中');
    }
  }

  /**
   * 移除 URL
   */
  async function removeUrl(url) {
    if (!confirm(`确定要删除 URL "${url}" 吗？`)) {
      return;
    }

    const config = await getConfig();
    config.blockedUrls = config.blockedUrls.filter(u => u !== url);
    await saveConfig(config);
    currentConfig = config;
    selectedItems.delete(`url:${url}`);
    renderUrlList(searchInput.value);
    updateStats();
    updateBulkActions();
  }

  /**
   * 打开编辑模态框
   */
  function openEditModal(type, value) {
    editingType = type;
    editingItem = value;
    editInput.value = value;
    editModal.classList.add('active');
    editInput.focus();
  }

  /**
   * 关闭编辑模态框
   */
  function closeEditModal() {
    editModal.classList.remove('active');
    editingItem = null;
    editingType = null;
    editInput.value = '';
  }

  /**
   * 保存编辑
   */
  async function saveEdit() {
    const newValue = editInput.value.trim();
    if (!newValue) {
      alert('请输入有效值');
      return;
    }

    const config = await getConfig();
    
    if (editingType === 'domain') {
      if (config.blockedDomains.includes(newValue) && newValue !== editingItem) {
        alert('该域名已存在');
        return;
      }
      const index = config.blockedDomains.indexOf(editingItem);
      if (index !== -1) {
        config.blockedDomains[index] = newValue;
        selectedItems.delete(`domain:${editingItem}`);
        selectedItems.add(`domain:${newValue}`);
      }
    } else if (editingType === 'url') {
      if (config.blockedUrls.includes(newValue) && newValue !== editingItem) {
        alert('该 URL 已存在');
        return;
      }
      const index = config.blockedUrls.indexOf(editingItem);
      if (index !== -1) {
        config.blockedUrls[index] = newValue;
        selectedItems.delete(`url:${editingItem}`);
        selectedItems.add(`url:${newValue}`);
      }
    }

    await saveConfig(config);
    currentConfig = config;
    closeEditModal();
    renderDomainList(searchInput.value);
    renderUrlList(searchInput.value);
    updateStats();
    updateBulkActions();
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
          currentConfig = config;
          renderUrlList(searchInput.value);
          updateStats();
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
          currentConfig = config;
          renderDomainList(searchInput.value);
          updateStats();
          alert(`已添加: ${domain}`);
        } else {
          alert('该域名已在禁止列表中');
        }
      }
    });
  }

  /**
   * 导出列表
   */
  async function exportList() {
    const config = await getConfig();
    const data = {
      domains: config.blockedDomains,
      urls: config.blockedUrls,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `easy-input-blocked-list-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * 导入列表
   */
  async function importList() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const text = await file.text();
      try {
        const data = JSON.parse(text);
        const config = await getConfig();
        
        if (data.domains && Array.isArray(data.domains)) {
          config.blockedDomains = [...new Set([...config.blockedDomains, ...data.domains])];
        }
        if (data.urls && Array.isArray(data.urls)) {
          config.blockedUrls = [...new Set([...config.blockedUrls, ...data.urls])];
        }
        
        await saveConfig(config);
        currentConfig = config;
        renderDomainList(searchInput.value);
        renderUrlList(searchInput.value);
        updateStats();
        alert('导入成功！');
      } catch (error) {
        alert('导入失败：文件格式不正确');
      }
    };
    input.click();
  }

  /**
   * 清空所有
   */
  async function clearAll() {
    if (!confirm('确定要清空所有禁用的域名和 URL 吗？此操作不可恢复！')) {
      return;
    }

    const config = await getConfig();
    config.blockedDomains = [];
    config.blockedUrls = [];
    await saveConfig(config);
    currentConfig = config;
    selectedItems.clear();
    renderDomainList(searchInput.value);
    renderUrlList(searchInput.value);
    updateStats();
    updateBulkActions();
  }

  /**
   * 更新批量操作
   */
  function updateBulkActions() {
    selectedCount.textContent = selectedItems.size;
    if (selectedItems.size > 0) {
      bulkActions.style.display = 'flex';
    } else {
      bulkActions.style.display = 'none';
    }
  }

  /**
   * 批量删除
   */
  async function bulkDelete() {
    if (selectedItems.size === 0) return;
    
    if (!confirm(`确定要删除选中的 ${selectedItems.size} 项吗？`)) {
      return;
    }

    const config = await getConfig();
    
    selectedItems.forEach(key => {
      const [type, value] = key.split(':');
      if (type === 'domain') {
        config.blockedDomains = config.blockedDomains.filter(d => d !== value);
      } else if (type === 'url') {
        config.blockedUrls = config.blockedUrls.filter(u => u !== value);
      }
    });

    await saveConfig(config);
    currentConfig = config;
    selectedItems.clear();
    renderDomainList(searchInput.value);
    renderUrlList(searchInput.value);
    updateStats();
    updateBulkActions();
  }

  /**
   * 全选/取消全选
   */
  function toggleSelectAll() {
    const checkboxes = document.querySelectorAll('.item-checkbox');
    checkboxes.forEach(checkbox => {
      checkbox.checked = selectAll.checked;
      const type = checkbox.dataset.type;
      const value = checkbox.dataset.value;
      const key = `${type}:${value}`;
      if (selectAll.checked) {
        selectedItems.add(key);
      } else {
        selectedItems.delete(key);
      }
    });
    updateBulkActions();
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
   * 初始化
   */
  async function init() {
    currentConfig = await getConfig();
    
    // 初始化模型和语言选择
    if (languageSelect) {
      languageSelect.value = currentConfig.language || DEFAULT_CONFIG.language;
    }
    if (modelSelect) {
      modelSelect.value = currentConfig.model || DEFAULT_CONFIG.model;
    }

    // 初始化 API Tokens
    if (openaiToken && currentConfig.apiTokens) {
      openaiToken.value = currentConfig.apiTokens.openai || '';
      updateTokenStatus(openaiToken.value, openaiTokenStatus);
    }
    if (anthropicToken && currentConfig.apiTokens) {
      anthropicToken.value = currentConfig.apiTokens.anthropic || '';
      updateTokenStatus(anthropicToken.value, anthropicTokenStatus);
    }
    if (googleToken && currentConfig.apiTokens) {
      googleToken.value = currentConfig.apiTokens.google || '';
      updateTokenStatus(googleToken.value, googleTokenStatus);
    }

    updateStats();
    renderDomainList();
    renderUrlList();

    // 事件监听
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

    searchInput.addEventListener('input', (e) => {
      renderDomainList(e.target.value);
      renderUrlList(e.target.value);
    });

    addCurrentPageBtn.addEventListener('click', addCurrentPage);
    addCurrentDomainBtn.addEventListener('click', addCurrentDomain);
    importBtn.addEventListener('click', importList);
    exportBtn.addEventListener('click', exportList);
    clearAllBtn.addEventListener('click', clearAll);

    cancelEditBtn.addEventListener('click', closeEditModal);
    saveEditBtn.addEventListener('click', saveEdit);
    editInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        saveEdit();
      }
    });

    editModal.addEventListener('click', (e) => {
      if (e.target === editModal) {
        closeEditModal();
      }
    });

    selectAll.addEventListener('change', toggleSelectAll);
    bulkDeleteBtn.addEventListener('click', bulkDelete);

    // 模型和语言选择事件
    if (languageSelect) {
      languageSelect.addEventListener('change', async (e) => {
        const config = await getConfig();
        config.language = e.target.value;
        await saveConfig(config);
        currentConfig = config;
      });
    }

    if (modelSelect) {
      modelSelect.addEventListener('change', async (e) => {
        const config = await getConfig();
        config.model = e.target.value;
        await saveConfig(config);
        currentConfig = config;
      });
    }

    // API Token 输入事件
    if (openaiToken) {
      openaiToken.addEventListener('input', async (e) => {
        const config = await getConfig();
        if (!config.apiTokens) {
          config.apiTokens = { ...DEFAULT_CONFIG.apiTokens };
        }
        config.apiTokens.openai = e.target.value;
        await saveConfig(config);
        currentConfig = config;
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
        currentConfig = config;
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
        currentConfig = config;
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
  }

  // 页面加载时初始化
  init();

})();

