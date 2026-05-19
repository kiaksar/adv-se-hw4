
/** @type {string} Same-origin API base (empty = current host) */
const API_BASE = "";

const els = {
  loading: document.getElementById("loading"),
  courseList: document.getElementById("course-list"),
  errorBanner: document.getElementById("error-banner"),
  statusPill: document.getElementById("status-pill"),
};

/** @param {string} message */
function showError(message) {
  els.errorBanner.textContent = message;
  els.errorBanner.classList.remove("hidden");
}

function hideError() {
  els.errorBanner.classList.add("hidden");
  els.errorBanner.textContent = "";
}

/** @param {'ok'|'loading'|'error'} state */
function setConnectionStatus(state) {
  const dot = '<span class="h-2 w-2 rounded-full" aria-hidden="true"></span>';
  if (state === "ok") {
    els.statusPill.innerHTML = `${dot.replace(
      "rounded-full",
      "rounded-full bg-emerald-500",
    )}<span>متصل به سرور</span>`;
    els.statusPill.className =
      "inline-flex items-center gap-1.5 rounded-full border border-emerald-800 bg-emerald-950/80 px-3 py-1 font-medium text-emerald-300 shadow-sm shadow-black/20";
  } else if (state === "error") {
    els.statusPill.innerHTML = `${dot.replace(
      "rounded-full",
      "rounded-full bg-red-500",
    )}<span>خطا در اتصال</span>`;
    els.statusPill.className =
      "inline-flex items-center gap-1.5 rounded-full border border-red-900 bg-red-950/80 px-3 py-1 font-medium text-red-300 shadow-sm shadow-black/20";
  } else {
    els.statusPill.innerHTML = `${dot.replace(
      "rounded-full",
      "rounded-full animate-pulse bg-amber-400",
    )}<span>در حال اتصال…</span>`;
    els.statusPill.className =
      "inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 font-medium text-slate-300 shadow-sm shadow-black/20";
  }
}

/** @param {string} path */
async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * @param {string} path
 * @param {object} body
 */
async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      if (j.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json();
}

const courseCache = new Map();

/**
 * @param {number} courseId
 */
async function loadCourseDetail(courseId) {
  if (courseCache.has(courseId)) return courseCache.get(courseId);
  const data = await apiGet(`/api/courses/${courseId}`);
  courseCache.set(courseId, data);
  return data;
}

/**
 * @param {object} summary
 * @param {number} summary.id
 * @param {string} summary.title
 * @param {string} summary.professor
 * @param {number} summary.units
 * @param {string} summary.description
 * @param {number} summary.comment_count
 */
