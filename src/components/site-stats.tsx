"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const VISITOR_ID_KEY = "uzh-rooms-visitor-id";

interface Stats {
  visitors: number;
  bookings: number;
}

function getOrCreateVisitorId(): string | undefined {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    // storage blocked — still show the totals, just don't count this visit
    return undefined;
  }
}

/**
 * Two small counters for the "built with AI" panel. Visitors are counted
 * anonymously by a random ID kept in this browser — see
 * 20260916000019_site_stats.sql.
 */
export function SiteStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    createClient()
      .rpc("record_visit", { p_visitor_id: getOrCreateVisitorId() })
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
        setStats(data as unknown as Stats);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!stats) return null;

  return (
    <dl
      className="mt-6 grid grid-cols-2 gap-4 border-t border-uzh-blue-4 pt-5"
      title="Visitors are counted anonymously using a random ID stored in your browser — no personal data."
    >
      <div>
        <dd className="text-3xl font-bold text-white">{stats.visitors.toLocaleString("de-CH")}</dd>
        <dt className="text-sm text-uzh-blue-1">people have tried this demo</dt>
      </div>
      <div>
        <dd className="text-3xl font-bold text-white">{stats.bookings.toLocaleString("de-CH")}</dd>
        <dt className="text-sm text-uzh-blue-1">demo bookings made</dt>
      </div>
    </dl>
  );
}
