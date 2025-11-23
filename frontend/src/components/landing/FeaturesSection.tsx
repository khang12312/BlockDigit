'use client';

import { motion } from 'framer-motion';
import { Wallet, Zap, Users, Shield, TrendingUp, Lock } from 'lucide-react';

export function FeaturesSection() {
  const features = [
    {
      icon: Wallet,
      title: 'Multi-Chain Wallet',
      description: 'Secure crypto wallet supporting Ethereum, Polygon, BSC and more',
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: Zap,
      title: 'Simulated Mining',
      description: 'Earn up to 40,000 USDT through gamified mining experience',
      color: 'from-yellow-500 to-yellow-600'
    },
    {
      icon: Users,
      title: '3-Level Referrals',
      description: 'Build your network and earn from 3 levels of referrals',
      color: 'from-green-500 to-green-600'
    },
    {
      icon: Shield,
      title: 'KYC Verified',
      description: 'Bank-grade security with mandatory KYC verification',
      color: 'from-purple-500 to-purple-600'
    },
    {
      icon: TrendingUp,
      title: 'High Returns',
      description: 'Potential 400x ROI with level completion rewards',
      color: 'from-pink-500 to-pink-600'
    },
    {
      icon: Lock,
      title: 'Secure Platform',
      description: 'Advanced encryption and security protocols',
      color: 'from-indigo-500 to-indigo-600'
    }
  ];

  return (
    <section id="features" className="py-20 bg-[#0B0F1C] relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(14,165,233,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(14,165,233,0.03)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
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
            Powerful Features
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Everything you need to start earning in the crypto space
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="bg-white/5 backdrop-blur-xl rounded-2xl p-8 border border-white/10 hover:border-[#0EA5E9]/30 hover:bg-white/8 transition-all duration-300 group"
            >
              <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                <feature.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">{feature.title}</h3>
              <p className="text-gray-400 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
