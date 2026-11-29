import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { spracheVonHier } from './lib/sprache/sprache';
import { uebersetzen } from './lib/sprache/uebersetzen';

// Englisch (J62): das Wörterbuch legt sich über das DOM, bevor React malt, und
// folgt jeder Änderung. Deutsch ist die Quelle und braucht nichts.
const sprache = spracheVonHier();
document.documentElement.lang = sprache;
if (sprache === 'en') uebersetzen(document);

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
