/* =========================================================
   My巡｜app.js
   関東八十八ヶ所
========================================================= */

const temples = Array.isArray(window.MYJUN_TEMPLES)
  ? window.MYJUN_TEMPLES
  : [];

const STORAGE_KEY = "myjun-kanto88-state-v1";

let appState = loadState();
let activeFilter = "all";
let currentTempleId = null;

/* =========================================================
   保存データ
========================================================= */

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (
        parsed &&
        typeof parsed === "object" &&
        parsed.records
      ) {
        return parsed;
      }
    }
  } catch (error) {
    console.error(
      "保存データの読み込みに失敗しました",
      error
    );
  }

  return {
    records: {}
  };
}

function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(appState)
    );
  } catch (error) {
    console.error(
      "保存データの保存に失敗しました",
      error
    );
  }
}

function getRecord(templeId) {
  if (!appState.records[templeId]) {
    appState.records[templeId] = {
      visited: false,
      favorite: false,
      visitDate: "",
      memo: ""
    };
  }

  return appState.records[templeId];
}

/* =========================================================
   共通処理
========================================================= */

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatDate(dateString) {
  if (!dateString) {
    return "";
  }

  const date = new Date(
    dateString + "T00:00:00"
  );

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return new Intl.DateTimeFormat(
    "ja-JP",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "short"
    }
  ).format(date);
}

function getTempleById(templeId) {
  return temples.find(
    (temple) => temple.id === templeId
  );
}

function createMapUrl(temple) {
  const searchText = [
    temple.address,
    temple.prefecture,
    temple.mountain,
    temple.name,
    temple.alias
  ]
    .filter(Boolean)
    .join(" ");

  return (
    "https://www.google.com/maps/search/" +
    "?api=1&query=" +
    encodeURIComponent(searchText)
  );
}

