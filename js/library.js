
let poems = [];
let activeFilter = "all";

const grid = document.getElementById("poem-grid");
const detail = document.getElementById("poem-detail");
const search = document.getElementById("search");
const count = document.getElementById("result-count");

const colors = {
  "Từ vựng": "lexical",
  "Ngữ nghĩa": "semantic",
  "Cú pháp": "syntax",
  "Ngữ âm": "phonetic"
};

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

async function loadPoems() {
  try {
    const response = await fetch("data/poems.json");
    if (!response.ok) {
      throw new Error("Không tải được dữ liệu");
    }
    poems = await response.json();
    renderPoems();
  } catch (error) {
    grid.innerHTML = `
      <div class="status">
        Chưa tải được ngữ liệu thơ.
        Vui lòng thử lại sau.
      </div>`;
    console.error(error);
  }
}

function renderPoems() {
  const keyword = normalize(search.value.trim());

  const filtered = poems.filter(poem => {
    const matchesSearch =
      normalize(poem.title).includes(keyword);

    const matchesFilter =
      activeFilter === "all" ||
      (poem.annotations || []).some(
        item => item.category === activeFilter
      );

    return matchesSearch && matchesFilter;
  });

  count.textContent =
    `Hiển thị ${filtered.length}/${poems.length} bài thơ`;

  detail.hidden = true;
  grid.hidden = false;

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="status">
        Không tìm thấy bài thơ phù hợp.
      </div>`;
    return;
  }

  grid.innerHTML = "";

  filtered.forEach(poem => {
    const card = document.createElement("article");
    card.className = "poem-card";
    card.style.cursor = "pointer";

    card.innerHTML = `
      <img src="${escapeHTML(poem.image)}"
           alt="${escapeHTML(poem.title)}"
           loading="lazy">
      <div class="poem-content">
        <small class="eyebrow">THƠ NÔM</small>
        <h2>${escapeHTML(poem.title)}</h2>
        <p class="poem-text">${escapeHTML(
          poem.lines.slice(0, 2).join("\n")
        )}</p>
        <p style="font-size:12px;color:#857766">
          Trang ${escapeHTML(poem.page)}
          · ${escapeHTML(poem.lineCount)} dòng thơ
        </p>
        <button class="filter lexical">
          Đọc và khám phá →
        </button>
      </div>`;

    card.querySelector("img").addEventListener(
      "error", function () {
        if (!this.dataset.fallback) {
          this.dataset.fallback = "true";
          this.src = "images/hero.png";
        } else {
          this.hidden = true;
        }
      }
    );

    card.addEventListener("click", () => {
      showPoem(poem);
    });

    grid.appendChild(card);
  });
}

function renderLine(line, index, annotations) {
  const matches = annotations
    .map((item, i) => ({ ...item, index: i }))
    .filter(item =>
      Number(item.line) === index + 1 &&
      item.text
    )
    .map(item => ({
      ...item,
      start: line.indexOf(item.text)
    }))
    .filter(item => item.start >= 0)
    .sort((a, b) => a.start - b.start);

  let result = "";
  let cursor = 0;

  matches.forEach(item => {
    if (item.start < cursor) return;

    result += escapeHTML(
      line.slice(cursor, item.start)
    );

    result += `
      <span class="annotation ${
        colors[item.category] || "lexical"
      }"
      data-index="${item.index}"
      tabindex="0"
      role="button">
        ${escapeHTML(item.text)}
      </span>`;

    cursor = item.start + item.text.length;
  });

  return result + escapeHTML(line.slice(cursor));
}

function showPoem(poem) {
  grid.hidden = true;
  detail.hidden = false;

  const annotations = poem.annotations || [];

  detail.innerHTML = `
    <button id="back" class="filter lexical">
      ← Trở về thư viện
    </button>

    <article class="poem-card"
      style="max-width:850px;margin:24px auto">

      <img src="${escapeHTML(poem.image)}"
           alt="${escapeHTML(poem.title)}">

      <div class="poem-content"
           style="padding:32px">

        <div class="eyebrow">
          THƠ NÔM HỒ XUÂN HƯƠNG
        </div>

        <h2 style="font-size:32px">
          ${escapeHTML(poem.title)}
        </h2>

        <p style="color:#857766;font-size:13px">
          Trang ${escapeHTML(poem.page)}
          · ${escapeHTML(poem.lineCount)} dòng thơ
        </p>

        <div class="poem-text"
             style="font-size:18px">
          ${poem.lines.map((line, index) =>
            `<div>${renderLine(
              line, index, annotations
            )}</div>`
          ).join("")}
        </div>

        <hr style="border:0;
          border-top:1px solid #d9cbb6;
          margin:28px 0">

        <h3>Chú giải tu từ</h3>

        <div id="annotation-panel"
             class="annotation-card">
          ${annotations.length
            ? "Chọn từ ngữ được đánh dấu trong bài thơ để xem chú giải."
            : "Nội dung chú giải đang được cập nhật."}
        </div>

      </div>
    </article>`;

  const img = detail.querySelector("img");

  img.addEventListener("error", function () {
    if (!this.dataset.fallback) {
      this.dataset.fallback = "true";
      this.src = "images/hero.png";
    } else {
      this.hidden = true;
    }
  });

  document.getElementById("back")
    .addEventListener("click", renderPoems);

  detail.querySelectorAll(".annotation")
    .forEach(element => {
      function openAnnotation() {
        const item = annotations[
          Number(element.dataset.index)
        ];

        document.getElementById(
          "annotation-panel"
        ).innerHTML = `
          <strong>${escapeHTML(item.text)}</strong>
          <p class="${colors[item.category] || ""}">
            ${escapeHTML(item.category)}
            · ${escapeHTML(item.device)}
          </p>
          <p>${escapeHTML(item.explanation)}</p>`;
      }

      element.addEventListener(
        "click", openAnnotation
      );

      element.addEventListener("keydown", event => {
        if (event.key === "Enter" ||
            event.key === " ") {
          event.preventDefault();
          openAnnotation();
        }
      });
    });

  detail.scrollIntoView({ behavior: "smooth" });
}

search.addEventListener("input", renderPoems);

document.querySelectorAll("#filters .filter")
  .forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll("#filters .filter")
        .forEach(item =>
          item.classList.remove("active")
        );

      button.classList.add("active");
      activeFilter = button.dataset.filter;
      renderPoems();
    });
  });

loadPoems();
