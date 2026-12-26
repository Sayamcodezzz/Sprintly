import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import './styles/global.css'
import './styles/dashboard.css'
import './styles/workspace.css'
import './styles/channel-details.css'
import './styles/auth.css'
import './styles/tasks.css'
import './styles/team.css'
import './styles/projects.css'
import './styles/assistant.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