function showScreen(screenId) {
  document
    .querySelectorAll(".screen")
    .forEach((screen) => {
      screen.classList.remove("active");
    });

  const selectedScreen =
    document.getElementById(screenId);

  if (selectedScreen) {
    selectedScreen.classList.add("active");
  }

  document
    .querySelectorAll(".nav-button")
    .forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.screen === screenId
      );
    });

  if (screenId === "homeScreen") {
    renderHome();
  }

  if (screenId === "listScreen") {
    renderTempleList();
  }

  if (screenId === "journalScreen") {
    renderJournal();
  }

  if (screenId === "favoriteScreen") {
    renderFavorites();
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* =========================================================
   ホーム
========================================================= */

function renderHome() {
  const visitedTemples =
    temples.filter((temple) => {
      return getRecord(temple.id).visited;
    });

  const visitedCount =
    visitedTemples.length;

  const totalCount =
    temples.length || 88;

  const percent =
    Math.round(
      visitedCount / totalCount * 100
    );

  const visitedCountElement =
    document.getElementById(
      "visitedCount"
    );

  const progressPercentElement =
    document.getElementById(
      "progressPercent"
    );

  const progressFillElement =
    document.getElementById(
      "progressFill"
    );

  const juzuElement =
    document.getElementById("juzu");

  if (visitedCountElement) {
    visitedCountElement.textContent =
      visitedCount;
  }

  if (progressPercentElement) {
    progressPercentElement.textContent =
      percent;
  }

  if (progressFillElement) {
    progressFillElement.style.width =
      percent + "%";
  }

  if (juzuElement) {
    juzuElement.innerHTML =
      temples
        .map((temple) => {
          const record =
            getRecord(temple.id);

          return `
            <span
              class="juzu-bead ${
                record.visited
                  ? "done"
                  : ""
              }"
              title="第${temple.number}番"
            ></span>
          `;
        })
        .join("");
  }
}

/* =========================================================
   一覧
========================================================= */

function changeFilter(
  filterName,
  buttonElement
) {
  activeFilter = filterName;

  document
    .querySelectorAll(".filter-chip")
    .forEach((button) => {
      button.classList.remove("active");
    });

  if (buttonElement) {
    buttonElement.classList.add(
      "active"
    );
  }

  renderTempleList();
}

function getFilteredTemples() {
  const searchInput =
    document.getElementById(
      "searchInput"
    );

  const prefectureSelect =
    document.getElementById(
      "prefectureSelect"
    );

  const sortSelect =
    document.getElementById(
      "sortSelect"
    );

  const searchValue =
    searchInput
      ? searchInput.value
          .trim()
          .toLowerCase()
      : "";

  const prefectureValue =
    prefectureSelect
      ? prefectureSelect.value
      : "";

  const sortValue =
    sortSelect
      ? sortSelect.value
      : "number";

  let filtered =
    temples.filter((temple) => {
      const record =
        getRecord(temple.id);

      const searchableText = [
        temple.number,
        temple.prefecture,
        temple.area,
        temple.mountain,
        temple.name,
        temple.alias,
        temple.reading,
        temple.address,
        temple.honzon,
        temple.mantra
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchValue ||
        searchableText.includes(
          searchValue
        );

      const matchesPrefecture =
        !prefectureValue ||
        temple.prefecture ===
          prefectureValue;

      let matchesFilter = true;

      if (
        activeFilter === "visited"
      ) {
        matchesFilter =
          record.visited;
      }

      if (
        activeFilter === "unvisited"
      ) {
        matchesFilter =
          !record.visited;
      }

      if (
        activeFilter === "favorite"
      ) {
        matchesFilter =
          record.favorite;
      }

      return (
        matchesSearch &&
        matchesPrefecture &&
        matchesFilter
      );
    });

  if (sortValue === "number") {
    filtered.sort(
      (a, b) =>
        a.number - b.number
    );
  }

  if (
    sortValue === "unvisited"
  ) {
    filtered.sort((a, b) => {
      const recordA =
        getRecord(a.id);

      const recordB =
        getRecord(b.id);

      return (
        Number(recordA.visited) -
          Number(recordB.visited) ||
        a.number - b.number
      );
    });
  }

  if (
    sortValue === "prefecture"
  ) {
    filtered.sort((a, b) => {
      return (
        a.prefecture.localeCompare(
          b.prefecture,
          "ja"
        ) ||
        a.number - b.number
      );
    });
  }

  return filtered;
}

function createTempleRow(temple) {
  const record =
    getRecord(temple.id);

  const readingHtml =
    temple.reading
      ? `
        <span class="temple-reading">
          ${escapeHtml(
            temple.reading
          )}
        </span>
      `
      : "";

  const aliasText =
    temple.alias
      ? "・" + temple.alias
      : "";

  const addressText =
    temple.address ||
    temple.prefecture;

  return `
    <button
      type="button"
      class="temple-row"
      onclick="openTemple(
        '${temple.id}'
      )"
    >
      <span class="temple-number">
        第
        <strong>
          ${temple.number}
        </strong>
        番
      </span>

      <span>
        ${readingHtml}

        <span class="temple-name">
          ${escapeHtml(
            temple.name
          )}
        </span>

        <span class="temple-meta">
          ${escapeHtml(
            temple.mountain
          )}
          ${escapeHtml(aliasText)}
          <br>
          ${escapeHtml(
            addressText
          )}
        </span>
      </span>

      <span
        class="status-stamp ${
          record.visited
            ? "done"
            : ""
        }"
      >
        ${
          record.visited
            ? "済"
            : "未"
        }
      </span>
    </button>
  `;
}

function renderTempleList() {
  const templeList =
    document.getElementById(
      "templeList"
    );

  const resultCount =
    document.getElementById(
      "resultCount"
    );

  if (!templeList) {
    return;
  }

  const filteredTemples =
    getFilteredTemples();

  if (resultCount) {
    resultCount.textContent =
      filteredTemples.length +
      "ヶ所を表示中";
  }

  if (
    filteredTemples.length === 0
  ) {
    templeList.innerHTML = `
      <div class="empty-card">
        <div class="empty-mark"></div>
        <h3>
          該当する寺院がありません
        </h3>
        <p class="muted">
          検索条件や絞り込みを
          変更してみてください。
        </p>
      </div>
    `;

    return;
  }

  templeList.innerHTML =
    filteredTemples
      .map(createTempleRow)
      .join("");
}

/* =========================================================
   寺院詳細
========================================================= */

function openTemple(templeId) {
  const temple =
    getTempleById(templeId);

  if (!temple) {
    return;
  }

  currentTempleId = templeId;

  const record =
    getRecord(templeId);

  const detailContent =
    document.getElementById(
      "detailContent"
    );

  if (!detailContent) {
    return;
  }

  const mapUrl =
    createMapUrl(temple);

  const readingHtml =
    temple.reading
      ? `
        <p class="detail-reading">
          ${escapeHtml(
            temple.reading
          )}
        </p>
      `
      : "";

  const aliasHtml =
    temple.alias
      ? "・" +
        escapeHtml(temple.alias)
      : "";

  detailContent.innerHTML = `
    <button
      type="button"
      class="favorite-button ${
        record.favorite
          ? "on"
          : ""
      }"
      onclick="toggleFavorite(
        '${temple.id}'
      )"
      aria-label="お気に入り"
    >
      <span
        class="sakura-mark"
        style="
          width:24px;
          height:24px;
        "
      >
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </span>
    </button>

    <div class="detail-top">
      <div class="detail-number">
        関東八十八ヶ所霊場
        第${temple.number}番
      </div>

      <h1 class="detail-title">
        ${escapeHtml(
          temple.name
        )}
      </h1>

      ${readingHtml}

      <p class="detail-mountain">
        ${escapeHtml(
          temple.mountain
        )}
        ${aliasHtml}
      </p>
    </div>

    <div class="detail-section">
      <div class="detail-label">
        所在地
      </div>

      <p class="detail-value">
        ${
          temple.address
            ? escapeHtml(
                temple.address
              )
            : "所在地の詳細情報を確認中です"
        }
      </p>

      <a
        class="map-button"
        href="${mapUrl}"
        target="_blank"
        rel="noopener noreferrer"
      >
        Googleマップで開く
      </a>
    </div>

    <div class="detail-section">
      <div class="detail-label">
        御本尊
      </div>

      <p class="detail-value">
        ${
          temple.honzon
            ? escapeHtml(
                temple.honzon
              )
            : "詳細情報を確認中です"
        }
      </p>
    </div>

    <div class="detail-section">
      <div class="detail-label">
        御真言
      </div>

      <p class="detail-value">
        ${
          temple.mantra
            ? escapeHtml(
                temple.mantra
              )
            : "詳細情報を確認中です"
        }
      </p>
    </div>

    <div class="detail-section">
      <div class="detail-label">
        参拝記録
      </div>

      <div class="record-grid">

        <button
          type="button"
          class="visited-button"
          onclick="toggleVisited(
            '${temple.id}'
          )"
        >
          ${
            record.visited
              ? "済"
              : "未"
          }
        </button>

        <div>
          <input
            id="visitDateInput"
            class="date-input"
            type="date"
            value="${escapeHtml(
              record.visitDate
            )}"
          >

          <textarea
            id="memoInput"
            class="memo-input"
            placeholder="参拝の思い出、駐車場、階段、御朱印など"
          >${escapeHtml(
            record.memo
          )}</textarea>

          <button
            type="button"
            class="save-button"
            onclick="saveTempleRecord(
              '${temple.id}'
            )"
          >
            参拝記録を保存
          </button>
        </div>
      </div>
    </div>

    ${
      temple.officialUrl
        ? `
          <div class="detail-section">
            <div class="detail-label">
              参考情報
            </div>

            <a
              class="map-button"
              href="${escapeHtml(
                temple.officialUrl
              )}"
              target="_blank"
              rel="noopener noreferrer"
            >
              霊場会ページを見る
            </a>
          </div>
        `
        : ""
    }
  `;

  showScreen("detailScreen");
}

