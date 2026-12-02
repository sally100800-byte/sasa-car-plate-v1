/* SASA 數字易經車牌分析 V2.0
   使用 SASA 專屬字母轉換與八大磁場表；不公開逐組配對過程。 */
"use strict";

const LETTER_VALUES = Object.freeze({
  A:"1",B:"2",C:"3",D:"4",E:"5",F:"6",G:"7",H:"8",I:"9",
  J:"10",K:"11",L:"12",M:"13",N:"14",O:"16",P:"15",Q:"17",
  R:"18",S:"19",T:"20",U:"21",V:"22",W:"23",X:"24",Y:"25",Z:"26"
});
const FIELD_PAIRS = Object.freeze({
  "生氣":["14","28","39","41","67","76","82","93"],
  "天醫":["13","27","31","49","68","72","86","94"],
  "延年":["19","26","34","43","62","78","87","91"],
  "伏位":["11","22","33","44","66","77","88","99"],
  "禍害":["17","23","32","46","64","71","89","98"],
  "六煞":["16","29","38","47","61","74","83","92"],
  "五鬼":["18","24","36","42","63","79","81","97"],
  "絕命":["12","21","37","48","69","73","84","96"]
});
const FIELD_ORDER=["生氣","天醫","延年","伏位","禍害","六煞","五鬼","絕命"];
const PAIR_TO_FIELD=Object.freeze(Object.fromEntries(
  Object.entries(FIELD_PAIRS).flatMap(([field,pairs])=>pairs.map(pair=>[pair,field]))
));
const FIELD_INFO={
  "生氣":{tag:"人緣・機會",color:"#8fae9c",summary:"象徵活力、人際互動與機會流動。可把握交流、合作及拓展視野的時機。",wealth:"適合透過人脈、合作與資訊交流尋找機會；重大財務決策仍應回到實際評估。",career:"有利於團隊互動、開發新方向與跨領域合作，記得把想法落實成計畫。",benefactor:"可多參與社群、交流與互助，讓願意支持彼此的人際連結自然發生。",relationship:"重視互動與分享，也要留意傾聽，避免只顧熱絡而忽略對方感受。",safety:"保持愉快心情仍要專注駕駛；不因熟悉路線而分心。"},
  "天醫":{tag:"思考・資源",color:"#c5a66b",summary:"象徵理性思考、資源整合與照顧能力。提醒自己善用資訊，做出穩健選擇。",wealth:"可重視預算、現金流與長期規劃；不宜只憑感覺投入資金。",career:"適合整理流程、專業累積與資源配置，讓能力轉化為實際成果。",benefactor:"留意能提供專業建議、資訊或實際協助的人，也保持互相支持。",relationship:"多以理解和關懷建立信任，同時清楚表達自己的需求。",safety:"出發前確認車況與路線；疲勞或身體不適時避免勉強駕駛。"},
  "延年":{tag:"責任・執行",color:"#8d91bd",summary:"象徵責任感、組織力與持續執行。提醒自己穩定前進，也保留彈性。",wealth:"適合設定目標、紀律管理與逐步累積；避免因過度求穩而錯失合理機會。",career:"重視承擔與執行力，適合把工作拆成步驟並持續追蹤。",benefactor:"可靠與守信有助建立長期合作；遇到難題也要適時開口求助。",relationship:"容易習慣扛起責任，記得分工、溝通，不必凡事獨自承擔。",safety:"行車保持耐心與安全距離，不急於超車或搶快。"},
  "伏位":{tag:"累積・穩定",color:"#aaa3c8",summary:"象徵蓄勢、重複與穩定累積。提醒自己觀察節奏，適時整理方向。",wealth:"適合檢視固定支出、儲蓄習慣與長期目標；避免因遲疑而不做必要調整。",career:"適合打底、精進熟悉的專業；階段性檢視能避免停留在原地。",benefactor:"既有關係值得經營，也可以主動拓展新連結，不必只等待機會。",relationship:"重視熟悉與安全感，適時說出心聲，避免把想法悶在心裡。",safety:"固定做好輪胎、燈光與煞車檢查，養成穩定的安全習慣。"},
  "禍害":{tag:"表達・溝通",color:"#d59aa5",summary:"象徵表達、溝通與情緒反應。提醒自己留意說話方式及訊息傳遞。",wealth:"涉及金錢時要確認條件、合約與細節，避免因口頭承諾或急於回應而誤會。",career:"溝通前先釐清重點，重要事項留下紀錄，減少不必要的摩擦。",benefactor:"以誠懇、清楚的表達維繫關係；意見不同時先聽完再回應。",relationship:"情緒升高時先停一下，避免用急促語氣造成誤解。",safety:"開車不因喇叭、插隊或路怒而情緒化，保持冷靜並專注路況。"},
  "六煞":{tag:"感受・人際",color:"#9b9fc8",summary:"象徵感受力、人際互動與關係中的細膩變化。提醒自己照顧情緒界線。",wealth:"避免因人情壓力做財務決定；借貸、合資與代墊都要先確認規則。",career:"留意團隊氣氛與合作界線，重要決策仍以事實和目標為依據。",benefactor:"培養互信但保有界線，遇到合作邀約應先了解彼此期待。",relationship:"敏感度有助理解他人，也要避免過度猜測；直接溝通更能減少誤會。",safety:"情緒起伏或注意力不集中時，先休息再上路。"},
  "五鬼":{tag:"變化・創意",color:"#b28cae",summary:"象徵變動、創意與思路轉換。提醒自己面對變化時先整理資訊、再採取行動。",wealth:"避免衝動投資或追逐短期消息；先做風險評估並保留緊急預備金。",career:"創意與彈性可帶來新方法，重要流程仍需確認、備份與檢核。",benefactor:"保持開放心態接觸不同領域，但合作前應確認資訊與承諾。",relationship:"變化多時更需要坦白溝通，避免忽冷忽熱或突然做決定。",safety:"行車前確認導航與車況，避免邊開車邊操作手機或臨時改變路線。"},
  "絕命":{tag:"行動・決斷",color:"#b97e89",summary:"象徵行動力、決斷與強烈推進。提醒自己在快速行動前先評估風險。",wealth:"重大金錢決定先設定停損與可承受範圍，避免衝動或過度承擔。",career:"行動力可用於突破難題，搭配計畫、檢查與團隊討論更穩妥。",benefactor:"尊重不同意見並適時尋求第二意見，讓決斷建立在充分資訊上。",relationship:"表達立場時留意語氣，堅定不等於強硬，也要保留協商空間。",safety:"切勿急踩油門、搶快或疲勞駕駛；遵守速限並預留反應距離。"}
};

