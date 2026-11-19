"use client";

import { useQuery } from "@tanstack/react-query";
import { qk } from "@/lib/query/keys";
import { getFeatures, getWorkingHours } from "@/lib/services/settings";

export function useWorkingHours() {
  return useQuery({ queryKey: qk.settings.workingHours, queryFn: getWorkingHours, staleTime: 5 * 60_000 });
}

export function useFeatures() {
  return useQuery({ queryKey: qk.settings.features, queryFn: getFeatures, staleTime: 5 * 60_000 });
}
