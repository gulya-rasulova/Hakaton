const STORAGE_KEY = "ai_doc_routing_queue_v1";

const samples = [
  "Tələbə portalına giriş edəndə 2FA kodu gəlmir və hesabım bloklanıb. Zəhmət olmasa kömək edin.",
  "Təqaüd ödənişim bu ay kartıma köçməyib. Bank hesabı və ödəniş qəbzi üzrə yoxlama xahiş edirəm.",
  "Yataqxananın 3-cü mərtəbəsində istilik sistemi 3 gündür işləmir, təcili baxılması lazımdır!"
];

let currentAnalysis = null;
let queue = loadQueue();

const docTextEl = document.getElementById("docText");
const resultBoxEl = document.getElementById("resultBox");
const deptSelectEl = document.getElementById("deptSelect");
const priorityBadgeEl = document.getElementById("priorityBadge");
const summaryTextEl = document.getElementById("summaryText");
const filterDeptEl = document.getElementById("filterDept");
const queueContainerEl = document.getElementById("queueContainer");

function loadQueue() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveQueue() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
}

function fillSample(index) {
  docTextEl.value = samples[index] || "";
}

function analyzeDoc() {
  const text = docTextEl.value.trim();
  if (!text) {
    alert("Zəhmət olmasa sənəd mətnini daxil edin.");
    return;
  }

  const t = text.toLowerCase();

  let department = "Ümumi Şöbə";
  if (/(portal|şifrə|login|2fa|kod|server|it|kompüter|blok)/.test(t)) {
    department = "IT / Kiberdəstək";
  } else if (/(ödəniş|təqaüd|maaş|maliyyə|bank|qəbz|hesab|qaytar)/.test(t)) {
    department = "Maliyyə və Mühasibatlıq";
  } else if (/(istilik|su|işıq|qapı|yataqxana|təmir|lift|otaq)/.test(t)) {
    department = "Təsərrüfat / İnfrastruktur";
  } else if (/(imtahan|dərs|arayış|transkript|akademik|qiymət|semestr)/.test(t)) {
    department = "Akademik / Tədris Şöbəsi";
  }

  let priority = "Orta";
  let pClass = "medium";
  if (/(təcili|3 gündür|işləmir|blok|fövqəladə|dərhal|!)/.test(t)) {
    priority = "Yüksək";
    pClass = "high";
  } else if (/(arayış|məlumat|sorğu|sual)/.test(t)) {
    priority = "Aşağı";
    pClass = "low";
  }

  const summary = text.length > 90 ? `${text.slice(0, 90)}...` : text;
  currentAnalysis = { department, priority, pClass, summary };

  deptSelectEl.value = department;
  priorityBadgeEl.textContent = priority;
  priorityBadgeEl.className = `badge ${pClass}`;
  summaryTextEl.textContent = summary;
  resultBoxEl.style.display = "block";
}

function sendDoc() {
  if (!currentAnalysis) return;

  const chosenDept = deptSelectEl.value;
  const time = new Date().toLocaleTimeString("az-AZ", {
    hour: "2-digit",
    minute: "2-digit"
  });

  queue.unshift({
    dept: chosenDept,
    priority: currentAnalysis.priority,
    pClass: currentAnalysis.pClass,
    summary: currentAnalysis.summary,
    time
  });

  saveQueue();
  renderQueue();

  docTextEl.value = "";
  resultBoxEl.style.display = "none";
  currentAnalysis = null;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderQueue() {
  const selectedDept = filterDeptEl.value;
  const filtered =
    selectedDept === "ALL"
      ? queue
      : queue.filter((item) => item.dept === selectedDept);

  if (!filtered.length) {
    queueContainerEl.className = "empty";
    queueContainerEl.textContent =
      queue.length === 0
        ? "Hələ sənəd yönləndirilməyib."
        : "Bu şöbə üzrə sənəd tapılmadı.";
    return;
  }

  const rows = filtered
    .map(
      (item) => `
      <tr>
        <td>${escapeHtml(item.time)}</td>
        <td><strong>${escapeHtml(item.dept)}</strong></td>
        <td><span class="badge ${escapeHtml(item.pClass)}">${escapeHtml(item.priority)}</span></td>
        <td>${escapeHtml(item.summary)}</td>
        <td>Göndərildi</td>
      </tr>`
    )
    .join("");

  queueContainerEl.className = "";
  queueContainerEl.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Saat</th>
          <th>Şöbə</th>
          <th>Prioritet</th>
          <th>Xülasə</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

document.querySelectorAll("[data-sample]").forEach((btn) => {
  btn.addEventListener("click", () => fillSample(Number(btn.dataset.sample)));
});

document.getElementById("analyzeBtn").addEventListener("click", analyzeDoc);
document.getElementById("sendBtn").addEventListener("click", sendDoc);
filterDeptEl.addEventListener("change", renderQueue);
document.getElementById("clearBtn").addEventListener("click", () => {
  queue = [];
  saveQueue();
  renderQueue();
});

renderQueue();
