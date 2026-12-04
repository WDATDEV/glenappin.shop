"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";

export function AnnouncementBar({ text }: { text: string }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <div className="bg-neutral-700 text-neutral-0" role="region" aria-label="Announcement">
      <div className="relative mx-auto flex min-h-11 w-full max-w-container items-center justify-center px-14 py-2">
        <p className="text-center text-body-xs tracking-wide">{text}</p>
        <Button
          variant="icon"
          className="absolute right-1 text-neutral-0 hover:bg-white/10 hover:text-neutral-0"
          aria-label="Dismiss announcement"
          onClick={() => {
            document.cookie = "ga_announcement=1; Path=/; SameSite=Lax";
            setVisible(false);
          }}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            ×
          </span>
        </Button>
      </div>
    </div>
  );
}
