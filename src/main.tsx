import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initAppCheckIfConfigured } from '@/lib/firebase/client';
import './styles/index.css';
import App from './App';

initAppCheckIfConfigured();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
