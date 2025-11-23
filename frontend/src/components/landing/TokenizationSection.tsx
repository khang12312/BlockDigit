'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  Building2, 
  Coins, 
  TrendingUp, 
  Users, 
  Shield, 
  Zap,
  ArrowRight,
  CheckCircle,
  Globe,
  DollarSign,
  BarChart3,
  Target
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export function TokenizationSection() {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && sectionRef.current) {
      // Scroll-triggered animations
      gsap.fromTo(".tokenization-card", 
        { y: 100, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            end: "bottom 20%",
            toggleActions: "play none none reverse"
          }
        }
      );

      // Auto-advance steps
      const interval = setInterval(() => {
        setActiveStep((prev) => (prev + 1) % 4);
      }, 3000);

      return () => clearInterval(interval);
    }
  }, []);

  const tokenizationSteps = [
    {
      icon: Building2,
      title: "Real-World Assets",
      description: "Transform physical companies and assets into blockchain tokens",
      details: "Convert traditional businesses into digital tokens, enabling fractional ownership and global accessibility.",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: Users,
      title: "Community Ownership",
      description: "Enable community members to become shareholders",
      details: "Democratize investment opportunities by allowing anyone to own shares in tokenized companies.",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: DollarSign,
      title: "Automated Dividends",
      description: "Smart contracts distribute profits automatically",
      details: "Receive your share of company profits through automated smart contract distributions.",
      color: "from-green-500 to-teal-500"
    },
    {
      icon: Shield,
      title: "Transparent Security",
      description: "Blockchain ensures trust and transparency",
      details: "All transactions and ownership records are immutably stored on the blockchain for complete transparency.",
      color: "from-orange-500 to-red-500"
    }
  ];

  const benefits = [
    {
      icon: Globe,
      title: "Global Access",
      description: "Invest in companies worldwide without geographical restrictions",
      stats: "150+ Countries"
    },
    {
      icon: TrendingUp,
      title: "Passive Income",
      description: "Earn regular dividends from your tokenized investments",
      stats: "8-15% APY"
    },
    {
      icon: Zap,
      title: "Instant Liquidity",
      description: "Trade your tokens 24/7 on decentralized exchanges",
      stats: "24/7 Trading"
    },
    {
      icon: Target,
      title: "Low Minimums",
      description: "Start investing with as little as $10 in any company",
      stats: "$10 Minimum"
    }
  ];

  const companies = [
    { name: "TechCorp", sector: "Technology", tokens: "1M TECH", apy: "12.5%" },
    { name: "GreenEnergy", sector: "Renewable", tokens: "500K GREEN", apy: "9.8%" },
    { name: "HealthPlus", sector: "Healthcare", tokens: "750K HEALTH", apy: "11.2%" },
    { name: "EduFuture", sector: "Education", tokens: "300K EDU", apy: "8.7%" }
  ];

  return (
    <section ref={sectionRef} id="tokenization" className="py-32 bg-gradient-to-b from-gray-900 to-black">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <span className="inline-block px-6 py-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-sm border border-blue-500/30 rounded-full text-blue-300 font-semibold mb-6">
              RWA Tokenization Platform
            </span>
            <h2 className="text-5xl lg:text-7xl font-bold text-white mb-6">
              Transform
              <span className="block bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Real-World Assets
              </span>
              into Digital Tokens
            </h2>
            <p className="text-xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
              Our revolutionary platform converts traditional companies into blockchain tokens, 
              enabling community ownership, automated dividends, and transparent revenue sharing.
            </p>
          </motion.div>
        </div>

        {/* Tokenization Process */}
        <div className="mb-32">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left: Process Steps */}
            <div className="space-y-8">
              {tokenizationSteps.map((step, index) => (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, x: -50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className={`tokenization-card p-6 rounded-2xl border transition-all duration-500 cursor-pointer ${
                    activeStep === index
                      ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-blue-500'
                      : 'bg-gray-800/30 border-gray-700 hover:border-gray-600'
                  }`}
                  onClick={() => setActiveStep(index)}
                >
                  <div className="flex items-start space-x-4">
                    <div className={`w-12 h-12 bg-gradient-to-br ${step.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <step.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">{step.title}</h3>
                      <p className="text-gray-400 mb-3">{step.description}</p>
                      {activeStep === index && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="text-blue-300 text-sm"
                        >
                          {step.details}
                        </motion.p>
                      )}
                    </div>
                    {activeStep === index && (
                      <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Right: Visual Representation */}
            <div className="relative">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8 }}
                className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-3xl p-8 border border-gray-700"
              >
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-white mb-2">Tokenized Companies</h3>
                  <p className="text-gray-400">Real businesses, digital ownership</p>
                </div>

                <div className="space-y-4">
                  {companies.map((company, index) => (
                    <motion.div
                      key={company.name}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl border border-gray-700"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <div className="text-white font-semibold">{company.name}</div>
                          <div className="text-gray-400 text-sm">{company.sector}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-green-400 font-semibold">{company.apy}</div>
                        <div className="text-gray-400 text-sm">{company.tokens}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full mt-6 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold flex items-center justify-center space-x-2 hover:from-blue-700 hover:to-purple-700 transition-all"
                >
                  <span>Explore All Companies</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((benefit, index) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -10 }}
              className="tokenization-card bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700 hover:border-gray-600 transition-all duration-300"
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <benefit.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{benefit.title}</h3>
                <p className="text-gray-400 mb-4 leading-relaxed">{benefit.description}</p>
                <div className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                  {benefit.stats}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mt-20"
        >
          <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-sm rounded-3xl p-12 border border-blue-500/30">
            <h3 className="text-3xl font-bold text-white mb-4">Ready to Tokenize Your Business?</h3>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Join the future of business ownership and unlock new opportunities for growth and community engagement.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:from-blue-700 hover:to-purple-700 transition-all"
              >
                <span>Apply for Tokenization</span>
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-gray-800/50 border border-gray-600 text-white rounded-xl font-bold hover:bg-gray-700/50 transition-all"
              >
                Learn More
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
