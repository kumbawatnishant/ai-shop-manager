import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import axios from 'axios'
import App from './App'
import './index.css'

// if a token exists from a previous login, set the Authorization header globally
const token = localStorage.getItem('token')
if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token.trim()}`
// ensure axios points to backend during local dev
if (!axios.defaults.baseURL) {
  // use explicit localhost:4000 for backend API during development
  axios.defaults.baseURL = 'http://localhost:4000'
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
