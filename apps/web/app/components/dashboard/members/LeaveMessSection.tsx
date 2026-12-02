"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { useLeaveMess } from "../../../hooks/use-messes";
import { Sheet, SheetActions } from "../../ui/sheet";

/**
 * Members page → Leave mess. A member can leave any time; their open-month
 * meals and costs are settled when the month closes. Managers are told to
 * hand over the role or delete the mess instead (the API enforces this).
 */
export function LeaveMessSection({
  messId,
  messName,
  isManager,
}: {
  messId: string;
  messName: string;
  isManager: boolean;
}) {
  const t = useTranslations("members.leaveMess");
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-8 rounded-xl border border-border bg-surface p-5">
      <div className="mb-1 flex items-center gap-2">
        <LogOut size={16} className="text-foreground-muted" />
        <h2 className="text-base font-semibold text-foreground">
          {t("title")}
        </h2>
      </div>

      {isManager ? (
        <>
          <p className="text-sm text-foreground-muted">{t("blockedManager")}</p>
          <Link
            href="/dashboard/settings"
            className="mt-4 inline-flex rounded-lg border border-border-strong px-4 py-2 text-sm font-semibold text-foreground-muted transition-colors hover:bg-surface-raised"
          >
            {t("goToSettings")}
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm text-foreground-muted">{t("desc")}</p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-destructive/60 px-4 py-2 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={14} />
            {t("leaveButton")}
          </button>
        </>
      )}

      {open ? (
        <LeaveMessDialog
          messId={messId}
          messName={messName}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </section>
  );
}

function LeaveMessDialog({
  messId,
  messName,
  onClose,
}: {
  messId: string;
  messName: string;
  onClose: () => void;
}) {
  const t = useTranslations("members.leaveMess");
  // On success the hook goes to the dashboard (see useLeaveMess).
  const leave = useLeaveMess(messId);

  return (
    <Sheet
      onClose={onClose}
      title={t("dialogTitle")}
      size="sm"
      dismissible={!leave.isPending}
    >
      <p className="text-sm text-foreground-muted">
        {t("dialogBody", { name: messName })}
      </p>
      <SheetActions>
        <button
          type="button"
          onClick={onClose}
          disabled={leave.isPending}
          className="rounded-lg border border-border-strong px-4 py-2 text-sm font-semibold text-foreground-muted transition-colors hover:bg-surface-raised disabled:opacity-60"
        >
          {t("cancel")}
        </button>
        <button
          type="button"
          onClick={() => leave.mutate()}
          disabled={leave.isPending}
          className="rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {leave.isPending ? t("leaving") : t("confirmLeave")}
        </button>
      </SheetActions>
    </Sheet>
  );
}
