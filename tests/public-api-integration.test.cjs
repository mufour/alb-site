"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const script = fs.readFileSync(
  path.join(__dirname, "../public/js/alb-public-api.js"), "utf8"
);

class Element {
  constructor(tag = "div") {
    this.tag = tag;
    this.className = "";
    this.textContent = "";
    this.children = [];
    this.hidden = false;
    this.dataset = {};
    this.style = {};
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  hasChildNodes() { return this.children.length > 0; }
  addEventListener() {}
  setAttribute() {}
  querySelectorAll() { return []; }
}

async function execute(sections, response) {
  const slot = new Element("section");
  slot.hidden = true;
  const legacy = new Element("div");
  let requests = 0;
  let loggedWarnings = 0;
  const document = {
    currentScript: {dataset: {albSections: sections}},
    getElementById(id) {
      if (id === "alb-cms-news") return slot;
      if (id === "alb-legacy-news") return legacy;
      return null;
    },
    querySelector() { return null; },
    createElement(tag) { return new Element(tag); },
    createDocumentFragment() { return new Element("fragment"); }
  };
  vm.runInNewContext(script, {
    document, AbortController, setTimeout, clearTimeout,
    console: {warn() { loggedWarnings++; }},
    fetch: async () => {
      requests++;
      if (response instanceof Error) throw response;
      return {ok: true, json: async () => response};
    }
  });
  // Flush the fetch and JSON Promise continuations.
  await new Promise(resolve => setImmediate(resolve));
  return {slot, legacy, requests, loggedWarnings};
}

test("no enabled sections means no API requests", async () => {
  const result = await execute("", [{title:"Test",published:true}]);
  assert.equal(result.requests, 0);
  assert.equal(result.legacy.hidden, false);
});

test("empty API response preserves historical PHP news", async () => {
  const result = await execute("news", []);
  assert.equal(result.requests, 1);
  assert.equal(result.legacy.hidden, false);
  assert.equal(result.slot.hidden, true);
});

test("unpublished-only API response preserves historical PHP news", async () => {
  const result = await execute("news", [{title:"Brouillon",published:false}]);
  assert.equal(result.legacy.hidden, false);
});

test("backend failure preserves historical PHP news", async () => {
  const result = await execute("news", new Error("Offline"));
  assert.equal(result.legacy.hidden, false);
  assert.equal(result.loggedWarnings, 1);
});

test("published news replaces legacy content without parsing untrusted HTML", async () => {
  const malicious = '<img src=x onerror=alert(1)>';
  const result = await execute("news", [
    {title: malicious,content:"Contenu en texte",published:true}
  ]);
  assert.equal(result.slot.hidden, false);
  assert.equal(result.legacy.hidden, true);
  const fragment = result.slot.children[0];
  const article = fragment.children[0];
  const body = article.children[0];
  assert.equal(body.children[0].textContent, malicious);
  assert.equal(body.children[1].children[0]?.textContent, undefined);
  assert.equal(body.children[1].textContent, "Contenu en texte");
});

test("unrelated enabled module does not fetch homepage news", async () => {
  const result = await execute("events", [{title:"Test",published:true}]);
  assert.equal(result.requests, 0);
  assert.equal(result.legacy.hidden, false);
});
