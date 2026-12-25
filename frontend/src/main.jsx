
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Register the KWIFT service worker globally.
// This allows PWA caching to work on every page.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/flood-push-sw.js')
      .then((registration) => {
        console.log('KWIFT service worker registered:', registration.scope)
      })
      .catch((error) => {
        console.error('KWIFT service worker registration failed:', error)
      })
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
