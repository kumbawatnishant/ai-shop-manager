import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

export default function LastYearSales() {
  const { id } = useParams();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState({ totalRevenue: 0, totalUnits: 0 });

  // Default to Financial Year 2025-2026 based on the uploaded file
  const [year, setYear] = useState('2025-2026');

  useEffect(() => {
    const fetchLastYearData = async () => {
      setLoading(true);
      try {
        // Fetch aggregate yearly sales for all months combined
        const res = await axios.get(`/api/sales/yearly-pivot?shopId=${id || 1}&year=${year}`);
        setSales(res.data.items || []);
        setSummary(res.data.summary || { totalRevenue: 0, totalUnits: 0 });
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchLastYearData();
  }, [id, year]);
  
  const isFY = String(year).includes('-');
  const monthNames = isFY 
    ? [{n:'Apr',v:4}, {n:'May',v:5}, {n:'Jun',v:6}, {n:'Jul',v:7}, {n:'Aug',v:8}, {n:'Sep',v:9}, {n:'Oct',v:10}, {n:'Nov',v:11}, {n:'Dec',v:12}, {n:'Jan',v:1}, {n:'Feb',v:2}, {n:'Mar',v:3}]
    : [{n:'Jan',v:1}, {n:'Feb',v:2}, {n:'Mar',v:3}, {n:'Apr',v:4}, {n:'May',v:5}, {n:'Jun',v:6}, {n:'Jul',v:7}, {n:'Aug',v:8}, {n:'Sep',v:9}, {n:'Oct',v:10}, {n:'Nov',v:11}, {n:'Dec',v:12}];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded shadow border border-gray-200 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Yearly Sales ({year})</h1>
          <p className="text-gray-500 mt-1">Aggregated historical data view for the entire year</p>
        </div>
        <div className="flex items-center gap-6">
          <select value={year} onChange={(e) => setYear(e.target.value)} className="border border-gray-300 rounded-lg p-2 text-gray-700 font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none cursor-pointer">
            {['2023-2024', '2024-2025', '2025-2026', '2026-2027', '2024', '2025', '2026'].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <div className="text-right">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Revenue</p>
            <p className="text-3xl font-bold text-green-600">₹{summary.totalRevenue.toLocaleString()}</p>
          </div>
          <div className="text-right hidden sm:block border-l pl-6">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Units</p>
            <p className="text-3xl font-bold text-blue-600">{summary.totalUnits.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-100 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 text-sm font-semibold text-gray-600 sticky left-0 bg-gray-50 z-10">Product Name</th>
              <th className="p-4 text-sm font-semibold text-gray-600 sticky left-[200px] bg-gray-50 z-10 border-r">Size</th>
              {monthNames.map(m => (
                <th key={m.n} className="p-4 text-sm font-semibold text-gray-600 text-right">{m.n}</th>
              ))}
              <th className="p-4 text-sm font-semibold text-gray-800 text-right bg-blue-50">Total Qty</th>
              <th className="p-4 text-sm font-semibold text-gray-800 text-right bg-green-50">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? <tr><td colSpan="16" className="p-8 text-center text-gray-500">Loading historical data...</td></tr> : 
             sales.length === 0 ? <tr><td colSpan="16" className="p-8 text-center text-gray-500">No data found for this period.</td></tr> :
             sales.map((item, idx) => (
              <tr key={idx} className="hover:bg-gray-50 transition-colors">
                <td className="p-4 font-medium text-gray-800 sticky left-0 bg-white z-10 truncate max-w-[200px]">{item.name}</td>
                <td className="p-4 sticky left-[200px] bg-white z-10 border-r"><span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">{item.size}</span></td>
                {monthNames.map((m) => (
                  <td key={m.n} className="p-4 text-right text-gray-600">{item.months[m.v] ? item.months[m.v].qty : '-'}</td>
                ))}
                <td className="p-4 text-right font-bold text-gray-800 bg-blue-50/50">{item.totalQty}</td>
                <td className="p-4 text-right font-bold text-green-700 bg-green-50/50">₹{item.totalAmount.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}