function toggleVisited(templeId) {
  const record =
    getRecord(templeId);

  record.visited =
    !record.visited;

  if (
    record.visited &&
    !record.visitDate
  ) {
    record.visitDate =
      new Date()
        .toISOString()
        .slice(0, 10);
  }

  saveState();
  renderHome();
  openTemple(templeId);
}

function toggleFavorite(templeId) {
  const record =
    getRecord(templeId);

  record.favorite =
    !record.favorite;

  saveState();
  openTemple(templeId);
}

function saveTempleRecord(templeId) {
  const record =
    getRecord(templeId);

  const dateInput =
    document.getElementById(
      "visitDateInput"
    );

  const memoInput =
    document.getElementById(
      "memoInput"
    );

  record.visitDate =
    dateInput
      ? dateInput.value
      : "";

  record.memo =
    memoInput
      ? memoInput.value.trim()
      : "";

  if (record.visitDate) {
    record.visited = true;
  }

  saveState();
  renderHome();
  openTemple(templeId);

  alert(
    "参拝記録を保存しました"
  );
}

/* =========================================================
   巡礼日記
========================================================= */

function renderJournal() {
  const journalList =
    document.getElementById(
      "journalList"
    );

  if (!journalList) {
    return;
  }

  const visitedTemples =
    temples
      .filter((temple) => {
        const record =
          getRecord(temple.id);

        return (
          record.visited &&
          record.visitDate
        );
      })
      .sort((a, b) => {
        const dateA =
          getRecord(a.id)
            .visitDate;

        const dateB =
          getRecord(b.id)
            .visitDate;

        return dateB.localeCompare(
          dateA
        );
      });

  if (
    visitedTemples.length === 0
  ) {
    journalList.innerHTML = `
      <div class="empty-card card">
        <div class="empty-mark"></div>

        <h3>
          まだ参拝記録がありません
        </h3>

        <p class="muted">
          寺院詳細から参拝日や
          メモを保存すると、
          ここに表示されます。
        </p>
      </div>
    `;

    return;
  }

  const groupedByDate = {};

  visitedTemples.forEach(
    (temple) => {
      const record =
        getRecord(temple.id);

      const date =
        record.visitDate;

      if (!groupedByDate[date]) {
        groupedByDate[date] = [];
      }

      groupedByDate[date].push(
        temple
      );
    }
  );

  journalList.innerHTML =
    Object.keys(groupedByDate)
      .sort()
      .reverse()
      .map((date) => {
        const templeRows =
          groupedByDate[date]
            .map((temple) => {
              const record =
                getRecord(temple.id);

              return `
                <button
                  type="button"
                  class="journal-temple"
                  onclick="openTemple(
                    '${temple.id}'
                  )"
                  style="
                    width:100%;
                    border-left:0;
                    border-right:0;
                    border-bottom:0;
                    background:transparent;
                    color:inherit;
                    text-align:left;
                  "
                >
                  第${temple.number}番
                  ${escapeHtml(
                    temple.name
                  )}

                  ${
                    record.memo
                      ? `
                        <div class="muted">
                          ${escapeHtml(
                            record.memo
                          )}
                        </div>
                      `
                      : ""
                  }
                </button>
              `;
            })
            .join("");

        return `
          <article
            class="journal-card card"
          >
            <h3 class="journal-date">
              ${escapeHtml(
                formatDate(date)
              )}
            </h3>

            ${templeRows}
          </article>
        `;
      })
      .join("");
}

