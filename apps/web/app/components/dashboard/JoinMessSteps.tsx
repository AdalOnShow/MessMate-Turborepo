"use client";

import { useTranslations } from "next-intl";
import { Users } from "lucide-react";
import { cn } from "../../lib/utils";

const STEPS = [
  ["n1", "step1"],
  ["n2", "step2"],
  ["n3", "step3"],
] as const;

/**
 * How someone without a mess joins an existing one. Mirrors the real flow:
 * the manager invites from Members → Add Member and the invite shows in the
 * dashboard's InviteBanner. There is no join code or link, so none is shown.
 * Secondary to "Create Mess": quiet surface, no button.
 */
export function JoinMessSteps({ className }: { className?: string }) {
  const t = useTranslations("pages.joinMess");

  return (
    <section
      aria-labelledby="join-mess-title"
      className={cn(
        "rounded-xl border border-border bg-surface p-4 text-left md:p-5",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Users size={16} className="shrink-0 text-foreground-muted" />
        <h2
          id="join-mess-title"
          className="text-sm font-semibold text-foreground"
        >
          {t("title")}
        </h2>
      </div>
      <ol className="mt-3 space-y-2.5">
        {STEPS.map(([num, step]) => (
          <li key={step} className="flex gap-3 text-sm">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border-strong text-xs font-semibold text-foreground-muted"
            >
              {t(num)}
            </span>
            <span className="min-w-0 pt-0.5 text-foreground-muted">
              {t(step)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
