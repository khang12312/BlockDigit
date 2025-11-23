'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  Gift, 
  Star,
  Zap,
  Target,
  Award,
  Calendar,
  BookOpen,
  Briefcase,
  Shield,
  ArrowRight,
  Play
} from 'lucide-react';

export function CommunitySection() {
  const [activeEvent, setActiveEvent] = useState(0);
  const [earnings, setEarnings] = useState(0);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Animate earnings counter
    const interval = setInterval(() => {
      setEarnings(prev => prev + Math.random() * 50);
    }, 2000);

    // GSAP scroll animations
    if (typeof window !== 'undefined' && sectionRef.current) {
      gsap.fromTo(".community-card", 
        { y: 80, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            end: "bottom 25%",
            toggleActions: "play none none reverse"
          }
        }
      );
    }

    return () => clearInterval(interval);
  }, []);

  const earningMethods = [
    {
      icon: Gift,
      title: "Airdrop Events",
      description: "Participate in token airdrops and earn free crypto",
      reward: "50-500 tokens",
      difficulty: "Easy",
      color: "from-green-500 to-teal-500"
    },
    {
      icon: BookOpen,
      title: "Educational Courses",
      description: "Complete courses and earn while you learn",
      reward: "100-1000 tokens",
      difficulty: "Medium",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: Target,
      title: "Marketing Tasks",
      description: "Share content and promote projects",
      reward: "25-250 tokens",
      difficulty: "Easy",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: Briefcase,
      title: "Career Opportunities",
      description: "Get hired through our recruitment network",
      reward: "Full-time income",
      difficulty: "Advanced",
      color: "from-orange-500 to-red-500"
    }
  ];

  const liveEvents = [
    {
      title: "TechCorp Token Airdrop",
      type: "Airdrop",
      reward: "500 TECH",
      participants: 1247,
      timeLeft: "2h 15m",
      status: "active"
    },
    {
      title: "Blockchain Basics Course",
      type: "Education",
      reward: "200 EDU",
      participants: 856,
      timeLeft: "1d 8h",
      status: "active"
    },
    {
      title: "Social Media Campaign",
      type: "Marketing",
      reward: "100 SOCIAL",
      participants: 2341,
      timeLeft: "5h 30m",
      status: "active"
    },
    {
      title: "Developer Position",
      type: "Career",
      reward: "$80k/year",
      participants: 45,
      timeLeft: "7d 12h",
      status: "featured"
    }
  ];

  const communityStats = [
    { label: "Active Members", value: "125,000+", icon: Users },
    { label: "Total Earned", value: "$2.5M+", icon: DollarSign },
    { label: "Events Completed", value: "5,000+", icon: Calendar },
    { label: "Success Rate", value: "94%", icon: Award }
  ];

  return (
    <section ref={sectionRef} id="community" className="py-32 bg-gradient-to-b from-black to-gray-900">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block px-6 py-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full text-purple-300 font-semibold mb-6">
              Community Revenue Sharing
            </span>
            <h2 className="text-5xl lg:text-7xl font-bold text-white mb-6">
              Earn and Grow
              <span className="block bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                Together
              </span>
            </h2>
            <p className="text-xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
              Join our thriving community and earn cryptocurrency through various activities. 
              From airdrops to education, marketing to career opportunities - there's something for everyone.
            </p>
          </motion.div>
        </div>

        {/* Community Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-20">
          {communityStats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="community-card text-center bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700"
            >
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div className="text-3xl font-bold text-white mb-2">{stat.value}</div>
              <div className="text-gray-400 text-sm">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Earning Methods */}
        <div className="mb-20">
          <motion.h3
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold text-white text-center mb-12"
          >
            Multiple Ways to Earn
          </motion.h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {earningMethods.map((method, index) => (
              <motion.div
                key={method.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ y: -10, scale: 1.02 }}
                className="community-card bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700 hover:border-gray-600 transition-all duration-300 cursor-pointer"
              >
                <div className={`w-14 h-14 bg-gradient-to-br ${method.color} rounded-2xl flex items-center justify-center mb-6`}>
                  <method.icon className="w-7 h-7 text-white" />
                </div>
                
                <h4 className="text-xl font-bold text-white mb-3">{method.title}</h4>
                <p className="text-gray-400 mb-4 leading-relaxed">{method.description}</p>
                
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-green-400 font-semibold">{method.reward}</div>
                    <div className="text-gray-500 text-sm">Potential Reward</div>
                  </div>
                  <div className="text-right">
                    <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      method.difficulty === 'Easy' ? 'bg-green-500/20 text-green-400' :
                      method.difficulty === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {method.difficulty}
                    </div>
                  </div>
                </div>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  Start Earning
                </motion.button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Live Events */}
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          {/* Events List */}
          <div>
            <motion.h3
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="text-3xl font-bold text-white mb-8"
            >
              Live Events
            </motion.h3>
            
            <div className="space-y-4">
              {liveEvents.map((event, index) => (
                <motion.div
                  key={event.title}
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  onClick={() => setActiveEvent(index)}
                  className={`community-card p-6 rounded-2xl border cursor-pointer transition-all duration-300 ${
                    activeEvent === index
                      ? 'bg-gradient-to-r from-purple-600/20 to-pink-600/20 border-purple-500'
                      : 'bg-gray-800/30 border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        event.status === 'featured' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-green-500/20 text-green-400'
                      }`}>
                        {event.status === 'featured' ? 'Featured' : 'Active'}
                      </div>
                      <span className="text-gray-400 text-sm">{event.type}</span>
                    </div>
                    <div className="text-purple-400 font-semibold">{event.timeLeft}</div>
                  </div>
                  
                  <h4 className="text-lg font-bold text-white mb-2">{event.title}</h4>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-green-400 font-semibold">{event.reward}</div>
                      <div className="text-gray-400 text-sm">{event.participants} participants</div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400" />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Earnings Dashboard */}
          <div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-3xl p-8 border border-gray-700"
            >
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-white mb-2">Your Earnings Dashboard</h3>
                <p className="text-gray-400">Track your community rewards in real-time</p>
              </div>

              <div className="text-center mb-8">
                <div className="text-5xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent mb-2">
                  ${earnings.toFixed(2)}
                </div>
                <div className="text-gray-400">Total Earned This Month</div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <Gift className="w-5 h-5 text-green-400" />
                    <span className="text-white">Airdrops</span>
                  </div>
                  <span className="text-green-400 font-semibold">+$125.50</span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <BookOpen className="w-5 h-5 text-blue-400" />
                    <span className="text-white">Education</span>
                  </div>
                  <span className="text-blue-400 font-semibold">+$89.25</span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <Target className="w-5 h-5 text-purple-400" />
                    <span className="text-white">Marketing</span>
                  </div>
                  <span className="text-purple-400 font-semibold">+$67.80</span>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:from-purple-700 hover:to-pink-700 transition-all"
              >
                <Play className="w-5 h-5" />
                <span>Start Earning Now</span>
              </motion.button>
            </motion.div>
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mt-20"
        >
          <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-sm rounded-3xl p-12 border border-purple-500/30">
            <h3 className="text-3xl font-bold text-white mb-4">Join Our Community Today</h3>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
              Start earning cryptocurrency through our diverse range of community activities and events.
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-10 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold text-lg flex items-center justify-center space-x-2 hover:from-purple-700 hover:to-pink-700 transition-all mx-auto"
            >
              <Users className="w-6 h-6" />
              <span>Join Community</span>
              <ArrowRight className="w-6 h-6" />
            </motion.button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
