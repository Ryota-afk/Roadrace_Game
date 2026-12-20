// mylife.jsx より分割（Step8）：出走〜結果（startlist/race/result/rival_scene/newspaper）
// 第13弾Phase3-B: 新トークン(T/FONT_DOT)へ全面移行。StartListPanel（panels.jsx）とRaceView本体は
// season側と共有／別弾(3-E)の担当のため中身は据え置き、周囲の額縁だけをこの弾で作り直した。
import React from "react";
import { RaceErrorBoundary, RaceView } from "../../components/RaceView.jsx";
import { StartListPanel } from "../../components/panels.jsx";
import { fmtTime } from "../../core/core.js";
import { AB_KEYS, AB_LABEL, TYPES } from "../../data/abilities.js";
import { FONT_DOT, T } from "../../data/theme.js";
import { Item, PickHead, PickNote, PickRow, PrimaryBtn, QuietBtn, Screen, Section, TypeChip } from "../../components/kit.jsx";
import { mlGrowthCapFor } from "../../logic/support.js";
import { raceExpDeltas, raceExpKeysOf } from "../../domain/shared/raceExp.js";
import {
  INTENSITY_GROWTH_MUL, INTENSITY_LABEL, INTENSITY_VIT, mlIntensityCanAfford, mlIntensityStake, mlIntensityTargetLabel,
} from "../../domain/mylife/intensity.js";

function resultTitle(rank) {
  return rank === 1 ? "優勝" : rank <= 3 ? "表彰台" : rank <= 10 ? "上位入賞" : "フィニッシュ";
}

const ResultHero = ({ eyebrow, raceName, rank, total, timeStr }) => (
  <div style={{ background: T.color.surface, padding: T.space.lg, marginBottom: T.space.md, textAlign: "center" }}>
    {eyebrow && <div style={{ fontSize: T.size.caption, color: T.color.sub }}>{eyebrow}</div>}
    <div style={{ fontSize: T.size.head, color: T.color.text, margin: `${T.space.xs}px 0 ${T.space.lg}px` }}>{raceName}</div>
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: T.space.xs }}>
      <span style={{ fontSize: T.size.display, color: T.color.accent }}>{rank}</span>
      <span style={{ fontSize: T.size.body, color: T.color.sub }}>位 / {total}人中</span>
    </div>
    <div style={{ fontSize: T.size.head, color: rank === 1 ? T.color.good : T.color.text, marginTop: T.space.sm }}>{resultTitle(rank)}</div>
    {timeStr && <div style={{ fontSize: T.size.caption, color: T.color.sub, marginTop: T.space.sm }}>{timeStr}</div>}
  </div>
);

