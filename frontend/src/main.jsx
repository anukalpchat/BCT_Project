import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ContractsProvider } from './hooks/useContracts'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ContractsProvider>
      <App />
    </ContractsProvider>
  </StrictMode>,
)
