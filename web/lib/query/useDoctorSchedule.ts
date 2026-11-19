"use client";

import { useQuery } from "@tanstack/react-query";
import { qk } from "@/lib/query/keys";
import { getDoctorScheduleByRoom, getDoctorScheduleByDoctor, getScheduleTableByWeek, getPercentageTypes, getScheduleStatuses, getSpecialtiesForSchedule, getWeekDays, getDoctorScheduleFlat } from "@/lib/services/doctorSchedule";
import { getRooms } from "@/lib/services/rooms";
import { getPaymentMethods } from "@/lib/services/paymentMethods";
import { getPatientTypes } from "@/lib/services/patientTypes";
import { getBranches } from "@/lib/services/branches";
import { getDoctorOptions } from "@/lib/services/doctors";

export function useDoctorScheduleByRoom(day: string, currentPage = 1, numberOfItemsPerPage = 50, searchKey?: string) {
  return useQuery({
    queryKey: qk.doctorSchedule.byRoom({ day, currentPage, numberOfItemsPerPage, searchKey }),
    queryFn: () => getDoctorScheduleByRoom({ day, currentPage, numberOfItemsPerPage, searchKey }),
  });
}

export function useDoctorScheduleByDoctor(day: string, specialtyId?: string, searchKey?: string) {
  return useQuery({
    queryKey: qk.doctorSchedule.byDoctor({ day, specialtyId, searchKey }),
    queryFn: () => getDoctorScheduleByDoctor({ day, specialtyId, searchKey }),
  });
}

export function useScheduleTableByWeek(params: { dateFrom?: string; dateTo?: string; specialtyId?: string; doctorId?: string; branchId?: string }) {
  return useQuery({
    queryKey: qk.doctorSchedule.byWeek(params),
    queryFn: () => getScheduleTableByWeek(params),
  });
}

export function usePercentageTypes() {
  return useQuery({ queryKey: qk.catalog.percentageTypes, queryFn: getPercentageTypes, staleTime: 5 * 60_000 });
}
export function useScheduleStatuses() {
  return useQuery({ queryKey: qk.catalog.scheduleStatuses, queryFn: getScheduleStatuses, staleTime: 5 * 60_000 });
}
export function useWeekDays() {
  return useQuery({ queryKey: qk.catalog.weekDays, queryFn: getWeekDays, staleTime: 5 * 60_000 });
}
export function useSpecialtiesForSchedule(doctorId?: string) {
  return useQuery({ queryKey: qk.specialties.list(doctorId), queryFn: () => getSpecialtiesForSchedule(doctorId), staleTime: 60_000 });
}
export function useRoomOptions() {
  return useQuery({
    queryKey: qk.rooms.list({ currentPage: 1, numberOfItemsPerPage: 100 }),
    queryFn: () => getRooms({ currentPage: 1, numberOfItemsPerPage: 100 }),
    staleTime: 60_000,
  });
}
export function usePaymentMethods() {
  return useQuery({ queryKey: qk.catalog.paymentMethods, queryFn: getPaymentMethods, staleTime: 5 * 60_000 });
}
export function usePatientTypes() {
  return useQuery({ queryKey: qk.catalog.patientTypes, queryFn: getPatientTypes, staleTime: 5 * 60_000 });
}
export function useBranches() {
  return useQuery({ queryKey: qk.catalog.branches, queryFn: getBranches, staleTime: 5 * 60_000 });
}
export function useDoctorOptions(searchKey?: string) {
  return useQuery({ queryKey: qk.doctors.options({ searchKey }), queryFn: () => getDoctorOptions(undefined, searchKey) });
}
