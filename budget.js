const budgetInput = document.getElementById("budget");
const expensesBody = document.getElementById("expenses");
const spentDisplay = document.getElementById("spent");
const remainingDisplay = document.getElementById("remaining");
const message = document.getElementById("message");
const chart = document.getElementById("chart");
const context = chart.getContext("2d");
const legend = document.getElementById("legend");

const colors = [
  "#5278d1",
  "#f28e5b",
  "#59b68a",
  "#b077c5",
  "#e3bd45",
  "#e36c83",
  "#4ca9b5",
  "#8b9b61",
];

function addExpenseRow(name = "", amount = "") {
  const row = document.createElement("tr");

  row.innerHTML = `
    <td>
      <input class="category" type="text" placeholder="e.g. Groceries"
        aria-label="Expense category" value="${escapeAttribute(name)}">
    </td>
    <td>
      <input class="amount" type="number" min="0" step="0.01"
        placeholder="0.00" aria-label="Amount spent" value="${amount}">
    </td>
    <td>
      <button class="remove" type="button" aria-label="Remove expense">×</button>
    </td>
  `;

  expensesBody.appendChild(row);
}

function escapeAttribute(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function getExpenses() {
  return [...expensesBody.querySelectorAll("tr")]
    .map((row, index) => {
      const name = row.querySelector(".category").value.trim();
      const amount = Math.max(0, Number(row.querySelector(".amount").value) || 0);

      return {
        name: name || `Expense ${index + 1}`,
        amount,
      };
    })
    .filter((expense) => expense.amount > 0);
}

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function drawChart(expenses, budget, totalSpent) {
  const bounds = chart.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  chart.width = Math.round(bounds.width * scale);
  chart.height = Math.round(bounds.height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const width = bounds.width;
  const height = bounds.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.39;

  context.clearRect(0, 0, width, height);

  // If within budget, include the unspent amount as a chart slice.
  // If over budget, show how the spending is divided between expenses.
  const slices = expenses.map((expense, index) => ({
    label: expense.name,
    value: expense.amount,
    color: colors[index % colors.length],
  }));

  if (budget > totalSpent) {
    slices.push({
      label: "Unspent",
      value: budget - totalSpent,
      color: "#e7ebf1",
    });
  }

  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  if (total <= 0) {
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.fillStyle = "#e7ebf1";
    context.fill();

    context.fillStyle = "#58677c";
    context.font = "14px system-ui";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("Add expenses", centerX, centerY);
    return;
  }

  let startAngle = -Math.PI / 2;

  for (const slice of slices) {
    const endAngle = startAngle + (slice.value / total) * Math.PI * 2;

    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(centerX, centerY, radius, startAngle, endAngle);
    context.closePath();
    context.fillStyle = slice.color;
    context.fill();

    startAngle = endAngle;
  }

  context.fillStyle = "#233044";
  context.font = "bold 15px system-ui";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(money(totalSpent), centerX, centerY);
}

function update() {
  const budget = Math.max(0, Number(budgetInput.value) || 0);
  const expenses = getExpenses();
  const totalSpent = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const remaining = budget - totalSpent;

  spentDisplay.textContent = money(totalSpent);
  remainingDisplay.textContent = money(Math.max(0, remaining));
  message.textContent = remaining < 0
    ? `You're over budget by ${money(Math.abs(remaining))}.`
    : "";

  drawChart(expenses, budget, totalSpent);

  legend.replaceChildren();

  const chartSlices = expenses.map((expense, index) => ({
    label: expense.name,
    value: expense.amount,
    color: colors[index % colors.length],
  }));

  if (budget > totalSpent) {
    chartSlices.push({
      label: "Unspent",
      value: budget - totalSpent,
      color: "#e7ebf1",
    });
  }

  chartSlices.forEach((slice) => {
    const item = document.createElement("li");
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.backgroundColor = slice.color;

    const label = document.createElement("span");
    label.textContent = `${slice.label}: ${money(slice.value)}`;

    item.append(swatch, label);
    legend.appendChild(item);
  });
}

document.getElementById("add-expense").addEventListener("click", () => {
  addExpenseRow();
  update();
});

expensesBody.addEventListener("input", update);

expensesBody.addEventListener("click", (event) => {
  if (event.target.matches(".remove")) {
    event.target.closest("tr").remove();
    update();
  }
});

budgetInput.addEventListener("input", update);
window.addEventListener("resize", update);

addExpenseRow();
update();