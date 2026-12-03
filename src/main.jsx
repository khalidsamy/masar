import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './cert.css';
import './design.css';
import './data/content.js';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>
);
