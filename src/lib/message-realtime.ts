// Realtime subscription for in-portal chat messages.
//
// Subscribes to INSERT events on the student_messages table so new messages
// appear near-instantly without a refresh. The subscription respects RLS —
// each viewer only receives events for students they're allowed to see
// (the same policies that gate the table reads).
//
// On a new message, invalidate the student/roster queries so they refetch
// and the new message renders.

import { useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Query keys that carry student messages (must match the store's Q keys). */
const MESSAGE_QUERY_KEYS = [
  ["myStudent"],
  ["coachRoster"],
  ["csmRoster"],
  ["allStudents"],
] as const;

/** Subscribe to student_messages INSERT events and invalidate student
 *  queries so new messages render without a manual refresh. RLS scopes
 *  the subscription to students the viewer is allowed to see. */
export function useMessageRealtime(queryClient: QueryClient): void {
  useEffect(() => {
    const channel = supabase
      .channel("student_messages_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "student_messages" },
        () => {
          for (const key of MESSAGE_QUERY_KEYS) {
            queryClient.invalidateQueries({ queryKey: [...key] });
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
