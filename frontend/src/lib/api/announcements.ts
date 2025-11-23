import axios from 'axios';
import { buildApiPath } from '@/config/env';

export interface Announcement {
  id: number;
  title: string;
  content: string;
  type: 'news' | 'update' | 'maintenance' | 'promotion' | 'warning' | 'celebration';
  category: string;
  is_featured: boolean;
  is_active: boolean;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  start_date?: string;
  end_date?: string;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementsResponse {
  success: boolean;
  data: Announcement[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
  };
}

class AnnouncementsService {
  /**
   * Get active announcements
   */
  async getActiveAnnouncements(): Promise<Announcement[]> {
    try {
      const response = await axios.get<AnnouncementsResponse>(
        buildApiPath('/announcements'),
        {
          params: {
            limit: 10,
            page: 1
          }
        }
      );

      if (response.data.success) {
        // Filter for active announcements that are currently valid
        const now = new Date();
        return response.data.data.filter(announcement => {
          if (!announcement.is_active) return false;
          
          // Check if announcement is within date range
          if (announcement.start_date) {
            const startDate = new Date(announcement.start_date);
            if (now < startDate) return false;
          }
          
          if (announcement.end_date) {
            const endDate = new Date(announcement.end_date);
            if (now > endDate) return false;
          }
          
          return true;
        });
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch announcements:', error);
      return [];
    }
  }

  /**
   * Get featured announcements
   */
  async getFeaturedAnnouncements(): Promise<Announcement[]> {
    try {
      const response = await axios.get<AnnouncementsResponse>(
        buildApiPath('/announcements/featured')
      );

      if (response.data.success) {
        return response.data.data;
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch featured announcements:', error);
      return [];
    }
  }
}

export default new AnnouncementsService();

