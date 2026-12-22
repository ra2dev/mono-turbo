import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HomePage } from '../pages/home'

import './css/normalize.css'
import '@repo/ui/styles.css'

const container = document.getElementById('root')
if (!container) throw new Error('#root not found')

createRoot(container).render(
  <StrictMode>
    <HomePage />
  </StrictMode>
)
