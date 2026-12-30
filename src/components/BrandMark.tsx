import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Original Mom's Hand emblem combining a cradling hand, heart, and cooking spoon.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 40c0 8.5 7.5 14 18 14s18-5.5 18-14c0-3-1-5-3-6.5l-5-3.5"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 40l-2-9c-.6-2.8 1.5-5 4.2-4.2l3.8 1"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M32 34.5s-9-6-9-12.5c0-3.7 3-6.5 6.4-6.5 2.1 0 3.9 1.2 4.6 2.8.7-1.6 2.5-2.8 4.6-2.8 3.4 0 6.4 2.8 6.4 6.5 0 6.5-9 12.5-9 12.5z"
      fill="currentColor"
    />
    <path
      d="M44.5 11.5L32.2 35.2"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <ellipse
      cx="46.4"
      cy="8.8"
      rx="3.4"
      ry="4.8"
      transform="rotate(28 46.4 8.8)"
      fill="currentColor"
    />
  </svg>
);
