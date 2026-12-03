import React from 'react';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="14" fill="#14283F" />
    <path
      d="M16 44C16 35.1634 23.1634 28 32 28C40.8366 28 48 35.1634 48 44"
      stroke="#087F8C"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M32 13.5C25.5107 13.5 20.25 18.7607 20.25 25.25C20.25 33.5 32 45.5 32 45.5C32 45.5 43.75 33.5 43.75 25.25C43.75 18.7607 38.4893 13.5 32 13.5Z"
      fill="#087F8C"
    />
    <circle cx="32" cy="24.75" r="4.75" fill="#F8FAFC" />
    <circle cx="32" cy="24.75" r="2" fill="#F4A340" />
    <path d="M13.5 48H50.5" stroke="#F4A340" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);
