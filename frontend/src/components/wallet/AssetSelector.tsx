'use client';

import { motion } from 'framer-motion';
import { CheckCircle, AlertTriangle, Wallet } from 'lucide-react';

export interface Asset {
  symbol: string;
  name: string;
  balance: number;
  balanceUSD?: number;
  network: string;
  type: 'native' | 'token';
  gasRequired?: number;
  gasSymbol?: string;
  hasGas?: boolean;
}

interface AssetSelectorProps {
  assets: Asset[];
  selectedAsset: Asset | null;
  onSelectAsset: (asset: Asset) => void;
}

export default function AssetSelector({ assets, selectedAsset, onSelectAsset }: AssetSelectorProps) {
  if (assets.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <Wallet className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No assets available</p>
        <p className="text-sm mt-1">Deposit funds to get started</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {assets.map((asset) => {
        const isSelected = selectedAsset?.symbol === asset.symbol && selectedAsset?.network === asset.network;
        // Can send if: has balance AND (is native OR has gas for tokens)
        // Allow selection even without gas - we'll show warning and prevent sending
        const canSend = asset.balance > 0;
        const hasRequiredGas = asset.type === 'native' || (asset.type === 'token' && asset.hasGas);

        return (
          <motion.button
            key={`${asset.symbol}-${asset.network}`}
            whileHover={{ scale: canSend ? 1.02 : 1 }}
            whileTap={{ scale: canSend ? 0.98 : 1 }}
            onClick={() => canSend && onSelectAsset(asset)}
            disabled={!canSend}
            className={`w-full p-4 rounded-xl border transition-all text-left ${
              isSelected
                ? 'bg-[#0EA5E9]/20 border-[#0EA5E9] text-white'
                : canSend && hasRequiredGas
                ? 'bg-white/5 border-white/10 text-gray-300 hover:border-white/20'
                : canSend && !hasRequiredGas
                ? 'bg-white/5 border-yellow-500/30 text-gray-300 hover:border-yellow-500/50'
                : 'bg-white/5 border-white/5 text-gray-500 opacity-60 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] flex items-center justify-center text-white font-bold">
                    {asset.symbol.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{asset.symbol}</span>
                      <span className="text-xs text-gray-400 bg-white/10 px-2 py-0.5 rounded">
                        {asset.network.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400">{asset.name}</p>
                  </div>
                </div>
                
                <div className="ml-[52px] mt-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Balance:</span>
                    <span className="font-semibold text-white">
                      {asset.balance.toFixed(4)} {asset.symbol}
                    </span>
                  </div>
                  {asset.balanceUSD && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">Value:</span>
                      <span className="text-sm text-gray-300">${asset.balanceUSD.toFixed(2)}</span>
                    </div>
                  )}
                  
                  {asset.type === 'token' && (
                    <div className="mt-2 pt-2 border-t border-white/10">
                      {asset.hasGas ? (
                        <div className="flex items-center gap-1 text-xs text-green-400">
                          <CheckCircle className="w-3 h-3" />
                          <span>Gas available ({asset.gasRequired?.toFixed(6)} {asset.gasSymbol} required)</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-red-400">
                          <AlertTriangle className="w-3 h-3" />
                          <span>
                            Need {asset.gasRequired?.toFixed(6)} {asset.gasSymbol} for gas fees
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              
              {isSelected && (
                <CheckCircle className="w-6 h-6 text-[#0EA5E9] flex-shrink-0" />
              )}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}

