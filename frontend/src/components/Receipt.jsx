import React, { useRef } from 'react'

export default function Receipt({ sale, onClose }){
  const ref = useRef()
  const doPrint = () => {
    // open new window and print receipt content
    const content = ref.current.innerHTML
    const w = window.open('', '_blank', 'width=600,height=800')
    w.document.write('<html><head><title>Receipt</title><style>body{font-family:Arial,sans-serif;padding:20px}</style></head><body>')
    w.document.write(content)
    w.document.write('</body></html>')
    w.document.close()
    w.focus()
    setTimeout(()=>{ w.print(); w.close(); }, 300)
  }

  const { items = [], total = 0, payment = {} } = sale || {}

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded shadow p-4 w-96 max-h-[90vh] overflow-auto">
        <div ref={ref}>
          <h3 className="text-lg font-bold">Receipt</h3>
          <div className="text-sm text-gray-600">Thank you for your purchase</div>
          <div className="mt-3">
            <table className="w-full text-sm">
              <thead><tr><th className="text-left">Item</th><th>Qty</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {items.map((it,idx)=> (
                  <tr key={idx}><td>{it.brand || it.productId} {it.sizeLabel}</td><td>{it.qty}</td><td className="text-right">₹{(it.price||0)*it.qty}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 text-right font-semibold">Total: ₹{total}</div>
            <div className="text-sm text-gray-600">Payment: {payment.method} — Tendered: ₹{payment.tendered || 0}</div>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <button onClick={doPrint} className="flex-1 bg-blue-600 text-white px-3 py-2 rounded">Print</button>
          <button onClick={onClose} className="flex-1 bg-gray-200 px-3 py-2 rounded">Close</button>
        </div>
      </div>
    </div>
  )
}
