/* 관리자 문서 페이지 전용 스크립트 (데모: localStorage 사용) */
(() => {
    const LS_KEY = "admin_docs_v1";
    const $ = s => document.querySelector(s);
    const $$ = s => Array.from(document.querySelectorAll(s));

    // 상태
    const state = {
        docs: [],
        page: 1,
        pageSize: 10,
        q: "",
        field: "title",
        onlyMine: false,
        me: "관리자A", // 데모용 현재 사용자
        editId: null,
        sel: new Set()
    };

    // 엘리먼트
    const els = {
        tbody: $("#tbody-list"),
        chkAll: $("#chk-all"),
        bulkDel: $("#btn-bulk-delete"),
        pFirst: $("#p-first"), pPrev: $("#p-prev"),
        pNext: $("#p-next"), pLast: $("#p-last"), pInfo: $("#p-info"),
        q: $("#filter-q"), field: $("#filter-field"), search: $("#btn-search"),
        me: $("#only-mine"), pageSize: $("#page-size"),
        btnNew: $("#btn-new"),
        dlgForm: $("#dlg-form"),
        form: $("#doc-form"),
        dlgTitle: $("#dlg-title"),
        btnCancel: $("#btn-cancel"),
        dlgConfirm: $("#dlg-confirm"),
    };

    // 더미 데이터 시드
    const seed = [
        { id: "DOC-1001", title: "보안 정책 개정", dept: "경영지원", author: "관리자A", status: "배포", date: "2025-10-02" },
        { id: "DOC-1002", title: "인사 가이드 v2", dept: "인사관리", author: "관리자B", status: "배포", date: "2025-10-05" },
        { id: "DOC-1003", title: "서버 점검 매뉴얼", dept: "개발", author: "관리자A", status: "임시", date: "2025-10-06" },
        { id: "DOC-1004", title: "디자인 표준", dept: "디자인", author: "관리자C", status: "폐기", date: "2025-09-28" },
    ];

    // 초기화
    function init() {
        try {
            const saved = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
            state.docs = Array.isArray(saved) && saved.length ? saved : seed;
            persist();
        } catch { state.docs = seed; persist(); }

        wire();
        render();
    }

    // 저장
    function persist() {
        localStorage.setItem(LS_KEY, JSON.stringify(state.docs));
    }

    // 필터링
    function getFiltered() {
        const q = (state.q || "").trim();
        let rows = state.docs.slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));

        if (state.onlyMine) rows = rows.filter(r => r.author === state.me);
        if (q) {
            rows = rows.filter(r => String(r[state.field] ?? "").includes(q));
        }
        return rows;
    }

    // 렌더
    function render() {
        const rows = getFiltered();
        const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
        if (state.page > totalPages) state.page = totalPages;

        const start = (state.page - 1) * state.pageSize;
        const pageRows = rows.slice(start, start + state.pageSize);

        els.tbody.innerHTML = pageRows.map(r => {
            const sel = state.sel.has(r.id) ? "checked" : "";
            const badge = r.status === "배포" ? "green" : (r.status === "임시" ? "yellow" : "gray");
            return `
        <tr data-id="${r.id}">
          <td><input type="checkbox" class="row-chk" ${sel}></td>
          <td>${r.id}</td>
          <td>${escapeHtml(r.title)}</td>
          <td>${escapeHtml(r.dept)}</td>
          <td>${escapeHtml(r.author)}</td>
          <td><span class="badge ${badge}">${r.status}</span></td>
          <td>${r.date || ""}</td>
          <td>
            <button class="btn link act-edit">수정</button>
            <button class="btn link act-copy">복제</button>
            <button class="btn link act-del">삭제</button>
          </td>
        </tr>`;
        }).join("");

        // 페이지 정보/버튼
        els.pInfo.textContent = `${state.page} / ${totalPages}`;
        setDisabled(els.pFirst, state.page === 1);
        setDisabled(els.pPrev, state.page === 1);
        setDisabled(els.pNext, state.page === totalPages);
        setDisabled(els.pLast, state.page === totalPages);

        // 선택 상태
        updateBulkUI();

        // 행 이벤트
        els.tbody.querySelectorAll(".row-chk").forEach((chk, i) => {
            const id = pageRows[i]?.id;
            chk.addEventListener("change", () => {
                if (!id) return;
                chk.checked ? state.sel.add(id) : state.sel.delete(id);
                updateBulkUI();
            });
        });
        els.tbody.querySelectorAll(".act-edit").forEach((b, i) => b.onclick = () => openEdit(pageRows[i]));
        els.tbody.querySelectorAll(".act-copy").forEach((b, i) => b.onclick = () => copyDoc(pageRows[i]));
        els.tbody.querySelectorAll(".act-del").forEach((b, i) => b.onclick = () => confirmDelete([pageRows[i].id]));
    }

    function updateBulkUI() {
        els.chkAll.checked = false;
        els.bulkDel.disabled = state.sel.size === 0;
    }

    // 유틸
    const setDisabled = (el, on) => el.toggleAttribute("disabled", on);
    const escapeHtml = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

    // 이벤트 묶기
    function wire() {
        // 검색
        els.search.addEventListener("click", () => { state.q = els.q.value; state.field = els.field.value; state.page = 1; render(); });
        els.q.addEventListener("keydown", e => { if (e.key === "Enter") els.search.click(); });

        // 내 문서만
        els.me.addEventListener("change", () => { state.onlyMine = els.me.checked; state.page = 1; render(); });

        // 페이지 크기
        els.pageSize.addEventListener("change", () => { state.pageSize = +els.pageSize.value; state.page = 1; render(); });

        // 페이징
        els.pFirst.onclick = () => { state.page = 1; render(); };
        els.pPrev.onclick = () => { state.page = Math.max(1, state.page - 1); render(); };
        els.pNext.onclick = () => { state.page = state.page + 1; render(); };
        els.pLast.onclick = () => { const total = Math.max(1, Math.ceil(getFiltered().length / state.pageSize)); state.page = total; render(); };

        // 전체 체크
        els.chkAll.addEventListener("change", () => {
            const rows = getFiltered();
            const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
            const start = (state.page - 1) * state.pageSize;
            const pageRows = rows.slice(start, start + state.pageSize);
            pageRows.forEach(r => els.chkAll.checked ? state.sel.add(r.id) : state.sel.delete(r.id));
            render();
        });

        // 새 문서
        els.btnNew.onclick = () => openCreate();

        // 일괄 삭제
        els.bulkDel.onclick = () => confirmDelete([...state.sel]);

        // 폼 저장/취소
        els.btnCancel.onclick = () => els.dlgForm.close();
        els.form.addEventListener("submit", onSave);
    }

    // 폼 열기/저장
    function openCreate() {
        state.editId = null;
        els.form.reset();
        els.dlgTitle.textContent = "새 문서";
        els.dlgForm.showModal();
    }

    function openEdit(row) {
        state.editId = row.id;
        els.dlgTitle.textContent = `문서 수정 (${row.id})`;
        els.form.title.value = row.title;
        els.form.dept.value = row.dept;
        els.form.author.value = row.author;
        els.form.status.value = row.status;
        els.form.content.value = row.content || "";
        els.dlgForm.showModal();
    }

    function onSave(e) {
        e.preventDefault();
        const f = els.form;
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const today = `${yyyy}-${mm}-${dd}`;

        if (state.editId) {
            // update
            const idx = state.docs.findIndex(x => x.id === state.editId);
            if (idx >= 0) {
                state.docs[idx] = {
                    ...state.docs[idx],
                    title: f.title.value.trim(),
                    dept: f.dept.value.trim(),
                    author: f.author.value.trim(),
                    status: f.status.value,
                    content: f.content.value.trim(),
                };
            }
        } else {
            // create
            const newId = "DOC-" + String(Math.max(1000, ...state.docs.map(d => +String(d.id || "").replace(/\D/g, "") || 0)) + 1);
            state.docs.unshift({
                id: newId,
                title: f.title.value.trim(),
                dept: f.dept.value.trim(),
                author: f.author.value.trim() || state.me,
                status: f.status.value,
                content: f.content.value.trim(),
                date: today,
            });
            state.page = 1;
        }
        persist();
        els.dlgForm.close();
        render();
    }

    // 복제
    function copyDoc(row) {
        const now = Date.now();
        const clone = { ...row, id: row.id + "-C" + (now % 1000), date: row.date };
        state.docs.unshift(clone);
        persist();
        state.page = 1;
        render();
    }

    // 삭제
    function confirmDelete(ids) {
        if (!ids?.length) return;
        const ok = () => {
            state.docs = state.docs.filter(d => !ids.includes(d.id));
            ids.forEach(id => state.sel.delete(id));
            persist();
            render();
        };
        // dialog 확인
        els.dlgConfirm.showModal();
        els.dlgConfirm.addEventListener("close", function onClose() {
            els.dlgConfirm.removeEventListener("close", onClose);
            if (els.dlgConfirm.returnValue === "ok") ok();
        });
    }

    // 시작
    init();
})();

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-new')?.addEventListener('click', () => {
        location.href = '../보고서/Report.html'; // 경로만 맞추면 끝
    });
});

