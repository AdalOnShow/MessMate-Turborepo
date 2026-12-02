// Read requests. They run in the browser through /api (see
// app/api/[...path]/route.ts) so they load in parallel; server actions
// would queue them one after another. Writes stay in app/actions.

import type {
  ActivityHistoryPage,
  BazaarHistoryPage,
  DepositHistoryPage,
  ExpenseHistoryPage,
  MealDaysPage,
  MonthClosePreviewResponse,
} from "@repo/shared";
import { apiGet } from "./api-read";
import type { BazaarPageInfo, BazaarStatus } from "../actions/bazaar";
import type {
  DepositListInfo,
  DepositSummaryResponseInfo,
} from "../actions/deposits";
import type {
  ExpenseListInfo,
  ExpenseSummaryResponseInfo,
} from "../actions/expenses";
import type { PendingInvite } from "../actions/invites";
import type { MealEntryInfo, MonthMealSummary } from "../actions/meals";
import type {
  ActivityLogInfo,
  MemberCalculationListInfo,
  MemberDashboardInfo,
  MemberData,
  MessDashboardInfo,
  UserSearchResult,
} from "../actions/members";
import type {
  MealTypeInfo,
  MessDeletePreview,
  MessInfo,
} from "../actions/messes";
import type { MonthInfo, MonthSummaryInfo } from "../actions/months";
import type { ProfileUser } from "../actions/auth";

export function getBazaarPage(
  messId: string,
  monthId: string,
  status: BazaarStatus,
  cursor?: string,
) {
  const params = new URLSearchParams({ status });
  if (cursor) params.set("cursor", cursor);
  return apiGet<BazaarPageInfo>(`/bazaar/${messId}/${monthId}?${params}`);
}

export function getDeposits(messId: string, monthId: string) {
  return apiGet<DepositListInfo>(`/deposits/${messId}/${monthId}`);
}

export function getDepositSummary(messId: string, monthId: string) {
  return apiGet<DepositSummaryResponseInfo>(
    `/deposits/${messId}/${monthId}/summary`,
  );
}

export function getExpenses(messId: string, monthId: string) {
  return apiGet<ExpenseListInfo>(`/expenses/${messId}/${monthId}`);
}

export function getExpenseSummary(messId: string, monthId: string) {
  return apiGet<ExpenseSummaryResponseInfo>(
    `/expenses/${messId}/${monthId}/summary`,
  );
}

export function getPendingInvites() {
  return apiGet<PendingInvite[]>("/invites/pending");
}

export function getMealEntries(
  messId: string,
  monthId: string,
  startDate: string,
  endDate: string,
) {
  return apiGet<MealEntryInfo[]>(
    `/meals/${messId}/${monthId}?startDate=${startDate}&endDate=${endDate}`,
  );
}

export function getMonthMealSummary(messId: string, monthId: string) {
  return apiGet<MonthMealSummary>(`/meals/${messId}/${monthId}/summary`);
}

export function getMembers(
  messId: string,
  filters?: { search?: string; role?: string; status?: string },
) {
  const params = new URLSearchParams();
  if (filters?.search) params.set("search", filters.search);
  if (filters?.role) params.set("role", filters.role);
  if (filters?.status) params.set("status", filters.status);

  const query = params.toString();
  const path = `/messes/${messId}/members${query ? `?${query}` : ""}`;

  return apiGet<MemberData[]>(path);
}

export function getMemberCalculations(messId: string) {
  return apiGet<MemberCalculationListInfo>(
    `/messes/${messId}/members/calculations`,
  );
}

export function getMessDashboard(messId: string) {
  return apiGet<MessDashboardInfo>(`/messes/${messId}/dashboard`);
}

export function getMemberDashboard(messId: string) {
  return apiGet<MemberDashboardInfo>(`/messes/${messId}/member/me`);
}

export function getRecentActivities(messId: string) {
  return apiGet<ActivityLogInfo[]>(`/messes/${messId}/activities`);
}

export function searchUsers(query: string) {
  return apiGet<UserSearchResult[]>(
    `/users/search?q=${encodeURIComponent(query)}`,
  );
}

export function getMyMess() {
  return apiGet<MessInfo | null>("/messes/me");
}

export function getDeletePreview(messId: string) {
  return apiGet<MessDeletePreview>(`/messes/${messId}/delete-preview`);
}

export function getMealTypes(messId: string) {
  return apiGet<MealTypeInfo[]>(`/messes/${messId}/meal-types`);
}

export function getActiveMonth(messId: string) {
  return apiGet<MonthInfo | null>(`/months/${messId}/active`);
}

/** Manager-only: each member's final balance if the month closed now. */
export function getMonthClosePreview(messId: string) {
  return apiGet<MonthClosePreviewResponse>(`/months/${messId}/close-preview`);
}

export function getMonthHistory(messId: string) {
  return apiGet<MonthInfo[]>(`/months/${messId}/history`);
}

export function getMonthSummary(messId: string, monthId: string) {
  return apiGet<MonthSummaryInfo>(`/months/${messId}/${monthId}/summary`);
}

export function getProfile() {
  return apiGet<ProfileUser>("/users/me");
}

// Reports "Load more" pages (server-side, cursor based).

function pageQuery(params: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const str = q.toString();
  return str ? `?${str}` : "";
}

export function getMealDaysPage(
  messId: string,
  monthId: string,
  cursor?: string,
) {
  return apiGet<MealDaysPage>(
    `/meals/${messId}/${monthId}/days${pageQuery({ cursor })}`,
  );
}

export function getExpenseHistoryPage(
  messId: string,
  monthId: string,
  type?: string,
  cursor?: string,
) {
  return apiGet<ExpenseHistoryPage>(
    `/expenses/${messId}/${monthId}/history${pageQuery({ type, cursor })}`,
  );
}

export function getDepositHistoryPage(
  messId: string,
  monthId: string,
  memberId?: string,
  cursor?: string,
) {
  return apiGet<DepositHistoryPage>(
    `/deposits/${messId}/${monthId}/history${pageQuery({ memberId, cursor })}`,
  );
}

export function getActivityHistoryPage(
  messId: string,
  category?: string,
  cursor?: string,
) {
  return apiGet<ActivityHistoryPage>(
    `/messes/${messId}/activities/history${pageQuery({ category, cursor })}`,
  );
}

export function getBazaarHistoryPage(
  messId: string,
  monthId: string,
  status: string,
  cursor?: string,
) {
  return apiGet<BazaarHistoryPage>(
    `/bazaar/${messId}/${monthId}/history${pageQuery({ status, cursor })}`,
  );
}
