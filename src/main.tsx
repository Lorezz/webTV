import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ConfigPage } from './ConfigPage.tsx'

// The two pages are linked with normal page loads, so the TV always starts
// with the channels just saved
const isConfig = window.location.pathname.replace(/\/+$/, '') === '/config'

createRoot(document.getElementById('root')!).render(
  isConfig ? <ConfigPage /> : <App />
)