function renderCourseCard(summary) {
  const article = document.createElement("article");
  article.className =
    "overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-lg shadow-black/30 ring-1 ring-slate-800";
  article.dataset.courseId = String(summary.id);

  article.innerHTML = `
    <div class="border-b border-slate-800 bg-gradient-to-l from-slate-900 to-slate-800/80 px-5 py-5 sm:px-6">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 class="text-xl font-semibold text-slate-50">${escapeHtml(summary.title)}</h2>
          <p class="mt-1 text-sm text-slate-400">
            <span class="font-medium text-slate-200">${escapeHtml(summary.professor)}</span>
            <span class="mx-2 text-slate-600">·</span>
            <span>${summary.units} واحد</span>
          </p>
        </div>
        <span
          data-comment-badge
          class="inline-flex w-fit items-center rounded-full bg-sky-950 px-3 py-1 text-xs font-semibold text-sky-300 ring-1 ring-sky-800"
        >
          ${summary.comment_count} نظر
        </span>
      </div>
      <p class="mt-4 text-sm leading-relaxed text-slate-400">${escapeHtml(summary.description)}</p>
    </div>

    <div class="px-5 py-5 sm:px-6">
      <div class="comments-section" data-loaded="false">
        <div class="flex items-center justify-between gap-3">
          <h3 class="text-base font-semibold text-slate-100">بخش نظرات</h3>
          <button
            type="button"
            class="toggle-comments rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 shadow-sm transition hover:border-sky-700 hover:bg-sky-950 hover:text-sky-300"
          >
            بارگذاری نظرات
          </button>
        </div>

        <div class="comments-body mt-4 hidden space-y-4">
          <div class="comments-list space-y-3 text-sm text-slate-300"></div>
          <div class="rounded-xl border border-slate-700 bg-slate-800/60 p-4">
            <p class="mb-3 text-sm font-medium text-slate-200">ثبت نظر جدید</p>
            <form class="comment-form flex flex-col gap-3">
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400" for="name-${summary.id}">نام</label>
                <input
                  id="name-${summary.id}"
                  name="author_name"
                  type="text"
                  required
                  maxlength="200"
                  class="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 shadow-inner outline-none ring-sky-500/40 focus:ring-2"
                  placeholder="مثلاً: علی رضایی"
                />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-slate-400" for="text-${summary.id}">متن نظر</label>
                <textarea
                  id="text-${summary.id}"
                  name="content"
                  required
                  maxlength="4000"
                  rows="3"
                  class="w-full resize-y rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 shadow-inner outline-none ring-sky-500/40 focus:ring-2"
                  placeholder="نظر خود را دربارهٔ این درس بنویسید…"
                ></textarea>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="submit"
                  class="inline-flex items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  ارسال نظر
                </button>
                <span class="form-status text-xs text-slate-500"></span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  const toggleBtn = article.querySelector(".toggle-comments");
  const section = article.querySelector(".comments-section");
  const body = article.querySelector(".comments-body");
  const listEl = article.querySelector(".comments-list");
  const form = article.querySelector(".comment-form");
  const formStatus = article.querySelector(".form-status");

  toggleBtn.addEventListener("click", async () => {
    hideError();
    try {
      toggleBtn.disabled = true;
      toggleBtn.textContent = "در حال بارگذاری…";
      const detail = await loadCourseDetail(summary.id);
      section.dataset.loaded = "true";
      body.classList.remove("hidden");
      renderCommentsList(listEl, detail.comments);
      toggleBtn.textContent = "به‌روزرسانی نظرات";
      updateCommentBadge(article, detail.comments.length);
      setConnectionStatus("ok");
    } catch (e) {
      showError(e instanceof Error ? e.message : "خطای ناشناخته");
      setConnectionStatus("error");
      toggleBtn.textContent = "تلاش مجدد";
    } finally {
      toggleBtn.disabled = false;
    }
  });

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const author_name = String(fd.get("author_name") || "").trim();
    const content = String(fd.get("content") || "").trim();
    if (!author_name || !content) {
      formStatus.textContent = "لطفاً نام و متن را کامل کنید.";
      return;
    }
    formStatus.textContent = "";
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    hideError();
    try {
      const created = await apiPost(`/api/courses/${summary.id}/comments`, { author_name, content });
      body.classList.remove("hidden");
      section.dataset.loaded = "true";
      toggleBtn.textContent = "به‌روزرسانی نظرات";

      const detail = courseCache.get(summary.id);
      if (detail) {
        detail.comments.push(created);
        detail.comment_count = detail.comments.length;
        renderCommentsList(listEl, detail.comments);
        updateCommentBadge(article, detail.comments.length);
      } else {
        const fresh = await loadCourseDetail(summary.id);
        renderCommentsList(listEl, fresh.comments);
        updateCommentBadge(article, fresh.comments.length);
      }
      form.reset();
      formStatus.textContent = "نظر شما ثبت شد.";
      setConnectionStatus("ok");
    } catch (e) {
      formStatus.textContent = e instanceof Error ? e.message : "خطا در ارسال";
      setConnectionStatus("error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  return article;
}

/**
 * @param {HTMLElement} container
 * @param {Array<{id:number;author_name:string;content:string;created_at:string}>} comments
 */
function renderCommentsList(container, comments) {
  if (!comments.length) {
    container.innerHTML =
      '<p class="rounded-lg border border-dashed border-slate-700 bg-slate-800/50 px-3 py-4 text-center text-slate-500">هنوز نظری ثبت نشده است.</p>';
    return;
  }
  const sorted = [...comments].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );
  container.innerHTML = sorted
    .map(
      (c) => `
      <div class="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-3 shadow-sm shadow-black/20">
        <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
          <span class="font-semibold text-slate-200">${escapeHtml(c.author_name)}</span>
          <time datetime="${escapeHtml(c.created_at)}">${formatDate(c.created_at)}</time>
        </div>
        <p class="comment-content mt-2 text-sm leading-relaxed text-slate-300">${escapeHtml(c.content)}</p>
      </div>
    `,
    )
    .join("");
}

/**
 * @param {HTMLElement} article
 * @param {number} count
 */
function updateCommentBadge(article, count) {
  const badge = article.querySelector("[data-comment-badge]");
  if (!badge) return;
  badge.textContent = `${count} نظر`;
}

/** @param {string} raw */
function escapeHtml(raw) {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** @param {string} iso */
function formatDate(iso) {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d);
  } catch {
    return iso;
  }
}

async function bootstrap() {
  setConnectionStatus("loading");
  hideError();
  try {
    /** @type {Array<{id:number;title:string;professor:string;units:number;description:string;comment_count:number}>} */
    const courses = await apiGet("/api/courses");
    els.loading.classList.add("hidden");
    els.courseList.classList.remove("hidden");
    els.courseList.replaceChildren(...courses.map(renderCourseCard));
    setConnectionStatus("ok");
  } catch (e) {
    els.loading.classList.add("hidden");
    showError(
      e instanceof Error
        ? e.message
        : "اتصال به API برقرار نشد. آیا سرویس‌ها با docker compose بالا آمده‌اند؟",
    );
    setConnectionStatus("error");
  }
}

bootstrap();
