import React, { useState } from 'react'
import axios from 'axios'

export default function CartSidebar({ shopId, cart, setCart }){
  const [processing, setProcessing] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [receipt, setReceipt] = useState(null)

  const updateQty = (idx, delta) => {
    setCart(prev => {
      const copy = [...prev];
      copy[idx].qty += delta;
      if (copy[idx].qty <= 0) copy.splice(idx, 1);
      return copy;
    })
  }

  const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setProcessing(true);
    try {
      const items = cart.map(c => ({
        productId: c.productId,
        sizeLabel: c.sizeLabel,
        qty: c.qty,
        price: c.price,
      }));
      await axios.post('/api/sales', { shopId, items, paymentMethod });
      
      setReceipt({ items: [...cart], total, date: new Date().toLocaleString(), paymentMethod });
      setCart([]); 
    } catch (e) {
      console.error(e);
      alert('Checkout failed: ' + (e.response?.data?.error || e.message));
    }
    setProcessing(false);
  }

  return (
    <>
    <div className="w-96 bg-white flex flex-col shadow-xl z-10 border-l">
      <div className="p-4 border-b bg-gray-50 font-bold text-lg">Current Order</div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {cart.length === 0 && <div className="text-gray-400 text-center mt-10">Cart is empty</div>}
        {cart.map((item, i) => (
          <div key={`${item.productId}-${item.sizeLabel}`} className="flex justify-between items-center border-b pb-2">
            <div>
              <div className="font-semibold">{item.brand}</div>
              <div className="text-xs text-gray-500">{item.sizeLabel} @ ₹{item.price}</div>
            </div>
            <div className="flex items-center space-x-2">
              <button onClick={()=>updateQty(i, -1)} className="w-6 h-6 bg-gray-200 rounded hover:bg-gray-300">-</button>
              <span className="w-6 text-center">{item.qty}</span>
              <button onClick={()=>updateQty(i, 1)} className="w-6 h-6 bg-gray-200 rounded hover:bg-gray-300">+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="p-4 border-t bg-gray-50">
        <div className="mb-4">
          <label className="block text-xs text-gray-500 mb-1 uppercase font-bold">Payment Method</label>
          <select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)} className="w-full border p-2 rounded bg-white">
            <option>Cash</option>
            <option>UPI / QR Code</option>
            <option>Card</option>
          </select>
        </div>
        <div className="flex justify-between text-xl font-bold mb-4">
          <span>Total</span>
          <span>₹{total}</span>
        </div>
        <button 
          disabled={cart.length === 0 || processing}
          onClick={handleCheckout}
          className="w-full bg-blue-600 text-white py-3 rounded text-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
        >
          {processing ? 'Processing...' : 'Charge'}
        </button>
      </div>
    </div>

    {/* Receipt Modal */}
    {receipt && (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white p-6 rounded shadow-xl w-80 text-center">
          <div className="mb-4">
            <div className="text-2xl font-bold mb-1">Receipt</div>
            <div className="text-sm text-gray-500">{receipt.date}</div>
          </div>
          <div className="text-left text-sm mb-4 border-t border-b py-2 space-y-1">
            {receipt.items.map((it, i) => (
              <div key={i} className="flex justify-between">
                <span>{it.qty}x {it.brand} ({it.sizeLabel})</span>
                <span>{it.qty * it.price}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between font-bold text-lg mb-2"><span>Total</span><span>₹{receipt.total}</span></div>
          <div className="text-sm text-gray-500 mb-4">Paid via {receipt.paymentMethod}</div>
          <button onClick={()=>setReceipt(null)} className="bg-blue-600 text-white px-4 py-2 rounded w-full">Close / Print</button>
        </div>
      </div>
    )}
    </>
  )
}