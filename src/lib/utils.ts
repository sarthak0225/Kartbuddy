import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN", {
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  })}`;
}

export function timeAgo(date: Date | string | null | undefined): string {
  if (!date) return "not yet";
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));

  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function formatTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function friendlyWhen(date: Date | string | null | undefined): string {
  if (!date) return "not yet";
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const sameDay =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  const wasYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  const time = formatTime(d);
  if (sameDay) return `today at ${time}`;
  if (wasYesterday) return `yesterday at ${time}`;
  return `${formatDate(d)} at ${time}`;
}

export function storeOpenStatus(
  opensAt: string,
  closesAt: string,
): { open: boolean; label: string } {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const [openH, openM] = opensAt.split(":").map(Number);
  const [closeH, closeM] = closesAt.split(":").map(Number);
  const opens = openH * 60 + openM;
  const closes = closeH * 60 + closeM;

  const open =
    closes > opens
      ? minutes >= opens && minutes < closes
      : minutes >= opens || minutes < closes;

  return {
    open,
    label: open
      ? `Open now · closes ${formatClock(closesAt)}`
      : `Closed · opens ${formatClock(opensAt)}`,
  };
}

export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour} ${suffix}` : `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function pickupSlots(): string[] {
  const slots: string[] = [];
  const now = new Date();

  for (let day = 0; day < 2; day += 1) {
    const base = new Date(now);
    base.setDate(base.getDate() + day);
    for (const startHour of [10, 12, 14, 16, 18, 20]) {
      const endHour = startHour + 2;
      if (day === 0 && startHour <= now.getHours() + 1) continue;
      const label = day === 0 ? "Today" : "Tomorrow";
      slots.push(
        `${label}, ${clock(startHour)}–${clock(endHour)}`,
      );
    }
  }

  return slots.slice(0, 8);
}

function clock(hour24: number): string {
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour} ${suffix}`;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

export function publicOrderId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `KB-${code}`;
}
