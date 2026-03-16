import React, { useState } from 'react';
import axios from 'axios';

export default function PredictStock() {
  const shopId = 1; // Assuming default shop ID for now
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPredictions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`http://localhost:4000/api/ai/predict-stock?shopId=${shopId}`);
      setPredictions(res.data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch AI predictions. Make sure your GROQ API key is set in the backend.");
    }
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-indigo-600 text-white p-6 rounded-lg shadow-lg">
        <div>
          <h1 className="text-2xl font-bold">Groq AI Inventory Analysis</h1>
          <p className="text-indigo-200 mt-1">Advanced stock predictions utilizing historical year-over-year data.</p>
        </div>
        <button 
          onClick={fetchPredictions} 
          disabled={loading}
          className="bg-white text-indigo-700 font-semibold px-5 py-2 rounded shadow hover:bg-gray-100 disabled:opacity-50 transition-colors">
          {loading ? 'Analyzing Data...' : 'Generate Prediction'}
        </button>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded">{error}</div>}

      {predictions.length > 0 && (
        <div className="bg-white border rounded shadow overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="p-4 font-semibold text-gray-700">Product Name</th>
                <th className="p-4 font-semibold text-gray-700">Status</th>
                <th className="p-4 font-semibold text-gray-700 text-right">Predicted Days Left</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {predictions.map((p, idx) => {
                let statusColor = "text-green-600 bg-green-50";
                if (p.status.includes('7 Days') || p.status === 'Out of Stock') statusColor = "text-red-700 bg-red-50 font-bold";
                else if (p.status.includes('15 Days')) statusColor = "text-yellow-700 bg-yellow-50 font-bold";
                else if (p.status.includes('Dead Stock')) statusColor = "text-gray-700 bg-gray-100";
                return (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="p-4 font-medium text-gray-800">{p.productName}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs ${statusColor}`}>{p.status}</span>
                    </td>
                    <td className="p-4 text-right text-gray-600 font-medium">{p.predictedDaysLeft}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}