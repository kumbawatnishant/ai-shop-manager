import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

export default function Inventory(){
  const { id } = useParams()
  const shopId = id || 1
  const [matrix, setMatrix] = useState([])
  const [loading, setLoading] = useState(true)
  const today = new Date().toISOString().slice(0, 10);
  const [viewMode, setViewMode] = useState({ mode: 'date', date: today });

  // Define the standard sizes and their display labels
  const sizeConfig = [
    { label: '750ml', title: 'Qts' },
    { label: '375ml', title: 'Pint' },
    { label: '180ml', title: 'Nips' },
    { label: '200ml', title: '200ml' }
  ];

  // Configuration for JK Desi section
  const jkSizeConfig = [
    { label: '750ml', title: '750ml' },
    { label: '375ml', title: '375ml' },
    { label: '250ml', title: '250ml' },
    { label: '180ml', title: '180ml' }
  ];

  // Configuration for Beer section
  const beerSizeConfig = [
    { label: '650ml', title: '650ml' },
    { label: '500ml', title: '500ml' },
    { label: '330ml', title: '330ml' }
  ];

  useEffect(()=>{
    setLoading(true)
    
    const params = { shopId };
    if (viewMode.mode === 'date' && viewMode.date) {
      params.date = viewMode.date;
    } else {
      params.days = viewMode.days;
    }

    // Fetch Current Stocks and Sales Summary (Last 7 days)
    const stocksP = axios.get(`/api/stocks/shop/${shopId}`).then(r=>r.data).catch(()=>([]));
    const salesP = axios.get('/api/sales/summary', { params }).then(r=>r.data).catch(()=>({ items: {} }));

    Promise.all([stocksP, salesP]).then(([s, salesData])=>{
      const stocksList = Array.isArray(s) ? s : (s.items || [])
      const salesMap = salesData.items || {}; // Key: "productId_sizeLabel"

      // Pivot Data: Group by Product ID
      const grouped = {};

      stocksList.forEach(item => {
        const pid = item.productId;
        if (!grouped[pid]) {
          grouped[pid] = {
            id: pid,
            name: item.product?.brand || item.product?.name || 'Unknown',
            sizes: {},
            totalSaleVal: 0
          };
        }
        
        // Get sales info for this specific product/size
        const saleKey = `${pid}_${item.sizeLabel}`;
        const saleInfo = salesMap[saleKey] || { qty: 0, amount: 0 };

        grouped[pid].sizes[item.sizeLabel] = {
          mrp: item.mrp,
          stock: item.qty,
          out: saleInfo.qty,
          amount: saleInfo.amount
        };
        
        grouped[pid].totalSaleVal += saleInfo.amount;
      });

      setMatrix(Object.values(grouped));
      setLoading(false)
    }).catch((e)=>{ console.error(e); setLoading(false) })
  },[shopId, viewMode])

  const getCategory = (name) => {
    const n = (name || '').toLowerCase();
    if (n.includes('beer') || n.includes('kingfisher') || n.includes('tuborg') || n.includes('carlsberg') || n.includes('heineken') || n.includes('bro code') || n.includes('god father') || n.includes('inacan') || n.includes('breezer') || n.includes('bacardi+')) return 'Beer'; 
    if (n.includes('jk ')) return 'JK';
    return 'IMFL';
  }

  // Define items first
  const jkItems = matrix.filter(r => getCategory(r.name) === 'JK');
  const beerItems = matrix.filter(r => getCategory(r.name) === 'Beer');
  const imflItems = matrix.filter(r => getCategory(r.name) === 'IMFL');

  // Helper to sum up visible sales for a list of items based on their config
  const sumVisibleSales = (items, config) => {
    return items.reduce((acc, row) => {
      const rowSum = config.reduce((sum, sz) => sum + (row.sizes[sz.label]?.amount || 0), 0);
      return acc + rowSum;
    }, 0);
  };

  // Recalculate Grand Total based only on visible tables
  const grandTotal = 
    sumVisibleSales(imflItems, sizeConfig) + 
    sumVisibleSales(beerItems, beerSizeConfig) + 
    sumVisibleSales(jkItems, jkSizeConfig);

  const handleDateChange = (e) => {
    if (e.target.value) {
      setViewMode({ mode: 'date', date: e.target.value });
    } else {
      // If date is cleared, go back to default 7-day view
      setViewMode({ mode: 'range', days: 7 });
    }
  };

  const getTitle = () => {
    if (viewMode.mode === 'date' && viewMode.date) {
      return `Inventory & Sales for ${viewMode.date}`;
    }
    return `Inventory & Sales (Last ${viewMode.days} Days)`;
  };

  const renderTable = (items, config, title) => {
    // Calculate totals only for visible columns
    const calculateRowTotal = (row) => {
      return config.reduce((sum, sz) => sum + (row.sizes[sz.label]?.amount || 0), 0);
    };

    return (
    <div className="bg-white shadow rounded-lg overflow-x-auto mb-8">
      <div className="p-3 bg-gray-50 border-b font-bold text-gray-700">{title}</div>
      <table className="min-w-full text-left border-collapse text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th rowSpan="2" className="p-2 border sticky left-0 bg-gray-100 z-10 font-bold text-gray-700 w-12 text-center">S.No</th>
            <th rowSpan="2" className="p-2 border sticky left-12 bg-gray-100 z-10 font-bold text-gray-700 min-w-[200px]">Product Name</th>
            
            <th colSpan={config.length} className="p-2 border text-center font-bold bg-gray-50 text-gray-700">MRP</th>
            <th colSpan={config.length} className="p-2 border text-center font-bold bg-blue-50 text-blue-800">Stock Out (Qty)</th>
            <th colSpan={config.length} className="p-2 border text-center font-bold bg-green-50 text-green-800">Sales Amount</th>
            <th colSpan={config.length} className="p-2 border text-center font-bold bg-yellow-50 text-yellow-800">Stock Status</th>
            
            <th rowSpan="2" className="p-2 border font-bold text-gray-700 text-right min-w-[100px]">Total Sale</th>
          </tr>
          <tr>
            {config.map(sz => <th key={`mrp-${sz.label}`} className="p-1 border text-center text-xs text-gray-500 bg-gray-50">{sz.title}</th>)}
            {config.map(sz => <th key={`out-${sz.label}`} className="p-1 border text-center text-xs text-blue-600 bg-blue-50">{sz.title}</th>)}
            {config.map(sz => <th key={`amt-${sz.label}`} className="p-1 border text-center text-xs text-green-600 bg-green-50">{sz.title}</th>)}
            {config.map(sz => <th key={`stk-${sz.label}`} className="p-1 border text-center text-xs text-yellow-600 bg-yellow-50">{sz.title}</th>)}
          </tr>
        </thead>
        <tbody>
          {items.map((row, idx) => {
            const rowTotal = calculateRowTotal(row);
            return (
            <tr key={row.id} className={`hover:bg-gray-50 ${rowTotal === 0 && viewMode.mode === 'date' ? 'bg-red-50' : ''}`}>
              <td className="p-2 border text-center text-gray-500 sticky left-0 bg-white">{idx + 1}</td>
              <td className="p-2 border font-medium sticky left-12 bg-white whitespace-nowrap">{row.name}</td>
              
              {config.map(sz => <td key={`mrp-${sz.label}`} className="p-2 border text-center text-gray-600">{row.sizes[sz.label]?.mrp || '-'}</td>)}
              {config.map(sz => <td key={`out-${sz.label}`} className="p-2 border text-center font-bold text-blue-600">{row.sizes[sz.label]?.out || 0}</td>)}
              {config.map(sz => <td key={`amt-${sz.label}`} className="p-2 border text-center font-medium text-green-700">{row.sizes[sz.label]?.amount ? '₹'+row.sizes[sz.label].amount : '-'}</td>)}
              {config.map(sz => <td key={`stk-${sz.label}`} className={`p-2 border text-center font-bold ${row.sizes[sz.label]?.stock < 10 ? 'text-red-600':'text-gray-800'}`}>{row.sizes[sz.label]?.stock ?? '-'}</td>)}
              
              <td className="p-3 border text-right font-bold text-gray-800">₹{rowTotal.toLocaleString()}</td>
            </tr>
          )})}
        </tbody>
      </table>
    </div>
  )};

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
        <h2 className="text-2xl font-bold">{getTitle()} — Shop {shopId}</h2>
        <div className="flex items-center gap-2">
          <label htmlFor="view-date" className="text-sm font-medium">View Specific Date:</label>
          <input 
            id="view-date"
            type="date" 
            onChange={handleDateChange} 
            value={viewMode.mode === 'date' ? viewMode.date : ''}
            className="border rounded p-1.5 text-sm"
          />
          <button onClick={() => setViewMode({ mode: 'range', days: 7 })} className="text-sm text-blue-600 hover:underline">Reset to 7 Days</button>
        </div>
      </div>
      {loading ? <div className="text-gray-500">Loading...</div> : (
        <div className="space-y-6">
          {imflItems.length > 0 && renderTable(imflItems, sizeConfig, "IMFL")}
          {beerItems.length > 0 && renderTable(beerItems, beerSizeConfig, "Beer / RTD")}
          {jkItems.length > 0 && renderTable(jkItems, jkSizeConfig, "JK Desi")}
          
          {matrix.length === 0 && <div className="text-center text-gray-500 p-8">No inventory data found.</div>}

          <div className="bg-white shadow rounded-lg p-4 flex justify-between items-center font-bold text-lg border-t-4 border-blue-600">
            <span>Grand Total Sales</span>
            <span>₹{grandTotal.toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  )
}
