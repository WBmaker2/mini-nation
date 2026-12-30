export const BALANCE_VERSION = "1.0.0";

import type { BalanceTable } from "../domain/types";

/**
 * 시뮬레이션에 쓰는 모든 계수는 이 파일 하나에 공개한다.
 * 결과 화면의 "왜 이렇게 됐나요?"와 수업 토론에서 그대로 인용할 수 있도록
 * 숨은 가중치나 난수 보정은 두지 않는다.
 */
export const BALANCE: BalanceTable = {
  constants: {
    positiveFloor: 0.5,
    positiveWeight: 1,
    negativeFloor: 1.3,
    negativeWeight: 0.7,
    themeRightMultiplier: 1.5,
    processBaseline: 65,
    processWeight: 0.22,
    needDeltaLimit: 10,
  },

  rightNeedEffects: {
    expression: { expression: 2, respect: 1 },
    education: { learning: 2, respect: 1 },
    health: { health: 2, safety: 1 },
    rest: { safety: 1.5, health: 0.75 },
    environment: { health: 1.5, safety: 1 },
    culture: { culture: 2, respect: 1 },
    privacy: { respect: 1.5, safety: 1.5 },
    help: { respect: 1.5, safety: 1 },
    connection: { learning: 1.5, respect: 1 },
    forget: { respect: 1.5, safety: 1 },
    nature: { health: 1.5, safety: 1 },
    future: { safety: 1, learning: 0.75, respect: 0.75 },
  },

  rightMetricEffects: {
    expression: { freedom: 4, participation: 2 },
    education: { equality: 3, participation: 1.5 },
    health: { security: 2.5, equality: 1 },
    rest: { security: 1.5, freedom: 1 },
    environment: { security: 2, equality: 1 },
    culture: { freedom: 1, participation: 2, equality: 1 },
    privacy: { security: 2, equality: 1.5, participation: -1 },
    help: { equality: 2, security: 1.5, participation: 1 },
    connection: { freedom: 2, equality: 1.5, participation: 1 },
    forget: { equality: 1.5, security: 1, freedom: 1 },
    nature: { security: 1.5, equality: 1 },
    future: { security: 1.5, equality: 1.5, participation: 1 },
  },

  // 권리 효과에 곱하는 예산 조건 계수: floor + scale × (해당 예산 비율의 합)
  // 예: 교육받을 권리는 교육·문화 예산이 0이면 0.4배, 100%이면 1.2배.
  rightBudgetFactors: {
    education: { keys: ["educationCulture"], floor: 0.4, scale: 0.8 },
    health: { keys: ["safetyEnvironment"], floor: 0.5, scale: 0.6 },
    environment: { keys: ["safetyEnvironment"], floor: 0.5, scale: 0.7 },
    culture: { keys: ["educationCulture"], floor: 0.5, scale: 0.7 },
    help: { keys: ["living", "safetyEnvironment"], floor: 0.5, scale: 0.6 },
    nature: { keys: ["safetyEnvironment"], floor: 0.5, scale: 0.6 },
  },

  rightTensions: {
    // 환경을 지킬 권리의 생계 부담: 생활 예산 비율이 높을수록 0에 가까워진다.
    environmentRightLivingCost: 1,
    environmentRightRelief: 0.7,
    // 표현의 자유: 소수 의견이 갈리는 분쟁에서 안전 필요가 1 내려갈 수 있다.
    expressionMinoritySafetyCost: 1,
  },

  decisionProcessFit: {
    routine: { majority: 74, deliberation: 72, lottery: 70, delegation: 76 },
    urgent: { majority: 84, deliberation: 50, lottery: 58, delegation: 78 },
    minority: { majority: 48, deliberation: 88, lottery: 78, delegation: 56 },
    expert: { majority: 62, deliberation: 82, lottery: 54, delegation: 74 },
  },

  decisionNeedBias: {
    routine: {
      majority: {},
      deliberation: { respect: 1 },
      lottery: { respect: 1 },
      delegation: { respect: 1 },
    },
    urgent: {
      majority: { safety: 1 },
      deliberation: { respect: 1, safety: -1 },
      lottery: { respect: 1, safety: -1 },
      delegation: { safety: 1 },
    },
    minority: {
      majority: { respect: -2, safety: 1 },
      deliberation: { respect: 2 },
      lottery: { respect: 1 },
      delegation: { respect: -1, safety: 1 },
    },
    expert: {
      majority: {},
      deliberation: { respect: 1 },
      lottery: { safety: -1 },
      delegation: { respect: 1, safety: 1 },
    },
  },

  decisionMetricEffects: {
    majority: { security: 2, participation: 1 },
    deliberation: { equality: 3, security: 1 },
    lottery: { equality: 2, participation: 2, freedom: 1, security: -1 },
    delegation: { security: 1.5, participation: 1, equality: 1 },
  },

  dutyNeedEffects: {
    tax: { safety: 1.5, livelihood: -1 },
    neighbor: { respect: 1, safety: 1, livelihood: -1 },
    environment: { health: 1, safety: 1, livelihood: -1 },
    rules: { safety: 1 },
    free: { expression: 1 },
  },

  dutyMetricEffects: {
    tax: { equality: 2, security: 2 },
    neighbor: { equality: 2, security: 1, participation: -1 },
    environment: { security: 2, freedom: -1 },
    rules: { security: 3, freedom: -2 },
    free: { freedom: 3, equality: -1, security: -2 },
  },

  // 세금의 생계 부담은 생활 예산 비율이 높을수록 완화된다.
  dutyTaxRelief: { keys: ["living"], factor: 0.6 },

  // 예산 비율을 곱해 지표에 더하는 제도 보정.
  budgetMetricEffects: {
    living: { security: 1.5, equality: 1 },
    educationCulture: { freedom: 1, equality: 1.5, participation: 1.5 },
    safetyEnvironment: { security: 2 },
  },

  // 모든 시민의 활성 필요를 지표별 가중 평균할 때 쓰는 가중치(각 지표 합 = 1).
  metricNeedWeights: {
    freedom: { expression: 0.4, respect: 0.3, culture: 0.15, livelihood: 0.15 },
    equality: { respect: 0.3, learning: 0.25, livelihood: 0.25, health: 0.2 },
    security: { safety: 0.4, livelihood: 0.3, health: 0.2, respect: 0.1 },
    participation: { learning: 0.25, respect: 0.25, expression: 0.25, culture: 0.2, livelihood: 0.05 },
  },
};
