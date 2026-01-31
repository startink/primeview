/* PrimeView - Semester Project (Front-end only)
   - Theme saved
   - Demo login saved
   - Movies DB saved (admin can edit)
   - Browse: search/filter/details modal/my list
   - My List page
   - Profile page
   - Admin: add/edit/delete (admin role)
*/

const KEY_THEME = "pv_theme";
const KEY_USER = "pv_user";
const KEY_DB = "pv_titles_db";
const KEY_MYLIST = "pv_mylist";

// ---------- Helpers ----------
function $(id){ return document.getElementById(id); }
function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

// ---------- Theme ----------
function loadTheme(){ return localStorage.getItem(KEY_THEME) || "dark"; }
function applyTheme(){
  document.body.classList.toggle("light", loadTheme() === "light");
}
function toggleTheme(){
  const isLight = !document.body.classList.contains("light");
  document.body.classList.toggle("light", isLight);
  localStorage.setItem(KEY_THEME, isLight ? "light" : "dark");
}

// ---------- Auth ----------
function setUser(user){ localStorage.setItem(KEY_USER, JSON.stringify(user)); }
function getUser(){
  try { return JSON.parse(localStorage.getItem(KEY_USER) || "null"); }
  catch { return null; }
}
function logout(){
  localStorage.removeItem(KEY_USER);
  window.location.href = "index.html";
}

// ---------- Database ----------
function getTitles(){
  try {
    const raw = localStorage.getItem(KEY_DB);
    if (!raw) return [...PV_DEFAULT_TITLES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...PV_DEFAULT_TITLES];
  } catch {
    return [...PV_DEFAULT_TITLES];
  }
}
function saveTitles(titles){
  localStorage.setItem(KEY_DB, JSON.stringify(titles));
}
function ensureDbInitialized(){
  const raw = localStorage.getItem(KEY_DB);
  if (!raw) saveTitles([...PV_DEFAULT_TITLES]);
}
function removeFromMyListIfDeleted(deletedId){
  const ids = getMyListIds().filter(id => id !== deletedId);
  setMyListIds(ids);
}

// ---------- My List ----------
function getMyListIds(){
  try { return JSON.parse(localStorage.getItem(KEY_MYLIST) || "[]"); }
  catch { return []; }
}
function setMyListIds(ids){
  localStorage.setItem(KEY_MYLIST, JSON.stringify(ids));
}
function isInMyList(id){ return getMyListIds().includes(id); }
function toggleMyList(id){
  const ids = getMyListIds();
  const idx = ids.indexOf(id);
  if (idx === -1) ids.push(id);
  else ids.splice(idx, 1);
  setMyListIds(ids);
}

// ---------- Navbar ----------
function updateAuthLinks(){
  const user = getUser();
  const loginLink = document.querySelector("#loginLink");
  const logoutLink = document.querySelector("#logoutLink");

  if (loginLink) loginLink.classList.toggle("hidden", !!user);
  if (logoutLink) logoutLink.classList.toggle("hidden", !user);

  if (logoutLink){
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      logout();
    });
  }
}

// ---------- Login Page ----------
function initLoginPage(){
  const form = $("loginForm");
  if (!form) return;

  const demoBtn = $("demoBtn");
  const email = $("email");
  const password = $("password");
  const role = $("role");

  demoBtn?.addEventListener("click", () => {
    if (role.value === "admin"){
      email.value = "admin@primeview.com";
      password.value = "admin1234";
    } else {
      email.value = "demo@primeview.com";
      password.value = "demo1234";
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = {
      email: email.value.trim(),
      name: (email.value.trim().split("@")[0] || "User").replace(/[^a-zA-Z0-9_]/g, ""),
      role: role.value,
      joined: new Date().toISOString().slice(0,10)
    };
    setUser(user);
    window.location.href = "browse.html";
  });
}

// ---------- Home Page ----------
function initHomePage(){
  const homeLoginBtn = $("homeLoginBtn");
  if (!homeLoginBtn) return;
  const user = getUser();
  homeLoginBtn.classList.toggle("hidden", !!user);
}

// ---------- Browse Page ----------
let currentGenre = "All";
let currentQuery = "";
let selected = null;

function metaText(t){
  const dur = (t.type === "Series") ? `${t.mins} min/ep` : `${t.mins} min`;
  return `${t.type} • ${t.year} • ${dur} • ${t.genre} • ⭐ ${Number(t.rating).toFixed(1)}`;
}
function pickFeatured(titles){
  const sorted = [...titles].sort((a,b) => Number(b.rating) - Number(a.rating));
  return sorted[0];
}

function renderProfileBox(){
  const box = $("profileBox");
  if (!box) return;

  const user = getUser();
  if (!user){
    box.innerHTML = `<span class="muted">Not logged in</span> <a class="btn" href="login.html">Login</a>`;
    return;
  }
  box.innerHTML = `
    <span>Signed in as <b>${escapeHtml(user.name)}</b></span>
    <span class="muted">(${escapeHtml(user.email)})</span>
    <span class="muted">Role: <b>${escapeHtml(user.role)}</b></span>
  `;
}

function renderGenreChips(){
  const wrap = $("genreChips");
  if (!wrap) return;

  wrap.innerHTML = PV_GENRES.map(g => `
    <span class="chip ${g === currentGenre ? "active" : ""}" data-genre="${g}">${g}</span>
  `).join("");

  wrap.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    currentGenre = chip.dataset.genre;
    renderGenreChips();
    renderBrowseGrid();
  });
}

