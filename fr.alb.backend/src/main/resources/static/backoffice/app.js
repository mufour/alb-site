"use strict";

/*
 * ALB browser back-office. All admin actions use a same-origin HTTP session
 * and Spring Security's CSRF header; no API passwords are stored in JavaScript.
 * Untrusted values are rendered with textContent, never innerHTML.
 */
const modules = {
  news: {
    label: "Actualités", endpoint: "/api/admin/news", hint: "Rédiger, modifier, publier et dépublier les actualités.",
    title: item => item.title, subtitle: item => item.subtitle || "",
    fields: [
      {key:"title", label:"Titre", required:true, max:150},
      {key:"subtitle", label:"Sous-titre", max:350},
      {key:"content", label:"Contenu", kind:"textarea", required:true},
      {key:"imageId", label:"Image", kind:"image"},
      {key:"published", label:"Actualité publiée", kind:"checkbox"}
    ]
  },
  events: {
    label: "Événements", endpoint: "/api/events", hint: "Gérer les événements à venir et archivés.",
    title: item => item.title, subtitle: item => item.startDate || "",
    fields: [
      {key:"title", label:"Titre", required:true},
      {key:"description", label:"Description", kind:"textarea", required:true},
      {key:"startDate", label:"Date de début", kind:"date"},
      {key:"endDate", label:"Date de fin", kind:"date"},
      {key:"location", label:"Lieu"},
      {key:"imageId", label:"Image", kind:"image"},
      {key:"published", label:"Événement publié", kind:"checkbox"}
    ]
  },
  banners: {
    label: "Bandeau", endpoint: "/api/banner-images", hint: "Choisir les images et leur ordre d'affichage en page d'accueil.",
    title: item => item.title, subtitle: item => "Ordre : " + (item.displayOrder == null ? "non défini" : item.displayOrder),
    fields: [
      {key:"title", label:"Titre", required:true},
      {key:"description", label:"Description", kind:"textarea"},
      {key:"imageId", label:"Image", kind:"image"},
      {key:"displayOrder", label:"Ordre d'affichage", kind:"number"},
      {key:"active", label:"Visible sur le site", kind:"checkbox", defaultValue:true}
    ]
  },
  partners: {
    label: "Partenaires", endpoint: "/api/partners", hint: "Administrer les partenaires associatifs et institutionnels.",
    title: item => item.name, subtitle: item => item.type || "",
    fields: [
      {key:"name", label:"Nom", required:true},
      {key:"type", label:"Catégorie", kind:"select", options:["ASSOCIATIF","INSTITUTIONNEL","SCOLAIRE"], required:true},
      {key:"description", label:"Présentation", kind:"textarea", max:3000},
      {key:"websiteUrl", label:"Adresse du site internet", kind:"url"},
      {key:"imageId", label:"Logo / image", kind:"image"},
      {key:"displayOrder", label:"Ordre d'affichage", kind:"number"}
    ]
  },
  team: {
    label: "Équipe", endpoint: "/api/team-members", hint: "Mettre à jour la liste des membres et leurs fonctions.",
    title: item => [item.firstName,item.lastName].filter(Boolean).join(" "),
    subtitle: item => item.role || "",
    fields: [
      {key:"firstName", label:"Prénom", required:true},
      {key:"lastName", label:"Nom", required:true},
      {key:"role", label:"Fonction", required:true},
      {key:"bio", label:"Biographie", kind:"textarea"},
      {key:"displayOrder", label:"Ordre d'affichage", kind:"number"}
    ]
  },
  pages: {
    label: "Pages", endpoint: "/api/pages", hint: "Contenus de pages gérés par l'API ; les pages PHP historiques restent inchangées.",
    title: item => item.title, subtitle: item => "/" + item.slug,
    fields: [
      {key:"slug", label:"Identifiant d'URL (slug)", required:true},
      {key:"title", label:"Titre", required:true},
      {key:"content", label:"Contenu", kind:"textarea", required:true},
      {key:"imageId", label:"Image", kind:"image"}
    ]
  },
  media: {
    label: "Médias", endpoint: "/api/media", hint: "Importer des images puis les sélectionner dans les autres rubriques.",
    title: item => item.fileName, subtitle: item => item.contentType + " — " + Math.ceil(item.size / 1024) + " Ko",
    fields: []
  }
};

