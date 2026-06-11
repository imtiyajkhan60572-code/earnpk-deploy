import React from 'react'
import ReactDOM from 'react-dom/client'
import UserApp from './UserApp.jsx'
import AdminApp from './AdminApp.jsx'

const isAdmin = window.location.pathname.startsWith('/admin')

ReactDOM.createRoot(document.getElementById('root')).render(
  isAdmin ? <AdminApp /> : <UserApp />
)
