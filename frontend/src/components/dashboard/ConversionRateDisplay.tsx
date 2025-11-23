'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface ConversionRate {
  rate: number;
  displayText: string;
  date: string;
  examples: Array<{
    usdt: number;
    usdtz: number;
  }>;
}

export default function ConversionRateDisplay() {
  const [rateData, setRateData] = useState<ConversionRate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchConversionRate();
    // Refresh every 5 minutes
    const interval = setInterval(fetchConversionRate, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchConversionRate = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/conversion-rate/current`
      );
      
      if (response.data.success) {
        setRateData(response.data.data);
        setError(null);
      }
    } catch (err: any) {
      console.error('Failed to fetch conversion rate:', err);
      setError('Failed to load conversion rate');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl p-6 shadow-lg animate-pulse">
        <div className="h-8 bg-white/20 rounded w-3/4 mb-4"></div>
        <div className="h-6 bg-white/20 rounded w-1/2"></div>
      </div>
    );
  }

  if (error || !rateData) {
    return (
      <div className="bg-red-500/10 border border-red-500 rounded-xl p-6">
        <p className="text-red-500 text-center">{error || 'No rate data available'}</p>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl p-6 shadow-lg text-white">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold mb-1">Today's Conversion Rate</h3>
          <p className="text-sm text-blue-100">Updated: {new Date(rateData.date).toLocaleDateString()}</p>
        </div>
        <div className="bg-white/20 rounded-full p-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
          </svg>
        </div>
      </div>

      <div className="bg-white/10 rounded-lg p-4 mb-4 backdrop-blur-sm">
        <div className="text-center">
          <p className="text-3xl font-bold mb-2">{rateData.displayText}</p>
          <p className="text-sm text-blue-100">1 USDT = {rateData.rate} USDT.z</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-blue-100 mb-2">Conversion Examples:</p>
        <div className="grid grid-cols-2 gap-2">
          {rateData.examples.map((example, index) => (
            <div key={index} className="bg-white/10 rounded-lg p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{example.usdt} USDT</span>
                <span className="text-blue-200">→</span>
                <span className="font-bold">{example.usdtz} USDT.z</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/20">
        <p className="text-xs text-blue-100 text-center">
          💡 Rate is set daily by admin based on market conditions
        </p>
      </div>
    </div>
  );
}
