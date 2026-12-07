import type {
  BenchmarkEvaluation,
  BenchmarkProduct,
  CalorieVerdict,
  CategoryThresholds,
  ProductCategory,
  RatingTier,
} from '../types/protein';

export const BENCHMARK_SURVEY_DATE = '2026年12月';

export interface CategoryMeta {
  id: ProductCategory;
  label: string;
  shortLabel: string;
  description: string;
  defaultThresholds: CategoryThresholds;
}

export const CATEGORY_ORDER: ProductCategory[] = ['wpc', 'wpi', 'egg_white', 'plant', 'food'];

export const CATEGORY_META: Record<ProductCategory, CategoryMeta> = {
  wpc: {
    id: 'wpc',
    label: '濃縮／混合乳清 (WPC)',
    shortLabel: '濃縮乳清',
    description: '香港最普及性價比之選，包含純濃縮乳清及 WPC/WPI 混合配方（如 ON Gold Standard、Myprotein Impact Whey）。',
    defaultThresholds: {
      bestMax: 0.28,
      cheapMax: 0.38,
      averageMax: 0.50,
      expensiveMax: 0.62,
      median: 0.42,
    },
  },
  wpi: {
    id: 'wpi',
    label: '分離／水解乳清 (WPI/WPH)',
    shortLabel: '分離乳清',
    description: '適合乳糖不耐或嚴格控卡族群，蛋白純度普遍 80–90%，市場單價合理高於濃縮乳清。',
    defaultThresholds: {
      bestMax: 0.40,
      cheapMax: 0.52,
      averageMax: 0.66,
      expensiveMax: 0.80,
      median: 0.58,
    },
  },
  egg_white: {
    id: 'egg_white',
    label: '蛋清蛋白粉 (Egg White)',
    shortLabel: '蛋清蛋白',
    description: '香港主要透過 iHerb 進口（如 NOW Sports、MRM），貨源較窄故每克單價明顯高於乳清。',
    defaultThresholds: {
      bestMax: 0.60,
      cheapMax: 0.72,
      averageMax: 0.88,
      expensiveMax: 1.05,
      median: 0.79,
    },
  },
  plant: {
    id: 'plant',
    label: '植物蛋白粉 (Plant)',
    shortLabel: '植物蛋白',
    description: '包含豌豆、大豆分離及有機混合植物蛋白；純素大袋極平，但有機調味款單價較高。',
    defaultThresholds: {
      bestMax: 0.28,
      cheapMax: 0.45,
      averageMax: 0.68,
      expensiveMax: 0.88,
      median: 0.55,
    },
  },
  food: {
    id: 'food',
    label: '日常高蛋白食物 (Food)',
    shortLabel: '日常食物',
    description: '香港超市及網店常見高蛋白食材（急凍雞胸、雞蛋、無糖豆漿、水浸吞拿魚、即食雞胸、希臘乳酪）。',
    defaultThresholds: {
      bestMax: 0.30,
      cheapMax: 0.50,
      averageMax: 0.80,
      expensiveMax: 1.10,
      median: 0.65,
    },
  },
};

export const TIER_STYLE: Record<
  RatingTier,
  { label: string; color: string; bgColor: string }
> = {
  best: { label: '極抵', color: '#15803D', bgColor: '#E6F6EC' },
  cheap: { label: '便宜', color: '#2E8B57', bgColor: '#EDF8F1' },
  average: { label: '香港平均', color: '#52605A', bgColor: '#EEF1EF' },
  expensive: { label: '偏貴', color: '#B46214', bgColor: '#FEF3E6' },
  overpriced: { label: '超貴', color: '#C0362C', bgColor: '#FDECEB' },
};

export const CALORIE_VERDICT_META: Record<
  CalorieVerdict,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  lean: {
    label: '減脂友善',
    shortLabel: '減脂',
    badgeClass: 'bg-lean-bg text-lean',
  },
  balanced: {
    label: '熱量均衡',
    shortLabel: '均衡',
    badgeClass: 'bg-balanced-bg text-balanced',
  },
  calorie_dense: {
    label: '熱量偏高',
    shortLabel: '偏高',
    badgeClass: 'bg-dense-bg text-dense',
  },
};

