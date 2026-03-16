import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'

export default function HistorySales(){
  const { id } = useParams()
  const shopId = id || 1
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [data, setData] = useState({ items: [], summary: { totalRevenue: 0, totalUnits: 0 } })
  const [loading, setLoading] = useState(false)

  const months = [
    {v:1, l:'January'}, {v:2, l:'February'}, {v:3, l:'March'}, {v:4, l:'April'},
    {v:5, l:'May'}, {v:6, l:'June'}, {v:7, l:'July'}, {v:8, l:'August'},
    {v:9, l:'September'}, {v:10, l:'October'}, {v:11, l:'November'}, {v:12, l:'December'}
  ];

  const years = [2023, 2024, 2025, 2026];

  useEffect(() => {
    fetchHistory()
  }, [shopId, year, month])

  async function fetchHistory(){
    setLoading(true)
    try {
      const res = await axios.get('/api/sales/monthly', { params: { shopId, year, month } })
      setData(res.data)
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold">Historical Sales Data</h2>
        <div className="flex gap-2 items-center">
          <select value={year} onChange={e=>setYear(Number(e.target.value))} className="border p-2 rounded">
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select value={month} onChange={e=>setMonth(Number(e.target.value))} className="border p-2 rounded">
            {months.map(m => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
          <Link to="/upload-excel" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 ml-2">Upload Sales</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white p-4 rounded shadow border-l-4 border-green-500">
          <div className="text-sm text-gray-500">Total Revenue ({months[month-1].l} {year})</div>
          <div className="text-2xl font-bold">₹{data.summary.totalRevenue.toLocaleString()}</div>
        </div>
        <div className="bg-white p-4 rounded shadow border-l-4 border-blue-500">
          <div className="text-sm text-gray-500">Total Units Sold</div>
          <div className="text-2xl font-bold">{data.summary.totalUnits.toLocaleString()}</div>
        </div>
      </div>

      <div className="bg-white shadow rounded overflow-hidden">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-gray-50">
            <tr><th className="p-3">Product</th><th className="p-3">Size</th><th className="p-3 text-right">Qty</th><th className="p-3 text-right">Amount</th></tr>
          </thead>
          <tbody className="divide-y">
            {loading && <tr><td colSpan="4" className="p-4 text-center">Loading...</td></tr>}
            {!loading && data.items.length === 0 && <tr><td colSpan="4" className="p-4 text-center text-gray-500">No records found for this period.</td></tr>}
            {data.items.map((item, idx) => (
              <tr key={idx} className="hover:bg-gray-50">
                <td className="p-3 font-medium">{item.name}</td>
                <td className="p-3 text-gray-600">{item.size}</td>
                <td className="p-3 text-right font-bold">{item.qty}</td>
                <td className="p-3 text-right text-green-700">₹{item.amount.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}