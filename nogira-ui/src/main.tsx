import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';
import { setupAuthInterceptor } from './utils/auth';

const container = document.getElementById('root')!;
const root = createRoot(container);
const queryClient = new QueryClient();

// Set up global auth interceptor for token expiry
setupAuthInterceptor();

root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);


