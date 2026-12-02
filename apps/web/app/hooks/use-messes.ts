"use client";

import { getDeletePreview, getMealTypes, getMyMess } from "../lib/reads";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  createMess,
  updateMess,
  createMealType,
  updateMealType,
  deleteMealType,
  deleteMess,
  leaveMess,
  type MessInfo,
  type MealTypeInfo,
  type UpdateMessPayload,
  type CreateMealTypePayload,
  type UpdateMealTypePayload,
} from "../actions/messes";
import { useRouter } from "next/navigation";
import { unwrap } from "../lib/action-result";
import { startNavigationProgress } from "../lib/navigation-progress";

export function useGetMyMess(enabled = true) {
  return useQuery({
    queryKey: ["my-mess"],
    queryFn: async () => {
      const result = await unwrap(getMyMess());
      return result;
    },
    enabled,
  });
}

export function useCreateMess() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { successMessage: "messCreated" },
    mutationFn: async (payload: { name: string; description?: string }) => {
      const result = await unwrap(createMess(payload));
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-mess"] });
    },
  });
}

export function useUpdateMess(messId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { successMessage: "messSettingsSaved" },
    mutationFn: async (payload: UpdateMessPayload) => {
      if (!messId) throw new Error("No mess ID");
      const result = await unwrap(updateMess(messId, payload));
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-mess"] });
    },
  });
}

export function useGetMealTypes(messId: string | undefined) {
  return useQuery({
    queryKey: ["meal-types", messId],
    queryFn: async () => {
      if (!messId) return [];
      const result = await unwrap(getMealTypes(messId));
      return result;
    },
    enabled: !!messId,
  });
}

export function useUpdateMealType(messId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { successMessage: "mealTypeUpdated" },
    mutationFn: async ({
      mealTypeId,
      data,
    }: {
      mealTypeId: string;
      data: UpdateMealTypePayload;
    }) => {
      if (!messId) throw new Error("No mess ID");
      const result = await unwrap(updateMealType(messId, mealTypeId, data));
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-types", messId] });
    },
  });
}

export function useCreateMealType(messId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { successMessage: "mealTypeAdded" },
    mutationFn: async (payload: CreateMealTypePayload) => {
      if (!messId) throw new Error("No mess ID");
      const result = await unwrap(createMealType(messId, payload));
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-types", messId] });
    },
  });
}

export function useDeleteMealType(messId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    meta: { successMessage: "mealTypeDeleted" },
    mutationFn: async (mealTypeId: string) => {
      if (!messId) throw new Error("No mess ID");
      const result = await unwrap(deleteMealType(messId, mealTypeId));
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-types", messId] });
    },
  });
}

export {
  type MessInfo,
  type MealTypeInfo,
  type UpdateMessPayload,
  type CreateMealTypePayload,
  type UpdateMealTypePayload,
};

/** Counts for the delete confirm step; loaded only while it is open. */
export function useDeletePreview(messId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["mess-delete-preview", messId],
    queryFn: () => unwrap(getDeletePreview(messId!)),
    enabled: !!messId && enabled,
    // Always show fresh counts when the dialog opens.
    staleTime: 0,
    gcTime: 0,
  });
}

/**
 * After leaving or deleting, the user has no mess. Go to the dashboard (it
 * shows the create/join options), say there's no mess so pages stop asking
 * for its data, then drop everything cached for it. Done here, not in the
 * caller's `mutate` callbacks: the calling page unmounts once `my-mess` is
 * null, and TanStack skips callbacks of unmounted callers.
 */
function forgetMess(
  queryClient: QueryClient,
  router: ReturnType<typeof useRouter>,
) {
  startNavigationProgress();
  router.replace("/dashboard");
  queryClient.setQueryData(["my-mess"], null);
  queryClient.removeQueries({
    predicate: (q) =>
      q.queryKey[0] !== "my-mess" && q.queryKey[0] !== "profile",
  });
}

export function useDeleteMess(messId: string | undefined) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    // `invalidate: false`: refetching the deleted mess's queries would 403.
    meta: { successMessage: "messDeleted", invalidate: false },
    mutationFn: () => unwrap(deleteMess(messId!)),
    onSuccess: () => forgetMess(queryClient, router),
  });
}

export function useLeaveMess(messId: string | undefined) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    meta: { successMessage: "leftMess", invalidate: false },
    mutationFn: () => unwrap(leaveMess(messId!)),
    onSuccess: () => forgetMess(queryClient, router),
  });
}