function applyFilters(titles){
  let out = [...titles];

  // Genre filter
  if (currentGenre === "My List"){
    const ids = getMyListIds();
    out = out.filter(t => ids.includes(t.id));
  } else if (currentGenre !== "All"){
    out = out.filter(t => t.genre === currentGenre);
  }

  // Search
  const q = currentQuery.trim().toLowerCase();
  if (q){
    out = out.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q) ||
      t.type.toLowerCase().includes(q) ||
      (Array.isArray(t.tags) ? t.tags.join(" ").toLowerCase() : "").includes(q)
    );
  }

  return out;
}

function renderHero(title){
  selected = title;
  const heroTitle = $("heroTitle");
  const heroDesc = $("heroDesc");
  const heroMeta = $("heroMeta");
  const addHeroBtn = $("addHeroBtn");
  if (!heroTitle) return;

  heroTitle.textContent = title.title;
  heroDesc.textContent = title.desc;
  heroMeta.innerHTML = `
    <span>${title.type}</span>
    <span>${title.year}</span>
    <span>${title.genre}</span>
    <span>⭐ ${Number(title.rating).toFixed(1)}</span>
  `;
  addHeroBtn.textContent = isInMyList(title.id) ? "✓ In My List" : "+ My List";
}

function cardTemplate(t){
  const shortDesc = t.desc.length > 70 ? t.desc.slice(0,70) + "..." : t.desc;
  const listLabel = isInMyList(t.id) ? "✓" : "+";
  return `
    <div class="card" data-id="${t.id}">
      <div class="poster">
        <div class="rating">⭐ ${Number(t.rating).toFixed(1)}</div>
        <div class="pill">${escapeHtml(t.genre)}</div>
      </div>

      <div class="card-body">
        <div class="title">${escapeHtml(t.title)}</div>
        <div class="desc">${escapeHtml(shortDesc)}</div>

        <div class="card-actions">
          <div class="small">${escapeHtml(t.type)} • ${escapeHtml(t.year)}</div>
          <button class="icon-btn" data-add="${t.id}" type="button">${listLabel} List</button>
        </div>
      </div>
    </div>
  `;
}

