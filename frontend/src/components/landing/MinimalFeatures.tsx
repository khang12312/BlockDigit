'use client';

import { motion } from 'framer-motion';
import { Wallet, Zap, Shield } from 'lucide-react';

export function MinimalFeatures() {
  const features = [
    {
      icon: Wallet,
      title: 'Secure Wallet',
      description: 'Multi-chain support with bank-grade security',
    },
    {
      icon: Zap,
      title: 'Fast Transfers',
      description: 'Instant transactions across multiple networks',
    },
    {
      icon: Shield,
      title: 'Real-Time Data',
      description: 'Live balance updates and transaction history',
    },
  ];

  return (
    <section className="py-20 bg-[#0B0F1C]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ scale: 1.02, y: -4 }}
                className="group relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 hover:bg-white/8 hover:border-[#0EA5E9]/30 transition-all duration-300"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

