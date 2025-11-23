'use client';

import { usePathname } from 'next/navigation';
import { AnnouncementBanner } from './AnnouncementBanner';

/**
 * Conditionally shows announcement banner based on current route
 * Excludes: auth pages, packages page, admin pages
 */
export function ConditionalAnnouncementBanner() {
  const pathname = usePathname();

  // Exclude paths
  const excludedPaths = [
    '/auth',
    '/packages',
    '/admin',
  ];

  // Check if current path should be excluded
  const shouldExclude = excludedPaths.some(path => pathname.startsWith(path));

  if (shouldExclude) {
    return null;
  }

  return <AnnouncementBanner />;
}

