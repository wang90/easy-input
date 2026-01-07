import React, { useState, useEffect } from 'react';
import type { EasyInputConfig } from '../types';
import { getConfig, saveConfig } from '../config';
import './Popup.css';

const Popup: React.FC = () => {
  const [config, setConfig] = useState<EasyInputConfig | null>(null);
  const [currentPageInfo, setCurrentPageInfo] = useState('');

  useEffect(() => {
    loadConfig();
    updateCurrentPageInfo();
  }, []);

  const loadConfig = async () => {
    const cfg = await getConfig();
    setConfig(cfg);
  };

  const updateCurrentPageInfo = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.url) {
        const url = new URL(tabs[0].url);
        setCurrentPageInfo(`当前页面: ${url.hostname}${url.pathname}`);
      }
    });
  };

  const handleEnabledChange = async (enabled: boolean) => {
    if (!config) return;
    const newConfig = { ...config, enabled };
    await saveConfig(newConfig);
    setConfig(newConfig);
  };

  const handleOpenOptions = () => {
    chrome.runtime.openOptionsPage();
  };

  const handleBlockCurrentPage = async () => {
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
          alert(`已禁用: ${path}`);
        } else {
          alert('该页面已被禁用');
        }
      }
    });
  };

  const handleBlockCurrentDomain = async () => {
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
          alert(`已禁用: ${domain}`);
        } else {
          alert('该域名已被禁用');
        }
      }
    });
  };

  if (!config) {
    return <div>加载中...</div>;
  }

  return (
    <div className="popup-container">
      <div className="header">
        <h1>Easy Input</h1>
      </div>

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

      <div className="button-group">
        <button className="btn-primary" onClick={handleOpenOptions}>
          打开设置
        </button>
        <button className="btn-secondary" onClick={handleBlockCurrentPage}>
          禁用当前页面
        </button>
        <button className="btn-secondary" onClick={handleBlockCurrentDomain}>
          禁用当前域名
        </button>
      </div>

      <div className="current-page-info">{currentPageInfo}</div>
    </div>
  );
};

export default Popup;

