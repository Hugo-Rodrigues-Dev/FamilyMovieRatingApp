const $ = (q) => document.querySelector(q),
  main = $("main"),
  modal = $("dialog"),
  search = $("input");
if (location.hash) {
  localStorage.keyClap = location.hash.slice(1);
  history.replaceState(null, "", "/");
}
const key = localStorage.keyClap;
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pic = (f, b = false) =>
  "https://images.metahub.space/" +
  (b ? "background/large" : "poster/medium") +
  "/" +
  f.id +
  "/img";
const list = [
  ["1160419", "Dune", 2021, "Science-fiction", "2 h 35"],
  ["6751668", "Parasite", 2019, "Thriller", "2 h 12"],
  ["3783958", "La La Land", 2016, "Musical", "2 h 08"],
  ["0245429", "Le Voyage de Chihiro", 2001, "Animation", "2 h 05"],
  ["15398776", "Oppenheimer", 2023, "Drame", "3 h"],
  [
    "9362722",
    "Spider-Man : Across the Spider-Verse",
    2023,
    "Animation",
    "2 h 20",
  ],
  ["7286456", "Joker", 2019],
  ["0110912", "Pulp Fiction", 1994],
  ["1375666", "Inception", 2010],
  ["0816692", "Interstellar", 2014, "Science-fiction", "2 h 49"],
].map(([id, name, releaseInfo, genre, time]) => ({
  id: "tt" + id,
  name,
  releaseInfo,
  genre,
  time,
}));
const slides = [list.at(-1), list[0], list[2]];
let slide = 0,
  page = 0,
  films = [],
  profiles = [],
  person,
  results = [],
  timer,
  seq = 0,
  filter = 0;
