import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installCopyCleanup } from './lib/bidi';
import './styles/design.css';
import './styles/cert.css';

installCopyCleanup();

const root = document.getElementById('root');
if (!root) throw new Error('#root element is missing from index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
