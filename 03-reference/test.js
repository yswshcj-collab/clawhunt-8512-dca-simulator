// 运行：node test.js —— 断言默认参数的定量结果（容差见各行）。
"use strict";
var C = require("./calc.js");
var assert = require("assert");

var r = C.simulate({ initial: 20000, monthly: 3000, years: 10, weights: [60, 25, 10, 5] });
console.log("annualReturn", r.annualReturn.toFixed(6));
console.log("volatility", r.volatility.toFixed(6));
console.log("totalInvested", r.totalInvested.toFixed(2));
console.log("futureValue", r.futureValue.toFixed(2));
console.log("gain", r.gain.toFixed(2));
console.log("monthlySplit", r.monthlySplit.map(function (n) { return n.toFixed(2); }).join(","));
console.log("scenarios", [r.scenarios.conservative, r.scenarios.base, r.scenarios.optimistic]
  .map(function (n) { return n.toFixed(2); }).join(","));

assert.ok(Math.abs(r.annualReturn - 0.0555) < 1e-9, "加权年化应为 5.55%");
assert.strictEqual(r.totalInvested, 380000, "累计投入 = 20000 + 3000*120");
assert.ok(Math.abs(r.monthlySplit[0] - 1800) < 1e-9, "股票指数每月 1800");
assert.strictEqual(r.series.length, 11, "逐年序列 0..10 共 11 行");
assert.ok(r.scenarios.conservative < r.scenarios.base &&
          r.scenarios.base < r.scenarios.optimistic, "情景单调");
assert.ok(Math.abs(C.futureValue(10000, 0, 0, 5) - 10000) < 1e-9, "零收益不变");
assert.ok(Math.abs(C.futureValue(0, 1000, 0, 1) - 12000) < 1e-9, "零收益定投");
var norm = C.simulate({ initial: 0, monthly: 1000, years: 1, weights: [120, 50, 20, 10] });
assert.ok(Math.abs(norm.weights.reduce(function (a, b) { return a + b; }, 0) - 1) < 1e-12,
  "比例归一化");
console.log("ALL TESTS PASSED");
