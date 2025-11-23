'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiPath } from '@/config/env';

interface RateHistory {
  _id: string;
  date: string;
  rate: number;
  notes: string;
  setBy: {
    username: string;
    email: string;
  };
  createdAt: string;
}

export default function ConversionRateManager() {
  const [currentRate, setCurrentRate] = useState<number>(40);
  const [newRate, setNewRate] = useState<string>('40');
  const [notes, setNotes] = useState<string>('');
  const [history, setHistory] = useState<RateHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    fetchCurrentRate();
    fetchHistory();
  }, []);

  const fetchCurrentRate = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(buildApiPath('/conversion-rate/current'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setCurrentRate(response.data.data.rate);
        setNewRate(response.data.data.rate.toString());
      }
    } catch (error) {
      console.error('Failed to fetch current rate:', error);
    }
  };

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(buildApiPath('/conversion-rate/admin/all?limit=30'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        setHistory(response.data.data.rates);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSetRate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const rateValue = parseFloat(newRate);
    if (isNaN(rateValue) || rateValue < 1 || rateValue > 1000) {
      toast.error('Rate must be between 1 and 1000');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        buildApiPath('/conversion-rate/admin/set'),
        {
          rate: rateValue,
          notes: notes.trim()
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      if (response.data.success) {
        toast.success('Conversion rate updated successfully!');
        setCurrentRate(rateValue);
        setNotes('');
        fetchHistory();
      }
    } catch (error: any) {
      console.error('Failed to set rate:', error);
      toast.error(error.response?.data?.message || 'Failed to update rate');
    } finally {
      setLoading(false);
    }
  };

  const calculateExamples = (rate: number) => [
    { usdt: 50, usdtz: 50 * rate },
    { usdt: 100, usdtz: 100 * rate },
    { usdt: 500, usdtz: 500 * rate },
    { usdt: 1000, usdtz: 1000 * rate }
  ];

  const previewRate = parseFloat(newRate) || currentRate;
  const examples = calculateExamples(previewRate);

  return (
    <div className="space-y-6">
      {/* Current Rate Display */}
      <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl p-6 text-white shadow-lg">
        <h2 className="text-2xl font-bold mb-2">Current Conversion Rate</h2>
        <p className="text-4xl font-bold">1 USDT = {currentRate} USDT.z</p>
        <p className="text-sm text-blue-100 mt-2">
          Last updated: {new Date().toLocaleDateString()}
        </p>
      </div>

      {/* Set New Rate Form */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Set Today's Rate</h3>
        
        <form onSubmit={handleSetRate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Conversion Rate (1 USDT = X USDT.z)
            </label>
            <input
              type="number"
              min="1"
              max="1000"
              step="0.01"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg font-semibold"
              placeholder="Enter rate (e.g., 40)"
              required
            />
            <p className="text-sm text-gray-500 mt-1">
              Preview: 1 USDT = {previewRate} USDT.z
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Add notes about this rate change..."
              rows={3}
              maxLength={500}
            />
          </div>

          {/* Preview Examples */}
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm font-semibold text-gray-700 mb-3">Conversion Preview:</p>
            <div className="grid grid-cols-2 gap-3">
              {examples.map((example, index) => (
                <div key={index} className="bg-white rounded-lg p-3 border border-gray-200">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">{example.usdt} USDT</span>
                    <span className="text-gray-400">→</span>
                    <span className="font-bold text-blue-600">{example.usdtz} USDT.z</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Updating...' : 'Set Conversion Rate'}
          </button>
        </form>
      </div>

      {/* Rate History */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">Rate History</h3>
        </div>

        {loadingHistory ? (
          <div className="p-6">
            <div className="animate-pulse space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded"></div>
              ))}
            </div>
          </div>
        ) : history.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No rate history available
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {history.map((record) => (
              <div key={record._id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-lg font-bold text-gray-900">
                      1 USDT = {record.rate} USDT.z
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Set by: {record.setBy.username} ({record.setBy.email})
                    </p>
                    {record.notes && (
                      <p className="text-sm text-gray-600 mt-2 italic">
                        "{record.notes}"
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-700">
                      {new Date(record.date).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(record.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
