import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3800,
            style: {
              background: '#0c2344',
              color: '#ffffff',
              borderRadius: '0.75rem',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 10px 25px -5px rgba(7, 22, 43, 0.35)',
              fontSize: '0.875rem',
              fontWeight: '500',
              padding: '12px 16px',
            },
            success: {
              iconTheme: {
                primary: '#169c65',
                secondary: '#ffffff',
              },
            },
            error: {
              style: {
                background: '#991b1b',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.12)',
              },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
