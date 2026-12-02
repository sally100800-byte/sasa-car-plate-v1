/* SASA 車牌分析 V1.0
   計算規則採用已確認的 SASA 專屬規格；請勿以一般數字易經表替換。 */
"use strict";

const LETTER_VALUES = Object.freeze({
  A:"1", B:"2", C:"3", D:"4", E:"5", F:"6", G:"7", H:"8", I:"9",
  J:"10", K:"11", L:"12", M:"13", N:"14", O:"16", P:"15",
  Q:"17", R:"18", S:"19", T:"20", U:"21", V:"22", W:"23",
  X:"24", Y:"25", Z:"26"
});

const FIELD_PAIRS = Object.freeze({
  "生氣": ["14","41","39","93","28","82","67","76"],
  "天醫": ["13","31","49","94","27","72","68","86"],
  "延年": ["19","91","34","43","78","87","26","62"],
  "伏位": ["11","22","33","44","66","77","88","99"],
  "禍害": ["17","71","23","32","89","98","46","64"],
  "六煞": ["16","61","38","83","29","92","47","74"],
  "五鬼": ["18","81","36","63","24","42","79","97"],
  "絕命": ["12","21","48","84","37","73","69","96"]
});

const PAIR_TO_FIELD = Object.freeze(
  Object.fromEntries(Object.entries(FIELD_PAIRS).flatMap(([field,pairs]) => pairs.map(pair => [pair,field])))
);

const FIELD_ORDER = ["生氣","天醫","延年","伏位","禍害","六煞","五鬼","絕命"];
const COMBINATION_RULES = [
  { fields:["天醫","延年"], label:"天醫＋延年" },
  { fields:["生氣","天醫"], label:"生氣＋天醫" }
];

function normalizePlate(input) {
  const normalized = String(input ?? "").toUpperCase().replace(/[\s-]/g, "");
  if (!normalized) throw new Error("請先輸入車牌號碼。");
  if (!/^[A-Z0-9]+$/.test(normalized)) throw new Error("車牌只能包含英文字母與數字。");
  if (!/[A-Z]/.test(normalized) && !/[0-9]/.test(normalized)) throw new Error("請輸入有效車牌。");
  return normalized;
}

function plateToDigits(plate) {
  const clean = normalizePlate(plate);
  let output = "";
  for (const char of clean) {
    if (/[A-Z]/.test(char)) {
      const value = LETTER_VALUES[char];
      if (!value) throw new Error(`無法辨識英文字母：${char}`);
      output += value;
    } else {
      output += char;
    }
  }
  return output;
}

/* 5 規則：開頭保留；中間刪除；結尾保留並在配對時承接前一有效磁場。 */
function applyFiveRule(digitString) {
  const chars = [...digitString];
  if (chars.length <= 1) return digitString;
  return chars.filter((digit, index) => digit !== "5" || index === 0 || index === chars.length - 1).join("");
}

/* 相鄰滑動拆解；00 獨立伏位並重置承接；含 0 的其他組合承接前一有效磁場。
   若第一組即遇到含 0 組合，依確認規則以伏位起算。
   開頭 5 所在首組為伏位；結尾 5 所在末組承接前一有效磁場。 */
function splitAndClassify(digits) {
  if (digits.length < 2) throw new Error("車牌轉換後不足兩位數，無法進行磁場分析。");
  const pairs = [];
  let previousField = null;
  for (let i = 0; i < digits.length - 1; i++) {
    const pair = digits.slice(i, i + 2);
    let field;
    let reason = "對照表";

    if (pair === "00") {
      field = "伏位";
      previousField = "伏位";
      reason = "00 獨立伏位並重置承接";
    } else if (pair.includes("0")) {
      field = previousField || "伏位";
      previousField = field;
      reason = previousField === "伏位" && !pairs.length ? "首組含 0，伏位起算" : "含 0，承接前一有效磁場";
    } else if (i === 0 && digits[0] === "5") {
      field = "伏位";
      previousField = field;
      reason = "開頭 5，伏位";
    } else if (i === digits.length - 2 && digits[digits.length - 1] === "5") {
      field = previousField || "伏位";
      previousField = field;
      reason = "結尾 5，承接前一有效磁場";
    } else {
      field = PAIR_TO_FIELD[pair];
      if (!field) throw new Error(`數字組合 ${pair} 不在 SASA 64 組磁場表內，請檢查規則資料。`);
      previousField = field;
    }
    pairs.push({ pair, field, reason });
  }
  return pairs;
}

