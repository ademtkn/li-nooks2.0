"use client";

import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import { USE_API } from "@/lib/kid-api-config";
import type { Plan } from "@linooks/contracts";
import { Button, Card } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ParentGate } from "../auth/parent-gate";
import { CheckIcon } from "../icons";
import { ConnectedPricing } from "./pricing-connected";
import { QueryState } from "./query-state";

function PlanPreview({ plan }: { plan: Plan }) {
  const { t } = useI18n();
  const [previewed, setPreviewed] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (previewed) title.current?.focus();
  }, [previewed]);

  return (
    <div className="space-y-4 text-center">
      <h3 ref={title} tabIndex={-1} className="text-xl font-black">
        {t(previewed ? "pricing.demoSelected" : "pricing.reviewTitle", { plan: plan.name })}
      </h3>
      {!previewed && (
        <>
          <p className="text-sm font-bold">{t("pricing.selectionHelp")}</p>
          <p className="rounded-2xl bg-ln-tint p-4 font-extrabold">{t("pricing.priceTba")}</p>
          <Button variant="gold" className="w-full" onClick={() => setPreviewed(true)}>
            {t("pricing.previewSelection")}
          </Button>
        </>
      )}
      {previewed && (
        <output className="block rounded-2xl bg-ln-tint p-4 text-sm font-bold">
          {t("pricing.noCharge")}
        </output>
      )}
      <Button asChild variant={previewed ? "gold" : "white"} className="w-full">
        <Link href="/kid/home">{t("pricing.keepReading")}</Link>
      </Button>
    </div>
  );
}

function PlanCard({ plan, current }: { plan: Plan; current: boolean }) {
  const { t } = useI18n();
  return (
    <li className="flex">
      <Card
        className={`ln-light v2-plan-card flex w-full flex-col gap-4 p-6 ${plan.tier === "individual" ? "v2-plan-featured" : ""}`}
      >
        <h2 className="text-2xl font-black">{plan.name}</h2>
        {/* Fiyat kararlaştırılana kadar sözleşmedeki yer tutucu sayı gösterilmez. */}
        <p className="font-extrabold">
          {t(plan.tier === "free" ? "pricing.priceFree" : "pricing.priceTba")}
        </p>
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
            {t("pricing.currentPlan")}
          </p>
        ) : (
          <ParentGate label={t("pricing.reviewTitle", { plan: plan.name })} variant="gold">
            <PlanPreview plan={plan} />
          </ParentGate>
        )}
      </Card>
    </li>
  );
}

export function PricingPlans() {
  return USE_API ? <ConnectedPricing /> : <PracticePricingPlans />;
}
function PracticePricingPlans() {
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
      {({ currentPlan, availablePlans, trialAvailable, trialDays }) => (
        <div className="space-y-6">
          {trialAvailable && trialDays > 0 && (
            <p className="text-center text-sm font-bold">
              {t("pricing.trialInfo", { days: trialDays })}
            </p>
          )}
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {currentPlan && <PlanCard plan={currentPlan} current />}
            {availablePlans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} current={false} />
            ))}
          </ul>
        </div>
      )}
    </QueryState>
  );
}