function normalizePlate(input){
  const value=String(input??"").toUpperCase().replace(/[\s-]/g,"");
  if(!value)throw new Error("請先輸入車牌號碼。");
  if(!/^[A-Z0-9]+$/.test(value))throw new Error("車牌只能包含英文字母與數字。");
  if(!/[A-Z]/.test(value)||!/[0-9]/.test(value))throw new Error("請輸入同時包含英文字母與數字的車牌。");
  return value;
}
function plateToDigits(plate){
  let out="";
  for(const char of normalizePlate(plate)){
    if(/[A-Z]/.test(char)){const v=LETTER_VALUES[char];if(!v)throw new Error("無法辨識英文字母："+char);out+=v;}
    else out+=char;
  }
  return out;
}
/* 5 規則：中間的 5 刪除；開頭與結尾的 5 保留。 */
function applyFiveRule(digits){
  const chars=[...digits];
  return chars.filter((d,i)=>d!=="5"||i===0||i===chars.length-1).join("");
}
/* 0 為變色龍：含 0 的組合承接前一磁場；若沒有前一磁場則以伏位起算。
   00 固定為伏位。開頭 5 所在首組為伏位；結尾 5 承接前一磁場。 */
function splitAndClassify(digits){
  if(digits.length<2)throw new Error("車牌轉換後不足兩位數，無法進行磁場分析。");
  const pairs=[];let previousField=null;
  for(let i=0;i<digits.length-1;i++){
    const pair=digits.slice(i,i+2);let field;
    if(pair==="00"){field="伏位";previousField=field;}
    else if(pair.includes("0")){field=previousField||"伏位";previousField=field;}
    else if(i===0&&digits[0]==="5"){field="伏位";previousField=field;}
    else if(i===digits.length-2&&digits[digits.length-1]==="5"){field=previousField||"伏位";previousField=field;}
    else{field=PAIR_TO_FIELD[pair];if(!field)throw new Error("數字組合 "+pair+" 不在 SASA 磁場表內，請檢查輸入或規則資料。");previousField=field;}
    pairs.push({pair,field});
  }
  return pairs;
}
function analyzePlate(input){
  const plate=normalizePlate(input),rawDigits=plateToDigits(plate),processedDigits=applyFiveRule(rawDigits);
  const pairs=splitAndClassify(processedDigits);
  const counts=Object.fromEntries(FIELD_ORDER.map(f=>[f,0]));
  pairs.forEach(p=>counts[p.field]++);
  const max=Math.max(...Object.values(counts));
  const mainFields=max?FIELD_ORDER.filter(f=>counts[f]===max):[];
  const nextValues=[...new Set(Object.values(counts).filter(n=>n>0&&n<max))].sort((a,b)=>b-a);
  const subCount=nextValues[0]||0;
  const subFields=subCount?FIELD_ORDER.filter(f=>counts[f]===subCount):[];
  return {plate,rawDigits,processedDigits,pairs,counts,mainFields,mainCount:max,subFields,subCount};
}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function buildReport(r){
  const lines=["SASA數字易經車牌分析","車牌："+r.plate,"字母數字轉換："+r.rawDigits,"主磁場："+(r.mainFields.join("、")||"無")+"（"+r.mainCount+"次）","副磁場："+(r.subFields.join("、")||"無")+(r.subCount?"（"+r.subCount+"次）":""),"八大磁場統計："];
  FIELD_ORDER.forEach(f=>lines.push(f+"："+r.counts[f]+"次"));
  lines.push("— SASA 數字能量美學","本分析為數字磁場參考，非結果保證。");
  return lines.join("\n");
}
function renderResult(r){
  document.getElementById("result-plate").textContent=r.plate;
  document.getElementById("converted-number").textContent=r.rawDigits;
  document.getElementById("main-fields").textContent=r.mainFields.join("、")||"—";
  document.getElementById("main-count").textContent=r.mainCount?"各出現 "+r.mainCount+" 次":"無資料";
  document.getElementById("sub-fields").textContent=r.subFields.join("、")||"—";
  document.getElementById("sub-count").textContent=r.subCount?"各出現 "+r.subCount+" 次":"沒有次高磁場";
  const max=Math.max(1,...Object.values(r.counts));
  document.getElementById("field-list").innerHTML=FIELD_ORDER.map(f=>{
    const n=r.counts[f];return '<div class="field-row"><span class="field-name">'+f+'</span><div class="track"><div class="bar" style="width:'+(n/max*100)+'%"></div></div><span class="field-count '+(n===0?"zero":"")+'">'+n+' 次</span></div>';
  }).join("");
  document.getElementById("interpretation-list").innerHTML=FIELD_ORDER.filter(f=>r.counts[f]>0).map(f=>{
    const d=FIELD_INFO[f];return '<article class="field-card" style="--dot:'+d.color+'"><div class="field-card-head"><span class="field-dot"></span><h4>'+f+'</h4><span class="field-badge">'+d.tag+'</span></div><p>'+d.summary+'</p><p class="reminder"><b>財富：</b>'+d.wealth+'<br><b>事業：</b>'+d.career+'<br><b>貴人：</b>'+d.benefactor+'<br><b>人際：</b>'+d.relationship+'<br><b>行車提醒：</b>'+d.safety+'</p></article>';
  }).join("");
  document.getElementById("result-section").hidden=false;
  document.getElementById("error-box").hidden=true;
  document.getElementById("result-section").scrollIntoView({behavior:"smooth",block:"start"});
}
if(typeof document!=="undefined"){
  let latest=null;
  const form=document.getElementById("plate-form");
  form.addEventListener("submit",e=>{e.preventDefault();try{latest=analyzePlate(document.getElementById("plate-input").value);renderResult(latest);}catch(err){const box=document.getElementById("error-box");box.textContent=err.message||"分析時發生錯誤，請重新輸入。";box.hidden=false;document.getElementById("result-section").hidden=true;}});
  document.getElementById("reset-button").addEventListener("click",()=>{document.getElementById("plate-input").value="";document.getElementById("result-section").hidden=true;document.getElementById("error-box").hidden=true;document.getElementById("plate-input").focus();window.scrollTo({top:0,behavior:"smooth"});});
  async function copyReport(){if(!latest)return;const txt=buildReport(latest);try{await navigator.clipboard.writeText(txt);alert("分析報告已複製，可以貼到 LINE 分享。");}catch(e){window.prompt("請複製以下分析報告：",txt);}}
  document.getElementById("copy-button").addEventListener("click",copyReport);
  document.getElementById("share-button").addEventListener("click",async()=>{if(!latest)return;const txt=buildReport(latest);if(navigator.share){try{await navigator.share({title:"SASA 車牌分析報告",text:txt});}catch(e){if(e.name!=="AbortError")copyReport();}}else copyReport();});
  document.getElementById("line-button").addEventListener("click",()=>{if(!latest)return;const url="https://line.me/R/msg/text/?"+encodeURIComponent(buildReport(latest));window.open(url,"_blank","noopener,noreferrer");});
  if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js?v=2").catch(()=>{}));
}
if(typeof module!=="undefined"&&module.exports)module.exports={LETTER_VALUES,FIELD_PAIRS,FIELD_INFO,normalizePlate,plateToDigits,applyFiveRule,splitAndClassify,analyzePlate,buildReport};