const dom = Object.fromEntries([
  "loginScreen","workspace","loginForm","loginButton","loginNotice","moduleNav",
  "accountLabel","logoutButton","notice","moduleTitle","moduleHint","addButton",
  "items","itemCount","editorPanel","editorTitle","editorForm","saveButton",
  "cancelButton","closeEditor","mediaPanel","uploadForm","uploadButton","uploadFile"
].map(id => [id, document.getElementById(id)]));

const state = { module:"news", records:[], media:[], editing:null, csrf:"", busy:false, generation:0 };

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = String(text);
  return element;
}

function notify(message, error) {
  dom.notice.textContent = message || "";
  dom.notice.hidden = !message;
  dom.notice.setAttribute("role", error ? "alert" : "status");
}

function showLogin(message) {
  dom.workspace.hidden = true;
  dom.loginScreen.hidden = false;
  dom.loginNotice.textContent = message || "";
  dom.loginForm.reset();
  state.csrf = "";
  state.records = [];
  state.media = [];
}

function showWorkspace(username) {
  dom.loginScreen.hidden = true;
  dom.workspace.hidden = false;
  dom.accountLabel.textContent = username ? "Connecté : " + username : "Administrateur";
  dom.loginNotice.textContent = "";
}

async function csrfBootstrap() {
  const response = await fetch("/api/auth/csrf", {credentials:"same-origin", cache:"no-store"});
  if (!response.ok) throw new Error("Impossible d'initialiser la protection CSRF.");
  const data = await response.json();
  if (!data.token || !data.headerName) throw new Error("Jeton CSRF manquant.");
  state.csrf = data.token;
  state.csrfHeader = data.headerName;
}

async function api(path, options) {
  const opts = options || {};
  const method = (opts.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !state.csrf) await csrfBootstrap();
  const headers = new Headers(opts.headers || {});
  if (method !== "GET" && method !== "HEAD") headers.set(state.csrfHeader || "X-CSRF-TOKEN", state.csrf);
  const response = await fetch(path, {
    method:method, credentials:"same-origin", cache:"no-store",
    headers:headers, body:opts.body
  });
  if (response.status === 401) {
    showLogin("Votre session a expiré. Veuillez vous reconnecter.");
    throw new Error("Session expirée.");
  }
  if (response.status === 403) throw new Error("Action refusée (droits ou jeton CSRF). Reconnectez-vous si nécessaire.");
  if (!response.ok) {
    let details = "";
    try {
      const body = await response.json();
      details = body.message || body.error || "";
      if (body.validationErrors) details += " " + Object.values(body.validationErrors).join(" ");
    } catch (_) { /* A non-JSON response has no additional details. */ }
    throw new Error(details.trim() || "Erreur HTTP " + response.status);
  }
  if (response.status === 204) return null;
  const raw = await response.text();
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (_) { throw new Error("Réponse serveur non valide."); }
}

async function login(event) {
  event.preventDefault();
  dom.loginButton.disabled = true;
  dom.loginNotice.textContent = "";
  try {
    await csrfBootstrap();
    const response = await fetch("/api/auth/login", {
      method:"POST", credentials:"same-origin",
      headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8", [state.csrfHeader]:state.csrf},
      body:new URLSearchParams(new FormData(dom.loginForm))
    });
    if (!response.ok) throw new Error(response.status === 401 ?
      "Identifiant ou mot de passe incorrect." : "Connexion impossible (HTTP " + response.status + ").");
    await csrfBootstrap(); // Token is rotated after successful authentication.
    const profile = await api("/api/auth/me");
    dom.loginForm.reset(); // Do not retain credentials in form controls.
    showWorkspace(profile.username);
    await loadModule("news");
  } catch (error) {
    if (!dom.loginScreen.hidden) dom.loginNotice.textContent = error.message;
    else notify(error.message, true);
  } finally { dom.loginButton.disabled = false; }
}

async function logout() {
  try {
    await api("/api/auth/logout", {method:"POST"});
    showLogin("Déconnexion effectuée.");
  } catch (error) { notify(error.message, true); }
}

function renderNavigation() {
  dom.moduleNav.replaceChildren();
  for (const [key, config] of Object.entries(modules)) {
    const button = node("button", "", config.label);
    button.type = "button";
    if (key === state.module) button.setAttribute("aria-current","page");
    button.addEventListener("click", () => loadModule(key));
    dom.moduleNav.append(button);
  }
}

