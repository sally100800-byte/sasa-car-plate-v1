const assert = require("assert");
const core = require("./app.js");
const birthday = require("./birthday.js");
assert.strictEqual(core.plateToDigits("RC2287"), "1832287");
assert.deepStrictEqual(core.splitAndClassify("1832287").map(x=>[x.pair,x.field]), [
 ["18","五鬼"],["83","六煞"],["32","禍害"],["22","伏位"],["28","生氣"],["87","延年"]
]);
assert.deepStrictEqual(core.splitAndClassify("49708").map(x=>[x.pair,x.field]), [
 ["49","天醫"],["97","五鬼"],["70","五鬼"],["08","五鬼"]
]);
assert.deepStrictEqual(core.splitAndClassify("12003").map(x=>[x.pair,x.field]), [
 ["12","絕命"],["20","絕命"],["00","絕命"],["03","絕命"]
]);
assert.deepStrictEqual(core.splitAndClassify("0012").map(x=>[x.pair,x.field]), [
 ["00","伏位"],["01","伏位"],["12","絕命"]
]);
assert.strictEqual(core.applyFiveRule("51234"), "51234"); // 頭部 5 保留
assert.strictEqual(core.applyFiveRule("12534"), "1234"); // 中間 5 刪除
assert.strictEqual(core.applyFiveRule("12345"), "12345"); // 尾端 5 保留
assert.deepStrictEqual(core.splitAndClassify("514").map(x=>[x.pair,x.field]), [
 ["51","伏位"],["14","生氣"]
]);
assert.deepStrictEqual(core.splitAndClassify("145").map(x=>[x.pair,x.field]), [
 ["14","生氣"],["45","生氣"]
]);
assert.strictEqual(core.plateToDigits("EPJ6258"), "515106258");
assert.strictEqual(core.applyFiveRule("515106258"), "5110628");
assert.deepStrictEqual(core.splitAndClassify("5110628").map(x=>[x.pair,x.field]), [
 ["51","伏位"],["11","伏位"],["10","伏位"],["06","伏位"],["62","延年"],["28","生氣"]
]);
assert.strictEqual(Object.values(core.FIELD_PAIRS).flat().length,64);
assert.strictEqual(new Set(Object.values(core.FIELD_PAIRS).flat()).size,64);
console.log("All SASA V1.0 checks passed.");

// SASA birthday parsing confirmation cases
assert.deepStrictEqual(birthday.splitPairs("49708").map(x=>x.pair), ["49","97","70","08"]);
assert.deepStrictEqual(birthday.splitPairs("12003").map(x=>x.pair), ["12","20","00","03"]);
assert.deepStrictEqual(birthday.splitPairs("0012").map(x=>[x.pair,x.field]), [["00","伏位"],["01","伏位"],["12","絕命"]]);
assert.strictEqual(birthday.applyFive("75928"), "7928");
const birthdayResult=birthday.analyze(75,9,28,"lunar");
assert.strictEqual(birthdayResult.original,"75928");
assert.strictEqual(birthdayResult.processed,"7928");
assert.deepStrictEqual(birthdayResult.main,["生氣","六煞","五鬼"]);
assert.deepStrictEqual(birthdayResult.sub,[]);
console.log("SASA birthday checks passed.");
