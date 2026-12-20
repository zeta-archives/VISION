import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AcademicProvider } from './contexts/AcademicContext'
import { AuthProvider } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <AcademicProvider>
          <App />
        </AcademicProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
