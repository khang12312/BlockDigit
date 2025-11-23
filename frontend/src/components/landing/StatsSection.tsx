'use client';

import { motion } from 'framer-motion';
import { TrendingUp, Users, DollarSign, Zap } from 'lucide-react';

export function StatsSection() {
  const stats = [
    {
      icon: DollarSign,
      value: '40,000',
      label: 'Max USDT Rewards',
      suffix: 'USDT',
      color: 'from-yellow-500 to-yellow-600'
    },
    {
      icon: Users,
      value: '100K+',
      label: 'Active Users',
      suffix: '',
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: TrendingUp,
      value: '400x',
      label: 'Potential ROI',
      suffix: '',
      color: 'from-green-500 to-green-600'
    },
    {
      icon: Zap,
      value: '24/7',
      label: 'Platform Uptime',
      suffix: '',
      color: 'from-purple-500 to-purple-600'
    }
  ];

  return (
    <section className="py-20 bg-gradient-to-b from-[#0B0F1C] to-[#0B0F1C] relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#0EA5E9]/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#3B82F6]/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Platform Statistics
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Join thousands of users earning daily rewards
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5, scale: 1.05 }}
              className="bg-white/5 backdrop-blur-xl rounded-2xl p-8 border border-white/10 hover:border-[#0EA5E9]/30 hover:bg-white/8 transition-all duration-300 text-center group"
            >
              <div className={`w-16 h-16 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                <stat.icon className="w-8 h-8 text-white" />
              </div>
              <div className="text-5xl font-bold bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] bg-clip-text text-transparent mb-2">
                {stat.value}
              </div>
              {stat.suffix && (
                <div className="text-sm text-[#0EA5E9] font-semibold mb-2">
                  {stat.suffix}
                </div>
              )}
              <div className="text-gray-400 font-medium">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-16 text-center"
        >
          <div className="inline-flex items-center space-x-2 bg-white/5 backdrop-blur-sm rounded-full px-6 py-3 border border-white/10">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-gray-400">Live platform statistics updated in real-time</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
