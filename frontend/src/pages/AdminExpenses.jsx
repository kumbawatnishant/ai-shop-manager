import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:4000/api';
const EXPENSE_CATEGORIES = ['Cash', 'Duty', 'Bank Deposit', 'Inventory Purchase', 'Misc'];

export default function AdminExpenses() {
  const shopId = 1; // Assuming default shop ID for now
  const [expenses, setExpenses] = useState([]);
  const [formData, setFormData] = useState({ date: new Date().toISOString().split('T')[0], category: 'Cash', amount: '', description: '' });
  const [filters, setFilters] = useState({ startDate: '', endDate: '', category: 'All' });

  const fetchExpenses = async () => {
    try {
      const params = new URLSearchParams({ shopId, ...filters });
      // Remove empty filters
      if (!filters.startDate) params.delete('startDate');
      if (!filters.endDate) params.delete('endDate');
      
      const res = await axios.get(`${API_BASE}/expenses?${params.toString()}`);
      setExpenses(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchExpenses(); }, [filters]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || formData.amount <= 0) return alert('Enter a valid amount');
    try {
      await axios.post(`${API_BASE}/expenses`, { shopId, ...formData });
      fetchExpenses();
      setFormData({ ...formData, amount: '', description: '' });
    } catch (err) {
      console.error('Failed to save expense');
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      <h1 className="text-3xl font-bold text-gray-800">Expenses Management</h1>
      
      <div className="bg-white p-6 rounded shadow border">
        <h2 className="text-xl font-semibold mb-4">Record New Expense</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          <div><label className="block text-sm font-medium mb-1">Date</label><input type="date" className="w-full border rounded p-2" value={formData.date} onChange={(e) => setFormData({...formData, date: e.target.value})} required /></div>
          <div><label className="block text-sm font-medium mb-1">Category</label><select className="w-full border rounded p-2" value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
            {EXPENSE_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select></div>
          <div><label className="block text-sm font-medium mb-1">Amount (₹)</label><input type="number" className="w-full border rounded p-2" placeholder="0.00" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} required /></div>
          <div className="col-span-1 md:col-span-2"><label className="block text-sm font-medium mb-1">Description</label><div className="flex space-x-2"><input type="text" className="w-full border rounded p-2" placeholder="Notes..." value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} /><button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Save</button></div></div>
        </form>
      </div>

      <div className="bg-white p-6 rounded shadow border">
        <div className="flex flex-col md:flex-row justify-between items-center mb-4 space-y-4 md:space-y-0">
          <h2 className="text-xl font-semibold">Expense History</h2>
          <div className="flex space-x-2 items-center">
            <span className="text-sm font-medium text-gray-500">Filter:</span>
            <input type="date" className="border rounded p-1 text-sm" value={filters.startDate} onChange={(e) => setFilters({...filters, startDate: e.target.value})} />
            <span className="text-sm text-gray-500">to</span>
            <input type="date" className="border rounded p-1 text-sm" value={filters.endDate} onChange={(e) => setFilters({...filters, endDate: e.target.value})} />
            <select className="border rounded p-1 text-sm" value={filters.category} onChange={(e) => setFilters({...filters, category: e.target.value})}>
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="p-3 text-sm font-semibold text-gray-600">Date</th>
                <th className="p-3 text-sm font-semibold text-gray-600">Category</th>
                <th className="p-3 text-sm font-semibold text-gray-600">Description</th>
                <th className="p-3 text-sm font-semibold text-gray-600 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr><td colSpan="4" className="text-center p-4 text-gray-500">No expenses found for this period.</td></tr>
              ) : (
                expenses.map(exp => (
                  <tr key={exp.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 whitespace-nowrap text-sm">{exp.date}</td>
                    <td className="p-3 whitespace-nowrap text-sm"><span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">{exp.category}</span></td>
                    <td className="p-3 text-sm text-gray-700">{exp.description || '-'}</td>
                    <td className="p-3 whitespace-nowrap text-sm font-medium text-right">₹{parseFloat(exp.amount).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}