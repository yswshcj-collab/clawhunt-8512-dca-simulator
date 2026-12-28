// 纯计算模块：浏览器与 Node 共用，无第三方依赖。
// 所有收益率/波动率均为虚构假设，不构成投资建议。
(function (root) {
  "use strict";

  var ASSETS = [
    { key: "equity", name: "股票指数", ret: 0.07, vol: 0.16, color: "#2563eb" },
    { key: "bond", name: "债券", ret: 0.035, vol: 0.05, color: "#0e9f6e" },
    { key: "gold", name: "黄金", ret: 0.04, vol: 0.12, color: "#d97706" },
    { key: "cash", name: "现金", ret: 0.015, vol: 0.005, color: "#64748b" }
  ];
  // 虚构相关系数矩阵（顺序与 ASSETS 一致）
  var CORR = [
    [1, 0.1, 0.05, 0],
    [0.1, 1, 0.2, 0.1],
    [0.05, 0.2, 1, 0],
    [0, 0.1, 0, 1]
  ];

  function weightedReturn(weights) {
    return ASSETS.reduce(function (s, a, i) { return s + weights[i] * a.ret; }, 0);
  }

  function portfolioVol(weights) {
    var v = 0;
    for (var i = 0; i < ASSETS.length; i++)
      for (var j = 0; j < ASSETS.length; j++)
        v += weights[i] * weights[j] * ASSETS[i].vol * ASSETS[j].vol * CORR[i][j];
    return Math.sqrt(Math.max(v, 0));
  }

  // 月末定投：FV = P(1+r)^n + PMT * ((1+r)^n - 1) / r，r 为月收益率
  function futureValue(initial, monthly, annualRate, years) {
    var n = Math.round(years * 12);
    var r = Math.pow(1 + annualRate, 1 / 12) - 1;
    if (Math.abs(r) < 1e-12) return initial + monthly * n;
    var g = Math.pow(1 + r, n);
    return initial * g + monthly * ((g - 1) / r);
  }

  function yearlySeries(initial, monthly, annualRate, years) {
    var rows = [];
    for (var y = 0; y <= years; y++) {
      rows.push({
        year: y,
        invested: initial + monthly * 12 * y,
        balance: futureValue(initial, monthly, annualRate, y)
      });
    }
    return rows;
  }

  function simulate(opts) {
    var weights = opts.weights.slice();
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    if (sum <= 0) throw new Error("配置比例之和必须大于 0");
    weights = weights.map(function (w) { return w / sum; });
    var rate = weightedReturn(weights);
    var fv = futureValue(opts.initial, opts.monthly, rate, opts.years);
    var invested = opts.initial + opts.monthly * 12 * opts.years;
    return {
      weights: weights,
      annualReturn: rate,
      volatility: portfolioVol(weights),
      futureValue: fv,
      totalInvested: invested,
      gain: fv - invested,
      monthlySplit: weights.map(function (w) { return opts.monthly * w; }),
      targetAmounts: weights.map(function (w) { return fv * w; }),
      series: yearlySeries(opts.initial, opts.monthly, rate, opts.years),
      scenarios: {
        conservative: futureValue(opts.initial, opts.monthly, Math.max(rate - 0.02, -0.05), opts.years),
        base: fv,
        optimistic: futureValue(opts.initial, opts.monthly, rate + 0.02, opts.years)
      }
    };
  }

  var api = { ASSETS: ASSETS, CORR: CORR, weightedReturn: weightedReturn,
              portfolioVol: portfolioVol, futureValue: futureValue,
              yearlySeries: yearlySeries, simulate: simulate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DcaCalc = api;
})(typeof window !== "undefined" ? window : globalThis);
