// 経済・報酬関連の静的データ（Phase 4-1後の support.js から分離）。

// v37: マイライフ用CP特典。生涯CPに応じてデビュー時の支度金・人気・監督評価・成長力抽選・
// 当たり特能抽選が強化される（＝CPがマイライフでも意味を持つ／周回で新人が有利になる）。
export const ML_CP_MILESTONES = [
  { cp: 10, label: "支度金 +50万円", perk: { money: 50 } },
  { cp: 20, label: "初期人気 +10", perk: { pop: 10 } },
  { cp: 40, label: "初期監督評価 +8", perk: { eval: 8 } },
  { cp: 60, label: "成長力抽選 +15%", perk: { growthLottery: 0.15 } },
  { cp: 85, label: "デビュー当たり特能の抽選 +10%", perk: { boonBonus: 0.10 } },
  { cp: 120, label: "支度金 +150万＆初期人気 +15", perk: { money: 150, pop: 15 } },
  // v38(#5): 高CP帯のマイライフ特典を延伸
  { cp: 170, label: "初期監督評価 +12＆成長力抽選 +15%", perk: { eval: 12, growthLottery: 0.15 } },
  { cp: 240, label: "デビュー当たり特能の抽選 +15%＆支度金 +300万", perk: { boonBonus: 0.15, money: 300 } },
  { cp: 330, label: "初期人気 +25＆初期監督評価 +12", perk: { pop: 25, eval: 12 } },
];

export const MLCP_DIFF_MUL = { easy: 0.7, normal: 1.0, hard: 1.5, oni: 2.2 };

// 第70弾(devlog/wave70.md): CPの「開幕ブースト」（強さ）に効く難易度倍率。上のMLCP_DIFF_MUL
// （CPの獲得側）と対になる——獲得側は難易度が高いほど増え、消費側（ブースト）は逆に
// 難易度が高いほど絞られる。oniで稼いだCPは「oniを楽にする」のではなく、難易度に関わらず
// 常に効く「選択肢」（出走計画・恒常上限拡張・情報の解禁）に注ぐ、という筋を通すための設計。
// ⚠️「強さ」＝開幕資金・能力底上げ・逸材新人・アイテム（CP_MILESTONES/ML_CP_MILESTONES/
// CP_SHOPの対応する各項目）にのみ適用し、「選択肢」（出走計画・恒常上限拡張・情報の解禁）には
// 適用しない。
export const CP_BOOST_DIFF_MUL = { easy: 1.0, normal: 1.0, hard: 0.5, oni: 0 };

export const STAFF_ROLES = {
  manager: { label: "監督", desc: "スポンサー契約が好条件に（Lvごと月収+12%・ノルマ-8%・成功報酬+10%）" },
  trainer: { label: "トレーナー", desc: "練習の成長効果がアップする（Lvごと+12%・恒常）" },
  doctor:  { label: "ドクター", desc: "故障の発生率が下がり（Lvごと-22%）、故障期間も大きく短縮される" },
  // v28: スカウトスタッフ。新人スカウト候補の能力ブレ幅（＝査定の不確かさ）を減らし、
  // 逸材（成長S確定の隠し玉）の発掘率も上げる。スカウト方針とは別枠で査定精度を高める役割
  scout:   { label: "スカウト", desc: "新人候補の査定が正確になり（Lvごとブレ-30%）、逸材の発掘率も大きく上がる" },
};

export const STAFF_MAX_BY_CLASS = [1, 2, 3];

// v35(シーズン深掘り): スタッフの個性化。役割ごとに名前・肩書・現在レベルの具体効果を返し、
// 「顔の見えるスタッフ陣」にする。名前はチーム名＋役割から決定論的に生成（在籍中は不変）。
export const STAFF_META = {
  manager: { icon: "🧑‍💼", title: "監督" },
  trainer: { icon: "🧑‍🏫", title: "トレーナー" },
  doctor:  { icon: "🩺", title: "チームドクター" },
  scout:   { icon: "🔍", title: "スカウト" },
};

export const STAFF_SALARY_PER_LV = 12; // 万円/月・レベル1つあたり（月給制、昇格なし＝買い切り費用は無し）

export const OB_COACH_SALARY = 8; // 万円/月

export const TYPE_COACH_ABILITY = { SPR: "sprint", CLM: "climb", RUL: "flat", PUN: "climb", TT: "solo" };

export const SLOT_LABEL = { frame: "フレーム", tire: "タイヤ", wheels: "ホイール", nutrition: "補給食" };

export const SCOUT_POLICIES = {
  balance: { label: "おまかせ", desc: "バランス型の候補" },
  sprint:  { label: "スプリント重視", desc: "スプリンター系が集まる" },
  climb:   { label: "登坂力重視", desc: "クライマー系が集まる" },
  future:  { label: "将来性重視", desc: "若く成長力の高い原石" },
  now:     { label: "即戦力重視", desc: "完成度の高い中堅" },
};

export const PRIZES = [100, 60, 40, 30, 22, 16, 12, 9, 6, 4];

export const PTS = [10, 7, 5, 3, 3, 1, 1, 1, 1, 1];

export const GRADE_MUL = { 1: 1, 2: 1.5, 3: 2, 4: 2.6 };

// 第102弾(devlog/wave102.md): マイライフ個人戦で賞金表（PRIZES）の圏外（11位以下）に払う完走手当（万円・グレード別）。
// 値はB1の10位の賞金（2万）を超えない最大値＝11位が10位を追い越さないことから機械的に決めた。
export const ML_FINISH_PAY = { 1: 1, 2: 1, 3: 2, 4: 2 };

// 第87弾(devlog/wave87.md): 年俸が加算のみで減額・上限が無く、通しプレイで青天井に
// なることが判明したため、クラス別の上限・下限を設けた（B1/A/PRO）。
export const ML_SALARY_CAP = [1200, 3000, 8000];
export const ML_SALARY_FLOOR = [180, 400, 900];

// 第87弾: 人気度の年次減衰。世界ptのdecayedWP(×0.72)と同じ「年度末に減衰」の
// 思想で揃える（世界ptより緩やかな年10%減）。
export const ML_POP_DECAY = 0.9;

export const WEATHER = {
  clear: { label: "晴れ", icon: "☀️" },
  rain: { label: "雨", icon: "🌧" },
  heat: { label: "猛暑", icon: "🥵" },
};

export const POP_MILESTONES = [
  { th: 25, bonus: 80 }, { th: 50, bonus: 150 }, { th: 75, bonus: 250 }, { th: 100, bonus: 400 },
];

export const EVENT_CHANCE = 0.35;

