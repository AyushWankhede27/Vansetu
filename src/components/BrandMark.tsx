export function BrandMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="currentColor" fillOpacity="0.14" />
      <path
        d="M5 24C9.5 17.5 13.8 14.5 18 14.5C22.2 14.5 26.5 17.5 31 24"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M5 25.5H31" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
      <path
        d="M18 14.5C18 10.6 20.6 8 24 7.5C23.6 11 21.4 13.8 18 14.5Z"
        fill="#10B981"
      />
      <path
        d="M18 14.5C18 11.4 15.8 9.2 13 8.8C13.4 11.6 15.3 13.9 18 14.5Z"
        fill="#F59E0B"
      />
      <path d="M12.5 21V25.5M18 18.5V25.5M23.5 21V25.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
