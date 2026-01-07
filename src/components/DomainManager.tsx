import React, { useState, useEffect } from 'react';
import type { EasyInputConfig } from '../types';
import { getConfig, saveConfig } from '../config';
import './DomainManager.css';

const DomainManager: React.FC = () => {
  const [config, setConfig] = useState<EasyInputConfig | null>(null);
  const [domainInput, setDomainInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [searchFilter, setSearchFilter] = useState('');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingType, setEditingType] = useState<'domain' | 'url' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const cfg = await getConfig();
    setConfig(cfg);
  };

  const handleLanguageChange = async (language: string) => {
    if (!config) return;
    const newConfig = { ...config, language };
    await saveConfig(newConfig);
    setConfig(newConfig);
  };

  const handleModelChange = async (model: string) => {
    if (!config) return;
    const newConfig = { ...config, model };
    await saveConfig(newConfig);
    setConfig(newConfig);
  };

  const handleTokenChange = async (provider: 'openai' | 'anthropic' | 'google', value: string) => {
    if (!config) return;
    const newConfig = {
      ...config,
      apiTokens: {
        ...config.apiTokens,
        [provider]: value
      }
    };
    await saveConfig(newConfig);
    setConfig(newConfig);
  };

  const handleAddDomain = async () => {
    if (!config || !domainInput.trim()) {
      alert('请输入域名');
      return;
    }
    const domain = domainInput.trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/.test(domain) &&
        !/^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?$/.test(domain)) {
      if (!confirm('域名格式可能不正确，是否继续添加？')) {
        return;
      }
    }
    if (!config.blockedDomains.includes(domain)) {
      const newConfig = {
        ...config,
        blockedDomains: [...config.blockedDomains, domain]
      };
      await saveConfig(newConfig);
      setConfig(newConfig);
      setDomainInput('');
    } else {
      alert('该域名已在禁止列表中');
    }
  };

  const handleRemoveDomain = async (domain: string) => {
    if (!config) return;
    if (!confirm(`确定要删除域名 "${domain}" 吗？`)) {
      return;
    }
    const newConfig = {
      ...config,
      blockedDomains: config.blockedDomains.filter(d => d !== domain)
    };
    await saveConfig(newConfig);
    setConfig(newConfig);
    const newSelected = new Set(selectedItems);
    newSelected.delete(`domain:${domain}`);
    setSelectedItems(newSelected);
  };

  const handleAddUrl = async () => {
    if (!config || !urlInput.trim()) {
      alert('请输入 URL');
      return;
    }
    const url = urlInput.trim();
    if (!config.blockedUrls.includes(url)) {
      const newConfig = {
        ...config,
        blockedUrls: [...config.blockedUrls, url]
      };
      await saveConfig(newConfig);
      setConfig(newConfig);
      setUrlInput('');
    } else {
      alert('该 URL 已在禁止列表中');
    }
  };

  const handleRemoveUrl = async (url: string) => {
    if (!config) return;
    if (!confirm(`确定要删除 URL "${url}" 吗？`)) {
      return;
    }
    const newConfig = {
      ...config,
      blockedUrls: config.blockedUrls.filter(u => u !== url)
    };
    await saveConfig(newConfig);
    setConfig(newConfig);
    const newSelected = new Set(selectedItems);
    newSelected.delete(`url:${url}`);
    setSelectedItems(newSelected);
  };

  const handleAddCurrentPage = async () => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.url && config) {
        const url = new URL(tabs[0].url);
        const path = url.pathname + url.search;
        if (!config.blockedUrls.includes(path)) {
          const newConfig = {
            ...config,
            blockedUrls: [...config.blockedUrls, path]
          };
          await saveConfig(newConfig);
          setConfig(newConfig);
          alert(`已添加: ${path}`);
        } else {
          alert('该 URL 已在禁止列表中');
        }
      }
    });
  };

  const handleAddCurrentDomain = async () => {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.url && config) {
        const url = new URL(tabs[0].url);
        const domain = url.hostname;
        if (!config.blockedDomains.includes(domain)) {
          const newConfig = {
            ...config,
            blockedDomains: [...config.blockedDomains, domain]
          };
          await saveConfig(newConfig);
          setConfig(newConfig);
          alert(`已添加: ${domain}`);
        } else {
          alert('该域名已在禁止列表中');
        }
      }
    });
  };

  const handleExport = async () => {
    if (!config) return;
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
  };

  const handleImport = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !config) return;

      const text = await file.text();
      try {
        const data = JSON.parse(text) as { domains?: string[]; urls?: string[] };
        const newConfig = { ...config };
        
        if (data.domains && Array.isArray(data.domains)) {
          newConfig.blockedDomains = [...new Set([...newConfig.blockedDomains, ...data.domains])];
        }
        if (data.urls && Array.isArray(data.urls)) {
          newConfig.blockedUrls = [...new Set([...newConfig.blockedUrls, ...data.urls])];
        }
        
        await saveConfig(newConfig);
        setConfig(newConfig);
        alert('导入成功！');
      } catch (error) {
        alert('导入失败：文件格式不正确');
      }
    };
    input.click();
  };

  const handleClearAll = async () => {
    if (!config) return;
    if (!confirm('确定要清空所有禁用的域名和 URL 吗？此操作不可恢复！')) {
      return;
    }
    const newConfig = {
      ...config,
      blockedDomains: [],
      blockedUrls: []
    };
    await saveConfig(newConfig);
    setConfig(newConfig);
    setSelectedItems(new Set());
  };

  const handleBulkDelete = async () => {
    if (!config || selectedItems.size === 0) return;
    if (!confirm(`确定要删除选中的 ${selectedItems.size} 项吗？`)) {
      return;
    }

    const newConfig = { ...config };
    selectedItems.forEach(key => {
      const [type, value] = key.split(':');
      if (type === 'domain') {
        newConfig.blockedDomains = newConfig.blockedDomains.filter(d => d !== value);
      } else if (type === 'url') {
        newConfig.blockedUrls = newConfig.blockedUrls.filter(u => u !== value);
      }
    });

    await saveConfig(newConfig);
    setConfig(newConfig);
    setSelectedItems(new Set());
  };

  const handleSelectAll = (checked: boolean) => {
    if (!config) return;
    const newSelected = new Set<string>();
    if (checked) {
      config.blockedDomains.forEach(d => newSelected.add(`domain:${d}`));
      config.blockedUrls.forEach(u => newSelected.add(`url:${u}`));
    }
    setSelectedItems(newSelected);
  };

  const handleToggleSelect = (key: string, checked: boolean) => {
    const newSelected = new Set(selectedItems);
    if (checked) {
      newSelected.add(key);
    } else {
      newSelected.delete(key);
    }
    setSelectedItems(newSelected);
  };

  const openEditModal = (type: 'domain' | 'url', value: string) => {
    setEditingType(type);
    setEditingItem(value);
    setEditValue(value);
  };

  const closeEditModal = () => {
    setEditingItem(null);
    setEditingType(null);
    setEditValue('');
  };

  const handleSaveEdit = async () => {
    if (!config || !editingItem || !editingType || !editValue.trim()) {
      alert('请输入有效值');
      return;
    }

    const newValue = editValue.trim();
    const newConfig = { ...config };

    if (editingType === 'domain') {
      if (newConfig.blockedDomains.includes(newValue) && newValue !== editingItem) {
        alert('该域名已存在');
        return;
      }
      const index = newConfig.blockedDomains.indexOf(editingItem);
      if (index !== -1) {
        newConfig.blockedDomains[index] = newValue;
        const newSelected = new Set(selectedItems);
        newSelected.delete(`domain:${editingItem}`);
        newSelected.add(`domain:${newValue}`);
        setSelectedItems(newSelected);
      }
    } else if (editingType === 'url') {
      if (newConfig.blockedUrls.includes(newValue) && newValue !== editingItem) {
        alert('该 URL 已存在');
        return;
      }
      const index = newConfig.blockedUrls.indexOf(editingItem);
      if (index !== -1) {
        newConfig.blockedUrls[index] = newValue;
        const newSelected = new Set(selectedItems);
        newSelected.delete(`url:${editingItem}`);
        newSelected.add(`url:${newValue}`);
        setSelectedItems(newSelected);
      }
    }

    await saveConfig(newConfig);
    setConfig(newConfig);
    closeEditModal();
  };

  const getTokenStatus = (token: string) => {
    if (!token || token.trim() === '') return { text: '未配置', className: 'empty' };
    if (token.length < 10) return { text: '格式可能不正确', className: 'invalid' };
    return { text: '已配置', className: 'valid' };
  };

  const toggleTokenVisibility = (id: string) => {
    const input = document.getElementById(id) as HTMLInputElement;
    if (input) {
      input.type = input.type === 'password' ? 'text' : 'password';
    }
  };

  const escapeHtml = (text: string) => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  };

  if (!config) {
    return <div>加载中...</div>;
  }

  const filteredDomains = config.blockedDomains.filter(d =>
    d.toLowerCase().includes(searchFilter.toLowerCase())
  );
  const filteredUrls = config.blockedUrls.filter(u =>
    u.toLowerCase().includes(searchFilter.toLowerCase())
  );
  const allSelected = filteredDomains.length + filteredUrls.length > 0 &&
    filteredDomains.every(d => selectedItems.has(`domain:${d}`)) &&
    filteredUrls.every(u => selectedItems.has(`url:${u}`));

  return (
    <div className="container">
      <div className="header">
        <h1>域名管理</h1>
        <p className="subtitle">管理禁止使用插件的域名列表</p>
      </div>

      {/* 统计信息 */}
      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">已禁用域名</div>
          <div className="stat-value">{config.blockedDomains.length}</div>
        </div>
        <div className="stat-card secondary">
          <div className="stat-label">已禁用 URL</div>
          <div className="stat-value">{config.blockedUrls.length}</div>
        </div>
      </div>

      {/* 模型和语言配置 */}
      <div className="section">
        <div className="section-title">AI 模型配置</div>
        <div className="config-group">
          <div className="config-item">
            <label htmlFor="languageSelect">目标语言</label>
            <select
              id="languageSelect"
              value={config.language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              <option value="auto">自动检测</option>
              <option value="zh">中文</option>
              <option value="en">English</option>
              <option value="ja">日本語</option>
              <option value="ko">한국어</option>
              <option value="fr">Français</option>
              <option value="de">Deutsch</option>
              <option value="es">Español</option>
              <option value="ru">Русский</option>
              <option value="pt">Português</option>
              <option value="it">Italiano</option>
              <option value="ar">العربية</option>
              <option value="th">ไทย</option>
              <option value="vi">Tiếng Việt</option>
            </select>
          </div>
          <div className="config-item">
            <label htmlFor="modelSelect">AI 模型</label>
            <select
              id="modelSelect"
              value={config.model}
              onChange={(e) => handleModelChange(e.target.value)}
            >
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
              <option value="gpt-4">GPT-4</option>
              <option value="gpt-4-turbo">GPT-4 Turbo</option>
              <option value="gpt-4o">GPT-4o</option>
              <option value="claude-3-haiku">Claude 3 Haiku</option>
              <option value="claude-3-sonnet">Claude 3 Sonnet</option>
              <option value="claude-3-opus">Claude 3 Opus</option>
              <option value="gemini-pro">Gemini Pro</option>
              <option value="gemini-ultra">Gemini Ultra</option>
            </select>
          </div>
        </div>
      </div>

      {/* API Token 配置 */}
      <div className="section">
        <div className="section-title">API Token 配置</div>
        <p className="hint" style={{ marginBottom: '15px' }}>
          配置第三方 AI 服务的 API Key，用于翻译和内容优化功能
        </p>

        <div className="token-input-group">
          <label htmlFor="openaiToken">OpenAI API Key</label>
          <div className="token-input-wrapper">
            <input
              type="password"
              id="openaiToken"
              placeholder="sk-..."
              value={config.apiTokens.openai}
              onChange={(e) => handleTokenChange('openai', e.target.value)}
            />
            <button
              type="button"
              className="token-toggle"
              onClick={() => toggleTokenVisibility('openaiToken')}
            >
              👁️
            </button>
          </div>
          <div className={`token-status ${getTokenStatus(config.apiTokens.openai).className}`}>
            {getTokenStatus(config.apiTokens.openai).text}
          </div>
        </div>

        <div className="token-input-group">
          <label htmlFor="anthropicToken">Anthropic (Claude) API Key</label>
          <div className="token-input-wrapper">
            <input
              type="password"
              id="anthropicToken"
              placeholder="sk-ant-..."
              value={config.apiTokens.anthropic}
              onChange={(e) => handleTokenChange('anthropic', e.target.value)}
            />
            <button
              type="button"
              className="token-toggle"
              onClick={() => toggleTokenVisibility('anthropicToken')}
            >
              👁️
            </button>
          </div>
          <div className={`token-status ${getTokenStatus(config.apiTokens.anthropic).className}`}>
            {getTokenStatus(config.apiTokens.anthropic).text}
          </div>
        </div>

        <div className="token-input-group">
          <label htmlFor="googleToken">Google (Gemini) API Key</label>
          <div className="token-input-wrapper">
            <input
              type="password"
              id="googleToken"
              placeholder="AIza..."
              value={config.apiTokens.google}
              onChange={(e) => handleTokenChange('google', e.target.value)}
            />
            <button
              type="button"
              className="token-toggle"
              onClick={() => toggleTokenVisibility('googleToken')}
            >
              👁️
            </button>
          </div>
          <div className={`token-status ${getTokenStatus(config.apiTokens.google).className}`}>
            {getTokenStatus(config.apiTokens.google).text}
          </div>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="search-box">
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="搜索域名或 URL..."
        />
        <span className="search-icon">🔍</span>
      </div>

      {/* 批量操作 */}
      {selectedItems.size > 0 && (
        <div className="bulk-actions">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={(e) => handleSelectAll(e.target.checked)}
          />
          <span>已选择 {selectedItems.size} 项</span>
          <button onClick={handleBulkDelete}>批量删除</button>
        </div>
      )}

      {/* 添加域名表单 */}
      <div className="section">
        <div className="section-title">添加域名</div>
        <div className="add-domain-form">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddDomain()}
            placeholder="例如: example.com"
          />
          <button className="btn-primary" onClick={handleAddDomain}>添加域名</button>
        </div>
        <p className="hint">输入域名后，该域名下的所有页面都将禁用插件功能</p>
      </div>

      {/* 添加 URL 表单 */}
      <div className="section">
        <div className="section-title">添加 URL</div>
        <div className="add-domain-form">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddUrl()}
            placeholder="例如: /admin/login 或 https://example.com/page"
          />
          <button className="btn-primary" onClick={handleAddUrl}>添加 URL</button>
        </div>
        <p className="hint">输入 URL 后，包含该 URL 的页面将禁用插件功能</p>
      </div>

      {/* 快速操作 */}
      <div className="section">
        <div className="section-title">快速操作</div>
        <div className="quick-actions">
          <button onClick={handleAddCurrentPage}>禁用当前页面</button>
          <button onClick={handleAddCurrentDomain}>禁用当前域名</button>
          <button onClick={handleImport}>导入列表</button>
          <button onClick={handleExport}>导出列表</button>
          <button className="btn-delete" onClick={handleClearAll}>清空所有</button>
        </div>
      </div>

      {/* 域名列表 */}
      <div className="section">
        <div className="section-title">已禁用的域名</div>
        <div className="domain-list">
          {filteredDomains.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🌐</div>
              <div className="empty-state-text">暂无禁用的域名</div>
              <div className="empty-state-hint">添加域名后，该域名下的所有页面都将禁用插件</div>
            </div>
          ) : (
            filteredDomains.map((domain) => (
              <div key={domain} className="domain-item">
                <div className="domain-info">
                  <input
                    type="checkbox"
                    className="item-checkbox"
                    checked={selectedItems.has(`domain:${domain}`)}
                    onChange={(e) => handleToggleSelect(`domain:${domain}`, e.target.checked)}
                  />
                  <div className="domain-text">{domain}</div>
                  <span className="domain-badge">域名</span>
                </div>
                <div className="domain-actions">
                  <button
                    className="btn-icon btn-edit"
                    onClick={() => openEditModal('domain', domain)}
                  >
                    编辑
                  </button>
                  <button
                    className="btn-icon btn-delete"
                    onClick={() => handleRemoveDomain(domain)}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* URL 列表 */}
      <div className="section">
        <div className="section-title">已禁用的 URL</div>
        <div className="domain-list">
          {filteredUrls.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🔗</div>
              <div className="empty-state-text">暂无禁用的 URL</div>
              <div className="empty-state-hint">添加 URL 后，包含该 URL 的页面将禁用插件</div>
            </div>
          ) : (
            filteredUrls.map((url) => (
              <div key={url} className="domain-item">
                <div className="domain-info">
                  <input
                    type="checkbox"
                    className="item-checkbox"
                    checked={selectedItems.has(`url:${url}`)}
                    onChange={(e) => handleToggleSelect(`url:${url}`, e.target.checked)}
                  />
                  <div className="domain-text">{url}</div>
                  <span className="domain-badge">URL</span>
                </div>
                <div className="domain-actions">
                  <button
                    className="btn-icon btn-edit"
                    onClick={() => openEditModal('url', url)}
                  >
                    编辑
                  </button>
                  <button
                    className="btn-icon btn-delete"
                    onClick={() => handleRemoveUrl(url)}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 编辑模态框 */}
      {editingItem && editingType && (
        <div className="edit-modal active" onClick={(e) => e.target === e.currentTarget && closeEditModal()}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">编辑</div>
            <input
              type="text"
              className="modal-input"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSaveEdit()}
              placeholder="输入新的域名或 URL"
            />
            <div className="modal-actions">
              <button className="btn-secondary" onClick={closeEditModal}>取消</button>
              <button className="btn-primary" onClick={handleSaveEdit}>保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DomainManager;

