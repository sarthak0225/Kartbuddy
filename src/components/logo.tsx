import { cn } from "@/lib/utils";

export function KartbuddyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("h-9 w-9", className)}
      aria-hidden="true"
      fill="none"
    >
      <rect width="40" height="40" rx="12" fill="#14532D" />
      <path
        d="M9.8 16.4h20.4l-2.3 11.2a3.2 3.2 0 0 1-3.2 2.6H15.3a3.2 3.2 0 0 1-3.2-2.6L9.8 16.4Z"
        fill="#D9F99D"
      />
      <path
        d="M15.6 16.4a4.4 4.4 0 0 1 8.8 0"
        stroke="#14532D"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M22.4 13.7c.9-2.6 3.3-4 5.9-3.7-.1 2.7-1.8 5.2-5.3 5.1"
        fill="#D9F99D"
      />
      <circle cx="31.1" cy="9.4" r="2.4" fill="#F0B429" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <KartbuddyMark />
      <span className="font-display text-[1.35rem] font-semibold tracking-tight">
        Kartbuddy
      </span>
    </span>
  );
}
