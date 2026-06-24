(function () {
  "use strict";

  const currentEl = document.getElementById("current");
  const historyEl = document.getElementById("history");
  const keys = document.querySelectorAll(".key");
  const loader = document.getElementById("loader");
  const yearEl = document.getElementById("year");

  let current = "0";
  let previous = "";
  let operator = null;
  let justEvaluated = false;
  let errorState = false;

  const OP_SYMBOL = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  const MAX_LEN = 16;

  function render() {
    currentEl.classList.toggle("error", errorState);
    currentEl.textContent = formatForDisplay(current);
    if (previous !== "" && operator) {
      historyEl.textContent = `${formatForDisplay(previous)} ${OP_SYMBOL[operator]}`;
    } else {
      historyEl.textContent = "";
    }
    flash();
  }

  function flash() {
    currentEl.classList.remove("flash");
    void currentEl.offsetWidth;
    currentEl.classList.add("flash");
  }

  function formatForDisplay(value) {
    if (value === "" || value === "-" || value === ".") return value || "0";
    if (value === "Error") return "Error";
    const negative = value.startsWith("-");
    const raw = negative ? value.slice(1) : value;
    const [intPart, decPart] = raw.split(".");
    let formatted;
    const n = Number(intPart);
    if (!Number.isFinite(n)) {
      formatted = intPart;
    } else {
      formatted = n.toLocaleString("en-US");
    }
    if (decPart !== undefined) formatted += "." + decPart;
    return (negative ? "-" : "") + formatted;
  }

  function inputDigit(d) {
    if (errorState) reset();
    if (justEvaluated) {
      current = d;
      justEvaluated = false;
      return;
    }
    if (current.replace(/[-.]/g, "").length >= MAX_LEN) return;
    current = current === "0" ? d : current + d;
  }

  function inputDecimal() {
    if (errorState) reset();
    if (justEvaluated) {
      current = "0.";
      justEvaluated = false;
      return;
    }
    if (!current.includes(".")) {
      current =
        current === "" || current === "-" ? current + "0." : current + ".";
    }
  }

  function setOperator(op) {
    if (errorState) return;
    if (operator && (current === "" || justEvaluated)) {
      operator = op;
      justEvaluated = false;
      return;
    }
    if (previous === "") {
      previous = current;
    } else if (!justEvaluated) {
      const result = compute(previous, current, operator);
      if (result === null) return showError();
      previous = result;
      current = result;
    }
    operator = op;
    justEvaluated = true;
  }

  function equals() {
    if (errorState || !operator || previous === "") return;
    const result = compute(previous, current, operator);
    if (result === null) return showError();
    historyEl.textContent = `${formatForDisplay(previous)} ${OP_SYMBOL[operator]} ${formatForDisplay(current)} =`;
    current = result;
    previous = "";
    operator = null;
    justEvaluated = true;
    currentEl.classList.toggle("error", false);
    currentEl.textContent = formatForDisplay(current);
    flash();
  }

  function compute(a, b, op) {
    const x = parseFloat(a);
    const y = parseFloat(b);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    let r;
    switch (op) {
      case "+":
        r = x + y;
        break;
      case "-":
        r = x - y;
        break;
      case "*":
        r = x * y;
        break;
      case "/":
        if (y === 0) return null;
        r = x / y;
        break;
      default:
        return null;
    }
    if (!Number.isFinite(r)) return null;
    return trimNumber(r);
  }

  function trimNumber(n) {
    const s = Number.parseFloat(n.toPrecision(12)).toString();
    return s;
  }

  function toggleSign() {
    if (errorState || current === "0" || current === "") return;
    current = current.startsWith("-") ? current.slice(1) : "-" + current;
  }

  function percent() {
    if (errorState) return;
    const n = parseFloat(current);
    if (!Number.isFinite(n)) return;
    current = trimNumber(n / 100);
    justEvaluated = false;
  }

  function backspace() {
    if (errorState) return reset();
    if (justEvaluated) return;
    if (
      current.length <= 1 ||
      (current.length === 2 && current.startsWith("-"))
    ) {
      current = "0";
    } else {
      current = current.slice(0, -1);
    }
  }

  function reset() {
    current = "0";
    previous = "";
    operator = null;
    justEvaluated = false;
    errorState = false;
  }

  function showError() {
    current = "Error";
    previous = "";
    operator = null;
    errorState = true;
    justEvaluated = true;
    render();
  }

  keys.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      addRipple(e, btn);
      handleAction(btn.dataset.action, btn.dataset.value);
    });
  });

  function handleAction(action, value) {
    switch (action) {
      case "digit":
        inputDigit(value);
        break;
      case "decimal":
        inputDecimal();
        break;
      case "operator":
        setOperator(value);
        break;
      case "equals":
        equals();
        return;
      case "clear":
        reset();
        break;
      case "backspace":
        backspace();
        break;
      case "sign":
        toggleSign();
        break;
      case "percent":
        percent();
        break;
      default:
        return;
    }
    render();
  }

  const KEY_MAP = {
    0: "0",
    1: "1",
    2: "2",
    3: "3",
    4: "4",
    5: "5",
    6: "6",
    7: "7",
    8: "8",
    9: "9",
  };

  window.addEventListener("keydown", (e) => {
    const k = e.key;
    let selector = null;

    if (KEY_MAP[k]) {
      handleAction("digit", k);
      selector = `[data-action="digit"][data-value="${k}"]`;
    } else if (k === ".") {
      handleAction("decimal");
      selector = `[data-action="decimal"]`;
    } else if (k === "+" || k === "-" || k === "*" || k === "/") {
      handleAction("operator", k);
      selector = `[data-action="operator"][data-value="${k}"]`;
    } else if (k === "Enter" || k === "=") {
      e.preventDefault();
      handleAction("equals");
      selector = `[data-action="equals"]`;
    } else if (k === "Backspace") {
      handleAction("backspace");
      selector = `[data-action="backspace"]`;
    } else if (k === "Escape") {
      handleAction("clear");
      selector = `[data-action="clear"]`;
    } else if (k === "%") {
      handleAction("percent");
      selector = `[data-action="percent"]`;
    } else {
      return;
    }

    if (selector) pressVisual(selector);
  });

  function pressVisual(selector) {
    const el = document.querySelector(selector);
    if (!el) return;
    el.classList.add("is-pressed");
    setTimeout(() => el.classList.remove("is-pressed"), 120);
  }

  function addRipple(event, btn) {
    const circle = document.createElement("span");
    const diameter = Math.max(btn.clientWidth, btn.clientHeight);
    const radius = diameter / 2;
    const rect = btn.getBoundingClientRect();
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - rect.left - radius}px`;
    circle.style.top = `${event.clientY - rect.top - radius}px`;
    circle.className = "ripple";
    const old = btn.querySelector(".ripple");
    if (old) old.remove();
    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 600);
  }

  window.addEventListener("load", () => {
    yearEl.textContent = new Date().getFullYear();
    render();
    setTimeout(() => loader.classList.add("hide"), 400);
  });
})();
