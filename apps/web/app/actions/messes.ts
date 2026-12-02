"use server";

import { api } from "../lib/api-client";

export interface CreateMessPayload {
  name: string;
  description?: string;
}

export interface UpdateMessPayload {
  name?: string;
  description?: string | null;
  slug?: string;
}

export interface MessInfo {
  id: string;
  name: string;
  slug: string;
  description?: string;
  created_at: string;
  updated_at: string;
  current_user_role: string;
  member_id: string;
}

export async function createMess(data: CreateMessPayload) {
  return api.post<MessInfo>("/messes", data);
}

export async function updateMess(messId: string, data: UpdateMessPayload) {
  return api.patch<MessInfo>(`/messes/${messId}`, data);
}

/** Counts shown before a mess is deleted (see `getDeletePreview` read). */
export interface MessDeletePreview {
  mess_name: string;
  other_members: number;
  months: number;
  meal_entries: number;
  expenses: number;
  deposits: number;
  bazaar_submissions: number;
  pending_invites: number;
}

/** Soft-deletes the mess. Only a manager who is the last member can. */
export async function deleteMess(messId: string) {
  return api.delete<{ success: boolean; message: string }>(`/messes/${messId}`);
}

/** The caller leaves the mess (members only, between months). */
export async function leaveMess(messId: string) {
  return api.post<{ success: boolean; message: string }>(
    `/messes/${messId}/leave`,
  );
}

export interface MealTypeInfo {
  id: string;
  mess_id: string;
  name: string;
  value: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UpdateMealTypePayload {
  value?: number;
  is_active?: boolean;
}

export interface CreateMealTypePayload {
  name: string;
  value: number;
}

export async function createMealType(
  messId: string,
  data: CreateMealTypePayload,
) {
  return api.post<MealTypeInfo>(`/messes/${messId}/meal-types`, data);
}

export async function updateMealType(
  messId: string,
  mealTypeId: string,
  data: UpdateMealTypePayload,
) {
  return api.patch<MealTypeInfo>(
    `/messes/${messId}/meal-types/${mealTypeId}`,
    data,
  );
}

export async function deleteMealType(messId: string, mealTypeId: string) {
  return api.delete(`/messes/${messId}/meal-types/${mealTypeId}`);
}
