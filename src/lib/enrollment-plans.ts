export const ENROLLMENT_PLANS = {
  workbook: {
    label: 'Practice Workbook',
    price: 2999,
    accessDuration: '1 year',
  },
  workbookLive: {
    label: 'Practice Workbook with Live Session',
    price: 9999,
    accessDuration: '1 year',
  },
} as const;

export type EnrollmentPlanId = keyof typeof ENROLLMENT_PLANS;

export function getEnrollmentPlan(id: string) {
  return Object.hasOwn(ENROLLMENT_PLANS, id) ? ENROLLMENT_PLANS[id as EnrollmentPlanId] : null;
}
