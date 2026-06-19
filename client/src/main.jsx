import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Vault from './pages/Vault.jsx';
import { getToken } from './api.js';
import './styles.css';

function Protected({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/vault" element={<Protected><Vault /></Protected>} />
        <Route path="*" element={<Navigate to="/vault" replace />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