/* =========================================================
   お気に入り
========================================================= */

function renderFavorites() {
  const favoriteList =
    document.getElementById(
      "favoriteList"
    );

  if (!favoriteList) {
    return;
  }

  const favoriteTemples =
    temples.filter((temple) => {
      return getRecord(
        temple.id
      ).favorite;
    });

  if (
    favoriteTemples.length === 0
  ) {
    favoriteList.innerHTML = `
      <div class="empty-card">
        <div class="empty-mark"></div>

        <h3>
          お気に入りはまだありません
        </h3>

        <p class="muted">
          寺院詳細の桜マークを
          押すと、ここに保存されます。
        </p>
      </div>
    `;

    return;
  }

  favoriteList.innerHTML =
    favoriteTemples
      .sort(
        (a, b) =>
          a.number - b.number
      )
      .map(createTempleRow)
      .join("");
}

/* =========================================================
   初期化
========================================================= */

function initializeApp() {
  if (
    !Array.isArray(temples) ||
    temples.length === 0
  ) {
    console.error(
      "data.jsの寺院データを読み込めませんでした"
    );

    return;
  }

  renderHome();
  renderTempleList();
  renderJournal();
  renderFavorites();
}

document.addEventListener(
  "DOMContentLoaded",
  initializeApp
);