async function loadModule(key) {
  if (!modules[key]) return;
  state.module = key;
  state.editing = null;
  const generation = ++state.generation;
  const config = modules[key];
  dom.moduleTitle.textContent = config.label;
  dom.moduleHint.textContent = config.hint;
  dom.addButton.textContent = key === "media" ? "Importer une image" : "Ajouter";
  dom.editorPanel.hidden = true;
  dom.mediaPanel.hidden = key !== "media";
  dom.items.replaceChildren(node("p","muted","Chargement des contenus…"));
  notify("");
  renderNavigation();
  try {
    const [records, images] = await Promise.all([
      api(config.endpoint), key === "media" ? Promise.resolve([]) : api(modules.media.endpoint)
    ]);
    if (generation !== state.generation || dom.workspace.hidden) return;
    if (!Array.isArray(records) || !Array.isArray(images)) throw new Error("Format de réponse inattendu.");
    state.records = records;
    if (key === "media") state.media = records;
    else state.media = images;
    renderRecords();
  } catch (error) {
    if (generation === state.generation) {
      dom.items.replaceChildren();
      notify(error.message, true);
    }
  }
}

function renderRecords() {
  dom.items.replaceChildren();
  dom.itemCount.textContent = String(state.records.length);
  if (!state.records.length) {
    dom.items.append(node("div","empty","Aucun contenu enregistré dans cette rubrique."));
    return;
  }
  for (const record of state.records) {
    const config = modules[state.module];
    const row = node("article","item");
    const summary = node("div","item-summary");
    if (state.module === "media") {
      const group = node("div","media-summary");
      const image = node("img","media-thumb");
      image.src = "/api/media/" + encodeURIComponent(record.id) + "/file";
      image.alt = "";
      image.loading = "lazy";
      group.append(image);
      const content = node("div");
      content.append(node("strong","",config.title(record)), node("small","",config.subtitle(record)));
      group.append(content);
      summary.append(group);
    } else {
      summary.append(node("strong","",config.title(record) || "(sans titre)"));
      summary.append(node("small","",config.subtitle(record)));
    }
    const statusKey = state.module === "banners" ? "active" :
      (["news","events"].includes(state.module) ? "published" : null);
    if (statusKey) {
      const published = record[statusKey] === true;
      const badge = node("span","status" + (published ? "" : " off"), published ? "Visible" : "Non publié");
      summary.append(badge);
    }
    row.append(summary);
    const actions = node("div","item-actions");
    if (state.module === "news") {
      actions.append(actionButton(record.published ? "Dépublier" : "Publier", "secondary",
        () => togglePublication(record)));
    }
    if (state.module !== "media") {
      actions.append(actionButton("Modifier", "secondary", () => openEditor(record)));
    }
    actions.append(actionButton("Supprimer", "danger", () => removeRecord(record)));
    row.append(actions);
    dom.items.append(row);
  }
}

function actionButton(label, kind, callback) {
  const button = node("button",kind,label);
  button.type = "button";
  button.addEventListener("click", callback);
  return button;
}

function makeField(definition, record) {
  const field = node("div","field");
  const id = "field-" + definition.key;
  const label = node("label","",definition.label);
  label.htmlFor = id;
  field.append(label);
  let input;
  if (definition.kind === "textarea") {
    input = node("textarea");
    input.rows = 5;
  } else if (definition.kind === "select" || definition.kind === "image") {
    input = node("select");
    const values = definition.kind === "image" ?
      state.media.map(item => ({value:String(item.id),label:item.fileName + " (#" + item.id + ")"})) :
      definition.options.map(value => ({value:value,label:value}));
    if (!definition.required) input.append(new Option(definition.kind === "image" ? "Aucune image" : "Choisir", ""));
    for (const option of values) input.append(new Option(option.label, option.value));
  } else {
    input = node("input");
    input.type = definition.kind === "checkbox" ? "checkbox" :
      (definition.kind === "number" ? "number" :
      (definition.kind === "date" ? "date" : (definition.kind === "url" ? "url" : "text")));
  }
  input.id = id;
  input.name = definition.key;
  if (definition.required) input.required = true;
  if (definition.max) input.maxLength = definition.max;
  if (definition.kind === "number") input.step = "1";
  const value = record && record[definition.key] !== null && record[definition.key] !== undefined ?
    record[definition.key] : (definition.defaultValue === undefined ? "" : definition.defaultValue);
  if (definition.kind === "checkbox") {
    input.checked = value === true;
    const wrapper = node("div","checkbox-row");
    wrapper.append(input);
    field.replaceChildren(wrapper);
    wrapper.append(label);
  } else {
    input.value = String(value);
    field.append(input);
  }
  return field;
}

