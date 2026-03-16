import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';

export default function Purchases() {
  const { id } = useParams();
  const shopId = id || localStorage.getItem('shopId') || 1;
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchPurchases = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`/api/purchases?shopId=${shopId}`);
        setPurchases(res.data.items || []);
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    fetchPurchases();
  }, [shopId]);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Purchase History</h1>
          <p className="text-gray-500 mt-1">Log of all incoming stock purchases.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 text-sm font-semibold text-gray-600">Date Added</th>
              <th className="p-4 text-sm font-semibold text-gray-600">Product</th>
              <th className="p-4 text-sm font-semibold text-gray-600">Size</th>
              <th className="p-4 text-sm font-semibold text-gray-600 text-right">Quantity In</th>
              <th className="p-4 text-sm font-semibold text-gray-600 text-right">Estimated Cost (Ea)</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? (
              <tr><td colSpan="5" className="p-8 text-center text-gray-500 animate-pulse">Loading purchases...</td></tr>
            ) : purchases.length === 0 ? (
              <tr><td colSpan="5" className="p-8 text-center text-gray-500">No purchase records found. Upload a Master Ledger to log purchases!</td></tr>
            ) : (
              purchases.map(p => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 whitespace-nowrap text-gray-600">{new Date(p.purchasedAt || p.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                  <td className="p-4 font-medium text-gray-800">{p.Product ? (p.Product.brand || p.Product.name) : 'Unknown Product'}</td>
                  <td className="p-4">
                    <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs font-semibold">{p.sizeLabel}</span>
                  </td>
                  <td className="p-4 text-right font-bold text-green-600">+{p.qty}</td>
                  <td className="p-4 text-right text-gray-600">{p.costPrice > 0 ? `₹${p.costPrice.toFixed(2)}` : '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}