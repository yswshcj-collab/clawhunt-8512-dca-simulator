"use strict";
var C = window.DcaCalc;
var $ = function (id) { return document.getElementById(id); };
var fmt = function (n) {
  return "¥" + n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
};
var pct = function (n) { return (n * 100).toFixed(2) + "%"; };

var allocBox = $("alloc");
C.ASSETS.forEach(function (a, i) {
  var row = document.createElement("label");
  row.className = "alloc-row";
  row.innerHTML =
    '<span><i class="swatch" style="background:' + a.color + '"></i>' + a.name +
    "（假设年化 " + pct(a.ret) + "）</span>" +
    '<input type="range" min="0" max="100" step="1" value="' + [60, 25, 10, 5][i] + '" data-i="' + i + '">' +
    '<input type="number" min="0" max="100" step="1" value="' + [60, 25, 10, 5][i] + '" data-i="' + i + '">';
  allocBox.appendChild(row);
});

function weights() {
  return C.ASSETS.map(function (_, i) {
    return Number(allocBox.querySelector('input[type=number][data-i="' + i + '"]').value) || 0;
  });
}

function drawChart(series) {
  var cv = $("chart"), ctx = cv.getContext("2d");
  var W = cv.width, H = cv.height, pad = 56;
  ctx.clearRect(0, 0, W, H);
  var max = Math.max.apply(null, series.map(function (r) { return r.balance; })) * 1.08;
  var x = function (i) { return pad + (W - pad - 16) * i / (series.length - 1); };
  var y = function (v) { return H - 36 - (H - 70) * v / max; };
  ctx.strokeStyle = "#e2e8f0"; ctx.fillStyle = "#64748b"; ctx.font = "12px sans-serif";
  for (var g = 0; g <= 4; g++) {
    var v = max * g / 4;
    ctx.beginPath(); ctx.moveTo(pad, y(v)); ctx.lineTo(W - 16, y(v)); ctx.stroke();
    ctx.fillText("¥" + Math.round(v / 10000) + "万", 4, y(v) + 4);
  }
  function line(key, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.beginPath();
    series.forEach(function (r, i) { i ? ctx.lineTo(x(i), y(r[key])) : ctx.moveTo(x(i), y(r[key])); });
    ctx.stroke(); ctx.lineWidth = 1;
  }
  line("invested", "#94a3b8");
  line("balance", "#2563eb");
  ctx.fillStyle = "#64748b";
  series.forEach(function (r, i) {
    if (i % Math.ceil(series.length / 10) === 0 || i === series.length - 1)
      ctx.fillText(r.year + "年", x(i) - 10, H - 14);
  });
}

var last = null;
function render() {
  var w = weights(), sum = w.reduce(function (a, b) { return a + b; }, 0);
  var warn = $("allocWarn");
  if (sum !== 100) {
    warn.hidden = false;
    warn.textContent = "当前比例合计 " + sum + "%，已按比例归一化计算；建议调到 100%。";
  } else warn.hidden = true;

  var r = C.simulate({
    initial: Math.max(0, Number($("initial").value) || 0),
    monthly: Math.max(0, Number($("monthly").value) || 0),
    years: Math.min(40, Math.max(1, Number($("years").value) || 1)),
    weights: w
  });
  last = r;
  $("kRate").textContent = pct(r.annualReturn);
  $("kVol").textContent = pct(r.volatility);
  $("kInvested").textContent = fmt(r.totalInvested);
  $("kFv").textContent = fmt(r.futureValue);
  $("kGain").textContent = fmt(r.gain);
  drawChart(r.series);

  $("splitTable").querySelector("tbody").innerHTML = C.ASSETS.map(function (a, i) {
    return "<tr><td>" + a.name + "</td><td>" + pct(r.weights[i]) + "</td><td>" + pct(a.ret) +
      "</td><td>" + fmt(r.monthlySplit[i]) + "</td><td>" + fmt(r.targetAmounts[i]) + "</td></tr>";
  }).join("");
  $("scenarioTable").querySelector("tbody").innerHTML =
    [["保守（年化 −2%）", r.scenarios.conservative], ["基准", r.scenarios.base],
     ["乐观（年化 +2%）", r.scenarios.optimistic]]
      .map(function (s) { return "<tr><td>" + s[0] + "</td><td>" + fmt(s[1]) + "</td></tr>"; }).join("");
  $("yearTable").querySelector("tbody").innerHTML = r.series.map(function (row) {
    return "<tr><td>" + row.year + "</td><td>" + fmt(row.invested) + "</td><td>" +
      fmt(row.balance) + "</td><td>" + fmt(row.balance - row.invested) + "</td></tr>";
  }).join("");
}

allocBox.addEventListener("input", function (e) {
  var i = e.target.dataset.i, v = e.target.value;
  allocBox.querySelectorAll('[data-i="' + i + '"]').forEach(function (el) { el.value = v; });
  render();
});
["initial", "monthly", "years"].forEach(function (id) { $(id).addEventListener("input", render); });
document.querySelectorAll("[data-preset]").forEach(function (b) {
  b.addEventListener("click", function () {
    b.dataset.preset.split(",").forEach(function (v, i) {
      allocBox.querySelectorAll('[data-i="' + i + '"]').forEach(function (el) { el.value = v; });
    });
    render();
  });
});
$("exportCsv").addEventListener("click", function () {
  if (!last) return;
  var csv = "year,invested,balance,gain\n" + last.series.map(function (r) {
    return [r.year, r.invested.toFixed(2), r.balance.toFixed(2), (r.balance - r.invested).toFixed(2)].join(",");
  }).join("\n");
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "dca-simulation.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});
render();
