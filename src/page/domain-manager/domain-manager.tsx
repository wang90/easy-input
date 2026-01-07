import React from 'react';
import { createRoot } from 'react-dom/client';
import DomainManager from '../../components/DomainManager';
import '../../style/index.css';

const container = document.getElementById('root') || document.body;
const root = createRoot(container);

root.render(
  <React.StrictMode>
    <DomainManager />
  </React.StrictMode>
);

