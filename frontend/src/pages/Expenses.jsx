import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

export default function Expenses(){
  const { shopId } = useParams();
  const [expenses, setExpenses] = useState([])
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0,10), amount: '', category: 'Cash Deposit', note: '' })
  const [proof, setProof] = useState(null)

  // In a real app, this would fetch from GET /api/expenses?shopId=...
  // mimicking local state for now as backend route needs to be created
  useEffect(() => {
    const saved = localStorage.getItem(`expenses_${shopId}`)
    if (saved) setExpenses(JSON.parse(saved))
  }, [shopId])

  const save = async () => {
    if (!form.amount) return alert('Amount required');
    
    // Simulate file upload
    let proofUrl = null;
    if (proof) {
      // In real backend: formData.append('file', proof); await axios.post(...)
      proofUrl = "Uploaded_" + proof.name; 
    }

    const newExp = { 
      id: Date.now(), 
      shopId, 
      ...form, 
      proofUrl, 
      createdAt: new Date().toISOString() 
    };

    // Optimistic update
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    localStorage.setItem(`expenses_${shopId}`, JSON.stringify(updated));
    
    // Reset form
    setForm({ ...form, amount: '', note: '' });
    setProof(null);
    alert('Expense recorded');
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Expenses & Cash Entry</h2>
      
      <div className="bg-white p-4 rounded shadow mb-6">
        <h3 className="font-semibold mb-3">Add Entry</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="text-xs text-gray-500">Date</label><input type="date" className="w-full border p-2 rounded" value={form.date} onChange={e=>setForm({...form, date: e.target.value})} /></div>
          <div><label className="text-xs text-gray-500">Category</label>
            <select className="w-full border p-2 rounded" value={form.category} onChange={e=>setForm({...form, category: e.target.value})}>
              <option>Cash Deposit</option><option>Salary</option><option>Utility Bill</option><option>Maintenance</option><option>Inventory Purchase</option><option>Other</option>
            </select>
          </div>
          <div><label className="text-xs text-gray-500">Amount (₹)</label><input type="number" className="w-full border p-2 rounded" value={form.amount} onChange={e=>setForm({...form, amount: e.target.value})} placeholder="0.00" /></div>
          <div><label className="text-xs text-gray-500">Proof (Image/PDF)</label><input type="file" className="w-full border p-1 rounded" onChange={e=>setProof(e.target.files[0])} /></div>
          <div className="md:col-span-2"><label className="text-xs text-gray-500">Note</label><input className="w-full border p-2 rounded" value={form.note} onChange={e=>setForm({...form, note: e.target.value})} placeholder="Description..." /></div>
        </div>
        <button onClick={save} className="mt-4 bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700">Record Expense</button>
      </div>

      <div className="bg-white rounded shadow overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-gray-600"><tr><th className="p-3">Date</th><th className="p-3">Category</th><th className="p-3">Note</th><th className="p-3">Proof</th><th className="p-3 text-right">Amount</th></tr></thead>
          <tbody className="divide-y">
            {expenses.map(ex => (
              <tr key={ex.id}>
                <td className="p-3">{ex.date}</td>
                <td className="p-3"><span className={`px-2 py-1 rounded text-xs ${ex.category==='Cash Deposit'?'bg-green-100 text-green-800':'bg-red-100 text-red-800'}`}>{ex.category}</span></td>
                <td className="p-3 text-gray-600">{ex.note || '-'}</td>
                <td className="p-3 text-blue-600">{ex.proofUrl ? 'View' : '-'}</td>
                <td className="p-3 text-right font-bold">₹{ex.amount}</td>
              </tr>
            ))}
            {expenses.length === 0 && <tr><td colSpan="5" className="p-4 text-center text-gray-500">No records found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
