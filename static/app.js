const form = document.querySelector("#prediction-form");
const resultEmpty = document.querySelector("#result-empty");
const resultContent = document.querySelector("#result-content");
const toast = document.querySelector("#toast");
const speciesName = document.querySelector("#species-name");
const confidenceValue = document.querySelector("#confidence-value");
const confidenceBar = document.querySelector("#confidence-bar");
const probabilityList = document.querySelector("#probability-list");
let currentResult = null;
let exampleIndex = 0;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

async function checkHealth() {
  try {
    const response = await fetch("/health");
    if (!response.ok) throw new Error();
    const status = document.querySelector(".api-status");
    status.classList.remove("offline");
    document.querySelector("#api-status-text").textContent = "API connected";
  } catch {
    document.querySelector(".api-status").classList.add("offline");
    document.querySelector("#api-status-text").textContent = "API offline";
  }
}

function setLoading(loading) {
  const button = form.querySelector(".predict-button");
  button.classList.toggle("loading", loading);
  button.querySelector("span").textContent = loading ? "Analyzing..." : "Run prediction";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setLoading(true);

  const formData = new FormData(form);
  const payload = Object.fromEntries(
    [...formData.entries()].map(([key, value]) => [key, Number(value)])
  );

  try {
    const response = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail?.[0]?.msg || "Prediction failed");
    }
    currentResult = await response.json();
    displayResult(currentResult);
  } catch (error) {
    showToast(error.message);
  } finally {
    setLoading(false);
  }
});

function displayResult(result) {
  resultEmpty.hidden = true;
  resultContent.hidden = false;
  speciesName.textContent = result.flower;
  const confidence = Math.round(result.confidence * 100);
  confidenceValue.textContent = `${confidence}%`;
  confidenceBar.style.width = "0";
  requestAnimationFrame(() => { confidenceBar.style.width = `${confidence}%`; });

  probabilityList.innerHTML = Object.entries(result.probabilities)
    .sort((a, b) => b[1] - a[1])
    .map(([name, probability]) => `
      <div class="probability-row">
        <b>${name}</b>
        <span><i style="width:${Math.round(probability * 100)}%"></i></span>
        <strong>${Math.round(probability * 100)}%</strong>
      </div>
    `).join("");
}

document.querySelector("#example-button").addEventListener("click", async () => {
  try {
    const response = await fetch("/api/examples");
    const examples = await response.json();
    const example = examples[exampleIndex % examples.length];
    exampleIndex += 1;
    for (const name of ["sepal_length", "sepal_width", "petal_length", "petal_width"]) {
      form.elements[name].value = example[name];
    }
    showToast(`${example.label} loaded`);
  } catch {
    showToast("Could not load examples");
  }
});

document.querySelector("#copy-button").addEventListener("click", async () => {
  if (!currentResult) {
    showToast("Run a prediction first");
    return;
  }
  await navigator.clipboard.writeText(
    `${currentResult.flower} - ${Math.round(currentResult.confidence * 100)}% confidence`
  );
  showToast("Result copied");
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
    document.querySelector(`#${button.dataset.view}-view`).classList.add("active");
    if (button.dataset.view === "history") loadHistory();
  });
});

async function loadHistory() {
  const list = document.querySelector("#history-list");
  try {
    const response = await fetch("/api/history");
    const data = await response.json();
    if (!data.results.length) {
      list.innerHTML = '<div class="history-empty">No predictions yet.</div>';
      return;
    }
    list.innerHTML = data.results.map((item) => `
      <div class="history-row">
        <div class="history-species"><i></i>${item.flower}</div>
        <div class="measurements">${item.features.sepal_length} · ${item.features.sepal_width} · ${item.features.petal_length} · ${item.features.petal_width} cm</div>
        <strong>${Math.round(item.confidence * 100)}%</strong>
      </div>
    `).join("");
  } catch {
    list.innerHTML = '<div class="history-empty">Could not load history.</div>';
  }
}

document.querySelector("#refresh-history").addEventListener("click", loadHistory);

async function runBatch() {
  const input = document.querySelector("#batch-input");
  const output = document.querySelector("#batch-results");
  const button = document.querySelector("#run-batch");
  const lines = input.value.split("\n").map((line) => line.trim()).filter(Boolean);

  if (!lines.length) {
    showToast("Add at least one row");
    return;
  }

  const flowers = [];
  for (const line of lines) {
    const values = line.split(",").map((value) => Number(value.trim()));
    if (values.length !== 4 || values.some((value) => !Number.isFinite(value) || value < 0 || value > 10)) {
      showToast("Each row needs 4 numbers between 0 and 10");
      return;
    }
    flowers.push({
      sepal_length: values[0],
      sepal_width: values[1],
      petal_length: values[2],
      petal_width: values[3],
    });
  }

  button.disabled = true;
  button.querySelector("span").textContent = "Analyzing...";
  try {
    const response = await fetch("/api/predict/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flowers }),
    });
    if (!response.ok) throw new Error("Batch prediction failed");
    const data = await response.json();
    output.innerHTML = data.results.map((result, index) => `
      <article>
        <span>#${index + 1}</span>
        <div><b>${result.flower}</b><small>${result.features.sepal_length}, ${result.features.sepal_width}, ${result.features.petal_length}, ${result.features.petal_width} cm</small></div>
        <strong>${Math.round(result.confidence * 100)}%</strong>
      </article>
    `).join("");
    showToast(`${data.count} predictions completed`);
  } catch (error) {
    showToast(error.message);
  } finally {
    button.disabled = false;
    button.querySelector("span").textContent = "Predict batch";
  }
}

document.querySelector("#run-batch").addEventListener("click", runBatch);
document.querySelector("#load-batch-example").addEventListener("click", () => {
  document.querySelector("#batch-input").value =
    "5.1,3.5,1.4,0.2\n5.9,2.8,4.3,1.3\n6.5,3.0,5.8,2.2";
});
checkHealth();
