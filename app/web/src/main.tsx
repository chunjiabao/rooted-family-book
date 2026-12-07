import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Rooted } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Rooted />
  </StrictMode>,
);
