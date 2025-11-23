'use client';

import { useState, useEffect } from 'react';
import { X, AlertCircle, Info, Megaphone, Gift, AlertTriangle, PartyPopper, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import announcementsService, { Announcement } from '@/lib/api/announcements';

interface AnnouncementBannerProps {
  className?: string;
}

const getAnnouncementIcon = (type: Announcement['type']) => {
  switch (type) {
    case 'news':
      return <Info className="w-5 h-5" />;
    case 'update':
      return <AlertCircle className="w-5 h-5" />;
    case 'maintenance':
      return <AlertTriangle className="w-5 h-5" />;
    case 'promotion':
      return <Gift className="w-5 h-5" />;
    case 'warning':
      return <AlertTriangle className="w-5 h-5" />;
    case 'celebration':
      return <PartyPopper className="w-5 h-5" />;
    default:
      return <Megaphone className="w-5 h-5" />;
  }
};

const getAnnouncementStyles = (type: Announcement['type'], priority: Announcement['priority']) => {
  const baseStyles = {
    news: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    update: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
    maintenance: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
    promotion: 'bg-green-500/10 border-green-500/30 text-green-400',
    warning: 'bg-red-500/10 border-red-500/30 text-red-400',
    celebration: 'bg-pink-500/10 border-pink-500/30 text-pink-400',
  };

  const priorityStyles = {
    low: 'opacity-70',
    normal: '',
    high: 'ring-2 ring-offset-2',
    urgent: 'ring-2 ring-offset-2 animate-pulse',
  };

  return `${baseStyles[type]} ${priorityStyles[priority]}`;
};

export function AnnouncementBanner({ className = '' }: AnnouncementBannerProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnnouncements();
    
    // Refresh announcements every 5 minutes
    const interval = setInterval(fetchAnnouncements, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-rotate announcements every 10 seconds
  useEffect(() => {
    if (announcements.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % announcements.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [announcements.length]);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const active = await announcementsService.getActiveAnnouncements();
      
      // Filter out dismissed announcements
      const filtered = active.filter(a => {
        return !dismissedIds.has(a.id);
      });
      setAnnouncements(filtered);
      
      // Reset index if current announcement was dismissed
      if (filtered.length > 0 && currentIndex >= filtered.length) {
        setCurrentIndex(0);
      }
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = (id: number) => {
    setDismissedIds(prev => {
      const newSet = new Set(prev);
      newSet.add(id);
      return newSet;
    });
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    
    // Store dismissed IDs in localStorage
    const stored = JSON.parse(localStorage.getItem('dismissedAnnouncements') || '[]');
    localStorage.setItem('dismissedAnnouncements', JSON.stringify([...stored, id]));
  };

  // Load dismissed IDs from localStorage on mount
  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('dismissedAnnouncements') || '[]');
    if (Array.isArray(stored)) {
      setDismissedIds(new Set(stored));
    }
  }, []);

  // Don't show if no announcements or loading
  if (loading || announcements.length === 0) {
    return null;
  }

  const currentAnnouncement = announcements[currentIndex];
  if (!currentAnnouncement) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentAnnouncement.id}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
        className={`w-full ${className}`}
      >
        <div
          className={`relative border-b ${getAnnouncementStyles(
            currentAnnouncement.type,
            currentAnnouncement.priority
          )}`}
        >
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              {/* Left side - Icon and content */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex-shrink-0">
                  {getAnnouncementIcon(currentAnnouncement.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-sm sm:text-base truncate">
                      {currentAnnouncement.title}
                    </h3>
                    {announcements.length > 1 && (
                      <span className="text-xs opacity-70">
                        ({currentIndex + 1}/{announcements.length})
                      </span>
                    )}
                  </div>
                  {currentAnnouncement.content && (
                    <p className="text-xs sm:text-sm mt-1 line-clamp-2 opacity-90">
                      {currentAnnouncement.content}
                    </p>
                  )}
                </div>
              </div>

              {/* Right side - Navigation and dismiss */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {announcements.length > 1 && (
                  <>
                    <button
                      onClick={() => setCurrentIndex((prev) => 
                        prev === 0 ? announcements.length - 1 : prev - 1
                      )}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                      aria-label="Previous announcement"
                    >
                      <ChevronRight className="w-4 h-4 rotate-180" />
                    </button>
                    <button
                      onClick={() => setCurrentIndex((prev) => 
                        (prev + 1) % announcements.length
                      )}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                      aria-label="Next announcement"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleDismiss(currentAnnouncement.id)}
                  className="p-1 hover:bg-white/10 rounded transition-colors"
                  aria-label="Dismiss announcement"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Progress bar for auto-rotation */}
          {announcements.length > 1 && (
            <motion.div
              className="absolute bottom-0 left-0 h-0.5 bg-current opacity-30"
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 10, ease: 'linear', repeat: Infinity }}
            />
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

