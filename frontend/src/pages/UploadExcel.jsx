import React, { useState } from 'react'
import { read, utils } from 'xlsx'
import axios from 'axios'
import { Link } from 'react-router-dom'

export default function UploadExcel(){
  const [file, setFile] = useState(null)
  const [type, setType] = useState('stock') // stock or sales
  const [detectedType, setDetectedType] = useState(null)
  const [preview, setPreview] = useState([])

  const onFile = e => {
    const f = e.target.files[0];
    setFile(f);
    
    // "AI" Heuristic to detect file type based on name or content
    const name = f.name.toLowerCase();
    if (name.includes('sale') || name.includes('sold') || name.includes('out')) {
      setDetectedType('Sales Report');
      setType('sales');
    } else if (name.includes('month') || name.includes('history')) {
      setDetectedType('Monthly Sales Report');
      setType('monthly_sales');
    } else if (name.includes('master') || name.includes('unified')) {
      setDetectedType('Master Ledger Feed');
      setType('master');
    } else if (name.includes('stock') || name.includes('purchase') || name.includes('in')) {
      setDetectedType('Stock Update');
      setType('stock');
    } else {
      setDetectedType('Unknown');
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = read(evt.target.result, { type: 'array' });
      const rows = utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      setPreview(rows);
      
      // Check headers for specific 4-column format detection if needed
      if (rows.length > 0) {
        // Scan first few rows for keywords to detect Sales Report
        const previewStr = JSON.stringify(rows.slice(0, 10)).toLowerCase();
        if (previewStr.includes('amount') || previewStr.includes('total amount') || previewStr.includes('stock out')) {
          setDetectedType('Sales Report (Auto-Detected)');
          setType('sales');
        }
      }
    };
    reader.readAsArrayBuffer(f);
  }

  const upload = async () => {
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      // result is "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,UEsDBBQABgA..."
      // we only need the part after the comma
      const base64 = reader.result.split(',')[1];
      const token = localStorage.getItem('token');
      try {
        const r = await axios.post('/api/upload/excel', { fileBase64: base64, type, fileName: file.name }, { headers: { Authorization: `Bearer ${token}` } });
        alert('Uploaded: ' + JSON.stringify(r.data));
      } catch (err) {
        alert('Upload failed: ' + (err.response?.data?.error || err.message));
      }
    };
  }
  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Upload Excel</h2>
        <Link to="/upload-history" className="text-sm text-blue-600 hover:underline">View Upload History</Link>
      </div>
      <div className="text-sm text-gray-600 mb-4">
        AI will analyze headers and filename to determine if this is <strong>Inventory Stock</strong> or <strong>Daily Sales</strong>.
      </div>
      
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Slot 1: Stock Update */}
        <div onClick={()=>setType('stock')} className={`p-4 border rounded cursor-pointer ${type==='stock'?'border-blue-600 bg-blue-50':'bg-white'}`}>
          <h3 className="font-bold mb-1">Stock Update</h3>
          <p className="text-xs text-gray-500">Upload current inventory snapshot. Increases stock quantity.</p>
        </div>
        {/* Slot 2: Sales Log */}
        <div onClick={()=>setType('sales')} className={`p-4 border rounded cursor-pointer ${type==='sales'?'border-blue-600 bg-blue-50':'bg-white'}`}>
          <h3 className="font-bold mb-1">Daily Sales Log</h3>
          <p className="text-xs text-gray-500">Upload sales reports (single or multiple sheets). Decreases stock & records history.</p>
        </div>
        {/* Slot 3: Monthly Sales */}
        <div onClick={()=>setType('monthly_sales')} className={`p-4 border rounded cursor-pointer ${type==='monthly_sales'?'border-blue-600 bg-blue-50':'bg-white'}`}>
          <h3 className="font-bold mb-1">Monthly Sales Log</h3>
          <p className="text-xs text-gray-500">Upload historical monthly sales. Each sheet represents a month. Does not decrease stock.</p>
        </div>
        {/* Slot 4: Master Ledger */}
        <div onClick={()=>setType('master')} className={`p-4 border rounded cursor-pointer ${type==='master'?'border-blue-600 bg-blue-50':'bg-white'}`}>
          <h3 className="font-bold mb-1">Master Ledger Feed</h3>
          <p className="text-xs text-gray-500">Unified sheet with Product, Size, Stock, Sales, and Purchases in one row.</p>
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded border mb-4">
        <label className="block mb-2 font-semibold">Select Excel File</label>
        <input type="file" accept=".xlsx,.xls" onChange={onFile} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
        {file && <div className="mt-2 text-sm text-gray-600">Detected from filename: <span className="font-bold">{detectedType}</span></div>}
        <button onClick={upload} className="mt-4 bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 disabled:opacity-50" disabled={!file}>Upload & Process</button>
      </div>

      <h3 className="font-semibold text-sm">Data Preview (First Sheet, First 10 Rows)</h3>
      <div className="mt-2 bg-white p-4 rounded shadow max-h-96 overflow-auto border">
        <pre>{JSON.stringify(preview.slice(0,10), null, 2)}</pre>
      </div>

    </div>
  )
}
