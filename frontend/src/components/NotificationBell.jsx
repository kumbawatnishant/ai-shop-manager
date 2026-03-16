import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

export default function NotificationBell({ shopId=1 }){
  const [count, setCount] = useState(0)
  const [items, setItems] = useState([])

  useEffect(()=>{ fetchNotifications(); },[shopId])

  async function fetchNotifications(){
    if (!shopId) return
    try{
      const resp = await axios.get('/api/notifications', { params: { shopId } })
      const j = resp.data
      if (j && j.items) {
        const unseen = j.items.filter(i => !i.seen).length;
        setCount(unseen);
        setItems(j.items.slice(0,5));
      }
    }catch(e){ console.error('notif fetch', e.response ? e.response.data : e.message) }
  }

  return (
    <div className="relative">
      <Link to="/notifications" onClick={()=>setCount(0)} className="inline-flex items-center px-3 py-2 rounded hover:bg-gray-100">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a6 6 0 00-6 6v3.586l-1.707 1.707A1 1 0 003 15h14a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6z"/></svg>
        {count > 0 && <span className="ml-1 inline-block bg-red-600 text-white text-xs px-2 py-0.5 rounded-full">{count}</span>}
      </Link>
    </div>
  )
}
