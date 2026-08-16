import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

import './css/normalize.css'
import '@repo/ui/styles.css'

const container = document.getElementById('root')
if (!container) throw new Error('#root not found')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>
)
