import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ShoesApp } from './ShoesApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ShoesApp />
  </StrictMode>,
)