function warn(t) {
  const a = $("[role=alert]");
  (modal.open ? modal : document.body).append(a);
  a.textContent = t;
  setTimeout(() => (a.textContent = ""), 4500);
}
async function api(path, body) {
  const r = await fetch("/" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + key },
    body: JSON.stringify(body),
  });
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Ouvre le lien privé affiché sur le PC."
        : "Connexion impossible. Réessaie dans un instant.",
    );
  return r.json();
}
window.onunhandledrejection = (e) => warn(e.reason.message);
function show(html) {
  document.body.append($("[role=alert]"));
  modal.innerHTML =
    '<button class="close" aria-label="Fermer">×</button>' + html;
  $(".close").onclick = () => modal.close();
  modal.onclose = () => document.body.append($("[role=alert]"));
  modal.showModal();
}
async function choose(p, after) {
  localStorage.profile = p.id;
  person = p;
  $("#user").textContent = p.name;
  modal.close();
  await refresh();
  if (after) after();
}
async function refresh() {
  const p = person;
  const data = await api("films?profile=" + p.id);
  if (person === p) {
    films = data;
    render();
  }
}
async function picker(after) {
  profiles = await api("profiles");
  show(
    "<h2>Qui regarde ?</h2>" +
      profiles
        .map((p) => '<button class="profile">' + esc(p.name) + "</button>")
        .join("") +
      '<form><input required maxlength="30" placeholder="Nouveau prénom"><button class="primary">Créer mon profil</button></form>',
  );
  modal
    .querySelectorAll(".profile")
    .forEach((el, i) => (el.onclick = () => choose(profiles[i], after)));
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const p = await api("profiles", { name: $("form input").value });
    if (p) await choose(p, after);
    else warn("Prénom vide ou déjà utilisé.");
  };
}
$("#user").onclick = () => picker();
function render() {
  $("nav").innerHTML = ["Accueil", "À voir", "Mon cinéma"]
    .map(
      (n, i) =>
        '<button class="' +
        (page === i && !search.value ? "active" : "") +
        '">' +
        n +
        "</button>",
    )
    .join("");
  $("nav")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          seq++;
          clearTimeout(timer);
          search.value = "";
          page = i;
          filter = 0;
          render();
          if (i && !person) picker();
        }),
    );
  main.innerHTML = "";
  if (search.value.trim())
    return row("Résultats", results, "Aucun film trouvé.");
  if (!page) {
    const f = slides[slide],
      later = films.find((x) => x.id === f.id)?.later;
    main.innerHTML = `<section style="background-image:linear-gradient(90deg,#090c11ed,transparent 85%),linear-gradient(0deg,#090c1180,transparent 70%),url(${pic(f, true)})">
 <small>✦ &nbsp; À LA UNE</small><h1>${f.name}</h1><div>${f.releaseInfo}　·　${f.genre}　·　${f.time}</div>
 <aside><button class="primary">☆　Noter le film</button><button>${later ? "✓　Dans ma liste" : "＋　À voir"}</button></aside>
 <footer>${slides.map((_, i) => '<button aria-label="Sélection ' + (i + 1) + '" class="' + (i === slide ? "current" : "") + '"></button>').join("")}</footer></section>`;
    $("aside").firstElementChild.onclick = () => detail(f);
    $("aside").lastElementChild.onclick = () => toggle(f);
    $("footer")
      .querySelectorAll("button")
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            slide = i;
            render();
          }),
      );
    row("À découvrir", list, "", true);
  } else if (page === 1)
    row(
      "À voir",
      films.filter((f) => f.later),
      "Ajoute un film depuis sa fiche pour le retrouver ici.",
    );
  else {
    const seen = films.filter((f) => f.seen).sort((a, b) => b.seen - a.seen);
    const top = seen
      .filter((f) => f.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    if (top.length) row("Mon top 3", top);
    main.insertAdjacentHTML(
      "beforeend",
      '<aside><button class="' +
        (!filter ? "primary" : "") +
        '">Historique · ' +
        seen.length +
        '</button><button class="' +
        (filter ? "primary" : "") +
        '">♥ Recommandés</button></aside>',
    );
    $("aside")
      .querySelectorAll("button")
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            filter = i;
            render();
          }),
      );
    row(
      "",
      filter ? films.filter((f) => f.like) : seen,
      "Aucun film ici pour le moment.",
    );
  }
}
function row(title, items, empty, scroll = false) {
  const block = document.createElement("article");
  block.innerHTML = `<h2>${title}${scroll ? '<span><button aria-label="Précédent">‹</button><button aria-label="Suivant">›</button></span>' : ""}</h2><div class="grid ${scroll ? "strip" : ""}"></div>`;
  main.append(block);
  const grid = block.lastElementChild;
  block
    .querySelectorAll("span button")
    .forEach(
      (b, i) =>
        (b.onclick = () =>
          grid.scrollBy({
            left: (i ? 1 : -1) * grid.clientWidth * 0.8,
            behavior: "smooth",
          })),
    );
  if (!items.length) grid.textContent = empty;
  items.forEach((item) => {
    const f = films.find((x) => x.id === item.id) || item;
    const card = document.createElement("button");
    card.innerHTML = `<img alt="" src="${pic(f)}"><b>${esc(f.name)}</b>${esc(f.releaseInfo)} ${f.like ? "♥" : ""}${f.score ? "<em>★ " + f.score + "/10</em>" : ""}${f.comment ? "<p>" + esc(f.comment) + "</p>" : ""}`;
    card.onclick = () => detail(f);
    grid.append(card);
  });
}
async function save(f) {
  await api("films?profile=" + person.id, f);
  modal.close();
  await refresh();
}
function toggle(f) {
  if (!person) return picker(() => toggle(f));
  const x = films.find((a) => a.id === f.id) || f;
  return save({ ...x, later: !x.later });
}
function detail(item) {
  if (!person) return picker(() => detail(item));
  const f = films.find((x) => x.id === item.id) || item;
  show(`<img class="mini" src="${pic(f)}" alt=""><h2>${esc(f.name)}</h2>${esc(f.releaseInfo)}<p id="info"></p>
 <div class="stars"></div><output></output>
 <textarea maxlength="1500" placeholder="Ton avis…">${esc(f.comment)}</textarea>
 <div class="checks">${["Vu", "À voir", "♥ Je recommande"].map((label, i) => '<label><input type="checkbox" ' + ([f.seen, f.later, f.like][i] ? "checked" : "") + ">" + label + "</label>").join("")}</div>
 <button class="primary">Enregistrer</button>`);
  const info = $("#info");
  api("catalog?id=" + f.id)
    .then(
      (x) =>
        (info.textContent = [x.director?.join(", "), x.runtime, x.description]
          .filter(Boolean)
          .join(" · ")),
    )
    .catch(() => (info.textContent = "Résumé indisponible"));
  const [seen, later, like] = modal.querySelectorAll("input");
  let score = f.score || 0;
  function paint() {
    $(".stars").innerHTML = Array.from(
      { length: 10 },
      (_, i) =>
        '<button aria-label="' +
        (i + 1) +
        ' sur 10" class="' +
        (i < score ? "lit" : "") +
        '">★</button>',
    ).join("");
    $("output").textContent = score ? score + " / 10" : "Sans note";
    $(".stars")
      .querySelectorAll("button")
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            score = score === i + 1 ? 0 : i + 1;
            if (score) {
              seen.checked = true;
              later.checked = false;
            }
            paint();
          }),
      );
  }
  paint();
  seen.onchange = () => {
    if (!seen.checked) {
      score = 0;
      paint();
    } else later.checked = false;
  };
  $("dialog .primary").onclick = () => {
    const comment = $("textarea").value.trim();
    if (comment && !seen.checked && !later.checked && !like.checked)
      return warn("Coche une case pour conserver ton avis.");
    save({
      ...f,
      score,
      comment,
      seen: seen.checked ? f.seen || Date.now() : 0,
      later: later.checked,
      like: like.checked,
    });
  };
}
search.oninput = () => {
  clearTimeout(timer);
  const n = ++seq,
    q = search.value.trim();
  if (!q) return render();
  main.innerHTML = "<h2>Recherche en cours…</h2>";
  timer = setTimeout(async () => {
    const found = list.filter((f) =>
      f.name.toLowerCase().includes(q.toLowerCase()),
    );
    try {
      const remote = await api("catalog?q=" + encodeURIComponent(q));
      for (const { id, name, releaseInfo } of remote)
        if (/^tt\d+$/.test(id) && !found.some((x) => x.id === id))
          found.push({ id, name, releaseInfo });
    } catch {
      warn("Catalogue indisponible. Recherche limitée à la sélection.");
    }
    if (seq === n) {
      results = found;
      render();
    }
  }, 300);
};
render();
profiles = await api("profiles");
const active = profiles.find((p) => p.id == localStorage.profile);
if (active) await choose(active);
window.onfocus = () => {
  if (person && !modal.open) refresh();
};