function analyzePlate(input) {
  const plate = normalizePlate(input);
  const rawDigits = plateToDigits(plate);
  const processedDigits = applyFiveRule(rawDigits);
  const pairs = splitAndClassify(processedDigits);
  const counts = Object.fromEntries(FIELD_ORDER.map(field => [field, 0]));
  pairs.forEach(item => counts[item.field]++);

  const sortedFields = FIELD_ORDER
    .map((field, index) => ({ field, count: counts[field], index }))
    .filter(item => item.count > 0)
    .sort((a,b) => b.count - a.count || a.index - b.index);

  const highest = sortedFields.length ? sortedFields[0].count : 0;
  const second = sortedFields.find(item => item.count < highest)?.count ?? 0;
  const mainFields = sortedFields.filter(item => item.count === highest).map(item => item.field);
  const subFields = second ? sortedFields.filter(item => item.count === second).map(item => item.field) : [];

  const present = new Set(sortedFields.map(item => item.field));
  const combinations = COMBINATION_RULES
    .filter(rule => rule.fields.every(field => present.has(field)))
    .map(rule => rule.label);

  return {
    plate, rawDigits, processedDigits, pairs, counts, sortedFields,
    mainFields, mainCount: highest, subFields, subCount: second, combinations
  };
}

function renderResult(result) {
  document.getElementById("result-plate").textContent = result.plate;
  document.getElementById("main-fields").textContent = result.mainFields.join("、") || "—";
  document.getElementById("main-count").textContent = result.mainCount ? `各出現 ${result.mainCount} 次` : "無資料";
  document.getElementById("sub-fields").textContent = result.subFields.join("、") || "—";
  document.getElementById("sub-count").textContent = result.subCount ? `各出現 ${result.subCount} 次` : "沒有次高磁場";
  const max = Math.max(1, ...result.sortedFields.map(item => item.count));
  document.getElementById("field-list").innerHTML = result.sortedFields.map(item => `
    <div class="field-row">
      <span class="field-name">${item.field}</span>
      <div class="track"><div class="bar" style="width:${(item.count/max)*100}%"></div></div>
      <span class="field-count">${item.count}</span>
    </div>`).join("");
  const combo = document.getElementById("combo-list");
  combo.innerHTML = result.combinations.length
    ? result.combinations.map(label => `<span class="combo-chip">${label}</span>`).join("")
    : '<span class="combo-empty">本車牌未同時出現指定的磁場組合。</span>';
  document.getElementById("result-section").hidden = false;
  document.getElementById("error-box").hidden = true;
  document.getElementById("result-section").scrollIntoView({behavior:"smooth",block:"start"});
}

if (typeof document !== "undefined") {
let latestResult = null;
document.getElementById("plate-form").addEventListener("submit", event => {
  event.preventDefault();
  try {
    latestResult = analyzePlate(document.getElementById("plate-input").value);
    renderResult(latestResult);
  } catch (error) {
    const box = document.getElementById("error-box");
    box.textContent = error.message || "分析時發生錯誤，請重新輸入。";
    box.hidden = false;
    document.getElementById("result-section").hidden = true;
  }
});

document.getElementById("reset-button").addEventListener("click", () => {
  document.getElementById("plate-input").value = "";
  document.getElementById("result-section").hidden = true;
  document.getElementById("error-box").hidden = true;
  document.getElementById("plate-input").focus();
  window.scrollTo({top:0,behavior:"smooth"});
});

document.getElementById("share-button").addEventListener("click", async () => {
  if (!latestResult) return;
  const lines = [
    "SASA 數字易經車牌分析",
    `車牌：${latestResult.plate}`,
    `主磁場：${latestResult.mainFields.join("、")}（${latestResult.mainCount}次）`,
    `副磁場：${latestResult.subFields.join("、") || "無"}${latestResult.subCount ? `（${latestResult.subCount}次）` : ""}`,
    "磁場統計：" + latestResult.sortedFields.map(item => `${item.field}${item.count}次`).join("、"),
    "磁場組合：" + (latestResult.combinations.join("、") || "未出現指定組合"),
    "— SASA 數字能量美學"
  ];
  const text = lines.join("\n");
  try {
    if (navigator.share) await navigator.share({title:"SASA 車牌磁場分析",text});
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      alert("分析摘要已複製，可以貼到 LINE 分享。");
    } else alert(text);
  } catch (error) {
    if (error.name !== "AbortError") alert("分享未完成，請再試一次。");
  }
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(console.error));
}

} // end browser-only UI wiring

/* Expose pure functions for automated local tests. */
if (typeof module !== "undefined" && module.exports) {
  module.exports = {LETTER_VALUES,FIELD_PAIRS,normalizePlate,plateToDigits,applyFiveRule,splitAndClassify,analyzePlate};
}
