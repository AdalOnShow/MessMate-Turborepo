"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2, Trash2 } from "lucide-react";
import { useSessionStore } from "../../../store";
import { useMembers } from "../../../hooks/use-members";
import { useDeleteMess, useDeletePreview } from "../../../hooks/use-messes";
import { Sheet, SheetActions } from "../../ui/sheet";
import { QueryErrorState } from "../../feedback/QueryErrorState";

/**
 * Mess Settings → Delete mess. Only the last remaining member (a manager)
 * can delete; the API enforces this too. Delete is a soft delete, so the
 * confirm step says what disappears for everyone, not "erased forever".
 */
export function DeleteMessSection({
  messId,
  messName,
}: {
  messId: string;
  messName: string;
}) {
  const t = useTranslations("pages.settings.deleteMess");
  const currentUserId = useSessionStore((s) => s.user?.id);
  const membersQuery = useMembers(messId, { status: "ACTIVE" });
  const [open, setOpen] = useState(false);

  const others = (membersQuery.data ?? []).filter(
    (m) => m.user_id !== currentUserId,
  ).length;
  const blocked = others > 0;

  return (
    <section className="max-w-2xl rounded-xl border border-destructive/40 bg-surface p-6">
      <div className="mb-1 flex items-center gap-2">
        <Trash2 size={18} className="text-destructive" />
        <h2 className="text-lg font-semibold text-foreground">{t("title")}</h2>
      </div>
      <p className="text-sm text-foreground-muted">{t("desc")}</p>

      {blocked ? (
        <p className="mt-4 rounded-lg border border-border bg-surface-raised p-3 text-sm text-foreground-muted">
          {t("blockedOthers")}
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen(true)}
        // Wait for the member list so a mess with others never opens the
        // dialog; the server rejects it regardless.
        disabled={blocked || membersQuery.isPending || membersQuery.isError}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-destructive/60 px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 size={14} />
        {t("deleteButton")}
      </button>

      {open ? (
        <DeleteMessDialog
          messId={messId}
          messName={messName}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </section>
  );
}

function DeleteMessDialog({
  messId,
  messName,
  onClose,
}: {
  messId: string;
  messName: string;
  onClose: () => void;
}) {
  const t = useTranslations("pages.settings.deleteMess");
  const preview = useDeletePreview(messId, true);
  const deleteMess = useDeleteMess(messId);
  const [typed, setTyped] = useState("");

  const p = preview.data;
  const nameMatches = typed.trim() === messName.trim();
  const canConfirm =
    !!p && p.other_members === 0 && nameMatches && !deleteMess.isPending;

  // On success the hook goes to the dashboard (see useDeleteMess).
  const handleDelete = () => deleteMess.mutate();

  return (
    <Sheet
      onClose={onClose}
      title={t("dialogTitle")}
      size="sm"
      dismissible={!deleteMess.isPending}
    >
      {preview.isPending ? (
        <p className="flex items-center gap-2 text-sm text-foreground-muted">
          <Loader2 size={14} className="animate-spin" />
          {t("loading")}
        </p>
      ) : preview.isError || !p ? (
        <QueryErrorState
          error={preview.error}
          onRetry={preview.refetch}
          isRetrying={preview.isFetching}
          resource="this mess"
        />
      ) : p.other_members > 0 ? (
        <p className="text-sm text-foreground-muted">{t("blockedOthers")}</p>
      ) : (
        <>
          <p className="text-sm text-foreground-muted">
            {t("willRemove", { name: p.mess_name })}
          </p>
          <ul className="mt-3 space-y-1 rounded-lg border border-border bg-surface-raised p-3 text-sm text-foreground">
            <li>{t("countMonths", { count: p.months })}</li>
            <li>{t("countMeals", { count: p.meal_entries })}</li>
            <li>{t("countExpenses", { count: p.expenses })}</li>
            <li>{t("countDeposits", { count: p.deposits })}</li>
            <li>{t("countBazaar", { count: p.bazaar_submissions })}</li>
            <li>{t("countInvites", { count: p.pending_invites })}</li>
          </ul>
          <p className="mt-3 text-sm text-foreground-muted">
            {t("alsoMembership")}
          </p>

          <label
            htmlFor="delete-mess-confirm"
            className="mt-4 block text-sm font-medium text-foreground"
          >
            {t("typeToConfirm")}{" "}
            <span className="font-semibold break-all">{messName}</span>
          </label>
          <input
            id="delete-mess-confirm"
            type="text"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={deleteMess.isPending}
            className="mt-1.5 w-full rounded-lg border border-border bg-background px-4 py-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-destructive/40"
          />
        </>
      )}

      <SheetActions>
        <button
          type="button"
          onClick={onClose}
          disabled={deleteMess.isPending}
          className="rounded-lg border border-border-strong px-4 py-2 text-sm font-semibold text-foreground-muted transition-colors hover:bg-surface-raised disabled:opacity-60"
        >
          {t("cancel")}
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={!canConfirm}
          className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleteMess.isPending ? t("deleting") : t("confirmDelete")}
        </button>
      </SheetActions>
    </Sheet>
  );
}
