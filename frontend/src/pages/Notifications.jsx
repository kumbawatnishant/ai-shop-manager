import React, { useEffect, useState } from 'react'
import axios from 'axios'

export default function Notifications(){
  const shopId = localStorage.getItem('shopId') || 1
  const [items, setItems] = useState([])

  useEffect(()=>{ fetchList() },[])

  async function fetchList(){
    if (!shopId) return
    try{
      const resp = await axios.get('/api/notifications', { params: { shopId } })
      const j = resp.data
      if (j && j.items) setItems(j.items)
    }catch(e){ console.error('fetch notifications', e.response ? e.response.data : e.message) }
  }

  async function markSeen(id){
    try{
      await axios.post('/api/notifications/mark-seen', { id })
      setItems(items.map(i => i.id === id ? { ...i, seen: true } : i));
    }catch(e){ console.error('mark seen', e.response ? e.response.data : e.message) }
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold">Notifications</h2>
      <div className="mt-4 bg-white p-4 rounded shadow">
        {items.length === 0 && <div className="text-sm text-gray-500">No notifications</div>}
        {items.length > 0 && (
          <ul className="space-y-3">
            {items.map(n => (
              <li key={n.id} className={`p-3 border rounded ${n.seen? 'bg-gray-50':''}`}>
                <div className="font-semibold">{n.title}</div>
                <div className="text-sm text-gray-700">{n.message}</div>
                <div className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleString()}</div>
                {!n.seen && <button onClick={()=>markSeen(n.id)} className="mt-2 text-sm text-blue-600">Mark seen</button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
