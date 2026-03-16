import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

export default function AdminShops(){
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', address: '', contactEmail: '' })
  const [isCreating, setIsCreating] = useState(false)

  useEffect(() => { fetchShops() }, [])

  async function fetchShops(){
    setLoading(true)
    try {
      // Use query param or endpoint that lists all
      const res = await axios.get('/api/shops')
      setShops(res.data.items || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  async function createShop(e){
    e.preventDefault()
    try {
      const res = await axios.post('/api/shops', form)
      setShops([...shops, res.data.item])
      setIsCreating(false)
      setForm({ name: '', address: '', contactEmail: '' })
    } catch (e) { alert(e.response?.data?.error || e.message) }
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Manage Shops</h2>
        <button onClick={()=>setIsCreating(!isCreating)} className="bg-blue-600 text-white px-4 py-2 rounded shadow">
          {isCreating ? 'Cancel' : 'Add Shop'}
        </button>
      </div>

      {isCreating && (
        <form onSubmit={createShop} className="bg-white p-4 rounded shadow mb-6 max-w-lg">
          <h3 className="font-semibold mb-3">New Shop Details</h3>
          <input placeholder="Shop Name" className="w-full border p-2 mb-2 rounded" value={form.name} onChange={e=>setForm({...form, name: e.target.value})} required />
          <input placeholder="Address" className="w-full border p-2 mb-2 rounded" value={form.address} onChange={e=>setForm({...form, address: e.target.value})} />
          <input placeholder="Manager Email" className="w-full border p-2 mb-2 rounded" value={form.contactEmail} onChange={e=>setForm({...form, contactEmail: e.target.value})} />
          <button className="bg-green-600 text-white px-4 py-2 rounded">Create</button>
        </form>
      )}

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full text-left">
          <thead className="bg-gray-100 border-b">
            <tr><th className="p-4">Name</th><th className="p-4">Address</th><th className="p-4">Contact</th><th className="p-4">Actions</th></tr>
          </thead>
          <tbody className="divide-y">
            {loading && <tr><td colSpan="4" className="p-4">Loading...</td></tr>}
            {shops.map(s => (
              <tr key={s.id}>
                <td className="p-4 font-medium">{s.name}</td>
                <td className="p-4 text-gray-500">{s.address}</td>
                <td className="p-4 text-gray-500">{s.contactEmail}</td>
                <td className="p-4">
                  <Link to={`/shop/${s.id}/dashboard`} className="text-blue-600 hover:underline mr-3">Dashboard</Link>
                  <Link to={`/pos/${s.id}`} className="text-green-600 hover:underline">POS</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
