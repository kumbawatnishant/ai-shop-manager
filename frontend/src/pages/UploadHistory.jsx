import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'

export default function UploadHistory() {
  const shopId = localStorage.getItem('shopId') || 1
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchHistory() {
      try {
        const res = await axios.get('/api/upload/history', { params: { shopId } })
        setLogs(res.data.items || [])
      } catch (e) { console.error(e) }
      setLoading(false)
    }
    fetchHistory()
  }, [shopId])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Upload History</h2>
        <Link to="/upload-excel" className="text-blue-600 hover:underline">Back to Upload</Link>
      </div>
      
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">File Name</th>
              <th className="p-3">Type</th>
              <th className="p-3">Status</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan="5" className="p-4">Loading...</td></tr> : logs.map(log => (
              <tr key={log.id} className="hover:bg-gray-50">
                <td className="p-3">{new Date(log.createdAt).toLocaleString()}</td>
                <td className="p-3 font-medium">{log.fileName || 'Unknown'}</td>
                <td className="p-3 uppercase text-xs font-bold text-gray-600">{log.uploadType}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${log.status==='success'?'bg-green-100 text-green-800':'bg-red-100 text-red-800'}`}>
                    {log.status}
                  </span>
                </td>
                <td className="p-3 text-gray-500">
                  {log.status === 'success' 
                    ? `${log.recordsProcessed} items, ${log.sheetsProcessed} sheets` 
                    : <span className="text-red-600">{log.errorMessage}</span>}
                </td>
              </tr>
            ))}
            {!loading && logs.length === 0 && <tr><td colSpan="5" className="p-4 text-center text-gray-500">No history found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}