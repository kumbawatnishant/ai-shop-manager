import React from 'react'
import { Link } from 'react-router-dom'
import NotificationBell from './NotificationBell'

export default function Header(){
  const shopId = localStorage.getItem('shopId') || 1
  const userStr = localStorage.getItem('user')
  let user = null
  try { user = userStr ? JSON.parse(userStr) : null } catch (e) { user = null }

  function handleLogout(){
    localStorage.removeItem('token')
    localStorage.removeItem('shopId')
    localStorage.removeItem('user')
    delete window.axios
    window.location = '/login'
  }

  return (
    <header className="bg-white shadow-sm p-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-lg font-bold">AI Shop Manager</Link>
          <nav className="hidden sm:flex items-center gap-3 text-sm text-gray-700">
            <Link to={`/shop/${shopId}/dashboard`} className="px-3 py-2 rounded hover:bg-gray-100">Dashboard</Link>
            <Link to={`/shop/${shopId}/analytics`} className="px-3 py-2 rounded hover:bg-gray-100">Analytics</Link>
            <Link to={`/shop/${shopId}/inventory`} className="px-3 py-2 rounded hover:bg-gray-100">Inventory</Link>
            <Link to={`/shop/${shopId}/last-year`} className="px-3 py-2 rounded hover:bg-gray-100">Monthly Sales</Link>
            <Link to={`/shop/${shopId}/purchases`} className="px-3 py-2 rounded hover:bg-gray-100">Purchases</Link>
            <Link to={`/pos/${shopId}`} className="px-3 py-2 rounded hover:bg-gray-100">POS</Link>
            <Link to="/upload-excel" className="px-3 py-2 rounded hover:bg-gray-100">Upload</Link>
            <Link to="/ai-prediction" className="px-3 py-2 rounded bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100">AI Predict</Link>
            <Link to="/expenses" className="px-3 py-2 rounded hover:bg-gray-100 text-gray-700 font-medium">Expenses</Link>
            <Link to="/admin/shops" className="px-3 py-2 rounded hover:bg-gray-100 text-gray-600">Admin</Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <NotificationBell shopId={shopId} />
          {user ? (
            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-700">{user.name}</div>
              <button onClick={handleLogout} className="text-sm text-gray-600">Logout</button>
            </div>
          ) : (
            <Link to="/login" className="text-sm text-gray-600">Login</Link>
          )}
        </div>
      </div>
    </header>
  )
}
