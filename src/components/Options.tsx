import React, { useState, useEffect } from 'react';
import type { EasyInputConfig } from '../types';
import { getConfig, saveConfig } from '../config';
import './Options.css';

const Options: React.FC = () => {
  const [config, setConfig] = useState<EasyInputConfig | null>(null);
  const [domainInput, setDomainInput] = useState('');
  const [urlInput, setUrlInput] = useState('');

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const cfg = await getConfig();
    setConfig(cfg);
  };

  const handleEnabledChange = async (enabled: boolean) => {
    if (!config) return;
    const newConfig = { ...config, enabled };
    await saveConfig(newConfig);
    setConfig(newConfig);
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
    const newConfig = {
      ...config,
      blockedDomains: config.blockedDomains.filter(d => d !== domain)
    };
    await saveConfig(newConfig);
    setConfig(newConfig);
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
    const newConfig = {
      ...config,
      blockedUrls: config.blockedUrls.filter(u => u !== url)
    };
    await saveConfig(newConfig);
    setConfig(newConfig);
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

  const handleOpenDomainManager = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dist/page/domain-manager/domain-manager.html') });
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

  if (!config) {
    return <div>加载中...</div>;
  }

  return (
    <div className="container">
      <h1>Easy Input 设置</h1>
      <p className="subtitle">配置插件行为和禁用规则</p>

      {/* 启用/禁用开关 */}
      <div className="section">
        <div className="section-title">基本设置</div>
        <div className="switch-container">
          <span className="switch-label">启用插件</span>
          <label className="switch">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => handleEnabledChange(e.target.checked)}
            />
            <span className="slider"></span>
          </label>
        </div>
      </div>

      {/* 语言和模型设置 */}
      <div className="section">
        <div className="section-title">翻译设置</div>
        <div className="select-group">
          <div className="input-group">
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
          <div className="input-group">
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
        <p className="hint">选择翻译的目标语言和使用的 AI 模型（用于后续的翻译和内容优化功能）</p>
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

      {/* 禁止的域名 */}
      <div className="section">
        <div className="section-title">禁止的域名</div>
        <p className="hint">在此域名下的所有页面都将禁用插件功能</p>
        <div className="quick-add">
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddDomain()}
            placeholder="例如: example.com"
          />
          <button className="btn-primary" onClick={handleAddDomain}>添加</button>
        </div>
        <div className="list-container">
          {config.blockedDomains.length === 0 ? (
            <div className="empty-state">暂无禁止的域名</div>
          ) : (
            config.blockedDomains.map((domain) => (
              <div key={domain} className="list-item">
                <span className="list-item-text">{domain}</span>
                <div className="list-item-actions">
                  <button
                    className="btn-danger btn-small"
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

      {/* 禁止的 URL */}
      <div className="section">
        <div className="section-title">禁止的 URL</div>
        <p className="hint">包含此 URL 的页面将禁用插件功能</p>
        <div className="quick-add">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAddUrl()}
            placeholder="例如: /admin/login"
          />
          <button className="btn-primary" onClick={handleAddUrl}>添加</button>
        </div>
        <div className="list-container">
          {config.blockedUrls.length === 0 ? (
            <div className="empty-state">暂无禁止的 URL</div>
          ) : (
            config.blockedUrls.map((url) => (
              <div key={url} className="list-item">
                <span className="list-item-text">{url}</span>
                <div className="list-item-actions">
                  <button
                    className="btn-danger btn-small"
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

      {/* 快速操作 */}
      <div className="section">
        <div className="section-title">快速操作</div>
        <div className="button-group">
          <button className="btn-primary" onClick={handleAddCurrentPage}>
            禁用当前页面
          </button>
          <button className="btn-primary" onClick={handleAddCurrentDomain}>
            禁用当前域名
          </button>
          <button
            className="btn-primary"
            style={{ backgroundColor: '#667eea' }}
            onClick={handleOpenDomainManager}
          >
            打开域名管理
          </button>
        </div>
      </div>
    </div>
  );
};

export default Options;

