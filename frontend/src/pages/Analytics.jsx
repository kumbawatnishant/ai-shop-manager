import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function Analytics(){
  const { id } = useParams()
  const [stats, setStats] = useState({ dailySales: [], deadStock: [] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load(){
      try {
        const salesReq = axios.get('/api/sales/daily', { params: { shopId: id } });
        const deadReq = axios.get('/api/sales/dead-stock', { params: { shopId: id } });
        
        const [sRes, dRes] = await Promise.all([salesReq, deadReq]);
        setStats({ dailySales: sRes.data.items || [], deadStock: dRes.data.items || [] })
      } catch(e){ console.error(e) }
      setLoading(false)
    }
    if(id) load()
  }, [id])

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Analytics & Insights</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-4">Weekly Sales Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.dailySales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="amount" fill="#4F46E5" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-semibold mb-4 text-red-600">Potential Dead Stock</h3>
          <p className="text-sm text-gray-500 mb-2">High quantity items with low recent movement.</p>
          <div className="overflow-auto max-h-72">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50"><tr><th className="p-2">Product</th><th className="p-2">Size</th><th className="p-2">Qty</th></tr></thead>
              <tbody>
                {stats.deadStock.map((s,i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2">{s.product?.brand || 'Unknown'}</td>
                    <td className="p-2">{s.sizeLabel}</td>
                    <td className="p-2 font-bold">{s.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}