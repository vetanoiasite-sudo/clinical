"use client";

import PageHeader from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { useLocale } from "@/contexts/LocaleContext";

/** Placeholder for a route whose page hasn't been built yet. Used so the
 *  sidebar/dashboard stay fully clickable while the remaining screens are
 *  built out — never silently drop a route. */
export default function ComingSoon({ titleKey }: { titleKey: string }) {
  const { t } = useLocale();
  return (
    <div>
      <PageHeader title={t(titleKey)} />
      <EmptyState message={t("common.comingSoon")} />
    </div>
  );
}