function renderBrowseGrid(){
  const grid = $("grid");
  const sectionTitle = $("sectionTitle");
  const sectionHint = $("sectionHint");
  if (!grid) return;

  const titles = getTitles();
  const filtered = applyFilters(titles);

  if (currentGenre === "My List"){
    sectionTitle.textContent = "My List";
    sectionHint.textContent = "Saved items in localStorage.";
  } else if (currentQuery){
    sectionTitle.textContent = "Search Results";
    sectionHint.textContent = `Results for "${currentQuery}"`;
  } else if (currentGenre === "All"){
    sectionTitle.textContent = "Trending";
    sectionHint.textContent = "Browse and click a card for details.";
  } else {
    sectionTitle.textContent = currentGenre;
    sectionHint.textContent = "Browse and click a card for details.";
  }

  if (filtered.length === 0){
    grid.innerHTML = `
      <div style="grid-column:1/-1; padding:18px; border:1px dashed rgba(255,255,255,.15); border-radius:18px; color:rgba(169,180,204,.9);">
        No items found. Try a different search or filter.
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(cardTemplate).join("");
}

function openModal(t){
  selected = t;
  $("modalTitle").textContent = t.title;
  $("modalMeta").textContent = metaText(t);
  $("modalDesc").textContent = t.desc;
  $("modalCast").textContent = t.cast;

  $("modalChips").innerHTML = (t.tags || []).map(x => `<span class="chip">${escapeHtml(x)}</span>`).join("");

  const btn = $("modalListBtn");
  btn.textContent = isInMyList(t.id) ? "✓ In My List" : "+ My List";

  $("modal").classList.remove("hidden");
}
function closeModal(){
  $("modal").classList.add("hidden");
}

function wireBrowseEvents(){
  const titles = getTitles();
  const featured = pickFeatured(titles);
  renderHero(featured);

  const searchInput = $("searchInput");
  const clearBtn = $("clearBtn");
  const grid = $("grid");

  const playBtn = $("playBtn");
  const detailsBtn = $("detailsBtn");
  const addHeroBtn = $("addHeroBtn");

  const modalBackdrop = $("modalBackdrop");
  const modalClose = $("modalClose");
  const modalPlay = $("modalPlay");
  const modalListBtn = $("modalListBtn");

  searchInput?.addEventListener("input", (e) => {
    currentQuery = e.target.value;
    renderBrowseGrid();
  });

  clearBtn?.addEventListener("click", () => {
    searchInput.value = "";
    currentQuery = "";
    renderBrowseGrid();
  });

  grid?.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add]");
    if (addBtn){
      const id = Number(addBtn.dataset.add);
      toggleMyList(id);
      renderBrowseGrid();
      // refresh hero button state
      const ft = pickFeatured(getTitles());
      renderHero(ft);
      return;
    }

    const card = e.target.closest(".card");
    if (!card) return;

    const id = Number(card.dataset.id);
    const t = getTitles().find(x => x.id === id);
    if (t) openModal(t);
  });

  playBtn?.addEventListener("click", () => alert(`Playing "${selected?.title || "title"}" (demo only).`));
  detailsBtn?.addEventListener("click", () => { if (selected) openModal(selected); });

  addHeroBtn?.addEventListener("click", () => {
    if (!selected) return;
    toggleMyList(selected.id);
    addHeroBtn.textContent = isInMyList(selected.id) ? "✓ In My List" : "+ My List";
    renderBrowseGrid();
  });

  modalBackdrop?.addEventListener("click", closeModal);
  modalClose?.addEventListener("click", closeModal);

  modalPlay?.addEventListener("click", () => alert(`Playing "${selected?.title || "title"}" (demo only).`));
  modalListBtn?.addEventListener("click", () => {
    if (!selected) return;
    toggleMyList(selected.id);
    modalListBtn.textContent = isInMyList(selected.id) ? "✓ In My List" : "+ My List";
    renderBrowseGrid();
    const ft = pickFeatured(getTitles());
    renderHero(ft);
  });

  document.addEventListener("keydown", (e) => {
    const modal = $("modal");
    if (e.key === "Escape" && modal && !modal.classList.contains("hidden")) closeModal();
  });
}

function initBrowsePage(){
  if (!$("grid")) return;
  ensureDbInitialized();
  renderProfileBox();
  renderGenreChips();
  renderBrowseGrid();
  wireBrowseEvents();
}

// ---------- My List Page ----------
function renderMyListPage(){
  const wrap = $("mylistGrid");
  if (!wrap) return;

  const titles = getTitles();
  const ids = getMyListIds();
  const listTitles = titles.filter(t => ids.includes(t.id));

  if (listTitles.length === 0){
    wrap.innerHTML = `
      <div style="grid-column:1/-1; padding:18px; border:1px dashed rgba(255,255,255,.15); border-radius:18px; color:rgba(169,180,204,.9);">
        Your My List is empty. Go to Browse and add some titles.
      </div>
    `;
    return;
  }

  wrap.innerHTML = listTitles.map(t => `
    <div class="card" data-id="${t.id}">
      <div class="poster">
        <div class="rating">⭐ ${Number(t.rating).toFixed(1)}</div>
        <div class="pill">${escapeHtml(t.genre)}</div>
      </div>
      <div class="card-body">
        <div class="title">${escapeHtml(t.title)}</div>
        <div class="desc">${escapeHtml(t.desc.length > 70 ? t.desc.slice(0,70) + "..." : t.desc)}</div>
        <div class="card-actions">
          <div class="small">${escapeHtml(t.type)} • ${escapeHtml(t.year)}</div>
          <button class="icon-btn" data-remove="${t.id}" type="button">Remove</button>
        </div>
      </div>
    </div>
  `).join("");

  wrap.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-remove]");
    if (!rm) return;
    const id = Number(rm.dataset.remove);
    // remove from list
    const ids2 = getMyListIds().filter(x => x !== id);
    setMyListIds(ids2);
    renderMyListPage();
  });
}

// ---------- Profile Page ----------
function initProfilePage(){
  if (!$("pEmail")) return;
  const user = getUser();
  if (!user){
    $("pName").textContent = "Not logged in";
    $("pEmail").textContent = "—";
    $("pRole").textContent = "—";
    $("pJoined").textContent = "—";
    return;
  }
  $("pName").textContent = user.name;
  $("pEmail").textContent = user.email;
  $("pRole").textContent = user.role;
  $("pJoined").textContent = user.joined;
}

// ---------- Admin Page ----------
function isAdmin(){
  const user = getUser();
  return user && user.role === "admin";
}
function renderAdminTable(){
  const tbody = $("adminTbody");
  if (!tbody) return;

  const titles = getTitles().sort((a,b) => String(a.title).localeCompare(String(b.title)));
  tbody.innerHTML = titles.map(t => `
    <tr>
      <td>${escapeHtml(t.title)}</td>
      <td>${escapeHtml(t.type)}</td>
      <td>${escapeHtml(t.genre)}</td>
      <td>${escapeHtml(t.year)}</td>
      <td>${Number(t.rating).toFixed(1)}</td>
      <td class="act">
        <button class="mini" data-edit="${t.id}" type="button">Edit</button>
        <button class="mini danger" data-del="${t.id}" type="button">Delete</button>
      </td>
    </tr>
  `).join("");
}

function fillAdminForm(t){
  $("mTitle").value = t.title;
  $("mType").value = t.type;
  $("mGenre").value = t.genre;
  $("mYear").value = t.year;
  $("mMins").value = t.mins;
  $("mRating").value = t.rating;
  $("mCast").value = t.cast;
  $("mTags").value = (t.tags || []).join(", ");
  $("mDesc").value = t.desc;
  $("editId").value = t.id;

  $("adminFormTitle").textContent = "Edit Title";
  $("cancelEditBtn").classList.remove("hidden");
}

function resetAdminForm(){
  $("adminForm").reset();
  $("editId").value = "";
  $("adminFormTitle").textContent = "Add New Title";
  $("cancelEditBtn").classList.add("hidden");
}

function initAdminPage(){
  if (!$("adminGuard")) return;

  ensureDbInitialized();

  const guard = $("adminGuard");
  const area = $("adminArea");

  if (!isAdmin()){
    guard.classList.remove("hidden");
    area.classList.add("hidden");
    return;
  }

  guard.classList.add("hidden");
  area.classList.remove("hidden");

  renderAdminTable();

  // table actions
  $("adminTable").addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn = e.target.closest("[data-del]");

    if (editBtn){
      const id = Number(editBtn.dataset.edit);
      const t = getTitles().find(x => x.id === id);
      if (t) fillAdminForm(t);
      return;
    }

    if (delBtn){
      const id = Number(delBtn.dataset.del);
      const titles = getTitles();
      const t = titles.find(x => x.id === id);
      if (!t) return;

      const ok = confirm(`Delete "${t.title}"? This will also remove it from My List.`);
      if (!ok) return;

      const updated = titles.filter(x => x.id !== id);
      saveTitles(updated);
      removeFromMyListIfDeleted(id);
      renderAdminTable();
      resetAdminForm();
    }
  });

  // add/edit submit
  $("adminForm").addEventListener("submit", (e) => {
    e.preventDefault();

    const titles = getTitles();
    const editId = $("editId").value ? Number($("editId").value) : null;

    const newObj = {
      id: editId ?? Date.now(),
      title: $("mTitle").value.trim(),
      type: $("mType").value,
      genre: $("mGenre").value,
      year: Number($("mYear").value),
      mins: Number($("mMins").value),
      rating: Number($("mRating").value),
      cast: $("mCast").value.trim(),
      tags: $("mTags").value.split(",").map(x => x.trim()).filter(Boolean),
      desc: $("mDesc").value.trim()
    };

    if (!newObj.title || !newObj.desc || !newObj.cast || newObj.tags.length === 0){
      alert("Please fill all fields properly.");
      return;
    }

    let updated;
    if (editId){
      updated = titles.map(t => (t.id === editId ? newObj : t));
    } else {
      updated = [...titles, newObj];
    }

    saveTitles(updated);
    renderAdminTable();
    resetAdminForm();
    alert(editId ? "Updated successfully!" : "Added successfully!");
  });

  $("cancelEditBtn").addEventListener("click", () => resetAdminForm());
}

// ---------- Global Init ----------
(function init(){
  applyTheme();

  // Theme button exists on most pages
  const themeBtn = $("themeBtn");
  themeBtn?.addEventListener("click", toggleTheme);

  updateAuthLinks();
  initLoginPage();
  initHomePage();
  initBrowsePage();
  renderMyListPage();
  initProfilePage();
  initAdminPage();
})();
