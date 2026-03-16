import React, { useState, useEffect } from 'react'

export default function PaymentModal({ total = 0, onClose, onConfirm }){
  const [method, setMethod] = useState('cash')
  // store tendered as a string to support decimals and editing
  const [tenderedStr, setTenderedStr] = useState(String(total ? Number(total).toFixed(2) : ''))

  useEffect(() => {
    // update initial tendered when total changes
    setTenderedStr(String(total ? Number(total).toFixed(2) : ''))
  }, [total])

  const appendChar = (ch) => {
    // prevent multiple dots
    if (ch === '.' && tenderedStr.includes('.')) return
    // limit to two decimals
    if (tenderedStr.includes('.')) {
      const decimals = tenderedStr.split('.')[1] || ''
      if (decimals.length >= 2 && ch !== 'del' && ch !== 'C') return
    }
    if (tenderedStr === '0' && ch !== '.') {
      setTenderedStr(ch)
    } else {
      setTenderedStr(prev => (prev || '') + ch)
    }
  }

  const handleKey = (k) => {
    if (k === 'del') {
      setTenderedStr(prev => prev ? prev.slice(0, -1) : '')
    } else if (k === 'C') {
      setTenderedStr('')
    } else if (k === '00') {
      // append double zero if no decimal or space for it
      if (tenderedStr.includes('.')) {
        // if decimals allow, append '00' but ensure max 2 decimals
        const decimals = tenderedStr.split('.')[1] || ''
        if (decimals.length === 0) setTenderedStr(prev => prev + '00')
        else if (decimals.length === 1) setTenderedStr(prev => prev + '0')
      } else {
        setTenderedStr(prev => (prev || '') + '00')
      }
    } else {
      appendChar(k)
    }
  }

  const tendered = parseFloat(tenderedStr) || 0
  const change = Math.max(0, tendered - Number(total || 0))

  useEffect(() => {
    function onKey(e) {
      // map physical keys to keypad actions
      if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm && onConfirm({ method, tendered })
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose && onClose()
        return
      }
      if (e.key === 'Backspace') { e.preventDefault(); handleKey('del'); return }
      if (e.key === 'Delete') { e.preventDefault(); handleKey('C'); return }
      // numeric keys and dot
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); handleKey(e.key); return }
      if (e.key === '.' || e.key === ',') { e.preventDefault(); handleKey('.'); return }
      // Numpad support
      if (e.code && e.code.startsWith('Numpad')) {
        if (e.code === 'NumpadDecimal') { e.preventDefault(); handleKey('.'); return }
        const m = e.code.match(/Numpad(\d)/)
        if (m) { e.preventDefault(); handleKey(m[1]); return }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tenderedStr, method, total])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded shadow p-4 w-96">
        <h3 className="font-semibold">Payment</h3>
        <div className="mt-2">Total: <strong>₹{Number(total).toFixed(2)}</strong></div>
        <div className="mt-2">
          <label className="text-sm">Method</label>
          <div className="flex gap-2 mt-1">
            <button onClick={()=>setMethod('cash')} className={`px-3 py-1 rounded ${method==='cash' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>Cash</button>
            <button onClick={()=>setMethod('card')} className={`px-3 py-1 rounded ${method==='card' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>Card</button>
            <button onClick={()=>setMethod('upi')} className={`px-3 py-1 rounded ${method==='upi' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>UPI</button>
          </div>
        </div>

        <div className="mt-3">
          <label className="text-sm">Tendered</label>
          <div className="text-2xl font-mono mt-1">₹{tenderedStr || '0.00'}</div>
          <div className="text-sm text-gray-600">Change: ₹{change.toFixed(2)}</div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {['1','2','3','4','5','6','7','8','9','0','.','00','C'].map(k => (
            <button key={k} onClick={()=>handleKey(k)} className="p-3 bg-gray-100 rounded">{k}</button>
          ))}
          <button onClick={()=>handleKey('del')} className="col-span-3 mt-1 p-2 bg-yellow-100 rounded">Delete</button>
        </div>

        <div className="mt-4 flex gap-2">
          <button onClick={()=>{ onConfirm && onConfirm({ method, tendered }); }} className="flex-1 bg-green-600 text-white px-3 py-2 rounded">Confirm</button>
          <button onClick={onClose} className="flex-1 bg-gray-200 px-3 py-2 rounded">Cancel</button>
        </div>
      </div>
    </div>
  )
}
