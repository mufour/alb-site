/* ALB public CMS bridge. Loaded only with ALB_PUBLIC_API_ENABLED=1.
   On empty or failed API responses the original PHP content remains visible.
   API text always uses textContent, never HTML evaluation. */
(() => {
  "use strict";
  const BASE = "/api/public";
  const enabled = new Set((document.currentScript?.dataset.albSections || "")
    .split(",").map(value => value.trim()).filter(Boolean));
  const MAX_ITEMS = 500;
  const TIMEOUT = 7000;
  const txt = v => typeof v === "string" ? v.trim() : "";
  const media = id => Number.isSafeInteger(id) && id > 0 ? BASE + "/media/" + id + "/file" : null;

  function element(tag, cls, value) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined && value !== null) n.textContent = String(value);
    return n;
  }
  function paragraphs(parent, value) {
    for (const paragraph of txt(value).split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)) {
      parent.append(element("p", "alb-api-text", paragraph));
    }
  }
  function safeLink(value) {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : null;
    } catch (_) { return null; }
  }
  function picture(parent, imageId, title, cls) {
    const url = media(imageId);
    if (!url) return;
    const link = element("a");
    link.href = url;
    const img = element("img", cls);
    img.src = url;
    img.loading = "lazy";
    img.alt = txt(title) || "Illustration";
    img.addEventListener("error", () => link.remove(), {once: true});
    link.append(img);
    parent.append(link);
  }
  async function getList(path) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT);
    try {
      const response = await fetch(BASE + path, {
        credentials: "omit", cache: "no-store", signal: controller.signal,
        headers: {"Accept": "application/json"}
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (!Array.isArray(data) || data.length > MAX_ITEMS) throw new Error("Format API invalide");
      return data;
    } finally { clearTimeout(timeout); }
  }
  function swap(section, fragment) {
    const slot = document.getElementById("alb-cms-" + section);
    const legacy = document.getElementById("alb-legacy-" + section);
    if (!slot || !legacy || !fragment.hasChildNodes()) return;
    slot.replaceChildren(fragment);
    slot.hidden = false;
    legacy.hidden = true;
  }
  function newsView(items) {
    const news = items.filter(x => x && x.published === true && txt(x.title));
    if (!news.length) return;
    const out = document.createDocumentFragment();
    for (const n of news) {
      const wrapper = element("article", "w-12-content-news");
      const content = element("div", "text");
      content.append(element("h3", "", txt(n.title)));
      if (txt(n.subtitle)) content.append(element("h4", "", txt(n.subtitle)));
      paragraphs(content, n.content);
      if (media(n.imageId)) {
        const image = element("div", "hours2");
        picture(image, n.imageId, n.title, "side-img");
        content.append(image);
      }
      wrapper.append(content);
      out.append(wrapper);
    }
    swap("news", out);
  }
  function todayISO() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"),
      String(d.getDate()).padStart(2,"0")].join("-");
  }
  function displayDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "";
    const date = new Date(value + "T12:00:00");
    return isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("fr-FR", {
      day: "numeric", month: "long", year: "numeric"
    }).format(date);
  }
  function eventsView(items) {
    const events = items.filter(x => x && x.published === true && txt(x.title));
    if (!events.length) return;
    const current = todayISO();
    const groups = [
      {title: "Événements à venir", items: events.filter(x => !((x.endDate || x.startDate) < current))},
      {title: "Événements passés", items: events.filter(x => (x.endDate || x.startDate) < current)}
    ];
    const out = document.createDocumentFragment();
    for (const group of groups) {
      if (!group.items.length) continue;
      out.append(element("h4", "", group.title));
      for (const event of group.items) {
        const card = element("article", "event-card");
        const content = element("div", "event-content");
        content.append(element("h5", "", txt(event.title)));
        const start = displayDate(event.startDate);
        const end = displayDate(event.endDate);
        const metadata = [(start && end && start !== end ? start + " – " + end : start),
          txt(event.location)].filter(Boolean).join(" · ");
        if (metadata) content.append(element("p", "alb-api-event-date", metadata));
        paragraphs(content, event.description);
        card.append(content);
        if (media(event.imageId)) {
          const image = element("div", "event-img");
          picture(image, event.imageId, event.title, "side-img");
          card.append(image);
        }
        out.append(card);
      }
    }
    swap("events", out);
  }
  function partnersView(items) {
    const slot = document.getElementById("alb-cms-partners");
    if (!slot) return;
    const type = slot.dataset.partnerType;
    const partners = items.filter(x => x && x.type === type && txt(x.name))
      .sort((a,b) => (a.displayOrder ?? 99999) - (b.displayOrder ?? 99999));
    if (!partners.length) return;
    const out = document.createDocumentFragment();
    let row;
    partners.forEach((partner,index) => {
      if (index % 2 === 0) { row = element("div", "row"); out.append(row); }
      const card = element("article", "card-partner");
      card.dataset.partnerName = txt(partner.name);
      const content = element("div", "partner");
      content.append(element("h4", "", txt(partner.name)));
      paragraphs(content, partner.description);
      const website = safeLink(partner.websiteUrl);
      if (website) {
        const p = element("p");
        const a = element("a", "", "Site internet");
        a.href = website;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        p.append(a);
        content.append(p);
      }
      card.append(content);
      if (media(partner.imageId)) {
        const logo = element("div", "partner-img");
        picture(logo, partner.imageId, "Logo de " + txt(partner.name));
        card.append(logo);
      }
      row.append(card);
    });
    swap("partners", out);
    const search = document.getElementById("partner-filter");
    if (search) {
      const normalize = s => txt(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
      const update = () => {
        for (const card of slot.querySelectorAll(".card-partner")) {
          card.hidden = !normalize(card.dataset.partnerName).includes(normalize(search.value));
        }
      };
      search.addEventListener("input", update);
      update();
    }
  }
  function teamView(items) {
    const members = items.filter(x => x && txt(x.firstName) && txt(x.lastName))
      .sort((a,b) => (a.displayOrder ?? 99999) - (b.displayOrder ?? 99999));
    if (!members.length) return;
    const out = document.createDocumentFragment();
    const grid = element("div", "alb-api-team-grid");
    for (const member of members) {
      const card = element("article", "alb-api-team-card");
      card.append(element("h4", "", txt(member.firstName) + " " + txt(member.lastName)));
      if (txt(member.role)) card.append(element("p", "alb-api-team-role", txt(member.role)));
      paragraphs(card, member.bio);
      grid.append(card);
    }
    out.append(grid);
    swap("team", out);
  }
  function preload(url) {
    return new Promise((resolve,reject) => {
      const image = new Image();
      const timeout = setTimeout(() => {
        image.onload = null;
        image.onerror = null;
        reject(new Error("Image indisponible"));
      }, TIMEOUT);
      image.onload = () => {clearTimeout(timeout); resolve();};
      image.onerror = () => {clearTimeout(timeout); reject(new Error("Image indisponible"));};
      image.src = url;
    });
  }
  async function bannerView(items) {
    const track = document.querySelector(".bandef-track");
    if (!track) return;
    const banners = items.filter(x => x && x.active === true && media(x.imageId))
      .sort((a,b) => (a.displayOrder ?? 99999) - (b.displayOrder ?? 99999));
    if (!banners.length) return;
    await Promise.all(banners.map(x => preload(media(x.imageId))));
    const links = banners.map(x => {
      const a = element("a");
      a.href = media(x.imageId);
      const img = element("img");
      img.src = a.href;
      img.alt = txt(x.description) || txt(x.title) || "Photo de l'Amicale";
      a.append(img);
      return a;
    });
    const copies = links.map(a => {
      const b = a.cloneNode(true);
      b.setAttribute("aria-hidden", "true");
      b.tabIndex = -1;
      return b;
    });
    track.replaceChildren(...links,...copies);
    document.dispatchEvent(new Event("alb:banner-updated"));
  }
  function start(path, render) {
    getList(path).then(render).catch(error => {
      console.warn("ALB : conservation du contenu historique (" + path + ").", error);
    });
  }
  if (enabled.has("news") && document.getElementById("alb-cms-news")) start("/news", newsView);
  if (enabled.has("events") && document.getElementById("alb-cms-events")) start("/events", eventsView);
  if (enabled.has("partners") && document.getElementById("alb-cms-partners")) start("/partners", partnersView);
  if (enabled.has("team") && document.getElementById("alb-cms-team")) start("/team-members", teamView);
  if (enabled.has("banner") && document.querySelector(".bandef-track")) start("/banner-images", bannerView);
})();
