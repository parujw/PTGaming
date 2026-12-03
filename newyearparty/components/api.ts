"use client";
import type { EventSettings } from "@/lib/seed";

export type PublicMember = { id: string; nickname: string; character: string; costume: string; photo: string | null; art: string | null };
export type Phase = "open" | "closed" | "matched" | "revealing" | "ended";
export type Me = {
  member: PublicMember & {
    inviteOpened: boolean; rsvp: "yes" | "no" | null; rsvpAt: string | null;
    drawOpt: "in" | "out" | null; drawOptAt: string | null; resultViewed: boolean;
  };
  event: EventSettings;
  phase: Phase;
  inDraw: boolean;
  canReveal: boolean;
  counts: { total: number; yes: number; drawIn: number; replied: number };
};
export type Reveal = { first: boolean; receiver: PublicMember; roster: PublicMember[] };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      method: init?.method ?? (init?.json !== undefined ? "POST" : "GET"),
      headers: init?.json !== undefined ? { "Content-Type": "application/json" } : init?.headers,
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(0, "เชื่อมต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error || "ระบบขัดข้อง ลองใหม่อีกครั้ง");
  return data as T;
}

export const fullName = (m: { character: string }) => "พ. " + m.character;
