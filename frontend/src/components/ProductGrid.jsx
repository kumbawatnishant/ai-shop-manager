import React, { useEffect, useState } from 'react'
import axios from 'axios'

export default function ProductGrid({ shopId, onAdd }){
  const [items, setItems] = useState([])
  const [q, setQ] = useState('')
  const [filterCat, setFilterCat] = useState('All')
  const [loading, setLoading] = useState(false)

  // Simple heuristic to categorize based on name since backend might not return explicit category yet
  const getCategory = (name) => {
    const n = name.toLowerCase();
    if (n.includes('beer') || n.includes('kingfisher') || n.includes('tuborg') || n.includes('carlsberg') || n.includes('heineken') || n.includes('bro code')) return 'Beer';
    if (n.includes('breezer') || n.includes('inacan') || n.includes('cocktail')) return 'RTD';
    return 'IMFL';
  }

  useEffect(()=>{ fetchStocks(); },[shopId])

  async function fetchStocks(){
    if (!shopId) return
    setLoading(true)
    try{
      const resp = await axios.get(`/api/stocks/shop/${shopId}`)
      setItems(resp.data || [])
    }catch(e){ console.error('fetchStocks', e.response ? e.response.data : e.message) }
    setLoading(false)
  }

  const filtered = items.filter(i => {
    if (!q) return true
    const s = q.toLowerCase()
    const brand = (i.product?.brand || '').toLowerCase();
    const matchesSearch = brand.includes(s) || (i.sizeLabel||'').toLowerCase().includes(s);
    
    if (filterCat === 'All') return matchesSearch;
    return matchesSearch && getCategory(brand || '') === filterCat;
  })

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex space-x-2">
          {['All', 'IMFL', 'Beer', 'RTD'].map(c => (
            <button key={c} onClick={()=>setFilterCat(c)} className={`px-3 py-1 rounded text-sm ${filterCat===c ? 'bg-gray-800 text-white':'bg-gray-200 text-gray-700'}`}>{c}</button>
          ))}
        </div>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search products or size" className="border rounded p-2 w-full md:w-1/2" />
        <button onClick={fetchStocks} className="ml-2 bg-blue-600 text-white px-3 py-2 rounded">Refresh</button>
      </div>
      {loading ? <div>Loading...</div> : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map(it => (
            <div key={`${it.productId}-${it.sizeLabel}`} className="bg-white p-3 rounded shadow flex flex-col">
              <div className="font-semibold text-sm">{it.product?.brand || 'Unknown'}</div>
              <div className="text-xs text-gray-600">{it.sizeLabel}</div>
              <div className="mt-2 flex-1">
                <div className="text-lg font-bold">Qty: {it.qty}</div>
                <div className="text-sm text-gray-700">MRP: ₹{it.mrp}</div>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <button onClick={()=>onAdd({ productId: it.productId, sizeLabel: it.sizeLabel, price: it.mrp, brand: it.product?.brand })} className="bg-green-600 text-white px-3 py-1 rounded">Add</button>
                <button onClick={async()=>{ navigator.clipboard?.writeText(it.product?.brand || '') }} title="Copy name" className="text-xs text-gray-500">Copy</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