// 第102弾(devlog/wave102.md): 「この一戦で伸びた能力」。1行＝能力名と伸び幅／高さ8pxのバー／
// 現在値と上限。バーは地(sunken)・到達分(sub)・増分(good)・上限の目印(accent・2px)。
// 目盛りの右端trackMaxは表示する全行で共通（行ごとに変えると行間で比較できなくなる）。
const ExpGainRows = ({ rows, trackMax }) => (
  <>
    {rows.map((r, i) => {
      const pct = (v) => `${(v / trackMax) * 100}%`;
      const over = r.after > r.cap;
      return (
        <div key={r.key} style={{ padding: `${T.space.sm}px 0`, borderTop: i === 0 ? "none" : `1px solid ${T.color.rule}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: T.space.sm }}>
            <span style={{ color: T.color.sub, fontSize: T.size.caption }}>{AB_LABEL[r.key]}</span>
            <span style={{ color: T.color.good, fontSize: T.size.caption, fontVariantNumeric: "tabular-nums" }}>+{r.delta.toFixed(1)}</span>
          </div>
          <div style={{ position: "relative", height: 8, background: T.color.sunken, margin: `${T.space.xs}px 0` }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: pct(r.before), background: T.color.sub }} />
            <div style={{ position: "absolute", left: pct(r.before), top: 0, bottom: 0, width: `max(5px, ${pct(r.delta)})`, background: T.color.good }} />
            {r.cap < trackMax && <div style={{ position: "absolute", left: pct(r.cap), top: 0, bottom: 0, width: 2, background: T.color.accent }} />}
          </div>
          <div style={{ fontSize: T.size.caption, color: T.color.sub, fontVariantNumeric: "tabular-nums" }}>
            {r.after.toFixed(1)}　{over ? `上限 ${Math.round(r.cap)}（超過 +${(r.after - r.cap).toFixed(1)}）` : `上限 ${Math.round(r.cap)}（残り ${Math.round(r.cap - r.after)}）`}
          </div>
        </div>
      );
    })}
  </>
);

// 話者を色ではなく面の濃淡と寄せだけで分ける吹き出し（相手＝surface・左寄せ／自分＝surfaceUp・右寄せ）
const Bubble = ({ mine, name, text }) => (
  <div style={{ background: mine ? T.color.surfaceUp : T.color.surface, padding: T.space.md, marginBottom: T.space.sm }}>
    <div style={{ fontSize: T.size.caption, color: mine ? T.color.accent : T.color.sub, marginBottom: T.space.xs, textAlign: mine ? "right" : "left" }}>{name}</div>
    <div style={{ fontSize: T.size.body, color: T.color.text, lineHeight: 1.7, textAlign: mine ? "right" : "left" }}>{text}</div>
  </div>
);

// 好敵手ブロック。scene（対話イベントあり）は専用画面への導線のみ、dialogue（一問一答なし）は
// その場でVN風に表示——という原則を、色ではなくブロックの中身の出し分けで実現する。
const RivalBlock = ({ outcome, introText, playerName }) => {
  if (!outcome) return null;
  const showScene = !introText && outcome.scene;
  const showInlineVN = !introText && !outcome.scene && outcome.dialogue?.lines;
  return (
    <Section title="好敵手">
      <div style={{ padding: `${T.space.sm}px 0` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: T.size.body }}>
          <span>{outcome.name}</span>
          <span style={{ color: T.color.sub, fontSize: T.size.caption }}>{outcome.rank}位でフィニッシュ</span>
        </div>
        <div style={{ fontSize: T.size.caption, color: T.color.sub, marginTop: 2 }}>
          {introText || outcome.line || (outcome.beat ? "今回はあなたが上手だった。" : "悔しい結果に終わった。")}
        </div>
        {outcome.promoted && <div style={{ fontSize: T.size.caption, color: T.color.accent, marginTop: T.space.xs }}>{outcome.promoted}</div>}
        {showScene && (
          <div style={{ fontSize: T.size.caption, color: T.color.accent, marginTop: T.space.sm, paddingTop: T.space.sm, borderTop: `1px solid ${T.color.rule}` }}>言葉を交わすことができる →</div>
        )}
      </div>
      {showInlineVN && (
        <div style={{ paddingBottom: T.space.sm }}>
          {outcome.dialogue.lines.map((ln, i) => (
            <Bubble key={i} mine={ln.who === "me"} name={ln.who === "me" ? playerName : ln.name} text={ln.text} />
          ))}
        </div>
      )}
    </Section>
  );
};

export function renderMyLifeRaceScreens(ctx) {
  const { ML_MILESTONE_LABEL, ml, mlAdvanceMonth, mlLastRaceFinish, mlRaceFinish, mlResolveRivalScene, mlRivalSceneContinue, mlSetIntensity, mlWrap, setMl } = ctx;

  // ---- 出走表 ----
  if (ml.screen === "mylife_startlist" && ml.result) {
    const { raceMeta } = ml.result;
    const skipWatch = ml.result.teamTT || raceMeta.tmpl.soloTT;
    const startLabel = ml.result.teamTT ? "チームタイムトライアルに挑む" : skipWatch ? "個人タイムトライアルに挑む" : "レースを始める";
    // 第99弾(devlog/wave99.md): 「本気度」——このレースだけ相手を本気にさせ、金と活力を
    // 賭けて目標（B1=入賞・A/PRO=表彰台）を狙う。⚠️チームTTは対象外（sim.teamTTは
    // Math.random()ジッターを使い、raceSeedを揃えても顔ぶれ・結果を再現できないため
    // 「同じ顔ぶれが本気を出す」という前提が成立しない。個人TT（soloTT）は通常レースと
    // 同じsim.entrants経路なので対象に含む）。
    const intensityEnabled = !ml.result.teamTT;
    const intensity = ml.intensity || 0;
    return mlWrap(
      <Screen>
        <div style={{ marginBottom: T.space.lg }}>
          <div style={{ fontSize: T.size.caption, color: T.color.sub }}>出走表</div>
          {/* 第66弾Phase2(devlog/wave66.md): hub.jsxの選択中レース名とview-transition-nameを
              揃え、ホームのカードがここへ育つ演出にする（対応するのはmlStartRaceの1経路のみ）。 */}
          <div style={{ fontSize: T.size.title, marginTop: T.space.xs, lineHeight: 1.3, viewTransitionName: "ml-race-name" }}>{raceMeta.name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: T.space.xs, marginTop: T.space.sm }}>
            <span style={{ fontSize: T.size.caption, color: T.color.sub }}>{"★".repeat(raceMeta.grade)}</span>
            <TypeChip type={raceMeta.tmpl.favors} label={`${TYPES[raceMeta.tmpl.favors].label}有利`} />
          </div>
        </div>
        {intensityEnabled && (
          <div style={{ marginBottom: T.space.lg }}>
            <PickHead>どこまで賭けるか</PickHead>
            <PickRow
              items={INTENSITY_LABEL.map((label, lv) => ({ key: lv, label, disabled: !mlIntensityCanAfford(ml, lv) }))}
              value={intensity}
              onPick={lv => mlSetIntensity(lv)}
            />
            {intensity > 0 && (
              <PickNote>
                <span style={{ fontSize: T.size.body, color: T.color.text }}>
                  {mlIntensityStake(ml.year, ml.classIdx, intensity)}万円・活力{INTENSITY_VIT[intensity]}
                </span>
                <span style={{ fontSize: T.size.body, color: T.color.sub }}> ／ {mlIntensityTargetLabel(ml.classIdx)}を狙う</span>
              </PickNote>
            )}
          </div>
        )}
        <StartListPanel entrants={ml.result.entrants} favors={raceMeta.tmpl.favors} />
        <div style={{ marginTop: T.space.md }}>
          <PrimaryBtn onClick={() => { if (skipWatch) { mlRaceFinish(); } else setMl(s => ({ ...s, screen: "mylife_race" })); }}>{startLabel}</PrimaryBtn>
          <QuietBtn onClick={() => setMl(s => ({ ...s, result: null, screen: "mylife_main" }))}>出走を取りやめる</QuietBtn>
        </div>
      </Screen>
    );
  }

  // ---- LIVE中継 ----
  if (ml.screen === "mylife_race" && ml.result) return mlWrap(
    <Screen>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: T.space.md }}>
        <span style={{ fontSize: T.size.head }}>{ml.result.raceMeta.name}</span>
        <span style={{ fontSize: T.size.caption, color: T.color.accent, flex: "none", marginLeft: T.space.sm }}>{ml.inLastRace ? "引退レース" : "中継"}</span>
      </div>
      <RaceErrorBoundary onRecover={ml.inLastRace ? mlLastRaceFinish : mlRaceFinish}>
        <RaceView sim={ml.result} onFinish={ml.inLastRace ? mlLastRaceFinish : mlRaceFinish} />
      </RaceErrorBoundary>
      {/* 第60弾(devlog/wave60.md): RaceView自体が凡例（◎ あなた等）を持っているため、
          記号が食い違う（●／◎）上に内容も重複するこの注記は削除した。 */}
    </Screen>
  );

  // ---- 結果：チームタイムトライアル ----
  if (ml.screen === "mylife_result" && ml.resultInfo && ml.resultInfo.teamTT) {
    const { race, totalTeams, pts, prize, teamStandings, wpGain, worldRank, worldRankPrev, popGain, popBonus } = ml.resultInfo;
    const myTeam = teamStandings.find(t => t.isPlayer);
    const rank = myTeam ? myTeam.rank : 1;
    const timeStr = myTeam ? (myTeam.rank === 1 ? fmtTime(myTeam.time) : `+${fmtTime(myTeam.gap)}`) : null;
    return mlWrap(
      <Screen>
        <ResultHero eyebrow="チームタイムトライアル" raceName={race.name} rank={rank} total={totalTeams} timeStr={timeStr} />
        <Section title="この一戦の成果">
          <Item first label="獲得ポイント" value={`+${pts}pt`} valueColor={T.color.accent} />
          <Item label="賞金" value={`+${prize}万円`} valueColor={T.color.accent} />
          {popGain > 0 && (
            // 第84弾(devlog/wave84.md): チームTTだけ人気度が一切上がらなかった欠落を埋めた。
            // JSXは通常レース側（本ファイル内の「人気度」Itemブロック）と同一の見せ方に揃える。
            <Item label="人気度" value={`+${popGain}`} valueColor={T.color.accent}
              detail={popBonus > 0 ? `個人スポンサー契約ボーナス +${popBonus}万円` : null} detailColor={T.color.accent} />
          )}
          {worldRank != null && (() => {
            // 第83弾(devlog/wave83.md): 第60弾が直した「初掲載時に『null位から後退』と出る」
            // 不具合が、⚠️チームTTの結果画面にだけ残っていた（同じファイル内に同じ表示が
            // 2箇所あり、通常レース側だけ修正されていた取りこぼし）。実機プレイで発見。
            const up = worldRankPrev != null && worldRank < worldRankPrev;
            return (
              <Item label="世界ランキング" value={`${worldRank}位`} valueColor={up ? T.color.good : T.color.text}
                detail={worldRankPrev == null ? `初めてランキングに載った——ランキングpt +${wpGain}`
                  : `${worldRankPrev}位から${up ? "上昇" : "後退"}——ランキングpt +${wpGain}`}
                detailColor={up ? T.color.good : T.color.sub} />
            );
          })()}
        </Section>
        <Section title="チーム順位表">
          {teamStandings.map((t, i) => (
            <div key={t.rank} style={{ padding: `${T.space.sm}px 0`, borderTop: i === 0 ? "none" : `1px solid ${T.color.rule}` }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: T.space.sm, fontSize: T.size.body }}>
                <span style={{ width: 22, flex: "none", textAlign: "right", color: t.isPlayer ? T.color.accent : T.color.sub }}>{t.rank}</span>
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: t.isPlayer ? T.color.accent : T.color.text }}>{t.name}</span>
                <span style={{ flex: "none", width: 56, textAlign: "right", color: t.rank === 1 ? T.color.good : T.color.sub }}>{t.rank === 1 ? "TOP" : `+${fmtTime(t.gap)}`}</span>
              </div>
              {t.riders && t.riders.length > 0 && (
                <div style={{ fontSize: T.size.caption, color: T.color.sub, marginTop: 2, marginLeft: 30, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.riders.join("・")}</div>
              )}
            </div>
          ))}
        </Section>
        <PrimaryBtn onClick={() => mlAdvanceMonth("race")}>翌月へ進む</PrimaryBtn>
      </Screen>
    );
  }

  // ---- 結果：通常 ----
  if (ml.screen === "mylife_result" && ml.resultInfo) {
    const { race, rank, total, pts, directive, fulfilled, evalDelta, prize, rivalOutcome, rivalOutcome2, rival2Intro, popGain, popBonus,
      courseRecord, natRole, natFulfilled, natPopBonus, wpGain, worldRank, worldRankPrev, ambitionCleared, assistOutcome, finishTime, gapSec,
      forecast, bet, newspaper, standings } = ml.resultInfo;
    const eyebrow = race.milestone ? ML_MILESTONE_LABEL[race.milestone].eyebrow : race.monument ? "モニュメント" : null;
    const timeStr = finishTime != null ? (rank === 1 ? fmtTime(finishTime) : `トップ +${fmtTime(gapSec)}`) : null;
    const beatForecast = forecast && rank < forecast.rank - 1;
    const worldRankUp = worldRank != null && worldRankPrev != null && worldRank < worldRankPrev;
    const hasAmbitionOrDirective = ambitionCleared || directive || natRole || assistOutcome;
    // 第102弾(devlog/wave102.md): 出走経験の伸びを描画時に計算する。結果確定時に保存すると、
    // 目標達成の全能力+n（applyAmbitionReward）が重なった回だけ実適用とズレるため、月送りが
    // 読むのと同じml.playerから、月送りと同じ関数（raceExpDeltas）で求める。
    const expCtx = {
      raceExpKeys: raceExpKeysOf(ml.result && ml.result.course), raceGrade: race.grade, flags: ml.flags || {},
      intensity: bet ? bet.level : 0, betSuccess: bet ? bet.success : false,
      capFor: (k) => mlGrowthCapFor(ml.year, ml.player, ml, k),
      intensityTables: { growthMul: INTENSITY_GROWTH_MUL, vit: INTENSITY_VIT },
    };
    const { deltas: expDeltas, vitalityLoss } = raceExpDeltas(ml.player, expCtx);
    const gainRows = AB_KEYS.filter(k => (expDeltas[k] || 0) >= 0.05).map(k => ({
      key: k, delta: expDeltas[k], before: ml.player[k], after: ml.player[k] + expDeltas[k], cap: expCtx.capFor(k),
    }));
    const trackMax = Math.max(100, ...gainRows.map(r => Math.max(r.cap, r.after)));
    const vitBefore = Math.round(ml.player.vitality ?? 100);
    const vitAfter = Math.max(0, Math.round((ml.player.vitality ?? 100) - vitalityLoss));
    // 成果セクションの先頭行だけ区切り線を省く（0の行を出さないため先頭が固定でない）
    let firstRow = true;
    const isFirst = () => { const f = firstRow; firstRow = false; return f; };

    return mlWrap(
      <Screen>
        <ResultHero eyebrow={eyebrow} raceName={race.name} rank={rank} total={total} timeStr={timeStr} />

        <Section title="この一戦の成果">
          {pts > 0 && <Item first={isFirst()} label="獲得ポイント" value={`+${pts}pt`} valueColor={T.color.accent} />}
          {prize > 0 && <Item first={isFirst()} label="賞金" value={`+${prize}万円`} valueColor={T.color.accent} />}
          {forecast && (
            // 第60弾(devlog/wave60.md): 「下馬評」「無印」は競馬用語。事前の順位予想として言い直す。
            <Item first={isFirst()} label="事前予想" value={`${forecast.rank}番手`}
              detail={`実際は${rank}位${beatForecast ? "——予想を上回る快走" : rank > forecast.rank ? "——予想に届かず" : ""}`}
              detailColor={rank > forecast.rank ? T.color.bad : T.color.sub} />
          )}
          {bet && (
            // 第99弾(devlog/wave99.md): 「本気度」の答え合わせ。賭け金は成否によらず既に引かれている
            // （moneyへ反映済み）ので、ここでは結果とその額だけを一文で示す。
            <Item first={isFirst()} label="本気度" value={bet.success ? "成功" : "届かず"} valueColor={bet.success ? T.color.good : T.color.bad}
              detail={bet.success
                ? `${bet.targetLabel}を懸けた走りが実った——名声と経験が大きく伸びた（−${bet.stake}万円）`
                : `懸けた走りは届かなかった（−${bet.stake}万円）`}
              detailColor={bet.success ? T.color.good : T.color.sub} />
          )}
          {popGain > 0 && (
            <Item first={isFirst()} label="人気度" value={`+${popGain}`} valueColor={T.color.accent}
              detail={popBonus > 0 ? `個人スポンサー契約ボーナス +${popBonus}万円` : null} detailColor={T.color.accent} />
          )}
          {courseRecord && courseRecord.isNew && courseRecord.isPlayer && (
            // 第60弾: 内部指標(speed)の生値ではなく、誰でも読めるタイムを表示する
            // 第102弾: 他人の記録更新は自分の成果ではないので出さない（自分が樹立した回だけ）
            <Item first={isFirst()} label={`${courseRecord.kind} コースレコード`} value={fmtTime(courseRecord.timeSec)}
              valueColor={T.color.good} detail="あなたが樹立" detailColor={T.color.good} />
          )}
          {worldRank != null && (
            // 第60弾: 初めてランキングに載った回はworldRankPrevがnullになり「—位から後退」という
            // 矛盾した表示になっていた（ptは+1なのに「後退」）。初掲載は専用の文言にする。
            // 第102弾: 初掲載（キャリアで1回だけ）は良い知らせなのでgoodにする。
            <Item first={isFirst()} label="世界ランキング" value={`${worldRank}位`} valueColor={worldRankUp || worldRankPrev == null ? T.color.good : T.color.text}
              detail={worldRankPrev == null ? `初めてランキングに載った——ランキングpt +${wpGain}`
                : `${worldRankPrev}位から${worldRankUp ? "上昇" : "後退"}——ランキングpt +${wpGain}`}
              detailColor={worldRankUp || worldRankPrev == null ? T.color.good : T.color.sub} />
          )}
          {/* 活力の消耗は悪い結果ではなく代償なのでbadを使わない。成果セクションの最終行 */}
          <Item first={isFirst()} label="活力" value={`−${vitBefore - vitAfter}`} detail={`${vitBefore} → ${vitAfter}`} />
        </Section>

        {gainRows.length > 0 && (
          <Section title="この一戦で伸びた能力">
            <ExpGainRows rows={gainRows} trackMax={trackMax} />
          </Section>
        )}

        {hasAmbitionOrDirective && (
          <Section title="評価">
            {ambitionCleared && (
              <Item first label="目標達成" value={ambitionCleared.label} valueColor={T.color.accent} detail={ambitionCleared.rewardText} detailColor={T.color.accent} />
            )}
            {directive && (
              <Item first={!ambitionCleared} label="監督指示" value={fulfilled ? "達成" : "未達成"} valueColor={fulfilled ? T.color.good : T.color.bad}
                detail={`${directive.label}（監督評価 ${evalDelta >= 0 ? "+" : ""}${evalDelta}）`} />
            )}
            {natRole && (
              <Item first={!ambitionCleared && !directive} label={`代表の役割（${natRole === "ace" ? "エース" : "アシスト"}）`}
                value={natFulfilled ? "達成" : "未達"} valueColor={natFulfilled ? T.color.good : T.color.bad}
                detail={natFulfilled ? `名声が高まった（人気度 +${natPopBonus}）` : "悔しい結果に終わった。"} />
            )}
            {assistOutcome && (
              <Item first={!ambitionCleared && !directive && !natRole} label="献身のアシスト"
                value={assistOutcome.success ? "成功" : "力及ばず"} valueColor={assistOutcome.success ? T.color.good : T.color.bad}
                detail={assistOutcome.success
                  ? `エース${assistOutcome.name}を${assistOutcome.rank === 1 ? "優勝" : "表彰台"}に導いた`
                  : `最後まで${assistOutcome.name}を牽引したが届かなかった`} />
            )}
          </Section>
        )}

        <RivalBlock outcome={rivalOutcome} playerName={ml.player.name} />
        {/* 第60弾: 見出しに好敵手の名前が出るため本文からは名前を落とす（二重表示の解消）。
            「彼／彼女」も日本語では不要な代名詞なので使わない。 */}
        <RivalBlock outcome={rivalOutcome2} introText={rival2Intro ? `初めて同じレースで走った。${rivalOutcome2.rank}位でフィニッシュし、これから長く意識する存在になりそうだ。` : null} playerName={ml.player.name} />

        {standings && standings.length > 0 && (
          <>
            <div onClick={() => setMl(s => ({ ...s, resultTableOpen: !s.resultTableOpen }))}
              style={{ cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: T.size.caption, color: T.color.sub, marginBottom: T.space.sm }}>
              <span>全順位表（{standings.length}名）</span>
              <span style={{ color: T.color.accent }}>{ml.resultTableOpen ? "閉じる ▴" : "開く ▾"}</span>
            </div>
            {ml.resultTableOpen && (
              <div style={{ background: T.color.surface, padding: `0 ${T.space.md}px`, marginBottom: T.space.md, maxHeight: 340, overflowY: "auto" }}>
                {standings.map((r, i) => {
                  const tag = r.isPlayer ? "あなた" : r.isRival ? "好敵手" : r.isMyTeam ? "チーム" : r.isAce ? "エース" : null;
                  return (
                    <div key={r.rank} style={{ display: "flex", alignItems: "baseline", gap: T.space.sm, fontSize: T.size.body, padding: `${T.space.sm}px 0`, borderTop: i === 0 ? "none" : `1px solid ${T.color.rule}` }}>
                      <span style={{ width: 22, flex: "none", textAlign: "right", color: r.isPlayer ? T.color.accent : T.color.sub }}>{r.rank}</span>
                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: r.isPlayer ? T.color.accent : T.color.text }}>
                        {r.name}{tag && <span style={{ color: T.color.sub, fontSize: T.size.caption }}> ({tag})</span>}
                      </span>
                      <span style={{ flex: "none", width: 96, fontSize: T.size.caption, color: T.color.sub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.team}</span>
                      <span style={{ flex: "none", width: 52, textAlign: "right", color: r.gap === 0 || r.gap == null ? T.color.good : T.color.sub }}>{r.rank === 1 ? "TOP" : r.gap == null ? "—" : `+${fmtTime(r.gap)}`}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {(ml.rivalDramaOn !== false && rivalOutcome && rivalOutcome.scene)
          ? <PrimaryBtn onClick={() => setMl(s => ({ ...s, rivalSceneReply: null, screen: "mylife_rival_scene" }))}>好敵手と言葉を交わす →</PrimaryBtn>
          : newspaper
            ? <PrimaryBtn onClick={() => setMl(s => ({ ...s, screen: "mylife_newspaper" }))}>号外が届いた →</PrimaryBtn>
            : <PrimaryBtn onClick={() => mlAdvanceMonth("race")}>翌月へ進む →</PrimaryBtn>}
      </Screen>
    );
  }

  // ---- ライバル対話 ----
  if (ml.screen === "mylife_rival_scene" && ml.resultInfo?.rivalOutcome?.scene) {
    const sc = ml.resultInfo.rivalOutcome.scene;
    const oc = ml.resultInfo.rivalOutcome;
    const reply = ml.rivalSceneReply;
    return mlWrap(
      <Screen>
        <div style={{ marginBottom: T.space.lg }}>
          <div style={{ fontSize: T.size.caption, color: T.color.sub }}>好敵手との一幕</div>
          <div style={{ fontSize: T.size.title, marginTop: T.space.xs }}>{oc.name}</div>
          {(sc.persLabel || sc.recordLine) && (
            <div style={{ fontSize: T.size.caption, color: T.color.sub, marginTop: T.space.xs }}>
              {sc.persLabel}{sc.persLabel && sc.recordLine ? "・" : ""}{sc.recordLine}
            </div>
          )}
        </div>
        {sc.situation && (
          // 第32弾Phase B: 左罫線の引用スタイルを廃止（縦線禁止・CLAUDE.md §8）。面(surface)で区切る。
          <div style={{ fontSize: T.size.caption, color: T.color.sub, lineHeight: 1.8, marginBottom: T.space.md, background: T.color.surface, padding: T.space.sm }}>{sc.situation}</div>
        )}
        <Bubble name={sc.opening.name} text={sc.opening.text} />
        {reply && <Bubble mine name={ml.player.name} text={reply.playerLine} />}
        {reply && <Bubble name={reply.reply.name} text={reply.reply.text} />}
        {!reply ? (
          <>
            <div style={{ fontSize: T.size.caption, color: T.color.sub, textAlign: "center", margin: `${T.space.lg}px 0 ${T.space.sm}px` }}>どう返す</div>
            {sc.responses.map((r, i) => r.tone === "fire"
              ? <PrimaryBtn key={i} onClick={() => mlResolveRivalScene(i)}>{r.label}</PrimaryBtn>
              : <QuietBtn key={i} onClick={() => mlResolveRivalScene(i)}>{r.label}</QuietBtn>)}
          </>
        ) : (
          <>
            {(() => {
              const e = reply.effects || {};
              const rows = [];
              if (e.mentalDelta) rows.push(["メンタル", e.mentalDelta, T.color.good]);
              if (e.popularityDelta) rows.push(["人気度", e.popularityDelta, T.color.accent]);
              if (e.heatDelta) rows.push(["因縁", e.heatDelta, T.color.accent]);
              return rows.length > 0 && (
                <div style={{ background: T.color.surface, padding: `0 ${T.space.md}px`, margin: `${T.space.md}px 0` }}>
                  {rows.map(([k, v, c], i) => <Item key={k} first={i === 0} label={k} value={`${v >= 0 ? "+" : ""}${v}`} valueColor={c} />)}
                </div>
              );
            })()}
            <PrimaryBtn onClick={mlRivalSceneContinue}>{ml.resultInfo.newspaper ? "号外が届いた →" : "続ける →"}</PrimaryBtn>
          </>
        )}
      </Screen>
    );
  }

  // ---- 号外 ----
  if (ml.screen === "mylife_newspaper" && ml.resultInfo?.newspaper) {
    const np = ml.resultInfo.newspaper;
    const paper = "#EDE9DF", ink = "#1A1A1A", subInk = "#5A574F";
    return mlWrap(
      <Screen>
        <div style={{ background: paper, color: ink, padding: T.space.lg, marginBottom: T.space.md }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: `3px double ${ink}`, paddingBottom: T.space.sm }}>
            <span style={{ fontSize: T.size.head, letterSpacing: 1 }}>{np.masthead}</span>
            <span style={{ fontSize: T.size.caption, color: subInk }}>{np.date}</span>
          </div>
          <div style={{ fontSize: T.size.caption, color: subInk, marginTop: T.space.md }}>{np.tag}</div>
          <div style={{ fontSize: T.size.title, lineHeight: 1.35, marginTop: T.space.xs }}>{np.headline}</div>
          <div style={{ fontSize: T.size.body, color: subInk, marginTop: T.space.sm }}>{np.sub}</div>
          <div style={{ background: "#D9D4C6", height: 96, margin: `${T.space.md}px 0 ${T.space.xs}px` }} />
          <div style={{ fontSize: T.size.caption, color: subInk, marginBottom: T.space.md }}>{np.photo}</div>
          <div style={{ fontSize: T.size.body, lineHeight: 1.9, textAlign: "justify" }}>{np.body}</div>
        </div>
        <PrimaryBtn onClick={() => mlAdvanceMonth("race")}>読み終えて翌月へ進む</PrimaryBtn>
      </Screen>
    );
  }
}
