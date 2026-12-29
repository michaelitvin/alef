import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import LetterPopApp from './LetterPopApp'
import '../styles/fonts.css'
import './letterpop.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LetterPopApp />
  </StrictMode>,
)