export const DEFAULT_COMPARE_SAMPLE_IDS = [
  'hk-wpc-myprotein-2500',
  'hk-wpc-on-5lb-local',
] as const;

export function evaluateBenchmark(
  hkdPerG: number,
  thresholds: CategoryThresholds
): BenchmarkEvaluation {
  let tier: RatingTier;
  let scalePositionPercent: number;

  const { bestMax, cheapMax, averageMax, expensiveMax, median } = thresholds;

  if (hkdPerG < bestMax) {
    tier = 'best';
    const ratio = bestMax > 0 ? Math.max(0, hkdPerG / bestMax) : 0;
    scalePositionPercent = ratio * 20;
  } else if (hkdPerG < cheapMax) {
    tier = 'cheap';
    const span = Math.max(0.001, cheapMax - bestMax);
    scalePositionPercent = 20 + ((hkdPerG - bestMax) / span) * 20;
  } else if (hkdPerG <= averageMax) {
    tier = 'average';
    const span = Math.max(0.001, averageMax - cheapMax);
    scalePositionPercent = 40 + ((hkdPerG - cheapMax) / span) * 20;
  } else if (hkdPerG <= expensiveMax) {
    tier = 'expensive';
    const span = Math.max(0.001, expensiveMax - averageMax);
    scalePositionPercent = 60 + ((hkdPerG - averageMax) / span) * 20;
  } else {
    tier = 'overpriced';
    const overSpan = Math.max(0.15, expensiveMax - averageMax);
    scalePositionPercent = 80 + Math.min(1, (hkdPerG - expensiveMax) / overSpan) * 20;
  }

  const diffPercentFromMedian =
    median > 0 ? ((hkdPerG - median) / median) * 100 : 0;

  const style = TIER_STYLE[tier];
  return {
    tier,
    label: style.label,
    color: style.color,
    bgColor: style.bgColor,
    diffPercentFromMedian,
    scalePositionPercent: Math.max(2, Math.min(98, scalePositionPercent)),
  };
}