function openEditor(record) {
  const config = modules[state.module];
  if (!config.fields.length) return;
  state.editing = record || null;
  dom.editorTitle.textContent = record ? "Modifier le contenu" : "Nouveau contenu";
  dom.editorForm.replaceChildren();
  for (const field of config.fields) dom.editorForm.append(makeField(field, record));
  dom.editorPanel.hidden = false;
  dom.mediaPanel.hidden = true;
  dom.editorForm.querySelector("input,textarea,select")?.focus();
}

function serializeForm() {
  const body = {};
  const config = modules[state.module];
  for (const field of config.fields) {
    const input = dom.editorForm.elements.namedItem(field.key);
    if (!input) continue;
    if (field.kind === "checkbox") body[field.key] = input.checked;
    else if (field.kind === "number" || field.kind === "image")
      body[field.key] = input.value === "" ? null : Number(input.value);
    else body[field.key] = input.value.trim() || (field.required ? "" : null);
  }
  return body;
}

async function saveRecord(event) {
  event.preventDefault();
  const config = modules[state.module];
  const id = state.editing?.id;
  const method = id == null ? "POST" : "PUT";
  const url = id == null ? config.endpoint : config.endpoint + "/" + encodeURIComponent(id);
  const payload = serializeForm();
  if (state.module === "events" && payload.startDate && payload.endDate && payload.endDate < payload.startDate) {
    notify("La date de fin ne peut pas précéder la date de début.", true); return;
  }
  dom.saveButton.disabled = true;
  try {
    await api(url,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    await loadModule(state.module);
    notify(id == null ? "Contenu ajouté." : "Contenu enregistré.");
  } catch (error) { notify(error.message,true); }
  finally { dom.saveButton.disabled = false; }
}

async function removeRecord(record) {
  const config = modules[state.module];
  if (!window.confirm("Supprimer définitivement « " + (config.title(record) || record.id) + " » ?")) return;
  try {
    await api(config.endpoint + "/" + encodeURIComponent(record.id),{method:"DELETE"});
    await loadModule(state.module);
    notify("Contenu supprimé.");
  } catch (error) { notify(error.message,true); }
}

async function togglePublication(record) {
  try {
    await api("/api/admin/news/" + encodeURIComponent(record.id) +
      (record.published ? "/unpublish" : "/publish"),{method:"PATCH"});
    await loadModule(state.module);
    notify(record.published ? "Actualité dépubliée." : "Actualité publiée.");
  } catch (error) { notify(error.message,true); }
}

async function uploadMedia(event) {
  event.preventDefault();
  const file = dom.uploadFile.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    notify("La taille maximale autorisée est de 5 Mo.",true);
    return;
  }
  dom.uploadButton.disabled = true;
  try {
    const form = new FormData();
    form.set("file",file);
    await api("/api/media/upload",{method:"POST",body:form});
    dom.uploadForm.reset();
    await loadModule("media");
    notify("Image importée.");
  } catch (error) { notify(error.message,true); }
  finally { dom.uploadButton.disabled = false; }
}

async function bootstrap() {
  dom.loginForm.addEventListener("submit",login);
  dom.logoutButton.addEventListener("click",logout);
  dom.addButton.addEventListener("click",() => {
    if (state.module === "media") {
      dom.mediaPanel.hidden = false;
      dom.uploadFile.focus();
    } else openEditor(null);
  });
  dom.editorForm.addEventListener("submit",saveRecord);
  dom.uploadForm.addEventListener("submit",uploadMedia);
  dom.cancelButton.addEventListener("click",() => { dom.editorPanel.hidden = true; });
  dom.closeEditor.addEventListener("click",() => { dom.editorPanel.hidden = true; });
  try {
    const response = await fetch("/api/auth/me",{credentials:"same-origin",cache:"no-store"});
    if (response.ok) {
      const profile = await response.json();
      await csrfBootstrap();
      showWorkspace(profile.username);
      await loadModule("news");
    } else showLogin();
  } catch (_) { showLogin("Serveur indisponible ou connexion impossible."); }
}

bootstrap();
