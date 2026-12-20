// 出走経験（レースで得る能力成長）の純関数。第102弾(devlog/wave102.md)で
// controllers/mylife/month.jsのインライン式から抽出した。月送り（実適用）と結果画面（表示）が
// 同じ式を共有し、表示と実際の伸びがズレないようにするのが目的。
// ⚠️shared層はmylife層をimportしない（§5）。本気度の倍率表・成長上限の取得関数は
// 呼び出し側がctxで渡す。JSXはimportしない（Node単体テスト可能）。
import { POW } from "../../data/abilities.js";
import { SEG_AB } from "../../data/course.js";
import { GRADE_MUL } from "../../data/economy.js";
import { badgeTier, hasAbility, tierValue } from "../../core/core.js";
import { growthFactor, growthPhase, persMul } from "./growth.js";

// 活力70+で満額、低いほど鈍化（v38 #9 B-2）。練習・出走経験の両方が使う唯一の式
export const vitalityGrowthMul = (vitality) => 0.55 + 0.45 * Math.min(1, Math.max(0, vitality) / 70);

// 出走したコースの区間種別から、出走経験で伸びる能力キーを導く
export const raceExpKeysOf = (course) =>
  course ? [...new Set(course.segs.map(seg => SEG_AB[seg.type]))] : [];

// ctx = { raceExpKeys, raceGrade, flags, intensity, betSuccess, capFor, intensityTables }
//   capFor: abKey → 成長上限（呼び出し側がmlGrowthCapForで束縛して渡す）
//   intensityTables: { growthMul, vit }（domain/mylife/intensity.jsのINTENSITY_GROWTH_MUL / INTENSITY_VIT）
// 戻り値: { deltas: {abKey: 伸び幅}, vitalityLoss: 活力の消耗量 }。playerは書き換えない。
export function raceExpDeltas(player, ctx) {
  const { raceExpKeys = [], raceGrade, intensity, betSuccess, capFor } = ctx;
  const flags = ctx.flags || {};
  const tables = ctx.intensityTables || {};
  const growthTable = tables.growthMul || {};
  const vitTable = tables.vit || {};
  const vitality = player.vitality ?? 100;
  const raceGradeMul = raceGrade ? (GRADE_MUL[raceGrade] || 1) : 1;
  // 第45弾: 吸収の天才はtierValueで4段階化（金1.35・暫定値）
  const spongeMul = hasAbility(player, "sponge") ? tierValue(1.25, 1.35, badgeTier(player, "sponge")) : 1;
  // 第99弾: 「本気度」に成功した回だけINTENSITY_GROWTH_MULを掛ける
  const betGrowthMul = betSuccess ? (growthTable[intensity] || 1) : 1;
  const mentorMul = (flags.mentorActive ? 1.15 : 1) * (hasAbility(player, "genius_sp") && player.age <= 25 ? 1.15 : 1)
    * spongeMul
    * vitalityGrowthMul(vitality)
    * betGrowthMul;
  const ph = growthPhase(player);
  const deltas = {};
  raceExpKeys.forEach(k => {
    const amount = 1.0 * raceGradeMul * mentorMul * Math.max(0.2, ph.gain) * POW[player.growthPow].mul * persMul(player, k);
    deltas[k] = amount * growthFactor(player[k], capFor(k), player.breakthrough ?? 50);
  });
  // 格上ほど消耗が大きい。本気度で賭けた活力は成否によらず消費する
  const vitalityLoss = (5 + (raceGrade || 1) * 2) + (intensity ? (vitTable[intensity] || 0) : 0);
  return { deltas, vitalityLoss };
}
