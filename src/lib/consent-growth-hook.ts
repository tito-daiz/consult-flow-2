/**
 * useConsentGrowth — a focused hook for the consent and growth panel
 * (guidebook item 22). Calls the generic mutateStudentFn server function
 * directly and invalidates the store's queries so reads refresh.
 *
 * Exists as a separate hook so store.tsx (already at capacity) doesn't
 * need to grow with four more actions.
 */

import { useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { mutateStudentFn } from "./data-write.functions";
import type { ConsentType, GrowthSignalType } from "./consent-growth";

export function useConsentGrowth(studentId: string) {
  const mutate = useServerFn(mutateStudentFn);
  const queryClient = useQueryClient();

  const run = useCallback(
    async (mutation: string, params: Record<string, unknown>) => {
      await mutate({ data: { studentId, mutation, params } });
      queryClient.invalidateQueries({ queryKey: ["allStudents"] });
      queryClient.invalidateQueries({ queryKey: ["coachRoster"] });
      queryClient.invalidateQueries({ queryKey: ["csmRoster"] });
      queryClient.invalidateQueries({ queryKey: ["myStudent"] });
    },
    [mutate, queryClient, studentId],
  );

  const setConsent = useCallback(
    (
      type: ConsentType,
      status: "pending" | "granted" | "declined",
      requestedBy: string,
      note?: string,
    ) => run("setConsent", { type, status, requestedBy, note }),
    [run],
  );

  const addGrowthSignal = useCallback(
    (type: GrowthSignalType, description: string, createdBy: string) =>
      run("addGrowthSignal", { type, description, createdBy }),
    [run],
  );

  const addReferral = useCallback(
    (
      referral: {
        referredName: string;
        referredContact: string;
        enrolmentValue?: number;
        note?: string;
      },
      createdBy: string,
    ) => run("addReferral", { ...referral, createdBy }),
    [run],
  );

  const updateReferral = useCallback(
    (
      referralId: string,
      updates: {
        status?: "pending" | "enrolled" | "paid" | "not_enrolled";
        enrolmentValue?: number;
        note?: string;
      },
    ) => run("updateReferral", { referralId, ...updates }),
    [run],
  );

  return { setConsent, addGrowthSignal, addReferral, updateReferral };
}
