import React from 'react';

interface LoadingSkeletonProps {
  className?: string;
  count?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ 
  className = '', 
  count = 1 
}) => {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`animate-pulse bg-secondary-700/50 rounded-lg ${className}`}
        >
          <div className="h-full w-full bg-gradient-to-r from-transparent via-secondary-600/30 to-transparent animate-shimmer" />
        </div>
      ))}
    </>
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="card p-6 animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="h-4 bg-secondary-700 rounded w-1/3"></div>
        <div className="h-5 w-5 bg-secondary-700 rounded"></div>
      </div>
      <div className="space-y-3">
        <div className="h-8 bg-secondary-700 rounded w-2/3"></div>
        <div className="h-3 bg-secondary-700 rounded w-1/2"></div>
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center space-x-4 animate-pulse">
          <div className="h-10 w-10 bg-secondary-700 rounded-full"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-secondary-700 rounded w-3/4"></div>
            <div className="h-3 bg-secondary-700 rounded w-1/2"></div>
          </div>
          <div className="h-6 bg-secondary-700 rounded w-20"></div>
        </div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;
