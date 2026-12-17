import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { App } from './app/App';
import { queryClient } from './app/queryClient';
import './styles/index';

const rootElement = document.getElementById('app-root');
if (!rootElement) throw new Error('ไม่พบ #app-root สำหรับเริ่มต้น WMK Saraban React');

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
