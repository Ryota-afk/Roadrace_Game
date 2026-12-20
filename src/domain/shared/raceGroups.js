// 集団の役割ラベル（独走／逃げ集団／追走集団／ペロトン／遅れた集団）の算出を純関数化。
// 第39弾で俯瞰マップ用にRaceView.jsxのJSX内に書かれていたロジックを、第101弾で
// 「あなた」の帯（走行中に自分がどの集団にいるかを言葉で出す）と共有するため抽出した。
// ラベル文言・配色・しきい値は一切変えていない（表示は1ピクセルも変えない・devlog/wave101.md）。
// 第103弾#34(devlog/wave103.md)：「あなた」の順位計算とその文言（computeMyStanding／
// formatStandingTail）を、帯と勝負所カードで同じ計算を2か所に書かないよう、ここへ抽出した。
import { fmtTime } from "../../core/core.js";

// riders: { gid, frac } を持つオブジェクトの配列（RaceView.jsxのridersUi/ridersと同じ形。
// 他のフィールドが付いていても無視する）。集団が1つしか無いときはnullを返す
// （＝画面には「どの集団か」を出す意味が無い）。
export function computeRaceGroups(riders) {
  if (!riders || riders.length < 2) return null;
  const byG = {};
  riders.forEach(r => { (byG[r.gid] = byG[r.gid] || []).push(r); });
  const groups = Object.values(byG).map(m => ({
    m, gid: m[0].gid, n: m.length,
    front: Math.max(...m.map(r => r.frac)),
    cx: m.reduce((s, r) => s + r.frac, 0) / m.length,
  }));
  if (groups.length < 2) return null;
  groups.sort((a, b) => b.front - a.front);
  const pelotonN = Math.max(...groups.map(g => g.n));
  groups.forEach((g, i) => {
    if (g.n === pelotonN && g.n >= 5) g.label = { t: "ペロトン", c: "#cfd6e4" };
    else if (i === 0) g.label = { t: g.n === 1 ? "独走" : "逃げ集団", c: "#ffd23f" };
    else if (g.front < groups[0].front && g.n >= 1 && i < groups.length - 1) g.label = { t: "追走集団", c: "#7fd6a0" };
    else g.label = { t: "遅れた集団", c: "#9aa3b5" };
  });
  return groups;
}

// 指定gidが属する集団のラベルを返す（集団が1つしか無い・該当gidが見つからない場合はnull）。
// 第101弾（devlog/wave101.md）：走行中に「あなたは今どの集団にいるか」を言葉で出す帯に使う。
export function groupLabelFor(riders, gid) {
  const groups = computeRaceGroups(riders);
  if (!groups) return null;
  const g = groups.find(x => x.gid === gid);
  return g ? g.label : null;
}

// 第103弾#34(devlog/wave103.md)：自分の順位・人数・先頭との差・ゴール済みか・居場所を1回で返す。
// 「あなた」の帯と勝負所カードが同じ値を使う（RaceView.jsxのHUD計算をそのまま移した）。
// riders: frac・gid・e（entrant。e.finishTimeを持つ）を持つ配列、
// isMe: entrant（r.e）を受け取り自分なら真を返す関数（RaceViewのisAvatarと同じ引数の形）、
// rt: 経過秒。自分がいない（シーズンモード等）ときはnull。
// 戻り値 { rank, field, gap, done, groupLabel }。gapは先頭との秒差（1位は0）。
export function computeMyStanding(riders, isMe, rt) {
  if (!riders || !riders.length) return null;
  const sorted = [...riders].sort((a, b) => b.frac - a.frac);
  const myIdx = sorted.findIndex(r => isMe(r.e));
  if (myIdx < 0) return null;
  const leadFracNow = sorted[0].frac || 1e-6;
  const paceFracPerSec = leadFracNow / Math.max(1, rt); // 先頭のフラク進行/秒
  const gap = myIdx > 0 ? (leadFracNow - sorted[myIdx].frac) / Math.max(1e-6, paceFracPerSec) : 0;
  return {
    rank: myIdx + 1,
    field: riders.length,
    gap,
    done: rt >= sorted[myIdx].e.finishTime,
    groupLabel: groupLabelFor(riders, sorted[myIdx].gid),
  };
}

// 帯／カードの右側の文言：「先頭と +0:06　ペロトン内」「先頭　逃げ集団内」「先頭　独走中」「ゴール」。
export function formatStandingTail(standing) {
  if (!standing) return "";
  if (standing.done) return "ゴール";
  const g = standing.groupLabel;
  const where = g ? `　${g.t}${g.t === "独走" ? "中" : "内"}` : "";
  // 第103弾#34: fmtGapは0.5秒未満を「TOP」と返すため、2位以下で先頭と同じ集団にいると
  // 「23位　先頭と TOP」になっていた（第101弾の帯から）。2位以下は常に秒差で出す。
  return standing.rank === 1 ? `先頭${where}` : `先頭と +${fmtTime(Math.max(0, standing.gap))}${where}`;
}
