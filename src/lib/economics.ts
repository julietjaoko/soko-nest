export interface HubEconomicsInputs {
  enrolledChildren: number; // Daily paid slots baseline: 20 (buffered with 24–25 enrolled children)
  operatingDays: number;
  motherDailyFeeKes: number;
  partnerSubsidyKes: number;
  caregiverCount: number;
  caregiverMonthlyWageKes: number;
  porridgeCostPerDayKes: number;
  facilityUtilitiesKes: number;
  sanitationSuppliesDataKes: number;
  microInsurancePerDayKes: number;
  platformFeeRate: number; // e.g., 0.10 for 10%
}

export interface HubEconomicsOutput {
  monthlyChildDays: number;
  motherFeesTotalKes: number;
  partnerSubsidyTotalKes: number;
  grossHubRevenueKes: number;
  caregiverWagesTotalKes: number;
  porridgeTotalKes: number;
  facilityUtilitiesKes: number;
  sanitationSuppliesDataKes: number;
  microInsuranceTotalKes: number;
  platformFeeKes: number;
  totalOperationalCostsKes: number;
  hubNetSurplusKes: number;
  unitCostPerChildDayKes: number;
  fundingGapPerChildDayKes: number;
  smsCostPerHubKes: number;
  sharedUssdFixedRentalKes: number;
  platformNetMarginPerHubKes: number;
  networkRevenue35HubsKes: number;
  networkRevenue40HubsKes: number;
}

export const SPEC_BASELINE_ECONOMICS: HubEconomicsInputs = {
  enrolledChildren: 20,
  operatingDays: 26,
  motherDailyFeeKes: 120,
  partnerSubsidyKes: 40,
  caregiverCount: 2,
  caregiverMonthlyWageKes: 23000,
  porridgeCostPerDayKes: 15,
  facilityUtilitiesKes: 5000,
  sanitationSuppliesDataKes: 3500,
  microInsurancePerDayKes: 3,
  platformFeeRate: 0.1,
};

export const LAUNCH_KIT_TOTAL_KES = 27000;

export const LAUNCH_KIT_ITEMS = [
  {
    id: "tablet-kit",
    item: "Ruggedized Android tablet + bumper + 20,000mAh power bank",
    costKes: 11000,
  },
  {
    id: "flooring",
    item: "Interlocking high-density EVA foam play & nap flooring",
    costKes: 6000,
  },
  {
    id: "montessori",
    item: "Tactile Montessori equipment (wooden counting boards, abacuses, tracing sets)",
    costKes: 5500,
  },
  {
    id: "audio-play",
    item: "Recreational physical assets & ruggedized Bluetooth audio speaker",
    costKes: 2500,
  },
  {
    id: "sanitation",
    item: "Baseline medical kit, pediatric sanitation station & art chalkboards",
    costKes: 2000,
  },
] as const;

export const SMS_COST_PER_HUB_KES = 500;
export const SHARED_USSD_FIXED_RENTAL_KES = 3000;

export function calculateHubEconomics(inputs: HubEconomicsInputs): HubEconomicsOutput {
  const monthlyChildDays = Math.max(1, inputs.enrolledChildren * inputs.operatingDays);
  const motherFeesTotalKes = inputs.motherDailyFeeKes * monthlyChildDays;
  const partnerSubsidyTotalKes = inputs.partnerSubsidyKes * monthlyChildDays;
  const grossHubRevenueKes = motherFeesTotalKes + partnerSubsidyTotalKes;

  const caregiverWagesTotalKes = inputs.caregiverCount * inputs.caregiverMonthlyWageKes;
  const porridgeTotalKes = inputs.porridgeCostPerDayKes * monthlyChildDays;
  const microInsuranceTotalKes = inputs.microInsurancePerDayKes * monthlyChildDays;
  const platformFeeKes = Math.round(grossHubRevenueKes * inputs.platformFeeRate);

  const totalOperationalCostsKes =
    caregiverWagesTotalKes +
    porridgeTotalKes +
    inputs.facilityUtilitiesKes +
    inputs.sanitationSuppliesDataKes +
    microInsuranceTotalKes +
    platformFeeKes;

  const hubNetSurplusKes = grossHubRevenueKes - totalOperationalCostsKes;
  const unitCostPerChildDayKes = totalOperationalCostsKes / monthlyChildDays;
  const fundingGapPerChildDayKes = unitCostPerChildDayKes - inputs.motherDailyFeeKes;

  // Low-cost SMS (~KES 500/hub/mo) + shared USSD channel rental (~KES 3,000/mo platform-wide)
  const netBeforeFixedPerHub = platformFeeKes - SMS_COST_PER_HUB_KES;
  const amortizedUssdAt40 = Math.round(SHARED_USSD_FIXED_RENTAL_KES / 40);
  const platformNetMarginPerHubKes = netBeforeFixedPerHub - amortizedUssdAt40;
  const networkRevenue35HubsKes = Math.max(
    0,
    netBeforeFixedPerHub * 35 - SHARED_USSD_FIXED_RENTAL_KES
  );
  const networkRevenue40HubsKes = Math.max(
    0,
    netBeforeFixedPerHub * 40 - SHARED_USSD_FIXED_RENTAL_KES
  );

  return {
    monthlyChildDays,
    motherFeesTotalKes,
    partnerSubsidyTotalKes,
    grossHubRevenueKes,
    caregiverWagesTotalKes,
    porridgeTotalKes,
    facilityUtilitiesKes: inputs.facilityUtilitiesKes,
    sanitationSuppliesDataKes: inputs.sanitationSuppliesDataKes,
    microInsuranceTotalKes,
    platformFeeKes,
    totalOperationalCostsKes,
    hubNetSurplusKes,
    unitCostPerChildDayKes,
    fundingGapPerChildDayKes,
    smsCostPerHubKes: SMS_COST_PER_HUB_KES,
    sharedUssdFixedRentalKes: SHARED_USSD_FIXED_RENTAL_KES,
    platformNetMarginPerHubKes,
    networkRevenue35HubsKes,
    networkRevenue40HubsKes,
  };
}

export function formatKes(amount: number, decimals = 0): string {
  return `KES ${amount.toLocaleString("en-KE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
