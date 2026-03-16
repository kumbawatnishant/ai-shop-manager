import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Login from './pages/Login'
import AdminShops from './pages/AdminShops'
import ShopDashboard from './pages/ShopDashboard'
import UploadExcel from './pages/UploadExcel'
import POS from './pages/POS'
import Expenses from './pages/Expenses'
import UploadHistory from './pages/UploadHistory'
import Notifications from './pages/Notifications'
import Analytics from './pages/Analytics'
import Inventory from './pages/Inventory'
import ProtectedRoute from './components/ProtectedRoute'
import Header from './components/Header'
import AdminExpenses from './pages/AdminExpenses'
import PredictStock from './pages/PredictStock'
import LastYearSales from './pages/LastYearSales'
import Purchases from './pages/Purchases'

export default function App(){
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/admin/shops" element={<AdminShops />} />
          <Route path="/shop/:id/dashboard" element={<ShopDashboard />} />
          <Route path="/shop/:id/analytics" element={<Analytics />} />
          <Route path="/shop/:id/inventory" element={<Inventory />} />
          <Route path="/shop/:id/last-year" element={<LastYearSales />} />
          <Route path="/shop/:id/purchases" element={<Purchases />} />
          <Route path="/upload-excel" element={<UploadExcel />} />
          <Route path="/upload-history" element={<UploadHistory />} />
          <Route path="/pos/:shopId" element={<POS />} />
          <Route path="/expenses/:shopId" element={<Expenses />} />
          <Route path="/expenses" element={<AdminExpenses />} />
          <Route path="/ai-prediction" element={<PredictStock />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>
        <Route path="/" element={<Login />} />
      </Routes>
    </div>
  )
}
