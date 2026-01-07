import React from 'react';
import { createRoot } from 'react-dom/client';
import Options from '../../components/Options';
import '../../style/index.css';

const container = document.getElementById('root') || document.body;
const root = createRoot(container);

root.render(
  <React.StrictMode>
    <Options />
  </React.StrictMode>
);