export const HK_BENCHMARK_PRODUCTS: BenchmarkProduct[] = [
  // 1. WPC (濃縮／混合乳清)
  {
    id: 'hk-wpc-myprotein-2500',
    name: 'Myprotein Impact Whey 2.5kg（官網折後）',
    category: 'wpc',
    channel: 'Myprotein HK 官網折後',
    specLabel: '2.5kg · 83份 · 每份21g蛋白',
    note: '官網常態 5–6 折後實價，切勿原價入手',
    presetInput: {
      category: 'wpc',
      price: 430,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 21,
      servingsPerPack: 83,
      netWeightPerPack: 2.5,
      netWeightUnit: 'kg',
      servingWeightG: 30,
      calories: 114,
    },
  },
  {
    id: 'hk-wpc-rule1-5lb',
    name: 'Rule 1 (R1) Whey Blend 5lb',
    category: 'wpc',
    channel: 'Gym Lab HK',
    specLabel: '5lb (2.3kg) · 68份 · 每份24g蛋白',
    presetInput: {
      category: 'wpc',
      price: 459,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 24,
      servingsPerPack: 68,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 34,
      calories: 130,
    },
  },
  {
    id: 'hk-wpc-muscletech-5lb',
    name: 'MuscleTech 100% Whey Gold 5lb',
    category: 'wpc',
    channel: '香港補劑網店',
    specLabel: '5lb (2.27kg) · 69份 · 每份24g蛋白',
    presetInput: {
      category: 'wpc',
      price: 550,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 24,
      servingsPerPack: 69,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 33,
      calories: 120,
    },
  },
  {
    id: 'hk-wpc-on-5lb-local',
    name: 'Optimum Nutrition Gold Standard 5lb（補劑店特價）',
    category: 'wpc',
    channel: '香港本地補劑店',
    specLabel: '5lb (2.27kg) · 73份 · 每份24g蛋白',
    presetInput: {
      category: 'wpc',
      price: 600,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 24,
      servingsPerPack: 73,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 31,
      calories: 120,
    },
  },
  {
    id: 'hk-wpc-mars-900',
    name: 'MARS 戰神乳清蛋白 900g',
    category: 'wpc',
    channel: 'Decathlon HK / HKTVmall',
    specLabel: '900g · 25份 · 每份26g蛋白',
    presetInput: {
      category: 'wpc',
      price: 329,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 26,
      servingsPerPack: 25,
      netWeightPerPack: 900,
      netWeightUnit: 'g',
      servingWeightG: 35,
      calories: 140,
    },
  },
  {
    id: 'hk-wpc-on-5lb-hktv',
    name: 'Optimum Nutrition Gold Standard 5lb（旗艦正貨）',
    category: 'wpc',
    channel: 'HKTVmall / 百佳網店',
    specLabel: '5lb (2.27kg) · 73份 · 每份24g蛋白',
    presetInput: {
      category: 'wpc',
      price: 950,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 24,
      servingsPerPack: 73,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 31,
      calories: 120,
    },
  },
  {
    id: 'hk-wpc-on-2lb',
    name: 'Optimum Nutrition Gold Standard 2lb',
    category: 'wpc',
    channel: 'HKTVmall / 百佳',
    specLabel: '2lb (907g) · 29份 · 每份24g蛋白',
    presetInput: {
      category: 'wpc',
      price: 468,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 24,
      servingsPerPack: 29,
      netWeightPerPack: 2,
      netWeightUnit: 'lb',
      servingWeightG: 31,
      calories: 120,
    },
  },

  // 2. WPI / WPH (分離／水解乳清)
  {
    id: 'hk-wpi-myprotein-2500',
    name: 'Myprotein Impact Whey Isolate 2.5kg（折後／現貨）',
    category: 'wpi',
    channel: 'Myprotein HK / Gym Lab',
    specLabel: '2.5kg · 83份 · 每份25g蛋白',
    presetInput: {
      category: 'wpi',
      price: 569,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 25,
      servingsPerPack: 83,
      netWeightPerPack: 2.5,
      netWeightUnit: 'kg',
      servingWeightG: 30,
      calories: 112,
    },
  },
  {
    id: 'hk-wpi-cgn-5lb',
    name: 'California Gold Nutrition Sport Whey Isolate 5lb',
    category: 'wpi',
    channel: 'iHerb HK',
    specLabel: '5lb (2.27kg) · 73份 · 每份27g蛋白',
    note: 'iHerb 自家分離乳清，純度約 87%',
    presetInput: {
      category: 'wpi',
      price: 832,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 27,
      servingsPerPack: 73,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 31,
      calories: 110,
    },
  },
  {
    id: 'hk-wpi-rule1-5lb',
    name: 'Rule 1 R1 Protein Isolate 5lb',
    category: 'wpi',
    channel: 'Decathlon / 本地補劑店',
    specLabel: '5lb (2.27kg) · 76份 · 每份25g蛋白',
    presetInput: {
      category: 'wpi',
      price: 980,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 25,
      servingsPerPack: 76,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 30,
      calories: 110,
    },
  },
  {
    id: 'hk-wpi-dymatize-iso100',
    name: 'Dymatize ISO100 水解分離乳清 5lb',
    category: 'wpi',
    channel: 'iHerb HK',
    specLabel: '5lb (2.3kg) · 71份 · 每份25g蛋白',
    presetInput: {
      category: 'wpi',
      price: 1280,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 25,
      servingsPerPack: 71,
      netWeightPerPack: 5,
      netWeightUnit: 'lb',
      servingWeightG: 32,
      calories: 120,
    },
  },

  // 3. Egg White (蛋清蛋白粉)
  {
    id: 'hk-egg-now-unflavored',
    name: 'NOW Sports Egg White Protein 原味 1.2lb',
    category: 'egg_white',
    channel: 'iHerb HK',
    specLabel: '544g · 27份 · 每份16g蛋白',
    note: '純無添加蛋清粉，純度 80%，訂購 95 折更抵',
    presetInput: {
      category: 'egg_white',
      price: 306,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 16,
      servingsPerPack: 27,
      netWeightPerPack: 544,
      netWeightUnit: 'g',
      servingWeightG: 20,
      calories: 70,
    },
  },
  {
    id: 'hk-egg-now-flavored',
    name: 'NOW Sports Egg White Protein 朱古力／香草 1.5lb',
    category: 'egg_white',
    channel: 'iHerb HK',
    specLabel: '680g · 23份 · 每份20g蛋白',
    presetInput: {
      category: 'egg_white',
      price: 368,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 20,
      servingsPerPack: 23,
      netWeightPerPack: 680,
      netWeightUnit: 'g',
      servingWeightG: 30,
      calories: 110,
    },
  },
  {
    id: 'hk-egg-mrm-15lb',
    name: 'MRM Nutrition Egg White Protein 1.5lb',
    category: 'egg_white',
    channel: 'iHerb HK',
    specLabel: '680g · 20份 · 每份23g蛋白',
    presetInput: {
      category: 'egg_white',
      price: 404,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 23,
      servingsPerPack: 20,
      netWeightPerPack: 680,
      netWeightUnit: 'g',
      servingWeightG: 33,
      calories: 120,
    },
  },
  {
    id: 'hk-egg-mrm-12oz',
    name: 'MRM Nutrition Egg White Protein 12oz',
    category: 'egg_white',
    channel: 'iHerb HK',
    specLabel: '340g · 10份 · 每份23g蛋白',
    presetInput: {
      category: 'egg_white',
      price: 231,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 23,
      servingsPerPack: 10,
      netWeightPerPack: 340,
      netWeightUnit: 'g',
      servingWeightG: 33,
      calories: 120,
    },
  },

  // 4. Plant (植物蛋白粉)
  {
    id: 'hk-plant-myprotein-pea',
    name: 'Myprotein 豌豆分離蛋白 2.5kg（折後）',
    category: 'plant',
    channel: 'Myprotein HK 官網折後',
    specLabel: '2.5kg · 83份 · 每份23g蛋白',
    presetInput: {
      category: 'plant',
      price: 350,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 23,
      servingsPerPack: 83,
      netWeightPerPack: 2.5,
      netWeightUnit: 'kg',
      servingWeightG: 30,
      calories: 107,
    },
  },
  {
    id: 'hk-plant-now-pea',
    name: 'NOW Sports 純豌豆蛋白 2lb',
    category: 'plant',
    channel: 'iHerb HK',
    specLabel: '907g · 27份 · 每份24g蛋白',
    presetInput: {
      category: 'plant',
      price: 245,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 24,
      servingsPerPack: 27,
      netWeightPerPack: 907,
      netWeightUnit: 'g',
      servingWeightG: 33,
      calories: 120,
    },
  },
  {
    id: 'hk-plant-thevegan',
    name: 'THE VEGAN 樂維根植物蛋白 1kg',
    category: 'plant',
    channel: 'HKTVmall / 屈臣氏',
    specLabel: '1kg · 25份 · 每份20g蛋白',
    presetInput: {
      category: 'plant',
      price: 339,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 20,
      servingsPerPack: 25,
      netWeightPerPack: 1,
      netWeightUnit: 'kg',
      servingWeightG: 40,
      calories: 158,
    },
  },
  {
    id: 'hk-plant-orgain',
    name: 'Orgain 有機植物蛋白粉 2.03lb',
    category: 'plant',
    channel: 'iHerb HK',
    specLabel: '920g · 20份 · 每份21g蛋白',
    presetInput: {
      category: 'plant',
      price: 383,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 21,
      servingsPerPack: 20,
      netWeightPerPack: 920,
      netWeightUnit: 'g',
      servingWeightG: 46,
      calories: 150,
    },
  },

  // 5. Everyday HK Foods (日常高蛋白食物)
  {
    id: 'hk-food-frozen-chicken',
    name: '急凍生雞胸肉大包裝 1kg',
    category: 'food',
    channel: 'HKTVmall / 凍肉店',
    specLabel: '1kg · 每100g含23g蛋白',
    presetInput: {
      category: 'food',
      price: 48,
      currency: 'HKD',
      proteinBasis: 'per_100',
      proteinAmount: 23,
      servingsPerPack: null,
      netWeightPerPack: 1,
      netWeightUnit: 'kg',
      servingWeightG: 150,
      calories: 110,
    },
  },
  {
    id: 'hk-food-eggs-10',
    name: '普通鮮雞蛋 10 隻裝',
    category: 'food',
    channel: '百佳 / 惠康',
    specLabel: '10隻 · 每隻約6.3g蛋白',
    presetInput: {
      category: 'food',
      price: 22,
      currency: 'HKD',
      proteinBasis: 'per_serving',
      proteinAmount: 6.3,
      servingsPerPack: 10,
      netWeightPerPack: null,
      netWeightUnit: 'g',
      servingWeightG: null,
      calories: 72,
    },
  },
  {
    id: 'hk-food-soymilk-1l',
    name: '維他奶純無添加糖豆漿 1L',
    category: 'food',
    channel: '百佳 / 惠康',
    specLabel: '1L · 每100ml含3.3g蛋白',
    note: '液體單位自動改顯示「蛋白濃度 g/100ml」',
    presetInput: {
      category: 'food',
      price: 15,
      currency: 'HKD',
      proteinBasis: 'per_100',
      proteinAmount: 3.3,
      servingsPerPack: 4,
      netWeightPerPack: 1,
      netWeightUnit: 'L',
      servingWeightG: 250,
      calories: 38,
    },
  },
  {
    id: 'hk-food-tuna-185',
    name: 'Meadows 礦泉水浸吞拿魚塊 185g',
    category: 'food',
    channel: '惠康 Wellcome',
    specLabel: '瀝乾重130g · 每100g含25g蛋白',
    note: '罐頭以瀝乾後固體重 130g 計算，避免高估蛋白',
    presetInput: {
      category: 'food',
      price: 22.9,
      currency: 'HKD',
      proteinBasis: 'per_100',
      proteinAmount: 25,
      servingsPerPack: null,
      netWeightPerPack: 130,
      netWeightUnit: 'g',
      servingWeightG: null,
      calories: 112,
    },
  },
  {
    id: 'hk-food-ready-chicken',
    name: '即食嫩雞胸肉 100g 單包',
    category: 'food',
    channel: '百佳 / 惠康 / 便利店',
    specLabel: '100g · 每100g含23g蛋白',
    presetInput: {
      category: 'food',
      price: 22,
      currency: 'HKD',
      proteinBasis: 'per_100',
      proteinAmount: 23,
      servingsPerPack: 1,
      netWeightPerPack: 100,
      netWeightUnit: 'g',
      servingWeightG: 100,
      calories: 115,
    },
  },
  {
    id: 'hk-food-greek-yogurt',
    name: 'Chobani / Fage 0% 希臘乳酪 500g',
    category: 'food',
    channel: '百佳 / 惠康',
    specLabel: '500g · 每100g含10g蛋白',
    presetInput: {
      category: 'food',
      price: 55,
      currency: 'HKD',
      proteinBasis: 'per_100',
      proteinAmount: 10,
      servingsPerPack: 3,
      netWeightPerPack: 500,
      netWeightUnit: 'g',
      servingWeightG: 170,
      calories: 57,
    },
  },
];
