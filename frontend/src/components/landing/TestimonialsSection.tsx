'use client';

import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';

export function TestimonialsSection() {
  const testimonials = [
    {
      name: 'Alex M.',
      role: 'Active Trader',
      content: "Amazing platform! I've earned over 5,000 USDT through the referral system. The mining rewards are consistent and the withdrawal process is smooth.",
      rating: 5,
      avatar: 'AM'
    },
    {
      name: 'Sarah K.',
      role: 'Crypto Enthusiast',
      content: "The mining simulation is engaging and the rewards are real. Highly recommended! The 3-level referral system has helped me build a passive income stream.",
      rating: 5,
      avatar: 'SK'
    },
    {
      name: 'Mike R.',
      role: 'Investor',
      content: "Easy to use interface and excellent customer support. Great investment platform. I've completed multiple mining packages and the returns are impressive.",
      rating: 5,
      avatar: 'MR'
    },
    {
      name: 'Jennifer L.',
      role: 'Blockchain Developer',
      content: "As a developer, I appreciate the security features and multi-chain support. The platform is well-built and the team is responsive to feedback.",
      rating: 5,
      avatar: 'JL'
    },
    {
      name: 'David T.',
      role: 'Business Owner',
      content: "The KYC process was straightforward and the platform is trustworthy. I've successfully withdrawn multiple times without any issues.",
      rating: 5,
      avatar: 'DT'
    },
    {
      name: 'Emma W.',
      role: 'Crypto Newbie',
      content: "Perfect for beginners! The interface is intuitive and the mining system is easy to understand. I've already earned my first 1,000 USDT.",
      rating: 5,
      avatar: 'EW'
    }
  ];

  return (
    <section id="testimonials" className="py-20 bg-gradient-to-b from-[#0B0F1C] to-black relative overflow-hidden">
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
            What Our Users Say
          </h2>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Join thousands of satisfied users earning passive income
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10 hover:border-[#0EA5E9]/30 hover:bg-white/8 transition-all duration-300 group"
            >
              {/* Quote Icon */}
              <div className="mb-4">
                <Quote className="w-8 h-8 text-[#0EA5E9]/50" />
              </div>

              {/* Rating */}
              <div className="flex items-center gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                ))}
              </div>

              {/* Content */}
              <p className="text-gray-300 mb-6 leading-relaxed">
                "{testimonial.content}"
              </p>

              {/* Author */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {testimonial.avatar}
                </div>
                <div>
                  <div className="text-white font-semibold">{testimonial.name}</div>
                  <div className="text-gray-400 text-sm">{testimonial.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
