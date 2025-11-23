'use client';

export default function TestPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-secondary-900 to-secondary-950 flex items-center justify-center">
      <div className="max-w-md mx-auto p-8">
        <div className="card p-8 text-center space-y-6">
          <h1 className="text-3xl font-bold text-white">TailwindCSS Test</h1>
          
          <div className="space-y-4">
            <div className="w-full h-4 bg-secondary-700 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-primary-500 to-primary-600 w-3/4 rounded-full"></div>
            </div>
            
            <button className="btn btn-primary btn-lg w-full">
              Primary Button
            </button>
            
            <button className="btn btn-secondary btn-md w-full">
              Secondary Button
            </button>
            
            <button className="btn btn-outline btn-sm w-full">
              Outline Button
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="metric-card">
              <div className="metric-value">8,000</div>
              <div className="metric-label">USDT Reward</div>
            </div>
            <div className="metric-card">
              <div className="metric-value">3</div>
              <div className="metric-label">Levels</div>
            </div>
          </div>
          
          <div className="text-sm text-secondary-300">
            If you can see styled buttons and cards, TailwindCSS is working! 🎉
          </div>
          
          <div className="flex items-center justify-center space-x-2">
            <div className="w-3 h-3 bg-success-500 rounded-full animate-pulse"></div>
            <span className="text-success-400 text-sm">TailwindCSS Active</span>
          </div>
        </div>
      </div>
    </div>
  );
}
