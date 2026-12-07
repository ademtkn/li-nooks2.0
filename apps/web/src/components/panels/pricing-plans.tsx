"use client";

import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import type { Plan } from "@linooks/contracts";
import { Card } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import { ParentGate } from "../auth/parent-gate";
import { CheckIcon } from "../icons";
import { QueryState } from "./query-state";

function PlanCard({ plan, current }: { plan: Plan; current: boolean }) {
  const { t } = useI18n();
  return (
    <li className="flex">
      <Card className="flex w-full flex-col gap-4 p-6">
        <h2 className="text-2xl font-black">{plan.name}</h2>
        {/* Fiyat kararlaştırılana kadar sözleşmedeki yer tutucu sayı gösterilmez. */}
        <p className="font-extrabold">{t(current ? "pricing.priceFree" : "pricing.priceTba")}</p>
        <ul className="flex-1 space-y-2">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm font-bold">
              <CheckIcon className="h-5 w-5 shrink-0" />
              {feature}
            </li>
          ))}
        </ul>
        {current ? (
          <p className="flex min-h-touch items-center justify-center text-sm font-extrabold">
            {t("pricing.current")}
          </p>
        ) : (
          <ParentGate label={t("pricing.upgrade")} variant="gold">
            <p className="text-center font-bold">{t("pricing.paymentSoon")}</p>
          </ParentGate>
        )}
      </Card>
    </li>
  );
}

export function PricingPlans() {
  const { t, locale } = useI18n();
  const options = useQuery({
    queryKey: ["upgrade-options", locale],
    queryFn: () =>
      api.upgradeOptions({
        free: t("pricing.free"),
        individual: t("pricing.individual"),
        class: t("pricing.class"),
        school: t("pricing.school"),
        features: {
          free: [t("pricing.f.freeBooks"), t("pricing.f.freeAvatars")],
          individual: [t("pricing.f.premiumBooks"), t("pricing.f.premiumAvatars")],
          class: [t("pricing.f.classAccess")],
          school: [t("pricing.f.schoolAccess")],
        },
      }),
  });

  return (
    <QueryState query={options}>
      {({ currentPlan, availablePlans }) => (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {currentPlan && <PlanCard plan={currentPlan} current />}
          {availablePlans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} current={false} />
          ))}
        </ul>
      )}
    </QueryState>
  );
}
