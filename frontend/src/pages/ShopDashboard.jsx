import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function ShopDashboard(){
  const { id } = useParams();
  const [summary, setSummary] = useState({ revenue: 0, units: 0 });
  const [dailySales, setDailySales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiInsights, setAiInsights] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [summaryRes, dailyRes] = await Promise.all([
          axios.get(`/api/sales/summary?shopId=${id}&days=30`),
          axios.get(`/api/sales/daily?shopId=${id}&days=14`)
        ]);

        let totalRev = 0;
        let totalUnits = 0;
        Object.values(summaryRes.data.items || {}).forEach(item => {
          totalRev += item.amount;
          totalUnits += item.qty;
        });

        setSummary({ revenue: totalRev, units: totalUnits });
        setDailySales(dailyRes.data.items || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    fetchAiInsights();
  }, [id]);

  const fetchAiInsights = async () => {
    setAiLoading(true);
    try {
      const res = await axios.get(`/api/ai/predict-stock?shopId=${id}`);
      setAiInsights(res.data || []);
    } catch (err) {
      console.error('Failed to load AI Insights', err);
    }
    setAiLoading(false);
  };

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="text-xl text-gray-400 font-medium animate-pulse">Loading Dashboard...</div>
    </div>
  );

  const lowStock7 = aiInsights.filter(i => i.status.includes('7 Days') || i.status === 'Out of Stock');
  const lowStock15 = aiInsights.filter(i => i.status.includes('15 Days'));
  const deadStock = aiInsights.filter(i => i.status.includes('Dead Stock'));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Shop Analytics</h1>
          <p className="text-gray-500 mt-1">Real-time performance and AI inventory alerts.</p>
        </div>
        <span className="bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wide mt-4 md:mt-0">Last 30 Days</span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Revenue</p>
            <p className="text-2xl font-bold text-gray-900">₹{summary.revenue.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-green-50 text-green-600 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Units Sold</p>
            <p className="text-2xl font-bold text-gray-900">{summary.units.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Critical Stock</p>
            <p className="text-2xl font-bold text-gray-900">{aiLoading ? '-' : lowStock7.length}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-gray-50 text-gray-600 rounded-xl">
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Dead Stock</p>
            <p className="text-2xl font-bold text-gray-900">{aiLoading ? '-' : deadStock.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Sales Trend (14 Days)</h2>
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="day" tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, {month:'short', day:'numeric'})} />
                <YAxis tick={{fontSize: 12, fill: '#6b7280'}} axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']} labelFormatter={(label) => new Date(label).toLocaleDateString()} />
                <Area type="monotone" dataKey="amount" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorAmt)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Groq AI Alerts */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-96">
          <div className="flex items-center justify-between mb-4 shrink-0">
             <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <svg className="w-5 h-5 text-indigo-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" /></svg>
                Groq AI Insights
             </h2>
             <button onClick={fetchAiInsights} disabled={aiLoading} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50">Refresh</button>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {aiLoading ? (
               <div className="animate-pulse space-y-3">
                  <div className="h-16 bg-gray-100 rounded-xl"></div>
                  <div className="h-16 bg-gray-100 rounded-xl"></div>
                  <div className="h-16 bg-gray-100 rounded-xl"></div>
               </div>
            ) : (
               <>
                 {lowStock7.map((item, idx) => (
                    <div key={`7d-${idx}`} className="bg-red-50 border-l-4 border-red-500 p-3 rounded-r-lg">
                       <p className="text-sm font-bold text-red-800">{item.productName}</p>
                       <p className="text-xs text-red-600 mt-1">Out of stock in ~{item.predictedDaysLeft} days</p>
                    </div>
                 ))}
                 {lowStock15.map((item, idx) => (
                    <div key={`15d-${idx}`} className="bg-yellow-50 border-l-4 border-yellow-500 p-3 rounded-r-lg">
                       <p className="text-sm font-bold text-yellow-800">{item.productName}</p>
                       <p className="text-xs text-yellow-600 mt-1">Out of stock in ~{item.predictedDaysLeft} days</p>
                    </div>
                 ))}
                 {deadStock.map((item, idx) => (
                    <div key={`dead-${idx}`} className="bg-gray-50 border-l-4 border-gray-500 p-3 rounded-r-lg">
                       <p className="text-sm font-bold text-gray-700">{item.productName}</p>
                       <p className="text-xs text-gray-500 mt-1">{item.status === 'Potential Dead Stock' ? 'Potential dead stock (> 90 days supply)' : 'Dead stock (Unlikely to sell this year)'}</p>
                    </div>
                 ))}
                 {aiInsights.length > 0 && lowStock7.length === 0 && lowStock15.length === 0 && deadStock.length === 0 && (
                    <div className="text-center p-4 text-gray-500 text-sm">Inventory is perfectly balanced!</div>
                 )}
               </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
