import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AuthProvider } from './app/contexts/AuthContext.js';
import { Toaster } from 'sonner';
import App from './app/App.js';
import { installConsoleNoiseFilter } from './app/utils/consoleNoiseFilter.js';
import './styles/index.css';

installConsoleNoiseFilter();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
