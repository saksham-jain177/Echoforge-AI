//block1 - React entry point bootstrapping EchoForge AI UI
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/global.css'

//block2 - Ensure #root exists before mounting
const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Missing root element. Please ensure index.html includes <div id="root"></div>.')
}

//block3 - Hydrate React tree with strict mode for better DX
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
