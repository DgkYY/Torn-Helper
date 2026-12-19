// ==UserScript==
// @name         Torn-Helper
// @namespace    torn-hedef-araci
// @author       DgkYY
// @version      1.7.62
// @description  Torn için hedef listesi, Ranked War, faction yönetimi ve yurtdışı fiyat karşılaştırma paneli
// @homepageURL  https://github.com/DgkYY/Torn-Helper
// @supportURL   https://github.com/DgkYY/Torn-Helper/issues
// @updateURL    https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/torn-helper.user.js
// @downloadURL  https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/torn-helper.user.js
// @match        https://www.torn.com/*
// @run-at       document-end
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setClipboard
// @grant        GM_listValues
// @grant        GM_deleteValue
// @noframes
// @connect      api.torn.com
// @connect      ffscouter.com
// @connect      api.prombot.co.uk
// @connect      yata.yt
// @connect      tornprobability.com
// @connect      torn-helper-server.th-helper.workers.dev
// @connect      discord.com
// @connect      discordapp.com
// @connect      raw.githubusercontent.com
// ==/UserScript==

/* Torn PDA / eksik GM_ yedekleri: Tampermonkey zaten tanimliyorsa dokunmaz */
(function () {
  var W = window;
  function def(n, f) { try { if (typeof W[n] === 'undefined') { var ok = false; try { ok = (typeof eval(n)) !== 'undefined'; } catch (e) {} if (!ok) W[n] = f; } } catch (e) {} }
  var P = 'GMV3_';
  def('GM_getValue', function (k, d) { try { var v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } });
  def('GM_setValue', function (k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} });
  def('GM_deleteValue', function (k) { try { localStorage.removeItem(P + k); } catch (e) {} });
  def('GM_listValues', function () { var o = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(P) === 0) o.push(k.slice(P.length)); } } catch (e) {} return o; });
  def('GM_setClipboard', function (t) { try { navigator.clipboard.writeText(String(t)); } catch (e) {} });
  def('GM_xmlhttpRequest', function (o) {
    var done = false, to = setTimeout(function () { if (!done) { done = true; o.ontimeout && o.ontimeout(); } }, o.timeout || 30000);
    function fin(r) { if (done) return; done = true; clearTimeout(to); o.onload && o.onload({ status: r.status, statusText: r.statusText || '', responseText: r.responseText, response: r.responseText, responseHeaders: r.responseHeaders || '', finalUrl: o.url }); }
    function bad() { if (done) return; done = true; clearTimeout(to); o.onerror && o.onerror(); }
    try {
      if (typeof W.PDA_httpGet === 'function' && (!o.method || /^get$/i.test(o.method))) { W.PDA_httpGet(o.url, o.headers || {}).then(fin, bad); }
      else if (typeof W.PDA_httpPost === 'function') { W.PDA_httpPost(o.url, o.headers || {}, o.data || '').then(fin, bad); }
      else { fetch(o.url, { method: o.method || 'GET', headers: o.headers, body: o.data }).then(function (r) { return r.text().then(function (t) { fin({ status: r.status, statusText: r.statusText, responseText: t }); }); }, bad); }
    } catch (e) { bad(); }
  });
})();
(function () {
  'use strict';
  if (window.top !== window.self) return;
  if (document.getElementById('torn-hedef-araci')) return;

  var CSS = "\n/* D\u00fczen: tek s\u00fctun ara\u00e7 sayfas\u0131. \u00dcstte Torn ba\u011flant\u0131s\u0131, sonra ekleme formu, alt\u0131nda \u00e7er\u00e7eveli sat\u0131r listesi; her sat\u0131r\u0131n sa\u011f\u0131nda b\u00fcy\u00fck Sald\u0131r d\u00fc\u011fmesi. */\n:host {\n  color-scheme: light;\n  --bg: #e9edf2;\n  --surface: #f6f8fa;\n  --fg: #1a2230;\n  --muted: #566274;\n  --line: #ccd4de;\n  --accent: #b3261e;\n  --accent-fg: #ffffff;\n  --chip: #dbe2ea;\n  --ok-bg: #d2ead8;\n  --ok-fg: #17592b;\n  --warn-bg: #f3e2bd;\n  --warn-fg: #6b4a05;\n  --focus: #2457b3;\n  --font-display: \"Barlow Condensed\", \"Arial Narrow\", \"Helvetica Neue\", Arial, sans-serif;\n  --font-body: \"IBM Plex Sans\", system-ui, -apple-system, \"Segoe UI\", Roboto, Arial, sans-serif;\n  --font-mono: \"IBM Plex Mono\", ui-monospace, \"SF Mono\", Menlo, Consolas, monospace;\n}\n@media (prefers-color-scheme: dark) {\n  :host {\n    color-scheme: dark;\n    --bg: #12171e;\n    --surface: #1a212b;\n    --fg: #e3e8ef;\n    --muted: #97a3b3;\n    --line: #2d3744;\n    --accent: #c93a31;\n    --chip: #263040;\n    --ok-bg: #1d3a29;\n    --ok-fg: #8fd4a4;\n    --warn-bg: #43361a;\n    --warn-fg: #e5c06f;\n    --focus: #86abea;\n  }\n}\n* { box-sizing: border-box; }\n.shell {\n  position: fixed; inset: 0; z-index: 2147483000; overflow: auto; margin: 0;\n  background: var(--bg);\n  color: var(--fg);\n  font-family: var(--font-body);\n  font-size: 15px;\n  line-height: 1.45;\n  padding-block: max(24px, env(safe-area-inset-top, 0px)) max(40px, env(safe-area-inset-bottom, 0px));\n  padding-left: max(16px, env(safe-area-inset-left, 0px));\n  padding-right: max(16px, env(safe-area-inset-right, 0px));\n}\n[hidden] { display: none !important; }\n.app { max-width: 860px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }\nbutton, input, textarea, select { font: inherit; color: inherit; }\n:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }\n\n.top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 6px 24px; }\n.eyebrow { margin: 0; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }\nh1 { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: 40px; line-height: 1.05; letter-spacing: 0.01em; text-wrap: balance; }\n.stats { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: 13px; color: var(--muted); }\n.stats div { display: flex; gap: 6px; align-items: baseline; }\n.stats dt { order: 2; }\n.stats dd { margin: 0; order: 1; font-family: var(--font-mono); font-size: 15px; font-weight: 500; color: var(--fg); font-variant-numeric: tabular-nums; }\n\n.panel { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 14px; }\n.panel h2 { margin: 0 0 10px; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); font-weight: 600; }\n.row-form { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }\n.field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }\n.field span { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }\n.field.f-key { flex: 1 1 240px; }\n.field.f-id { flex: 0 1 150px; }\n.field.f-name { flex: 1 1 160px; }\n.field.f-note { flex: 2 1 200px; }\ninput[type=\"text\"], input[type=\"password\"], input[type=\"search\"], select, textarea {\n  width: 100%;\n  min-height: 42px;\n  padding: 8px 10px;\n  background: var(--bg);\n  border: 1px solid var(--line);\n  border-radius: 6px;\n}\ninput::placeholder, textarea::placeholder { color: var(--muted); opacity: 0.8; }\n.mono { font-family: var(--font-mono); font-size: 14px; }\n.msg { margin: 8px 0 0; min-height: 1.4em; font-size: 13px; color: var(--muted); overflow-wrap: anywhere; }\n.msg.err { color: var(--accent); }\n.hint { margin: 6px 0 0; font-size: 13px; color: var(--muted); max-width: 72ch; }\n.hint a { color: var(--fg); }\n.more { margin: 6px 0 0; }\n.more > summary { cursor: pointer; display: inline-block; font-size: 12px; color: var(--muted); list-style: none; padding: 2px 10px; border: 1px solid var(--line); border-radius: 999px; }\n.more > summary::-webkit-details-marker { display: none; }\n.more > summary::before { content: \"\\24D8  \"; }\n.more[open] > summary { color: var(--fg); }\n.more > .hint { margin-top: 6px; }\n.row-form.mfopts { display: none; }\n.setgrp { border-top: 1px solid var(--border, rgba(255,255,255,0.14)); margin-top: 8px; padding-top: 4px; }\n.setgrp > summary { cursor: pointer; font-weight: 700; padding: 6px 0; }\n.set-search { width: 100%; box-sizing: border-box; margin: 8px 0 6px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border, rgba(255,255,255,0.14)); background: rgba(255,255,255,0.04); color: inherit; font: inherit; }\n.set-search-msg { margin: 4px 0 8px; color: var(--muted); font-size: 13px; }\n.setsub { margin: 4px 0 4px 4px; padding-left: 8px; border-left: 2px solid var(--border, rgba(255,255,255,0.14)); }\n.setsub > summary { cursor: pointer; font-weight: 600; padding: 4px 0; opacity: .9; }\n.selrow { display: flex; align-items: center; gap: 10px; }\n.selrow select { width: auto; min-width: 90px; }\n.settings { margin-top: 14px; border: 1px solid var(--line); border-radius: 10px; padding: 0 12px 4px; }\n.settings > summary { cursor: pointer; padding: 10px 0; font-weight: 600; }\n.settings[open] > summary { border-bottom: 1px solid var(--line); margin-bottom: 8px; }\n\n.btn {\n  display: inline-flex; align-items: center; justify-content: center; gap: 6px;\n  min-height: 42px; padding: 8px 16px;\n  background: var(--surface); color: var(--fg);\n  border: 1px solid var(--line); border-radius: 6px;\n  font-weight: 600; text-decoration: none; cursor: pointer;\n}\n.btn:hover { border-color: var(--muted); }\n.btn:disabled { opacity: 0.55; cursor: default; }\n.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-fg); }\n.btn.primary:hover { filter: brightness(1.08); }\n\n.tools { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }\n.tools .field.f-search { flex: 1 1 200px; }\n.tools .field.f-sort { flex: 0 1 220px; }\n.tools .btn { flex: 0 0 auto; }\n.check { display: inline-flex; align-items: center; gap: 8px; min-height: 42px; font-size: 14px; cursor: pointer; }\n.check input { width: 18px; height: 18px; margin: 0; }\n\n.list { list-style: none; margin: 0; padding: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }\n.row {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  grid-template-areas: \"who atk\" \"meta atk\" \"acts atk\";\n  column-gap: 14px; row-gap: 4px;\n  align-items: center;\n  padding: 12px 14px;\n}\n.row + .row { border-top: 1px solid var(--line); }\n.who { grid-area: who; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; min-width: 0; }\n.name { font-weight: 600; font-size: 17px; overflow-wrap: anywhere; }\n.name.empty { font-weight: 400; font-style: italic; color: var(--muted); }\n.uid { font-family: var(--font-mono); font-size: 13px; color: var(--muted); }\n.chip { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; background: var(--chip); border-radius: 4px; padding: 1px 7px; align-self: center; }\n.chip.ok { background: var(--ok-bg); color: var(--ok-fg); }\n.chip.warn { background: var(--warn-bg); color: var(--warn-fg); }\n.is-today .name { color: var(--muted); }\n.meta { grid-area: meta; display: flex; flex-wrap: wrap; gap: 0 12px; font-size: 13px; color: var(--muted); min-width: 0; }\n.meta .note { color: var(--fg); overflow-wrap: anywhere; }\n.acts { grid-area: acts; display: flex; flex-wrap: wrap; gap: 0 14px; }\n.atk {\n  grid-area: atk;\n  display: inline-flex; align-items: center; justify-content: center;\n  min-width: 108px; min-height: 52px; padding: 0 18px;\n  background: var(--accent); color: var(--accent-fg);\n  border-radius: 6px;\n  font-family: var(--font-display); font-weight: 700; font-size: 24px; letter-spacing: 0.06em; text-transform: uppercase;\n  text-decoration: none;\n}\n.atk:hover { filter: brightness(1.1); }\n.atk:active { transform: translateY(1px); }\n.link { background: none; border: 0; padding: 6px 0; min-height: 32px; color: var(--muted); font-size: 13px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }\n.link:hover { color: var(--fg); }\n.link.danger.armed { color: var(--accent); font-weight: 600; }\n\n.row.editing { grid-template-columns: minmax(0, 1fr); grid-template-areas: \"edit\" \"acts\"; }\n.edit-grid { grid-area: edit; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }\n.edit-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); min-width: 0; }\n.edit-grid input { text-transform: none; letter-spacing: 0; color: var(--fg); font-size: 15px; }\n\n.empty { background: var(--surface); border: 1px dashed var(--line); border-radius: 8px; padding: 22px 18px; }\n.empty h2 { margin: 0 0 6px; font-family: var(--font-display); font-size: 24px; font-weight: 700; letter-spacing: 0; text-transform: none; color: var(--fg); }\n.empty p { margin: 0 0 6px; max-width: 62ch; color: var(--muted); }\n.empty code { font-family: var(--font-mono); font-size: 13px; color: var(--fg); }\n\ndetails.panel { padding: 0; }\ndetails.panel > summary { cursor: pointer; padding: 12px 14px; font-weight: 600; list-style-position: inside; }\ndetails.panel .inner { padding: 0 14px 14px; display: flex; flex-direction: column; gap: 10px; }\ndetails.panel .inner p { margin: 0; font-size: 13px; color: var(--muted); max-width: 70ch; }\ntextarea { min-height: 120px; resize: vertical; line-height: 1.5; }\n.btn-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }\n.btn-row .msg { margin: 0; }\n\n.status { margin: 0; font-size: 12px; color: var(--muted); }\n.status.err { color: var(--accent); }\n\n.mystats { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 6px 16px; flex: 1 1 320px; font-size: 13px; color: var(--muted); }\n.mystats b { display: block; font-family: var(--font-mono); font-weight: 500; font-size: 15px; color: var(--fg); font-variant-numeric: tabular-nums; }\n.field.f-total { flex: 0 1 180px; }\n.field.f-num { flex: 0 1 96px; }\n.trow { padding: 9px 12px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 3px; }\n.trow:first-child { border-top: 0; }\n.t1 { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }\n.t1 .nm { font-weight: 600; font-size: 15px; }\n.t1 .dim { color: var(--muted); font-size: 13px; }\n.t1 .chip { margin-left: auto; text-transform: none; letter-spacing: 0; font-size: 12px; }\n.t2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 2px 14px; font-size: 13px; }\n.t3 { font-size: 12px; color: var(--muted); }\n.field.f-num:has(#t-fly) { flex: 0 0 150px; }\n#t-fly { width: 100%; }\n#t-wallet { align-self: flex-end; }\n.field.f-sel { flex: 1 1 200px; }\n.atk.add { background: var(--chip); color: var(--fg); border: 0; cursor: pointer; font-size: 20px; }\n.atk.add[aria-disabled=\"true\"] { opacity: 0.6; cursor: default; }\n.found { margin-top: 4px; }\n.view { display: flex; flex-direction: column; gap: 18px; }\n.backrow { display: flex; }\n.modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }\n.mode { text-align: left; display: flex; flex-direction: column; gap: 8px; padding: 16px; min-height: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; cursor: pointer; }\n.mode:hover { border-color: var(--accent); }\n.mode-t { font-family: var(--font-display); font-weight: 700; font-size: 26px; line-height: 1.1; letter-spacing: 0.01em; }\n.mode-d { color: var(--muted); font-size: 14px; max-width: 46ch; }\n.mode .tag { align-self: flex-start; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; background: var(--chip); border-radius: 4px; padding: 1px 7px; }\n.shell[data-mode=\"home\"] .h-only, .shell[data-mode=\"war\"] .h-only, .shell[data-mode=\"fac\"] .h-only, .shell[data-mode=\"trv\"] .h-only { display: none; }\n.topbar { display: flex; justify-content: space-between; align-items: center; gap: 8px; }\n.langsw { display: flex; gap: 4px; }\ndetails.panel > summary.keysum, #keysec > details > summary { cursor: pointer; padding: 0; font-weight: 600; display: flex; align-items: center; gap: 8px; list-style: none; }\n#keysec > details > summary::-webkit-details-marker { display: none; }\n#keysec > details > summary::before { content: '\\25B8'; color: var(--muted); }\n#keysec > details[open] > summary::before { content: '\\25BE'; }\n.keyin { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }\n.key-actions { margin-top: 10px; }\n#keysec .msg:empty { display: none; }\n#keysec .msg { margin: 6px 0 0; }\n.chip.ok { background: rgba(60, 160, 90, 0.25); }\n.chip.warn { background: rgba(200, 140, 40, 0.25); }\n.strip { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }\n.strip .pill { display: inline-flex; gap: 6px; align-items: baseline; padding: 4px 10px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); font-size: 13px; }\n.strip .pill b { font-family: var(--font-mono); font-weight: 500; }\n.strip .pill .k { color: var(--muted); }\n.strip .pill.rdy { border-color: rgba(60, 160, 90, 0.7); }\n.strip .hint { margin: 0; }\n.langsw .btn { padding: 4px 7px; min-height: 0; line-height: 0; }\n.langsw .btn svg { display: block; border-radius: 2px; }\n.langsw .btn:not(.on) svg { opacity: 0.45; }\n.langsw { margin-left: auto; }\n.btn.on { background: var(--accent); color: var(--accent-fg); border-color: transparent; }\ndetails#halo > summary { font-family: var(--font-display); font-weight: 700; font-size: 22px; letter-spacing: 0.04em; text-transform: uppercase; }\n.tabs { display: flex; gap: 6px; flex-wrap: wrap; }\n.tabs .btn.on { background: var(--accent); color: var(--accent-fg); border-color: transparent; }\n.fpane { display: flex; flex-direction: column; gap: 16px; }\n.frow { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); }\n.frow .nm { font-weight: 600; min-width: 140px; }\n.frow .dim { color: var(--muted); font-size: 13px; }\n.fcard { border: 1px solid var(--line); border-radius: 8px; background: var(--surface); }\n.fcard h3 { margin: 0; padding: 10px 12px; font-size: 15px; border-bottom: 1px solid var(--line); }\n.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }\n.big { font-family: var(--font-mono, monospace); font-size: 20px; font-weight: 700; }\n.payrow { display: grid; grid-template-columns: minmax(0,1fr) 90px 120px auto; gap: 8px 12px; align-items: center; padding: 10px 12px; border-bottom: 1px solid var(--line); }\n.payrow input[type=text] { width: 100%; }\n.payrow .amt { text-align: right; font-weight: 600; }\n.payrow.done { opacity: 0.55; }\n.payrow .acts { display: flex; gap: 10px; flex-wrap: wrap; }\n@media (max-width: 640px) { .payrow { grid-template-columns: 1fr 80px 100px; } .payrow .acts { grid-column: 1 / -1; } }\n.row.off { opacity: 0.62; }\n.selbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); }\n.selbar .cnt { font-weight: 600; }\n.selbar .btn.armed { background: var(--danger, #b3261e); color: #fff; border-color: transparent; }\n.selbox { width: 20px; height: 20px; margin: 0 8px 0 0; flex: none; }\n.who .selbox { vertical-align: middle; }\n.statsrow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }\n.btn.small { min-height: 32px; padding: 4px 12px; font-size: 13px; }\n.qcard { display: flex; flex-direction: column; gap: 8px; }\n.qcard .who { gap: 2px 10px; }\n.qcard .name { font-size: 22px; }\n.qbtns { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }\n.qbtns .atk { min-height: 64px; min-width: 180px; font-size: 32px; }\n.qbtns .btn { min-height: 64px; }\n.qnext { font-size: 13px; color: var(--muted); overflow-wrap: anywhere; }\n.qmeta { font-size: 13px; color: var(--muted); }\n.qhead { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }\n.qhead h2 { margin: 0 0 10px; }\n.qenergy { font-family: var(--font-mono); font-size: 12px; background: var(--chip); border-radius: 4px; padding: 2px 8px; white-space: nowrap; font-variant-numeric: tabular-nums; }\n.qenergy.low { background: var(--warn-bg); color: var(--warn-fg); }\n@media (max-width: 480px) {\n  h1 { font-size: 34px; }\n  .atk { min-width: 92px; padding: 0 12px; font-size: 22px; }\n  .row { padding: 12px; }\n}\n@media (prefers-reduced-motion: reduce) { .atk:active { transform: none; } }\n.foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding-top: 10px; border-top: 1px solid var(--line); }\n.foot .dim { color: var(--muted); font-size: 12px; }\n.us-only { display: none !important; }\n\n.x-open { position: fixed; left: 10px; bottom: 70px; z-index: 2147482999; padding: 8px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--fg); font-family: var(--font-body); font-size: 13px; font-weight: 600; cursor: pointer; opacity: 0.92; }\n.x-open:hover { border-color: var(--accent); opacity: 1; }\n.shell:not(.wide) { left: auto; width: min(var(--sw, 520px), 100vw); border-left: 1px solid var(--line); box-shadow: -10px 0 32px rgba(0,0,0,0.35); }\n.topbar { width: 100%; max-width: 860px; margin: 0 auto 12px; box-sizing: border-box; }\n.tb-extra { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }\n.tb-extra .btn { padding: 4px 12px; min-height: 0; font-size: 13px; }\n.us-only { display: inline-flex !important; }\n.mini { position: fixed; top: 8px; right: 8px; z-index: 2147483001; width: min(350px, calc(100vw - 16px)); background: var(--surface); color: var(--fg); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); font-family: var(--font-body); font-size: 13px; line-height: 1.4; }\n.mini.c-br { top: auto; bottom: 8px; }\n.mini.c-bl { top: auto; bottom: 8px; right: auto; left: 8px; }\n.mini.c-tl { right: auto; left: 8px; }\n.tips.left { right: auto; left: 8px; }\n.tb-extra { order: -1; }\n.x-open { touch-action: none; user-select: none; }\n.x-dot { position: absolute; top: -4px; right: -4px; width: 12px; height: 12px; border-radius: 50%; background: #3cc46a; border: 2px solid var(--surface); }\n.x-dot[hidden] { display: none; }\n.x-atk { position: fixed; z-index: 2147482999; padding: 8px 14px; border-radius: 8px; border: 1px solid transparent; background: #c0392b; color: #fff; font-family: var(--font-body); font-size: 13px; font-weight: 700; cursor: pointer; }\n.x-atk:hover { background: #d44a3a; }\n.x-atk[hidden] { display: none; }\n.x-ret { position: fixed; z-index: 2147482999; display: flex; }\n.x-ret[hidden] { display: none; }\n.x-ret button { font-family: var(--font-body); font-size: 12px; font-weight: 700; cursor: pointer; border: 1px solid transparent; color: var(--rt, #fff); background: var(--rc, #5f6b7a); padding: 6px 10px; }\n.x-ret .r-go { border-radius: 8px 0 0 8px; }\n.x-ret .r-x { border-radius: 0 8px 8px 0; padding: 6px 8px; filter: brightness(0.75); }\n.x-ret .r-go:hover { filter: brightness(1.15); }\n.x-toasts { position: fixed; z-index: 2147483002; left: 50%; bottom: 84px; transform: translateX(-50%); display: flex; flex-direction: column; gap: 6px; align-items: center; pointer-events: none; }\n.x-toast { pointer-events: auto; cursor: pointer; max-width: min(420px, calc(100vw - 24px)); padding: 10px 14px; border-radius: 10px; background: var(--surface); color: var(--fg); border: 1px solid var(--accent); box-shadow: 0 8px 24px rgba(0,0,0,0.45); font-family: var(--font-body); font-size: 13px; display: flex; flex-direction: column; gap: 2px; }\n.x-toast b { font-size: 14px; }\n.x-rs { position: fixed; top: 0; bottom: 0; width: 8px; margin-right: -4px; z-index: 2147483003; cursor: ew-resize; touch-action: none; }\n.x-rs:hover, .x-rs.on { background: var(--accent); opacity: 0.35; }\n.x-rs[hidden] { display: none; }\n.row-form.mfopts { display: flex !important; }\n.x-fa { position: fixed; z-index: 2147482999; right: 14px; bottom: 96px; padding: 8px 14px; border-radius: 8px; border: 1px solid transparent; background: #2563eb; color: #fff; font-family: var(--font-body); font-size: 13px; font-weight: 700; cursor: pointer; }\n.x-fa:hover { background: #3b74f0; }\n.x-fa[hidden] { display: none; }\n.mini-h { cursor: grab; touch-action: none; }\n.mini-h { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 6px 8px; border-bottom: 1px solid var(--line); }\n.mini-btns { margin-left: auto; white-space: nowrap; }\n.mini .qbtns .atk { font-size: 18px; padding: 8px 18px; min-height: 42px; }\n.mini .qenergy { font-size: 11px; }\n.tips { position: fixed; right: 8px; bottom: 8px; z-index: 2147483001; width: min(390px, calc(100vw - 16px)); background: var(--surface); color: var(--fg); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); font-family: var(--font-body); font-size: 13px; line-height: 1.4; }\n.tips-sort { display: flex; gap: 6px; align-items: center; margin-bottom: 6px; }\n.tips-sort .btn { padding: 2px 10px; min-height: 0; font-size: 12px; }\n.tips-sort .dim { margin-left: auto; color: var(--muted); }\n.tip { padding: 6px 0; border-top: 1px solid var(--line); }\n.tip1 b { font-size: 14px; }\n.tip2 { display: flex; flex-wrap: wrap; gap: 2px 10px; font-size: 12px; }\n.tip .dim { color: var(--muted); }\n.mini-title { font-weight: 700; flex: 1; }\n.mini-btns { display: flex; gap: 4px; }\n.mini-btns button { padding: 2px 8px; min-height: 0; font-size: 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--fg); cursor: pointer; }\n.mini-b { padding: 8px 10px; }\n.mini .name { font-weight: 700; font-size: 16px; }\n.mini .qcard { border: 0; padding: 0; background: none; }\n.mini-b { max-height: 40vh; overflow: auto; }\n@media (max-width: 600px) {\n  .mini { width: min(300px, calc(100vw - 12px)); font-size: 12px; top: 4px; right: 4px; }\n  .mini .name { font-size: 14px; }\n  .mini-h { padding: 3px 6px; gap: 2px 6px; }\n  .mini-b { padding: 4px 8px; max-height: 30vh; }\n  .mini-btns button { padding: 1px 6px; font-size: 11px; }\n  .mini { width: min(230px, calc(100vw - 12px)); font-size: 11px; }\n  .mini .mini-title, .mini #mini-side, .mini #mini-full, .mini .uid, .mini .qmeta, .mini .qnext { display: none; }\n  .mini-h { flex-wrap: nowrap; justify-content: space-between; }\n  .mini .qenergy { font-size: 12px; font-weight: 700; }\n  .mini .who { display: flex; flex-wrap: wrap; gap: 2px 6px; align-items: center; }\n  .mini .name { font-size: 13px; }\n  .mini .qbtns { gap: 6px; flex-wrap: nowrap; margin-top: 3px; }\n  .mini .qbtns .atk { font-size: 14px; padding: 3px 12px; min-height: 28px; min-width: 0; flex: 1; text-align: center; }\n  .mini .qbtns .btn { min-height: 28px; padding: 2px 10px; font-size: 12px; }\n  .mini .qcard > div { margin-top: 2px; }\n  .tips { width: min(340px, calc(100vw - 12px)); right: 4px; bottom: 4px; font-size: 12px; }\n  .tips .mini-b { max-height: 32vh; padding: 2px 8px; }\n  .tip { padding: 3px 0; }\n  .tip1 b { font-size: 13px; }\n  .tip2 { font-size: 11px; gap: 0 8px; }\n  .tips-sort { margin-bottom: 2px; }\n  .x-open { padding: 4px 8px; font-size: 11px; bottom: 110px; opacity: 0.8; }\n}\n\n";
  var HTML = "<div class=\"app\">\n  <div class=\"topbar\" id=\"topbar\">\n    <div class=\"langsw\" role=\"group\" aria-label=\"Dil\">\n      <button type=\"button\" class=\"btn\" id=\"x-help\" title=\"Nas\u0131l kullan\u0131l\u0131r\" aria-label=\"Nas\u0131l kullan\u0131l\u0131r\" style=\"font-weight:700;min-width:30px\">?</button>\n      <button type=\"button\" class=\"btn\" data-lang=\"tr\" aria-label=\"T\u00fcrk\u00e7e\" title=\"T\u00fcrk\u00e7e\"><svg viewBox=\"0 0 30 20\" width=\"22\" height=\"15\" aria-hidden=\"true\" focusable=\"false\"><rect width=\"30\" height=\"20\" fill=\"#e30a17\"/><circle cx=\"11\" cy=\"10\" r=\"5\" fill=\"#fff\"/><circle cx=\"12.4\" cy=\"10\" r=\"4\" fill=\"#e30a17\"/><polygon points=\"13.90,10.00 15.71,9.35 15.77,7.43 16.94,8.95 18.78,8.41 17.70,10.00 18.78,11.59 16.94,11.05 15.77,12.57 15.71,10.65\" fill=\"#fff\"/></svg></button>\n      <button type=\"button\" class=\"btn\" data-lang=\"en\" aria-label=\"English\" title=\"English\"><svg viewBox=\"0 0 60 30\" width=\"22\" height=\"15\" aria-hidden=\"true\" focusable=\"false\"><rect width=\"60\" height=\"30\" fill=\"#012169\"/><path d=\"M0,0 L60,30 M60,0 L0,30\" stroke=\"#fff\" stroke-width=\"6\"/><path d=\"M0,0 L60,30 M60,0 L0,30\" stroke=\"#c8102e\" stroke-width=\"2\"/><path d=\"M30,0 V30 M0,15 H60\" stroke=\"#fff\" stroke-width=\"10\"/><path d=\"M30,0 V30 M0,15 H60\" stroke=\"#c8102e\" stroke-width=\"6\"/></svg></button>\n    </div>\n    <span class=\"tb-extra\"><button type=\"button\" class=\"btn\" id=\"x-mini\" data-mini=\"auto\" title=\"Mini pencere\">Mini pencere</button> <button type=\"button\" class=\"btn\" id=\"x-wide\" title=\"Geni\u015f\">Geni\u015f</button> <button type=\"button\" class=\"btn\" id=\"x-close\">Kapat &times;</button></span>\n  </div>\n  <section class=\"panel\" id=\"help-pane\" aria-label=\"Nas\u0131l kullan\u0131l\u0131r\" hidden></section>\n  <div class=\"view\" id=\"view-home\" hidden>\n    <header class=\"top\">\n      <div>\n        <p class=\"eyebrow\">Torn City</p>\n        <h1>Torn-Helper</h1>\n      </div>\n    </header>\n    <div class=\"strip\" id=\"home-strip\"></div>\n    <div class=\"tabs\" role=\"tablist\" id=\"h-tabs\" style=\"margin:8px 0 6px\">\n      <button type=\"button\" class=\"btn on\" data-htab=\"per\">Bireysel</button>\n      <button type=\"button\" class=\"btn\" data-htab=\"fac\">Faction</button>\n    </div>\n    <div class=\"modes\" id=\"hm-fac\" hidden>\n      <button type=\"button\" class=\"mode\" data-go=\"war\">\n        <span class=\"mode-t\">Ranked War modu</span>\n        <span class=\"mode-d\">Rakip faction \u00fcyelerini \u00e7eker, hastane s\u00fcresini canl\u0131 izler, FF'ye g\u00f6re s\u0131ralar ve s\u0131radaki hedefi verir.</span>\n        <span class=\"tag\" data-badge=\"war\" hidden></span>\n      </button>\n      <button type=\"button\" class=\"mode\" data-go=\"fac\">\n        <span class=\"mode-t\">Faction y\u00f6netimi</span>\n        <span class=\"mode-d\">War vuru\u015flar\u0131na g\u00f6re payout hesapla, \u00f6denenleri i\u015faretle, her \u00fcye i\u00e7in \u00f6deme sayfas\u0131n\u0131 a\u00e7.</span>\n        <span class=\"tag\" data-badge=\"fac\" hidden></span>\n      </button>\n    </div>\n    <div class=\"modes\" id=\"hm-per\">\n      <button type=\"button\" class=\"mode\" data-go=\"halloween\">\n        <span class=\"mode-t\">Hedef listesi</span>\n        <span class=\"mode-d\">Hedef listesi, s\u0131ra modu, tatl\u0131 sayac\u0131, mug takibi, kolay hedef bulucu ve networth etiketleri.</span>\n        <span class=\"tag\" data-badge=\"halloween\" hidden></span>\n      </button>\n      <button type=\"button\" class=\"mode\" data-go=\"trv\">\n        <span class=\"mode-t\">Yurtd\u0131\u015f\u0131 fiyatlar\u0131</span>\n        <span class=\"mode-d\">Yurtd\u0131\u015f\u0131 ma\u011faza stoklar\u0131n\u0131 Torn piyasa de\u011feriyle kar\u015f\u0131la\u015ft\u0131r\u0131r, u\u00e7u\u015f ba\u015f\u0131na ve saat ba\u015f\u0131na k\u00e2r\u0131 hesaplar.</span>\n        <span class=\"tag\" data-badge=\"trv\" hidden></span>\n      </button>\n    </div>\n    <details class=\"settings\" id=\"home-settings\"><summary>Ayarlar</summary>\n    <input type=\"search\" id=\"set-search\" class=\"set-search\" placeholder=\"Ayarlarda ara\u2026\" autocomplete=\"off\" aria-label=\"Ayarlarda ara\u2026\">\n    <p class=\"set-search-msg\" id=\"set-search-msg\" hidden>E\u015fle\u015fen ayar yok</p>\n    <div class=\"row-form us-only\" id=\"preset-row\" style=\"margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\">\n      <span class=\"dim\">Haz\u0131r profil:</span>\n      <button type=\"button\" class=\"btn\" id=\"preset-min\">Sade</button>\n      <button type=\"button\" class=\"btn\" id=\"preset-full\">Tam</button>\n      <button type=\"button\" class=\"btn\" id=\"preset-undo\" hidden>Geri al</button>\n    </div>\n    <p class=\"msg us-only\" id=\"preset-msg\" role=\"status\"></p>\n    <details class=\"setgrp\" id=\"set-tools\"><summary>Ara\u00e7lar</summary>\n    <div class=\"row-form us-only\" id=\"ver-row\" style=\"margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\">\n      <span class=\"dim\" id=\"ver-cur\"></span>\n      <button type=\"button\" class=\"btn\" id=\"ver-chk\">G\u00fcncellemeyi kontrol et</button>\n    </div>\n    <p class=\"msg us-only\" id=\"ver-msg\" role=\"status\"></p>\n    <div class=\"row-form us-only\" id=\"health-row\" style=\"margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\">\n      <span class=\"dim\">Sa\u011fl\u0131k kontrol\u00fc:</span>\n      <button type=\"button\" class=\"btn\" id=\"health-copy\">Raporu kopyala</button>\n    </div>\n    <p class=\"msg us-only\" id=\"health-msg\" role=\"status\"></p>\n    <div class=\"row-form us-only\" id=\"ldo-row\" style=\"margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\">\n      <span class=\"dim\">Te\u00e7hizat kay\u0131tlar\u0131:</span>\n      <button type=\"button\" class=\"btn\" id=\"ldo-copy\">JSON kopyala</button>\n      <button type=\"button\" class=\"btn\" id=\"ldo-clear\">Temizle</button>\n    </div>\n    <p class=\"msg us-only\" id=\"ldo-msg\" role=\"status\"></p>\n    <div class=\"row-form us-only\" id=\"bk-row\" style=\"margin:6px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\">\n      <span class=\"dim\">Yedek:</span>\n      <button type=\"button\" class=\"btn\" id=\"bk-save\">Yedek indir</button>\n      <button type=\"button\" class=\"btn\" id=\"bk-load\">Yedekten y\u00fckle</button>\n      <input type=\"file\" id=\"bk-file\" accept=\"application/json,.json\" hidden>\n    </div>\n    <p id=\"bk-msg\" class=\"msg us-only\" role=\"status\"></p>\n    </details>\n    <details class=\"setgrp\" open><summary>Genel</summary>\n    <label class=\"check\"><input type=\"checkbox\" id=\"mode-remember\"> Sonraki a\u00e7\u0131l\u0131\u015fta son kulland\u0131\u011f\u0131m modla ba\u015fla</label>\n    </details>\n    <details class=\"setgrp\"><summary>D\u00fc\u011fme g\u00f6stergeleri</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-dot\"> Enerji dolunca d\u00fc\u011fmede nokta g\u00f6ster (arka planda dakikada 1 istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-atk\"> Halloween s\u00fcrerken enerji 25 ve \u00fcst\u00fc olunca d\u00fc\u011fmenin yan\u0131nda Sald\u0131r g\u00f6ster (arka planda dakikada 1 istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ret\"> Faction \u00fcyene sald\u0131r\u0131l\u0131p hastaneye d\u00fc\u015ferse, sald\u0131ran avlanabilir durumdaysa d\u00fc\u011fmenin alt\u0131nda Retal g\u00f6ster (arka planda dakikada 2 istek)</label>\n    <label class=\"check us-only\"><span class=\"selrow\">Retal yoklama aral\u0131\u011f\u0131: <select class=\"opt-retsec\"><option value=\"30\">30 sn</option><option value=\"60\">60 sn</option></select></span></label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-keep\"> Sayfa yenilenince paneli a\u00e7\u0131k tut</label>\n    </details>\n    <details class=\"setgrp\"><summary>Bildirimler</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ntf\"> Bildirimleri a\u00e7 (ana anahtar). A\u015fa\u011f\u0131da se\u00e7medi\u011fin olay i\u00e7in bildirim gelmez (arka planda dakikada 2 istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ntfen\"> Enerji dolunca bildir</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ntfdr\"> \u0130la\u00e7 cooldown bitince bildir</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ntfmd\"> T\u0131bbi (Medical) cooldown bitince bildir</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ntfbs\"> Booster cooldown bitince bildir</label>\n    <label class=\"check us-only\"><span class=\"selrow\">Cooldown bitmeden \u00f6nce de uyar: <select class=\"opt-cdpre\"><option value=\"0\">Kapal\u0131</option><option value=\"2\">2 dk \u00f6nce</option><option value=\"5\">5 dk \u00f6nce</option><option value=\"10\">10 dk \u00f6nce</option><option value=\"15\">15 dk \u00f6nce</option></select> (yukar\u0131daki cooldown bildirimi a\u00e7\u0131kken \u00e7al\u0131\u015f\u0131r)</span></label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-chain\"> Chain bitmeden uyar</label>\n    <label class=\"check us-only\"><span class=\"selrow\">Chain uyar\u0131 s\u00fcresi: <select class=\"opt-chainsec\"><option value=\"30\">30 sn</option><option value=\"60\">60 sn</option><option value=\"90\">90 sn</option></select></span></label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-hosp\"> Rakip hastaneden \u00e7\u0131kmadan uyar</label>\n    <label class=\"check us-only\"><span class=\"selrow\">Hastane uyar\u0131 s\u00fcresi: <select class=\"opt-hospsec\"><option value=\"15\">15 sn</option><option value=\"30\">30 sn</option><option value=\"45\">45 sn</option></select></span></label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sound\"> Uyar\u0131larda ses \u00e7al</label>\n    <div class=\"row-form us-only-row\"><button type=\"button\" class=\"btn us-only opt-test\">Bildirimi dene</button></div>\n    <div class=\"row-form us-only-row\"><button type=\"button\" class=\"btn us-only opt-sndpick\">\u00d6zel ses se\u00e7</button><button type=\"button\" class=\"btn us-only opt-sndclear\">Varsay\u0131lan sesi kullan</button><input type=\"file\" class=\"opt-sndfile\" accept=\"audio/*\" hidden></div>\n    <p class=\"msg opt-sndmsg\" role=\"status\"></p>\n    </details>\n    <details class=\"setgrp\"><summary>Kenar \u00e7ubu\u011fu</summary>\n    <details class=\"setsub\"><summary>Bilgi sat\u0131rlar\u0131</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbcd\"> Kenar \u00e7ubu\u011funa ila\u00e7, t\u0131bbi ve booster cooldown s\u00fcrelerini yaz (30 sn'de bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbtct\"> Kenar \u00e7ubu\u011funa TCT (Torn sunucu saati) saatini yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbad\"> Kenar \u00e7ubu\u011funa \u015firket ba\u011f\u0131ml\u0131l\u0131\u011f\u0131n\u0131 (Company Addiction) yaz (10 dakikada bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbrw\"> Kenar \u00e7ubu\u011funa Ranked War sayac\u0131n\u0131 yaz (2 dakikada bir istek, faction yetkisi gerekir)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbrm\"> Kenar \u00e7ubu\u011funa hat\u0131rlat\u0131c\u0131lar\u0131 yaz: Nerve Refill ve Bank yat\u0131r\u0131m\u0131 (5 dakikada bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbpv\"> Kenar \u00e7ubu\u011funda puan\u0131n yan\u0131na piyasa de\u011ferini yaz (5 dakikada bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sboc\"> Kenar \u00e7ubu\u011funa OC (organize su\u00e7) s\u00fcresini yaz (2 dakikada bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbvi\"> Kenar \u00e7ubu\u011funa vir\u00fcs kodlama sayac\u0131n\u0131 yaz (2 dakikada bir istek)</label>\n    </details>\n    <details class=\"setsub\"><summary>Gizle ve sadele\u015ftir</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-hdtu\"> Sayfa ba\u015fl\u0131\u011f\u0131ndaki Tutorial d\u00fc\u011fmesini ve \u00f6\u011fretici kutular\u0131n\u0131 gizle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-hdlu\"> Seviye atlama (Level Upgrade) ba\u011flant\u0131lar\u0131n\u0131 gizle. Level Up sayfas\u0131na yine adresten gidebilirsin</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-hdlv\"> Sayfa ba\u015fl\u0131\u011f\u0131ndaki \"Leave\" ba\u011flant\u0131lar\u0131n\u0131 gizle (Leave Faction, i\u015ften ayr\u0131l vb.)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbhi\"> Kenar \u00e7ubu\u011fundaki durum ikonlar\u0131n\u0131 gizle (cooldown s\u00fcreleri kal\u0131r)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbhg\"> Kenar \u00e7ubu\u011funda Gym sat\u0131r\u0131ndaki vurguyu gizle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbhn\"> Kenar \u00e7ubu\u011funda Newspaper sat\u0131r\u0131ndaki vurguyu gizle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbca\"> Kenar \u00e7ubu\u011fundaki Areas listesini daralt\u0131labilir yap</label>\n    </details>\n    <details class=\"setsub\"><summary>Ara\u00e7lar ve g\u00f6r\u00fcn\u00fcm</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbl\"> Kenar \u00e7ubu\u011funda bar'lara t\u0131klay\u0131nca ilgili sayfaya git (Energy: Gym, Nerve: Alkol, Happy: \u015eeker, Life: T\u0131bbi e\u015fyalar)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sbnote\"> Kenar \u00e7ubu\u011funa not kutusu ekle (notlar t\u00fcm sekmelerde ortak)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-sblk\"> Kenar \u00e7ubu\u011funa kendi ba\u011flant\u0131lar\u0131n\u0131 ekleyebildi\u011fin bir liste koy</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-alft\"> Torn sayfas\u0131n\u0131 sola yasla</label>\n    </details>\n    </details>\n    <details class=\"setgrp\"><summary>Item Market ve Bazaar</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-chp\"> Item Market ilanlar\u0131nda piyasa ortalamas\u0131ndan ucuz olanlar\u0131 ye\u015file boya</label>\n    <div class=\"row-form mfopts\"><label class=\"field f-num\"><span>Ucuzluk e\u015fi\u011fi (%)</span><input class=\"mono opt-chppct\" type=\"number\" min=\"1\" max=\"99\"></label></div>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-bzm\"> Bazaar'da her \u00fcr\u00fcn\u00fcn alt\u0131na piyasa ortalamas\u0131n\u0131 ve tahmini k\u00e2r\u0131 yaz, ucuz olanlar\u0131 ye\u015fil \u00e7er\u00e7eveyle boya (Ucuzluk e\u015fi\u011fini kullan\u0131r)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-bzt\"> Bazaar'da sat\u0131n alma panelinde adet \u00d7 fiyat toplam\u0131n\u0131 canl\u0131 g\u00f6ster</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-nocf\"> Item Market'te BUY'a bast\u0131ktan sonra \u00e7\u0131kan onay kutusunu otomatik \"Yes\" yap. Dikkat: yanl\u0131\u015f t\u0131klama tek t\u0131kla sat\u0131n almaya d\u00f6n\u00fc\u015f\u00fcr</label>\n    <div class=\"row-form mfopts\"><label class=\"field f-num\"><span>Bu tutar\u0131n \u00fcst\u00fcnde onay\u0131 bana b\u0131rak ($)</span><input class=\"mono opt-cfmax\" type=\"number\" min=\"0\" step=\"1\"></label></div>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ilk\"> Item Locker: Item Market \u00fcr\u00fcn ekleme sayfas\u0131nda her \u00fcr\u00fcne kilit d\u00fc\u011fmesi koy, kilitli \u00fcr\u00fcn listelenemez (Market Filler a\u00e7\u0131kken \u00e7al\u0131\u015f\u0131r)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-mf\"> Item Market'te her \u00fcr\u00fcne Doldur d\u00fc\u011fmesi ekle (fiyat ve adedi yazar, listeleme d\u00fc\u011fmesine basmaz)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-mfwarn\"> Silah ve z\u0131rhta fiyat uyar\u0131s\u0131n\u0131 g\u00f6ster (fiyat en ucuz ilana g\u00f6re yaz\u0131l\u0131r)</label>\n    <div class=\"row-form mfopts\">\n      <label class=\"field f-num\"><span>Alt\u0131na in ($)</span><input class=\"mono opt-mfunder\" type=\"number\" min=\"0\" step=\"1\"></label>\n      <label class=\"field\"><span>Fiyat kayna\u011f\u0131</span><select class=\"opt-mfsrc\"><option value=\"lowest\">En ucuz ilan</option><option value=\"avg\">Ortalama fiyat</option></select></label>\n      <label class=\"field\"><span>Adet</span><select class=\"opt-mfqty\"><option value=\"all\">Hepsi</option><option value=\"keep\">Bir k\u0131sm\u0131n\u0131 sakla</option><option value=\"fixed\">Sabit adet</option><option value=\"none\">Dokunma</option></select></label>\n      <label class=\"field f-num\"><span>Adet say\u0131s\u0131</span><input class=\"mono opt-mfn\" type=\"number\" min=\"0\"></label>\n      <label class=\"field f-num\"><span>Alt s\u0131n\u0131r (% ortalama)</span><input class=\"mono opt-mffloor\" type=\"number\" min=\"0\" max=\"100\"></label>\n    </div>\n    </details>\n    <details class=\"setgrp\"><summary>Di\u011fer sayfalar</summary>\n    <details class=\"setsub\"><summary>Profil ve sald\u0131r\u0131</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-stk\"> Profil sayfas\u0131na \"Stake out\" d\u00fc\u011fmesi ekle: oyuncu hastaneden \u00e7\u0131k\u0131nca, Torn'a inince ya da durumu Okay olunca bildirim ver (30 saniyede bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-fcx\"> Kendi factionundan birinin profilinde Attack d\u00fc\u011fmesinin \u00fcst\u00fcne \u00e7arp\u0131 koy ve uyar\u0131 yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ahs\"> Profil sayfas\u0131nda seninle bu oyuncu aras\u0131ndaki sald\u0131r\u0131 ge\u00e7mi\u015fini yaz (ka\u00e7 kez, kazan\u00e7, son sald\u0131r\u0131); veriler API'den bir kez \u00e7ekilip taray\u0131c\u0131da saklan\u0131r</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-npc\"> Kenar \u00e7ubu\u011funa NPC Loot ekle: Duke, Leslie, Jimmy, Fernando, Tiny, Scrooge i\u00e7in hastaneden \u00e7\u0131k\u0131\u015f s\u00fcresi ve loot seviyesi (API)</label>\n    </details>\n    <details class=\"setsub\"><summary>Su\u00e7lar, OC ve hapishane</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-crm\"> Crimes sayfas\u0131nda her se\u00e7ene\u011fin alt\u0131na kay\u0131tl\u0131 denemelere g\u00f6re ortalama $/nerve ve ba\u015far\u0131 oran\u0131n\u0131 yaz (veri bu taray\u0131c\u0131da kal\u0131c\u0131 saklan\u0131r, su\u00e7 ba\u015f\u0131na s\u0131f\u0131rlanabilir)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ocs\"> Faction crimes (OC) sayfas\u0131nda her su\u00e7un alt\u0131na slot ba\u015far\u0131 \u015fanslar\u0131n\u0131n ortalamas\u0131n\u0131 ve en zay\u0131f halkay\u0131 yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-jlf\"> Hapishane sayfas\u0131na filtre ekle: seviye, kalan s\u00fcre (saat) ve FF aral\u0131\u011f\u0131na g\u00f6re listeyi daralt</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-jlb\"> Hapishanede BUST onay kutusunu otomatik \"Yes\" yap. Dikkat: yanl\u0131\u015f t\u0131klama tek t\u0131kla 5 nerve harcat\u0131r. Bail (kefalet) onay\u0131na dokunmaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-bnf\"> Bounty sayfas\u0131na filtre ekle: en d\u00fc\u015f\u00fck \u00f6d\u00fcl, seviye aral\u0131\u011f\u0131 ve duruma g\u00f6re (Okay, Hospital, Abroad vb.) gizle</label>\n    </details>\n    <details class=\"setsub\"><summary>Merit ve \u00f6d\u00fcller</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-gye\"> Gym sayfas\u0131nda her stat\u0131n alt\u0131na tahmini kazan\u00e7 g\u00f6ster (son antrenmandan \u00f6\u011frenir)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-spk\"> Supply pack / kutu a\u00e7ma animasyonunu gizle ve k\u0131salt</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ldo\"> Sald\u0131r\u0131 sayfas\u0131nda rakibin son g\u00f6r\u00fclen te\u00e7hizat\u0131n\u0131 g\u00f6ster (bu cihazda kaydedilir)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-abs\"> Yurtd\u0131\u015f\u0131 ma\u011fazada \u00fcr\u00fcnlerin alt\u0131na piyasa de\u011feri ve k\u00e2r yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-stkm\"> Hisse Buy/Sell kutusuna \"$ miktar\" alan\u0131 ekle (hisse adedini otomatik hesaplar)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-pay\"> Profilde Age (g\u00fcn) alt\u0131na y\u0131l kar\u015f\u0131l\u0131\u011f\u0131n\u0131 yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-mpl\"> Mini profilde oyuncunun son aktif olma zaman\u0131n\u0131 yaz (mini profili a\u00e7\u0131nca bir API iste\u011fi)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-jpt\"> Job/Company ipucuna i\u015f puan\u0131n\u0131 yaz (30 dk'da bir API iste\u011fi)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-prp\"> M\u00fclkler sayfas\u0131nda de\u011fer/Happy yaz, oturdu\u011fun ve kiras\u0131 bitmek \u00fczere olan m\u00fclk\u00fc vurgula, kalan kira g\u00fcn\u00fcne g\u00f6re filtre ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-thm\"> \u00dcst \u00e7ubu\u011fa H\u0131zl\u0131 Market d\u00fc\u011fmesi ekle (Item Market e\u015fya arama; e\u015fya listesi i\u00e7in saatte bir API iste\u011fi)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ivp\"> Envanterde (Items sayfas\u0131) e\u015fya ad\u0131n\u0131n yan\u0131na Item Market'teki en ucuz ilan fiyat\u0131n\u0131 yaz (ekranda g\u00f6r\u00fcnen her e\u015fya i\u00e7in bir API iste\u011fi, 20 dk \u00f6nbellek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-chl\"> Sohbette oyuncu ad\u0131n\u0131n yan\u0131na sald\u0131r / mesaj / \u00f6d\u00fcl ba\u011flant\u0131lar\u0131 ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-chn\"> Sohbette a\u015fa\u011f\u0131daki kelimeler ge\u00e7en mesajlar\u0131 vurgula ve yeni gelince bildir</label>\n    <label class=\"field us-only\"><span>Sohbet kelimeleri (virg\u00fclle ay\u0131r, bo\u015fsa ad\u0131n)</span><input class=\"mono opt-chw\" type=\"text\" maxlength=\"200\" placeholder=\"YinxYang, chain, oc\"></label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-chs\"> Sohbette g\u00f6r\u00fclen mesajlarda arama (\u00fcst \u00e7ubukta SohbetAra; mesajlar sadece bu cihazda tutulur)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-cht\"> \u00dcst \u00e7ubu\u011fa Sohbeti gizle / g\u00f6ster d\u00fc\u011fmesi ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-rcr\"> \xdcst \xe7ubu\u011fa OyuncuBul d\xfc\u011fmesi ekle (yeni, factions\u0131z, aktif oyuncular\u0131 bulur ve mesaj haz\u0131rlar; G\xf6nder'e sen basars\u0131n)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-chr\"> Sohbet kutular\u0131n\u0131n sol \u00fcst k\u00f6\u015fesine boyutland\u0131rma tutamac\u0131 ekle (s\u00fcr\u00fckleyerek b\u00fcy\u00fct/k\u00fc\u00e7\u00fclt, boyut hat\u0131rlan\u0131r)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-cha\"> Sohbette mesaj yazarken @ ile ba\u015flayan ismi bu sohbette g\u00f6r\u00fcnen oyunculardan tamamla (Tab ile se\u00e7)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ctt\"> Takas (Trade) sohbetinin ba\u015fl\u0131\u011f\u0131na bir sonraki mesaja kalan s\u00fcreyi yaz</label>\n    <div class=\"row-form\"><label class=\"field f-num\"><span>Takas mesaj aral\u0131\u011f\u0131 (sn)</span><input class=\"mono opt-cttsec\" type=\"number\" min=\"5\" max=\"600\"></label></div>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ctr\"> \u015eirket \u00e7al\u0131\u015fanlar\u0131 sayfas\u0131nda listenin \u00fcst\u00fcne \"Hepsini e\u011fit\" d\u00fc\u011fmesi ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-msm\"> Duke g\u00f6rev sayfas\u0131nda her g\u00f6revin \u00fcst\u00fcne ne istendi\u011fini g\u00f6steren \u00f6zet kutusu ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-bse\"> Ana sayfada Battle Stats kutusunun alt\u0131na modifier dahil (ila\u00e7 vb.) g\u00fcncel stat penceresi ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-mtr\"> Kenar \u00e7ubu\u011funda Merits sat\u0131r\u0131n\u0131n alt\u0131na Merit Tracker ekle: t\u0131klay\u0131nca merit durumunu g\u00f6steren a\u00e7\u0131l\u0131r pencere (API)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-mta\"> Merit Tracker: bulundu\u011fun sayfayla ilgili \u00f6d\u00fcllerin (u\u00e7u\u015f, sald\u0131r\u0131, gym, crimes...) ilerlemesini otomatik k\u00fc\u00e7\u00fck pencerede g\u00f6ster</label>\n    </details>\n    <details class=\"setsub\"><summary>Ma\u011faza, m\u00fclk ve takas</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-shp\"> NPC ma\u011fazalar\u0131nda (Super Store vb.) her \u00fcr\u00fcn\u00fcn alt\u0131na Item Market'teki en ucuz ilan fiyat\u0131n\u0131 ve tahmini k\u00e2r\u0131 yaz (\u00fcr\u00fcn ba\u015f\u0131na bir istek)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-rnt\"> M\u00fclk\u00fc Rental Market'e koyarken en ucuz ilan\u0131n g\u00fcnl\u00fck fiyat\u0131n\u0131 otomatik yaz, g\u00fcn say\u0131s\u0131 de\u011fi\u015fince toplam\u0131 g\u00fcncelle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-trvl\"> Trade sayfas\u0131nda iki taraf\u0131n toplam de\u011ferini yaz (e\u015fya piyasa de\u011feri + para)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-trtm\"> Trade sayfas\u0131nda biti\u015f s\u00fcresini saniyeli geri say\u0131m ve biti\u015f saatiyle g\u00f6ster</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-stk2\"> Borsa sayfas\u0131nda her hissenin alt\u0131na blok maliyeti, \u00f6deme s\u0131kl\u0131\u011f\u0131 ve g\u00fcnl\u00fck getiriyi yaz (yaln\u0131zca veri; API ile)</label>\n    </details>\n    <details class=\"setsub\"><summary>Gym, \u015firket ve e\u015fyalar</summary>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-gys\"> Gym sayfas\u0131nda uzman gymler (Balboas, Frontline, Gym 3000 vb.) i\u00e7in eksik stat hesab\u0131 ve se\u00e7im kutusu ekle</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-cst\"> \u015eirket Stock Shipments formuna otomatik sipari\u015f ekle: hedef g\u00fcn say\u0131s\u0131na g\u00f6re eksik sto\u011fu hesaplay\u0131p miktarlar\u0131 doldurur (depo kapasitesini a\u015fmaz)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-wrp\"> War raporunda kazan\u0131lan \u00f6d\u00fcllerin piyasa de\u011ferini g\u00f6ster</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-hov\"> Oyuncu ad\u0131n\u0131n \u00fczerine gelince mini profil kart\u0131 g\u00f6ster (bilgisayar)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-cty\"> \u015eehir haritas\u0131nda yerdeki itemleri b\u00fcy\u00fct, ad\u0131n\u0131 ve de\u011ferini g\u00f6ster</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-fjn\"> Faction'a yeni biri kat\u0131l\u0131nca bildir (sohbette mavi sat\u0131r)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-ctn\"> Christmas Town: itemleri, sand\u0131klar\u0131 ve NPC\u0027leri vurgula</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-xms\"> Noel / y\u0131lba\u015f\u0131 temas\u0131 (1 Aral\u0131k \u2013 5 Ocak aras\u0131 kendili\u011finden a\u00e7\u0131l\u0131r ve kapan\u0131r)</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-cps\"> \u015eirket profillerinde iki \u00e7er\u00e7evenin aras\u0131nda hangi y\u0131ld\u0131zda hangi \u00f6zelli\u011fin a\u00e7\u0131ld\u0131\u011f\u0131n\u0131 g\u00f6ster</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-wbn\"> E\u015fyalar sayfas\u0131nda silahlar\u0131n bonus a\u00e7\u0131klamas\u0131n\u0131 (Parry, Penetrate vb.) \u00fcst\u00fcne gelmeden, \u00fcr\u00fcn ad\u0131n\u0131n alt\u0131na yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-dd\"> E\u015fyalar sayfas\u0131nda ila\u00e7lar\u0131n etkisini \u00fcr\u00fcn ad\u0131n\u0131n yan\u0131na yaz</label>\n    <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-nwl\"> Ana sayfada Networth sat\u0131r\u0131n\u0131n alt\u0131na canl\u0131 networth ve \"i\" ile a\u00e7\u0131lan d\u00f6k\u00fcm ekle (5 dakikada bir istek)</label>\n    </details>\n    </details>\n    </details>\n    <div id=\"key-host-home\" class=\"keyhost\"></div>\n  </div>\n\n  <div class=\"view\" id=\"view-war\" hidden>\n    <div class=\"backrow\"><button type=\"button\" class=\"link\" data-go=\"home\">&larr; Modlar</button></div>\n    <header class=\"top\">\n      <div>\n        <p class=\"eyebrow\">Torn City</p>\n        <h1>Ranked War</h1>\n      </div>\n      <dl class=\"stats\" aria-label=\"\u00d6zet\">\n        <div><dt>\u00fcye</dt><dd id=\"w-total\">0</dd></div>\n        <div><dt>sald\u0131r\u0131ya haz\u0131r</dt><dd id=\"w-ready\">0</dd></div>\n        <div><dt>hastanede</dt><dd id=\"w-hosp\">0</dd></div>\n      </dl>\n    </header>\n\n    <section class=\"panel\" aria-label=\"Rakip faction\">\n      <h2>Rakip faction</h2>\n      <div class=\"row-form\">\n        <label class=\"field\" style=\"flex:1 1 240px\"><span>Faction ID veya profil linki</span><input id=\"w-fid\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"\u00f6r. 12345\"></label>\n        <button type=\"button\" class=\"btn primary\" id=\"w-load\">\u00dcyeleri \u00e7ek</button>\n        <button type=\"button\" class=\"btn\" id=\"w-clear\" title=\"Rakip factionu, \u00fcye listesini ve war skorunu temizler\">Rakibi temizle</button>\n        <label class=\"check\"><input type=\"checkbox\" id=\"w-auto\" checked> Otomatik yenile (20 sn)</label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"w-keys\"> Klavye: Enter sald\u0131r\u0131r, S atlar</label>\n      </div>\n      <div class=\"row-form\">\n      </div>\n      <p id=\"w-msg\" class=\"msg\" role=\"status\"></p>\n      <p class=\"hint\" style=\"margin-top:0\">Faction ID'si, faction profil sayfas\u0131n\u0131n adresinde ID= ile ba\u015flayan say\u0131d\u0131r. \u00dcye listesi tek istekle gelir, bu y\u00fczden durumlar s\u0131k yenilenebilir. Sald\u0131r\u0131 sayac\u0131 yaln\u0131zca bu sayfadan bas\u0131lan Sald\u0131r d\u00fc\u011fmelerini sayar.</p>\n    </section>\n\n    <section class=\"panel\" id=\"w-scorebox\" aria-label=\"War skoru\" hidden>\n      <h2>War skoru</h2>\n      <div id=\"w-score\"></div>\n    </section>\n\n    <div id=\"key-host-war\" class=\"keyhost\"></div>\n\n    <section class=\"panel\" id=\"w-queue\" aria-label=\"S\u0131radaki hedef\">\n      <div class=\"qhead\"><h2>S\u0131radaki hedef</h2><span id=\"w-energy\" class=\"qenergy\" hidden></span></div>\n      <div id=\"w-card\"></div>\n      <div class=\"row-form\" style=\"margin-top:12px\">\n        <button type=\"button\" class=\"btn us-only\" data-mini=\"war\">Mini pencereye ge\u00e7</button>\n        <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-same\" checked> Sald\u0131r\u0131y\u0131 ayn\u0131 sekmede a\u00e7 ve mini pencereye ge\u00e7</label>\n      </div>\n      <p id=\"w-info\" class=\"hint\"></p>\n    </section>\n\n    <section class=\"tools\" aria-label=\"S\u00fczge\u00e7ler\">\n      <label class=\"field f-num\"><span>Min FF</span><input id=\"w-ffmin\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" value=\"2\"></label>\n      <label class=\"field f-num\"><span>Maks FF</span><input id=\"w-ffmax\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" value=\"3\"></label>\n      <label class=\"field f-sort\"><span>S\u0131ralama</span>\n        <select id=\"w-sort\">\n          <option value=\"ffdesc\">FF y\u00fcksek \u00f6nce (daha \u00e7ok respect)</option>\n          <option value=\"ffasc\">FF d\u00fc\u015f\u00fck \u00f6nce (daha kolay)</option>\n          <option value=\"hosp\">Hastaneden \u00e7\u0131k\u0131\u015f\u0131 yak\u0131n \u00f6nce</option>\n          <option value=\"level\">Seviye (y\u00fcksek \u00f6nce)</option>\n          <option value=\"name\">\u0130sme g\u00f6re</option>\n        </select>\n      </label>\n      <label class=\"field f-num\" style=\"flex:0 1 130px\"><span>Ayn\u0131 hedefe ara (sn)</span><input id=\"w-gap\" class=\"mono\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" value=\"30\"></label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"w-okay\" checked> Sadece sald\u0131r\u0131labilir</label>\n    </section>\n\n    <p id=\"w-count\" class=\"status\"></p>\n    <ul id=\"w-list\" class=\"list\" hidden></ul>\n    <div id=\"w-empty\" class=\"empty\">\n      <h2>Rakip faction y\u00fcklenmedi</h2>\n      <p>Yukar\u0131ya rakip faction'\u0131n ID'sini yaz\u0131p \"\u00dcyeleri \u00e7ek\"e bas. Torn API anahtar\u0131n\u0131 a\u015fa\u011f\u0131daki b\u00f6l\u00fcmden kaydetmen gerekir.</p>\n      <p>FF de\u011ferleri i\u00e7in FF Scouter anahtar\u0131 da gerekir. Yoksa liste FF olmadan gelir.</p>\n    </div>\n\n    <section class=\"panel\" aria-label=\"Sava\u015f sayac\u0131\">\n      <h2>Sava\u015f sayac\u0131</h2>\n      <div class=\"row-form\">\n        <div class=\"mystats\" id=\"w-stats\"></div>\n        <button type=\"button\" class=\"btn\" id=\"w-reset\">Sayac\u0131 s\u0131f\u0131rla</button>\n      </div>\n    </section>\n  </div>\n\n  <div class=\"view\" id=\"view-trv\" hidden>\n    <div class=\"backrow\"><button type=\"button\" class=\"link\" data-go=\"home\">&larr; Modlar</button></div>\n    <header class=\"top\">\n      <div><p class=\"eyebrow\">Torn City</p><h1>Yurtd\u0131\u015f\u0131 fiyatlar\u0131</h1></div>\n      <dl class=\"stats\" aria-label=\"\u00d6zet\">\n        <div><dt>\u00fcr\u00fcn</dt><dd id=\"t-n\">0</dd></div>\n        <div><dt>k\u00e2rl\u0131</dt><dd id=\"t-pos\">0</dd></div>\n        <div><dt>en iyi k\u00e2r/saat</dt><dd id=\"t-best\">-</dd></div>\n      </dl>\n    </header>\n    <div id=\"key-host-trv\" class=\"keyhost\"></div>\n    <section class=\"panel\" aria-label=\"Ayarlar\">\n      <h2>Hesap ayarlar\u0131</h2>\n      <div class=\"row-form\">\n        <label class=\"field f-num\"><span>Ta\u015f\u0131ma kapasitesi</span><input id=\"t-cap\" class=\"mono\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" value=\"15\"></label>\n        <label class=\"field f-num\"><span>U\u00e7u\u015f t\u00fcr\u00fc</span>\n          <select id=\"t-fly\">\n            <option value=\"auto\">Oto (sayfadan)</option>\n            <option value=\"1\">Standart</option>\n            <option value=\"0.7\">Airstrip (yakla\u015f\u0131k -30%)</option>\n            <option value=\"0.5\">WLT (yakla\u015f\u0131k -50%)</option>\n            <option value=\"0.3\">Business (yakla\u015f\u0131k -70%)</option>\n          </select>\n        </label>\n        <label class=\"field f-num\"><span>B\u00fct\u00e7e (bo\u015f = s\u0131n\u0131rs\u0131z)</span><input id=\"t-budget\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"\u00f6r. 50m\"></label>\n        <button type=\"button\" class=\"btn\" id=\"t-wallet\">C\u00fczdan\u0131m\u0131 al</button>\n        <label class=\"field f-num\" hidden><span>Sat\u0131\u015f kesintisi %</span><input id=\"t-fee\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" value=\"5\"></label>\n        <label class=\"field f-num\"><span>\u00dclke</span><select id=\"t-country\"><option value=\"\">Hepsi</option></select></label>\n        <label class=\"field f-sort\"><span>S\u0131ralama</span>\n          <select id=\"t-sort\">\n            <option value=\"hour\">K\u00e2r / saat</option>\n            <option value=\"trip\">K\u00e2r / u\u00e7u\u015f</option>\n            <option value=\"unit\">Adet ba\u015f\u0131na k\u00e2r</option>\n            <option value=\"qty\">Stok</option>\n          </select>\n        </label>\n      </div>\n      <div class=\"row-form\">\n        <label class=\"check us-only\"><input type=\"checkbox\" id=\"t-capauto\" checked> Kapasiteyi u\u00e7u\u015f sayfas\u0131ndan oku <span class=\"dim\" id=\"t-capnote\"></span></label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"t-onlypos\" checked> Sadece k\u00e2rl\u0131lar</label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"t-instock\" checked> Sadece stokta olanlar</label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"t-auto\"> Otomatik yenile (60 sn)</label>\n        <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-tips\" checked> U\u00e7u\u015f sayfas\u0131nda \u00f6nerileri otomatik a\u00e7</label>\n        <button type=\"button\" class=\"btn primary\" id=\"t-load\">Verileri \u00e7ek</button>\n      </div>\n      <p id=\"t-msg\" class=\"msg\" role=\"status\"></p>\n      <p class=\"hint\" style=\"margin-top:0\">Stok ve al\u0131\u015f fiyatlar\u0131 herkese a\u00e7\u0131k topluluk servislerinden (Prombot, yedek olarak YATA) gelir. Torn taraf\u0131ndaki de\u011fer, Torn'un verdi\u011fi ortalama piyasa de\u011feridir. Pazardaki ger\u00e7ek en ucuz ilan farkl\u0131 olabilir. U\u00e7u\u015f t\u00fcr\u00fc seyahat sayfas\u0131ndan otomatik okunur, se\u00e7ilmediyse standart s\u00fcre kullan\u0131l\u0131r. Kapasiteyi kendin gir.</p>\n    </section>\n    <div id=\"t-buys\" class=\"fcard\" hidden></div>\n    <p id=\"t-count\" class=\"status\"></p>\n    <div id=\"t-list\" class=\"fcard\" hidden></div>\n  </div>\n\n  <div class=\"view\" id=\"view-fac\" hidden>\n    <div class=\"backrow\"><button type=\"button\" class=\"link\" data-go=\"home\">&larr; Modlar</button></div>\n    <header class=\"top\">\n      <div><p class=\"eyebrow\">Torn City</p><h1>Faction y\u00f6netimi</h1></div>\n      <dl class=\"stats\" aria-label=\"\u00d6zet\">\n        <div><dt>\u00fcye</dt><dd id=\"f-n\">0</dd></div>\n        <div><dt>toplam vuru\u015f</dt><dd id=\"f-hits\">0</dd></div>\n        <div><dt>kalan \u00f6deme</dt><dd id=\"f-left\">$0</dd></div>\n      </dl>\n    </header>\n    <div id=\"key-host-fac\" class=\"keyhost\"></div>\n    <div class=\"tabs\" role=\"tablist\" id=\"f-tabs\">\n      <button type=\"button\" class=\"btn on\" data-ftab=\"war\">War payout</button>\n      <button type=\"button\" class=\"btn\" data-ftab=\"mem\">\u00dcyeler</button>\n      <button type=\"button\" class=\"btn\" data-ftab=\"oc\">OC takibi</button>\n      <button type=\"button\" class=\"btn\" data-ftab=\"rec\">Recruit</button>\n    </div>\n    <div class=\"fpane\" data-pane=\"war\">\n\n    <section class=\"panel\" aria-label=\"War vuru\u015flar\u0131\">\n      <h2>War payout</h2>\n      <div class=\"row-form\">\n        <label class=\"field\" style=\"flex:1 1 150px\"><span>Faction ID (bo\u015fsa kendin)</span><input id=\"f-fid\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"otomatik\"></label>\n        <label class=\"field\" style=\"flex:1 1 150px\"><span>War ID / rapor ID</span><input id=\"f-war\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"\u00f6r. 12345\"></label>\n        <button type=\"button\" class=\"btn primary\" id=\"f-load\">Vuru\u015flar\u0131 \u00e7ek</button>\n      </div>\n      <p id=\"f-msg\" class=\"msg\" role=\"status\"></p>\n      <details>\n        <summary>API \u00e7al\u0131\u015fmazsa elle yap\u0131\u015ft\u0131r</summary>\n        <p class=\"hint\">Her sat\u0131ra bir \u00fcye: <code>ID \u0130sim vuru\u015f</code> ya da <code>\u0130sim vuru\u015f</code>. Sat\u0131rlar mevcut listeye eklenir.</p>\n        <textarea id=\"f-paste\" rows=\"5\" class=\"mono\" style=\"width:100%\"></textarea>\n        <button type=\"button\" class=\"btn\" id=\"f-paste-go\">Listeye ekle</button>\n      </details>\n    </section>\n\n    <section class=\"tools\" aria-label=\"\u00d6deme ayarlar\u0131\">\n      <label class=\"field f-num\"><span>Vuru\u015f ba\u015f\u0131 \u00fccret</span><input id=\"f-rate\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"\u00f6r. 250k\"></label>\n      <label class=\"field f-num\"><span>Min. vuru\u015f</span><input id=\"f-min\" class=\"mono\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" value=\"0\"></label>\n      <label class=\"field f-num\"><span>Havuz (\u00fccreti hesaplat)</span><input id=\"f-pool\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"\u00f6r. 500m\"></label>\n      <button type=\"button\" class=\"btn\" id=\"f-pool-go\">Havuzdan \u00fccreti hesapla</button>\n    </section>\n\n    <div id=\"f-list\"></div>\n    <p id=\"f-empty\" class=\"hint\">Hen\u00fcz \u00fcye yok. Vuru\u015flar\u0131 \u00e7ek ya da elle yap\u0131\u015ft\u0131r.</p>\n    <div class=\"row-form\">\n      <button type=\"button\" class=\"btn\" id=\"f-copy\">\u00d6deme listesini kopyala</button>\n      <button type=\"button\" class=\"btn\" id=\"f-unpaid\">\u00d6dendileri s\u0131f\u0131rla</button>\n      <button type=\"button\" class=\"btn\" id=\"f-clear\">Listeyi temizle</button>\n      <a class=\"link\" id=\"f-vault\" href=\"https://www.torn.com/factions.php?step=your#/tab=controls\" target=\"_blank\" rel=\"noopener noreferrer\">Faction kontrol sayfas\u0131</a>\n    </div>\n    <p class=\"hint\">\u00d6demeyi Torn kendi i\u00e7inde yapar: \"\u00d6deme sayfas\u0131\" \u00fcyenin profilini a\u00e7ar, tutar yan\u0131nda haz\u0131r durur ve \"Tutar\u0131 kopyala\" ile panoya al\u0131rs\u0131n. Bu ara\u00e7 para g\u00f6ndermez, yaln\u0131zca hesab\u0131 ve \u00f6dendi i\u015faretini tutar.</p>\n    </div>\n\n    <div class=\"fpane\" data-pane=\"mem\" hidden>\n      <section class=\"panel\" aria-label=\"\u00dcyeler\">\n        <h2>Faction \u00fcyeleri</h2>\n        <div class=\"row-form\">\n          <button type=\"button\" class=\"btn primary\" id=\"fm-load\">\u00dcyeleri \u00e7ek</button>\n          <label class=\"field f-num\"><span>Pasif say\u0131ls\u0131n (g\u00fcn)</span><input id=\"fm-days\" class=\"mono\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" value=\"3\"></label>\n          <button type=\"button\" class=\"btn\" id=\"fm-copy\">Pasifleri kopyala</button>\n        </div>\n        <p id=\"fm-msg\" class=\"msg\" role=\"status\"></p>\n        <p class=\"hint\" style=\"margin-top:0\">Kendi faction'\u0131n listesi gelir. Anahtar\u0131nda Faction eri\u015fimi a\u00e7\u0131k olmal\u0131. Son aktiflik zaman\u0131 Torn'un verdi\u011fi \"last action\" de\u011feridir.</p>\n      </section>\n      <p id=\"fm-sum\" class=\"status\"></p>\n      <div id=\"fm-list\" class=\"fcard\" hidden></div>\n    </div>\n\n    <div class=\"fpane\" data-pane=\"oc\" hidden>\n      <section class=\"panel\" aria-label=\"OC takibi\">\n        <h2>Organized crime takibi</h2>\n        <div class=\"row-form\">\n          <button type=\"button\" class=\"btn primary\" id=\"oc-load\">OC'leri \u00e7ek</button>\n        </div>\n        <p id=\"oc-msg\" class=\"msg\" role=\"status\"></p>\n        <p class=\"hint\" style=\"margin-top:0\">Toplanan ve planlanan crime'lar, slotlardaki \u00fcyeler ve hi\u00e7bir crime'da olmayan \u00fcyeler. \u00d6d\u00fcl oranlar\u0131n\u0131 Torn kendisi da\u011f\u0131t\u0131r, burada g\u00f6sterilmez.</p>\n      </section>\n      <div id=\"oc-idle\" class=\"fcard\" hidden></div>\n      <div id=\"oc-list\" class=\"cards\"></div>\n    </div>\n\n    <div class=\"fpane\" data-pane=\"me\" hidden>\n      <section class=\"panel\" aria-label=\"Ki\u015fisel durum\">\n        <h2>Cooldown ve barlar</h2>\n        <div class=\"row-form\">\n          <button type=\"button\" class=\"btn primary\" id=\"me-load\">Yenile</button>\n          <label class=\"check\"><input type=\"checkbox\" id=\"me-auto\" checked> Otomatik yenile (30 sn)</label>\n        </div>\n        <p id=\"me-msg\" class=\"msg\" role=\"status\"></p>\n        <p class=\"hint\" style=\"margin-top:0\">Yaln\u0131zca kendi hesab\u0131n. Herkes kendi anahtar\u0131yla kendi durumunu g\u00f6r\u00fcr.</p>\n      </section>\n      <div id=\"me-cards\" class=\"cards\"></div>\n    </div>\n\n    <div class=\"fpane\" data-pane=\"rec\" hidden>\n      <section class=\"panel\" aria-label=\"Recruit\">\n        <h2>Recruit</h2>\n        <div id=\"fr-body\"></div>\n      </section>\n    </div>\n\n  </div>\n\n  <div class=\"view\" id=\"view-halloween\" hidden>\n  <div class=\"backrow\"><button type=\"button\" class=\"link\" data-go=\"home\">&larr; Modlar</button></div>\n  <header class=\"top\">\n    <div>\n      <p class=\"eyebrow\">Torn City</p>\n      <h1>Hedef Listesi</h1>\n    </div>\n    <div class=\"statsrow\">\n    <dl class=\"stats\" aria-label=\"\u00d6zet\">\n      <div><dt>hedef</dt><dd id=\"st-total\">0</dd></div>\n      <div><dt>sald\u0131r\u0131ya haz\u0131r</dt><dd id=\"st-ready\">0</dd></div>\n      <div><dt>bug\u00fcn sald\u0131r\u0131lan</dt><dd id=\"st-today\">0</dd></div>\n    </dl>\n      <button type=\"button\" class=\"btn small\" id=\"top-today\" title=\"Bug\u00fcnk\u00fc sald\u0131r\u0131 say\u0131lar\u0131n\u0131 s\u0131f\u0131rlar ve mug korumas\u0131ndaki hedeflerin korumas\u0131n\u0131 kald\u0131r\u0131r. Toplam sald\u0131r\u0131 kay\u0131tlar\u0131n silinmez.\">Bug\u00fcn\u00fc s\u0131f\u0131rla</button>\n    </div>\n  </header>\n\n  <section class=\"panel\" id=\"queue\" aria-label=\"S\u0131ra modu\">\n    <div class=\"qhead\"><h2>S\u0131ra modu</h2><span id=\"q-energy\" class=\"qenergy\" hidden></span></div>\n    <div id=\"q-card\"></div>\n    <div class=\"row-form\" style=\"margin-top:12px\">\n      <label class=\"field f-num\" style=\"flex:0 1 130px\"><span>Ayn\u0131 hedefe ara (dk)</span><input id=\"q-gap\" class=\"mono\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" value=\"10\"></label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"q-auto\" checked> Durumu otomatik kontrol et</label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"q-mug\"> Mug modu</label>\n      <label class=\"check\"><input type=\"checkbox\" id=\"q-keys\"> Klavye: Enter sald\u0131r\u0131r, S atlar</label>\n      <button type=\"button\" class=\"btn us-only\" data-mini=\"halloween\">Mini pencereye ge\u00e7</button>\n      <label class=\"check us-only\"><input type=\"checkbox\" class=\"opt-same\" checked> Sald\u0131r\u0131y\u0131 ayn\u0131 sekmede a\u00e7 ve mini pencereye ge\u00e7</label>\n    </div>\n    <p id=\"q-info\" class=\"hint\"></p>\n    <p class=\"hint\" style=\"margin-top:0\">S\u0131ra, a\u015fa\u011f\u0131daki \"S\u0131ralama\" se\u00e7imine g\u00f6re dizilir. \"Sadece kolaylar\" ve \"Min networth\" s\u00fczge\u00e7leri s\u0131raya da uygulan\u0131r. Mug modunda networth'\u00fc y\u00fcksek olanlar \u00f6ne al\u0131n\u0131r ve 12 saat i\u00e7inde mug ettiklerin atlan\u0131r.</p>\n  </section>\n\n  <details class=\"panel\" id=\"halo\" aria-label=\"Halloween sayac\u0131\">\n    <summary>Halloween sayac\u0131</summary>\n    <div class=\"inner\">\n    <div class=\"row-form\">\n      <div class=\"mystats\" id=\"halo-stats\"></div>\n      <label class=\"field f-sel\"><span>Sepet seviyesi</span>\n        <select id=\"h-level\">\n          <option value=\"0\">Spooky \u00b7 %35 (0+ tatl\u0131)</option>\n          <option value=\"1\">Creepy \u00b7 %40 (5+ tatl\u0131)</option>\n          <option value=\"2\">Freaky \u00b7 %45 (15+ tatl\u0131)</option>\n          <option value=\"3\">Frightful \u00b7 %50 (40+ tatl\u0131)</option>\n          <option value=\"4\">Haunting \u00b7 %55 (90+ tatl\u0131)</option>\n          <option value=\"5\">Shocking \u00b7 %60 (190+ tatl\u0131)</option>\n          <option value=\"6\">Terrifying \u00b7 %65 (440+ tatl\u0131)</option>\n          <option value=\"7\">Horrifying \u00b7 %70 (940+ tatl\u0131)</option>\n          <option value=\"8\">Petrifying \u00b7 %75 (1.940+ tatl\u0131)</option>\n          <option value=\"9\">Nightmarish \u00b7 %80 (4.440+ tatl\u0131)</option>\n        </select>\n      </label>\n      <label class=\"field f-num\"><span>Ek bonus %</span><input id=\"h-bonus\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" value=\"0\"></label>\n      <label class=\"field f-num\"><span>\u00c7arpan</span><input id=\"h-mult\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" value=\"1\"></label>\n      <button type=\"button\" class=\"btn\" id=\"h-plus\" title=\"Oyunda sayfa d\u0131\u015f\u0131 yapt\u0131\u011f\u0131n bir sald\u0131r\u0131y\u0131 ekle\">+1</button>\n      <button type=\"button\" class=\"btn\" id=\"h-minus\" title=\"Son kayd\u0131 geri al\">&minus;1</button>\n      <button type=\"button\" class=\"btn\" id=\"h-today\" title=\"Bug\u00fcnk\u00fc sald\u0131r\u0131 say\u0131lar\u0131n\u0131 s\u0131f\u0131rlar ve mug korumas\u0131ndaki hedeflerin korumas\u0131n\u0131 kald\u0131r\u0131r. Toplam sald\u0131r\u0131 kay\u0131tlar\u0131n silinmez.\">Bug\u00fcn\u00fc s\u0131f\u0131rla</button>\n      <button type=\"button\" class=\"btn\" id=\"h-reset\">Sayac\u0131 s\u0131f\u0131rla</button>\n    </div>\n    <p class=\"hint\">Her sald\u0131r\u0131 ayn\u0131 tatl\u0131 \u015fans\u0131n\u0131 ta\u015f\u0131r, hedefin kim oldu\u011fu fark etmez. \u015eans sepet seviyene g\u00f6re otomatik hesaplan\u0131r: Spooky'de %35, her seviyede %5 artar, Nightmarish'te %80 olur. Korkun\u00e7 giysi ve silah\u0131n \u015fans\u0131 ne kadar art\u0131rd\u0131\u011f\u0131n\u0131 wiki vermiyor. Bunu biliyorsan \"Ek bonus\" kutusuna yaz. \u00c7arpan y\u00fckseltmeleri de ger\u00e7ek say\u0131y\u0131 de\u011fi\u015ftirdi\u011fi i\u00e7in beklenen tatl\u0131 kaba bir tahmindir. Saya\u00e7 yaln\u0131zca bu sayfadan bas\u0131lan Sald\u0131r d\u00fc\u011fmelerini sayar.</p>\n    </div>\n  </details>\n\n  <div id=\"key-host-h\" class=\"keyhost\">\n  <section class=\"panel\" id=\"keysec\" aria-label=\"Torn ba\u011flant\u0131s\u0131\">\n    <details id=\"key-d\">\n      <summary class=\"keysum\"><span>Torn ba\u011flant\u0131s\u0131</span> <span class=\"chip\" id=\"key-state\"></span></summary>\n      <div class=\"keyin\">\n        <div class=\"row-form\">\n          <label class=\"field f-key\"><span>API anahtar\u0131</span><input id=\"api-key\" type=\"password\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"Limited Access anahtar\u0131n\u0131 yap\u0131\u015ft\u0131r\"></label>\n          <button type=\"button\" class=\"btn\" id=\"key-save\">Kaydet ve ba\u011flan</button>\n          <label class=\"field f-key\"><span>FF Scouter anahtar\u0131 (iste\u011fe ba\u011fl\u0131)</span><input id=\"ff-key\" type=\"password\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"Bo\u015fsa yukar\u0131daki kullan\u0131l\u0131r\"></label>\n        </div>\n        <p class=\"hint\">Anahtar yaln\u0131zca bu taray\u0131c\u0131da saklan\u0131r ve sadece api.torn.com'a g\u00f6nderilir. FF de\u011ferleri ffscouter.com'dan gelir. Bunun i\u00e7in orada kay\u0131tl\u0131 olman gerekir ve anahtar\u0131n o siteye de g\u00f6nderilir. Torn'da <a href=\"https://www.torn.com/preferences.php#tab=api\" target=\"_blank\" rel=\"noopener noreferrer\">Ayarlar &rarr; API Key</a> sayfas\u0131ndan Limited Access seviyesinde bir anahtar olu\u015ftur. <button type=\"button\" class=\"link\" id=\"key-del\" hidden>Kay\u0131tl\u0131 anahtar\u0131 sil</button></p>\n        <p class=\"hint\">Ortak sunucu: Anahtar\u0131 kaydettikten sonra bir kez onay sorulur. Onaylarsan rakip te\u00e7hizat\u0131 verisi (rakibin Torn ID ve silahlar\u0131, z\u0131rh\u0131, seviyesi, zincir say\u0131s\u0131, sald\u0131r\u0131 sonucu ve respect) payla\u015f\u0131l\u0131r. API anahtar\u0131n ve kimli\u011fin sunucuya g\u00f6nderilmez. Veri silinene kadar saklan\u0131r ve ayn\u0131 arac\u0131 kullananlarla payla\u015f\u0131l\u0131r.</p>\n        <p class=\"us-only\"><button type=\"button\" class=\"btn\" id=\"shr-toggle\">\u2026</button></p>\n        <p class=\"hint us-only\" id=\"shr-stat\"></p>\n        <details id=\"dbg\" hidden style=\"margin-top:8px\">\n      <summary class=\"hint\" style=\"cursor:pointer\">Torn'un verdi\u011fi yan\u0131t (hata ay\u0131klama)</summary>\n      <textarea id=\"dbg-t\" class=\"mono\" readonly style=\"margin-top:8px\"></textarea>\n    </details>\n      </div>\n    </details>\n  </section>\n  <div id=\"key-act\" class=\"keyact\">\n    <div class=\"row-form key-actions h-only\">\n      <button type=\"button\" class=\"btn h-only\" id=\"ff-fetch\">FF de\u011ferlerini \u00e7ek</button>\n      <button type=\"button\" class=\"btn h-only\" id=\"sync\">Hedeflerimi \u00e7ek</button>\n      <button type=\"button\" class=\"btn h-only\" id=\"refresh\">Durumlar\u0131 yenile</button>\n    </div>\n    <p id=\"api-msg\" class=\"msg\" role=\"status\"></p>\n    <p id=\"ff-msg\" class=\"msg\" role=\"status\" style=\"margin-top:0\"></p>\n  </div>\n  </div>\n\n  <section class=\"panel\" aria-label=\"Senin statlar\u0131n\">\n    <h2>Senin statlar\u0131n</h2>\n    <div class=\"row-form\">\n      <div class=\"mystats\" id=\"mystats\"></div>\n      <label class=\"field f-total\"><span>Toplam stat (elle)</span><input id=\"my-total\" class=\"mono\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"\u00f6r. 850m veya 1.2b\"></label>\n      <button type=\"button\" class=\"btn\" id=\"stats-set\">Uygula</button>\n      <button type=\"button\" class=\"btn\" id=\"stats-fetch\">Statlar\u0131m\u0131 \u00e7ek</button>\n    </div>\n    <p id=\"stats-msg\" class=\"msg\" role=\"status\"></p>\n    <p class=\"hint\">Sat\u0131rlardaki y\u00fczde, rakibin tahmini toplam stat\u0131n\u0131n seninkine oran\u0131d\u0131r ve bilgi i\u00e7indir. Zorluk etiketi FF Scouter'\u0131n Fair Fight de\u011ferine g\u00f6re verilir. Rakip statlar\u0131 tahmindir, kendi statlar\u0131n Torn'dan gelen ger\u00e7ek de\u011ferlerdir.</p>\n  </section>\n\n  <details class=\"panel\" id=\"finder-box\" open>\n    <summary>Kolay hedef bul</summary>\n    <div class=\"inner\">\n      <p>FF Scouter hesab\u0131ndaki statlar\u0131na g\u00f6re her oyuncu i\u00e7in bir Fair Fight (FF) de\u011feri hesaplar. FF ne kadar d\u00fc\u015f\u00fckse hedef senin i\u00e7in o kadar kolayd\u0131r (2 ve alt\u0131 kolay, 3.5 ve alt\u0131 orta). Be\u011fendiklerini tek dokunu\u015fla listene ekle. \"Networth'leri de getir\" a\u00e7\u0131ksa her aday i\u00e7in ayr\u0131ca Torn'a sorulur ve 50 aday i\u00e7in yakla\u015f\u0131k yar\u0131m dakika s\u00fcrer. Sonu\u00e7lar networth'e g\u00f6re s\u0131ralan\u0131r. \"Min networth\" doluysa alt\u0131ndakiler elenir. Daha \u00f6nce bulunan oyuncular bir daha g\u00f6sterilmez. \u0130lk 50 sonu\u00e7 t\u00fckenirse sayfa aramay\u0131 seviye ve FF aral\u0131klar\u0131na b\u00f6lerek yeni oyuncu arar. Ekledi\u011fin oyuncular\u0131n ad\u0131 \"Durumlar\u0131 yenile\" ile gelir.</p>\n      <div class=\"row-form\">\n        <label class=\"field f-num\"><span>Min seviye</span><input id=\"fd-min\" class=\"mono\" type=\"text\" inputmode=\"numeric\" value=\"1\"></label>\n        <label class=\"field f-num\"><span>Maks seviye</span><input id=\"fd-max\" class=\"mono\" type=\"text\" inputmode=\"numeric\" value=\"100\"></label>\n        <label class=\"field f-sel\"><span>Zorluk s\u0131n\u0131r\u0131</span>\n          <select id=\"fd-ratio\">\n            <option value=\"2\" selected>Kolay: FF 2.0'a kadar</option>\n            <option value=\"2.5\">Kolay-orta: FF 2.5'a kadar</option>\n            <option value=\"3.5\">Orta: FF 3.5'a kadar</option>\n            <option value=\"4.5\">Zor: FF 4.5'a kadar</option>\n          </select>\n        </label>\n        <label class=\"field f-num\"><span>Maks FF</span><input id=\"fd-maxff\" class=\"mono\" type=\"text\" inputmode=\"decimal\" placeholder=\"bo\u015f\"></label>\n        <label class=\"field f-num\" style=\"flex:0 1 130px\"><span>Min networth</span><input id=\"fd-nw\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"bo\u015f\"></label>\n        <label class=\"field f-num\"><span>Adet</span><input id=\"fd-limit\" class=\"mono\" type=\"text\" inputmode=\"numeric\" value=\"50\"></label>\n      </div>\n      <div class=\"row-form\">\n        <label class=\"check\"><input type=\"checkbox\" id=\"fd-inactive\" checked> 14+ g\u00fcnd\u00fcr aktif olmayanlar</label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"fd-faction\"> Sadece factions\u0131zlar</label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"fd-nw-show\" checked> Networth'leri de getir (yava\u015f)</label>\n        <label class=\"check\"><input type=\"checkbox\" id=\"fd-unseen\" checked> Daha \u00f6nce bulunanlar\u0131 g\u00f6sterme</label>\n      </div>\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"btn primary\" id=\"find-go\">Hedefleri bul</button>\n        <label class=\"field f-num\" style=\"flex:0 1 120px\"><span>Havuz hedefi</span><input id=\"fd-pool\" class=\"mono\" type=\"text\" inputmode=\"numeric\" autocomplete=\"off\" value=\"200\"></label>\n        <button type=\"button\" class=\"btn\" id=\"pool-go\" title=\"S\u00fczge\u00e7lere uyan yeni oyuncular\u0131 tarar ve do\u011frudan listene ekler\">Havuzu doldur</button>\n        <button type=\"button\" class=\"btn\" id=\"seen-reset\" title=\"Daha \u00f6nce bulunan oyuncular\u0131n kayd\u0131n\u0131 siler\">G\u00f6r\u00fclenleri s\u0131f\u0131rla (0)</button>\n        <button type=\"button\" class=\"btn\" id=\"find-addall\" hidden>Hepsini ekle</button>\n        <span id=\"find-msg\" class=\"msg\" role=\"status\"></span>\n      </div>\n      <ul id=\"found\" class=\"list found\" hidden></ul>\n    </div>\n  </details>\n\n  <section class=\"panel\" aria-label=\"Hedef ekle\">\n    <h2>Elle ekle</h2>\n    <form id=\"add-form\" class=\"row-form\" autocomplete=\"off\">\n      <label class=\"field f-id\"><span>Oyuncu ID</span><input id=\"f-id\" class=\"mono\" type=\"text\" inputmode=\"numeric\" placeholder=\"ID veya link\"></label>\n      <label class=\"field f-name\"><span>\u0130sim</span><input id=\"f-name\" type=\"text\" maxlength=\"60\" placeholder=\"iste\u011fe ba\u011fl\u0131\"></label>\n      <label class=\"field f-note\"><span>Not</span><input id=\"f-note\" type=\"text\" maxlength=\"140\" placeholder=\"\u00f6r. savunmas\u0131 zay\u0131f, gece aktif\"></label>\n      <button class=\"btn\" type=\"submit\">Ekle</button>\n    </form>\n    <p id=\"add-msg\" class=\"msg\" role=\"status\"></p>\n  </section>\n\n  <section class=\"tools\" aria-label=\"Liste ara\u00e7lar\u0131\">\n    <label class=\"field f-search\"><span>Ara</span><input id=\"q\" type=\"search\" placeholder=\"isim, ID veya not\"></label>\n    <label class=\"field f-sort\"><span>S\u0131ralama</span>\n      <select id=\"sort\">\n        <option value=\"sira\">Sald\u0131r\u0131 s\u0131ras\u0131</option>\n        <option value=\"yeni\">Son eklenen \u00f6nce</option>\n        <option value=\"isim\">\u0130sme g\u00f6re</option>\n        <option value=\"kolay\">Kolayl\u0131k (kolay \u00f6nce)</option>\n        <option value=\"nw\">Networth (y\u00fcksek \u00f6nce)</option>\n        <option value=\"ff\">Fair Fight (y\u00fcksek \u00f6nce)</option>\n        <option value=\"seviye\">Seviyeye g\u00f6re</option>\n        <option value=\"id\">ID'ye g\u00f6re</option>\n        <option value=\"cok\">En \u00e7ok sald\u0131r\u0131lan</option>\n      </select>\n    </label>\n    <label class=\"check\"><input type=\"checkbox\" id=\"only-ok\"> Sadece Okay olanlar</label>\n    <label class=\"check\"><input type=\"checkbox\" id=\"only-easy\"> Sadece kolaylar</label>\n    <label class=\"field f-num\" style=\"flex:0 1 130px\"><span>Min networth</span><input id=\"min-nw\" class=\"mono\" type=\"text\" autocomplete=\"off\" placeholder=\"\u00f6r. 500m\"></label>\n    <button type=\"button\" class=\"btn\" id=\"nw-fetch\">Networth \u00e7ek</button>\n    <button type=\"button\" class=\"btn\" id=\"sel-mode\">Toplu se\u00e7</button>\n    <a id=\"next\" class=\"btn primary\" href=\"#\" target=\"_blank\" rel=\"noopener noreferrer\" hidden>S\u0131radaki hedefe sald\u0131r</a>\n  </section>\n\n  <p id=\"nw-msg\" class=\"msg\" role=\"status\" style=\"margin:0\"></p>\n  <p class=\"hint\" style=\"margin:0\">Mug tavan\u0131 = networth \u00d7 %5. Mug, hedefin cebindeki nakdin yakla\u015f\u0131k %5'ini (en fazla %10) al\u0131r. Networth ise banka, hisse, e\u015fya ve m\u00fclk\u00fc de i\u00e7erir, o y\u00fczden ger\u00e7ek kazan\u00e7 \u00e7o\u011fu zaman tavandan \u00e7ok daha d\u00fc\u015f\u00fck olur.</p>\n  <div id=\"selbar\" class=\"selbar\" hidden>\n    <span class=\"cnt\" id=\"sel-cnt\">0 se\u00e7ili</span>\n    <button type=\"button\" class=\"btn\" id=\"sel-vis\">G\u00f6r\u00fcnenlerin hepsini se\u00e7</button>\n    <button type=\"button\" class=\"btn\" id=\"sel-none\">Se\u00e7imi temizle</button>\n    <button type=\"button\" class=\"btn\" id=\"sel-del\" disabled>Se\u00e7ilenleri sil</button>\n    <button type=\"button\" class=\"btn\" id=\"sel-off\">Bitti</button>\n  </div>\n  <ul id=\"list\" class=\"list\" hidden></ul>\n\n  <div id=\"empty\" class=\"empty\" hidden>\n    <h2>Listen bo\u015f</h2>\n    <p>Yukar\u0131daki \"Hedeflerimi \u00e7ek\" d\u00fc\u011fmesi Torn'daki hedef listeni buraya getirir. API anahtar\u0131n\u0131 kaydetmen yeterli.</p>\n    <p>\u0130stersen ID'leri elle ya da a\u015fa\u011f\u0131daki \"Toplu ekle\" b\u00f6l\u00fcm\u00fcnden yap\u0131\u015ft\u0131rabilirsin. <code>Ad [1234567]</code>, <code>1234567 Ad</code>, <code>1234567</code> ve profil linkleri \u00e7al\u0131\u015f\u0131r.</p>\n  </div>\n\n  <details class=\"panel\" id=\"bulk-box\">\n    <summary>Toplu ekle</summary>\n    <div class=\"inner\">\n      <p>Her sat\u0131ra bir hedef yaz. Listede olan ID'ler tekrar eklenmez.</p>\n      <textarea id=\"bulk\" class=\"mono\" placeholder=\"Ad [1234567]&#10;7654321 Ba\u015fka Ad&#10;https://www.torn.com/profiles.php?XID=1111111\"></textarea>\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"btn\" id=\"bulk-go\">\u0130\u00e7e aktar</button>\n        <span id=\"bulk-msg\" class=\"msg\" role=\"status\"></span>\n      </div>\n    </div>\n  </details>\n\n  <details class=\"panel\" id=\"xls-box\">\n    <summary>Excel'e kopyala ve yedekle</summary>\n    <div class=\"inner\">\n      <p>Metin sekmeyle ayr\u0131lm\u0131\u015f s\u00fctunlar i\u00e7erir. Kopyalay\u0131p Excel veya Google Sheets'te A1 h\u00fccresine yap\u0131\u015ft\u0131rabilirsin. Ayn\u0131 metni \"Toplu ekle\" b\u00f6l\u00fcm\u00fcne yap\u0131\u015ft\u0131rarak listeyi geri y\u00fckleyebilirsin.</p>\n      <textarea id=\"xls\" class=\"mono\" readonly></textarea>\n      <div class=\"btn-row\">\n        <button type=\"button\" class=\"btn\" id=\"xls-copy\">Kopyala</button>\n        <span id=\"xls-msg\" class=\"msg\" role=\"status\"></span>\n      </div>\n    </div>\n  </details>\n\n  <p id=\"status\" class=\"status\"></p>\n  </div>\n  <footer class=\"foot\" id=\"foot\">\n    <button type=\"button\" class=\"btn\" id=\"bug-open\">Hata bildir</button>\n    <button type=\"button\" class=\"btn\" id=\"bug-copy\">Raporu kopyala</button>\n    <span class=\"dim\" id=\"foot-ver\"></span>\n    <div class=\"dim\" id=\"foot-contact\" style=\"flex:0 0 100%;width:100%;margin-top:6px;\">by <a href=\"https://www.torn.com/profiles.php?XID=3637531\" target=\"_blank\" rel=\"noopener\" style=\"color:inherit;\">YinxYang [3637531]</a> \u00b7 Discord: _yinyang</div>\n  </footer>\n</div>";

  var host = document.createElement('div');
  host.id = 'torn-hedef-araci';
  (document.body || document.documentElement).appendChild(host);
  var root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = '<style>' + CSS + '</style><button type="button" class="x-open" id="x-open" title="Düğmeyi sürükleyerek taşıyabilirsin">Torn-Helper<span class="x-dot" id="x-dot" hidden title="Enerji dolu"></span></button><button type="button" class="x-atk" id="x-atk" hidden>Saldır</button><button type="button" class="x-fa" id="x-fa" hidden></button><div class="x-toasts" id="x-toasts"></div><div class="x-rs" id="x-rs" hidden title="Genişliği ayarlamak için sürükle"></div><div class="x-ret" id="x-ret" hidden><button type="button" class="r-go" id="x-ret-go"></button><button type="button" class="r-x" id="x-ret-x" title="Kapat">&times;</button></div><div class="mini" id="mini" hidden><div class="mini-h"><span class="mini-title" id="mini-title"></span><span class="mini-en qenergy" id="mini-en" hidden></span><span class="mini-btns"><button type="button" id="mini-side" title="Köşe değiştir">&#9699;</button><button type="button" id="mini-full">Genişlet</button><button type="button" id="mini-x" title="Kapat">&times;</button></span></div><div class="mini-b" id="mini-b"></div></div><div class="tips" id="tips" hidden><div class="mini-h"><span class="mini-title" id="tips-title"></span><span class="mini-btns"><button type="button" id="tips-all">Tüm fiyatlar</button><button type="button" id="tips-x" title="Kapat">&times;</button></span></div><div class="mini-b" id="tips-b"></div></div><div class="shell" id="shell" hidden>' + HTML + '</div>';
  var shell = root.getElementById('shell');
  var miniEl = root.getElementById('mini'), openBtn = root.getElementById('x-open');

  /* depolama: Tampermonkey'in kendi deposu (torn.com sayfası göremez), her anahtar ayrı */
  var KV = 'kv:';
  try {
    var oldStore = GM_getValue('store', null);
    if (oldStore && typeof oldStore === 'object' && Object.keys(oldStore).length) {
      Object.keys(oldStore).forEach(function (k) { if (GM_getValue(KV + k, null) === null) GM_setValue(KV + k, oldStore[k]); });
      GM_setValue('store', {});
    }
  } catch (e) {}
  var LS = {
    getItem: function (k) { var v = GM_getValue(KV + k, null); return v === null || v === undefined ? null : String(v); },
    setItem: function (k, v) { GM_setValue(KV + k, String(v)); },
    removeItem: function (k) { GM_deleteValue(KV + k); },
    keys: function () { try { return GM_listValues().filter(function (x) { return x.indexOf(KV) === 0; }).map(function (x) { return x.slice(KV.length); }); } catch (e) { return []; } }
  };

  /* ağ: CORS sorunu olmasın diye Tampermonkey üzerinden */
  var ALLOWED_HOSTS = ['api.torn.com', 'ffscouter.com', 'api.prombot.co.uk', 'yata.yt', 'tornprobability.com', 'raw.githubusercontent.com'];
  function gmFetch(url) {
    var pu;
    try { pu = new URL(url); } catch (e) { return Promise.reject(new TypeError('bad url')); }
    if (pu.protocol !== 'https:' || ALLOWED_HOSTS.indexOf(pu.hostname) < 0) return Promise.reject(new TypeError('blocked host'));
    return new Promise(function (resolve, reject) {
      GM_xmlhttpRequest({
        method: 'GET', url: url, timeout: 25000,
        onload: function (r) {
          resolve({ ok: r.status >= 200 && r.status < 300, status: r.status, text: function () { return Promise.resolve(r.responseText); }, json: function () { try { return Promise.resolve(JSON.parse(r.responseText)); } catch (e) { return Promise.reject(e); } } });
        },
        onerror: function () { reject(new TypeError('network')); },
        ontimeout: function () { reject(new TypeError('timeout')); }
      });
    });
  }

  /* pencere durumu: btn (sadece düğme), mini (küçük pencere), full (yan panel) */
  var UI_LS = 'torn-ui-v1';
  var ui = { state: 'btn', miniMode: 'halloween', side: 'right', corner: '', wideBy: { fac: true }, btn: null, dot: false, sameTab: true, tips: true, atkBtn: false, atkEnergy: 25, retal: false, retalSec: 30, ntf: false, sound: false, chain: false, chainSec: 60, hosp: false, hospSec: 30, keepOpen: false, sw: 520, mpos: null, sbl: false, sbcd: true, sbad: true, sbnote: false, sblk: false, sbhg: false, sbhn: false, sbrw: false, sbrm: true, hdtu: false, hdlv: false, trtm: false, trvl: false, gys: true, stk: false, fcx: false, rnt: false, ilk: false, cdpre: 0, bnf: false, nwl: false, shp: false, crm: false, jlf: false, ahs: false, wbn: false, mtr: false, stk2: false, jlb: false, npc: false, mta: true, ntfEn: true, ntfDr: true, ntfMd: true, ntfBs: true, ocs: false, cst: false, sbtct: true, bzm: false, bzt: false, nocf: false, cfMax: 1000000, hdlu: false, sbca: false, alft: false, caOpen: true, sbhi: false, dd: false, sbpv: true, sboc: true, sbvi: false, chp: true, chpPct: 10, mf: true, mfWarn: true, mfUnder: 1, mfSrc: 'lowest', mfQty: 'all', mfN: 0, mfFloor: 60, bse: true, msm: true, gye: true, ctr: true, cps: true, wrp: true, hov: true, cty: true, fjn: true, ctn: true, xms: true, rcr: true, pay: true, mpl: true, jpt: true, prp: true, thm: true, ivp: true, chl: true, chn: true, chs: true, chw: '', cht: true, chr: true, cha: true, ctt: true, cttSec: 60, stkm: true, abs: true, spk: true, ldo: true };
  try { Object.assign(ui, JSON.parse(LS.getItem(UI_LS) || '{}')); } catch (e) {}
  if (ui.state !== 'mini' && !(ui.keepOpen && ui.state === 'full')) ui.state = 'btn';
  if (!ui.corner) ui.corner = ui.side === 'left' ? 'tl' : 'tr';
  if (!ui.wideBy || typeof ui.wideBy !== 'object') ui.wideBy = { fac: true };
  var curMode = 'home';
  function saveUi() { LS.setItem(UI_LS, JSON.stringify(ui)); }
  function isOpen() { return ui.state !== 'btn'; }
  function applyUi() {
    openBtn.hidden = ui.state !== 'btn';
    shell.hidden = ui.state !== 'full';
    miniEl.hidden = ui.state !== 'mini';
    var wide = !!ui.wideBy[curMode];
    shell.classList.toggle('wide', wide);
    var xw = root.getElementById('x-wide'); if (xw) xw.textContent = wide ? 'Dar' : 'Geniş';
    ['tr', 'br', 'bl', 'tl'].forEach(function (c) { miniEl.classList.toggle('c-' + c, ui.corner === c); });
    var tipsEl = root.getElementById('tips'); if (tipsEl) tipsEl.classList.toggle('left', ui.state === 'mini' && ui.corner === 'br');
    var cs = root.querySelectorAll('.opt-dot'); for (var i = 0; i < cs.length; i++) cs[i].checked = !!ui.dot;
    var ca = root.querySelectorAll('.opt-atk'); for (var k = 0; k < ca.length; k++) ca[k].checked = !!ui.atkBtn;
    var cr = root.querySelectorAll('.opt-ret'); for (var q = 0; q < cr.length; q++) cr[q].checked = !!ui.retal;
    var cq = root.querySelectorAll('.opt-retsec'); for (var q2 = 0; q2 < cq.length; q2++) cq[q2].value = String(ui.retalSec === 60 ? 60 : 30);
    OPTS.forEach(function (o) {
      var els = root.querySelectorAll('.' + o[0]);
      for (var z = 0; z < els.length; z++) { if (o[2] === 'b') els[z].checked = !!ui[o[1]]; else els[z].value = String(ui[o[1]]); }
    });
    var swv = Math.max(360, Math.min(Number(ui.sw) || 520, 1000));
    shell.style.setProperty('--sw', swv + 'px');
    var rs = root.getElementById('x-rs');
    if (rs) { rs.hidden = !(ui.state === 'full' && !wide); rs.style.right = Math.min(swv, window.innerWidth) + 'px'; }
    applyMiniPos();
    applyBtnPos();
    try { updateRet(); } catch (e) {}
  }
  function setState(s) {
    ui.state = s; saveUi(); applyUi();
    if (s !== 'btn' && !booted) boot();
    if (THOST.onchange) THOST.onchange(s);
  }
  var THOST = {
    ui: ui, save: saveUi, onchange: null, setState: setState,
    applyUi: function () { applyUi(); },
    ldoExport: function () { var db = gmGet('ldo', {}) || {}, rec = Object.keys(db).map(function (k) { var r = db[k]; return { id: Number(k), name: r.n || '', t: r.t, level: r.lvl || null, chain: r.ch || null, result: r.res || null, respect: r.resp == null ? null : r.resp, ffr: (typeof ldoFfr === 'function' ? ldoFfr(r) : null), ffe: r.ffe == null ? null : r.ffe, w: r.w || {}, a: r.a || [] }; }).sort(function (x, y) { return y.t - x.t; }); return JSON.stringify({ schema: 1, app: 'Torn-Helper', exported: new Date().toISOString(), records: rec }, null, 1); },
    ldoCount: function () { return Object.keys(gmGet('ldo', {}) || {}).length; },
    ldoClear: function () { gmSet('ldo', {}); },
    shrGet: function () { return gmGet('shr-ok', null); },
    shrStat: function () { var d = gmGet('ldo', {}) || {}, ks = Object.keys(d), w = ks.filter(function (k) { return d[k] && d[k].w; }).length, up = gmGet('shr-up', {}) || {}, st = gmGet('shr-st', null); return { rec: ks.length, w: w, up: Object.keys(up).length, st: st, on: !!keyOk() && gmGet('shr-ok', null) === 1 }; },
    shrSet: function (v) { gmSet('shr-ok', v); },
    statKeys: function () { var t = gmGet('merit-trv', null), o = []; if (!t || !t.d) return 'stats: none'; Object.keys(t.d).forEach(function (k) { if (/trav|abroad|import|mex|chi|swi|dub|sou|arg|haw|jap|lon|cay|can/.test(k)) o.push(k + '=' + t.d[k]); }); return 'stats(' + Object.keys(t.d).length + '): ' + o.slice(0, 60).join(', '); },
    healthGet: function () { return { fails: gmGet('health', {}) || {}, errs: gmGet('health-err', []) || [] }; },
    updateCached: function () { return GM_getValue('upd-chk', null); },
    checkUpdate: function () {
      return gmFetch('https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/torn-helper.user.js?t=' + Date.now()).then(function (r) { return r.text(); }).then(function (t) {
        var m = /@version\s+([0-9.]+)/.exec(t || ''); if (!m) throw new Error('version?');
        var o = { at: Date.now(), v: m[1] }; try { GM_setValue('upd-chk', o); } catch (e) {} return o;
      });
    },
    state: function () { return ui.state; },
    setMini: function (m) { ui.miniMode = m; setState('mini'); },
    prepare: function (m) { ui.miniMode = m; ui.state = 'mini'; saveUi(); },
    onTravel: function () { return onTravel(); },
    eventInfo: null, quickAttack: null, capSeen: null, capInfo: '',
    viewChanged: function (n) { if (n !== curMode) { curMode = n; applyUi(); } },
    travelEnter: null, travelLeave: null, flightSeen: null,
    rateGet: function () { try { var a = GM_getValue('rl', []); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
    rateSet: function (a) { try { GM_setValue('rl', a); } catch (e) {} },
    pollGate: function (name, ms) {
      try { var k = 'poll-' + name, t = Number(GM_getValue(k, 0)) || 0, now = Date.now(); if (now - t < ms * 0.9) return false; GM_setValue(k, now); return true; } catch (e) { return true; }
    }
  };

  function onTravel() {
    try {
      return location.pathname.indexOf('page.php') > -1 && /[?&]sid=travel(&|$)/i.test(location.search) && !(document.body && document.body.dataset && document.body.dataset.abroad === 'true');
    } catch (e) { return false; }
  }
  var FLY_STD = { 'mexico': 26, 'cayman islands': 35, 'canada': 41, 'hawaii': 134, 'united kingdom': 159, 'argentina': 167, 'switzerland': 175, 'japan': 225, 'china': 242, 'uae': 271, 'united arab emirates': 271, 'south africa': 297 };
  function readFlight() {
    try {
      var t = (document.body && document.body.innerText) || '';
      var d = /travel to\s+([A-Za-z .]+?)\s+on\s+an?\s/i.exec(t);
      var m = /in around\s+(?:(\d+)\s+hours?)?(?:\s*and\s*)?(?:(\d+)\s+minutes?)?/i.exec(t);
      if (d && m && (m[1] || m[2])) {
        var std = FLY_STD[d[1].trim().toLowerCase()];
        var mins = (Number(m[1]) || 0) * 60 + (Number(m[2]) || 0);
        if (std && mins > 0) {
          var r = mins / std;
          if (r > 0.2 && r <= 1.1) {
            var lab = r > 0.9 ? 'Standart' : r > 0.6 ? 'Airstrip' : r > 0.4 ? 'Private' : 'Business';
            return { mult: Math.round(r * 1000) / 1000, label: lab };
          }
        }
      }
    } catch (e) {}
    return null;
  }
  /* Torn'un üstündeki event şeridi: "<ad> event ends at ... [gg:ss:dd:sn]" */
  function readEvent() {
    try {
      var t = (document.body && document.body.innerText) || '';
      var m = /(?:The\s+)?([^.\n\[]{3,60}?)\s+event\s+ends[^\[\n]{0,240}\[(\d+(?::\d+){1,3})\]/i.exec(t);
      if (!m) return null;
      var parts = m[2].split(':').map(Number), sec = 0, mult = [1, 60, 3600, 86400];
      for (var i = 0; i < parts.length; i++) sec += parts[parts.length - 1 - i] * mult[i];
      if (!(sec > 0)) return null;
      return { name: m[1].trim().replace(/\s+/g, ' '), endsAt: Date.now() + sec * 1000 };
    } catch (e) { return null; }
  }
  var lastEvent = null;
  try { lastEvent = GM_getValue('event-info', null); if (lastEvent && lastEvent.endsAt > Date.now()) THOST.eventInfo = lastEvent; } catch (e) {}
  function eventTick() {
    var e = readEvent();
    if (e) {
      THOST.eventInfo = e; lastEvent = e;
      try { GM_setValue('event-info', e); } catch (x) {}
    } else if (THOST.eventInfo && THOST.eventInfo.endsAt <= Date.now()) THOST.eventInfo = null;
    dotCheck();
  }
  setInterval(eventTick, 10000);
  setTimeout(eventTick, 1500);
  /* uçuş sayfasındaki eşya kutuları: kutu sayısı - kilitli (soluk) kutular = taşıma kapasitesi */
  function readCapacity() {
    try {
      var inp = document.querySelector('input[placeholder*="item inventory" i]');
      if (!inp) return null;
      var box = inp;
      for (var up = 0; up < 8 && box.parentElement; up++) {
        box = box.parentElement;
        var g = slotGroup(box);
        if (g) return g;
      }
    } catch (e) {}
    return null;
  }
  function slotGroup(box) {
    var els = box.querySelectorAll('div,li,span,a,button'), groups = {}, i, r;
    for (i = 0; i < els.length; i++) {
      r = els[i].getBoundingClientRect();
      if (r.width < 40 || r.width > 110 || r.height < 22 || r.height > 70) continue;
      var key = Math.round(r.width / 3) + 'x' + Math.round(r.height / 3);
      (groups[key] = groups[key] || []).push(els[i]);
    }
    var best = null;
    Object.keys(groups).forEach(function (k) {
      var list = groups[k].filter(function (el) { return !groups[k].some(function (o) { return o !== el && o.contains(el); }); });
      if (list.length >= 8 && list.length <= 100 && (!best || list.length > best.length)) best = list;
    });
    if (!best) return null;
    var off = 0;
    best.forEach(function (el) {
      var cs = getComputedStyle(el), p = el.parentElement ? getComputedStyle(el.parentElement) : null;
      var cls = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '');
      var dead = /disabled|locked|unavailable|inactive/i.test(cls) || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true' ||
        parseFloat(cs.opacity) < 0.75 || (p && parseFloat(p.opacity) < 0.75) || cs.pointerEvents === 'none';
      if (dead) off++;
    });
    var n = best.length - off;
    if (!(n >= 1 && n <= 100)) return null;
    var f = best[0];
    return { n: n, total: best.length, off: off, sig: (f.tagName + '.' + String(f.className || '').split(' ').slice(0, 3).join('.')).slice(0, 80) };
  }
  var wasTravel = false;
  function checkTravel() {
    var on = onTravel();
    if (on && THOST.flightSeen) { var f = readFlight(); if (f) THOST.flightSeen(f); }
    if (on && THOST.capSeen) { var cp = readCapacity(); if (cp) THOST.capSeen(cp); }
    if (on === wasTravel) return;
    wasTravel = on;
    if (on) {
      if (ui.tips === false) return;
      if (!booted) boot();
      if (THOST.travelEnter) THOST.travelEnter();
    } else if (THOST.travelLeave) THOST.travelLeave();
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;

(function () {
  'use strict';
  var LS_KEY = 'torn-hedef-listesi-v1';
  var KEY_LS = 'torn-api-key-v1';
  var targets = {};
  var editingId = null;
  var armedDelete = null;
  var selMode = false, selIds = {}, selArm = false, selTimer = null, lastView = [];
  var armTimer = null;
  var busy = false;
  var stopFlag = false;

  function $(id) { return root.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function atkUrl(id) { return 'https://www.torn.com/page.php?sid=attack&user2ID=' + id; }
  function profUrl(id) { return 'https://www.torn.com/profiles.php?XID=' + id; }
  function isToday(ts) {
    return !!ts && new Date(ts).toDateString() === new Date().toDateString() && ts >= ((alog && alog.todayFrom) || 0);
  }
  function ago(ts) {
    if (!ts) return 'hiç saldırılmadı';
    var s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return 'az önce';
    var m = Math.floor(s / 60);
    if (m < 60) return m + ' dk önce';
    var h = Math.floor(m / 60);
    if (h < 24) return h + ' sa önce';
    return Math.floor(h / 24) + ' gün önce';
  }
  function remain(sec) {
    if (sec < 60) return 'az kaldı';
    var m = Math.floor(sec / 60);
    if (m < 60) return m + ' dk';
    var h = Math.floor(m / 60);
    if (h < 24) return h + ' sa ' + (m % 60) + ' dk';
    return Math.floor(h / 24) + ' gün ' + (h % 24) + ' sa';
  }
  function setStatus(text, isErr) {
    var el = $('status');
    el.textContent = text;
    el.className = 'status' + (isErr ? ' err' : '');
  }
  function say(id, text, isErr) {
    var el = $(id);
    el.textContent = text;
    el.className = 'msg' + (isErr ? ' err' : '');
  }

  /* ---------- kayıt (yalnızca bu tarayıcı) ---------- */
  var storeOk = true, snap = {};
  function snapNow(k) { try { snap[k] = LS.getItem(k); } catch (e) {} }
  function loadLocal() {
    try {
      var raw = LS.getItem(LS_KEY);
      if (raw) JSON.parse(raw).forEach(function (t) { if (t && t.id) targets[t.id] = t; });
    } catch (e) { storeOk = false; }
    snapNow(LS_KEY);
  }
  function save() {
    try {
      LS.setItem(LS_KEY, JSON.stringify(Object.keys(targets).map(function (k) { return targets[k]; })));
      snapNow(LS_KEY);
    } catch (e) {
      storeOk = false;
      setStatus('Bu tarayıcı kayıt tutmuyor. Sayfayı kapatınca liste silinir. "Excel\'e kopyala ve yedekle" bölümünden yedek al.', true);
    }
  }
  function getKey() { try { return LS.getItem(KEY_LS) || ''; } catch (e) { return ''; } }
  var FF_LS = 'torn-ff-key-v1', FF_OK = 'torn-ff-ok-v1';
  function ffOwnKey() { try { return LS.getItem(FF_LS) || ''; } catch (e) { return ''; } }
  function ffKey() { return ffOwnKey() || getKey(); }
  function setFfKey(v) { try { if (v) LS.setItem(FF_LS, v); else LS.removeItem(FF_LS); } catch (e) {} }
  function ffWorked() { try { return LS.getItem(FF_OK) === '1'; } catch (e) { return false; } }
  function setFfWorked() { try { LS.setItem(FF_OK, '1'); } catch (e) {} }
  function setKey(v) { try { if (v) LS.setItem(KEY_LS, v); else LS.removeItem(KEY_LS); } catch (e) {} }

  /* ---------- Torn API ---------- */
  function apiError(e) {
    var code = e && e.code, msg = (e && (e.error || e.message)) || 'bilinmeyen hata';
    var err;
    if (code === 2) err = new Error('API anahtarı geçersiz. Anahtarı kontrol et.');
    else if (code === 5) err = new Error('Torn çok sık istek geldiğini söylüyor. Bir dakika bekleyip tekrar dene.');
    else if (code === 16) err = new Error('Bu anahtarın erişim seviyesi yetmiyor. Limited Access seviyesinde yeni bir anahtar oluştur.');
    else err = new Error('Torn hata verdi (' + code + '): ' + msg);
    err.code = code;
    return err;
  }
  var RATE_MAX = 90, rateLocal = [];
  function rateGate() {
    return new Promise(function (resolve) {
      (function tryIt() {
        var now = Date.now(), arr = (HOSTAPI && HOSTAPI.rateGet ? HOSTAPI.rateGet() : rateLocal).filter(function (t) { return now - t < 60000; });
        if (arr.length >= RATE_MAX) { setTimeout(tryIt, 1500); return; }
        arr.push(now);
        if (HOSTAPI && HOSTAPI.rateSet) HOSTAPI.rateSet(arr); else rateLocal = arr;
        resolve();
      })();
    });
  }
  function pollOk(name, ms) { return HOSTAPI && HOSTAPI.pollGate ? HOSTAPI.pollGate(name, ms) : true; }
  function apiGet(path, params, base) {
    var u = new URL('https://api.torn.com' + (base == null ? '/v2' : base) + path);
    Object.keys(params || {}).forEach(function (k) { u.searchParams.set(k, params[k]); });
    u.searchParams.set('key', getKey());
    u.searchParams.set('comment', 'torn-helper');
    return rateGate().then(function () { return gmFetch(u.toString()); }).then(function (r) {
      return r.json().then(function (j) { return { j: j, status: r.status }; }, function () {
        throw new Error('Torn okunabilir bir yanıt vermedi (HTTP ' + r.status + ').');
      });
    }, function () {
      var e = new Error('Torn\'a bağlanılamadı. İnternetini kontrol et. Sorun sürerse tarayıcı bu sayfanın Torn API\'sine istek atmasını engelliyor olabilir.');
      e.net = true;
      throw e;
    }).then(function (res) {
      if (res.j && res.j.error) throw apiError(res.j.error);
      return res.j;
    });
  }
  function pickList(j) {
    if (Array.isArray(j)) return j;
    if (!j || typeof j !== 'object') return null;
    var names = ['list', 'targets', 'contacts'];
    for (var i = 0; i < names.length; i++) {
      var v = j[names[i]];
      if (Array.isArray(v)) return v;
      if (v && typeof v === 'object') {
        return Object.keys(v).map(function (k) { return Object.assign({ id: k }, v[k]); });
      }
    }
    var keys = Object.keys(j);
    for (var k = 0; k < keys.length; k++) if (Array.isArray(j[keys[k]])) return j[keys[k]];
    return null;
  }
  function normStatus(s) {
    if (!s) return null;
    if (typeof s === 'string') return { state: s, description: s, until: 0 };
    return { state: s.state || '', description: s.description || '', until: s.until || 0 };
  }
  function showRaw(obj) {
    $('dbg').hidden = false;
    try { $('dbg-t').value = JSON.stringify(obj, null, 2).slice(0, 4000); } catch (e) { $('dbg-t').value = String(obj); }
  }
  async function fetchAllTargets() {
    var cats = ['Targets', 'targets'], cat = null, page = null, lastErr = null, i;
    for (i = 0; i < cats.length; i++) {
      try { page = await apiGet('/user/list', { cat: cats[i], limit: 50, offset: 0, striptags: 'true' }); cat = cats[i]; break; }
      catch (e) { lastErr = e; if (e.code === 2 || e.code === 5 || e.code === 16 || e.net) throw e; }
    }
    if (!cat) throw lastErr;
    var out = [], offset = 0;
    for (var n = 0; n < 40; n++) {
      var l = pickList(page);
      if (!l) { var e2 = new Error('Torn\'dan beklenmeyen bir yanıt geldi. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim.'); e2.raw = page; throw e2; }
      out = out.concat(l);
      if (l.length < 50) break;
      offset += 50;
      await sleep(700);
      page = await apiGet('/user/list', { cat: cat, limit: 50, offset: offset, striptags: 'true' });
    }
    return out;
  }
  function setBusy(b) {
    busy = b;
    $('sync').disabled = b;
    $('key-save').disabled = b;
    $('refresh').textContent = (b && !stopFlag && $('refresh').getAttribute('data-run')) ? 'Durdur' : 'Durumları yenile';
    $('refresh').disabled = b && !$('refresh').getAttribute('data-run');
  }
  async function syncTargets(auto) {
    if (busy) return;
    if (!getKey()) { say('api-msg', 'Önce API anahtarını kaydet. (Ana ekran).', true); return; }
    setBusy(true);
    say('api-msg', 'Hedeflerin Torn\'dan çekiliyor…', false);
    try {
      var items = await fetchAllTargets();
      var added = 0, updated = 0, now = Date.now();
      items.forEach(function (it) {
        var id = String(it.id || it.user_id || it.player_id || '').replace(/\D/g, '');
        if (!id) return;
        var st = normStatus(it.status);
        var t = targets[id];
        if (!t) {
          t = targets[id] = { id: id, name: '', note: '', addedAt: now, attacks: 0, lastAttack: 0 };
          added++;
        } else { updated++; }
        if (it.name) t.name = it.name;
        if (it.level) t.level = it.level;
        if (st) { t.status = st; t.checkedAt = now; }
      });
      save();
      render(true);
      say('api-msg', items.length + ' hedef alındı: ' + added + ' yeni' + (updated ? ', ' + updated + ' tanesi güncellendi' : '') + '.', false);
      if (!items.length) say('api-msg', 'Torn\'da hedef listen boş görünüyor.', false);
      if (items.length && ffWorked()) await fetchFF(true);
    } catch (e) {
      say('api-msg', e.message || 'Bağlantı kurulamadı.', true);
      if (e.raw) showRaw(e.raw);
    }
    setBusy(false);
  }
  async function refreshStatuses() {
    if (busy) { stopFlag = true; return; }
    if (!getKey()) { say('api-msg', 'Önce API anahtarını kaydet. (Ana ekran).', true); return; }
    var list = order(all(), 'sira');
    if (!list.length) { say('api-msg', 'Yenilenecek hedef yok.', true); return; }
    stopFlag = false;
    $('refresh').setAttribute('data-run', '1');
    setBusy(true);
    var done = 0;
    try {
      for (var i = 0; i < list.length; i++) {
        if (stopFlag) break;
        say('api-msg', 'Durumlar yenileniyor: ' + (i + 1) + '/' + list.length, false);
        var j = await apiGet('/user/' + list[i].id + '/basic', { striptags: 'true' });
        var p = (j && j.profile) || j || {};
        var st = normStatus(p.status);
        var t = targets[list[i].id];
        if (t) {
          if (st) { t.status = st; t.checkedAt = Date.now(); }
          if (p.name && !t.name) t.name = p.name;
          if (p.level) t.level = p.level;
        }
        done++;
        if (done % 5 === 0) { save(); render(false); }
        await sleep(700);
      }
      say('api-msg', (stopFlag ? 'Durduruldu. ' : 'Bitti. ') + done + ' hedefin durumu yenilendi.', false);
    } catch (e) {
      say('api-msg', (e.message || 'Hata oluştu.') + (done ? ' (' + done + ' hedef yenilendi.)' : ''), true);
    }
    $('refresh').removeAttribute('data-run');
    stopFlag = false;
    save();
    setBusy(false);
    render(true);
  }

  /* ---------- FF Scouter ---------- */
  var ffBusy = false;
  function fmtBs(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '';
    if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'b';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 1e3) return Math.round(n / 1e3) + 'k';
    return String(Math.round(n));
  }
  function ffChip(t) {
    if (t.ff == null) return '';
    var ff = Number(t.ff);
    if (!isFinite(ff)) return '';
    var bs = t.bsHuman || fmtBs(t.bs);
    var title = 'Fair Fight tahmini' + (t.ffAt ? ' (' + ago(t.ffAt) + ' alındı)' : '') + '. Stat değeri bir tahmindir.';
    return '<span class="chip" title="' + esc(title) + '">FF ' + ff.toFixed(2) + (bs ? ' · ~' + esc(bs) : '') + '</span>';
  }
  async function fetchFF(auto) {
    if (ffBusy) return;
    var key = ffKey();
    if (!key) { say('ff-msg', 'Önce bir API anahtarı kaydet. (Ana ekran).', true); return; }
    var ids = all().map(function (t) { return t.id; });
    if (!ids.length) { say('ff-msg', 'Önce listeye hedef ekle.', true); return; }
    ffBusy = true;
    $('ff-fetch').disabled = true;
    say('ff-msg', 'FF Scouter değerleri alınıyor…', false);
    try {
      var got = 0;
      for (var i = 0; i < ids.length; i += 200) {
        var u = new URL('https://ffscouter.com/api/v1/get-stats');
        u.searchParams.set('key', key);
        u.searchParams.set('targets', ids.slice(i, i + 200).join(','));
        var r;
        try { r = await gmFetch(u.toString()); }
        catch (e) { throw new Error('FF Scouter\'a bağlanılamadı. İnternetini kontrol et. Sorun sürerse tarayıcı bu sayfanın ffscouter.com\'a istek atmasını engelliyor olabilir.'); }
        var j;
        try { j = await r.json(); } catch (e) { throw new Error('FF Scouter okunabilir bir yanıt vermedi (HTTP ' + r.status + ').'); }
        if (!Array.isArray(j)) {
          showRaw(j);
          var m = j && (j.error || j.message);
          if (r.status === 429) throw new Error('FF Scouter çok sık istek geldiğini söylüyor. Bir dakika bekle.');
          throw new Error('FF Scouter hata verdi' + (m ? ': ' + (typeof m === 'string' ? m : JSON.stringify(m)) : '') + '. Anahtarın ffscouter.com\'da kayıtlı olduğundan emin ol.');
        }
        j.forEach(function (it) {
          var t = targets[String(it && it.player_id)];
          if (!t || it.fair_fight == null) return;
          t.ff = it.fair_fight;
          t.bs = it.bs_estimate;
          t.bsHuman = it.bs_estimate_human || '';
          t.ffAt = Date.now();
          got++;
        });
        if (i + 200 < ids.length) await sleep(600);
      }
      save();
      render(true);
      setFfWorked();
      say('ff-msg', got ? got + ' hedef için FF değeri alındı.' : 'FF Scouter bu hedefler için tahmin vermedi.', !got);
    } catch (e) {
      say('ff-msg', e.message || 'FF değerleri alınamadı.', true);
    }
    ffBusy = false;
    $('ff-fetch').disabled = false;
  }

  /* ---------- kendi statların ve kolay hedef ---------- */
  var MY_LS = 'torn-mystats-v1';
  var my = { total: 0, str: 0, def: 0, spd: 0, dex: 0, manual: false, at: 0 };
  var found = [];
  function loadMy() { try { var r = LS.getItem(MY_LS); if (r) Object.assign(my, JSON.parse(r)); } catch (e) {} snapNow(MY_LS); }
  function saveMy() { try { LS.setItem(MY_LS, JSON.stringify(my)); } catch (e) {} snapNow(MY_LS); }
  function parseHuman(str) {
    var m = String(str || '').trim().toLowerCase().replace(/\s/g, '').replace(',', '.').match(/^(\d+(?:\.\d+)?)([kmb]?)$/);
    if (!m) return null;
    return parseFloat(m[1]) * { '': 1, k: 1e3, m: 1e6, b: 1e9 }[m[2]];
  }
  function fmtFull(n) { return Math.round(n).toLocaleString(loc()); }
  function deepFind(o, key, depth) {
    depth = depth || 0;
    if (!o || typeof o !== 'object' || depth > 4) return undefined;
    if (Object.prototype.hasOwnProperty.call(o, key)) return o[key];
    var ks = Object.keys(o);
    for (var i = 0; i < ks.length; i++) { var r = deepFind(o[ks[i]], key, depth + 1); if (r !== undefined) return r; }
    return undefined;
  }
  function statNum(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && v !== '' && !isNaN(v)) return Number(v);
    if (v && typeof v === 'object') {
      if (typeof v.value === 'number') return v.value;
      if (typeof v.total === 'number') return v.total;
    }
    return null;
  }
  function renderStats() {
    var el = $('mystats');
    if (!my.total) { el.innerHTML = '<span>Henüz stat yok. Torn\'dan çek ya da toplamı elle yaz.</span>'; return; }
    var cells = [['Toplam', my.total]];
    if (my.str) cells.push(['Güç', my.str]);
    if (my.def) cells.push(['Savunma', my.def]);
    if (my.spd) cells.push(['Hız', my.spd]);
    if (my.dex) cells.push(['Çeviklik', my.dex]);
    el.innerHTML = cells.map(function (c) { return '<div>' + c[0] + '<b>' + fmtFull(c[1]) + '</b></div>'; }).join('') +
      '<div>Kaynak<b style="font-size:13px">' + (my.manual ? 'elle girildi' : 'Torn, ' + esc(ago(my.at))) + '</b></div>';
  }
  async function fetchMyStats() {
    if (!getKey()) { say('stats-msg', 'Önce Torn API anahtarını kaydet. (Ana ekran).', true); return; }
    say('stats-msg', 'Statların alınıyor…', false);
    try {
      var j = await apiGet('/user/battlestats', {});
      var s1 = statNum(deepFind(j, 'strength')), d1 = statNum(deepFind(j, 'defense')), sp = statNum(deepFind(j, 'speed')), dx = statNum(deepFind(j, 'dexterity')), t = statNum(deepFind(j, 'total'));
      if (t == null && s1 != null && d1 != null && sp != null && dx != null) t = s1 + d1 + sp + dx;
      if (!t) { showRaw(j); throw new Error('Torn\'un yanıtından statlarını okuyamadım. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim. Toplamı elle de yazabilirsin.'); }
      my = { total: t, str: s1 || 0, def: d1 || 0, spd: sp || 0, dex: dx || 0, manual: false, at: Date.now() };
      saveMy(); renderStats(); render(true); renderFound();
      say('stats-msg', 'Statların güncellendi.', false);
    } catch (e) { say('stats-msg', e.message || 'Statlar alınamadı.', true); }
  }
  function setManualTotal() {
    var v = parseHuman($('my-total').value);
    if (!v || v < 1000) { say('stats-msg', 'Toplam statı 850m, 1.2b ya da 950000000 gibi yaz.', true); return; }
    my = { total: v, str: 0, def: 0, spd: 0, dex: 0, manual: true, at: Date.now() };
    saveMy(); renderStats(); render(true); renderFound();
    $('my-total').value = '';
    say('stats-msg', 'Toplam stat kaydedildi.', false);
  }
  function ratioOf(t) {
    var bs = Number(t.bs);
    return (my.total && isFinite(bs) && bs > 0) ? bs / my.total : null;
  }
  function easyLimit() { return parseFloat($('fd-ratio').value) || 2; }
  function ratioChip(t) {
    var f = Number(t.ff);
    if (t.ff == null || !isFinite(f)) return '';
    var label = f <= 2 ? 'Kolay' : (f <= 3.5 ? 'Orta' : 'Zor');
    var cls = f <= 2 ? ' ok' : (f <= 3.5 ? '' : ' warn');
    var r = ratioOf(t);
    var pct = r == null ? '' : Math.round(r * 100);
    var title = 'FF ' + f.toFixed(2) + ' (FF Scouter: 2 ve altı kolay, 3.5 üstü zor).' + (pct === '' ? '' : ' Rakibin tahmini statı seninkinin yaklaşık %' + pct + ' kadarı.') + ' Tahmin kesin değildir.';
    return '<span class="chip' + cls + '" title="' + esc(title) + '">' + label + (pct === '' ? '' : ' · %' + pct) + '</span>';
  }
  function clampInt(v, lo, hi, d) { var n = parseInt(v, 10); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; }
  /* ---------- görülenler ve yeni aday arama ---------- */
  var SEEN_LS = 'torn-gorulen-v1';
  var seen = {}, seenN = 0, seenTimer = null, seenArm = null;
  function renderSeen() { var bt = $('seen-reset'); if (bt && !seenArm) bt.textContent = 'Görülenleri sıfırla (' + seenN + ')'; }
  function loadSeen() {
    try { var r = LS.getItem(SEEN_LS); if (r) JSON.parse(r).forEach(function (id) { if (!seen[id]) { seen[id] = 1; seenN++; } }); } catch (e) {}
    renderSeen();
  }
  function saveSeen() {
    var ids = Object.keys(seen);
    if (ids.length > 30000) ids = ids.slice(-30000);
    try { LS.setItem(SEEN_LS, JSON.stringify(ids)); } catch (e) {}
    renderSeen();
  }
  function markSeen(id) {
    if (!id || seen[id]) return;
    seen[id] = 1; seenN++;
    clearTimeout(seenTimer);
    seenTimer = setTimeout(saveSeen, 400);
  }
  var findBusy = false, findStop = false;
  async function ffQuery(key, rg, o) {
    var u = new URL('https://ffscouter.com/api/v1/get-targets');
    u.searchParams.set('key', key);
    u.searchParams.set('minlevel', rg.lo);
    u.searchParams.set('maxlevel', rg.hi);
    if (rg.f0 > 1) u.searchParams.set('minff', rg.f0.toFixed(2));
    u.searchParams.set('maxff', rg.f1.toFixed(2));
    u.searchParams.set('inactiveonly', o.inactive ? 1 : 0);
    u.searchParams.set('factionless', o.faction ? 1 : 0);
    u.searchParams.set('limit', 50);
    var r;
    try { r = await gmFetch(u.toString()); }
    catch (e) { throw new Error('FF Scouter servisine bağlanılamadı. İnternetini kontrol et. Sorun sürerse tarayıcı bu sayfanın ffscouter.com adresine istek atmasını engelliyor olabilir.'); }
    var j;
    try { j = await r.json(); } catch (e) { throw new Error('FF Scouter okunabilir bir yanıt vermedi (HTTP ' + r.status + ').'); }
    var list = pickList(j);
    if (!list) {
      showRaw(j);
      var m = j && (j.error || j.message);
      if (r.status === 429) throw new Error('FF Scouter çok sık istek geldiğini söylüyor. Bir dakika bekle.');
      throw new Error('FF Scouter aday listesi vermedi' + (m ? ': ' + (typeof m === 'string' ? m : JSON.stringify(m)) : '') + '. Anahtarın ffscouter.com sitesinde kayıtlı olduğundan emin ol.');
    }
    return list;
  }
  /* Sunucu istek başına en fazla 50 aday veriyor ve sayfa atlatma yok. 50 dolu dönen aralık
     önce seviyeye, seviye tek kalınca FF aralığına bölünüp yeniden sorulur. */
  async function searchNew(o) {
    var queue = [{ lo: o.lo, hi: o.hi, f0: 1, f1: o.capFF }];
    var maxCalls = o.maxCalls || 40;
    var res = { items: [], scanned: 0, skipped: 0, calls: 0, noBs: 0, capped: false, error: null };
    var have = {};
    try {
      while (queue.length && res.items.length < o.want && !o.stop()) {
        if (res.calls >= maxCalls) { res.capped = true; break; }
        var rg = queue.shift();
        o.progress(res.calls + 1, res.items.length);
        var list = await ffQuery(o.key, rg, o);
        res.calls++;
        res.scanned += list.length;
        list.map(mapCand).forEach(function (c) {
          if (!c.id || have[c.id]) return;
          have[c.id] = 1;
          var fv = Number(c.ff);
          if (c.ff == null || !isFinite(fv)) { res.noBs++; return; }
          if (fv > o.capFF + 0.005) return;
          if ((o.dropListed && targets[c.id]) || (o.skipSeen && seen[c.id])) { res.skipped++; return; }
          if (res.items.length < o.want) res.items.push(c);
        });
        if (list.length >= 50 && res.items.length < o.want) {
          if (rg.hi > rg.lo) {
            var mid = Math.floor((rg.lo + rg.hi) / 2);
            queue.push({ lo: rg.lo, hi: mid, f0: rg.f0, f1: rg.f1 }, { lo: mid + 1, hi: rg.hi, f0: rg.f0, f1: rg.f1 });
          } else if (rg.f1 - rg.f0 > 0.06) {
            var fm = (rg.f0 + rg.f1) / 2;
            queue.push({ lo: rg.lo, hi: rg.hi, f0: rg.f0, f1: fm }, { lo: rg.lo, hi: rg.hi, f0: fm, f1: rg.f1 });
          }
        }
        if (queue.length && res.items.length < o.want) await sleep(1200);
      }
    } catch (e) {
      if (!res.items.length) throw e;
      res.error = e.message || 'Arama yarıda kesildi.';
    }
    return res;
  }
  function searchOpts(extra) {
    var lo = clampInt($('fd-min').value, 1, 100, 1), hi = clampInt($('fd-max').value, 1, 100, 100);
    if (lo > hi) { var tmp = lo; lo = hi; hi = tmp; }
    var capFF = easyLimit();
    var mf = parseFloat(String($('fd-maxff').value).replace(',', '.'));
    if (isFinite(mf) && mf >= 1) capFF = Math.min(capFF, mf);
    var o = { key: ffKey(), lo: lo, hi: hi, capFF: capFF, skipSeen: $('fd-unseen').checked, inactive: $('fd-inactive').checked, faction: $('fd-faction').checked };
    return Object.assign(o, extra);
  }
  async function findTargets() {
    if (findBusy) { findStop = true; return; }
    if (!ffKey()) { say('find-msg', 'Önce bir API anahtarı kaydet. (Ana ekran).', true); return; }
    var want = clampInt($('fd-limit').value, 1, 50, 50);
    var minNwF = parseHuman($('fd-nw').value), nwFailed = 0;
    findBusy = true; findStop = false;
    $('find-go').textContent = 'Durdur';
    say('find-msg', 'Yeni adaylar aranıyor…', false);
    try {
      var res = await searchNew(searchOpts({
        want: want,
        dropListed: $('fd-unseen').checked,
        progress: function (c, n) { say('find-msg', 'Yeni adaylar aranıyor: ' + c + '. istek, ' + n + '/' + want + ' bulundu', false); },
        stop: function () { return findStop; }
      }));
      found = res.items.slice();
      found.sort(function (a, b) { return (Number(b.ff) || 0) - (Number(a.ff) || 0); });
      if (!(minNwF || $('fd-nw-show').checked)) {
        found.forEach(function (c) { markSeen(c.id); });
      } else if (found.length) {
        var kept = [];
        for (var q = 0; q < found.length; q++) {
          if (findStop) break;
          say('find-msg', 'Networth kontrol ediliyor: ' + (q + 1) + '/' + found.length, false);
          try {
            var nv = await fetchNetworth(found[q].id);
            found[q].nw = nv;
            if (!minNwF || nv >= minNwF) kept.push(found[q]);
          } catch (e2) {
            if (e2.code === 2 || e2.code === 5 || e2.code === 16 || e2.net) { found = kept; throw e2; }
            nwFailed++;
            if (!minNwF) kept.push(found[q]);
          }
          markSeen(found[q].id);
          await sleep(700);
        }
        found = kept;
        found.sort(function (a, b) {
          var na = a.nw == null ? -Infinity : a.nw, nb = b.nw == null ? -Infinity : b.nw;
          return (nb - na) || ((Number(b.ff) || 0) - (Number(a.ff) || 0));
        });
      }
      renderFound();
      var msg;
      if (!res.items.length) {
        msg = res.skipped ? 'Yeni aday çıkmadı: ' + res.scanned + ' aday tarandı, ' + res.skipped + ' tanesi daha önce görüldüğü için atlandı. "Görülenleri sıfırla" düğmesini kullan ya da seviye ve FF ayarlarını gevşet.'
                          : 'FF Scouter bu filtrelerle aday bulamadı. Seviye aralığını genişlet.';
      } else {
        msg = res.items.length + ' yeni aday bulundu' + (minNwF ? ', ' + found.length + ' tanesi networth şartına uyuyor' : '') + '. ' + res.scanned + ' aday tarandı' + (res.skipped ? ', ' + res.skipped + ' tanesi daha önce görüldüğü için atlandı' : '') + ' (' + res.calls + ' istek).';
      }
      if (res.noBs) msg += ' ' + res.noBs + ' adayın FF değeri yok.';
      if (nwFailed) msg += ' ' + nwFailed + ' adayın networth değeri alınamadı.';
      if (res.capped) msg += ' Arama istek sınırına ulaştı, durdu.';
      if (findStop) msg += ' Durduruldu.';
      if (res.error) msg += ' Arama yarıda kesildi: ' + res.error;
      say('find-msg', msg, !res.items.length || !!res.error);
    } catch (e) { renderFound(); say('find-msg', e.message || 'Adaylar alınamadı.', true); }
    findBusy = false; findStop = false;
    $('find-go').textContent = 'Hedefleri bul';
  }
  function foundHtml(c) {
    var inList = !!targets[c.id];
    var ff = Number(c.ff);
    var bs = c.bsHuman || fmtBs(Number(c.bs));
    return '<li class="row" data-fid="' + esc(c.id) + '">' +
      '<div class="who"><span class="name' + (c.name ? '' : ' empty') + '">' + esc(c.name || 'isimsiz') + '</span>' +
      '<span class="uid">#' + esc(c.id) + (c.level ? ' · Sv ' + esc(c.level) : '') + '</span>' + ratioChip(c) + nwChip(c) + '</div>' +
      (inList ? '<span class="atk add" aria-disabled="true">Listede</span>' : '<button type="button" class="atk add" data-add="' + esc(c.id) + '">Ekle</button>') +
      '<div class="meta">' + (isFinite(ff) && c.ff != null ? '<span>FF ' + ff.toFixed(2) + '</span>' : '') + (bs ? '<span>~' + esc(bs) + '</span>' : '') + '</div>' +
      '<div class="acts"><a class="link" href="' + esc(profUrl(c.id)) + '" target="_blank" rel="noopener noreferrer">Profil</a></div></li>';
  }
  function renderFound() {
    var ul = $('found');
    ul.hidden = !found.length;
    ul.innerHTML = found.map(foundHtml).join('');
    $('find-addall').hidden = !found.some(function (c) { return !targets[c.id]; });
  }
  function addCandidate(c) {
    markSeen(c.id);
    if (targets[c.id]) return false;
    var t = { id: c.id, name: c.name || '', note: '', addedAt: Date.now(), attacks: 0, lastAttack: 0 };
    if (c.level) t.level = c.level;
    if (c.nw != null) { t.nw = c.nw; t.nwAt = Date.now(); }
    if (c.ff != null) { t.ff = c.ff; t.bs = c.bs; t.bsHuman = c.bsHuman; t.ffAt = Date.now(); }
    targets[c.id] = t;
    return true;
  }

  /* ---------- networth ve mug tavanı ---------- */
  var MUG_RATE = 0.05;
  var nwBusy = false, nwStop = false;
  function fmtMoney(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '';
    return (n < 0 ? '-' : '') + '$' + fmtBs(Math.abs(n));
  }
  function nwExtract(o, d) {
    d = d || 0;
    if (!o || typeof o !== 'object' || d > 5) return null;
    if (o.name === 'networth') { var a = statNum(o.value); if (a != null) return a; }
    if (Object.prototype.hasOwnProperty.call(o, 'networth')) { var b = statNum(o.networth); if (b != null) return b; }
    var ks = Object.keys(o);
    for (var i = 0; i < ks.length; i++) { var r = nwExtract(o[ks[i]], d + 1); if (r != null) return r; }
    return null;
  }
  async function fetchNetworth(id) {
    var j = await apiGet('/user/' + id + '/personalstats', { stat: 'networth' });
    var v = nwExtract(j);
    if (v == null) {
      showRaw(j);
      throw new Error('Torn networth değerini vermedi. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim.');
    }
    return v;
  }
  function nwChip(t) {
    if (t.nw == null || !isFinite(Number(t.nw))) return '';
    var nw = Number(t.nw);
    var cap = nw > 0 ? nw * MUG_RATE : 0;
    var title = 'Networth ' + fmtMoney(nw) + (t.nwAt ? ' (' + ago(t.nwAt) + ' alındı)' : '') + '. Mug nakdin yaklaşık yüzde 5 kadarını alır. Networth nakitten fazlasını içerdiği için bu bir tavandır, gerçek kazanç genelde çok daha düşüktür.';
    return '<span class="chip" title="' + esc(title) + '">NW ' + esc(fmtMoney(nw)) + (cap ? ' · tavan ~' + esc(fmtMoney(cap)) : '') + '</span>';
  }
  async function fetchAllNetworth() {
    if (nwBusy) { nwStop = true; return; }
    if (busy || ffBusy) { say('nw-msg', 'Önce diğer işlemin bitmesini bekle.', true); return; }
    if (!getKey()) { say('nw-msg', 'Önce Torn API anahtarını kaydet. (Ana ekran).', true); return; }
    var list = all();
    if (!list.length) { say('nw-msg', 'Önce listeye hedef ekle.', true); return; }
    nwBusy = true; nwStop = false;
    $('nw-fetch').textContent = 'Durdur';
    var done = 0;
    try {
      for (var i = 0; i < list.length; i++) {
        if (nwStop) break;
        say('nw-msg', 'Networth alınıyor: ' + (i + 1) + '/' + list.length, false);
        var v = await fetchNetworth(list[i].id);
        var t = targets[list[i].id];
        if (t) { t.nw = v; t.nwAt = Date.now(); }
        done++;
        if (done % 5 === 0) { save(); render(false); }
        await sleep(700);
      }
      say('nw-msg', (nwStop ? 'Durduruldu. ' : 'Bitti. ') + done + ' hedefin networth değeri alındı.', false);
    } catch (e) {
      say('nw-msg', (e.message || 'Hata oluştu.') + (done ? ' (' + done + ' hedef alındı.)' : ''), true);
    }
    nwBusy = false; nwStop = false;
    $('nw-fetch').textContent = 'Networth çek';
    save();
    render(true);
  }

  /* ---------- ayarlar, sayaç, mug koruması ---------- */
  var SET_LS = 'torn-ayar-v1', LOG_LS = 'torn-attacklog-v1';
  var cfg = { gap: 10, auto: true, mug: false, keys: false, level: 0, bonus: 0, mult: 1 };
  var alog = { log: [], resetAt: 0, todayFrom: 0 };
  function loadCfg() { try { var r = LS.getItem(SET_LS); if (r) Object.assign(cfg, JSON.parse(r)); } catch (e) {} snapNow(SET_LS); }
  function saveCfg() { try { LS.setItem(SET_LS, JSON.stringify(cfg)); } catch (e) {} snapNow(SET_LS); }
  function loadLog() {
    try {
      var r = LS.getItem(LOG_LS);
      if (r) { var o = JSON.parse(r); if (o && Array.isArray(o.log)) alog = { log: o.log, resetAt: o.resetAt || 0, todayFrom: o.todayFrom || 0 }; }
    } catch (e) {}
    snapNow(LOG_LS);
  }
  function saveLog() {
    if (alog.log.length > 5000) alog.log = alog.log.slice(-5000);
    try { LS.setItem(LOG_LS, JSON.stringify(alog)); } catch (e) {}
    snapNow(LOG_LS);
  }
  function logAttack(ts) { alog.log.push(ts || Date.now()); saveLog(); }
  function applyCfgToInputs() {
    $('q-gap').value = cfg.gap;
    $('q-auto').checked = !!cfg.auto;
    $('q-mug').checked = !!cfg.mug;
    $('q-keys').checked = !!cfg.keys;
    $('h-level').value = String(cfg.level);
    $('h-bonus').value = cfg.bonus;
    $('h-mult').value = cfg.mult;
  }
  function numOr(v, d) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : d; }
  function readCfgInputs() {
    cfg.gap = Math.max(0, numOr($('q-gap').value, 10));
    cfg.auto = $('q-auto').checked;
    cfg.mug = $('q-mug').checked;
    cfg.keys = $('q-keys').checked;
    cfg.level = Math.min(9, Math.max(0, parseInt($('h-level').value, 10) || 0));
    cfg.bonus = Math.min(100, Math.max(0, numOr($('h-bonus').value, 0)));
    cfg.mult = Math.max(0, numOr($('h-mult').value, 1));
    saveCfg();
  }
  var MUG_PROTECT_MS = 12 * 3600000;
  function mugLeft(t) {
    if (!t.mugAt) return 0;
    var r = 1 - (Date.now() - t.mugAt) / MUG_PROTECT_MS;
    return r > 0 ? r : 0;
  }
  function mugChip(t) {
    var r = mugLeft(t);
    if (r <= 0) return '';
    return '<span class="chip warn" title="Mug sonrası kalan nakit 12 saat boyunca doğrusal azalan bir korumada. Kalan koruma yaklaşık %' + Math.round(r * 100) + '.">Mug koruması %' + Math.round(r * 100) + '</span>';
  }
  /* Torn'un verdiği tatlı sayısı (/user/competition) */
  var TREATS_LS = 'torn-treats-v1', LEVEL_NAMES = ['spooky', 'creepy', 'freaky', 'frightful', 'haunting', 'shocking', 'terrifying', 'horrifying', 'petrifying', 'nightmarish'];
  var treats = null, treatsBusy = false;
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  async function treatsLoad(force) {
    if (treatsBusy || !getKey()) return;
    if (!force && !pollOk('treats', 55000)) return;
    treatsBusy = true;
    try {
      var j = await apiGet('/user/competition', {});
      var c = deepFind(j, 'competition') || j || {};
      if (c && /halloween/i.test(String(c.name || '')) && isFinite(Number(c.treats_collected))) {
        var n = Number(c.treats_collected), base = n, day = dayKey();
        try { var o = JSON.parse(lsGet(TREATS_LS) || 'null'); if (o && o.day === day && isFinite(o.base) && o.base <= n) base = o.base; } catch (e) {}
        lsSet(TREATS_LS, JSON.stringify({ day: day, base: base }));
        var bn = c.basket && c.basket.name ? String(c.basket.name) : '';
        treats = { n: n, today: n - base, basket: bn, at: Date.now() };
        var m = /:\s*([A-Za-z]+)\s*$/.exec(bn), idx = m ? LEVEL_NAMES.indexOf(m[1].toLowerCase()) : -1;
        if (idx > -1 && idx !== cfg.level) { cfg.level = idx; saveCfg(); applyCfgToInputs(); }
      } else treats = null;
    } catch (e) {}
    treatsBusy = false;
    if (treats) shareSet('treats', treats);
    renderHalo();
  }
  function renderHalo() {
    var el = $('halo-stats');
    if (!el) return;
    var now = Date.now(), today = 0, hour = 0, since = 0;
    alog.log.forEach(function (ts) {
      if (isToday(ts)) today++;
      if (now - ts < 3600000) hour++;
      if (ts >= alog.resetAt) since++;
    });
    var chance = Math.min(100, 35 + 5 * cfg.level + cfg.bonus);
    var per = (chance / 100) * cfg.mult;
    var fx = function (n) { var v = n * per; return v >= 10 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, ''); };
    el.innerHTML =
      '<div>Tatlı şansı<b>%' + (Math.round(chance * 10) / 10) + '</b></div>' +
      '<div>Bugün saldırı<b>' + today + '</b></div>' +
      '<div>Bugün tahmini tatlı<b>~' + fx(today) + '</b></div>' +
      '<div>Son 1 saat<b>' + hour + '</b></div>' +
      '<div>Sıfırlamadan beri<b>' + since + ' · ~' + fx(since) + '</b></div>' +
      (treats ? '<div>Toplanan tatlı<b>' + treats.n + '</b></div><div>Bugün (kontrolden beri)<b>+' + treats.today + '</b></div>' + (treats.basket ? '<div>Sepet<b>' + esc(treats.basket.replace(/^Halloween Basket\s*:\s*/i, '')) + '</b></div>' : '') : '');
  }

  /* ---------- sıra modu ---------- */
  var warmBusy = false, warmErrAt = 0, warmMsg = '', lastQAtk = 0;
  function queueList() {
    var now = Date.now(), gap = (cfg.gap || 0) * 60000;
    var minNw = parseHuman($('min-nw').value), easyOnly = $('only-easy').checked, lim = easyLimit();
    var l = all().filter(function (t) {
      if (!attackable(t)) return false;
      if (t.skipUntil && t.skipUntil > now) return false;
      if (gap && t.lastAttack && t.lastAttack >= (alog.todayFrom || 0) && now - t.lastAttack < gap) return false;
      if (cfg.mug && mugLeft(t) > 0.2) return false;
      if (easyOnly) { var ef = Number(t.ff); if (t.ff == null || !isFinite(ef) || ef > lim + 0.005) return false; }
      if (minNw && (t.nw == null || t.nw < minNw)) return false;
      return true;
    });
    return order(l, cfg.mug ? 'nw' : $('sort').value);
  }
  /* düğmedeki Saldır: sıradaki hedefin durumunu tazele, saldırıyı kaydet, adresi ver */
  async function quickAttack() {
    if (!getKey()) return { err: 'Önce API anahtarını kaydet (Ana ekran).' };
    for (var n = 0; n < 4; n++) {
      var cur = queueList()[0];
      if (!cur) return { err: 'Sırada saldırılabilir hedef yok.' };
      if (cur.checkedAt && Date.now() - cur.checkedAt < 120000) { recordAttack(cur.id, cfg.mug); return { url: atkUrl(cur.id) }; }
      try {
        var j = await apiGet('/user/' + cur.id + '/basic', { striptags: 'true' });
        var pr = (j && j.profile) || j || {}, st = normStatus(pr.status), t = targets[cur.id];
        if (t) { if (st) t.status = st; t.checkedAt = Date.now(); if (pr.name && !t.name) t.name = pr.name; if (pr.level) t.level = pr.level; save(); }
      } catch (e) { recordAttack(cur.id, cfg.mug); return { url: atkUrl(cur.id) }; }
    }
    return { err: 'Uygun hedef bulunamadı.' };
  }
  function skipCurrent() {
    var cur = queueList()[0];
    if (!cur) return;
    targets[cur.id].skipUntil = Date.now() + 30 * 60000;
    save();
    render(true);
  }
  function renderQueue() {
    var card = $('q-card');
    if (!card) return;
    var q = queueList(), cur = q[0], now = Date.now();
    if (!cur) {
      card.innerHTML = '<p class="hint" style="margin:0">' + (all().length
        ? 'Süzgeçlere ve ara süreye uyan saldırılabilir hedef kalmadı. Hedef bulucudan "Havuzu doldur" ile yeni hedef ekleyebilir ya da ara süreyi kısaltabilirsin.'
        : 'Önce listeye hedef ekle. Hedef bulucudaki "Havuzu doldur" düğmesi bunu toplu yapar.') + '</p>';
    } else {
      var nxt = q.slice(1, 6).map(function (t) { return esc(t.name || ('#' + t.id)); }).join(', ');
      card.innerHTML = '<div class="qcard">' +
        '<div class="who"><span class="name' + (cur.name ? '' : ' empty') + '">' + esc(cur.name || 'isimsiz') + '</span>' +
        '<span class="uid">#' + esc(cur.id) + (cur.level ? ' · Sv ' + esc(cur.level) : '') + '</span>' +
        statusChip(cur) + ffChip(cur) + ratioChip(cur) + nwChip(cur) + '</div>' +
        '<div class="qmeta">' + (cur.note ? esc(cur.note) + ' · ' : '') + (cur.checkedAt ? 'Durum ' + esc(ago(cur.checkedAt)) + ' kontrol edildi' : 'Durum henüz kontrol edilmedi') + (cfg.mug ? ' · Mug modu açık, bu saldırı mug olarak işaretlenir' : '') + '</div>' +
        '<div class="qbtns"><a id="q-atk" class="atk" data-id="' + esc(cur.id) + '" href="' + esc(atkUrl(cur.id)) + '" target="_blank" rel="noopener noreferrer">Saldır</a>' +
        '<button type="button" class="btn" id="q-skip">Atla</button></div>' +
        (nxt ? '<div class="qnext">Sırada: ' + nxt + '</div>' : '') + '</div>';
    }
    var hosp = all().filter(function (t) {
      var st = stState(t);
      return t.status && (st === 'hospital' || st === 'jail') && t.status.until * 1000 > now;
    }).sort(function (a, b) { return a.status.until - b.status.until; })[0];
    $('q-info').textContent = q.length + ' hedef sırada.' +
      (hosp ? ' En yakın hastane ya da hapis çıkışı: ' + (hosp.name || ('#' + hosp.id)) + ', ' + remain(hosp.status.until - Math.floor(now / 1000)) + '.' : '') +
      (warmMsg ? ' ' + warmMsg : '');
    renderEnergy();
    if (!en.at) fetchEnergy();
    warmQueue();
    miniRender();
  }
  async function warmQueue() {
    if (!((curView === 'halloween' && fullOpen()) || miniOn('halloween')) || warmBusy || !cfg.auto || !getKey() || busy || nwBusy || ffBusy) return;
    if (warmErrAt && Date.now() - warmErrAt < 300000) return;
    warmBusy = true;
    try {
      for (var n = 0; n < 6; n++) {
        var stale = queueList().slice(0, 4).filter(function (t) { return !t.checkedAt || Date.now() - t.checkedAt > 120000; })[0];
        if (!stale) break;
        var j = await apiGet('/user/' + stale.id + '/basic', { striptags: 'true' });
        var pr = (j && j.profile) || j || {};
        var st = normStatus(pr.status);
        var t = targets[stale.id];
        if (t) {
          if (st) t.status = st;
          t.checkedAt = Date.now();
          if (pr.name && !t.name) t.name = pr.name;
          if (pr.level) t.level = pr.level;
        }
        warmMsg = '';
        save();
        render(false);
        await sleep(800);
      }
    } catch (e) {
      warmErrAt = Date.now();
      warmMsg = 'Otomatik durum kontrolü durdu: ' + (e.message || 'hata') + ' Beş dakika sonra yeniden denenecek.';
    }
    warmBusy = false;
  }

  /* ---------- bugünü sıfırla ---------- */
  function resetToday() {
    var n = 0;
    alog.todayFrom = Date.now();
    saveLog();
    Object.keys(targets).forEach(function (id) {
      var t = targets[id];
      if (t.mugAt) { if (mugLeft(t) > 0) n++; delete t.mugAt; }
    });
    save();
    render(true);
    return n;
  }
  var rstArm = {}, rstTimer = {};
  function bindResetToday(id, idle) {
    var bt = $(id);
    bt.addEventListener('click', function () {
      clearTimeout(rstTimer[id]);
      if (!rstArm[id]) {
        rstArm[id] = true;
        bt.textContent = 'Emin misin? Sıfırla';
        rstTimer[id] = setTimeout(function () { rstArm[id] = false; bt.textContent = idle; }, 3500);
        return;
      }
      rstArm[id] = false;
      var n = resetToday();
      bt.textContent = n ? 'Sıfırlandı · ' + n + ' mug koruması kalktı' : 'Sıfırlandı';
      rstTimer[id] = setTimeout(function () { bt.textContent = idle; }, 3500);
    });
  }

  /* ---------- enerji ---------- */
  var ENERGY_COST = 25;
  var en = { cur: null, max: null, at: 0, err: '' };
  var energyBusy = false, energyErrAt = 0;
  async function fetchEnergy() {
    if (energyBusy || !getKey()) return;
    if (energyErrAt && Date.now() - energyErrAt < 300000) return;
    energyBusy = true;
    try {
      var j = await apiGet('/user/bars', {});
      var e = deepFind(j, 'energy');
      var cur = null, max = null;
      if (e && typeof e === 'object') { cur = statNum(e.current); max = statNum(e.maximum != null ? e.maximum : e.max); }
      else if (e != null) cur = statNum(e);
      if (cur == null) { showRaw(j); throw new Error('Torn enerji değerini vermedi.'); }
      en = { cur: cur, max: max, at: Date.now(), err: '' };
      energyErrAt = 0;
      if (HOSTAPI && HOSTAPI.energySet && max) HOSTAPI.energySet({ cur: cur, max: max, at: en.at });
    } catch (err) {
      en.err = err.message || 'Enerji alınamadı.';
      energyErrAt = Date.now();
    }
    energyBusy = false;
    renderEnergy();
  }
  /* başka sekme güncelledi ise onun değerini al (istek yalnızca bir sekmeden gider) */
  function syncEnergy() {
    var s = HOSTAPI && HOSTAPI.energyGet ? HOSTAPI.energyGet() : null;
    if (!s || !(s.at > en.at) || !isFinite(Number(s.cur))) return;
    en = { cur: Number(s.cur), max: Number(s.max) || en.max, at: s.at, err: '' };
    if (me.bars && me.bars.energy && typeof me.bars.energy === 'object' && s.at > homeAt) { me.bars.energy.current = en.cur; if (en.max) me.bars.energy.maximum = en.max; }
    renderEnergy();
  }
  function shareSet(n, o) { try { if (HOSTAPI && HOSTAPI.shareSet) HOSTAPI.shareSet(n, o); } catch (e) {} }
  function shareGet(n) { try { return HOSTAPI && HOSTAPI.shareGet ? HOSTAPI.shareGet(n) : null; } catch (e) { return null; } }
  /* başka sekme hedef listesini, saldırı kaydını ya da ayarları değiştirdiyse bu sekmeye al */
  function syncHalloween() {
    if (busy || poolBusy || ffBusy) return;
    var chg = false, r;
    try {
      r = LS.getItem(LS_KEY);
      if (r && r !== snap[LS_KEY]) { Object.keys(targets).forEach(function (k) { delete targets[k]; }); loadLocal(); chg = true; }
      r = LS.getItem(LOG_LS);
      if (r && r !== snap[LOG_LS]) { loadLog(); chg = true; }
      r = LS.getItem(SET_LS);
      if (r && r !== snap[SET_LS]) { loadCfg(); applyCfgToInputs(); chg = true; }
      r = LS.getItem(MY_LS);
      if (r && r !== snap[MY_LS]) { loadMy(); renderStats(); chg = true; }
    } catch (e) {}
    if (chg) { render(true); renderHalo(); miniRender(); }
  }
  function syncShared() {
    if (document.hidden) return;
    syncHalloween();
    syncEnergy();
    var s = shareGet('home');
    if (s && s.at > homeAt && s.bars && typeof s.bars === 'object') { me.bars = s.bars; me.cds = s.cds || {}; homeAt = s.at; if (curView === 'home') homeStrip(); }
    var t = shareGet('treats');
    if (t && (!treats || t.at > treats.at)) { treats = t; renderHalo(); }
    var sc = shareGet('wscore');
    if (sc && sc.at > wsAt && String(sc.fid) === String(war.fid)) { wsData = sc.w; wsAt = sc.at; if (curView === 'war') renderWarScore(); }
    var v = shareGet('trv');
    if (v && v.at > trv.stockAt && Array.isArray(v.rows)) { trv.rows = v.rows; trv.stockAt = v.at; if (curView === 'trv') renderTrv(); }
    try {
      var w = JSON.parse(lsGet(WAR_LS) || 'null');
      if (w && !w.fid && war.fid) { war.fid = ''; war.members = {}; war.fetchedAt = 0; war.skip = {}; war.last = {}; war.ff = {}; wsData = null; if (curView === 'war' || miniOn('war')) { renderWar(); renderWarScore(); } }
      else if (w && w.fetchedAt > war.fetchedAt) { war.members = w.members || {}; war.fetchedAt = w.fetchedAt; war.ff = w.ff || war.ff; applyWarFF(); if (curView === 'war' || miniOn('war')) renderWar(); }
    } catch (e) {}
  }
  setInterval(syncShared, 5000);
  function renderEnergy() { renderEnergyEl($('q-energy')); renderEnergyEl($('w-energy')); renderEnergyEl($('mini-en')); }
  function renderEnergyEl(el) {
    if (!el) return;
    if (!getKey()) { el.hidden = true; return; }
    el.hidden = false;
    if (en.cur == null) {
      el.textContent = en.err ? 'Enerji alınamadı' : 'Enerji…';
      el.title = en.err || 'Enerji Torn dan alınıyor.';
      el.className = 'qenergy';
      return;
    }
    var n = Math.floor(en.cur / ENERGY_COST);
    el.textContent = 'Enerji ' + Math.round(en.cur) + (en.max ? '/' + Math.round(en.max) : '') + ' · ' + n + ' saldırı';
    el.className = 'qenergy' + (n < 1 ? ' low' : '');
    el.title = 'Bir saldırı ' + ENERGY_COST + ' enerji harcar. Son güncelleme: ' + ago(en.at) + '.' + (en.err ? ' Son hata: ' + en.err : '');
  }

  /* ---------- havuzu doldur ---------- */
  var poolBusy = false, poolStop = false;
  function mapCand(it) {
    var id = String((it && (it.player_id != null ? it.player_id : it.id)) || '').replace(/\D/g, '');
    return { id: id, name: (it && (it.name || it.player_name)) || '', level: it && it.level, ff: it && it.fair_fight, bs: it && it.bs_estimate, bsHuman: (it && it.bs_estimate_human) || '' };
  }
  async function fillPool() {
    if (poolBusy) { poolStop = true; return; }
    if (!ffKey()) { say('find-msg', 'Önce bir API anahtarı kaydet. (Ana ekran).', true); return; }
    var want = clampInt($('fd-pool').value, 10, 1000, 200);
    poolBusy = true; poolStop = false;
    $('pool-go').textContent = 'Durdur';
    var added = 0;
    try {
      var res = await searchNew(searchOpts({
        want: want,
        dropListed: true,
        maxCalls: 60,
        progress: function (c, n) { say('find-msg', 'Havuz dolduruluyor: ' + c + '. istek, ' + n + '/' + want + ' yeni hedef bulundu', false); },
        stop: function () { return poolStop; }
      }));
      res.items.forEach(function (c) { if (addCandidate(c)) added++; });
      save();
      render(false);
      var msg = (poolStop ? 'Durduruldu. ' : 'Bitti. ') + added + ' yeni hedef listene eklendi (' + res.scanned + ' aday tarandı' + (res.skipped ? ', ' + res.skipped + ' tanesi daha önce görüldüğü için atlandı' : '') + ', ' + res.calls + ' istek).';
      if (added < want && !poolStop && !res.capped && !res.error) msg += ' FF Scouter bu süzgeçlerde daha fazla yeni oyuncu vermedi.';
      if (res.capped) msg += ' Arama istek sınırına ulaştı, durdu.';
      if (res.error) msg += ' Arama yarıda kesildi: ' + res.error;
      msg += ' Adı eksik olanlar için Durumları yenile düğmesini kullan.';
      say('find-msg', msg, !!res.error);
    } catch (e) {
      say('find-msg', e.message || 'Havuz doldurulamadı.', true);
    }
    poolBusy = false; poolStop = false;
    $('pool-go').textContent = 'Havuzu doldur';
    save();
    render(true);
    renderFound();
  }

  /* ---------- veri işlemleri ---------- */
  function addTarget(id, name, note) {
    var t = targets[id];
    if (t) {
      var changed = false;
      if (name && !t.name) { t.name = name; changed = true; }
      if (note && !t.note) { t.note = note; changed = true; }
      if (changed) save();
      return changed ? 'updated' : 'dup';
    }
    targets[id] = { id: id, name: name || '', note: note || '', addedAt: Date.now(), attacks: 0, lastAttack: 0 };
    save();
    return 'new';
  }
  function recordAttack(id, asMug) {
    var t = targets[id];
    if (!t) return;
    var now = Date.now();
    t.attacks = (t.attacks || 0) + 1;
    t.lastAttack = now;
    if (asMug) t.mugAt = now;
    save();
    logAttack(now);
    setTimeout(function () { render(true); }, 80);
  }
  function parseId(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/(?:XID|user2ID)=(\d{1,10})/i) || s.match(/\[(\d{1,10})\]/) || s.match(/^#?(\d{1,10})$/);
    return m ? m[1] : null;
  }
  function parseBulk(text) {
    var out = [], skipped = 0;
    text.split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var m;
      if (/^[\d\s,;]+$/.test(line) && /[,;\s]/.test(line)) {
        line.split(/[\s,;]+/).forEach(function (x) { if (/^\d{1,10}$/.test(x)) out.push({ id: x }); });
        return;
      }
      if ((m = line.match(/(?:XID|user2ID)=(\d{1,10})/i))) {
        out.push({ id: m[1], name: line.replace(/https?:\/\/\S+/g, '').replace(/[\[\]]/g, '').trim() });
        return;
      }
      if (line.indexOf('\t') > -1) {
        var f = line.split('\t');
        if (/^\d{1,10}$/.test(f[0].trim())) {
          out.push({ id: f[0].trim(), name: (f[1] || '').trim(), note: (f[2] || '').trim() });
          return;
        }
      }
      if ((m = line.match(/^(.*?)\s*[\[(]\s*(\d{1,10})\s*[\])]\s*(.*)$/))) {
        out.push({ id: m[2], name: m[1].trim(), note: m[3].trim() });
        return;
      }
      if ((m = line.match(/^(\d{1,10})(?:\s*[,;:\-–]\s*|\s+)(.*)$/))) {
        out.push({ id: m[1], name: m[2].trim() });
        return;
      }
      if ((m = line.match(/^(.*?)\s*[,;:\-–]\s*(\d{1,10})$/))) {
        out.push({ id: m[2], name: m[1].trim() });
        return;
      }
      if ((m = line.match(/^(\d{1,10})$/))) { out.push({ id: m[1] }); return; }
      skipped++;
    });
    return { items: out, skipped: skipped };
  }

  /* ---------- durum, sıralama, görünüm ---------- */
  function all() { return Object.keys(targets).map(function (k) { return targets[k]; }); }
  function stState(t) { return t.status ? String(t.status.state || '').toLowerCase() : ''; }
  function isOkay(t) {
    if (!t.status) return false;
    var s = stState(t);
    if (s === 'okay') return true;
    return !!t.status.until && t.status.until * 1000 <= Date.now() && (s === 'hospital' || s === 'jail');
  }
  function attackable(t) { return !t.status || isOkay(t); }
  function order(list, how) {
    var l = list.slice();
    var byName = function (a, b) { return (a.name || '~').localeCompare(b.name || '~', 'tr') || a.id - b.id; };
    if (how === 'yeni') l.sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
    else if (how === 'isim') l.sort(byName);
    else if (how === 'kolay') l.sort(function (a, b) {
      var fa = a.ff == null ? 1e9 : Number(a.ff), fb = b.ff == null ? 1e9 : Number(b.ff);
      return fa - fb || byName(a, b);
    });
    else if (how === 'nw') l.sort(function (a, b) {
      var na = a.nw == null ? -Infinity : a.nw, nb = b.nw == null ? -Infinity : b.nw;
      return (nb - na) || byName(a, b);
    });
    else if (how === 'ff') l.sort(function (a, b) { return (b.ff == null ? -1 : b.ff) - (a.ff == null ? -1 : a.ff) || byName(a, b); });
    else if (how === 'seviye') l.sort(function (a, b) { return (a.level || 9999) - (b.level || 9999) || byName(a, b); });
    else if (how === 'id') l.sort(function (a, b) { return a.id - b.id; });
    else if (how === 'cok') l.sort(function (a, b) { return (b.attacks || 0) - (a.attacks || 0) || byName(a, b); });
    else l.sort(function (a, b) {
      var an = a.attacks ? 1 : 0, bn = b.attacks ? 1 : 0;
      if (an !== bn) return an - bn;
      if (!an) return (a.addedAt || 0) - (b.addedAt || 0);
      return (a.lastAttack || 0) - (b.lastAttack || 0);
    });
    return l;
  }
  var STATE_TR = { okay: 'Okay', hospital: 'Hastanede', jail: 'Hapiste', traveling: 'Yolda', abroad: 'Yurtdışı', federal: 'Federal', fallen: 'Fallen' };
  function statusChip(t) {
    if (!t.status) return '';
    var s = stState(t);
    var okay = isOkay(t);
    var label = okay ? 'Okay' : (STATE_TR[s] || t.status.state || t.status.description || '?');
    var extra = '';
    if (!okay && t.status.until && t.status.until * 1000 > Date.now()) extra = ' · ' + remain(t.status.until - Math.floor(Date.now() / 1000));
    var title = (t.status.description || '') + (t.checkedAt ? ' (durum ' + ago(t.checkedAt) + ' alındı)' : '');
    return '<span class="chip ' + (okay ? 'ok' : 'warn') + '" title="' + esc(title) + '">' + esc(label + extra) + '</span>';
  }
  function rowHtml(t) {
    if (editingId === t.id) {
      return '<li class="row editing" data-id="' + esc(t.id) + '">' +
        '<div class="edit-grid">' +
        '<label>İsim<input id="e-name" type="text" maxlength="60" autocomplete="off" value="' + esc(t.name) + '"></label>' +
        '<label>Not<input id="e-note" type="text" maxlength="140" autocomplete="off" value="' + esc(t.note) + '"></label>' +
        '</div>' +
        '<div class="acts"><button type="button" class="link" data-act="save">Kaydet</button>' +
        '<button type="button" class="link" data-act="cancel">Vazgeç</button></div></li>';
    }
    var today = isToday(t.lastAttack);
    var chip = statusChip(t) + ffChip(t) + ratioChip(t) + nwChip(t) + mugChip(t);
    if (!t.attacks) chip += '<span class="chip">Yeni</span>'; else if (today) chip += '<span class="chip">Bugün</span>';
    var armed = armedDelete === t.id;
    var cb = selMode ? '<input type="checkbox" class="selbox" data-sel="' + esc(t.id) + '" aria-label="Seç"' + (selIds[t.id] ? ' checked' : '') + '>' : '';
    return '<li class="row' + (today ? ' is-today' : '') + '" data-id="' + esc(t.id) + '">' +
      '<div class="who">' + cb + '<span class="name' + (t.name ? '' : ' empty') + '">' + esc(t.name || 'isimsiz') + '</span>' +
      '<span class="uid">#' + esc(t.id) + (t.level ? ' · Sv ' + esc(t.level) : '') + '</span>' + chip + '</div>' +
      '<a class="atk" data-attack="' + esc(t.id) + '" href="' + esc(atkUrl(t.id)) + '" target="_blank" rel="noopener noreferrer">Saldır</a>' +
      '<div class="meta">' + (t.note ? '<span class="note">' + esc(t.note) + '</span>' : '') +
      '<span>' + (t.attacks || 0) + ' saldırı</span><span>' + esc(ago(t.lastAttack)) + '</span></div>' +
      '<div class="acts"><a class="link" href="' + esc(profUrl(t.id)) + '" target="_blank" rel="noopener noreferrer">Profil</a>' +
      '<button type="button" class="link" data-act="mug">Mug ettim</button>' +
      '<button type="button" class="link" data-act="edit">Düzenle</button>' +
      '<button type="button" class="link danger' + (armed ? ' armed' : '') + '" data-act="del">' + (armed ? 'Emin misin? Sil' : 'Sil') + '</button></div></li>';
  }
  function exportText() {
    var head = ['ID', 'İsim', 'Not', 'Seviye', 'Durum', 'FF', 'Tahmini stat', 'Rakip/ben %', 'Networth', 'Saldırı', 'Son saldırı', 'Saldırı linki'].join('\t');
    var clean = function (s) { return String(s == null ? '' : s).replace(/[\t\r\n]+/g, ' '); };
    var rows = order(all(), $('sort').value).map(function (t) {
      var last = t.lastAttack ? new Date(t.lastAttack).toISOString().slice(0, 16).replace('T', ' ') : '';
      var st = t.status ? (STATE_TR[stState(t)] || t.status.state || '') : '';
      return [t.id, clean(t.name), clean(t.note), t.level || '', clean(st), t.ff == null ? '' : t.ff, clean(t.bsHuman || fmtBs(t.bs)), ratioOf(t) == null ? '' : Math.round(ratioOf(t) * 100), t.nw == null ? '' : Math.round(t.nw), t.attacks || 0, last, atkUrl(t.id)].join('\t');
    });
    return [head].concat(rows).join('\n');
  }
  function render(force) {
    var list = $('list');
    if (!force && editingId && list.contains(root.activeElement)) return;
    var items = all();
    var q = $('q').value.trim().toLowerCase();
    var onlyOk = $('only-ok').checked;
    var view = items.filter(function (t) {
      if (onlyOk && !isOkay(t)) return false;
      var minNw = parseHuman($('min-nw').value);
      if (minNw && (t.nw == null || t.nw < minNw)) return false;
      if ($('only-easy').checked) { var ef = Number(t.ff); if (t.ff == null || !isFinite(ef) || ef > easyLimit() + 0.005) return false; }
      if (!q) return true;
      return (t.name || '').toLowerCase().indexOf(q) > -1 || String(t.id).indexOf(q) > -1 || (t.note || '').toLowerCase().indexOf(q) > -1;
    });
    view = order(view, $('sort').value);
    lastView = view;

    $('st-total').textContent = items.length;
    $('st-ready').textContent = items.filter(function (t) { return isOkay(t); }).length;
    $('st-today').textContent = items.filter(function (t) { return isToday(t.lastAttack); }).length;

    $('empty').hidden = items.length > 0;
    list.hidden = items.length === 0;
    if (items.length > 0) {
      list.innerHTML = view.length ? view.map(rowHtml).join('') :
        '<li class="row" style="grid-template-areas:\'who\';grid-template-columns:1fr"><div class="who"><span class="name empty">Eşleşen hedef yok</span></div></li>';
    }

    renderSel();
    var next = $('next');
    if (items.length) {
      var sorted = order(items, 'sira');
      var n = sorted.filter(attackable)[0] || sorted[0];
      next.hidden = false;
      next.href = atkUrl(n.id);
      next.setAttribute('data-attack', n.id);
      next.title = (n.name || 'isimsiz') + ' #' + n.id;
    } else {
      next.hidden = true;
      next.removeAttribute('data-attack');
    }
    $('key-del').hidden = !getKey();
    renderQueue();
    renderHalo();
    if ($('xls-box').open) $('xls').value = exportText();
    if (editingId && force === 'focus') {
      var en = $('e-name');
      if (en) { en.focus(); en.select(); }
    }
  }

  function updateKeyState() {
    var ok = !!getKey(), st = $('key-state'), d = $('key-d');
    if (st) { st.textContent = ok ? 'Bağlı' : 'Anahtar yok'; st.className = 'chip ' + (ok ? 'ok' : 'warn'); }
    if (d && !d.dataset.touched) d.open = !ok;
  }
  /* ---------- olaylar ---------- */
  $('key-d').addEventListener('toggle', function () { $('key-d').dataset.touched = '1'; });
  $('key-save').addEventListener('click', function () { setTimeout(function () { updateKeyState(); if (getKey()) { $('key-d').dataset.touched = ''; $('key-d').open = false; } }, 1800); });
  $('key-save').addEventListener('click', function () {
    var v = $('api-key').value.trim();
    if (!v) { say('api-msg', getKey() ? 'Kayıtlı anahtar kullanılıyor. Değiştirmek için yenisini yapıştır.' : 'Önce anahtarı yapıştır.', !getKey()); if (getKey()) syncTargets(false); return; }
    if (!/^[A-Za-z0-9]{12,32}$/.test(v)) { say('api-msg', 'Anahtar 16 harf ve rakamdan oluşur. Boşluk veya fazladan karakter olmasın.', true); return; }
    setKey(v);
    $('api-key').value = '';
    $('api-key').placeholder = 'Kayıtlı. Değiştirmek için yapıştır';
    render(false);
    syncTargets(false);
  });
  $('key-del').addEventListener('click', function () {
    setKey('');
    $('api-key').placeholder = 'Limited Access anahtarını yapıştır';
    say('api-msg', 'Anahtar bu tarayıcıdan silindi.', false); updateKeyState();
    render(false);
  });
  $('pool-go').addEventListener('click', fillPool);
  $('seen-reset').addEventListener('click', function () {
    var bt = $('seen-reset');
    if (!seenArm) {
      seenArm = setTimeout(function () { seenArm = null; renderSeen(); }, 3500);
      bt.textContent = 'Emin misin? Sıfırla';
      return;
    }
    clearTimeout(seenArm); seenArm = null;
    seen = {}; seenN = 0;
    saveSeen();
    say('find-msg', 'Görülen oyuncu kaydı sıfırlandı. Listendeki hedefler yine de tekrar gösterilmez.', false);
  });
  ['q-gap', 'q-auto', 'q-mug', 'q-keys', 'h-level', 'h-bonus', 'h-mult'].forEach(function (id) {
    $(id).addEventListener('change', function () { readCfgInputs(); render(true); });
  });
  $('q-card').addEventListener('click', function (ev) {
    var a = ev.target.closest('#q-atk');
    if (a) {
      var now = Date.now();
      if (now - lastQAtk < 400) { ev.preventDefault(); return; }
      lastQAtk = now;
      recordAttack(a.getAttribute('data-id'), cfg.mug);
      setTimeout(fetchEnergy, 15000);
      return;
    }
    if (ev.target.closest('#q-skip')) skipCurrent();
  });
  root.addEventListener('keydown', function (ev) {
    var on = curView === 'war' ? wcfg.keys : (curView === 'halloween' ? cfg.keys : false);
    if (!on || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'SUMMARY' || tag === 'BUTTON' || tag === 'A') return;
    if (ev.key === 'Enter') { var a = $(curView === 'war' ? 'w-atk' : 'q-atk'); if (a) { ev.preventDefault(); a.click(); } }
    else if (ev.key === 's' || ev.key === 'S') { if (curView === 'war') warSkipCurrent(); else skipCurrent(); }
  });
  $('h-plus').addEventListener('click', function () { logAttack(Date.now()); renderHalo(); });
  $('h-minus').addEventListener('click', function () { alog.log.pop(); saveLog(); renderHalo(); });
  bindResetToday('h-today', 'Bugünü sıfırla');
  bindResetToday('top-today', 'Bugünü sıfırla');
  $('h-reset').addEventListener('click', function () { alog.resetAt = Date.now(); saveLog(); renderHalo(); });
  $('nw-fetch').addEventListener('click', fetchAllNetworth);
  $('min-nw').addEventListener('input', function () { render(true); });
  $('stats-fetch').addEventListener('click', fetchMyStats);
  $('stats-set').addEventListener('click', setManualTotal);
  $('my-total').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); setManualTotal(); } });
  $('find-go').addEventListener('click', findTargets);
  $('fd-ratio').addEventListener('change', function () { render(true); });
  $('only-easy').addEventListener('change', function () { render(true); });
  $('find-addall').addEventListener('click', function () {
    var n = 0;
    found.forEach(function (c) { if (addCandidate(c)) n++; });
    save(); render(true); renderFound();
    say('find-msg', n + ' hedef listene eklendi.', false);
  });
  $('found').addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-add]');
    if (!b) return;
    var c = found.filter(function (x) { return x.id === b.getAttribute('data-add'); })[0];
    if (c && addCandidate(c)) { save(); render(true); renderFound(); say('find-msg', '#' + c.id + ' listene eklendi.', false); }
  });
  $('ff-key').addEventListener('change', function () {
    var v = $('ff-key').value.trim();
    if (!v) return;
    if (!/^[A-Za-z0-9]{12,32}$/.test(v)) { say('ff-msg', 'Anahtar harf ve rakamdan oluşur. Boşluk veya fazladan karakter olmasın.', true); return; }
    setFfKey(v);
    $('ff-key').value = '';
    $('ff-key').placeholder = 'FF anahtarı kayıtlı';
    say('ff-msg', 'FF Scouter anahtarı kaydedildi.', false);
  });
  $('ff-fetch').addEventListener('click', function () {
    var v = $('ff-key').value.trim();
    if (v && /^[A-Za-z0-9]{12,32}$/.test(v)) { setFfKey(v); $('ff-key').value = ''; $('ff-key').placeholder = 'FF anahtarı kayıtlı'; }
    fetchFF(false);
  });
  $('sync').addEventListener('click', function () { syncTargets(false); });
  $('refresh').addEventListener('click', refreshStatuses);

  $('add-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var id = parseId($('f-id').value);
    if (!id) { say('add-msg', 'Geçerli bir oyuncu ID\'si yaz. Profil linkini de yapıştırabilirsin.', true); return; }
    var res = addTarget(id, $('f-name').value.trim(), $('f-note').value.trim());
    if (res === 'new') say('add-msg', '#' + id + ' listeye eklendi.', false);
    else if (res === 'updated') say('add-msg', '#' + id + ' zaten listede, eksik bilgiler tamamlandı.', false);
    else say('add-msg', '#' + id + ' zaten listede.', true);
    $('f-id').value = ''; $('f-name').value = ''; $('f-note').value = '';
    $('f-id').focus();
    render(true);
  });
  $('q').addEventListener('input', function () { render(true); });
  $('sort').addEventListener('change', function () { render(true); });
  $('only-ok').addEventListener('change', function () { render(true); });

  $('bulk-go').addEventListener('click', function () {
    var res = parseBulk($('bulk').value);
    if (!res.items.length) { say('bulk-msg', 'Okunabilen ID bulunamadı.', true); return; }
    var added = 0, dup = 0;
    res.items.forEach(function (it) {
      var r = addTarget(it.id, it.name || '', it.note || '');
      if (r === 'new') added++; else dup++;
    });
    $('bulk').value = '';
    say('bulk-msg', added + ' yeni hedef eklendi' + (dup ? ', ' + dup + ' tanesi zaten vardı' : '') + (res.skipped ? ', ' + res.skipped + ' satır okunamadı' : '') + '.', false);
    render(true);
  });

  $('xls-box').addEventListener('toggle', function () { if ($('xls-box').open) $('xls').value = exportText(); });
  $('xls-copy').addEventListener('click', function () {
    var ta = $('xls');
    ta.value = exportText();
    function fallback() {
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      say('xls-msg', ok ? 'Kopyalandı.' : 'Metni seçtim. Ctrl+C ile kopyala.', !ok);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(function () { say('xls-msg', 'Kopyalandı.', false); }, fallback);
        return;
      }
    } catch (e) {}
    fallback();
  });

  function saveEdit(id) {
    var t = targets[id];
    if (t) {
      t.name = $('e-name').value.trim();
      t.note = $('e-note').value.trim();
      save();
    }
    editingId = null;
    render(true);
  }
  function selCount() { return Object.keys(selIds).filter(function (k) { return targets[k]; }).length; }
  function renderSel() {
    $('selbar').hidden = !selMode;
    $('sel-mode').textContent = selMode ? 'Toplu seçimi kapat' : 'Toplu seç';
    if (!selMode) return;
    var n = selCount();
    $('sel-cnt').textContent = n + ' seçili';
    $('sel-del').disabled = n === 0;
    $('sel-del').classList.toggle('armed', selArm && n > 0);
    $('sel-del').textContent = selArm && n > 0 ? 'Emin misin? ' + n + ' hedefi sil' : 'Seçilenleri sil';
  }
  function selDisarm() { selArm = false; clearTimeout(selTimer); }
  $('sel-mode').addEventListener('click', function () { selMode = !selMode; if (!selMode) selIds = {}; selDisarm(); render(true); });
  $('sel-off').addEventListener('click', function () { selMode = false; selIds = {}; selDisarm(); render(true); });
  $('sel-vis').addEventListener('click', function () { lastView.forEach(function (t) { selIds[t.id] = true; }); selDisarm(); render(true); });
  $('sel-none').addEventListener('click', function () { selIds = {}; selDisarm(); render(true); });
  $('sel-del').addEventListener('click', function () {
    var n = selCount();
    if (!n) return;
    if (!selArm) {
      selArm = true; clearTimeout(selTimer);
      selTimer = setTimeout(function () { selArm = false; renderSel(); }, 4000);
      renderSel();
      return;
    }
    Object.keys(selIds).forEach(function (k) { delete targets[k]; });
    selIds = {}; selDisarm(); selMode = false;
    save(); render(true);
    say('status', n + ' hedef silindi.', false);
  });
  $('list').addEventListener('change', function (ev) {
    var c = ev.target.closest('input[data-sel]');
    if (!c) return;
    var id = c.getAttribute('data-sel');
    if (c.checked) selIds[id] = true; else delete selIds[id];
    selDisarm(); renderSel();
  });
  $('list').addEventListener('click', function (ev) {
    var a = ev.target.closest('a[data-attack]');
    if (a) { recordAttack(a.getAttribute('data-attack')); return; }
    var b = ev.target.closest('button[data-act]');
    if (!b) return;
    var row = b.closest('.row');
    var id = row && row.getAttribute('data-id');
    var act = b.getAttribute('data-act');
    if (act === 'edit') { editingId = id; armedDelete = null; render('focus'); }
    else if (act === 'cancel') { editingId = null; render(true); }
    else if (act === 'save') { saveEdit(id); }
    else if (act === 'mug') { if (targets[id]) { targets[id].mugAt = Date.now(); save(); render(true); } }
    else if (act === 'del') {
      if (armedDelete === id) {
        clearTimeout(armTimer);
        armedDelete = null;
        delete targets[id];
        save();
        render(true);
      } else {
        armedDelete = id;
        clearTimeout(armTimer);
        armTimer = setTimeout(function () { armedDelete = null; render(false); }, 3500);
        render(true);
      }
    }
  });
  $('list').addEventListener('keydown', function (ev) {
    if (!editingId) return;
    if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') { ev.preventDefault(); saveEdit(editingId); }
    else if (ev.key === 'Escape') { editingId = null; render(true); }
  });
  $('next').addEventListener('click', function () {
    var id = $('next').getAttribute('data-attack');
    if (id) recordAttack(id);
  });

  /* ---------- görünümler ---------- */
  var curView = null;
  var hInit = false;
  function lsGet(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function placeKey(name) {
    var hostId = name === 'halloween' ? 'key-host-h' : (name === 'war' ? 'key-host-war' : (name === 'fac' ? 'key-host-fac' : (name === 'trv' ? 'key-host-trv' : 'key-host-home')));
    ['key-host-h', 'key-host-war', 'key-host-fac', 'key-host-trv', 'key-host-home'].forEach(function (id) { $(id).hidden = (id !== hostId || (name !== 'home' && name !== 'halloween')); });
    $('key-host-home').appendChild($('keysec'));
    if (name === 'halloween' || name === 'home') $(hostId).appendChild($('key-act'));
  }
  function showView(name) {
    if (['home', 'war', 'halloween', 'fac', 'trv'].indexOf(name) < 0) name = 'home';
    ['home', 'war', 'halloween', 'fac', 'trv'].forEach(function (v) { $('view-' + v).hidden = (v !== name); });
    curView = name;
    shell.setAttribute('data-mode', name);
    if (HOSTAPI && HOSTAPI.viewChanged) HOSTAPI.viewChanged(name);
    placeKey(name);
    if (name !== 'home') lsSet('torn-mod-son', name);
    if (fullOpen()) enterCurView(name);
    try { shell.scrollTop = 0; } catch (e) {}
  }
  /* ---------- ana ekran özeti ---------- */
  var homeAt = 0, homeBusy = false;
  function evLeft(sec) { var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60); return d ? d + ' gün ' + h + ' sa' : (h ? h + ' sa ' + m + ' dk' : m + ' dk ' + (sec % 60) + ' sn'); }
  function homeStrip() {
    var el = $('home-strip');
    if (!el) return;
    if (!getKey()) { el.innerHTML = '<p class="hint">API anahtarını kaydedince enerji ve cooldown durumun burada görünür.</p>'; return; }
    var h = '', now = Date.now();
    var pill = function (k, v, rdy) { return '<span class="pill' + (rdy ? ' rdy' : '') + '"><span class="k">' + esc(k) + '</span> <b>' + v + '</b></span>'; };
    ['energy', 'nerve'].forEach(function (k) {
      var o = me.bars && me.bars[k];
      if (o && typeof o === 'object') h += pill(barNm(k), esc(o.current) + ' / ' + esc(o.maximum), Number(o.current) >= Number(o.maximum));
    });
    Object.keys(me.cds || {}).forEach(function (k) {
      if (!CD_TR[k]) return;
      var left = me.cds[k] - now;
      h += pill(CD_TR[k].replace(/ \(.*\)/, ''), left > 0 ? esc(fmtCd(Math.ceil(left / 1000))) : 'Hazır', left <= 0);
    });
    if (treats && Date.now() - treats.at < 600000) h += pill('Tatlı', String(treats.n), false);
    var ev = HOSTAPI && HOSTAPI.eventInfo;
    if (ev && ev.endsAt > now) h += '<span class="pill" title="' + esc(ev.name) + ' event">' + '<span class="k">' + esc(ev.name) + '</span> <b>' + esc(evLeft(Math.ceil((ev.endsAt - now) / 1000))) + '</b></span>';
    var n = 0; try { n = queueList().length; } catch (e) {}
    if (all().length) h += pill('Kuyruk', n + ' hedef', false);
    el.innerHTML = h || '<p class="hint">Durum alınıyor…</p>';
  }
  function homeBadges() {
    var set = function (k, t) { var e = root.querySelectorAll('[data-badge="' + k + '"]')[0]; if (!e) return; e.hidden = !t; e.textContent = t || ''; };
    var n = 0; try { n = all().length; } catch (e) {}
    set('halloween', n ? n + ' hedef' : '');
    var wn = Object.keys(war.members || {}).length;
    set('war', wn ? wn + ' rakip' : '');
    set('fac', fac.fid ? 'Faction ' + fac.fid : '');
    var best = null;
    try { best = trv.rows.length ? trv.rows.map(trvCalc).filter(function (o) { return o.hour != null && o.unit > 0 && o.r.qty > 0 && (!(trv.cfg.budget > 0) || o.q > 0); }).sort(function (a, b) { return b.hour - a.hour; })[0] : null; } catch (e) {}
    set('trv', best ? 'En iyi ' + money(best.hour) + ' / saat' : '');
  }
  async function homeLoad(force) {
    if (homeBusy || !getKey()) return;
    if (!force && !pollOk('home', 55000)) return;
    homeBusy = true;
    var now = Date.now();
    try { var j = await apiGet('/user/bars', {}); me.bars = deepFind(j, 'bars') || j || {}; } catch (e) {}
    try { var j2 = await apiGet('/user/cooldowns', {}); var c = deepFind(j2, 'cooldowns') || j2; me.cds = {}; Object.keys(c || {}).forEach(function (k) { var v = Number(c[k]); if (isFinite(v)) me.cds[k] = now + v * 1000; }); } catch (e) {}
    homeAt = Date.now(); homeBusy = false;
    shareSet('home', { at: homeAt, bars: me.bars, cds: me.cds });
    homeStrip();
  }
  setInterval(function () { if (((curView === 'halloween' && fullOpen()) || miniOn('halloween')) && !document.hidden) treatsLoad(false); }, 30000);
  function homeEnter() { homeStrip(); homeBadges(); if (Date.now() - homeAt > 50000) homeLoad(false); }
  setInterval(function () { if (curView === 'home' && fullOpen() && !document.hidden) { homeStrip(); homeBadges(); if (Date.now() - homeAt > 60000) homeLoad(false); } }, 1000);

  function enterCurView(name) {
    if (name === 'home') homeEnter();
    else if (name === 'halloween') enterHalloween();
    else if (name === 'war') enterWar();
    else if (name === 'fac') renderFac();
    else if (name === 'trv') enterTrv();
  }
  function enterHalloween() {
    treatsLoad(false);
    if (!hInit) {
      hInit = true;
      if (getKey() && !my.manual && (!my.total || Date.now() - my.at > 3600000)) fetchMyStats();
      if (getKey()) syncTargets(true);
    }
    render(true);
  }

  /* ---------- Ranked War modu ---------- */
  var WAR_LS = 'torn-war-v1', WCFG_LS = 'torn-war-ayar-v1';
  var war = { fid: '', members: {}, fetchedAt: 0, hits: [], resetAt: 0, skip: {}, last: {}, ff: {} };
  var wcfg = { ffmin: 2, ffmax: 3, sort: 'ffdesc', okay: true, gap: 30, auto: true, keys: false };
  var warBusy = false, warErrAt = 0, wLastAtk = 0, wArm = false, wArmTimer = null;
  function loadWar() {
    try {
      var r = LS.getItem(WAR_LS);
      if (r) { var o = JSON.parse(r); war.members = o.members || {}; war.fetchedAt = o.fetchedAt || 0; war.fid = o.fid || ''; war.hits = Array.isArray(o.hits) ? o.hits : []; war.resetAt = o.resetAt || 0; war.skip = o.skip || {}; war.last = o.last || {}; war.ff = o.ff || {}; }
    } catch (e) {}
    try { var c = LS.getItem(WCFG_LS); if (c) Object.assign(wcfg, JSON.parse(c)); } catch (e) {}
  }
  function saveWar() {
    if (war.hits.length > 3000) war.hits = war.hits.slice(-3000);
    lsSet(WAR_LS, JSON.stringify({ members: war.members, fetchedAt: war.fetchedAt, fid: war.fid, hits: war.hits, resetAt: war.resetAt, skip: war.skip, last: war.last, ff: war.ff }));
  }
  function applyWarCfg() {
    $('w-fid').value = war.fid;
    $('w-ffmin').value = wcfg.ffmin;
    $('w-ffmax').value = wcfg.ffmax;
    $('w-sort').value = wcfg.sort;
    $('w-gap').value = wcfg.gap;
    $('w-okay').checked = !!wcfg.okay;
    $('w-auto').checked = !!wcfg.auto;
    $('w-keys').checked = !!wcfg.keys;
  }
  function readWarCfg() {
    wcfg.ffmin = numOr($('w-ffmin').value, 2);
    wcfg.ffmax = numOr($('w-ffmax').value, 3);
    wcfg.sort = $('w-sort').value;
    wcfg.gap = Math.max(0, numOr($('w-gap').value, 30));
    wcfg.okay = $('w-okay').checked;
    wcfg.auto = $('w-auto').checked;
    wcfg.keys = $('w-keys').checked;
    lsSet(WCFG_LS, JSON.stringify(wcfg));
  }
  function parseFid(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/[?&]ID=(\d{1,8})/i) || s.match(/^#?(\d{1,8})$/) || s.match(/(\d{1,8})\s*$/);
    return m ? m[1] : null;
  }
  function pickMembers(j) {
    if (!j || typeof j !== 'object') return null;
    if (Array.isArray(j)) return j;
    var m = j.members;
    if (Array.isArray(m)) return m;
    if (m && typeof m === 'object') return Object.keys(m).map(function (k) { return Object.assign({ id: k }, m[k]); });
    var ks = Object.keys(j);
    for (var i = 0; i < ks.length; i++) {
      var v = j[ks[i]];
      if (Array.isArray(v) && v.length && v[0] && v[0].name !== undefined) return v;
    }
    return null;
  }
  function mapMember(it) {
    if (!it) return null;
    var id = String(it.id != null ? it.id : (it.user_id != null ? it.user_id : '')).replace(/\D/g, '');
    if (!id) return null;
    var la = it.last_action || {};
    return { id: id, name: it.name || '', level: it.level || 0, status: normStatus(it.status), la: { status: la.status || '', ts: statNum(la.timestamp), rel: la.relative || '' } };
  }
  function applyWarFF() {
    Object.keys(war.members).forEach(function (id) {
      var c = war.ff[id], m = war.members[id];
      if (c) { m.ff = c.ff; m.bs = c.bs; m.bsHuman = c.bsHuman; m.ffAt = c.at; }
    });
  }
  async function warFF() {
    var key = ffKey();
    if (!key) return 'FF Scouter anahtarı yok, FF gösterilmiyor.';
    var now = Date.now();
    var ids = Object.keys(war.members).filter(function (id) { var c = war.ff[id]; return !c || now - c.at > 1800000; });
    if (!ids.length) return '';
    try {
      for (var i = 0; i < ids.length; i += 200) {
        var u = new URL('https://ffscouter.com/api/v1/get-stats');
        u.searchParams.set('key', key);
        u.searchParams.set('targets', ids.slice(i, i + 200).join(','));
        var r = await gmFetch(u.toString());
        var j = await r.json();
        if (!Array.isArray(j)) {
          showRaw(j);
          throw new Error(r.status === 429 ? 'FF Scouter çok sık istek geldiğini söylüyor.' : 'FF Scouter beklenmedik bir yanıt verdi. Anahtarın ffscouter.com sitesinde kayıtlı olmalı.');
        }
        j.forEach(function (it) {
          if (it && it.player_id != null && it.fair_fight != null) war.ff[String(it.player_id)] = { ff: it.fair_fight, bs: it.bs_estimate, bsHuman: it.bs_estimate_human || '', at: now };
        });
        if (i + 200 < ids.length) await sleep(600);
      }
      return '';
    } catch (e) {
      return 'FF alınamadı: ' + (e.message || 'bağlantı hatası');
    }
  }
  async function warLoad(manual) {
    if (warBusy) return;
    var fid = parseFid($('w-fid').value || war.fid);
    if (!fid) { say('w-msg', 'Geçerli bir faction ID si yaz. Profil linkini de yapıştırabilirsin.', true); return; }
    if (!getKey()) { say('w-msg', 'Önce Torn API anahtarını kaydet. (Ana ekran).', true); return; }
    warBusy = true;
    if (manual) say('w-msg', 'Üyeler çekiliyor…', false);
    try {
      var list = null, lastErr = null;
      try { list = pickMembers(await apiGet('/faction/' + fid + '/members', { striptags: 'true' })); }
      catch (e) { lastErr = e; if (e.code === 2 || e.code === 5 || e.code === 16 || e.net) throw e; }
      if (!list) {
        try { var j1 = await apiGet('/faction/' + fid, { selections: 'basic' }, ''); list = pickMembers(j1); if (!list) showRaw(j1); }
        catch (e2) { throw lastErr || e2; }
      }
      if (!list) throw new Error('Torn üye listesini vermedi. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim.');
      var next = {};
      list.map(mapMember).forEach(function (m) { if (m) next[m.id] = m; });
      war.members = next;
      if (war.fid !== fid) { war.fid = fid; war.skip = {}; }
      war.fetchedAt = Date.now();
      applyWarFF();
      saveWar();
      warErrAt = 0;
      renderWar();
      var ffNote = await warFF();
      applyWarFF();
      saveWar();
      renderWar();
      say('w-msg', Object.keys(next).length + ' üye alındı, son güncelleme ' + new Date().toLocaleTimeString(loc()) + '.' + (ffNote ? ' ' + ffNote : ''), !!ffNote);
    } catch (e) {
      warErrAt = Date.now();
      say('w-msg', (e.message || 'Üyeler alınamadı.') + (manual ? '' : ' Otomatik yenileme iki dakika durdu.'), true);
    }
    warBusy = false;
  }
  function wMembers() { return Object.keys(war.members).map(function (k) { return war.members[k]; }); }
  function wLeft(m) {
    var s = stState(m);
    if (!m.status || !(s === 'hospital' || s === 'jail') || !m.status.until) return 0;
    var l = m.status.until - Math.floor(Date.now() / 1000);
    return l > 0 ? l : 0;
  }
  function fmtCd(sec) {
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    return h ? h + ':' + two(m) + ':' + two(s) : two(m) + ':' + two(s);
  }
  function wStatusChip(m) {
    if (!m.status) return '';
    var s = stState(m);
    if (isOkay(m)) return '<span class="chip ok">Okay</span>';
    var label = STATE_TR[s] || m.status.state || m.status.description || '?';
    var left = m.status.until ? m.status.until - Math.floor(Date.now() / 1000) : 0;
    if (left > 0) return '<span class="chip warn cd" data-until="' + m.status.until + '" data-label="' + esc(label) + '" title="' + esc(m.status.description || '') + '">' + esc(label) + ' · ' + fmtCd(left) + '</span>';
    return '<span class="chip warn" title="' + esc(m.status.description || '') + '">' + esc(label) + '</span>';
  }
  function wSort(l) {
    var how = wcfg.sort;
    var nm = function (a, b) { return (a.name || '~').localeCompare(b.name || '~', 'tr') || a.id - b.id; };
    var f = function (m) { return m.ff == null ? null : Number(m.ff); };
    var byFf = function (dir) {
      return function (a, b) {
        var x = f(a), y = f(b);
        if (x == null && y == null) return nm(a, b);
        if (x == null) return 1;
        if (y == null) return -1;
        return dir * (x - y) || nm(a, b);
      };
    };
    if (how === 'ffasc') l.sort(byFf(1));
    else if (how === 'hosp') l.sort(function (a, b) {
      var ua = wLeft(a), ub = wLeft(b);
      if (ua > 0 && ub > 0) return ua - ub;
      if (ua > 0) return -1;
      if (ub > 0) return 1;
      return byFf(-1)(a, b);
    });
    else if (how === 'level') l.sort(function (a, b) { return (b.level || 0) - (a.level || 0) || nm(a, b); });
    else if (how === 'name') l.sort(nm);
    else l.sort(byFf(-1));
    return l;
  }
  function wFiltered() {
    var lo = wcfg.ffmin, hi = wcfg.ffmax;
    return wSort(wMembers().filter(function (m) {
      if (wcfg.okay && !attackable(m)) return false;
      if (m.ff != null) { var fv = Number(m.ff); if (isFinite(fv) && (fv < lo - 0.005 || fv > hi + 0.005)) return false; }
      return true;
    }));
  }
  function wQueue() {
    var now = Date.now(), gap = (wcfg.gap || 0) * 1000;
    return wFiltered().filter(function (m) {
      if (!attackable(m)) return false;
      if ((war.skip[m.id] || 0) > now) return false;
      if (gap && war.last[m.id] && now - war.last[m.id] < gap) return false;
      return true;
    });
  }
  function wLastTxt(m) {
    var la = m.la || {};
    if (la.ts) return (la.status ? la.status + ' · ' : '') + ago(la.ts * 1000);
    return la.rel || '';
  }
  function wRowHtml(m) {
    var last = wLastTxt(m);
    return '<li class="row' + (attackable(m) ? '' : ' off') + '" data-id="' + esc(m.id) + '">' +
      '<div class="who"><span class="name">' + esc(m.name || ('#' + m.id)) + '</span>' +
      '<span class="uid">#' + esc(m.id) + (m.level ? ' · Sv ' + esc(m.level) : '') + '</span>' + wStatusChip(m) + ffChip(m) + ratioChip(m) + '</div>' +
      '<a class="atk" data-wattack="' + esc(m.id) + '" href="' + esc(atkUrl(m.id)) + '" target="_blank" rel="noopener noreferrer">Saldır</a>' +
      '<div class="meta">' + (last ? '<span>Son aktif: ' + esc(last) + '</span>' : '') + '</div>' +
      '<div class="acts"><a class="link" href="' + esc(profUrl(m.id)) + '" target="_blank" rel="noopener noreferrer">Profil</a>' +
      '<button type="button" class="link" data-wact="skip">Atla</button></div></li>';
  }
  function renderWar() {
    if (!$('w-list')) return;
    var all = wMembers(), now = Date.now();
    var view = wFiltered(), q = wQueue(), cur = q[0];
    $('w-total').textContent = all.length;
    $('w-ready').textContent = all.filter(attackable).length;
    $('w-hosp').textContent = all.filter(function (m) { return stState(m) === 'hospital' && !isOkay(m); }).length;
    $('w-empty').hidden = all.length > 0;
    $('w-list').hidden = all.length === 0;
    $('w-list').innerHTML = view.length ? view.map(wRowHtml).join('') :
      (all.length ? '<li class="row" style="grid-template-columns:1fr;grid-template-areas:\'who\'"><div class="who"><span class="name empty">Süzgeçlere uyan üye yok</span></div></li>' : '');
    $('w-count').textContent = all.length ? view.length + ' / ' + all.length + ' üye gösteriliyor' + (war.fetchedAt ? ', liste ' + ago(war.fetchedAt) + ' güncellendi' : '') + '.' : '';
    var card = $('w-card');
    if (!cur) {
      card.innerHTML = '<p class="hint" style="margin:0">' + (all.length ? 'Süzgeçlere ve ara süreye uyan saldırılabilir üye yok. FF aralığını genişletebilir ya da hastane çıkışlarını bekleyebilirsin.' : 'Önce rakip faction üyelerini çek.') + '</p>';
    } else {
      var nxt = q.slice(1, 6).map(function (m) { return esc(m.name || ('#' + m.id)); }).join(', ');
      var last = wLastTxt(cur);
      card.innerHTML = '<div class="qcard"><div class="who"><span class="name">' + esc(cur.name || ('#' + cur.id)) + '</span>' +
        '<span class="uid">#' + esc(cur.id) + (cur.level ? ' · Sv ' + esc(cur.level) : '') + '</span>' + wStatusChip(cur) + ffChip(cur) + ratioChip(cur) + '</div>' +
        '<div class="qmeta">' + (last ? 'Son aktif: ' + esc(last) : '') + '</div>' +
        '<div class="qbtns"><a id="w-atk" class="atk" data-id="' + esc(cur.id) + '" href="' + esc(atkUrl(cur.id)) + '" target="_blank" rel="noopener noreferrer">Saldır</a>' +
        '<button type="button" class="btn" id="w-skip">Atla</button></div>' +
        (nxt ? '<div class="qnext">Sırada: ' + nxt + '</div>' : '') + '</div>';
    }
    var soon = all.map(function (m) { return { m: m, l: wLeft(m) }; }).filter(function (x) { return x.l > 0; }).sort(function (a, b) { return a.l - b.l; })[0];
    $('w-info').textContent = q.length + ' hedef sırada.' + (soon ? ' En yakın çıkış: ' + (soon.m.name || ('#' + soon.m.id)) + ', ' + fmtCd(soon.l) + '.' : '');
    renderWarStats();
    renderEnergy();
    if (!en.at) fetchEnergy();
    miniRender();
  }
  function renderWarStats() {
    var el = $('w-stats');
    if (!el) return;
    var td = new Date().toDateString(), today = 0, since = 0;
    war.hits.forEach(function (h) { if (new Date(h.t).toDateString() === td) today++; if (h.t >= war.resetAt) since++; });
    el.innerHTML = '<div>Bugün saldırı<b>' + today + '</b></div><div>Sıfırlamadan beri<b>' + since + '</b></div>';
  }
  function warHit(id) {
    var now = Date.now();
    war.hits.push({ t: now, id: id });
    war.last[id] = now;
    saveWar();
    setTimeout(renderWar, 80);
    setTimeout(fetchEnergy, 15000);
  }
  function warSkipCurrent() {
    var cur = wQueue()[0];
    if (!cur) return;
    war.skip[cur.id] = Date.now() + 120000;
    saveWar();
    renderWar();
  }
  function warTick() {
    if (curView !== 'war') return;
    var now = Math.floor(Date.now() / 1000), flip = false;
    var els = root.querySelectorAll('#view-war .cd');
    for (var i = 0; i < els.length; i++) {
      var left = Number(els[i].getAttribute('data-until')) - now;
      if (left <= 0) flip = true;
      else els[i].textContent = els[i].getAttribute('data-label') + ' · ' + fmtCd(left);
    }
    if (flip) renderWar();
  }
  function warPoll() {
    if (!((curView === 'war' && fullOpen()) || miniOn('war')) || !wcfg.auto || document.hidden || !isOpen() || !war.fid || !getKey() || warBusy || !pollOk('war', 20000)) return;
    if (warErrAt && Date.now() - warErrAt < 120000) return;
    warLoad(false);
  }
  /* War skoru (/faction/rankedwars) */
  var wsData = null, wsAt = 0, wsBusy = false, wsLatest = null, wsOwn = '';
  async function warScoreLoad(force) {
    if (wsBusy || !getKey() || !war.fid) return;
    if (!force && !pollOk('wscore', 55000)) return;
    wsBusy = true;
    try {
      var j = await apiGet('/faction/rankedwars', { limit: 5, sort: 'DESC' });
      var list = (j && j.rankedwars) || deepFind(j, 'rankedwars') || [];
      var w = null;
      if (Array.isArray(list)) list.forEach(function (x) { if (!w && x && Array.isArray(x.factions) && x.factions.some(function (f) { return String(f.id) === String(war.fid); })) w = x; });
      wsData = w; wsAt = Date.now();
      wsLatest = Array.isArray(list) && list[0] && Array.isArray(list[0].factions) ? list[0] : null;
      if (wsLatest && !wsOwn) {
        wsOwn = String(fac.fid || '');
        if (!wsOwn) { try { var jb = await apiGet('/faction/basic', {}); wsOwn = String((jb && jb.basic && jb.basic.id) || (jb && jb.id) || ''); } catch (e2) {} }
      }
      shareSet('wscore', { at: wsAt, w: w, fid: war.fid });
    } catch (e) {
      /* e.g. you left the faction: do not keep showing an old war forever */
      if (wsData && Date.now() - wsAt > 180000) { wsData = null; wsLatest = null; shareSet('wscore', { at: Date.now(), w: null, fid: war.fid }); }
    }
    wsBusy = false;
    renderWarScore();
  }
  function renderWarScore() {
    var box = $('w-scorebox'), el = $('w-score');
    if (!box || !el) return;
    var now = Date.now(), nf = function (n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); };
    var html = '', w = wsData;
    /* Latest war of our own faction, if it is against someone other than the loaded enemy */
    var lt = wsLatest, ban = '';
    if (lt && wsOwn && Array.isArray(lt.factions)) {
      var opp = lt.factions.filter(function (f) { return String(f.id) !== String(wsOwn); });
      var lEnded = Number(lt.winner) > 0 || (Number(lt.end) > 0 && Number(lt.end) * 1000 <= now);
      var lOld = lEnded && Number(lt.end) > 0 && now - Number(lt.end) * 1000 > 12 * 3600000;
      if (opp.length === 1 && String(opp[0].id) !== String(war.fid) && !lOld) {
        ban = '<div class="trow"><div class="t1"><span class="nm">' + TT('Son savaşın rakibi: ', 'Latest war enemy: ') + esc(opp[0].name || '') + ' [' + esc(opp[0].id) + ']</span><span class="chip' + (lEnded ? '' : ' ok') + '">' + (lEnded ? TT('Bitti', 'Finished') : (Number(lt.start) * 1000 > now ? TT('Başlamasına ', 'Starts in ') + esc(evLeft(Math.ceil((Number(lt.start) * 1000 - now) / 1000))) : TT('Devam ediyor', 'In progress'))) + '</span></div>'
          + '<div class="row-form" style="margin-top:6px"><button type="button" class="btn primary" data-wuse="' + esc(opp[0].id) + '">' + TT('Bu rakibi yükle', 'Load this enemy') + '</button></div></div>';
      }
    }
    if (w && Array.isArray(w.factions) && w.factions.length >= 2) {
      var en = w.factions.filter(function (f) { return String(f.id) === String(war.fid); })[0], us = w.factions.filter(function (f) { return String(f.id) !== String(war.fid); })[0];
      var ended = Number(w.winner) > 0 || (Number(w.end) > 0 && Number(w.end) * 1000 <= now);
      var tooOld = ended && Number(w.end) > 0 && now - Number(w.end) * 1000 > 12 * 3600000;
      if (en && us && !tooOld) {
        var lead = Number(us.score) - Number(en.score);
        var older = !!(lt && lt !== w && wsLatest && String(lt.id) !== String(w.id));
        var state = ended ? '<span class="chip">' + TT('Bitti', 'Finished') + '</span>'
          : (Number(w.start) * 1000 > now ? '<span class="chip">' + TT('Başlamasına ', 'Starts in ') + esc(evLeft(Math.ceil((Number(w.start) * 1000 - now) / 1000))) + '</span>'
          : (Number(w.end) * 1000 > now ? '<span class="chip ok">' + TT('Bitişe ', 'Ends in ') + esc(evLeft(Math.ceil((Number(w.end) * 1000 - now) / 1000))) + '</span>' : '<span class="chip">' + TT('Devam ediyor', 'In progress') + '</span>'));
        if (older) state += ' <span class="chip">' + TT('Eski savaş', 'Older war') + '</span>';
        html += '<div class="trow"><div class="t1"><span class="nm">' + esc(us.name || 'Biz') + ' <b>' + nf(us.score) + '</b> – <b>' + nf(en.score) + '</b> ' + esc(en.name || 'Rakip') + '</span>' + state + '</div>' +
          '<div class="t2 mono"><span>Fark ' + (lead >= 0 ? '+' : '') + nf(lead) + '</span>' + (Number(w.target) > 0 ? '<span>Hedef skor ' + nf(w.target) + '</span>' : '') + '<span>Chain ' + nf(us.chain) + ' / ' + nf(en.chain) + '</span></div>'
          + (ended || older ? '<div class="row-form" style="margin-top:8px"><button type="button" class="btn" data-wclear="1">' + TT('War bitti: rakibi temizle', 'War is over: clear enemy faction') + '</button></div>' : '') + '</div>';
      }
    }
    html += ban;
    if (!html) { box.hidden = true; return; }
    box.hidden = false; el.innerHTML = html;
  }
  function wClear() {
    war.fid = ''; war.members = {}; war.fetchedAt = 0; war.skip = {}; war.last = {}; war.ff = {}; saveWar();
    wsData = null; wsAt = Date.now(); shareSet('wscore', { at: wsAt, w: null, fid: '' });
    $('w-fid').value = ''; var m = $('w-msg'); if (m) { m.textContent = TT('Rakip faction temizlendi.', 'Enemy faction cleared.'); m.className = 'msg'; }
    renderWar(); renderWarScore();
  }
  setInterval(function () { if (!document.hidden && curView === 'war' && (fullOpen() || miniOn('war'))) { warScoreLoad(false); renderWarScore(); } }, 30000);
  var BACKUP_KEYS = [LS_KEY, SET_LS, LOG_LS, MY_LS, SEEN_LS, 'torn-war-v1', 'torn-war-ayar-v1', 'torn-fac-v1', 'torn-trv-v1', 'torn-itemprices-v1', 'torn-trv-cap-v1', 'torn-trv-auto-v1', 'torn-treats-v1', 'torn-lang-v1'];
  function backupSave() {
    var data = {};
    BACKUP_KEYS.forEach(function (k) { var v = lsGet(k); if (typeof v === 'string' && v) data[k] = v; });
    var blob = new Blob([JSON.stringify({ app: 'torn-helper', version: APP_VERSION, at: Date.now(), data: data })], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'torn-helper-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
    root.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    say('bk-msg', Object.keys(data).length + ' kayıt indirildi. API anahtarların dosyaya yazılmaz.', false);
  }
  function backupLoad(file) {
    if (!file) return;
    if (file.size > 8000000) { say('bk-msg', 'Dosya çok büyük.', true); return; }
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var o = JSON.parse(String(fr.result || ''));
        if (o && o.app === 'torn-hedef-araci') { bkRestore(String(fr.result || '')); return; }
        if (!o || o.app !== 'torn-helper' || !o.data || typeof o.data !== 'object') throw new Error('x');
        var n = 0;
        BACKUP_KEYS.forEach(function (k) { var v = o.data[k]; if (typeof v === 'string' && v.length < 6000000) { try { JSON.parse(v); } catch (e) { if (k !== 'torn-lang-v1') return; } lsSet(k, v); n++; } });
        if (!n) throw new Error('x');
        say('bk-msg', n + ' kayıt yüklendi. Sayfa yenileniyor…', false);
        setTimeout(function () { location.reload(); }, 900);
      } catch (e) { say('bk-msg', 'Bu dosya bir Torn-Helper yedeği gibi görünmüyor.', true); }
    };
    fr.onerror = function () { say('bk-msg', 'Dosya okunamadı.', true); };
    fr.readAsText(file);
  }
  function bindBackup() {
    $('bk-save').addEventListener('click', backupSave);
    $('bk-load').addEventListener('click', function () { $('bk-file').value = ''; $('bk-file').click(); });
    $('bk-file').addEventListener('change', function () { backupLoad($('bk-file').files && $('bk-file').files[0]); });
  }
  function enterWar() {
    warScoreLoad(true);
    renderWar();
    if (getKey() && war.fid && !war.fetchedAt) warLoad(true);
  }
  function bindWar() {
    $('w-load').addEventListener('click', function () { warErrAt = 0; warLoad(true); });
    $('w-clear').addEventListener('click', wClear);
    $('w-scorebox').addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-wclear],[data-wuse]') : null; if (!t) return;
      if (t.hasAttribute('data-wclear')) { wClear(); return; }
      $('w-fid').value = t.getAttribute('data-wuse'); war.skip = {}; warErrAt = 0; warLoad(true);
    });
    $('w-fid').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); warErrAt = 0; warLoad(true); } });
    ['w-ffmin', 'w-ffmax', 'w-sort', 'w-gap', 'w-okay', 'w-auto', 'w-keys'].forEach(function (id) {
      $(id).addEventListener('change', function () { readWarCfg(); renderWar(); });
    });
    $('view-war').addEventListener('click', function (ev) {
      var a = ev.target.closest('a[data-wattack], #w-atk');
      if (a) {
        var now = Date.now();
        if (now - wLastAtk < 400) { ev.preventDefault(); return; }
        wLastAtk = now;
        warHit(a.getAttribute('data-wattack') || a.getAttribute('data-id'));
        return;
      }
      if (ev.target.closest('#w-skip')) { warSkipCurrent(); return; }
      var b = ev.target.closest('button[data-wact]');
      if (b && b.getAttribute('data-wact') === 'skip') {
        var row = b.closest('.row'), id = row && row.getAttribute('data-id');
        if (id) { war.skip[id] = Date.now() + 120000; saveWar(); renderWar(); }
      }
    });
    $('w-reset').addEventListener('click', function () {
      var bt = $('w-reset');
      clearTimeout(wArmTimer);
      if (!wArm) {
        wArm = true; bt.textContent = 'Emin misin? Sıfırla';
        wArmTimer = setTimeout(function () { wArm = false; bt.textContent = 'Sayacı sıfırla'; }, 3500);
        return;
      }
      wArm = false; bt.textContent = 'Sayacı sıfırla';
      war.resetAt = Date.now(); saveWar(); renderWarStats();
    });
    setInterval(warTick, 1000);
    setInterval(warPoll, 20000);
  }
  function initViews() {
    loadWar();
    applyWarCfg();
    loadFac();
    bindFac();
    dcInit();
    bindFac2();
    bindTrv();
    bindBackup();
    bindWar();
    var rem = lsGet('torn-mod-hatirla') === '1';
    $('mode-remember').checked = rem;
    $('mode-remember').addEventListener('change', function () { lsSet('torn-mod-hatirla', $('mode-remember').checked ? '1' : '0'); });
  /* hazır profiller + sürüm göstergesi */
  (function () {
    if (!HOSTAPI) return;
    var TAM = ['sbl', 'sbcd', 'sbad', 'sbnote', 'sbhg', 'sbrw', 'sbrm', 'sbhn', 'sbca', 'sblk', 'sbhi', 'sbpv', 'sboc', 'sbvi', 'sbtct', 'hdtu', 'hdlv', 'trtm', 'trvl', 'gys', 'stk', 'stk2', 'fcx', 'rnt', 'ilk', 'bnf', 'nwl', 'shp', 'crm', 'jlf', 'jlb', 'ahs', 'wbn', 'mtr', 'mta', 'npc', 'ocs', 'cst', 'dd', 'alft', 'bzm', 'bzt', 'chp', 'mf'];
    var SADE = ['trvl', 'gys', 'stk', 'crm', 'jlf', 'mtr'];
    var undo = null, pm = $('preset-msg');
    function apply(on, name) {
      undo = {}; TAM.forEach(function (k) { undo[k] = !!HOSTAPI.ui[k]; });
      TAM.forEach(function (k) { HOSTAPI.ui[k] = on.indexOf(k) >= 0; });
      HOSTAPI.save(); if (HOSTAPI.applyUi) HOSTAPI.applyUi();
      $('preset-undo').hidden = false;
      pm.textContent = name + ' ' + (lang === 'en' ? 'profile applied. Notifications, sounds and layout were not changed.' : 'profili uygulandı. Bildirim, ses ve düzen ayarlarına dokunulmadı.');
    }
    $('preset-min').addEventListener('click', function () { apply(SADE, lang === 'en' ? 'Minimal' : 'Sade'); });
    $('preset-full').addEventListener('click', function () { apply(TAM, lang === 'en' ? 'Full' : 'Tam'); });
    $('preset-undo').addEventListener('click', function () {
      if (!undo) return; Object.keys(undo).forEach(function (k) { HOSTAPI.ui[k] = undo[k]; });
      undo = null; HOSTAPI.save(); if (HOSTAPI.applyUi) HOSTAPI.applyUi();
      $('preset-undo').hidden = true; pm.textContent = lang === 'en' ? 'Reverted.' : 'Geri alındı.';
    });
    var vc = $('ver-cur'), vm = $('ver-msg');
    function vnum(v) { return String(v || '').split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
    function newer(a, b) { var x = vnum(a), y = vnum(b); for (var i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
    function show(r) {
      if (!r) return;
      if (r.err) { vm.textContent = (lang === 'en' ? 'Could not check: ' : 'Kontrol edilemedi: ') + r.err; return; }
      vm.textContent = newer(r.v, APP_VERSION) ? (lang === 'en' ? 'New version available: v' : 'Yeni sürüm var: v') + r.v + (lang === 'en' ? ' (Tampermonkey updates automatically within 24 hours, or use Tampermonkey > Check for userscript updates).' : ' (Tampermonkey 24 saat içinde kendisi günceller, ya da Tampermonkey > Kullanıcı betiği güncellemelerini kontrol et).') : (lang === 'en' ? 'You are on the latest version.' : 'En son sürümdesin.');
    }
    function chk() {
      if (!HOSTAPI.checkUpdate) return;
      vm.textContent = lang === 'en' ? 'Checking…' : 'Kontrol ediliyor…';
      HOSTAPI.checkUpdate().then(show, function (e) { show({ err: String((e && e.message) || e) }); });
    }
    function healthText() {
      var g = HOSTAPI.healthGet ? HOSTAPI.healthGet() : { fails: {}, errs: [] }, ks = Object.keys(g.fails), out = [];
      ks.forEach(function (k) { var f = g.fails[k]; out.push((lang === 'en' ? f.l[1] : f.l[0]) + ' — ' + (lang === 'en' ? 'missing: ' : 'eksik: ') + f.miss.join(', ') + ' (' + f.url + ')'); });
      g.errs.forEach(function (e) { out.push((lang === 'en' ? 'Script error: ' : 'Betik hatası: ') + e.m + ' @' + e.l + ' (' + e.u + ')'); });
      return out;
    }
    function healthShow() { var t = healthText(), el = $('health-msg'); if (el) el.textContent = t.length ? (lang === 'en' ? 'Possible problems: ' : 'Olası sorunlar: ') + t.join(' | ') : (lang === 'en' ? 'No problem detected.' : 'Sorun görünmüyor.'); }
    function ldoInfo() { var n = 0; try { n = HOSTAPI.ldoCount ? HOSTAPI.ldoCount() : 0; } catch (e) {} var el = $('ldo-msg'); if (el) el.textContent = (lang === 'en' ? 'Saved loadouts on this device: ' : 'Bu cihazda kayıtlı teçhizat: ') + n; return n; }
    $('ldo-copy').addEventListener('click', function () {
      if (!ldoInfo()) return;
      copyText(HOSTAPI.ldoExport()).then(function (ok) { $('ldo-msg').textContent = ok ? (lang === 'en' ? 'Copied as JSON.' : 'JSON olarak kopyalandı.') : (lang === 'en' ? 'Could not copy.' : 'Kopyalanamadı.'); });
    });
    var ldoArm = false;
    $('ldo-clear').addEventListener('click', function () {
      var b = $('ldo-clear');
      if (!ldoArm) { ldoArm = true; b.textContent = lang === 'en' ? 'Sure? Clear' : 'Emin misin? Temizle'; setTimeout(function () { ldoArm = false; b.textContent = lang === 'en' ? 'Clear' : 'Temizle'; }, 4000); return; }
      ldoArm = false; b.textContent = lang === 'en' ? 'Clear' : 'Temizle'; HOSTAPI.ldoClear(); ldoInfo();
    });
    setInterval(function () { if ($('home-settings').open) ldoInfo(); }, 3000);
    function shrBtn() { var b = $('shr-toggle'); if (!b) return; try { var q = HOSTAPI.shrStat && HOSTAPI.shrStat(), el = $('shr-stat'); if (q && el) { var a1 = q.st ? (q.st.s === 200 ? (lang === 'en' ? 'last upload OK (' + q.st.n + ')' : 'son yükleme tamam (' + q.st.n + ')') : (lang === 'en' ? 'last upload failed: ' : 'son yükleme hata: ') + (q.st.s || q.st.e || '?') + (q.st.s && q.st.e ? ' (' + q.st.e + ')' : '')) : (lang === 'en' ? 'no upload yet' : 'henüz yükleme yok'); el.textContent = (lang === 'en' ? 'Records on this device: ' : 'Bu cihazdaki kayıt: ') + q.rec + (lang === 'en' ? ', with weapons: ' : ', silahlı: ') + q.w + (lang === 'en' ? ', uploaded: ' : ', yüklenen: ') + q.up + ' · ' + a1; } } catch (e0) {} var v = null; try { v = HOSTAPI.shrGet ? HOSTAPI.shrGet() : null; } catch (e) {} b.textContent = v === 1 ? (lang === 'en' ? 'Sharing: ON (click to turn off)' : 'Paylaşım: AÇIK (kapatmak için tıkla)') : (lang === 'en' ? 'Sharing: OFF (click to turn on and agree to the text above)' : 'Paylaşım: KAPALI (yukarıdaki metni onaylayıp açmak için tıkla)'); }
    document.addEventListener('th-lang', function () { try { shrBtn(); ldoInfo(); } catch (e) {} });
    try { $('home-settings').addEventListener('toggle', function () { try { shrBtn(); ldoInfo(); } catch (e) {} }); } catch (e) {}
    if ($('shr-toggle')) { $('shr-toggle').addEventListener('click', function () { try { var v = HOSTAPI.shrGet(); HOSTAPI.shrSet(v === 1 ? 0 : 1); } catch (e) {} shrBtn(); }); shrBtn(); setInterval(function () { if ($('home-settings').open) shrBtn(); }, 3000); }
    $('health-copy').addEventListener('click', function () {
      var t = healthText();
      copyText('Torn-Helper v' + APP_VERSION + '\n' + (t.length ? t.join('\n') : 'No problem detected') + '\n' + (function () { try { return THOST.statKeys(); } catch (e) { return ''; } })() + '\n' + 'Browser: ' + (navigator.userAgent || '')).then(function (ok) { $('health-msg').textContent = ok ? (lang === 'en' ? 'Report copied. Send it to the developer.' : 'Rapor kopyalandı. Geliştiriciye gönder.') : (lang === 'en' ? 'Could not copy.' : 'Kopyalanamadı.'); });
    });
    setInterval(function () { if ($('home-settings').open) healthShow(); }, 3000);
    function fill() { vc.textContent = (lang === 'en' ? 'Version: v' : 'Sürüm: v') + APP_VERSION; }
    fill(); document.addEventListener('th-lang', fill);
    $('ver-chk').addEventListener('click', chk);
    setInterval(fill, 1500);
    var home = $('home-settings');
    home.addEventListener('toggle', function () {
      if (!home.open) return; fill();
      var c = HOSTAPI.updateCached ? HOSTAPI.updateCached() : null;
      if (c && Date.now() - c.at < 21600000) show(c); else chk();
    });
  })();
    (function () {
      var inp = $('set-search'), box = $('home-settings'), msg = $('set-search-msg'), saved = null;
      if (!inp || !box) return;
      function nz(t) { return String(t || '').toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
      function apply() {
        var q = nz(inp.value).trim(), dets = box.querySelectorAll('details.setgrp, details.setsub'), its = box.querySelectorAll('label.check, .row-form, p.msg'), i, any = 0;
        if (!q) {
          for (i = 0; i < its.length; i++) its[i].style.display = '';
          for (i = 0; i < dets.length; i++) { dets[i].style.display = ''; if (saved && saved.has(dets[i])) dets[i].open = saved.get(dets[i]); }
          saved = null; msg.hidden = true; return;
        }
        if (!saved) { saved = new Map(); for (i = 0; i < dets.length; i++) saved.set(dets[i], dets[i].open); }
        box.open = true;
        for (i = 0; i < its.length; i++) {
          var hit = nz(its[i].textContent).indexOf(q) > -1, d = its[i].parentNode;
          while (!hit && d && d !== box) { if (d.tagName === 'DETAILS') { var sm = d.querySelector(':scope > summary'); if (sm && nz(sm.textContent).indexOf(q) > -1) hit = true; } d = d.parentNode; }
          if (its[i].classList.contains('msg') && !its[i].textContent.trim()) hit = false;
          its[i].style.display = hit ? '' : 'none'; if (hit) any++;
        }
        for (i = dets.length - 1; i >= 0; i--) {
          var vis = [].some.call(dets[i].querySelectorAll('label.check, .row-form, p.msg'), function (e) { return e.style.display !== 'none'; });
          dets[i].style.display = vis ? '' : 'none'; if (vis) dets[i].open = true;
        }
        msg.hidden = any > 0;
      }
      inp.addEventListener('input', apply);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { inp.value = ''; apply(); e.stopPropagation(); } });
    })();
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-go]');
      if (b) showView(b.getAttribute('data-go'));
    });
    var h = '';
    var start = (h === 'halloween' || h === 'war' || h === 'fac' || h === 'trv') ? h : (rem ? (lsGet('torn-mod-son') || 'home') : 'home');
    showView(start);
  }

  /* ---------- Faction yönetimi ---------- */
  var FAC_LS = 'torn-fac-v1';
  var fac = { fid: '', war: '', rate: 0, min: 0, rows: {}, paid: {} };
  var facArm = null;
  function loadFac() {
    try { var r = LS.getItem(FAC_LS); if (r) { var o = JSON.parse(r); fac.fid = o.fid || ''; fac.war = o.war || ''; fac.rate = o.rate || 0; fac.min = o.min || 0; fac.rows = o.rows || {}; fac.paid = o.paid || {}; } } catch (e) {}
    $('f-fid').value = fac.fid; $('f-war').value = fac.war; $('f-rate').value = fac.rate || ''; $('f-min').value = fac.min || 0;
  }
  function saveFac() { lsSet(FAC_LS, JSON.stringify(fac)); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function facAmt(r) { var h = Number(r.hits) || 0; return (r.skip || h < fac.min) ? 0 : Math.round(h * (fac.rate || 0)); }
  function facExtract(j, fid) {
    var groups = [];
    var isMem = function (x) { return x && typeof x === 'object' && !Array.isArray(x) && (x.name !== undefined || x.id !== undefined || x.user_id !== undefined) && (x.attacks !== undefined || x.hits !== undefined); };
    (function walk(o, anc, depth) {
      if (!o || typeof o !== 'object' || depth > 8) return;
      var keys = Object.keys(o);
      var vals = keys.map(function (k) { return o[k]; });
      if (vals.length && vals.every(isMem)) {
        groups.push({ anc: anc, list: keys.map(function (k) { var v = o[k]; return { id: String(v.id != null ? v.id : (v.user_id != null ? v.user_id : (Array.isArray(o) ? '' : k))).replace(/\D/g, ''), name: v.name || '', hits: Number(v.attacks != null ? v.attacks : v.hits) || 0 }; }) });
        return;
      }
      keys.forEach(function (k) {
        var v = o[k], a = anc.concat([String(k)]);
        if (v && typeof v === 'object' && v.id != null) a.push(String(v.id));
        walk(v, a, depth + 1);
      });
    })(j, [], 0);
    if (!groups.length) return null;
    var mine = fid ? groups.filter(function (g) { return g.anc.indexOf(String(fid)) > -1; }) : [];
    return (mine[0] || groups[0]).list;
  }
  async function facLoad() {
    var war = ($('f-war').value || '').replace(/\D/g, '');
    if (!getKey()) { say('f-msg', 'Önce Torn API anahtarını kaydet (Ana ekran). Faction bilgisi için anahtarın faction erişimi olmalı.', true); return; }
    if (!war) { say('f-msg', 'War ID si yaz.', true); return; }
    say('f-msg', 'Vuruşlar çekiliyor…', false);
    try {
      var fid = ($('f-fid').value || '').replace(/\D/g, '');
      if (!fid) {
        try { var jf = await apiGet('/user/faction', {}); var f = deepFind(jf, 'faction_id') || deepFind(jf, 'id'); if (f) fid = String(f); } catch (e0) {}
      }
      var j = await apiGet('/faction/' + war + '/rankedwarreport', {});
      var list = facExtract(j, fid);
      if (!list || !list.length) { showRaw(j); throw new Error('Rapor geldi ama vuruş sayılarını bulamadım. Hata ayıklama kutusundaki yanıtı bana gönder, düzelteyim. Şimdilik elle yapıştırabilirsin.'); }
      fac.fid = fid; fac.war = war;
      list.forEach(function (m) {
        var key = m.id || ('n:' + m.name);
        var old = fac.rows[key] || {};
        fac.rows[key] = { id: m.id, name: m.name || old.name || '', hits: m.hits, skip: !!old.skip };
      });
      saveFac(); renderFac();
      say('f-msg', list.length + ' üye alındı.', false);
    } catch (e) {
      say('f-msg', e.message || 'Alınamadı.', true);
    }
  }
  function facPaste() {
    var n = 0;
    ($('f-paste').value || '').split(/\r?\n/).forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var m = ln.match(/^(\d{3,8})\s+(.*?)\s+(\d+)$/) || ln.match(/^()(.*?)[\s:,;\t]+(\d+)$/);
      if (!m) return;
      var id = m[1] || '', name = m[2].replace(/\[\d+\]/g, '').trim();
      var key = id || ('n:' + name);
      fac.rows[key] = { id: id, name: name, hits: Number(m[3]), skip: !!(fac.rows[key] && fac.rows[key].skip) };
      n++;
    });
    saveFac(); renderFac();
    say('f-msg', n + ' satır eklendi.', n === 0);
    if (n) $('f-paste').value = '';
  }
  function renderFac() {
    var keys = Object.keys(fac.rows);
    keys.sort(function (a, b) { return (fac.rows[b].hits || 0) - (fac.rows[a].hits || 0); });
    var hits = 0, left = 0;
    keys.forEach(function (k) { var r = fac.rows[k]; if (!r.skip) hits += Number(r.hits) || 0; if (!fac.paid[k]) left += facAmt(r); });
    $('f-n').textContent = keys.length; $('f-hits').textContent = hits; $('f-left').textContent = money(left);
    $('f-empty').hidden = keys.length > 0;
    $('f-list').innerHTML = keys.map(function (k) {
      var r = fac.rows[k], paid = !!fac.paid[k];
      var link = r.id ? '<a class="link" href="' + esc(profUrl(r.id)) + '" target="_blank" rel="noopener noreferrer">Ödeme sayfası</a>' : '';
      return '<div class="payrow' + (paid ? ' done' : '') + '" data-k="' + esc(k) + '">' +
        '<div class="who"><span class="name">' + esc(r.name || ('#' + r.id)) + '</span>' + (r.id ? '<span class="uid">#' + esc(r.id) + '</span>' : '') + (r.skip ? '<span class="chip">Hariç</span>' : '') + '</div>' +
        '<input type="text" class="mono" inputmode="numeric" data-f="hits" value="' + esc(r.hits) + '" aria-label="Vuruş">' +
        '<div class="amt mono">' + money(facAmt(r)) + '</div>' +
        '<div class="acts">' + link +
        '<button type="button" class="link" data-fa="copy">Tutarı kopyala</button>' +
        '<label class="check"><input type="checkbox" data-fa="paid"' + (paid ? ' checked' : '') + '> Ödendi</label>' +
        '<button type="button" class="link" data-fa="skip">' + (r.skip ? 'Dahil et' : 'Hariç') + '</button>' +
        '<button type="button" class="link danger' + (facArm === k ? ' armed' : '') + '" data-fa="del">' + (facArm === k ? 'Emin misin? Sil' : 'Sil') + '</button></div></div>';
    }).join('');
  }
  function copyText(t) {
    try { if (typeof GM_setClipboard === 'function') { GM_setClipboard(t); return Promise.resolve(true); } } catch (e) {}
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; }); } catch (e) {}
    var ta = document.createElement('textarea'); ta.value = t; root.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    root.removeChild(ta); return Promise.resolve(ok);
  }
  function bindFac() {
    var readCfg = function () {
      fac.rate = parseHuman($('f-rate').value) || 0;
      fac.min = clampInt($('f-min').value, 0, 9999);
      fac.fid = ($('f-fid').value || '').replace(/\D/g, ''); fac.war = ($('f-war').value || '').replace(/\D/g, '');
      saveFac(); renderFac();
    };
    ['f-rate', 'f-min', 'f-fid', 'f-war'].forEach(function (id) { $(id).addEventListener('change', readCfg); });
    $('f-load').addEventListener('click', function () { readCfg(); facLoad(); });
    $('f-paste-go').addEventListener('click', facPaste);
    $('f-pool-go').addEventListener('click', function () {
      var pool = parseHuman($('f-pool').value), h = 0;
      Object.keys(fac.rows).forEach(function (k) { var r = fac.rows[k]; if (!r.skip && (Number(r.hits) || 0) >= fac.min) h += Number(r.hits) || 0; });
      if (!pool || !h) { say('f-msg', 'Havuz tutarı ve vuruş sayısı gerekli.', true); return; }
      fac.rate = Math.floor(pool / h); $('f-rate').value = fac.rate; saveFac(); renderFac();
      say('f-msg', 'Vuruş başı ücret ' + money(fac.rate) + ' oldu.', false);
    });
    $('f-list').addEventListener('change', function (ev) {
      var row = ev.target.closest('.payrow'); if (!row) return;
      var k = row.getAttribute('data-k'), r = fac.rows[k]; if (!r) return;
      if (ev.target.getAttribute('data-f') === 'hits') r.hits = clampInt(ev.target.value, 0, 99999);
      else if (ev.target.getAttribute('data-fa') === 'paid') { if (ev.target.checked) fac.paid[k] = true; else delete fac.paid[k]; }
      saveFac(); renderFac();
    });
    $('f-list').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-fa]'); if (!b) return;
      var row = b.closest('.payrow'), k = row.getAttribute('data-k'), r = fac.rows[k]; if (!r) return;
      var a = b.getAttribute('data-fa');
      if (a === 'copy') copyText(String(facAmt(r))).then(function (ok) { say('f-msg', ok ? (r.name || k) + ' için ' + money(facAmt(r)) + ' kopyalandı.' : 'Kopyalanamadı, tutar: ' + facAmt(r), !ok); });
      else if (a === 'skip') { r.skip = !r.skip; saveFac(); renderFac(); }
      else if (a === 'del') {
        if (facArm === k) { delete fac.rows[k]; delete fac.paid[k]; facArm = null; saveFac(); renderFac(); }
        else { facArm = k; renderFac(); setTimeout(function () { if (facArm === k) { facArm = null; renderFac(); } }, 3500); }
      }
    });
    $('f-copy').addEventListener('click', function () {
      var lines = Object.keys(fac.rows).map(function (k) { var r = fac.rows[k]; return [r.id, r.name, r.hits, facAmt(r), fac.paid[k] ? 'ödendi' : 'bekliyor'].join('\t'); });
      copyText(['ID\tİsim\tVuruş\tTutar\tDurum'].concat(lines).join('\n')).then(function (ok) { say('f-msg', ok ? 'Liste kopyalandı.' : 'Kopyalanamadı.', !ok); });
    });
    $('f-unpaid').addEventListener('click', function () { fac.paid = {}; saveFac(); renderFac(); });
    $('f-clear').addEventListener('click', function () {
      if (facArm !== '*') { facArm = '*'; $('f-clear').textContent = 'Emin misin? Temizle'; setTimeout(function () { if (facArm === '*') { facArm = null; $('f-clear').textContent = 'Listeyi temizle'; } }, 3500); return; }
      facArm = null; fac.rows = {}; fac.paid = {}; $('f-clear').textContent = 'Listeyi temizle'; saveFac(); renderFac();
    });
  }


  /* ---------- Discord webhook: send war payout / OC summary to a channel ---------- */
  var DC_LS = 'dc-hooks';
  function dcHooks() { var o = gmGet(DC_LS, null); return o && typeof o === 'object' ? o : {}; }
  function dcValid(u) { return /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(String(u || '').trim()); }
  function dcPost(url, content) {
    return new Promise(function (res, rej) {
      try {
        GM_xmlhttpRequest({
          method: 'POST', url: url, timeout: 15000, headers: { 'Content-Type': 'application/json' },
          data: JSON.stringify({ content: content, allowed_mentions: { parse: [] } }),
          onload: function (r) { if (r.status >= 200 && r.status < 300) res(true); else rej(new Error('HTTP ' + r.status)); },
          onerror: function () { rej(new Error('network')); }, ontimeout: function () { rej(new Error('timeout')); }
        });
      } catch (e) { rej(e); }
    });
  }
  /* Discord allows 2000 characters per message: split the table into code-block chunks */
  function dcChunks(head, lines, foot) {
    var out = [], cur = [], len = 0, LIM = 1850;
    lines.forEach(function (ln) {
      if (len + ln.length + 1 > LIM && cur.length) { out.push(cur); cur = []; len = 0; }
      cur.push(ln); len += ln.length + 1;
    });
    if (cur.length || !out.length) out.push(cur);
    return out.map(function (c, i) {
      return (i === 0 ? head + '\n' : '') + '```\n' + c.join('\n') + '\n```' + (i === out.length - 1 && foot ? '\n' + foot : '');
    });
  }
  function dcPad(s, n) { s = String(s); return s.length >= n ? s.slice(0, n) : s + new Array(n - s.length + 1).join(' '); }
  function dcPadL(s, n) { s = String(s); return s.length >= n ? s : new Array(n - s.length + 1).join(' ') + s; }
  function dcWarMsg() {
    var keys = Object.keys(fac.rows);
    keys.sort(function (a, b) { return (fac.rows[b].hits || 0) - (fac.rows[a].hits || 0); });
    if (!keys.length) return null;
    var hits = 0, total = 0;
    var lines = [dcPad('Member', 18) + dcPadL('Hits', 6) + dcPadL('Payout', 16) + '  Status'];
    keys.forEach(function (k) {
      var r = fac.rows[k], a = facAmt(r);
      if (!r.skip) hits += Number(r.hits) || 0; total += a;
      lines.push(dcPad(r.name || ('#' + r.id), 18) + dcPadL(r.hits || 0, 6) + dcPadL(money(a), 16) + '  ' + (r.skip ? 'excluded' : fac.paid[k] ? 'paid' : 'pending'));
    });
    var head = '**War payout**' + (fac.war ? ' · War #' + fac.war : '') + '\nRate per hit: **' + money(fac.rate || 0) + '**' + (fac.min ? ' · Min. hits: ' + fac.min : '');
    var foot = 'Total hits: **' + hits + '** · Total payout: **' + money(total) + '**';
    return dcChunks(head, lines, foot);
  }
  function dcOcMsg() {
    if (!oc.at || !oc.crimes.length) return null;
    var lines = [];
    oc.crimes.forEach(function (c) {
      var sl = c.slots || [], filled = sl.filter(function (x) { return slotUid(x); }).length;
      lines.push(dcPad(c.name || 'Crime', 26) + ' ' + filled + '/' + sl.length + (c.ready_at ? ' · ready ' + new Date(c.ready_at * 1000).toISOString().slice(5, 16).replace('T', ' ') + ' TCT' : ''));
      sl.forEach(function (x) {
        var u = slotUid(x), pos = x.position_info && x.position_info.label || (typeof x.position === 'string' ? x.position : '') || 'Slot';
        lines.push('   ' + dcPad(pos, 16) + (u ? memName(u) : 'EMPTY'));
      });
    });
    var idle = fm.list.length ? fm.list.filter(function (m) {
      return !oc.crimes.some(function (c) { return (c.slots || []).some(function (sl) { return slotUid(sl) === m.id; }); });
    }) : [];
    var foot = idle.length ? 'Not in any OC (' + idle.length + '): ' + idle.map(function (m) { return m.name || ('#' + m.id); }).join(', ') : '';
    if (foot.length > 1800) foot = foot.slice(0, 1797) + '...';
    return dcChunks('**Organized crimes** · ' + oc.crimes.length + ' crimes', lines, foot);
  }
  async function dcSend(kind, msgId) {
    var url = dcHooks()[kind];
    if (!dcValid(url)) { say(msgId, TT('Önce bu kanal için webhook linkini kaydet.', 'Save the webhook link for this channel first.'), true); return; }
    var parts = kind === 'war' ? dcWarMsg() : dcOcMsg();
    if (!parts) { say(msgId, kind === 'war' ? TT('Gönderilecek payout listesi yok.', 'There is no payout list to send.') : TT('Önce OC\'leri çek.', 'Load the OCs first.'), true); return; }
    say(msgId, TT('Discord\'a gönderiliyor…', 'Sending to Discord…'), false);
    try {
      for (var i = 0; i < parts.length; i++) { await dcPost(url, parts[i]); if (i < parts.length - 1) await new Promise(function (r) { setTimeout(r, 700); }); }
      say(msgId, TT('Discord\'a gönderildi (' + parts.length + ' mesaj).', 'Sent to Discord (' + parts.length + ' message' + (parts.length > 1 ? 's' : '') + ').'), false);
    } catch (e) { say(msgId, TT('Gönderilemedi: ', 'Could not send: ') + (e.message || e), true); }
  }
  function dcBox(kind) {
    var url = dcHooks()[kind] || '', id = 'dc-' + kind;
    return '<details class="dcbox"' + (url ? '' : ' open') + '><summary>Discord</summary>' +
      '<p class="hint" style="margin-top:4px">' + TT('Discord kanalında: Kanalı düzenle → Entegrasyonlar → Webhook oluştur → Webhook URL\'sini kopyala, buraya yapıştır. Bu link gizli kalmalı: linki bilen herkes o kanala mesaj atabilir.',
        'In Discord: Edit channel → Integrations → Create webhook → Copy webhook URL, paste it here. Keep this link private: anyone who has it can post to that channel.') + '</p>' +
      '<div class="row-form"><label class="field" style="flex:1 1 260px"><span>' + TT('Webhook linki', 'Webhook link') + '</span><input id="' + id + '-url" class="mono" type="password" autocomplete="off" placeholder="https://discord.com/api/webhooks/..." value="' + esc(url) + '"></label>' +
      '<button type="button" class="btn" id="' + id + '-save">' + TT('Kaydet', 'Save') + '</button>' +
      '<button type="button" class="btn primary" id="' + id + '-send">' + TT('Discord\'a gönder', 'Send to Discord') + '</button></div>' +
      '<p id="' + id + '-msg" class="msg" role="status"></p></details>';
  }
  function dcRender() {
    [['war', '#view-fac .fpane[data-pane="war"]'], ['oc', '#view-fac .fpane[data-pane="oc"]']].forEach(function (p) {
      var pane = root.querySelector(p[1]); if (!pane) return;
      var host = pane.querySelector('.dc-host');
      if (!host) { host = document.createElement('div'); host.className = 'dc-host'; pane.appendChild(host); }
      var wasOpen = host.firstChild && host.firstChild.open;
      host.innerHTML = dcBox(p[0]);
      if (wasOpen) host.firstChild.open = true;
      var id = 'dc-' + p[0];
      $(id + '-save').addEventListener('click', function () {
        var v = ($(id + '-url').value || '').trim(), o = dcHooks();
        if (v && !dcValid(v)) { say(id + '-msg', TT('Bu bir Discord webhook linki değil.', 'This is not a Discord webhook link.'), true); return; }
        if (v) o[p[0]] = v; else delete o[p[0]];
        gmSet(DC_LS, o);
        say(id + '-msg', v ? TT('Kaydedildi.', 'Saved.') : TT('Silindi.', 'Removed.'), false);
      });
      $(id + '-send').addEventListener('click', function () { dcSend(p[0], id + '-msg'); });
    });
  }
  function dcInit() {
    dcRender();
    document.addEventListener('th-lang', function () { try { dcRender(); } catch (e) {} });
  }

  /* ---------- Faction yönetimi: sekmeler ---------- */
  var fTab = 'war', fm = { list: [], at: 0 }, oc = { crimes: [], at: 0 }, me = { at: 0, bars: {}, cds: {}, travel: null, money: null };
  function fShow(t) {
    fTab = t;
    root.querySelectorAll('#f-tabs [data-ftab]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-ftab') === t); });
    root.querySelectorAll('#view-fac .fpane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== t; });
    if (t === 'mem') renderMem();
    if (t === 'oc') renderOc();
    if (t === 'rec') renderRec();
    if (t === 'me') { renderMe(); if (getKey() && !me.at) meLoad(); }
  }
  /* Recruit tab: status of the Recruit tool and a shortcut that opens its panel (the panel itself lives on the Torn page). */
  function TT(tr, en) { return lang === 'en' ? en : tr; }
  function renderRec() {
    var box = $('fr-body'); if (!box) return;
    var o = gmGet('rcr', null) || {}, n = Array.isArray(o.list) ? o.list.length : 0, sent = o.sent && typeof o.sent === 'object' ? Object.keys(o.sent) : [], day = 0, i;
    for (i = 0; i < sent.length; i++) if (Date.now() - o.sent[sent[i]] < 86400000) day++;
    var team = typeof o.team === 'string' && o.team.length >= 10;
    box.innerHTML = '<p class="hint" style="margin-top:0">' + TT('Yeni, factionsız ve aktif oyuncuları bulur, mesajı hazırlar. Gönder\'e sen basarsın. Aynı ekip kodunu giren yöneticiler birbirinin mesaj attığı oyunculara tekrar mesaj atmaz.', 'Finds new, factionless, active players and prepares the message. You press Send yourself. Officers who enter the same team code never message the same player twice.') + '</p>'
      + '<ul class="hint" style="margin:6px 0 10px 18px;padding:0">'
      + '<li>' + TT('Ekip kodu: ', 'Team code: ') + '<b>' + (team ? TT('ayarlı (ortak liste açık)', 'set (shared list on)') : TT('yok (liste yalnızca bu cihazda)', 'not set (list stays on this device)')) + '</b></li>'
      + '<li>' + TT('Listede bekleyen aday: ', 'Candidates waiting: ') + '<b>' + n + '</b></li>'
      + '<li>' + TT('Mesaj hazırlanan (toplam / son 24 saat): ', 'Messages prepared (total / last 24 h): ') + '<b>' + sent.length + ' / ' + day + '</b></li></ul>'
      + '<div class="row-form"><button type="button" class="btn primary" id="fr-open">' + TT('Recruit panelini aç', 'Open the Recruit panel') + '</button></div>'
      + '<p class="hint">' + TT('Panel Torn sayfasının üst çubuğundaki Recruit düğmesiyle de açılır. Ayarlardan kapatılmışsa önce açman gerekir.', 'The panel also opens from the Recruit button in the top bar of the Torn page. If it is switched off in Settings, turn it on first.') + '</p>';
  }
  /* "How to use" pane (the ? button next to the language flags) */
  function helpRender() {
    var box = $('help-pane'); if (!box) return;
    var it = [
      [TT('Başlangıç', 'Getting started'), TT('Ana ekranın altındaki "Torn bağlantısı" bölümüne bir Torn API anahtarı yapıştırıp kaydet. Anahtar salt okunurdur ve bu cihazda kalır; yalnızca Torn\'a gönderilir.', 'Paste a Torn API key into the "Torn connection" section at the bottom of the home screen and save it. The key is read-only and stays on this device; it is only sent to Torn.')],
      [TT('Bireysel sekmesi', 'Personal tab'), TT('Hedef listesi: sıra modu, mug takibi ve kolay hedef bulucu ile hedef listesi. Yurtdışı fiyatları: yurtdışı mağaza stoklarını piyasa değeriyle karşılaştırır, uçuş ve saat başına kârı hesaplar.', 'Target list: a list of targets with queue mode, mug tracking and an easy-target finder. Abroad prices: compares shop stock abroad with market value and shows profit per flight and per hour.')],
      [TT('Faction sekmesi', 'Faction tab'), TT('Ranked War: rakip üyeleri çeker, hastane süresini izler, FF\'ye göre sıralar, sıradaki hedefi verir. Faction yönetimi: war payout, üye aktifliği, OC takibi ve Recruit.', 'Ranked War: loads enemy members, tracks hospital time, sorts by FF and gives the next target. Faction management: war payout, member activity, OC tracking and Recruit.')],
      [TT('Torn sayfalarındaki sarı düğmeler', 'Yellow buttons on Torn pages'), TT('Quick Market, ChatSearch, Recruit ve Hide chat sayfanın sağ üstünde durur (telefonda "TH ▾" arkasında). ⋮⋮ tutamacıyla taşıyabilirsin.', 'Quick Market, ChatSearch, Recruit and Hide chat sit at the top right of Torn pages (behind "TH ▾" on phones). Drag the ⋮⋮ handle to move them.')],
      [TT('Recruit', 'Recruit'), TT('Tara yeni, factionsız ve aktif oyuncuları bulur. Mesaj düğmesi metni kopyalar ve mesaj sayfasını açar; Gönder\'e sen basarsın. Yöneticiler aynı ekip kodunu girerse "mesaj atıldı" listesi ortak olur.', 'Scan finds new, factionless, active players. The Message button copies your text and opens the message page; you press Send yourself. If officers enter the same team code, the "already messaged" list is shared.')],
      [TT('Ayarlar', 'Settings'), TT('Yardımcıları tek tek açıp kapatabilirsin (arama kutusu ve hazır profiller var). Araçlar grubunda güncelleme kontrolü, sağlık raporu ve yedek bulunur.', 'Switch individual helpers on or off (there is a search box and preset buttons). The Tools group holds the update check, health report and backup.')],
      [TT('Dil ve güncelleme', 'Language and updates'), TT('Bayraklarla dili değiştir. Güncellemeler GitHub\'dan gelir (Tampermonkey kendiliğinden kontrol eder; Torn PDA\'da script\'i URL ile eklersen aynı şekilde güncellenir).', 'Switch language with the flags. Updates come from GitHub (Tampermonkey checks automatically; on Torn PDA add the script by its URL to get the same).')],
      [TT('Gizlilik', 'Privacy'), TT('API anahtarını yalnızca Torn görür. İsteğe bağlı ortak sunucuya anahtar gitmez; yalnızca oyuncu ID\'leri ve teçhizat verisi gider.', 'Only Torn sees your API key. The optional shared server never gets the key; it only receives player IDs and equipment data.')],
      [TT('Sorun mu var?', 'Problems?'), TT('Ana ekranın altındaki "Hata bildir" ve "Raporu kopyala" düğmelerini kullan.', 'Use the "Report a bug" and "Copy report" buttons at the bottom of the home screen.')]
    ];
    box.innerHTML = '<div class="qhead"><h2>' + TT('Nasıl kullanılır', 'How to use') + '</h2><button type="button" class="btn small" id="help-close">' + TT('Kapat', 'Close') + ' ×</button></div>'
      + '<p class="hint" style="margin-top:0">' + TT('Torn-Helper; hedef listesi, savaş, faction yönetimi ve yurtdışı fiyat karşılaştırması yapan, ayrıca Torn sayfalarına küçük yardımcılar ekleyen bir script.', 'Torn-Helper is a script with a target list, ranked war, faction management and abroad price comparison, plus small helpers on Torn pages.') + '</p>'
      + it.map(function (x) { return '<p class="hint"><b>' + x[0] + (/[.?!]$/.test(x[0]) ? '' : '.') + '</b> ' + x[1] + '</p>'; }).join('');
  }
  function helpToggle(on) {
    var box = $('help-pane'); if (!box) return;
    var show = on === undefined ? box.hidden : on;
    if (show) helpRender();
    box.hidden = !show;
    if (show) { try { box.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }
  function errMsg(e) { return (e && e.message) || 'Alınamadı.'; }
  function dayTxt(sec) { return sec < 3600 ? Math.max(1, Math.round(sec / 60)) + ' dk' : sec < 172800 ? Math.round(sec / 3600) + ' sa' : Math.floor(sec / 86400) + ' gün'; }

  /* üyeler */
  async function fmLoad(quiet) {
    if (!getKey()) { say('fm-msg', 'Önce Torn API anahtarını kaydet. (Ana ekran).', true); return false; }
    if (!quiet) say('fm-msg', 'Üyeler çekiliyor…', false);
    try {
      var j = await apiGet('/faction/members', { striptags: 'true' });
      var l = pickMembers(j);
      if (!l) { showRaw(j); throw new Error('Üye listesi bulunamadı. Hata ayıklama kutusundaki yanıtı bana gönder.'); }
      fm.list = [];
      l.forEach(function (it) {
        var m = mapMember(it);
        if (!m) return;
        m.pos = (it.position && (it.position.name || it.position)) || '';
        m.days = it.days_in_faction;
        fm.list.push(m);
      });
      fm.at = Date.now();
      if (!quiet) say('fm-msg', fm.list.length + ' üye alındı.', false);
      renderMem();
      return true;
    } catch (e) { say('fm-msg', errMsg(e), true); return false; }
  }
  function memIdle(m, days) { var ts = m.la && m.la.ts; return !ts || (Date.now() / 1000 - ts) >= days * 86400; }
  function renderMem() {
    var days = clampInt($('fm-days').value, 0, 999, 3);
    var box = $('fm-list');
    box.hidden = !fm.list.length;
    if (!fm.list.length) { $('fm-sum').textContent = ''; return; }
    var rows = fm.list.slice().sort(function (a, b) { return ((a.la && a.la.ts) || 0) - ((b.la && b.la.ts) || 0); });
    var idle = rows.filter(function (m) { return memIdle(m, days); });
    $('fm-sum').textContent = fm.list.length + ' üye, ' + idle.length + ' pasif (' + days + ' gün ve üstü).';
    box.innerHTML = rows.map(function (m) {
      var ts = m.la && m.la.ts, sec = ts ? Math.floor(Date.now() / 1000 - ts) : null, bad = memIdle(m, days);
      return '<div class="frow"><span class="nm">' + esc(m.name || ('#' + m.id)) + '</span><span class="dim">#' + esc(m.id) + (m.level ? ' · Sv ' + esc(m.level) : '') + (m.pos ? ' · ' + esc(m.pos) : '') + '</span>' +
        '<span class="chip' + (bad ? ' warn' : ' ok') + '">' + (sec == null ? 'bilinmiyor' : dayTxt(sec) + ' önce') + '</span>' + wStatusChip(m) +
        '<a class="link" href="' + esc(profUrl(m.id)) + '" target="_blank" rel="noopener noreferrer">Profil</a></div>';
    }).join('');
  }

  /* OC */
  async function ocLoad() {
    if (!getKey()) { say('oc-msg', 'Önce Torn API anahtarını kaydet. (Ana ekran).', true); return; }
    say('oc-msg', 'OC\'ler çekiliyor…', false);
    try {
      if (!fm.list.length) await fmLoad(true);
      var all = [];
      var cats = [['recruiting', 'Toplanıyor'], ['planning', 'Planlanıyor']];
      for (var i = 0; i < cats.length; i++) {
        var j = await apiGet('/faction/crimes', { cat: cats[i][0], offset: '0' });
        var arr = Array.isArray(j && j.crimes) ? j.crimes : (Array.isArray(deepFind(j, 'crimes')) ? deepFind(j, 'crimes') : null);
        if (!arr) { showRaw(j); throw new Error('Crime listesi bulunamadı. Hata ayıklama kutusundaki yanıtı bana gönder.'); }
        arr.forEach(function (c) { c._cat = cats[i][1]; all.push(c); });
      }
      oc.crimes = all; oc.at = Date.now();
      say('oc-msg', all.length + ' crime alındı, ' + new Date().toLocaleTimeString(loc()) + '.', false);
      renderOc();
    } catch (e) { say('oc-msg', errMsg(e), true); }
  }
  function slotUid(sl) { var u = sl && sl.user; if (u == null) return ''; return String(typeof u === 'object' ? (u.id != null ? u.id : '') : u); }
  function memName(id) { var m = fm.list.filter(function (x) { return x.id === String(id); })[0]; return m ? (m.name || '#' + id) : '#' + id; }
  function renderOc() {
    var cr = oc.crimes, inOc = {};
    cr.forEach(function (c) { (c.slots || []).forEach(function (sl) { var u = slotUid(sl); if (u) inOc[u] = true; }); });
    var idleBox = $('oc-idle');
    if (oc.at && fm.list.length) {
      var idle = fm.list.filter(function (m) { return !inOc[m.id]; });
      idleBox.hidden = false;
      idleBox.innerHTML = '<h3>Hiçbir crime\'da olmayan üyeler (' + idle.length + ')</h3>' + (idle.length ? idle.map(function (m) {
        return '<div class="frow"><span class="nm">' + esc(m.name || ('#' + m.id)) + '</span><span class="dim">#' + esc(m.id) + (m.la && m.la.ts ? ' · ' + dayTxt(Math.floor(Date.now() / 1000 - m.la.ts)) + (lang === 'en' ? ' ago was active' : ' önce aktifti') : '') + '</span></div>';
      }).join('') : '<div class="frow dim">Herkes bir crime\'da.</div>');
    } else idleBox.hidden = true;
    $('oc-list').innerHTML = cr.map(function (c) {
      var sl = c.slots || [], filled = sl.filter(function (x) { return slotUid(x); }).length;
      var when = c.ready_at ? ' · hazır: ' + new Date(c.ready_at * 1000).toLocaleString(loc()) : '';
      return '<div class="fcard"><h3>' + esc(c.name || 'Crime') + ' <span class="chip">' + esc(c._cat) + '</span></h3>' +
        '<div class="frow dim">' + filled + ' / ' + sl.length + (lang === 'en' ? ' slots filled' : ' slot dolu') + esc(when) + '</div>' +
        sl.map(function (x) {
          var u = slotUid(x), pos = x.position_info && x.position_info.label || (typeof x.position === 'string' ? x.position : '') || '';
          return '<div class="frow"><span class="nm">' + esc(pos || 'Slot') + '</span>' + (u ? '<span>' + esc(memName(u)) + '</span>' : '<span class="chip warn">BOŞ</span>') + '</div>';
        }).join('') + '</div>';
    }).join('');
  }

  /* cooldown ve barlar */
  async function meLoad() {
    if (!getKey()) { say('me-msg', 'Önce Torn API anahtarını kaydet. (Ana ekran).', true); return; }
    var errs = [], got = 0, now = Date.now();
    var tryGet = async function (path, fn) { try { var j = await apiGet(path, {}); fn(j); got++; } catch (e) { errs.push(e); } };
    await tryGet('/user/bars', function (j) { var b = deepFind(j, 'bars') || j; me.bars = b || {}; });
    await tryGet('/user/cooldowns', function (j) { var c = deepFind(j, 'cooldowns') || j; me.cds = {}; Object.keys(c || {}).forEach(function (k) { var v = Number(c[k]); if (isFinite(v)) me.cds[k] = now + v * 1000; }); });
    await tryGet('/user/travel', function (j) { me.travel = deepFind(j, 'travel') || j; me.travelAt = now; });
    await tryGet('/user/money', function (j) { me.money = deepFind(j, 'money') || j; });
    if (got) { me.at = now; say('me-msg', 'Güncellendi ' + new Date().toLocaleTimeString(loc()) + (errs.length ? ' (' + errs.length + ' bölüm alınamadı: ' + errs[0].message + ')' : ''), errs.length > 0); }
    else say('me-msg', errMsg(errs[0]), true);
    renderMe();
  }
  var BAR_TR = { energy: 'Enerji', nerve: 'Nerve', happy: 'Mutluluk', life: 'Can' };
  function barNm(k) { return lang === 'en' ? ({ energy: 'Energy', nerve: 'Nerve', happy: 'Happy', life: 'Life' })[k] : BAR_TR[k]; }
  var CD_TR = { drug: 'İlaç (drug)', medical: 'Tıbbi', booster: 'Booster' };
  var MONEY_TR = { wallet: 'Cüzdan', vault: 'Mülk kasası', points: 'Puan', cayman_bank: 'Cayman', company: 'Şirket', daily_networth: 'Günlük networth' };
  function cdText(end) { var l = Math.ceil((end - Date.now()) / 1000); return l > 0 ? fmtCd(l) : 'Hazır'; }
  function renderMe() {
    if (!me.at) { $('me-cards').innerHTML = '<p class="hint">Henüz veri yok. "Yenile"ye bas.</p>'; return; }
    var h = '';
    var bk = Object.keys(BAR_TR).filter(function (k) { return me.bars && me.bars[k] && typeof me.bars[k] === 'object'; });
    if (bk.length) {
      h += '<div class="fcard"><h3>Barlar</h3>' + bk.map(function (k) {
        var o = me.bars[k], ft = Number(o.full_time), end = '';
        if (isFinite(ft) && ft > 0) end = ft > 1e9 ? ft * 1000 : me.at + ft * 1000;
        return '<div class="frow"><span class="nm">' + barNm(k) + '</span><span class="big">' + esc(o.current) + ' / ' + esc(o.maximum) + '</span>' + (end ? '<span class="dim">dolmasına <b class="cdt" data-end="' + end + '">' + cdText(end) + '</b></span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    var ck = Object.keys(me.cds);
    if (ck.length) {
      h += '<div class="fcard"><h3>Cooldown\'lar</h3>' + ck.map(function (k) {
        return '<div class="frow"><span class="nm">' + esc(CD_TR[k] || k) + '</span><b class="big cdt" data-end="' + me.cds[k] + '">' + cdText(me.cds[k]) + '</b></div>';
      }).join('') + '</div>';
    }
    if (me.travel && typeof me.travel === 'object') {
      var t = me.travel, left = Number(t.time_left), end2 = isFinite(left) && left > 0 ? me.travelAt + left * 1000 : (t.arrival_at ? t.arrival_at * 1000 : 0);
      var dest = t.destination || '';
      h += '<div class="fcard"><h3>Seyahat</h3><div class="frow"><span class="nm">' + esc(dest || 'Torn') + '</span>' + (end2 > Date.now() ? '<span class="dim">varışa <b class="cdt" data-end="' + end2 + '">' + cdText(end2) + '</b></span>' : '<span class="dim">yolculuk yok</span>') + '</div></div>';
    }
    if (me.money && typeof me.money === 'object') {
      var mk = Object.keys(me.money).filter(function (k) { return typeof me.money[k] === 'number'; });
      if (mk.length) h += '<div class="fcard"><h3>Para</h3>' + mk.map(function (k) { return '<div class="frow"><span class="nm">' + esc(MONEY_TR[k] || k) + '</span><span class="mono">' + (k === 'points' ? Number(me.money[k]).toLocaleString('en-US') : money(me.money[k])) + '</span></div>'; }).join('') + '</div>';
    }
    $('me-cards').innerHTML = h || '<p class="hint">Veri geldi ama tanınan bir alan yok. Hata ayıklama kutusuna bakıp bana gönder.</p>';
  }
  function meTick() {
    if (curView !== 'fac' || fTab !== 'me') return;
    root.querySelectorAll('#me-cards .cdt').forEach(function (el) { el.textContent = cdText(Number(el.getAttribute('data-end'))); });
  }

  /* yedek */
  function bkRestore(txt) {
    var o;
    try { o = JSON.parse(txt); } catch (e) { say('bk-msg', 'Bu geçerli bir yedek değil.', true); return; }
    if (!o || o.app !== 'torn-hedef-araci' || !o.data) { say('bk-msg', 'Bu araca ait bir yedek değil.', true); return; }
    var n = 0;
    Object.keys(o.data).forEach(function (k) { if (k.indexOf('torn-') === 0 && typeof o.data[k] === 'string') { lsSet(k, o.data[k]); n++; } });
    say('bk-msg', n + ' kayıt geri yüklendi, sayfa yenileniyor…', false);
    setTimeout(function () { location.reload(); }, 600);
  }
  /* Home: two tabs (Personal / Faction); the last one used is remembered */
  function homeTab(t) {
    if (t !== 'fac') t = 'per';
    lsSet('torn-htab-v1', t);
    root.querySelectorAll('#h-tabs [data-htab]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-htab') === t); });
    var a = $('hm-per'), b = $('hm-fac'); if (a) a.hidden = t !== 'per'; if (b) b.hidden = t !== 'fac';
  }
  function bindFac2() {
    $('x-help').addEventListener('click', function () { helpToggle(); });
    $('help-pane').addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('#help-close')) helpToggle(false); });
    document.addEventListener('th-lang', function () { var hp = $('help-pane'); if (hp && !hp.hidden) helpRender(); });
    $('h-tabs').addEventListener('click', function (ev) { var b = ev.target.closest('[data-htab]'); if (b) homeTab(b.getAttribute('data-htab')); });
    homeTab(lsGet('torn-htab-v1'));
    $('f-tabs').addEventListener('click', function (ev) { var b = ev.target.closest('[data-ftab]'); if (b) fShow(b.getAttribute('data-ftab')); });
    $('fm-load').addEventListener('click', function () { fmLoad(false); });
    $('fr-body').addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('#fr-open')) { try { document.dispatchEvent(new Event('th-rcr-open')); } catch (e) {} } });
    document.addEventListener('th-lang', function () { if (fTab === 'rec') renderRec(); });
    $('fm-days').addEventListener('change', renderMem);
    $('fm-copy').addEventListener('click', function () {
      var days = clampInt($('fm-days').value, 0, 999, 3);
      var txt = fm.list.filter(function (m) { return memIdle(m, days); }).map(function (m) { return m.id + '\t' + m.name; }).join('\n');
      copyText(txt).then(function (ok) { say('fm-msg', ok ? 'Pasif listesi kopyalandı.' : 'Kopyalanamadı.', !ok); });
    });
    $('oc-load').addEventListener('click', ocLoad);
    $('me-load').addEventListener('click', meLoad);
    setInterval(meTick, 1000);
    setInterval(function () { if (curView === 'fac' && fTab === 'me' && $('me-auto').checked && !document.hidden && isOpen() && getKey() && Date.now() - me.at > 29000 && pollOk('me', 29000)) meLoad(); }, 10000);
  }

  /* ---------- Yurtdışı fiyatları ---------- */
  var TRV_LS = 'torn-trv-v1', ITEMS_LS = 'torn-itemprices-v1';
  var CTRY = {
    mex: ['Meksika', 26], cay: ['Cayman Adaları', 35], can: ['Kanada', 41], haw: ['Hawaii', 134], uni: ['Birleşik Krallık', 159],
    arg: ['Arjantin', 167], swi: ['İsviçre', 175], jap: ['Japonya', 225], chi: ['Çin', 242], uae: ['BAE', 271], sou: ['Güney Afrika', 297]
  };
  var trv = { rows: [], stockAt: 0, prices: {}, names: {}, pricesAt: 0, auto: null, cfg: { cap: 15, fly: 'auto', fee: 5, budget: 0, capAuto: true, country: '', sort: 'hour', onlypos: true, instock: true, auto: false } };
  var trvBusy = false;
  function loadTrv() {
    try { var c = JSON.parse(lsGet(TRV_LS) || 'null'); if (c) Object.assign(trv.cfg, c); } catch (e) {}
    try { var pc = JSON.parse(lsGet('torn-trv-cap-v1') || 'null'); if (pc && pc.n >= 1 && pc.n <= 100) trv.pageCap = pc; } catch (e) {}
    try { var au = JSON.parse(lsGet('torn-trv-auto-v1') || 'null'); if (au && au.mult > 0.2 && au.mult <= 1.1) trv.auto = au; } catch (e) {}
    trv.cfg.fee = 5;
    if (trv.cfg.fly === '1' && !trv.cfg.flyTouched) trv.cfg.fly = 'auto';
    try { var p = JSON.parse(lsGet(ITEMS_LS) || 'null'); if (p && p.map) { trv.prices = p.map; trv.names = p.names || {}; trv.pricesAt = p.at || 0; } } catch (e) {}
    var sel = $('t-country');
    Object.keys(CTRY).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = CTRY[k][0]; sel.appendChild(o); });
    $('t-cap').value = trv.cfg.cap; $('t-capauto').checked = trv.cfg.capAuto !== false; capNote(); $('t-budget').value = trv.cfg.budget || ''; $('t-fly').value = trv.cfg.fly; $('t-fee').value = trv.cfg.fee;
    sel.value = trv.cfg.country; $('t-sort').value = trv.cfg.sort;
    $('t-onlypos').checked = !!trv.cfg.onlypos; $('t-instock').checked = !!trv.cfg.instock; $('t-auto').checked = !!trv.cfg.auto;
  }
  function capEff() { return (trv.cfg.capAuto !== false && trv.pageCap && trv.pageCap.n) ? trv.pageCap.n : trv.cfg.cap; }
  function capFromPage() { return trv.cfg.capAuto !== false && !!(trv.pageCap && trv.pageCap.n); }
  function capNote() {
    var e = $('t-capnote'); if (e) e.textContent = trv.pageCap ? '(sayfadan: ' + trv.pageCap.n + ')' : '';
    var i = $('t-cap'); if (i) { i.disabled = capFromPage(); i.value = capFromPage() ? trv.pageCap.n : trv.cfg.cap; }
  }
  function readTrv() {
    if (!$('t-cap').disabled) trv.cfg.cap = clampInt($('t-cap').value, 1, 500, 15);
    trv.cfg.capAuto = $('t-capauto').checked; capNote();
    trv.cfg.budget = Math.max(0, parseHuman($('t-budget').value) || 0);
    trv.cfg.fly = $('t-fly').value; trv.cfg.flyTouched = true;
    trv.cfg.fee = 5; /* Item Market satış kesintisi her zaman %5 */
    trv.cfg.country = $('t-country').value; trv.cfg.sort = $('t-sort').value;
    trv.cfg.onlypos = $('t-onlypos').checked; trv.cfg.instock = $('t-instock').checked; trv.cfg.auto = $('t-auto').checked;
    lsSet(TRV_LS, JSON.stringify(trv.cfg));
  }
  async function trvGetStocks() {
    var urls = ['https://api.prombot.co.uk/api/travel', 'https://yata.yt/api/v1/travel/export/'], last = null;
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await gmFetch(urls[i]);
        var j = await r.json();
        if (j && j.stocks && typeof j.stocks === 'object') return { j: j, src: i === 0 ? 'Prombot' : 'YATA' };
        last = new Error('Beklenmeyen yanıt');
      } catch (e) { last = e; }
    }
    throw new Error('Yurtdışı stok verisi alınamadı' + (last ? ' (' + (last.message || 'bağlantı') + ')' : '') + '. Tarayıcı bu sitelere istek atmayı engelliyor olabilir, Tampermonkey sürümünde bu sorun olmaz.');
  }
  async function trvGetPrices() {
    if (!getKey()) return 'Torn anahtarı yok, Torn değerleri gösterilemiyor.';
    if (trv.pricesAt && Date.now() - trv.pricesAt < 6 * 3600000 && Object.keys(trv.prices).length) return '';
    try {
      var j = await apiGet('/torn', { selections: 'items' });
      var items = j && j.items;
      if (!items) { showRaw(j); return 'Torn eşya listesi beklenmeyen biçimde geldi.'; }
      var list = Array.isArray(items) ? items : Object.keys(items).map(function (k) { return Object.assign({ id: k }, items[k]); });
      var map = {}, names = {};
      list.forEach(function (it) {
        if (!it) return;
        var v = it.value && (it.value.market_price != null ? it.value.market_price : null);
        if (v == null) v = it.market_value != null ? it.market_value : (it.marketValue != null ? it.marketValue : null);
        v = Number(v);
        if (!isFinite(v) || v <= 0) return;
        map[String(it.id)] = v;
        if (it.name) names[String(it.name).trim().toLowerCase()] = v;
      });
      if (!Object.keys(map).length) { showRaw(j); return 'Eşya fiyatları bulunamadı.'; }
      trv.prices = map; trv.names = names; trv.pricesAt = Date.now();
      lsSet(ITEMS_LS, JSON.stringify({ at: trv.pricesAt, map: map, names: names }));
      return '';
    } catch (e) { return 'Torn fiyatları alınamadı: ' + errMsg(e); }
  }
  async function trvLoad(manual) {
    if (trvBusy) return;
    trvBusy = true;
    if (manual) say('t-msg', 'Veriler çekiliyor…', false);
    try {
      var st = await trvGetStocks();
      var note = await trvGetPrices();
      var rows = [];
      Object.keys(st.j.stocks).forEach(function (cc) {
        if (!CTRY[cc]) return;
        var c = st.j.stocks[cc] || {};
        (c.stocks || []).forEach(function (it) {
          if (!it) return;
          rows.push({ c: cc, id: String(it.id != null ? it.id : ''), name: it.name || '', qty: Number(it.quantity != null ? it.quantity : it.qty) || 0, cost: Number(it.cost) || 0, upd: c.update || 0, next: it.nextRestock });
        });
      });
      trv.rows = rows; trv.stockAt = Date.now();
      shareSet('trv', { at: trv.stockAt, rows: rows });
      renderTrv();
      say('t-msg', rows.length + ' ürün alındı (' + st.src + '), ' + new Date().toLocaleTimeString(loc()) + '.' + (note ? ' ' + note : ''), !!note);
    } catch (e) { say('t-msg', errMsg(e), true); }
    trvBusy = false;
  }
  function trvCalc(r) {
    var price = trv.prices[r.id];
    if (price == null && r.name) price = trv.names[String(r.name).trim().toLowerCase()];
    var fee = trv.cfg.fee / 100, mult = trv.cfg.fly === 'auto' ? ((trv.auto && trv.auto.mult) || 1) : (Number(trv.cfg.fly) || 1);
    var o = { r: r, price: price, unit: null, trip: null, hour: null, mins: CTRY[r.c][1] * mult * 2 };
    if (price != null) {
      o.unit = price * (1 - fee) - r.cost;
      var q = Math.min(r.qty, capEff());
      if (trv.cfg.budget > 0 && r.cost > 0) q = Math.min(q, Math.floor(trv.cfg.budget / r.cost));
      o.q = q;
      o.trip = o.unit * q;
      o.hour = o.mins > 0 ? o.trip / (o.mins / 60) : 0;
    }
    return o;
  }
  function trvRows() {
    var list = trv.rows.map(trvCalc);
    var all = list.length;
    list = list.filter(function (o) {
      if (trv.cfg.country && o.r.c !== trv.cfg.country) return false;
      if (trv.cfg.instock && o.r.qty <= 0) return false;
      if (trv.cfg.budget > 0 && !(o.q > 0)) return false;
      if (trv.cfg.onlypos && !(o.unit != null && o.unit > 0)) return false;
      return true;
    });
    var key = trv.cfg.sort;
    list.sort(function (a, b) {
      var x, y;
      if (key === 'qty') { x = a.r.qty; y = b.r.qty; } else { x = a[key]; y = b[key]; }
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return y - x;
    });
    return { list: list, all: all };
  }
  function trvAgeTxt(upd) { return upd ? ago(upd * 1000) : ''; }
  function renderTrv() {
    var box = $('t-list');
    var res = trvRows(), all = trv.rows.map(trvCalc);
    var pos = all.filter(function (o) { return o.unit != null && o.unit > 0 && o.r.qty > 0 && (!(trv.cfg.budget > 0) || o.q > 0); });
    var best = pos.reduce(function (m, o) { return o.hour > (m ? m.hour : -1) ? o : m; }, null);
    $('t-n').textContent = trv.rows.length;
    $('t-pos').textContent = pos.length;
    $('t-best').textContent = best ? money(best.hour) : '-';
    box.hidden = !trv.rows.length;
    if (!trv.rows.length) { $('t-count').textContent = ''; return; }
    $('t-count').textContent = res.list.length + ' / ' + res.all + ' ürün gösteriliyor' + (trv.stockAt ? ', stok verisi ' + ago(trv.stockAt) + ' alındı' : '') + '.';
    box.innerHTML = res.list.slice(0, 150).map(function (o) {
      var r = o.r;
      var next = r.next ? (typeof r.next === 'number' ? 'restock ' + new Date(r.next * 1000).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }) : 'restock ' + r.next) : '';
      return '<div class="trow"><div class="t1"><span class="nm">' + esc(r.name || ('#' + r.id)) + '</span><span class="dim">' + esc(CTRY[r.c][0]) + '</span>' +
        (o.unit != null ? '<span class="chip ' + (o.unit > 0 ? 'ok' : 'warn') + '">' + (o.unit > 0 ? '+' : '') + money(o.unit) + ' / adet</span>' : '') + '</div>' +
        '<div class="t2 mono"><span>alış ' + money(r.cost) + '</span><span>' + (o.price != null ? 'Torn ' + money(o.price) : 'Torn değeri yok') + '</span>' +
        (o.unit != null ? '<span>uçuş ' + money(o.trip) + ' <span class="dim">× ' + o.q + '</span></span><span><b>' + money(o.hour) + '</b> / saat</span>' : '') + '</div>' +
        '<div class="t3">stok ' + r.qty + (trvAgeTxt(r.upd) ? ' · ' + trvAgeTxt(r.upd) + ' güncellendi' : '') + (next ? ' · ' + esc(next) : '') + '</div></div>';
    }).join('') || '<div class="frow dim">Süzgeçlere uyan ürün yok.</div>';
  }
  function renderBuys() {
    var box = $('t-buys');
    if (!box) return;
    var d = HOSTAPI && HOSTAPI.buysGet ? HOSTAPI.buysGet() : null;
    if (!d || !d.list.length) { box.hidden = true; return; }
    var fee = trv.cfg.fee / 100, now = Date.now();
    var sum = function (list) {
      var o = { n: 0, cost: 0, profit: 0, unk: 0 };
      list.forEach(function (b) {
        o.n += b.qty; o.cost += b.cost * b.qty;
        var p = trv.names[String(b.name || '').trim().toLowerCase()];
        if (p == null) o.unk += b.qty; else o.profit += (p * (1 - fee) - b.cost) * b.qty;
      });
      return o;
    };
    var line = function (label, o) {
      return '<div class="frow"><b>' + label + '</b> ' + o.n + ' ürün · maliyet ' + money(o.cost) + ' · tahmini kâr ' + money(o.profit) + (o.unk ? ' <span class="dim">(' + o.unk + ' ürünün piyasa fiyatı bilinmiyor)</span>' : '') + '</div>';
    };
    var trip = d.list.filter(function (b) { return b.trip === d.trip; }), day = d.list.filter(function (b) { return now - b.t < 86400000; });
    box.hidden = false;
    box.innerHTML = line('Bu uçuş', sum(trip)) + line('Son 24 saat', sum(day)) + '<div class="frow"><button type="button" class="btn" data-buys-clear="1">Alışveriş kaydını temizle</button></div>';
  }
  function enterTrv() {
    renderBuys();
    renderTrv();
    if (!trv.rows.length) trvLoad(false);
  }
  function bindTrv() {
    loadTrv();
    ['t-cap', 't-capauto', 't-budget', 't-fly', 't-fee', 't-country', 't-sort', 't-onlypos', 't-instock', 't-auto'].forEach(function (id) {
      $(id).addEventListener('change', function () { readTrv(); renderTrv(); });
    });
    $('t-load').addEventListener('click', function () { trvLoad(true); });
    $('t-buys').addEventListener('click', function (ev) { if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-buys-clear')) { if (HOSTAPI && HOSTAPI.buysClear) HOSTAPI.buysClear(); renderBuys(); } });
    $('t-wallet').addEventListener('click', async function () {
      if (!getKey()) { say('t-msg', 'Önce Torn API anahtarını kaydet (Ana ekran).', true); return; }
      try {
        var j = await apiGet('/user/money', {}), m = deepFind(j, 'money') || j, w = Number(m && m.wallet);
        if (!isFinite(w)) throw new Error('Cüzdan değeri gelmedi.');
        $('t-budget').value = String(Math.floor(w)); readTrv(); renderTrv();
        say('t-msg', 'Bütçe cüzdanından ayarlandı: ' + money(w) + '.', false);
      } catch (e) { say('t-msg', 'Cüzdan alınamadı: ' + errMsg(e), true); }
    });
    setInterval(function () { if (curView === 'trv' && trv.cfg.auto && !document.hidden && isOpen() && Date.now() - trv.stockAt > 55000 && pollOk('trv', 55000)) trvLoad(false); }, 15000);
  }

  /* ---------- dil / language ---------- */
  var LANG_LS = 'torn-lang-v1';
  var EN_DICT = {"Noel / yılbaşı teması (1 Aralık – 5 Ocak arası kendiliğinden açılır ve kapanır)": "Christmas / New Year theme (turns on and off by itself, Dec 1 – Jan 5)", "Christmas Town: itemleri, sandıkları ve NPC'leri vurgula": "Christmas Town: highlight items, chests and NPCs", "Faction'a yeni biri katılınca bildir (sohbette mavi satır)": "Notify when someone joins the faction (blue line in chat)", "Şehir haritasında yerdeki itemleri büyüt, adını ve değerini göster": "On the City map, enlarge items on the ground and show their name and value", "Oyuncu adının üzerine gelince mini profil kartı göster (bilgisayar)": "Show a mini profile card when hovering a player name (desktop)", "War raporunda kazanılan ödüllerin piyasa değerini göster": "Show the market value of the rewards on the ranked war report", "Eski savaş": "Older war", "Rakibi temizle": "Clear enemy", "Rakip factionu, üye listesini ve war skorunu temizler": "Clears the enemy faction, its member list and the war score", "Nasıl kullanılır": "How to use", "Bu dosya bir Torn-Helper yedeği gibi görünmüyor.": "This file does not look like a Torn-Helper backup.", "Dosya çok büyük.": "The file is too large.", "Dosya okunamadı.": "The file could not be read.", "Bireysel": "Personal", "Hedef listesi": "Target list", "Araçlar": "Tools", "Yedek:": "Backup:", "Üst çubuğa OyuncuBul düğmesi ekle (yeni, factionsız, aktif oyuncuları bulur ve mesaj hazırlar; Gönder'e sen basarsın)": "Add a Recruit button to the top bar (finds new, factionless, active players and prepares a message; you press Send)", "Şirket profillerinde iki çerçevenin arasında hangi yıldızda hangi özelliğin açıldığını göster": "On company profile pages, show which special unlocks at which star rating (between the two frames)", "Enerji dolu": "Energy full", "Üst çubuğa Sohbeti gizle / göster düğmesi ekle": "Add a Hide / Show chat button to the top bar", "Sohbet kutularının sol üst köşesine boyutlandırma tutamacı ekle (sürükleyerek büyüt/küçült, boyut hatırlanır)": "Add a resize handle to the top-left corner of chat boxes (drag to resize, size is remembered)", "Sohbette mesaj yazarken @ ile başlayan ismi bu sohbette görünen oyunculardan tamamla (Tab ile seç)": "While typing in chat, complete a name starting with @ from players seen in that chat (pick with Tab)", "Takas (Trade) sohbetinin başlığına bir sonraki mesaja kalan süreyi yaz": "Show the time left until the next message in the Trade chat header", "Takas mesaj aralığı (sn)": "Trade message interval (s)", "Sohbette oyuncu adının yanına saldır / mesaj / ödül bağlantıları ekle": "Add attack / message / bounty links next to player names in chat", "Sohbette aşağıdaki kelimeler geçen mesajları vurgula ve yeni gelince bildir": "Highlight chat messages containing the words below and notify when new", "Sohbet kelimeleri (virgülle ayır, boşsa adın)": "Chat words (comma separated, empty = your name)", "Sohbette görülen mesajlarda arama (üst çubukta SohbetAra; mesajlar sadece bu cihazda tutulur)": "Search messages seen in chat (ChatSearch in the top bar; messages are kept on this device only)", "Envanterde (Items sayfası) eşya adının yanına Item Market'teki en ucuz ilan fiyatını yaz (ekranda görünen her eşya için bir API isteği, 20 dk önbellek)": "Show the Item Market lowest listing price next to item names on the Items page (one API request per visible item, 20 min cache)", "Üst çubuğa Hızlı Market düğmesi ekle (Item Market eşya arama; eşya listesi için saatte bir API isteği)": "Add a Quick Market button to the top bar (Item Market item search; one API request an hour for the item list)", "Mülkler sayfasında değer/Happy yaz, oturduğun ve kirası bitmek üzere olan mülkü vurgula, kalan kira gününe göre filtre ekle": "On the properties page show value/happiness, highlight the property you live in and leases about to end, and add a lease-days filter", "Job/Company ipucuna iş puanını yaz (30 dk'da bir API isteği)": "Show job points in the Job/Company tooltip (one API request per 30 min)", "Mini profilde oyuncunun son aktif olma zamanını yaz (mini profili açınca bir API isteği)": "Show the player's last action in mini profiles (one API request when you open it)", "Ortak sunucu: Anahtarı kaydettikten sonra bir kez onay sorulur. Onaylarsan rakip teçhizatı verisi (rakibin Torn ID ve silahları, zırhı, seviyesi, zincir sayısı, saldırı sonucu ve respect) paylaşılır. API anahtarın ve kimliğin sunucuya gönderilmez. Veri silinene kadar saklanır ve aynı aracı kullananlarla paylaşılır.": "Shared server: you are asked once after saving the key. If you agree, opponent loadout data (opponent Torn ID, weapons, armour, level, chain count, attack result and respect) is shared. Your API key and identity are not sent to the server. Data is kept until deleted and shared with other users of this tool.", "Teçhizat kayıtları:": "Loadout records:", "JSON kopyala": "Copy JSON", "Temizle": "Clear", "Saldırı sayfasında rakibin son görülen teçhizatını göster (bu cihazda kaydedilir)": "Show the opponent's last seen loadout on the attack page (saved on this device)", "Ayarlarda ara…": "Search settings…", "Supply pack / kutu açma animasyonunu gizle ve kısalt": "Hide and shorten the supply pack / crate opening animation", "Yurtdışı mağazada ürünlerin altına piyasa değeri ve kâr yaz": "Show market value and profit under items in the abroad shop", "Hisse Buy/Sell kutusuna \"$ miktar\" alanı ekle (hisse adedini otomatik hesaplar)": "Add a \"$ amount\" field to stock Buy/Sell boxes (fills the share count automatically)", "Profilde Age (gün) altına yıl karşılığını yaz": "Show years under Age (days) on profiles", "Şirket çalışanları sayfasında listenin üstüne \"Hepsini eğit\" düğmesi ekle": "Add a \"Train all\" button above the list on the Company Employees page", "Sağlık kontrolü:": "Health check:", "Raporu kopyala": "Copy report", "Gym sayfasında her statın altına tahmini kazanç göster (son antrenmandan öğrenir)": "Show an estimated gain under each stat on the Gym page (learned from your last train)", "Duke görev sayfasında her görevin üstüne ne istendiğini gösteren özet kutusu ekle": "Add a summary box on top of each Duke mission showing what is asked", "Ana sayfada Battle Stats kutusunun altına modifier dahil (ilaç vb.) güncel stat penceresi ekle": "Add a panel under the Battle Stats box on the home page with current stats including modifiers (drugs and so on)", "Hazır profil:": "Preset profile:", "Sade": "Minimal", "Tam": "Full", "Geri al": "Undo", "Güncellemeyi kontrol et": "Check for updates", "Eşleşen ayar yok": "No matching setting", "Kenar çubuğuna NPC Loot ekle: Duke, Leslie, Jimmy, Fernando, Tiny, Scrooge için hastaneden çıkış süresi ve loot seviyesi (API)": "Add NPC Loot to the sidebar: time to hospital release and loot level for Duke, Leslie, Jimmy, Fernando, Tiny, Scrooge (API)", "Hapishanede BUST onay kutusunu otomatik \"Yes\" yap. Dikkat: yanlış tıklama tek tıkla 5 nerve harcatır. Bail (kefalet) onayına dokunmaz": "Automatically press Yes on the jail BUST confirmation. Careful: a mis-click costs 5 nerve in one tap. Does not touch the bail confirmation", "Borsa sayfasında her hissenin altına blok maliyeti, ödeme sıklığı ve günlük getiriyi yaz (yalnızca veri; API ile)": "On the stock market page, show block cost, payout frequency and daily return under every stock (data only; via API)", "Bildirimler": "Notifications", "Düğme göstergeleri": "Button indicators", "Bilgi satırları": "Info lines", "Gizle ve sadeleştir": "Hide and simplify", "Araçlar ve görünüm": "Tools and layout", "Profil ve saldırı": "Profile and attacks", "Suçlar, OC ve hapishane": "Crimes, OC and jail", "Merit ve ödüller": "Merits and awards", "Mağaza, mülk ve takas": "Shops, property and trades", "Gym, şirket ve eşyalar": "Gym, company and items", "Bildirimleri aç (ana anahtar). Aşağıda seçmediğin olay için bildirim gelmez (arka planda dakikada 2 istek)": "Turn notifications on (main switch). Events you leave unticked below will not notify (2 background requests per minute)", "Enerji dolunca bildir": "Notify when energy is full", "İlaç cooldown bitince bildir": "Notify when the drug cooldown ends", "Tıbbi (Medical) cooldown bitince bildir": "Notify when the medical cooldown ends", "Booster cooldown bitince bildir": "Notify when the booster cooldown ends", "Şirket Stock Shipments formuna otomatik sipariş ekle: hedef gün sayısına göre eksik stoğu hesaplayıp miktarları doldurur (depo kapasitesini aşmaz)": "Add auto-order to the company Stock Shipments form: calculates the missing stock for a target number of days and fills the quantities (never exceeds storage capacity)", "Faction crimes (OC) sayfasında her suçun altına slot başarı şanslarının ortalamasını ve en zayıf halkayı yaz": "On the faction crimes (OC) page, show each crime's average slot success chance and the weakest slot", "Kenar çubuğunda Merits satırının altına Merit Tracker ekle: tıklayınca merit durumunu gösteren açılır pencere (API)": "Add a Merit Tracker under the Merits row in the sidebar: click to open a popup with your merit status (API)", "Merit Tracker: bulunduğun sayfayla ilgili ödüllerin (uçuş, saldırı, gym, crimes...) ilerlemesini otomatik küçük pencerede göster": "Merit Tracker: automatically show progress of awards related to the current page (travel, attack, gym, crimes...) in a small popup", "Eşyalar sayfasında silahların bonus açıklamasını (Parry, Penetrate vb.) üstüne gelmeden, ürün adının altına yaz": "On the Items page, show weapon bonus descriptions (Parry, Penetrate, etc.) under the item name without hovering", "Profil sayfasında seninle bu oyuncu arasındaki saldırı geçmişini yaz (kaç kez, kazanç, son saldırı); veriler API'den bir kez çekilip tarayıcıda saklanır": "On the profile page, show the attack history between you and this player (count, wins, last attack); data is fetched from the API once and kept in this browser", "Hapishane sayfasına filtre ekle: seviye, kalan süre (saat) ve FF aralığına göre listeyi daralt": "Add a filter to the Jail page: narrow the list by level, remaining time (hours) and FF range", "Crimes sayfasında her seçeneğin altına kayıtlı denemelere göre ortalama $/nerve ve başarı oranını yaz (veri bu tarayıcıda kalıcı saklanır, suç başına sıfırlanabilir)": "On the Crimes page, show the average $/nerve and success rate under each option, based on logged attempts (data is kept in this browser and can be reset per crime)", "NPC mağazalarında (Super Store vb.) her ürünün altına Item Market'teki en ucuz ilan fiyatını ve tahmini kârı yaz (ürün başına bir istek)": "In NPC shops (Super Store etc.) show the cheapest Item Market listing price and estimated profit under each item (one request per item)", "Ana sayfada Networth satırının altına canlı networth ve \"i\" ile açılan döküm ekle (5 dakikada bir istek)": "Add a live networth row under Networth on the Home page, with a breakdown opened by the \"i\" icon (1 request every 5 minutes)", "Bounty sayfasına filtre ekle: en düşük ödül, seviye aralığı ve duruma göre (Okay, Hospital, Abroad vb.) gizle": "Add a filter to the Bounties page: minimum reward, level range and status (Okay, Hospital, Abroad, etc.)", "Kenar çubuğuna TCT (Torn sunucu saati) saatini yaz": "Show the TCT (Torn server time) clock in the sidebar", "Cooldown bitmeden önce de uyar:": "Also warn before a cooldown ends:", "Kapalı": "Off", "2 dk önce": "2 min before", "5 dk önce": "5 min before", "10 dk önce": "10 min before", "15 dk önce": "15 min before", "(yukarıdaki cooldown bildirimi açıkken çalışır)": "(works while the cooldown notification above is on)", "Item Locker: Item Market ürün ekleme sayfasında her ürüne kilit düğmesi koy, kilitli ürün listelenemez (Market Filler açıkken çalışır)": "Item Locker: add a lock button to each item on the Item Market add-listing page; locked items cannot be listed (works while Market Filler is on)", "Mülkü Rental Market'e koyarken en ucuz ilanın günlük fiyatını otomatik yaz, gün sayısı değişince toplamı güncelle": "When listing a property on the Rental Market, auto-fill the cheapest listing's daily price and update the total when the days change", "Profil sayfasına \"Stake out\" düğmesi ekle: oyuncu hastaneden çıkınca, Torn'a inince ya da durumu Okay olunca bildirim ver (30 saniyede bir istek)": "Add a \"Stake out\" button to profiles: alert when the player leaves hospital, lands in Torn or becomes Okay (1 request every 30 seconds)", "Kendi factionundan birinin profilinde Attack düğmesinin üstüne çarpı koy ve uyarı yaz": "Put a cross over the Attack button on profiles of your own faction members and show a warning", "Gym sayfasında uzman gymler (Balboas, Frontline, Gym 3000 vb.) için eksik stat hesabı ve seçim kutusu ekle": "Add a missing-stat calculator and gym picker for specialist gyms (Balboas, Frontline, Gym 3000, etc.) on the Gym page", "Trade sayfasında iki tarafın toplam değerini yaz (eşya piyasa değeri + para)": "Show the total value of both sides on the Trade page (item market value + cash)", "Seviye atlama (Level Upgrade) bağlantılarını gizle. Level Up sayfasına yine adresten gidebilirsin": "Hide Level Upgrade links. You can still reach the Level Up page by its address", "Genel": "General", "Düğme ve uyarılar": "Button and alerts", "Kenar çubuğu": "Sidebar", "Item Market ve Bazaar": "Item Market and Bazaar", "Diğer sayfalar": "Other pages", "Yedek": "Backup", "Item Market'te BUY'a bastıktan sonra çıkan onay kutusunu otomatik \"Yes\" yap. Dikkat: yanlış tıklama tek tıkla satın almaya dönüşür": "Automatically press \"Yes\" in the Item Market confirmation after you press BUY. Careful: a misclick becomes a one-click purchase", "Bu tutarın üstünde onayı bana bırak ($)": "Leave the confirmation to me above this amount ($)", "Bazaar'da satın alma panelinde adet × fiyat toplamını canlı göster": "Show the live quantity × price total in the Bazaar buy panel", "Bazaar'da her ürünün altına piyasa ortalamasını ve tahmini kârı yaz, ucuz olanları yeşil çerçeveyle boya (Ucuzluk eşiğini kullanır)": "Show the market average and estimated profit under each Bazaar item and outline cheap ones in green (uses the cheapness threshold)", "Trade sayfasında bitiş süresini saniyeli geri sayım ve bitiş saatiyle göster": "Show the trade expiry as a live countdown with the end time on the Trade page", "Sayfa başlığındaki \"Leave\" bağlantılarını gizle (Leave Faction, işten ayrıl vb.)": "Hide the \"Leave\" links in page headers (Leave Faction, quit job, etc.)", "Sayfa başlığındaki Tutorial düğmesini ve öğretici kutularını gizle": "Hide the Tutorial button and tutorial boxes in page headers", "Kenar çubuğuna hatırlatıcıları yaz: Nerve Refill ve Bank yatırımı (5 dakikada bir istek)": "Show reminders in the sidebar: Nerve Refill and Bank investment (1 request every 5 minutes)", "Kenar çubuğuna Ranked War sayacını yaz (2 dakikada bir istek, faction yetkisi gerekir)": "Show the Ranked War timer in the sidebar (1 request every 2 minutes, needs faction access)", "Kenar çubuğunda Gym satırındaki vurguyu gizle": "Hide the highlight on the Gym row in the sidebar", "Kenar çubuğunda Newspaper satırındaki vurguyu gizle": "Hide the highlight on the Newspaper row in the sidebar", "Kenar çubuğundaki Areas listesini daraltılabilir yap": "Make the sidebar Areas list collapsible", "Torn sayfasını sola yasla": "Align the Torn page to the left", "Kenar çubuğuna not kutusu ekle (notlar tüm sekmelerde ortak)": "Add a notes box to the sidebar (shared across tabs)", "Kenar çubuğuna kendi bağlantılarını ekleyebildiğin bir liste koy": "Add a list of your own links to the sidebar", "Kenar çubuğundaki durum ikonlarını gizle (cooldown süreleri kalır)": "Hide the status icons in the sidebar (cooldown times stay)", "Eşyalar sayfasında ilaçların etkisini ürün adının yanına yaz": "Show drug effects next to the item name on the Items page", "Kenar çubuğunda puanın yanına piyasa değerini yaz (5 dakikada bir istek)": "Show the market value next to points in the sidebar (1 request every 5 minutes)", "Kenar çubuğuna OC (organize suç) süresini yaz (2 dakikada bir istek)": "Show the Organized Crime timer in the sidebar (1 request every 2 minutes)", "Kenar çubuğuna virüs kodlama sayacını yaz (2 dakikada bir istek)": "Show the virus coding timer in the sidebar (1 request every 2 minutes)", "Item Market ilanlarında piyasa ortalamasından ucuz olanları yeşile boya": "Highlight Item Market listings cheaper than the market average in green", "Ucuzluk eşiği (%)": "Cheapness threshold (%)", "Kenar çubuğuna şirket bağımlılığını (Company Addiction) yaz (10 dakikada bir istek)": "Show Company Addiction in the sidebar (1 request every 10 minutes)", "Kenar çubuğunda bar'lara tıklayınca ilgili sayfaya git (Energy: Gym, Nerve: Alkol, Happy: Şeker, Life: Tıbbi eşyalar)": "Click the sidebar bars to open the matching page (Energy: Gym, Nerve: Alcohol, Happy: Candy, Life: Medical items)", "Kenar çubuğuna ilaç, tıbbi ve booster cooldown sürelerini yaz (30 sn'de bir istek)": "Show drug, medical and booster cooldown times in the sidebar (1 request every 30 s)", "Silah ve zırhta fiyat uyarısını göster (fiyat en ucuz ilana göre yazılır)": "Show the price warning for weapons and armor (price is set from the cheapest listing)", "Item Market'te her ürüne Doldur düğmesi ekle (fiyat ve adedi yazar, listeleme düğmesine basmaz)": "Add a Fill button to each item on the Item Market (writes price and quantity, never presses the list button)", "Altına in ($)": "Undercut by ($)", "Fiyat kaynağı": "Price source", "En ucuz ilan": "Cheapest listing", "Ortalama fiyat": "Average price", "Hepsi": "All", "Bir kısmını sakla": "Keep some", "Sabit adet": "Fixed amount", "Dokunma": "Do not touch", "Adet sayısı": "Quantity", "Alt sınır (% ortalama)": "Floor (% of average)", "Adet": "Amount", "Özel ses seç": "Pick custom sound", "Varsayılan sesi kullan": "Use default sound", "Cooldown bitince ve enerji dolunca bildirim göster (arka planda dakikada 2 istek)": "Notify when cooldowns end and energy is full (2 background requests per minute)", "Uyarılarda ses çal": "Play a sound on alerts", "Sayfa yenilenince paneli açık tut": "Keep the panel open after a page reload", "Bildirimi dene": "Test notification", "Yedek indir": "Download backup", "Yedekten yükle": "Restore from backup", "Chain bitmeden uyar": "Warn before the chain expires", "Chain uyarı süresi:": "Chain warning time:", "Rakip hastaneden çıkmadan uyar": "Warn before an enemy leaves hospital", "Hastane uyarı süresi:": "Hospital warning time:", "War skoru": "War score", "Bitti": "Finished", "Devam ediyor": "In progress", "Biz": "Us", "Rakip": "Enemy", "Henüz stat yok. Torn'dan çek ya da toplamı elle yaz.": "No stats yet. Fetch them from Torn or type the total by hand.", "Bu uçuş": "This flight", "Son 24 saat": "Last 24 hours", "Alışveriş kaydını temizle": "Clear purchase log", "Bilgi": "Info", "Ayarlar": "Settings", "Faction üyene saldırılıp hastaneye düşerse, saldıran avlanabilir durumdaysa düğmenin altında Retal göster (arka planda dakikada 2 istek)": "If a faction member is attacked and hospitalized, show Retal under the button when the attacker is huntable (2 background requests per minute)", "Retal yoklama aralığı:": "Retal check interval:", "Kapasiteyi uçuş sayfasından oku": "Read capacity from the travel page", "sayfadan: ": "from page: ", " · sayfadan": " · from page", "Toplanan tatlı": "Treats collected", "Bugün (kontrolden beri)": "Today (since first check)", "Sepet": "Basket", "Tatlı": "Treats", "Halloween sürerken enerji 25 ve üstü olunca düğmenin yanında Saldır göster (arka planda dakikada 1 istek)": "While Halloween is on, show an Attack button next to the open button when energy is 25 or more (1 request per minute in the background)", "Sırada saldırılabilir hedef yok.": "No attackable target in the queue.", "Uygun hedef bulunamadı.": "No suitable target found.", "Saldır": "Attack", "Bütçe (boş = sınırsız)": "Budget (empty = unlimited)", "Cüzdanımı al": "Use my wallet", "Bütçe cüzdanından ayarlandı:": "Budget set from your wallet:", "Cüzdan alınamadı: ": "Could not read your wallet: ", "Cüzdan değeri gelmedi.": "No wallet value returned.", " · bütçe ": " · budget ", "ör. 50m": "e.g. 50m", "İlaç": "Drug", "Tıbbi": "Medical", "Dar": "Narrow", "Bağlı": "Connected", "Anahtar yok": "No key", "Hazır": "Ready", "Kuyruk": "Queue", "Kayıtlı. Değiştirmek için yapıştır": "Saved. Paste to replace", "Boşsa yukarıdaki kullanılır": "Uses the key above if empty", "API anahtarını kaydedince enerji ve cooldown durumun burada görünür.": "Your energy and cooldowns will show here once you save an API key.", "Durum alınıyor…": "Loading status…", "Enerji dolunca düğmede nokta göster (arka planda dakikada 1 istek)": "Show a dot on the button when energy is full (1 request per minute in the background)", "Köşe değiştir": "Change corner", "Düğmeyi sürükleyerek taşıyabilirsin": "Drag the button to move it", "Genişliği ayarlamak için sürükle": "Drag to resize the width", "Oto (sayfadan)": "Auto (page)", "(Ana ekran)": "(Home screen)", "Uçuş önerileri": "Flight tips", "Tüm fiyatlar": "All prices", "Uçuş sayfasında önerileri otomatik aç": "Open flight tips automatically on the travel page", "Veriler çekiliyor, birkaç saniye…": "Fetching data, a few seconds…", "Kârlı ürün bulunamadı. Torn API anahtarını kaydet ya da süzgeçleri gevşet.": "No profitable item found. Save your Torn API key or loosen the filters.", "Kapasite ": "Capacity ", "Kâr/saat": "Profit/hour", "Kâr/uçuş": "Profit/flight", "Hata bildir": "Report a bug", "Raporu kopyala": "Copy report", "Rapor kopyalandı. Geliştiriciye gönder.": "Report copied. Send it to the developer.", "Rapor kopyalanamadı.": "Could not copy the report.", "Sürüm ": "Version ", ". Satırlar mevcut listeye eklenir.": ". Lines are added to the existing list.", "seçili": "selected", "1234567 Ad": "1234567 Name", "ID veya link": "ID or link", "14+ gündür aktif olmayanlar": "Inactive for 14+ days", "API anahtarlarını da dahil et (yedeği kimseyle paylaşma)": "Include API keys too (never share the backup)", "API anahtarı": "API key", "API çalışmazsa elle yapıştır": "Paste manually if the API doesn't work", "Ad [1234567]": "Name [1234567]", "7654321 Başka Ad": "7654321 Other Name", "Adet": "Qty", "Adet başına kâr": "Profit per unit", "Airstrip (yaklaşık -30%)": "Airstrip (about -30%)", "Anahtar yalnızca bu tarayıcıda saklanır ve sadece api.torn.com'a gönderilir. FF değerleri ffscouter.com'dan gelir. Bunun için orada kayıtlı olman gerekir ve anahtarın o siteye de gönderilir. Torn'da": "The key is stored only in this browser and sent only to api.torn.com. FF values come from ffscouter.com; you must be registered there and your key is sent to that site too. In Torn, go to", "Ara": "Search", "Ayarlar": "Settings", "Ayarlar → API Key": "Settings → API Key", "Aynı hedefe ara (dk)": "Gap per target (min)", "Aynı hedefe ara (sn)": "Gap per target (sec)", "Bitti": "Done", "Boşsa yukarıdaki anahtar kullanılır": "If empty, the key above is used", "Bugünkü saldırı sayılarını sıfırlar ve mug korumasındaki hedeflerin korumasını kaldırır. Toplam saldırı kayıtların silinmez.": "Resets today's attack counts and removes protection from mug-protected targets. Your total attack records are kept.", "Bugünü sıfırla": "Reset today", "Business (yaklaşık -70%)": "Business (about -70%)", "Cooldown ve barlar": "Cooldowns and bars", "%40 (5+ tatlı)": "40% (5+ treats)", "%45 (15+ tatlı)": "45% (15+ treats)", "%50 (40+ tatlı)": "50% (40+ treats)", "%55 (90+ tatlı)": "55% (90+ treats)", "%60 (190+ tatlı)": "60% (190+ treats)", "%65 (440+ tatlı)": "65% (440+ treats)", "%70 (940+ tatlı)": "70% (940+ treats)", "%75 (1.940+ tatlı)": "75% (1,940+ treats)", "%80 (4.440+ tatlı)": "80% (4,440+ treats)", "%35 (0+ tatlı)": "35% (0+ treats)", "Daha önce bulunan oyuncuların kaydını siler": "Clears the record of players found before", "Daha önce bulunanları gösterme": "Hide players found before", "Dosya olarak indir": "Download as file", "Durumları yenile": "Refresh statuses", "Durumu otomatik kontrol et": "Check status automatically", "Ek bonus %": "Extra bonus %", "Ekle": "Add", "Elle ekle": "Add manually", "En çok saldırılan": "Most attacked", "Excel'e kopyala ve yedekle": "Copy to Excel and back up", "FF Scouter anahtarı (isteğe bağlı)": "FF Scouter key (optional)", "FF Scouter hesabındaki statlarına göre her oyuncu için bir Fair Fight (FF) değeri hesaplar. FF ne kadar düşükse hedef senin için o kadar kolaydır (2 ve altı kolay, 3.5 ve altı orta). Beğendiklerini tek dokunuşla listene ekle. \"Networth'leri de getir\" açıksa her aday için ayrıca Torn'a sorulur ve 50 aday için yaklaşık yarım dakika sürer. Sonuçlar networth'e göre sıralanır. \"Min networth\" doluysa altındakiler elenir. Daha önce bulunan oyuncular bir daha gösterilmez. İlk 50 sonuç tükenirse sayfa aramayı seviye ve FF aralıklarına bölerek yeni oyuncu arar. Eklediğin oyuncuların adı \"Durumları yenile\" ile gelir.": "Calculates a Fair Fight (FF) value for each player based on the stats on your FF Scouter account. The lower the FF, the easier the target is for you (2 or below is easy, 3.5 or below is medium). Add the ones you like with one tap. If \"Fetch networths too\" is on, Torn is queried for each candidate, which takes about half a minute for 50 candidates. Results are sorted by networth. If \"Min networth\" is set, lower ones are dropped. Players found before are not shown again. When the first 50 results run out, the search is split into level and FF ranges to find new players. Names of added players are filled in with \"Refresh statuses\".", "FF değerleri için FF Scouter anahtarı da gerekir. Yoksa liste FF olmadan gelir.": "You also need an FF Scouter key for FF values. Without it, the list comes without FF.", "FF değerlerini çek": "Fetch FF values", "FF düşük önce (daha kolay)": "Lowest FF first (easier)", "FF yüksek önce (daha çok respect)": "Highest FF first (more respect)", "Faction ID (boşsa kendin)": "Faction ID (yours if empty)", "Faction ID veya profil linki": "Faction ID or profile link", "Faction ID'si, faction profil sayfasının adresinde ID= ile başlayan sayıdır. Üye listesi tek istekle gelir, bu yüzden durumlar sık yenilenebilir. Saldırı sayacı yalnızca bu sayfadan basılan Saldır düğmelerini sayar.": "The faction ID is the number after ID= in the faction profile page address. The member list comes in a single request, so statuses can refresh often. The attack counter only counts Attack buttons pressed from this page.", "Faction kontrol sayfası": "Faction controls page", "Faction yönetimi": "Faction management", "Faction üyeleri": "Faction members", "Fair Fight (yüksek önce)": "Fair Fight (highest first)", "Görülenleri sıfırla (0)": "Reset seen (0)", "Görünenlerin hepsini seç": "Select all visible", "Halloween / Mug modu": "Halloween / Mug mode", "Halloween sayacı": "Halloween counter", "Hastaneden çıkışı yakın önce": "Leaving hospital soonest first", "Havuz (ücreti hesaplat)": "Pool (to calculate fee)", "Havuz hedefi": "Pool target", "Havuzdan ücreti hesapla": "Calculate fee from pool", "Havuzu doldur": "Fill the pool", "Hedef Listesi": "Target List", "Hedef ekle": "Add target", "Hedef listesi, ayarlar, savaş ve payout kayıtları tek bir metin olarak kaydedilir. Başka bir tarayıcıya ya da cihaza taşıyabilirsin.": "Your target list, settings, war and payout records are saved as one block of text. You can move it to another browser or device.", "Hedef listesi, sıra modu, tatlı sayacı, mug takibi, kolay hedef bulucu ve networth etiketleri.": "Target list, queue mode, treat counter, mug tracking, easy target finder and networth labels.", "Hedefleri bul": "Find targets", "Hedeflerimi çek": "Fetch my targets", "Henüz üye yok. Vuruşları çek ya da elle yapıştır.": "No members yet. Fetch the hits or paste them manually.", "Hepsi": "All", "Hepsini ekle": "Add all", "Her saldırı aynı tatlı şansını taşır, hedefin kim olduğu fark etmez. Şans sepet seviyene göre otomatik hesaplanır: Spooky'de %35, her seviyede %5 artar, Nightmarish'te %80 olur. Korkunç giysi ve silahın şansı ne kadar artırdığını wiki vermiyor. Bunu biliyorsan \"Ek bonus\" kutusuna yaz. Çarpan yükseltmeleri de gerçek sayıyı değiştirdiği için beklenen tatlı kaba bir tahmindir. Sayaç yalnızca bu sayfadan basılan Saldır düğmelerini sayar.": "Every attack carries the same treat chance, no matter who the target is. The chance is calculated automatically from your basket level: 35% at Spooky, +5% per level, 80% at Nightmarish. The wiki doesn't say how much the scary outfit and weapon add. If you know, enter it in the \"Extra bonus\" box. Multiplier upgrades also change the real number, so the expected treats are a rough estimate. The counter only counts Attack buttons pressed from this page.", "Her satıra bir hedef yaz. Listede olan ID'ler tekrar eklenmez.": "Write one target per line. IDs already in the list are not added again.", "Her satıra bir üye:": "One member per line:", "Hesap ayarları": "Calculation settings", "ID İsim vuruş": "ID Name hits", "ID'ye göre": "By ID", "Kaydet ve bağlan": "Save and connect", "Kayıtlı anahtarı sil": "Delete saved key", "Kendi faction'ın listesi gelir. Anahtarında Faction erişimi açık olmalı. Son aktiflik zamanı Torn'un verdiği \"last action\" değeridir.": "Your own faction's list is shown. Your key needs Faction access. Last activity is Torn's \"last action\" value.", "Kişisel durum": "Personal status", "Klavye: Enter saldırır, S atlar": "Keyboard: Enter attacks, S skips", "Kolay hedef bul": "Find easy targets", "Kolay-orta: FF 2.5'a kadar": "Easy-medium: up to FF 2.5", "Kolay: FF 2.0'a kadar": "Easy: up to FF 2.0", "Kolaylık (kolay önce)": "Ease (easiest first)", "Kopyala": "Copy", "Kâr / saat": "Profit / hour", "Kâr / uçuş": "Profit / flight", "Limited Access anahtarını yapıştır": "Paste your Limited Access key", "Liste araçları": "List tools", "Listen boş": "Your list is empty", "Listeye ekle": "Add to list", "Listeyi temizle": "Clear list", "Maks FF": "Max FF", "Maks seviye": "Max level", "Metin sekmeyle ayrılmış sütunlar içerir. Kopyalayıp Excel veya Google Sheets'te A1 hücresine yapıştırabilirsin. Aynı metni \"Toplu ekle\" bölümüne yapıştırarak listeyi geri yükleyebilirsin.": "The text contains tab-separated columns. Copy it and paste into cell A1 in Excel or Google Sheets. You can restore the list by pasting the same text into the \"Bulk add\" section.", "Min FF": "Min FF", "Min networth": "Min networth", "Min seviye": "Min level", "Min. vuruş": "Min. hits", "Mug modu": "Mug mode", "Mug tavanı = networth × %5. Mug, hedefin cebindeki nakdin yaklaşık %5'ini (en fazla %10) alır. Networth ise banka, hisse, eşya ve mülkü de içerir, o yüzden gerçek kazanç çoğu zaman tavandan çok daha düşük olur.": "Mug ceiling = networth × 5%. A mug takes about 5% (at most 10%) of the cash in the target's pocket. Networth also includes bank, stocks, items and property, so the real gain is usually far below the ceiling.", "Networth (yüksek önce)": "Networth (highest first)", "Networth çek": "Fetch networth", "Networth'leri de getir (yavaş)": "Fetch networths too (slow)", "Not": "Note", "OC takibi": "OC tracking", "OC'leri çek": "Fetch OCs", "Organized crime takibi": "Organized crime tracking", "Orta: FF 3.5'a kadar": "Medium: up to FF 3.5", "Otomatik yenile (20 sn)": "Auto refresh (20 s)", "Otomatik yenile (30 sn)": "Auto refresh (30 s)", "Otomatik yenile (60 sn)": "Auto refresh (60 s)", "Oyuncu ID": "Player ID", "Oyunda sayfa dışı yaptığın bir saldırıyı ekle": "Add an attack you made outside this page", "Pasif sayılsın (gün)": "Count as inactive (days)", "Pasifleri kopyala": "Copy inactive", "Rakip faction": "Enemy faction", "Rakip faction yüklenmedi": "Enemy faction not loaded", "Rakip faction üyelerini çeker, hastane süresini canlı izler, FF'ye göre sıralar ve sıradaki hedefi verir.": "Fetches enemy faction members, tracks hospital time live, sorts by FF and gives you the next target.", "Ranked War modu": "Ranked War mode", "Sadece Okay olanlar": "Only Okay", "Sadece factionsızlar": "Only factionless", "Sadece kolaylar": "Only easy", "Sadece kârlılar": "Only profitable", "Sadece saldırılabilir": "Only attackable", "Sadece stokta olanlar": "Only in stock", "Saldırı sırası": "Attack queue", "Satırlardaki yüzde, rakibin tahmini toplam statının seninkine oranıdır ve bilgi içindir. Zorluk etiketi FF Scouter'ın Fair Fight değerine göre verilir. Rakip statları tahmindir, kendi statların Torn'dan gelen gerçek değerlerdir.": "The percentage on each row is the opponent's estimated total stats relative to yours and is for information only. The difficulty label comes from FF Scouter's Fair Fight value. Opponent stats are estimates; your own stats are real values from Torn.", "Satış kesintisi %": "Sales fee %", "Savaş sayacı": "War counter", "Sayacı sıfırla": "Reset counter", "Senin statların": "Your stats", "Sepet seviyesi": "Basket level", "Seviye (yüksek önce)": "Level (highest first)", "Seviyeye göre": "By level", "Seçilenleri sil": "Delete selected", "Seçimi temizle": "Clear selection", "Son eklenen önce": "Newest first", "Son kaydı geri al": "Undo last entry", "Sonraki açılışta son kullandığım modla başla": "Start with the last mode I used next time", "Standart": "Standard", "Statlarımı çek": "Fetch my stats", "Stok": "Stock", "Stok ve alış fiyatları herkese açık topluluk servislerinden (Prombot, yedek olarak YATA) gelir. Torn tarafındaki değer, Torn'un verdiği ortalama piyasa değeridir. Pazardaki gerçek en ucuz ilan farklı olabilir. Uçuş türü seyahat sayfasından otomatik okunur, seçilmediyse standart süre kullanılır. Kapasiteyi kendin gir.": "Stock and purchase prices come from public community services (Prombot, with YATA as backup). The Torn-side value is Torn's average market value. The cheapest real listing on the market may differ. The flight type is read from the travel page automatically; standard times are used until then. Enter your own capacity.", "Süzgeçler": "Filters", "Süzgeçlere uyan yeni oyuncuları tarar ve doğrudan listene ekler": "Scans for new players matching the filters and adds them straight to your list", "Sıra modu": "Queue mode", "Sıra, aşağıdaki \"Sıralama\" seçimine göre dizilir. \"Sadece kolaylar\" ve \"Min networth\" süzgeçleri sıraya da uygulanır. Mug modunda networth'ü yüksek olanlar öne alınır ve 12 saat içinde mug ettiklerin atlanır.": "The queue follows the \"Sort\" choice below. The \"Only easy\" and \"Min networth\" filters also apply to the queue. In mug mode, high-networth targets come first and anyone you mugged in the last 12 hours is skipped.", "Sıradaki hedef": "Next target", "Sıradaki hedefe saldır": "Attack next target", "Sıralama": "Sort", "Taşıma kapasitesi": "Carry capacity", "Toplam stat (elle)": "Total stats (manual)", "Toplanan ve planlanan crime'lar, slotlardaki üyeler ve hiçbir crime'da olmayan üyeler. Ödül oranlarını Torn kendisi dağıtır, burada gösterilmez.": "Recruiting and planned crimes, the members in each slot, and members who are in no crime. Torn distributes the reward shares itself, so they are not shown here.", "Toplu ekle": "Bulk add", "Toplu seç": "Bulk select", "Torn bağlantısı": "Torn connection", "Torn'un verdiği yanıt (hata ayıklama)": "Torn's response (debug)", "Tüm veriyi yedekle": "Back up all data", "Uygula": "Apply", "Uçuş türü": "Flight type", "Verileri çek": "Fetch data", "Vuruş başı ücret": "Fee per hit", "Vuruşları çek": "Fetch hits", "WLT (yaklaşık -50%)": "WLT (about -50%)", "War ID / rapor ID": "War ID / report ID", "War vuruşları": "War hits", "War vuruşlarına göre payout hesapla, ödenenleri işaretle, her üye için ödeme sayfasını aç.": "Calculate payouts from war hits, mark who has been paid, and open the payment page for each member.", "Yalnızca kendi hesabın. Herkes kendi anahtarıyla kendi durumunu görür.": "Your own account only. Everyone sees their own status with their own key.", "Yedek": "Backup", "Yedek metni burada görünür. Geri yüklemek için buraya yapıştır ya da dosya seç.": "The backup text appears here. To restore, paste it here or choose a file.", "Yedek oluştur": "Create backup", "Yedeği geri yükle": "Restore backup", "Yeni, ilk sürüm": "New, first version", "Yenile": "Refresh", "Yukarıdaki \"Hedeflerimi çek\" düğmesi Torn'daki hedef listeni buraya getirir. API anahtarını kaydetmen yeterli.": "The \"Fetch my targets\" button above brings your Torn target list here. Just save your API key.", "Yukarıya rakip faction'ın ID'sini yazıp \"Üyeleri çek\"e bas. Torn API anahtarını aşağıdaki bölümden kaydetmen gerekir.": "Enter the enemy faction's ID above and press \"Fetch members\". You need to save your Torn API key in the section below.", "Yurtdışı fiyatları": "Abroad prices", "Yurtdışı mağaza stoklarını Torn piyasa değeriyle karşılaştırır, uçuş başına ve saat başına kârı hesaplar.": "Compares abroad shop stock with the Torn market value and calculates profit per flight and per hour.", "Zor: FF 4.5'a kadar": "Hard: up to FF 4.5", "Zorluk sınırı": "Difficulty limit", "boş": "empty", "bugün saldırılan": "attacked today", "en iyi kâr/saat": "best profit/hour", "hastanede": "in hospital", "hedef": "targets", "isim, ID veya not": "name, ID or note", "isteğe bağlı": "optional", "kalan ödeme": "remaining payout", "kârlı": "profitable", "otomatik": "automatic", "saldırıya hazır": "ready to attack", "sayfasından Limited Access seviyesinde bir anahtar oluştur.": "and create a key with Limited Access level.", "toplam vuruş": "total hits", "ve profil linkleri çalışır.": "and profile links work.", "ya da": "or", "Çarpan": "Multiplier", "Ödeme ayarları": "Payment settings", "Ödeme listesini kopyala": "Copy payment list", "Ödemeyi Torn kendi içinde yapar: \"Ödeme sayfası\" üyenin profilini açar, tutar yanında hazır durur ve \"Tutarı kopyala\" ile panoya alırsın. Bu araç para göndermez, yalnızca hesabı ve ödendi işaretini tutar.": "Payments are made inside Torn: \"Payment page\" opens the member's profile, the amount stays ready next to it and you copy it with \"Copy amount\". This tool does not send money; it only keeps the calculation and the paid mark.", "Ödendileri sıfırla": "Reset paid marks", "Özet": "Summary", "Ülke": "Country", "Üyeler": "Members", "Üyeleri çek": "Fetch members", "ör. 12345": "e.g. 12345", "ör. 250k": "e.g. 250k", "ör. 500m": "e.g. 500m", "ör. 850m veya 1.2b": "e.g. 850m or 1.2b", "ör. savunması zayıf, gece aktif": "e.g. weak defense, active at night", "ürün": "items", "üye": "members", "İsim": "Name", "İsim vuruş": "Name hits", "İsme göre": "By name", "İstersen ID'leri elle ya da aşağıdaki \"Toplu ekle\" bölümünden yapıştırabilirsin.": "You can also add IDs by hand or paste them in the \"Bulk add\" section below.", "İçe aktar": "Import", "← Modlar": "← Modes", " (FF Scouter: 2 ve altı kolay, 3.5 üstü zor).": " (FF Scouter: 2 or below is easy, above 3.5 is hard).", " / adet": " / unit", " Adı eksik olanlar için Durumları yenile düğmesini kullan.": " For missing names, use the Refresh statuses button.", " Arama istek sınırına ulaştı, durdu.": " Search hit the request limit and stopped.", " Arama yarıda kesildi: ": " Search was cut short: ", " Beş dakika sonra yeniden denenecek.": " Will retry in five minutes.", " En yakın hastane ya da hapis çıkışı: ": " Nearest hospital or jail release: ", " En yakın çıkış: ": " Nearest release: ", " FF Scouter bu süzgeçlerde daha fazla yeni oyuncu vermedi.": " FF Scouter gave no more new players with these filters.", " Rakibin tahmini statı seninkinin yaklaşık %": " The opponent's estimated stats are about ", " Tahmin kesin değildir.": " The estimate is not exact.", " aday tarandı, ": " candidates scanned, ", " aday tarandı": " candidates scanned", " adayın FF değeri yok.": " candidates have no FF value.", " adayın networth değeri alınamadı.": " candidates' networth could not be fetched.", " alındı)": ")", " alındı": " fetched", " bölüm alınamadı: ": " sections could not be fetched: ", " crime alındı, ": " crimes fetched, ", " enerji harcar. Son güncelleme: ": " energy. Last update: ", " gün ve üstü).": " days or more).", " güncellendi": " updated", " hedef alındı.)": " targets fetched.)", " hedef alındı: ": " targets fetched: ", " hedef için FF değeri alındı.": " targets' FF values fetched.", " hedef sırada.": " targets in the queue.", " hedefin networth değeri alındı.": " targets' networth fetched.", " kayıt geri yüklendi, sayfa yenileniyor…": " records restored, reloading the page…", " kopyalandı.": " copied.", " mug koruması kalktı": " mug protections removed", " önce aktifti": " ago was active", " saldırı": " attacks", " satır eklendi.": " lines added.", " satır okunamadı": " lines could not be read", " tanesi daha önce görüldüğü için atlandı. \"Görülenleri sıfırla\" düğmesini kullan ya da seviye ve FF ayarlarını gevşet.": " were skipped because they were seen before. Use the \"Reset seen\" button or loosen the level and FF settings.", " tanesi daha önce görüldüğü için atlandı": " were skipped because they were seen before", " tanesi güncellendi": " were updated", " tanesi networth şartına uyuyor": " match the networth requirement", " tanesi zaten vardı": " were already there", " zaten listede, eksik bilgiler tamamlandı.": " already in the list, missing info filled in.", " · Mug modu açık, bu saldırı mug olarak işaretlenir": " · Mug mode is on, this attack will be marked as a mug", " · hazır: ": " · ready: ", " · tavan ~": " · ceiling ~", " ürün alındı (": " items fetched (", " ürün gösteriliyor": " items shown", " üye alındı, son güncelleme ": " members fetched, last update ", " üye alındı.": " members fetched.", " üye gösteriliyor": " members shown", ". Anahtarın ffscouter.com sitesinde kayıtlı olduğundan emin ol.": ". Make sure your key is registered on ffscouter.com.", ". Mug nakdin yaklaşık yüzde 5 kadarını alır. Networth nakitten fazlasını içerdiği için bu bir tavandır, gerçek kazanç genelde çok daha düşüktür.": ". A mug takes about 5% of cash. Networth includes more than cash, so this is a ceiling; the real gain is usually much lower.", ". Stat değeri bir tahmindir.": ". The stat value is an estimate.", ". Tarayıcı bu sitelere istek atmayı engelliyor olabilir, Tampermonkey sürümünde bu sorun olmaz.": ". The browser may be blocking requests to these sites; this doesn't happen in the Tampermonkey version.", "Mug koruması %": "Mug protection %", "Sıfırlamadan beri": "Since reset", "Sırada: ": "Next: ", "Bugün saldırı": "Attacks today", "Bugün tahmini tatlı": "Estimated treats today", "Kaynak": "Source", "Son 1 saat": "Last hour", "Tatlı şansı": "Treat chance", "Hiçbir crime'da olmayan üyeler (": "Members in no crime (", "Atla": "Skip", "Vazgeç": "Cancel", "Düzenle": "Edit", "Mug ettim": "I mugged", "Tutarı kopyala": "Copy amount", "Kaydet": "Save", "Barlar": "Bars", "Para": "Money", "Seyahat": "Travel", "Herkes bir crime'da.": "Everyone is in a crime.", "Süzgeçlere uyan ürün yok.": "No items match the filters.", "Eşleşen hedef yok": "No matching targets", "Süzgeçlere uyan üye yok": "No members match the filters", "Henüz veri yok. \"Yenile\"ye bas.": "No data yet. Press \"Refresh\".", "Veri geldi ama tanınan bir alan yok. Hata ayıklama kutusuna bakıp bana gönder.": "Data arrived but no known field was found. Check the debug box and send it to the developer.", "Listede": "In list", "Okay": "Okay", "BOŞ": "EMPTY", "Bugün": "Today", "Hariç": "Excluded", "Yeni": "New", "dolmasına ": "until full: ", "varışa ": "arrives in ", "yolculuk yok": "not travelling", "stok ": "stock ", "alış ": "buy ", "uçuş ": "flight ", "Son aktif: ": "Last active: ", " Ödendi": " Paid", "API anahtarı geçersiz. Anahtarı kontrol et.": "API key is invalid. Check the key.", "Adaylar alınamadı.": "Candidates could not be fetched.", "Alınamadı.": "Could not be fetched.", "Anahtar 16 harf ve rakamdan oluşur. Boşluk veya fazladan karakter olmasın.": "The key is 16 letters and digits. No spaces or extra characters.", "Anahtar bu tarayıcıdan silindi.": "The key was deleted from this browser.", "Anahtar harf ve rakamdan oluşur. Boşluk veya fazladan karakter olmasın.": "The key consists of letters and digits. No spaces or extra characters.", "Anahtar kayıtlı. Değiştirmek için yenisini yapıştır": "Key saved. Paste a new one to change it", "Arama yarıda kesildi.": "Search was cut short.", "Bağlantı kurulamadı.": "Could not connect.", "Beklenmeyen yanıt": "Unexpected response", "Bir saldırı ": "An attack ", "Birleşik Krallık": "United Kingdom", "Bu anahtarın erişim seviyesi yetmiyor. Limited Access seviyesinde yeni bir anahtar oluştur.": "This key's access level is not enough. Create a new key with Limited Access level.", "Bu araca ait bir yedek değil.": "This is not a backup of this tool.", "Bu geçerli bir yedek değil.": "This is not a valid backup.", "Bu tarayıcı kayıt tutmuyor. Sayfayı kapatınca liste silinir. \"Excel'e kopyala ve yedekle\" bölümünden yedek al.": "This browser doesn't keep data. The list is lost when you close the page. Make a backup from the \"Copy to Excel and back up\" section.", "Cayman Adaları": "Cayman Islands", "Crime listesi bulunamadı. Hata ayıklama kutusundaki yanıtı bana gönder.": "Crime list not found. Send the response in the debug box to the developer.", "Cüzdan": "Wallet", "Durum henüz kontrol edilmedi": "Status not checked yet", "Durum ": "Status ", " kontrol edildi": " checked", "Emin misin? Sil": "Are you sure? Delete", "Emin misin? Sıfırla": "Are you sure? Reset", "Emin misin? Temizle": "Are you sure? Clear", "Emin misin? ": "Are you sure? ", " hedefi sil": " targets: delete", "Enerji Torn dan alınıyor.": "Fetching energy from Torn.", "Enerji alınamadı": "Could not fetch energy", "Eşya fiyatları bulunamadı.": "Item prices not found.", "FF Scouter anahtarı kaydedildi.": "FF Scouter key saved.", "FF Scouter anahtarı yok, FF gösterilmiyor.": "No FF Scouter key, FF is not shown.", "FF Scouter beklenmedik bir yanıt verdi. Anahtarın ffscouter.com sitesinde kayıtlı olmalı.": "FF Scouter gave an unexpected response. Your key must be registered on ffscouter.com.", "FF Scouter bu filtrelerle aday bulamadı. Seviye aralığını genişlet.": "FF Scouter found no candidates with these filters. Widen the level range.", "FF Scouter bu hedefler için tahmin vermedi.": "FF Scouter gave no estimate for these targets.", "FF Scouter değerleri alınıyor…": "Fetching FF Scouter values…", "FF Scouter okunabilir bir yanıt vermedi (HTTP ": "FF Scouter gave no readable response (HTTP ", "FF Scouter servisine bağlanılamadı. İnternetini kontrol et. Sorun sürerse tarayıcı bu sayfanın ffscouter.com adresine istek atmasını engelliyor olabilir.": "Could not connect to FF Scouter. Check your internet. If this continues, the browser may be blocking this page from requesting ffscouter.com.", "FF Scouter çok sık istek geldiğini söylüyor. Bir dakika bekle.": "FF Scouter says there are too many requests. Wait a minute.", "FF Scouter çok sık istek geldiğini söylüyor.": "FF Scouter says there are too many requests.", "FF Scouter'a bağlanılamadı. İnternetini kontrol et. Sorun sürerse tarayıcı bu sayfanın ffscouter.com'a istek atmasını engelliyor olabilir.": "Could not connect to FF Scouter. Check your internet. If this continues, the browser may be blocking this page from requesting ffscouter.com.", "FF alınamadı: ": "FF could not be fetched: ", "FF anahtarı kayıtlı": "FF key saved", "FF değerleri alınamadı.": "FF values could not be fetched.", "Geçerli bir faction ID si yaz. Profil linkini de yapıştırabilirsin.": "Enter a valid faction ID. You can also paste a profile link.", "Geçerli bir oyuncu ID'si yaz. Profil linkini de yapıştırabilirsin.": "Enter a valid player ID. You can also paste a profile link.", "Görülen oyuncu kaydı sıfırlandı. Listendeki hedefler yine de tekrar gösterilmez.": "The seen-player record was reset. Targets already in your list still won't be shown again.", "Görülenleri sıfırla (": "Reset seen (", "Güncellendi ": "Updated ", "Güney Afrika": "South Africa", "Günlük networth": "Daily networth", "Güç": "Strength", "Hata oluştu.": "An error occurred.", "Havuz doldurulamadı.": "The pool could not be filled.", "Havuz tutarı ve vuruş sayısı gerekli.": "Pool amount and hit count are required.", "Hazır": "Ready", "Hedeflerin Torn'dan çekiliyor…": "Fetching your targets from Torn…", "Hız": "Speed", "Kayıtlı anahtar kullanılıyor. Değiştirmek için yenisini yapıştır.": "Using the saved key. Paste a new one to change it.", "Kopyalanamadı, tutar: ": "Could not copy, amount: ", "Kopyalanamadı.": "Could not copy.", "Kopyalandı.": "Copied.", "Liste kopyalandı.": "List copied.", "Liste ve API anahtarı yalnızca bu tarayıcıda saklanır.": "The list and API key are stored only in this browser.", "Metni seçtim. Ctrl+C ile kopyala.": "Text selected. Copy with Ctrl+C.", "Mülk kasası": "Property vault", "Networth alınıyor: ": "Fetching networth: ", "OC'ler çekiliyor…": "Fetching OCs…", "Okunabilen ID bulunamadı.": "No readable ID found.", "Otomatik durum kontrolü durdu: ": "Automatic status check stopped: ", "Pasif listesi kopyalandı.": "Inactive list copied.", "Planlanıyor": "Planning", "Rakip/ben %": "Opponent/me %", "Rapor geldi ama vuruş sayılarını bulamadım. Hata ayıklama kutusundaki yanıtı bana gönder, düzelteyim. Şimdilik elle yapıştırabilirsin.": "The report arrived but I couldn't find the hit counts. Send the response in the debug box to the developer. For now you can paste manually.", "Saldırı linki": "Attack link", "Son saldırı": "Last attack", "Statlar alınamadı.": "Stats could not be fetched.", "Statların alınıyor…": "Fetching your stats…", "Statların güncellendi.": "Your stats were updated.", "Süzgeçlere ve ara süreye uyan saldırılabilir hedef kalmadı. Hedef bulucudan \"Havuzu doldur\" ile yeni hedef ekleyebilir ya da ara süreyi kısaltabilirsin.": "No attackable targets left that match the filters and gap. Add new targets with \"Fill the pool\" in the finder, or shorten the gap.", "Süzgeçlere ve ara süreye uyan saldırılabilir üye yok. FF aralığını genişletebilir ya da hastane çıkışlarını bekleyebilirsin.": "No attackable members match the filters and gap. Widen the FF range or wait for hospital releases.", "Sıfırlandı · ": "Reset · ", "Sıfırlandı": "Reset", "Toplam statı 850m, 1.2b ya da 950000000 gibi yaz.": "Enter total stats like 850m, 1.2b or 950000000.", "Toplanıyor": "Recruiting", "Toplu seçimi kapat": "Close bulk select", "Torn anahtarı yok, Torn değerleri gösterilemiyor.": "No Torn key, Torn values cannot be shown.", "Torn değeri yok": "No Torn value", "Torn enerji değerini vermedi.": "Torn did not return the energy value.", "Torn eşya listesi beklenmeyen biçimde geldi.": "The Torn item list arrived in an unexpected format.", "Torn fiyatları alınamadı: ": "Torn prices could not be fetched: ", "Torn networth değerini vermedi. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim.": "Torn did not return the networth value. If you send the debug box below to the developer, it can be fixed.", "Torn okunabilir bir yanıt vermedi (HTTP ": "Torn gave no readable response (HTTP ", "Torn çok sık istek geldiğini söylüyor. Bir dakika bekleyip tekrar dene.": "Torn says there are too many requests. Wait a minute and try again.", "Torn üye listesini vermedi. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim.": "Torn did not return the member list. If you send the debug box below to the developer, it can be fixed.", "Torn'a bağlanılamadı. İnternetini kontrol et. Sorun sürerse tarayıcı bu sayfanın Torn API'sine istek atmasını engelliyor olabilir.": "Could not connect to Torn. Check your internet. If this continues, the browser may be blocking this page from calling the Torn API.", "Torn'da hedef listen boş görünüyor.": "Your target list in Torn looks empty.", "Torn'dan beklenmeyen bir yanıt geldi. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim.": "An unexpected response came from Torn. If you send the debug box below to the developer, it can be fixed.", "Torn'un yanıtından statlarını okuyamadım. Aşağıdaki hata ayıklama kutusunu bana gönderirsen düzeltirim. Toplamı elle de yazabilirsin.": "Could not read your stats from Torn's response. If you send the debug box below to the developer, it can be fixed. You can also enter the total by hand.", "Tıbbi": "Medical", "Veriler çekiliyor…": "Fetching data…", "Vuruş başı ücret ": "Fee per hit ", " oldu.": " now.", "Vuruşlar çekiliyor…": "Fetching hits…", "Yedek hazır. Metni kopyalayıp bir yere kaydet.": "Backup ready. Copy the text and save it somewhere.", "Yeni aday çıkmadı: ": "No new candidates: ", "Yeni adaylar aranıyor: ": "Searching for new candidates: ", "Yeni adaylar aranıyor…": "Searching for new candidates…", "Yurtdışı": "Abroad", "Yurtdışı stok verisi alınamadı": "Abroad stock data could not be fetched", "bağlantı hatası": "connection error", "hiç saldırılmadı": "never attacked", "Çeviklik": "Agility", "Çin": "China", "Önce API anahtarını kaydet.": "Save your API key first.", "Önce Torn API anahtarını kaydet. Faction bilgisi için anahtarın faction erişimi olmalı.": "Save your Torn API key first. For faction info, the key needs faction access.", "Önce Torn API anahtarını kaydet.": "Save your Torn API key first.", "Önce anahtarı yapıştır.": "Paste the key first.", "Önce bir API anahtarı kaydet.": "Save an API key first.", "Önce diğer işlemin bitmesini bekle.": "Wait for the other operation to finish first.", "Önce listeye hedef ekle. Hedef bulucudaki \"Havuzu doldur\" düğmesi bunu toplu yapar.": "Add targets to the list first. The \"Fill the pool\" button in the finder does this in bulk.", "Önce listeye hedef ekle.": "Add targets to the list first.", "Önce rakip faction üyelerini çek.": "Fetch the enemy faction members first.", "Üye listesi bulunamadı. Hata ayıklama kutusundaki yanıtı bana gönder.": "Member list not found. Send the response in the debug box to the developer.", "Üyeler alınamadı.": "Members could not be fetched.", "Üyeler çekiliyor…": "Fetching members…", "ödendi": "paid", "İlaç (drug)": "Drug", "İndirilemedi, \"Yedek oluştur\" ile metni kopyala.": "Could not download; copy the text with \"Create backup\".", "İsviçre": "Switzerland", "Şirket": "Company", "Meksika": "Mexico", "Kanada": "Canada", "Hawaii": "Hawaii", "Arjantin": "Argentina", "Japonya": "Japan", "BAE": "UAE", "Hastanede": "In hospital", "Hapiste": "In jail", "Yolda": "Traveling", "Federal": "Federal", "Saldır": "Attack", "Profil": "Profile", "Sil": "Delete", "Ödeme sayfası": "Payment page", "Dahil et": "Include", "Hepsini seç": "Select all", "Seç": "Select", "Vuruş": "Hits", "Kapat": "Close", "Geniş": "Wide", "Mini pencere": "Mini window", "Mini pencereye geç": "Switch to mini window", "Genişlet": "Expand", "Saldırıyı aynı sekmede aç ve mini pencereye geç": "Open attacks in the same tab and switch to the mini window", "Mug sırası": "Mug queue", "War sırası": "War queue", "Sırada hedef yok": "No target in the queue", "Tam pencereyi aç": "Open the full window", "Bugün saldırı: ": "Attacks today: ", "Sıra": "Queue", "Dil": "Language", "isimsiz": "unnamed", "Hedef aracı": "Target tool", "Halloween sayacı · bugün": "Halloween counter · today", "Tatlı": "Treats", "tatlı": "treats", "Tavan": "Ceiling", "tavan": "ceiling", "Mug koruması": "Mug protection", "Yan değiştir": "Switch side", " pasif (": " inactive (", "Kapat ×": "Close ×", " seçili": " selected", " kadarı.": "% of yours.", "Ad [1234567]\n7654321 Başka Ad\nhttps://www.torn.com/profiles.php?XID=1111111": "Name [1234567]\n7654321 Other Name\nhttps://www.torn.com/profiles.php?XID=1111111", "/ saat": "/ hour", " (durum ": " (status ", "Mug sonrası kalan nakit 12 saat boyunca doğrusal azalan bir korumada. Kalan koruma yaklaşık %": "After a mug, the remaining cash is protected on a scale that decreases linearly over 12 hours. Remaining protection is about %", "Fair Fight tahmini": "Fair Fight estimate", ", stok verisi ": ", stock data ", " alındı.": " fetched.", "bilinmeyen hata": "unknown error", "Torn hata verdi (": "Torn returned an error (", "Yenilenecek hedef yok.": "No targets to refresh.", "FF Scouter hata verdi": "FF Scouter returned an error", "FF Scouter aday listesi vermedi": "FF Scouter returned no candidate list", " yeni aday bulundu": " new candidates found", " yeni hedef listene eklendi (": " new targets added to your list (", " hedef listene eklendi.": " targets added to your list.", " yeni hedef eklendi": " new targets added", " hedef silindi.": " targets deleted.", " Otomatik yenileme iki dakika durdu.": " Auto-refresh paused for two minutes."};
  var lang = 'tr';
  var UIROOT = (typeof root !== 'undefined') ? root : document;
  var I18N_ROOT = (typeof root !== 'undefined') ? root : document.body;
  var enRe = null, enCache = new Map(), trState = new Map(), trAttrState = new Map();
  var TR_ATTRS = ['placeholder', 'title', 'aria-label'];
  (function () {
    var parts = Object.keys(EN_DICT).filter(function (k) { return k.length > 6; });
    parts.sort(function (a, b) { return b.length - a.length; });
    enRe = new RegExp(parts.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
  })();
  function loc() { return lang === 'en' ? 'en-GB' : 'tr-TR'; }
  var TIME_RULES = [
    [/Bitişe (?=\d)/g, 'Ends in '], [/Hedef skor (?=\d)/g, 'Target score '], [/\bFark (?=[+-]?\d)/g, 'Lead '], [/\bChain (?=\d)/g, 'Chain '], [/(\d+) kayıt indirildi\. API anahtarların dosyaya yazılmaz\./g, '$1 records downloaded. Your API keys are not written to the file.'], [/(\d+) kayıt yüklendi\. Sayfa yenileniyor…/g, '$1 records restored. Reloading the page…'],
    [/(\d+) ürün · maliyet /g, '$1 items · cost '], [/tahmini kâr (?=[$-])/g, 'est. profit '], [/\((\d+) ürünün piyasa fiyatı bilinmiyor\)/g, '($1 items have no market price)'],
    [/\b1 hedef(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '1 target'], [/(\d+) hedef(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '$1 targets'], [/\b1 rakip(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '1 enemy'], [/(\d+) rakip(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '$1 enemies'], [/\bEn iyi (?=\$)/g, 'Best '], [/ \/ saat(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, ' / hour'],
    [/(\d+) dk önce/g, '$1 min ago'], [/(\d+) sa önce/g, '$1 h ago'], [/(\d+) gün önce/g, '$1 d ago'], [/\baz önce\b/g, 'just now'], [/\baz kaldı\b/g, 'soon'],
    [/(\d+) sa (\d+) dk/g, '$1 h $2 min'], [/(\d+) gün (\d+) sa/g, '$1 d $2 h'],
    [/(\d+) dk(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '$1 min'], [/(\d+) sa(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '$1 h'], [/(\d+) gün(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '$1 d'],
    [/(\d+) sn(?![A-Za-zçğıöşüÇĞİÖŞÜ])/g, '$1 s'],
    [/(\d+) üye, /g, '$1 members, '], [/\balış (?=[$\d])/g, 'buy '], [/\buçuş (?=[$\d])/g, 'flight '], [/\bstok (?=\d)/g, 'stock '], [/\bDurum (?=\d|az |just)/g, 'Status '], [/\bEnerji (?=\d)/g, 'Energy '], [/\b1 (target|member|item|crime|attack)s\b/g, '1 $1'], [/^Kolay(?= · %|$)/, 'Easy'], [/^Orta(?= · %|$)/, 'Medium'], [/^Zor(?= · %|$)/, 'Hard']
  ];
  function trEN(s) {
    if (enCache.has(s)) return enCache.get(s);
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2], out;
    if (!core) out = s;
    else if (Object.prototype.hasOwnProperty.call(EN_DICT, core)) out = m[1] + EN_DICT[core] + m[3];
    else {
      out = s.replace(enRe, function (x) { return EN_DICT[x]; });
      for (var i = 0; i < TIME_RULES.length; i++) out = out.replace(TIME_RULES[i][0], TIME_RULES[i][1]);
    }
    if (enCache.size > 6000) enCache.clear();
    enCache.set(s, out);
    return out;
  }
  function trText(n) {
    var cur = n.data, st = trState.get(n);
    if (st && cur === st.en) return;
    var en = trEN(cur);
    if (en !== cur) { trState.set(n, { tr: cur, en: en }); n.data = en; } else if (st) trState.delete(n);
  }
  function trAttrs(el) {
    TR_ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var cur = el.getAttribute(a), key = a, map = trAttrState.get(el) || {}, st = map[key];
      if (st && cur === st.en) return;
      var en = trEN(cur);
      if (en !== cur) { map[key] = { tr: cur, en: en }; trAttrState.set(el, map); el.setAttribute(a, en); } else if (st) { delete map[key]; }
    });
  }
  function trTree(node) {
    if (node.nodeType === 3) { trText(node); return; }
    if (node.nodeType !== 1 && node.nodeType !== 11) return;
    if (node.nodeType === 1) {
      var tg = node.tagName;
      trAttrs(node);
      if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'TEXTAREA') return;
    }
    var ch = node.childNodes;
    for (var i = 0; i < ch.length; i++) trTree(ch[i]);
  }
  function trRestore() {
    trState.forEach(function (st, n) { if (n.data === st.en) n.data = st.tr; });
    trAttrState.forEach(function (map, el) { Object.keys(map).forEach(function (a) { if (el.getAttribute(a) === map[a].en) el.setAttribute(a, map[a].tr); }); });
    trState.clear(); trAttrState.clear();
  }
  function setLang(l, initial) {
    lang = l === 'en' ? 'en' : 'tr';
    lsSet(LANG_LS, lang);
    var bs = UIROOT.querySelectorAll('[data-lang]');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-lang') === lang);
    if (!HOSTAPI) { document.documentElement.lang = lang; document.title = 'Torn-Helper'; }
    if (lang === 'en') trTree(I18N_ROOT);
    else trRestore();
    try { document.dispatchEvent(new Event('th-lang')); } catch (e) {}
    if (!initial) {
      enCache.clear();
      [render, renderWar, renderFac, renderMem, renderOc, renderMe, renderTrv, miniRender].forEach(function (f) { try { f(true); } catch (e) {} });
    }
  }
  function initI18n() {
    var saved = lsGet(LANG_LS);
    var start = saved || 'en';
    new MutationObserver(function (muts) {
      if (lang !== 'en') return;
      muts.forEach(function (m) {
        if (m.type === 'childList') { for (var i = 0; i < m.addedNodes.length; i++) trTree(m.addedNodes[i]); }
        else if (m.type === 'characterData') trText(m.target);
        else if (m.type === 'attributes') trAttrs(m.target);
      });
    }).observe(I18N_ROOT, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTRS });
    UIROOT.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-lang]');
      if (b) setLang(b.getAttribute('data-lang'));
    });
    setInterval(function () { trState.forEach(function (st, n) { if (!n.isConnected) trState.delete(n); }); trAttrState.forEach(function (m, el) { if (!el.isConnected) trAttrState.delete(el); }); }, 20000);
    collapseHints();
    setLang(start, true);
  }
  function collapseHints() {
    var ps = UIROOT.querySelectorAll('p.hint');
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (p.id || p.closest('.strip') || p.closest('details.more') || p.querySelector('button,input,select,textarea')) continue;
      if ((p.textContent || '').length < 140) continue;
      var d = document.createElement('details');
      d.className = 'more';
      var s = document.createElement('summary');
      s.textContent = 'Bilgi';
      d.appendChild(s);
      p.parentNode.insertBefore(d, p);
      d.appendChild(p);
    }
  }

  /* ---------- mini pencere ---------- */
  var HOSTAPI = (typeof THOST !== 'undefined') ? THOST : null;
  function fullOpen() { return HOSTAPI ? HOSTAPI.state() === 'full' : true; }
  function miniMode() { return HOSTAPI && HOSTAPI.ui.miniMode === 'war' ? 'war' : 'halloween'; }
  function miniOn(m) { return !!HOSTAPI && HOSTAPI.state() === 'mini' && miniMode() === m; }
  var lastMAtk = 0;
  function miniRender() {
    if (!HOSTAPI || HOSTAPI.state() !== 'mini') return;
    var body = $('mini-b');
    if (!body) return;
    var isWar = miniMode() === 'war', q = isWar ? wQueue() : queueList(), cur = q[0], today = 0;
    $('mini-title').textContent = isWar ? 'War sırası' : (cfg.mug ? 'Mug sırası' : 'Sıra');
    if (isWar) { var td = new Date().toDateString(); war.hits.forEach(function (h) { if (new Date(h.t).toDateString() === td) today++; }); }
    else today = all().filter(function (t) { return isToday(t.lastAttack); }).length;
    if (!cur) {
      body.innerHTML = '<p class="hint" style="margin:0 0 8px">Sırada hedef yok</p><button type="button" class="btn" id="m-full">Tam pencereyi aç</button>';
      return;
    }
    var chips = isWar ? wStatusChip(cur) + ffChip(cur) + ratioChip(cur) : statusChip(cur) + ffChip(cur) + ratioChip(cur) + nwChip(cur) + mugChip(cur);
    var nxt = q.slice(1, 4).map(function (t) { return esc(t.name || ('#' + t.id)); }).join(', ');
    body.innerHTML = '<div class="qcard"><div class="who"><span class="name">' + esc(cur.name || (isWar ? '#' + cur.id : 'isimsiz')) + '</span>' +
      '<span class="uid">#' + esc(cur.id) + (cur.level ? ' · Sv ' + esc(cur.level) : '') + '</span>' + chips + '</div>' +
      '<div class="qmeta">' + (!isWar && cur.note ? esc(cur.note) + ' · ' : '') + 'Bugün saldırı: ' + today + ' · ' + q.length + ' hedef sırada.</div>' +
      '<div class="qbtns"><a id="m-atk" class="atk" data-id="' + esc(cur.id) + '" href="' + esc(atkUrl(cur.id)) + '" target="_self">Saldır</a>' +
      '<button type="button" class="btn" id="m-skip">Atla</button></div>' +
      (nxt ? '<div class="qnext">Sırada: ' + nxt + '</div>' : '') + '</div>';
  }
  function initMini() {
    if (!HOSTAPI) return;
    var sync = function () { var cs = UIROOT.querySelectorAll('.opt-same'); for (var i = 0; i < cs.length; i++) cs[i].checked = !!HOSTAPI.ui.sameTab; };
    sync();
    UIROOT.addEventListener('change', function (ev) {
      if (ev.target.classList && ev.target.classList.contains('opt-same')) { HOSTAPI.ui.sameTab = ev.target.checked; HOSTAPI.save(); sync(); }
    });
    UIROOT.addEventListener('click', function (ev) {
      var mb = ev.target.closest('[data-mini]');
      if (mb) { var m = mb.getAttribute('data-mini'); HOSTAPI.setMini(m === 'auto' ? (curView === 'war' ? 'war' : 'halloween') : m); return; }
      var a = ev.target.closest('a[href*="sid=attack"]');
      if (a && HOSTAPI.ui.sameTab && HOSTAPI.state() === 'full') {
        a.setAttribute('target', '_self'); a.removeAttribute('rel');
        var mode = curView === 'war' ? 'war' : 'halloween';
        HOSTAPI.prepare(mode);
        setTimeout(function () { HOSTAPI.setMini(mode); }, 60);
      }
    }, true);
    var body = $('mini-b');
    if (body) body.addEventListener('click', function (ev) {
      var a = ev.target.closest('#m-atk');
      if (a) {
        var now = Date.now();
        if (now - lastMAtk < 400) { ev.preventDefault(); return; }
        lastMAtk = now;
        if (miniMode() === 'war') warHit(a.getAttribute('data-id')); else recordAttack(a.getAttribute('data-id'), cfg.mug);
        return;
      }
      if (ev.target.closest('#m-skip')) { if (miniMode() === 'war') warSkipCurrent(); else skipCurrent(); miniRender(); return; }
      if (ev.target.closest('#m-full')) HOSTAPI.setState('full');
    });
    var lastSt = HOSTAPI.state();
    HOSTAPI.onchange = function (st) {
      var prev = lastSt; lastSt = st;
      if (st === 'full') { if (prev === 'mini') showView(miniMode()); else enterCurView(curView || 'home'); }
      if (st === 'mini') {
        if (miniMode() === 'war') { renderWar(); if (getKey() && war.fid && Date.now() - (war.fetchedAt || 0) > 20000) warLoad(false); }
        else render(false);
      }
      miniRender();
    };
    setInterval(miniRender, 4000);
    if (HOSTAPI.state() === 'mini') HOSTAPI.onchange('mini');
  }

  /* ---------- hata bildir ---------- */
  var APP_VERSION = '1.7.62', REPO = 'DgkYY/Torn-Helper';
  function maskKeys(t) { return String(t || '').replace(/\b[A-Za-z0-9]{16}\b/g, '[key]').replace(/(key=)[^&\s"']+/gi, '$1[key]'); }
  function bugReport() {
    var msgs = [], ms = UIROOT.querySelectorAll('.msg');
    for (var i = 0; i < ms.length; i++) { var t = (ms[i].textContent || '').trim(); if (t) msgs.push('- ' + t); }
    var dbg = $('dbg-t') ? $('dbg-t').value : '';
    var body = '> Bu issue herkese açıktır. Göndermeden önce özel bilgileri (para, statlar, isimler) sil. / This issue is public. Remove private info (money, stats, names) before submitting.\n\n**Sorunu anlat / Describe the problem:**\n\n\n\n---\n' +
      'Version: ' + APP_VERSION + (HOSTAPI ? ' (userscript)' : ' (html)') + '\n' +
      (HOSTAPI && HOSTAPI.capInfo ? 'Capacity detect: ' + HOSTAPI.capInfo + '\n' : '') +
      (HOSTAPI && HOSTAPI.healthGet ? (function () { var g = HOSTAPI.healthGet(), o = Object.keys(g.fails).map(function (k) { return '- ' + g.fails[k].l[1] + ' missing: ' + g.fails[k].miss.join(', ') + ' (' + g.fails[k].url + ')'; }).concat(g.errs.map(function (e) { return '- error: ' + e.m + ' @' + e.l; })); return o.length ? 'Health:\n' + o.join('\n') + '\n' : ''; })() : '') +
      'Mode: ' + (curView || '-') + '\n' +
      'Language: ' + lang + '\n' +
      'Browser: ' + (navigator.userAgent || '') + '\n' +
      (msgs.length ? '\nMessages:\n' + maskKeys(msgs.join('\n')).slice(0, 1200) + '\n' : '') +
      (dbg ? '\nDebug response (key removed):\n```\n' + maskKeys(dbg).slice(0, 1800) + '\n```\n' : '');
    return { title: 'Bug: ', body: body };
  }
  function initBug() {
    $('foot-ver').textContent = 'Torn-Helper v' + APP_VERSION;
    $('bug-open').addEventListener('click', function () {
      var r = bugReport();
      var url = 'https://github.com/' + REPO + '/issues/new?title=' + encodeURIComponent(r.title) + '&body=' + encodeURIComponent(r.body);
      window.open(url, '_blank', 'noopener');
    });
    $('bug-copy').addEventListener('click', function () {
      copyText(bugReport().body).then(function (ok) { say('status', ok ? 'Rapor kopyalandı. Geliştiriciye gönder.' : 'Rapor kopyalanamadı.', !ok); });
    });
  }

  /* ---------- uçuş önerileri (seyahat sayfası) ---------- */
  var tips = { sort: 'hour', dismissed: false, visible: false, timer: null };
  function tipsRows() {
    var key = tips.sort === 'trip' ? 'trip' : 'hour';
    return trv.rows.map(trvCalc).filter(function (o) { return o.unit != null && o.unit > 0 && o.r.qty > 0 && (!(trv.cfg.budget > 0) || o.q > 0); })
      .sort(function (a, b) { return b[key] - a[key]; }).slice(0, 5);
  }
  function renderTips() {
    var b = $('tips-b');
    if (!b || !tips.visible) return;
    $('tips-title').textContent = 'Uçuş önerileri';
    if (!trv.rows.length) { b.innerHTML = '<p class="hint" style="margin:0">Veriler çekiliyor, birkaç saniye…</p>'; return; }
    var rows = tipsRows();
    var head = '<div class="tips-sort"><button type="button" class="btn' + (tips.sort === 'hour' ? ' on' : '') + '" data-tsort="hour">Kâr/saat</button><button type="button" class="btn' + (tips.sort === 'trip' ? ' on' : '') + '" data-tsort="trip">Kâr/uçuş</button>' +
      '<span class="dim">Kapasite ' + esc(capEff()) + (capFromPage() ? ' · sayfadan' : '') + (trv.cfg.fly === 'auto' && trv.auto ? ' · ' + esc(trv.auto.label || 'Uçuş') : '') + (trv.cfg.budget > 0 ? ' · bütçe ' + esc(money(trv.cfg.budget)) : '') + '</span></div>';
    if (!rows.length) { b.innerHTML = head + '<p class="hint" style="margin:6px 0 0">Kârlı ürün bulunamadı. Torn API anahtarını kaydet ya da süzgeçleri gevşet.</p>'; return; }
    b.innerHTML = head + rows.map(function (o) {
      var r = o.r;
      return '<div class="tip"><div class="tip1"><b>' + esc(r.name || ('#' + r.id)) + '</b> <span class="dim">' + esc(CTRY[r.c][0]) + '</span></div>' +
        '<div class="tip2 mono"><span class="chip ok">+' + money(o.unit) + ' / adet</span> <span>uçuş ' + money(o.trip) + '</span> <span><b>' + money(o.hour) + '</b> / saat</span> <span class="dim">stok ' + r.qty + '</span></div></div>';
    }).join('');
  }
  function showTips() {
    var el = $('tips');
    if (!el || tips.dismissed) return;
    tips.visible = true; el.hidden = false;
    renderTips();
    if (!trv.rows.length || Date.now() - trv.stockAt > 90000) trvLoad(false).then(renderTips);
    clearInterval(tips.timer);
    tips.timer = setInterval(function () {
      if (!tips.visible || document.hidden) return;
      if (Date.now() - trv.stockAt > 55000 && pollOk('trv', 55000)) trvLoad(false).then(renderTips); else renderTips();
    }, 20000);
  }
  function hideTips() {
    tips.visible = false; clearInterval(tips.timer);
    var el = $('tips'); if (el) el.hidden = true;
  }
  function initTips() {
    if (!HOSTAPI || !$('tips')) return;
    HOSTAPI.travelEnter = function () { if (HOSTAPI.ui.tips === false) return; tips.dismissed = false; showTips(); };
    HOSTAPI.travelLeave = function () { hideTips(); };
    HOSTAPI.quickAttack = quickAttack;
    HOSTAPI.capSeen = function (c) {
      if (!c || !(c.n >= 1 && c.n <= 100)) return;
      HOSTAPI.capInfo = 'total=' + c.total + ' locked=' + c.off + ' sig=' + c.sig;
      if (trv.pageCap && trv.pageCap.n === c.n) return;
      trv.pageCap = { n: c.n, total: c.total, off: c.off };
      lsSet('torn-trv-cap-v1', JSON.stringify(trv.pageCap));
      capNote();
      if (tips.visible) renderTips();
      if (curView === 'trv') renderTrv();
    };
    HOSTAPI.flightSeen = function (f) {
      if (!f || !(f.mult > 0.2 && f.mult <= 1.1)) return;
      if (trv.auto && Math.abs(trv.auto.mult - f.mult) < 0.005 && trv.auto.label === f.label) return;
      trv.auto = { mult: f.mult, label: f.label };
      try { lsSet('torn-trv-auto-v1', JSON.stringify(trv.auto)); } catch (e) {}
      if (tips.visible) renderTips();
      if (curView === 'trv') renderTrv();
    };
    var sync = function () { var cs = UIROOT.querySelectorAll('.opt-tips'); for (var i = 0; i < cs.length; i++) cs[i].checked = HOSTAPI.ui.tips !== false; };
    sync();
    UIROOT.addEventListener('change', function (ev) {
      if (ev.target.classList && ev.target.classList.contains('opt-tips')) { HOSTAPI.ui.tips = ev.target.checked; HOSTAPI.save(); sync(); if (!ev.target.checked) hideTips(); }
    });
    $('tips').addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-tsort]');
      if (t) { tips.sort = t.getAttribute('data-tsort'); renderTips(); return; }
      if (ev.target.closest('#tips-x')) { tips.dismissed = true; hideTips(); return; }
      if (ev.target.closest('#tips-all')) { HOSTAPI.setState('full'); showView('trv'); }
    });
    if (HOSTAPI.onTravel()) HOSTAPI.travelEnter();
  }

  /* ---------- başlangıç ---------- */
  loadLocal();
  if (ffOwnKey()) $('ff-key').placeholder = 'FF anahtarı kayıtlı';
  if (getKey()) $('api-key').placeholder = 'Kayıtlı. Değiştirmek için yapıştır';
  updateKeyState();
  if (!storeOk) setStatus('Bu tarayıcı kayıt tutmuyor. Sayfayı kapatınca liste silinir. "Excel\'e kopyala ve yedekle" bölümünden yedek al.', true);
  else setStatus('Liste ve API anahtarı yalnızca bu tarayıcıda saklanır.', false);
  loadCfg();
  loadLog();
  loadSeen();
  applyCfgToInputs();
  loadMy();
  renderStats();
  render(true);
  setInterval(function () { render(false); }, 60000);
  setInterval(function () { if (!document.hidden && isOpen() && pollOk('energy', 45000)) fetchEnergy(); }, 45000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (isOpen()) fetchEnergy(); syncShared(); } });
  initViews();
  initI18n();
  initMini();
  initTips();
  initBug();
})();

  }

  openBtn.addEventListener('click', function () { if (suppress) { suppress = false; return; } setState('full'); });
  root.getElementById('x-close').addEventListener('click', function () { setState('btn'); });
  root.getElementById('x-wide').addEventListener('click', function () { ui.wideBy[curMode] = !ui.wideBy[curMode]; saveUi(); applyUi(); });
  root.getElementById('mini-x').addEventListener('click', function () { setState('btn'); });
  root.getElementById('mini-full').addEventListener('click', function () { setState('full'); });
  root.getElementById('mini-side').addEventListener('click', function () { var o = ['tr', 'br', 'bl', 'tl']; ui.corner = o[(o.indexOf(ui.corner) + 1) % 4]; ui.mpos = null; saveUi(); applyUi(); });
  root.addEventListener('change', function (ev) {
    if (ev.target && ev.target.classList && ev.target.classList.contains('opt-dot')) { ui.dot = !!ev.target.checked; saveUi(); applyUi(); setDot(false); dotCheck(); }
    if (ev.target && ev.target.classList && ev.target.classList.contains('opt-atk')) { ui.atkBtn = !!ev.target.checked; saveUi(); applyUi(); dotCheck(); }
    if (ev.target && ev.target.classList && ev.target.classList.contains('opt-ret')) { ui.retal = !!ev.target.checked; if (ui.retal) { gmSet('retal-seen', null); gmSet('retal-off', 0); } saveUi(); applyUi(); retalTick(); }
    if (ev.target && ev.target.classList && ev.target.classList.contains('opt-retsec')) { ui.retalSec = Number(ev.target.value) === 60 ? 60 : 30; saveUi(); }
    var tg = ev.target;
    if (tg && tg.classList) OPTS.forEach(function (o) {
      if (!tg.classList.contains(o[0])) return;
      if (o[2] === 'b') {
        ui[o[1]] = !!tg.checked;
        if (tg.checked && (o[1] === 'ntf' || o[1] === 'chain' || o[1] === 'hosp')) askPerm();
        if (tg.checked && o[1] === 'ntf') gmSet('ps', {});
        if (tg.checked && o[1] === 'sound') { audioUnlock(); beep(true); }
      } else if (o[2] === 's') ui[o[1]] = String(tg.value);
      else { var nv = Number(tg.value); if (tg.value !== '' && isFinite(nv) && nv >= 0) ui[o[1]] = nv; }
      saveUi(); applyUi(); alertPoll(true);
      if (o[1].indexOf('mf') === 0) mfScan();
      if (o[1] === 'sbnote' || o[1] === 'sblk' || o[1] === 'sbhi') { sbNotesApply(); }
      if (o[1] === 'sbhg' || o[1] === 'sbhn' || o[1] === 'sbca' || o[1] === 'alft' || o[1] === 'hdtu' || o[1] === 'hdlv' || o[1] === 'hdlu') { sbAreasApply(); }
      if (o[1] === 'dd') { var oldd = document.querySelectorAll('.th-dd'); for (var z = 0; z < oldd.length; z++) oldd[z].remove(); ddSoon(); }
      if (o[1] === 'chp' || o[1] === 'chpPct') { chpClear(); chpScan(); }
      if (o[1] === 'bzm' || o[1] === 'chpPct') { bzClear(); bzSoon(); }
      if (o[1] === 'sbpv' || o[1] === 'sboc' || o[1] === 'sbvi' || o[1] === 'sbrw' || o[1] === 'sbrm') { sbXPoll(true); sbXRender(); }
      if (o[1] === 'sbl' || o[1] === 'sbcd' || o[1] === 'sbad') { sbApply(); if (o[1] === 'sbcd') sbCdPoll(true); if (o[1] === 'sbad') sbAdPoll(true); }
    });
  });
  /* düğmeyi sürükle */
  var drag = null, suppress = false;
  function applyBtnPos() {
    if (!ui.btn || typeof ui.btn.l !== 'number') return;
    var w = openBtn.offsetWidth || 110, h = openBtn.offsetHeight || 34;
    var l = Math.min(Math.max(0, ui.btn.l), Math.max(0, window.innerWidth - w)), bt = Math.min(Math.max(0, ui.btn.b), Math.max(0, window.innerHeight - h));
    openBtn.style.left = l + 'px'; openBtn.style.bottom = bt + 'px';
  }
  openBtn.addEventListener('pointerdown', function (ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    var r = openBtn.getBoundingClientRect();
    drag = { x: ev.clientX, y: ev.clientY, l: r.left, b: window.innerHeight - r.bottom, moved: false, id: ev.pointerId };
    try { openBtn.setPointerCapture(ev.pointerId); } catch (e) {}
  });
  openBtn.addEventListener('pointermove', function (ev) {
    if (!drag) return;
    var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    drag.moved = true;
    ui.btn = { l: drag.l + dx, b: drag.b - dy };
    applyBtnPos();
  });
  function endDrag() {
    if (!drag) return;
    if (drag.moved) { suppress = true; var r = openBtn.getBoundingClientRect(); ui.btn = { l: r.left, b: window.innerHeight - r.bottom }; saveUi(); setTimeout(function () { suppress = false; }, 300); }
    drag = null;
  }
  openBtn.addEventListener('pointerup', endDrag);
  openBtn.addEventListener('pointercancel', endDrag);
  window.addEventListener('resize', applyBtnPos);
  /* düğmedeki nokta: enerji dolu (isteğe bağlı, dakikada en fazla 1 istek) */
  function setDot(on) { var d = root.getElementById('x-dot'); if (d) d.hidden = !on; }
  function readComp() {
    try { var o = GM_getValue('comp-now', null); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
  }
  /* event sürüyor mu: banner'dan kaydedilen bitiş zamanı, yoksa /user/competition (5 dk'da bir) */
  function eventActive() {
    var now = Date.now(), e = THOST.eventInfo;
    if (e && e.endsAt > now) return /trick|treat|halloween/i.test(e.name || '');
    if (lastEvent && lastEvent.endsAt && lastEvent.endsAt <= now && /trick|treat|halloween/i.test(lastEvent.name || '')) return false;
    var c = readComp();
    return !!c && !!c.active && now - c.at < 900000;
  }
  function compCheck(key) {
    if (!THOST.pollGate('comp', 300000)) return;
    gmFetch('https://api.torn.com/v2/user/competition?key=' + encodeURIComponent(key) + '&comment=torn-helper').then(function (r) { return r.json(); }).then(function (j) {
      var c = (j && j.competition) || j || {};
      try { GM_setValue('comp-now', { active: /halloween/i.test(String(c.name || '')), at: Date.now() }); } catch (x) {}
      updateAtk();
    }).catch(function () {});
  }
  function readEnergy() {
    try { var o = GM_getValue('energy-now', null); return o && typeof o === 'object' ? o : null; } catch (e) { return null; }
  }
  var atkBusy = false;
  function updateAtk() {
    try { updateRet(); } catch (e) {}
    var a = root.getElementById('x-atk');
    if (!a) return;
    var en = readEnergy();
    var show = ui.state === 'btn' && ui.atkBtn && eventActive() && !!en && Number(en.cur) >= (ui.atkEnergy || 25) && Date.now() - en.at < 300000;
    a.hidden = !show;
    if (!show) return;
    var r = openBtn.getBoundingClientRect(), w = a.offsetWidth || 70;
    var left = r.right + 6;
    if (left + w > window.innerWidth - 4) left = Math.max(4, r.left - w - 6);
    a.style.left = left + 'px';
    a.style.bottom = Math.max(0, window.innerHeight - r.bottom) + 'px';
  }
  function dotCheck() {
    var want = ui.state === 'btn' && (ui.dot || ui.atkBtn);
    if (!want) { setDot(false); updateAtk(); return; }
    var key = LS.getItem('torn-api-key-v1');
    var validKey = !!key && /^[A-Za-z0-9]{12,32}$/.test(key);
    if (ui.atkBtn && validKey && !(THOST.eventInfo && THOST.eventInfo.endsAt > Date.now())) compCheck(key);
    if (!ui.dot && !eventActive()) { updateAtk(); return; }
    var en = readEnergy();
    if (en) setDot(!!ui.dot && Number(en.max) > 0 && Number(en.cur) >= Number(en.max));
    updateAtk();
    if (!key || !/^[A-Za-z0-9]{12,32}$/.test(key) || !THOST.pollGate('dot', 60000)) return;
    gmFetch('https://api.torn.com/v2/user/bars?key=' + encodeURIComponent(key) + '&comment=torn-helper').then(function (r) { return r.json(); }).then(function (j) {
      var bars = (j && j.bars) || j || {}, e = bars.energy;
      if (!e || !(Number(e.maximum) > 0)) return;
      try { GM_setValue('energy-now', { cur: Number(e.current), max: Number(e.maximum), at: Date.now() }); } catch (x) {}
      setDot(!!ui.dot && Number(e.current) >= Number(e.maximum));
      updateAtk();
    }).catch(function () {});
  }
  /* Uyarılar: ekranda kutu + (izin varsa) sistem bildirimi + isteğe bağlı ses */
  var OPTS = [['opt-ntf', 'ntf', 'b'], ['opt-ntfen', 'ntfEn', 'b'], ['opt-ntfdr', 'ntfDr', 'b'], ['opt-ntfmd', 'ntfMd', 'b'], ['opt-ntfbs', 'ntfBs', 'b'], ['opt-sound', 'sound', 'b'], ['opt-chain', 'chain', 'b'], ['opt-hosp', 'hosp', 'b'], ['opt-keep', 'keepOpen', 'b'], ['opt-chainsec', 'chainSec', 'n'], ['opt-hospsec', 'hospSec', 'n'], ['opt-sbl', 'sbl', 'b'], ['opt-sbcd', 'sbcd', 'b'], ['opt-sbad', 'sbad', 'b'], ['opt-sbnote', 'sbnote', 'b'], ['opt-sbhg', 'sbhg', 'b'], ['opt-sbrw', 'sbrw', 'b'], ['opt-hdtu', 'hdtu', 'b'], ['opt-bzm', 'bzm', 'b'], ['opt-nocf', 'nocf', 'b'], ['opt-hdlu', 'hdlu', 'b'], ['opt-cfmax', 'cfMax', 'n'], ['opt-bzt', 'bzt', 'b'], ['opt-trtm', 'trtm', 'b'], ['opt-trvl', 'trvl', 'b'], ['opt-gys', 'gys', 'b'], ['opt-stk', 'stk', 'b'], ['opt-fcx', 'fcx', 'b'], ['opt-rnt', 'rnt', 'b'], ['opt-ilk', 'ilk', 'b'], ['opt-cdpre', 'cdpre', 'n'], ['opt-bnf', 'bnf', 'b'], ['opt-nwl', 'nwl', 'b'], ['opt-shp', 'shp', 'b'], ['opt-crm', 'crm', 'b'], ['opt-jlf', 'jlf', 'b'], ['opt-ahs', 'ahs', 'b'], ['opt-wbn', 'wbn', 'b'], ['opt-mtr', 'mtr', 'b'], ['opt-stk2', 'stk2', 'b'], ['opt-jlb', 'jlb', 'b'], ['opt-npc', 'npc', 'b'], ['opt-mta', 'mta', 'b'], ['opt-ocs', 'ocs', 'b'], ['opt-cst', 'cst', 'b'], ['opt-sbtct', 'sbtct', 'b'], ['opt-hdlv', 'hdlv', 'b'], ['opt-sbrm', 'sbrm', 'b'], ['opt-sbhn', 'sbhn', 'b'], ['opt-sbca', 'sbca', 'b'], ['opt-alft', 'alft', 'b'], ['opt-sblk', 'sblk', 'b'], ['opt-sbhi', 'sbhi', 'b'], ['opt-dd', 'dd', 'b'], ['opt-sbpv', 'sbpv', 'b'], ['opt-sboc', 'sboc', 'b'], ['opt-sbvi', 'sbvi', 'b'], ['opt-chp', 'chp', 'b'], ['opt-chppct', 'chpPct', 'n'], ['opt-mf', 'mf', 'b'], ['opt-mfwarn', 'mfWarn', 'b'], ['opt-mfunder', 'mfUnder', 'n'], ['opt-mfsrc', 'mfSrc', 's'], ['opt-mfqty', 'mfQty', 's'], ['opt-mfn', 'mfN', 'n'], ['opt-mffloor', 'mfFloor', 'n'], ['opt-bse', 'bse', 'b'], ['opt-msm', 'msm', 'b'], ['opt-gye', 'gye', 'b'], ['opt-ctr', 'ctr', 'b'], ['opt-cps', 'cps', 'b'], ['opt-wrp', 'wrp', 'b'], ['opt-hov', 'hov', 'b'], ['opt-cty', 'cty', 'b'], ['opt-fjn', 'fjn', 'b'], ['opt-ctn', 'ctn', 'b'], ['opt-xms', 'xms', 'b'], ['opt-rcr', 'rcr', 'b'], ['opt-pay', 'pay', 'b'], ['opt-mpl', 'mpl', 'b'], ['opt-jpt', 'jpt', 'b'], ['opt-prp', 'prp', 'b'], ['opt-thm', 'thm', 'b'], ['opt-ivp', 'ivp', 'b'], ['opt-chl', 'chl', 'b'], ['opt-chn', 'chn', 'b'], ['opt-chs', 'chs', 'b'], ['opt-chw', 'chw', 's'], ['opt-cht', 'cht', 'b'], ['opt-chr', 'chr', 'b'], ['opt-cha', 'cha', 'b'], ['opt-ctt', 'ctt', 'b'], ['opt-cttsec', 'cttSec', 'n'], ['opt-stkm', 'stkm', 'b'], ['opt-abs', 'abs', 'b'], ['opt-spk', 'spk', 'b'], ['opt-ldo', 'ldo', 'b']];
  function curLang() { return LS.getItem('torn-lang-v1') === 'tr' ? 'tr' : 'en'; }
  function T(tr, en) { return curLang() === 'en' ? en : tr; }
  var actx = null;
  function audioUnlock() {
    try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!actx) actx = new C(); if (actx.state === 'suspended') actx.resume(); } catch (e) {}
  }
  document.addEventListener('pointerdown', audioUnlock, true);
  var sndBuf = null, sndBufSrc = '';
  function sndFail(force, why) { if (force) sndMsg(why, true); }
  function sndHtml(snd, force) {
    try {
      var au = new Audio(snd); au.volume = 0.8;
      var pr = au.play();
      if (pr && pr.catch) pr.catch(function (e) { sndFail(force, T('Tarayıcı sesi çalmaya izin vermedi: ', 'The browser did not allow playback: ') + String((e && e.name) || e)); });
      setTimeout(function () { try { au.pause(); } catch (e2) {} }, 6000);
    } catch (e) { sndFail(force, T('Ses çalınamadı.', 'Could not play the sound.')); }
  }
  function sndPlay(snd, force) {
    audioUnlock();
    if (!actx || !actx.decodeAudioData) { sndHtml(snd, force); return; }
    var go = function (buf) {
      try {
        var s = actx.createBufferSource(), g = actx.createGain(); s.buffer = buf; g.gain.value = 0.8;
        s.connect(g); g.connect(actx.destination); s.start(0);
        setTimeout(function () { try { s.stop(); } catch (e) {} }, 6000);
        if (actx.state === 'suspended') actx.resume();
      } catch (e) { sndHtml(snd, force); }
    };
    if (sndBuf && sndBufSrc === snd) { go(sndBuf); return; }
    try {
      var bin = atob(snd.slice(snd.indexOf(',') + 1)), u8 = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      var p = actx.decodeAudioData(u8.buffer, function (buf) { sndBuf = buf; sndBufSrc = snd; go(buf); }, function () { sndHtml(snd, force); });
      if (p && p.catch) p.catch(function () {});
    } catch (e) { sndHtml(snd, force); }
  }
  function beep(force) {
    if (!ui.sound && !force) return;
    try {
      var snd = gmGet('snd', null);
      if (typeof snd === 'string' && snd.indexOf('data:audio/') === 0) {
        sndPlay(snd, force);
        return;
      }
      audioUnlock(); if (!actx) return;
      [0, 0.26].forEach(function (d) {
        var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + d;
        o.type = 'sine'; o.frequency.value = d ? 1100 : 880; g.gain.value = 0.1;
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.18);
      });
    } catch (e) {}
  }
  function toast(title, body, ms, act) {
    var box = root.getElementById('x-toasts');
    if (!box) return;
    var t = document.createElement('div'); t.className = 'x-toast';
    var h = document.createElement('b'); h.textContent = title;
    var s = document.createElement('span'); s.textContent = body || '';
    t.appendChild(h); t.appendChild(s);
    if (act) {
      var ab = document.createElement('button'); ab.type = 'button'; ab.textContent = act.label;
      ab.style.cssText = 'align-self:flex-start;margin-top:6px;padding:4px 10px;border-radius:6px;border:1px solid var(--accent);background:transparent;color:var(--fg);font:700 12px var(--font-body);cursor:pointer;';
      ab.addEventListener('click', function (e) { e.stopPropagation(); try { act.fn(); } catch (x) {} try { t.remove(); } catch (x2) {} });
      t.appendChild(ab);
    }
    t.addEventListener('click', function () { try { t.remove(); } catch (e) {} });
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { try { t.remove(); } catch (e) {} }, ms || 9000);
  }
  function sysNotify(title, body, tag) {
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body: body, tag: tag, silent: true }); } catch (e) {}
  }
  function askPerm() { try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
  /* aynı uyarıyı birden çok sekme göstermesin: anahtarı ilk alan sekme gösterir */
  function claim(keys) {
    var m = gmGet('ntf-done', {}), now = Date.now(), got = [];
    if (!m || typeof m !== 'object') m = {};
    keys.forEach(function (k) { if (!m[k]) { m[k] = now; got.push(k); } });
    Object.keys(m).forEach(function (k) { if (now - m[k] > 3600000) delete m[k]; });
    if (got.length) gmSet('ntf-done', m);
    return got;
  }
  function doneKey(k) { var m = gmGet('ntf-done', {}); return !!(m && m[k]); }
  function notifyOnce(key, title, body, ms) {
    var run = function () { if (!claim([key]).length) return; toast(title, body, ms); sysNotify(title, body, key); beep(); };
    if (document.hidden) setTimeout(run, 4000); else run();
  }
  function keyOk() { var k = LS.getItem('torn-api-key-v1'); return k && /^[A-Za-z0-9]{12,32}$/.test(k) ? k : ''; }
  var CD_FLAG = { drug: 'ntfDr', medical: 'ntfMd', booster: 'ntfBs' };
  var alertBusy = false, CD_NAMES = { drug: ['İlaç cooldown', 'Drug cooldown'], medical: ['Medical cooldown', 'Medical cooldown'], booster: ['Booster cooldown', 'Booster cooldown'] };
  function chainCheck(ends) {
    if (!ui.chain || !ends || !(ends.chain > 0) || !(ends.chainCur >= 10)) return;
    var left = ends.chain - Date.now();
    if (left > 0 && left <= (ui.chainSec || 60) * 1000) notifyOnce('chain:' + ends.chain, T('Chain bitmek üzere', 'Chain is about to expire'), T(Math.ceil(left / 1000) + ' sn kaldı, ' + ends.chainCur + ' vuruş', Math.ceil(left / 1000) + ' s left, ' + ends.chainCur + ' hits'), 15000);
  }
  function alertPoll(force) {
    var key = keyOk();
    if (alertBusy || !key || !(ui.ntf || ui.chain)) return;
    if (document.hidden && !force) return;
    if (!THOST.pollGate('alert', force ? 8000 : (ui.chain ? 30000 : 60000))) return;
    if (!rateTake()) return;
    alertBusy = true;
    var base = 'https://api.torn.com/v2/user/', q = '?key=' + encodeURIComponent(key) + '&comment=torn-helper';
    gmFetch(base + 'bars' + q).then(function (r) { return r.json(); }).then(function (j) {
      var bars = (j && j.bars) || j || {}, now = Date.now(), ps = gmGet('ps', {}), ends = gmGet('ends', {});
      if (!ps || typeof ps !== 'object') ps = {};
      if (!ends || typeof ends !== 'object') ends = {};
      var e = bars.energy;
      if (ui.ntf && e && Number(e.maximum) > 0) {
        var full = Number(e.current) >= Number(e.maximum);
        if (ps.energy === false && full && ui.ntfEn !== false) notifyOnce('energy:' + Math.floor(now / 60000), T('Enerji doldu', 'Energy is full'), Math.round(e.current) + ' / ' + Math.round(e.maximum), 9000);
        ps.energy = full;
        ends.energy = !full && Number(e.full_time) > 0 ? now + Number(e.full_time) * 1000 : 0;
      }
      var c = bars.chain;
      if (c && typeof c === 'object' && Number(c.end) > 0 && Number(c.timeout) > 0) { ends.chain = Number(c.end) * 1000; ends.chainCur = Number(c.current) || 0; }
      else { ends.chain = 0; ends.chainCur = 0; }
      gmSet('ps', ps); gmSet('ends', ends);
      chainCheck(ends);
      if (ui.ntf && THOST.pollGate('alert-cd', force ? 8000 : 55000) && rateTake()) {
        return gmFetch(base + 'cooldowns' + q).then(function (r) { return r.json(); }).then(function (j2) {
          var cd = (j2 && j2.cooldowns) || j2 || {}, now2 = Date.now(), ps2 = gmGet('ps', {}), ends2 = gmGet('ends', {});
          if (!ps2 || typeof ps2 !== 'object') ps2 = {};
          if (!ends2 || typeof ends2 !== 'object') ends2 = {};
          Object.keys(CD_NAMES).forEach(function (k) {
            var secs = Number(cd[k]);
            if (!isFinite(secs)) return;
            var act = secs > 0;
            if (ps2['cd-' + k] === true && !act && ui[CD_FLAG[k]] !== false) notifyOnce('cd:' + k + ':' + Math.floor(now2 / 60000), T(CD_NAMES[k][0] + ' bitti', CD_NAMES[k][1] + ' is over'), T('Tekrar kullanabilirsin', 'You can use it again'), 9000);
            ps2['cd-' + k] = act;
            ends2[k] = act ? now2 + secs * 1000 : 0;
          });
          gmSet('ps', ps2); gmSet('ends', ends2);
        });
      }
    }).catch(function () {}).then(function () { alertBusy = false; });
  }
  var hospRaw = '', hospObj = null;
  function hospCheck() {
    if (!ui.hosp) return;
    var raw = LS.getItem('torn-war-v1');
    if (!raw) return;
    if (raw !== hospRaw) { hospRaw = raw; try { hospObj = JSON.parse(raw); } catch (e) { hospObj = null; } }
    var mem = hospObj && hospObj.members;
    if (!mem) return;
    var wc = {}; try { wc = JSON.parse(LS.getItem('torn-war-ayar-v1') || '{}') || {}; } catch (e) {}
    var ffmin = Number(wc.ffmin) || 0, ffmax = Number(wc.ffmax) || 0, sec = ui.hospSec || 30, now = Date.now(), list = [];
    Object.keys(mem).forEach(function (id) {
      var m = mem[id], st = m && m.status;
      if (!st || st.state !== 'Hospital') return;
      var left = Number(st.until) * 1000 - now;
      if (!(left > 0 && left <= sec * 1000)) return;
      if (m.ff != null && ((ffmax && Number(m.ff) > ffmax) || (ffmin && Number(m.ff) < ffmin))) return;
      var k = 'hosp:' + id + ':' + st.until;
      if (!doneKey(k)) list.push({ k: k, n: String(m.name || id).slice(0, 24) });
    });
    if (!list.length) return;
    var run = function () {
      var got = claim(list.map(function (x) { return x.k; }));
      if (!got.length) return;
      var names = list.filter(function (x) { return got.indexOf(x.k) > -1; }).map(function (x) { return x.n; });
      var body = names.slice(0, 3).join(', ') + (names.length > 3 ? ' +' + (names.length - 3) : '');
      var title = T('Rakip hastaneden çıkıyor', 'Enemy leaving hospital');
      toast(title, body, 10000); sysNotify(title, body, got[0]); beep();
    };
    if (document.hidden) setTimeout(run, 4000); else run();
  }
  var alertN = 0;
  function alertTick() {
    alertN++;
    try {
      if (ui.hosp && alertN % 2 === 0) hospCheck();
      if (!(ui.ntf || ui.chain)) return;
      var ends = gmGet('ends', {}), now = Date.now();
      if (!ends || typeof ends !== 'object') return;
      if (ui.chain && ends.chain > 0 && ends.chainCur >= 10) {
        var left = ends.chain - now;
        if (left <= (ui.chainSec || 60) * 1000 && left > -3000 && !doneKey('chain:' + ends.chain)) { alertPoll(true); return; }
      }
      if (ui.ntf) ['energy', 'drug', 'medical', 'booster'].forEach(function (k) { if (ends[k] > 0 && now > ends[k] + 1500) alertPoll(true); });
    } catch (e) {}
  }
  setInterval(alertTick, 1000);
  setInterval(function () { alertPoll(false); }, 15000);
  setTimeout(function () { alertPoll(false); }, 5000);
  function sndMsg(text, err) { var els = root.querySelectorAll('.opt-sndmsg'); for (var i = 0; i < els.length; i++) { els[i].textContent = text; els[i].className = 'msg opt-sndmsg' + (err ? ' err' : ''); } }
  root.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || !t.classList || !t.classList.contains('opt-sndfile')) return;
    var f = t.files && t.files[0];
    if (!f) return;
    if (!/^audio\//.test(f.type || '')) { sndMsg(T('Bu bir ses dosyası değil.', 'This is not an audio file.'), true); return; }
    if (f.size > 400000) { sndMsg(T('Dosya çok büyük, en fazla 400 KB olsun. Kısa bir uyarı sesi seç.', 'File is too large, 400 KB at most. Pick a short alert sound.'), true); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var d = String(fr.result || '');
      if (d.indexOf('data:audio/') !== 0) { sndMsg(T('Dosya okunamadı.', 'Could not read the file.'), true); return; }
      gmSet('snd', d); sndMsg(T('Özel ses kaydedildi: ', 'Custom sound saved: ') + String(f.name).slice(0, 40), false); beep(true);
    };
    fr.onerror = function () { sndMsg(T('Dosya okunamadı.', 'Could not read the file.'), true); };
    fr.readAsDataURL(f);
  });
  root.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.classList && t.classList.contains('opt-sndpick')) { var fi = root.querySelectorAll('.opt-sndfile')[0]; if (fi) { fi.value = ''; fi.click(); } return; }
    if (t && t.classList && t.classList.contains('opt-sndclear')) { gmSet('snd', null); sndMsg(T('Varsayılan ses kullanılıyor.', 'Using the default sound.'), false); return; }
    if (t && t.classList && t.classList.contains('opt-test')) {
      audioUnlock(); askPerm();
      toast('Torn-Helper', T('Bildirim denemesi', 'Test notification'), 5000);
      sysNotify('Torn-Helper', T('Bildirim denemesi', 'Test notification'), 'test');
      beep(true);
    }
  });
  /* panel genişliği ve mini pencere konumu */
  function applyMiniPos() {
    var p = ui.mpos;
    if (p && typeof p.x === 'number' && typeof p.y === 'number') {
      var w = miniEl.offsetWidth || 350, hh = miniEl.offsetHeight || 120;
      miniEl.style.left = Math.min(Math.max(0, p.x), Math.max(0, window.innerWidth - w)) + 'px';
      miniEl.style.top = Math.min(Math.max(0, p.y), Math.max(0, window.innerHeight - hh)) + 'px';
      miniEl.style.right = 'auto'; miniEl.style.bottom = 'auto';
    } else { miniEl.style.left = ''; miniEl.style.top = ''; miniEl.style.right = ''; miniEl.style.bottom = ''; }
  }
  var rsDrag = null, rsEl = root.getElementById('x-rs');
  rsEl.addEventListener('pointerdown', function (ev) { rsDrag = { id: ev.pointerId }; rsEl.classList.add('on'); try { rsEl.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); });
  rsEl.addEventListener('pointermove', function (ev) {
    if (!rsDrag) return;
    ui.sw = Math.round(Math.max(360, Math.min(window.innerWidth - ev.clientX, 1000, window.innerWidth - 80)));
    applyUi();
  });
  var rsEnd = function () { if (!rsDrag) return; rsDrag = null; rsEl.classList.remove('on'); saveUi(); };
  rsEl.addEventListener('pointerup', rsEnd); rsEl.addEventListener('pointercancel', rsEnd);
  var mDrag = null, mHead = miniEl.querySelectorAll('.mini-h')[0];
  mHead.addEventListener('pointerdown', function (ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    if (ev.target && ev.target.closest && ev.target.closest('button')) return;
    var r = miniEl.getBoundingClientRect();
    mDrag = { x: ev.clientX, y: ev.clientY, l: r.left, t: r.top, id: ev.pointerId, moved: false };
    try { mHead.setPointerCapture(ev.pointerId); } catch (e) {}
  });
  mHead.addEventListener('pointermove', function (ev) {
    if (!mDrag) return;
    var dx = ev.clientX - mDrag.x, dy = ev.clientY - mDrag.y;
    if (!mDrag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    mDrag.moved = true;
    ui.mpos = { x: mDrag.l + dx, y: mDrag.t + dy };
    applyMiniPos();
  });
  var mEnd = function () { if (!mDrag) return; var mv = mDrag.moved; mDrag = null; if (mv) saveUi(); };
  mHead.addEventListener('pointerup', mEnd); mHead.addEventListener('pointercancel', mEnd);
  mHead.addEventListener('dblclick', function (ev) { if (ev.target && ev.target.closest && ev.target.closest('button')) return; ui.mpos = null; saveUi(); applyMiniPos(); });
  window.addEventListener('resize', function () { try { applyMiniPos(); applyUi(); } catch (e) {} });

  /* Item Market: ürün satırlarına Doldur düğmesi (yalnızca fiyat ve adedi yazar, listeleme düğmesine basmaz) */
  var UNIQUE_TYPES = ['Primary', 'Secondary', 'Melee', 'Defensive'], mfRecs = [], mfMap = new Map(), mfTimer = 0, mfBusy = false;
  function mfSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function mfTake(lim) { for (var i = 0; i < 40; i++) { if (rateTake(lim)) return true; await mfSleep(lim ? 500 : 2000); } return false; }
  async function mfIds(key) {
    var c = gmGet('item-ids', null);
    if (c && c.ids && gmGet('item-mv', null) && Date.now() - c.at < 86400000) return c.ids;
    if (!(await mfTake())) return (c && c.ids) || {};
    var r = await gmFetch('https://api.torn.com/v2/torn?selections=items&key=' + encodeURIComponent(key) + '&comment=torn-helper'), j = await r.json();
    var items = j && j.items, ids = {};
    if (!items) return (c && c.ids) || {};
    var list = Array.isArray(items) ? items : Object.keys(items).map(function (k) { return Object.assign({ id: k }, items[k]); });
    var drugs = {}, mvs = {};
    function findEff(o, d) { if (!o || typeof o !== 'object' || d > 3) return ''; if (typeof o.effect === 'string' && o.effect) return o.effect; for (var kk in o) { var r = findEff(o[kk], (d || 0) + 1); if (r) return r; } return ''; }
    list.forEach(function (it) {
      if (!it || !it.name || it.id == null) return;
      ids[String(it.name).trim().toLowerCase()] = String(it.id);
      var mv = Number(it.market_value) || Number(it.value && typeof it.value === 'object' ? (it.value.market_price || it.value.market_value) : it.value) || 0;
      if (mv > 0) mvs[String(it.id)] = mv;
      var ty = String(it.type || (it.details && it.details.type) || '');
      if (ty === 'Drug') { var ef = findEff(it, 0); if (ef) drugs[String(it.id)] = ef.slice(0, 400); }
    });
    gmSet('item-mv', mvs);
    gmSet('item-drugs', { at: Date.now(), d: drugs });
    gmSet('item-ids', { at: Date.now(), ids: ids });
    return ids;
  }
  async function mfQuote(key, id) {
    var all = gmGet('mk', {}), now = Date.now();
    if (!all || typeof all !== 'object') all = {};
    if (all[id] && now - all[id].at < 45000) return all[id];
    if (!(await mfTake())) throw new Error(T('İstek sınırına yakın, biraz bekle', 'Close to the request limit, wait a moment'));
    var r = await gmFetch('https://api.torn.com/v2/market/' + encodeURIComponent(id) + '/itemmarket?limit=5&key=' + encodeURIComponent(key) + '&comment=torn-helper'), j = await r.json();
    var im = j && j.itemmarket;
    if (!im || !Array.isArray(im.listings)) throw new Error(T('Piyasa verisi alınamadı', 'Could not load market data'));
    var q = { at: Date.now(), avg: Number(im.average_price) || 0, type: String((im.item && im.item.type) || ''), l: im.listings.slice(0, 5).map(function (x) { return { p: Number(x.price) || 0, a: Number(x.amount) || 0 }; }) };
    Object.keys(all).forEach(function (k) { if (now - all[k].at > 120000) delete all[k]; });
    all[id] = q; gmSet('mk', all);
    return q;
  }
  function mfSet(inp, v) {
    var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (d && d.set) d.set.call(inp, String(v)); else inp.value = String(v);
    ['input', 'change', 'keyup'].forEach(function (n) { inp.dispatchEvent(new Event(n, { bubbles: true })); });
  }
  function mfQtyVal(owned) {
    var m = ui.mfQty, n = Math.max(0, Math.floor(Number(ui.mfN) || 0));
    if (m === 'none') return null;
    if (m === 'keep') return Math.max(0, owned - n);
    if (m === 'fixed') return Math.min(n, owned);
    return owned;
  }
  function mfApplyPrice(inp, base, q) {
    var p = Math.round(base - (Number(ui.mfUnder) || 0)), low = false;
    var floor = q.avg > 0 && ui.mfFloor > 0 ? Math.round(q.avg * ui.mfFloor / 100) : 0;
    if (floor && p < floor) { p = floor; low = true; }
    mfSet(inp, Math.max(1, p));
    return low;
  }
  function mfRowId(inp, name) {
    var el = inp;
    for (var i = 0; i < 8 && el.parentElement; i++) {
      el = el.parentElement;
      if (el.querySelectorAll('input[aria-label$=" price"]').length > 1) return '';
      var imgs = el.querySelectorAll('img');
      for (var k = 0; k < imgs.length; k++) {
        var m = String(imgs[k].getAttribute('src') || imgs[k].getAttribute('srcset') || '').match(/\/images\/items\/(\d+)\//);
        if (m && (!imgs[k].alt || imgs[k].alt === name)) return m[1];
      }
    }
    return '';
  }
  async function mfResolve(key, inp, name) {
    var id = mfRowId(inp, name);
    if (id) return id;
    var ids = await mfIds(key);
    return ids[String(name).trim().toLowerCase()] || '';
  }
  async function mfFill(inp, qtyInp, name, pick) {
    var key = keyOk();
    if (!key) throw new Error(T('API anahtarı yok', 'No API key'));
    var id = await mfResolve(key, inp, name);
    if (!id) throw new Error(T('Ürün bulunamadı: ', 'Item not found: ') + name);
    var q = await mfQuote(key, id), note = '';
    var uniq = UNIQUE_TYPES.indexOf(q.type) > -1, base = pick != null ? pick : (ui.mfSrc === 'avg' && !uniq ? q.avg : (q.l[0] && q.l[0].p));
    if (!(base > 0)) throw new Error(T('Fiyat bulunamadı: ', 'No price found: ') + name);
    var low = mfApplyPrice(inp, base, q), shown = Math.max(1, Math.round(base - (Number(ui.mfUnder) || 0)));
    if (low) note = T('Çok düşük ilan var, alt sınır kullanıldı', 'A very low listing exists, used the floor price');
    if (uniq && ui.mfWarn) note = T('Bunu $' + shown.toLocaleString('en-US') + ' fiyatından koydum, en ucuz ilana göre. Silah ve zırhta fiyat kaliteye ve bonuslara bağlıdır, listelemeden önce kendi ürününle karşılaştır.', 'I set this to $' + shown.toLocaleString('en-US') + ', based on the cheapest listing. Weapon and armor prices depend on quality and bonuses, compare with your own item before listing.');
    else if (uniq) note = '';
    if (qtyInp) { var qv = mfQtyVal(Number(qtyInp.getAttribute('data-money')) || 0); if (qv != null) mfSet(qtyInp, qv); }
    return { note: note, q: q, uniq: uniq && !!ui.mfWarn };
  }
  function mfBtnCss(el, bg) { el.style.cssText = 'margin-left:8px;padding:2px 8px;border-radius:6px;border:1px solid rgba(0,0,0,.4);background:' + bg + ';color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;vertical-align:middle;'; }
  function mfPlace() {
    for (var i = mfRecs.length - 1; i >= 0; i--) {
      var r = mfRecs[i];
      if (!document.contains(r.inp)) { r.wrap.remove(); mfMap.delete(r.wrap.firstChild); mfRecs.splice(i, 1); continue; }
      var rc = r.inp.getBoundingClientRect();
      if (!rc.width || !rc.height) { r.wrap.style.display = 'none'; continue; }
      r.wrap.style.display = 'inline-block';
      var w = r.wrap.offsetWidth || 90, h = r.wrap.offsetHeight || 22;
      var left = Math.min(rc.right + 8, window.innerWidth - w - 4);
      r.wrap.style.left = Math.round(left + window.scrollX) + 'px';
      r.wrap.style.top = Math.round(rc.top + window.scrollY + (rc.height - h) / 2) + 'px';
    }
    var fa = root.getElementById('x-fa'), n = mfRecs.length;
    if (fa) { fa.hidden = !n || !ui.mf; fa.textContent = T('Hepsini doldur', 'Fill all') + ' (' + n + ')'; }
  }
  setInterval(function () { if (mfRecs.length) mfPlace(); }, 400);
  window.addEventListener('scroll', function () { if (mfRecs.length) mfPlace(); }, { passive: true });
  window.addEventListener('resize', function () { if (mfRecs.length) mfPlace(); });
  function mfClean() {
    mfRecs = [];
    var els = document.querySelectorAll('.th-wrap, .th-pop');
    for (var i = 0; i < els.length; i++) els[i].remove();
    var ms = document.querySelectorAll('input[data-thfill]');
    for (var j = 0; j < ms.length; j++) ms[j].removeAttribute('data-thfill');
    mfMap = new Map();
    var fa = root.getElementById('x-fa'); if (fa) fa.hidden = true;
  }
  function mfScan() {
    mfTimer = 0;
    if (!ui.mf || !keyOk() || !/sid=ItemMarket/i.test(location.search)) { if (mfMap.size) mfClean(); else { var fa0 = root.getElementById('x-fa'); if (fa0) fa0.hidden = true; } return; }
    var inputs = document.querySelectorAll('input[aria-label$=" price"]'), amounts = document.querySelectorAll('input[aria-label$=" amount"]');
    for (var i = 0; i < inputs.length; i++) {
      (function (inp) {
        if (inp.getAttribute('data-thfill') || inp.type === 'hidden') return;
        var label = String(inp.getAttribute('aria-label') || ''), name = label.slice(0, -6);
        if (!name) return;
        var qty = null;
        for (var k = 0; k < amounts.length; k++) if (amounts[k].getAttribute('aria-label') === name + ' amount' && amounts[k].type !== 'hidden') { qty = amounts[k]; break; }
        inp.setAttribute('data-thfill', '1');
        var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'th-fill'; bt.textContent = T('Doldur', 'Fill'); mfBtnCss(bt, '#2563eb');
        var info = document.createElement('button'); info.type = 'button'; info.className = 'th-info'; info.textContent = '▾'; info.title = T('En ucuz 5 ilan', 'Cheapest 5 listings'); mfBtnCss(info, '#475569');
        var wrap = document.createElement('span'); wrap.className = 'th-wrap';
        wrap.style.cssText = 'position:absolute;z-index:99990;display:none;white-space:nowrap;line-height:1;';
        info.style.marginLeft = '4px'; bt.style.marginLeft = '0';
        wrap.appendChild(bt); wrap.appendChild(info);
        var lk = null, lkKey = name.toLowerCase();
        var lkOn = function () { var m = gmGet('item-lock', {}) || {}; return !!m[lkKey]; };
        var lkPaint = function () { var on = ui.ilk && lkOn(); lk.textContent = on ? '🔒' : '🔓'; lk.style.background = on ? '#b91c1c' : '#475569'; bt.style.opacity = on ? '0.4' : ''; lk.title = on ? T('Kilitli: listelenemez. Açmak için tıkla', 'Locked: cannot be listed. Click to unlock') : T('Bu ürünü yanlışlıkla satmamak için kilitle', 'Lock this item so it is not sold by mistake'); };
        if (ui.ilk) {
          lk = document.createElement('button'); lk.type = 'button'; lk.className = 'th-lock'; mfBtnCss(lk, '#475569'); lk.style.marginLeft = '4px';
          wrap.appendChild(lk); lkPaint();
          lk.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            var m = gmGet('item-lock', {}) || {}; if (m[lkKey]) delete m[lkKey]; else m[lkKey] = 1;
            gmSet('item-lock', m); lkPaint();
            if (m[lkKey] && qty && qty.value) { qty.value = ''; ['input', 'keyup', 'change'].forEach(function (n) { qty.dispatchEvent(new Event(n, { bubbles: true })); }); }
          });
          if (qty) qty.addEventListener('input', function () {
            if (ui.ilk && lkOn() && qty.value) { qty.value = ''; toast(name, T('Bu ürün kilitli, listelenemez.', 'This item is locked and cannot be listed.'), 4000); ['input', 'keyup', 'change'].forEach(function (n) { qty.dispatchEvent(new Event(n, { bubbles: true })); }); }
          }, true);
        }
        document.body.appendChild(wrap);
        mfRecs.push({ inp: inp, wrap: wrap });
        var run = async function (pick) {
          if (ui.ilk && lkOn()) { toast(name, T('Bu ürün kilitli.', 'This item is locked.'), 4000); return null; }
          var old = bt.textContent; bt.textContent = '…';
          try { var r = await mfFill(inp, qty, name, pick); bt.textContent = old; if (r.note) toast(name, r.note, 12000, r.uniq ? { label: T('Bir daha gösterme', "Don't show again"), fn: function () { ui.mfWarn = false; saveUi(); applyUi(); } } : null); return r; }
          catch (e) { bt.textContent = old; toast(name, (e && e.message) || T('Doldurulamadı', 'Could not fill'), 8000); return null; }
        };
        mfMap.set(bt, run);
        bt.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); run(null); });
        info.addEventListener('click', async function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          var old = document.querySelectorAll('.th-pop');
          for (var z = 0; z < old.length; z++) old[z].remove();
          if (info.getAttribute('data-open') === '1') { info.setAttribute('data-open', '0'); return; }
          try {
            var key = keyOk(), id = await mfResolve(key, inp, name);
            if (!id) throw new Error(T('Ürün bulunamadı', 'Item not found'));
            var q = await mfQuote(key, id), pop = document.createElement('div'); pop.className = 'th-pop';
            pop.style.cssText = 'position:absolute;z-index:99999;background:#1f2937;color:#fff;border:1px solid #475569;border-radius:8px;padding:6px;font:12px Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.5);';
            q.l.forEach(function (x) {
              var row = document.createElement('div'); row.style.cssText = 'padding:4px 8px;cursor:pointer;white-space:nowrap;'; row.textContent = '$' + x.p.toLocaleString('en-US') + '  × ' + x.a;
              row.addEventListener('click', function (e2) { e2.preventDefault(); e2.stopPropagation(); pop.remove(); info.setAttribute('data-open', '0'); run(x.p); });
              pop.appendChild(row);
            });
            var rc = info.getBoundingClientRect();
            pop.style.left = (rc.left + window.scrollX) + 'px'; pop.style.top = (rc.bottom + window.scrollY + 4) + 'px';
            document.body.appendChild(pop); info.setAttribute('data-open', '1');
          } catch (e) { toast(name, (e && e.message) || '', 6000); }
        });
      })(inputs[i]);
    }
    mfPlace();
  }
  function mfSoon() { if (!ui.mf || mfTimer) return; mfTimer = setTimeout(mfScan, 350); }
  try { new MutationObserver(mfSoon).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  window.addEventListener('hashchange', function () { mfClean(); mfSoon(); });
  document.addEventListener('click', function (ev) { var p = document.querySelectorAll('.th-pop'); if (p.length && !(ev.target && ev.target.classList && ev.target.classList.contains('th-info'))) for (var i = 0; i < p.length; i++) p[i].remove(); }, true);
  root.getElementById('x-fa').addEventListener('click', async function () {
    if (mfBusy) return;
    mfBusy = true;
    var btns = mfRecs.map(function (r) { return r.wrap.firstChild; }), done = 0;
    for (var i = 0; i < btns.length; i++) { var f = mfMap.get(btns[i]); if (f) { var r = await f(null); if (r) done++; await mfSleep(300); } }
    mfBusy = false;
    toast('Torn-Helper', T(done + ' ürün dolduruldu. Listelemeden önce fiyatları kontrol et.', done + ' items filled. Check the prices before listing.'), 8000);
  });
  setTimeout(mfSoon, 1500);

  /* Kenar çubuğu: bar bağlantıları ve ilaç/booster/tıbbi cooldown süreleri */
  var SB_LINKS = { energy: '/gym.php', nerve: '/item.php#alcohol-items', happy: '/item.php#candy-items', life: '/item.php#medical-items' };
  function sbBarKind(el) {
    var c = ' ' + String(el.className || '') + ' ';
    if (!/ bar___/.test(c) || / chainBar___/.test(c)) return '';
    for (var k in SB_LINKS) if (new RegExp(' ' + k + '___').test(c)) return k;
    return '';
  }
  function sbApply() {
    var st = document.getElementById('th-barstyle');
    if (ui.sbl && !st) {
      st = document.createElement('style'); st.id = 'th-barstyle';
      st.textContent = '[class*="bar___"][class*="energy___"],[class*="bar___"][class*="nerve___"],[class*="bar___"][class*="happy___"],[class*="bar___"][class*="life___"]{cursor:pointer;}';
      document.head.appendChild(st);
    } else if (!ui.sbl && st) st.remove();
    if (!ui.sbcd) { var old = document.getElementById('th-cd'); if (old) old.remove(); }
    else sbCdRender();
    if (!ui.sbad) { var oad = document.getElementById('th-ad'); if (oad) oad.remove(); }
    else sbAdRender();
  }
  document.addEventListener('click', function (ev) {
    if (!ui.sbl || ev.button || ev.defaultPrevented) return;
    var t = ev.target, el = t && t.closest ? t.closest('[class*="bar___"]') : null;
    if (!el || (t.closest && t.closest('a'))) return;
    var k = sbBarKind(el);
    if (!k) return;
    if (k === 'nerve') {
      var bv = el.querySelectorAll('[class*="barValue___"]')[0], cur = bv ? parseInt(String(bv.textContent).replace(/[^\d\/]/g, '').split('/')[0], 10) : NaN;
      location.href = (cur <= 10) ? SB_LINKS.nerve : '/crimes.php';
      return;
    }
    location.href = SB_LINKS[k];
  }, true);
  function sbCdData() { var d = gmGet('sb-cd', null); return d && typeof d === 'object' ? d : null; }
  function sbFmt(s) {
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60, p = function (n) { return (n < 10 ? '0' : '') + n; };
    return h ? h + ':' + p(m) + ':' + p(x) : p(m) + ':' + p(x);
  }
  function sbCdRender() {
    if (!ui.sbcd) return;
    var d = sbCdData(), now = Date.now(), parts = [];
    if (d) [['drug', T('İlaç', 'Drug'), '/item.php#drugs-items', true], ['medical', T('Tıbbi', 'Medical'), '/item.php#medical-items', false], ['booster', T('Booster', 'Booster'), '/item.php#booster-items', false]].forEach(function (c) {
      var left = Math.round(((Number(d[c[0]]) || 0) * 1000 + Number(d.at) - now) / 1000);
      if (left > 0) parts.push({ n: c[1], s: left, href: c[2] });
      else if (c[3]) parts.push({ n: c[1], s: 0, href: c[2] });
    });
    var box = document.getElementById('th-cd'), ul = document.querySelectorAll('[class*="statusIcons___"]')[0];
    if (!parts.length || !ul) { if (box) box.style.display = 'none'; return; }
    if (!box || !box.isConnected) {
      box = document.createElement('div'); box.id = 'th-cd';
      box.style.cssText = 'display:flex;flex-wrap:wrap;gap:2px 8px;padding:3px 4px 4px;font:700 11px Arial,sans-serif;line-height:1.3;';
      ul.parentNode.insertBefore(box, ul.nextSibling);
      box.addEventListener('click', function (ev) { var t = ev.target; if (t && t.getAttribute && t.getAttribute('data-href')) location.href = t.getAttribute('data-href'); });
    }
    box.style.display = 'flex';
    box.textContent = '';
    parts.forEach(function (p) {
      var s = document.createElement('span'); s.textContent = p.s > 0 ? p.n + ' ' + sbFmt(p.s) : p.n + ' ' + T('hazır', 'ready');
      s.style.color = p.s <= 0 ? '#4ade80' : (p.s <= 60 ? '#f59e0b' : '#9ca3af'); s.style.cursor = 'pointer'; s.setAttribute('data-href', p.href);
      box.appendChild(s);
    });
  }
  var sbBusy = false;
  function sbCdPoll(force) {
    if (!ui.sbcd || sbBusy || document.hidden) return;
    var key = keyOk();
    if (!key) return;
    if (!force && !THOST.pollGate('sbcd', 30000)) return;
    if (!rateTake()) return;
    sbBusy = true;
    gmFetch('https://api.torn.com/v2/user/cooldowns?key=' + encodeURIComponent(key) + '&comment=torn-helper').then(function (r) { return r.json(); }).then(function (j) {
      var c = j && (j.cooldowns || j);
      if (!c || j.error || (c.drug == null && c.medical == null && c.booster == null)) return;
      gmSet('sb-cd', { at: Date.now(), drug: Number(c.drug) || 0, medical: Number(c.medical) || 0, booster: Number(c.booster) || 0 });
      sbCdRender();
    }).catch(function () {}).then(function () { sbBusy = false; });
  }
  setInterval(function () { sbCdRender(); }, 1000);
  setInterval(function () { sbCdPoll(false); }, 10000);
  setTimeout(function () { sbApply(); sbCdPoll(false); }, 2000);

  /* Kenar çubuğu: şirket bağımlılığı (company addiction) */
  function sbMyId() {
    var a = document.querySelectorAll('[class*="menuInfoRow___"] a[href*="XID="]')[0], m = a && String(a.getAttribute('href')).match(/XID=(\d+)/);
    return m ? m[1] : '';
  }
  function sbAdRender() {
    if (!ui.sbad) return;
    var d = gmGet('sb-ad', null), chain = document.querySelectorAll('[class*="chainBar___"]')[0], box = document.getElementById('th-ad');
    if (!d || typeof d.v !== 'number' || !chain) { if (box) box.style.display = 'none'; return; }
    if (!box || !box.isConnected) {
      box = document.createElement('div'); box.id = 'th-ad';
      box.style.cssText = 'padding:4px 4px 0;font:700 12px Arial,sans-serif;line-height:1.3;';
      chain.parentNode.insertBefore(box, chain.nextSibling);
    }
    box.style.display = 'block';
    var txt = T('Şirket bağımlılığı: ', 'Company Addiction: ') + d.v;
    if (box.textContent !== txt) { box.textContent = txt; box.style.color = d.v < 0 ? '#f87171' : '#d1d5db'; }
  }
  var sbAdBusy = false;
  function sbAdPoll(force) {
    if (!ui.sbad || sbAdBusy || document.hidden) return;
    var key = keyOk(), id = sbMyId();
    if (!key || !id) return;
    var d = gmGet('sb-ad', null);
    if (!force && d && Date.now() - Number(d.at) < 600000) return;
    if (!force && !THOST.pollGate('sbad', 600000)) return;
    if (!rateTake()) return;
    sbAdBusy = true;
    gmFetch('https://api.torn.com/company/?selections=employees&key=' + encodeURIComponent(key) + '&comment=torn-helper').then(function (r) { return r.json(); }).then(function (j) {
      var e = j && j.company_employees && j.company_employees[id], v = e && e.effectiveness && e.effectiveness.addiction;
      if (typeof v !== 'number') { gmSet('sb-ad', { at: Date.now(), v: null }); return; }
      gmSet('sb-ad', { at: Date.now(), v: v });
      sbAdRender();
    }).catch(function () {}).then(function () { sbAdBusy = false; });
  }
  setInterval(function () { sbAdRender(); sbAdPoll(false); }, 5000);

  /* Item Market ilan listesi: piyasa ortalamasından belirlenen yüzde kadar ucuz ilanları yeşile boya */
  var chpTimer = 0;
  function chpClear() {
    var rows = document.querySelectorAll('li[data-thcheap]');
    for (var i = 0; i < rows.length; i++) { rows[i].removeAttribute('data-thcheap'); rows[i].style.background = ''; rows[i].style.boxShadow = ''; rows[i].title = ''; }
  }
  async function chpScan() {
    chpTimer = 0;
    if (!ui.chp || !keyOk() || !/sid=ItemMarket/i.test(location.search)) { if (document.querySelectorAll('li[data-thcheap]').length) chpClear(); return; }
    var rows = document.querySelectorAll('li[class*="rowWrapper___"]'), byId = {}, list = [];
    for (var i = 0; i < rows.length; i++) {
      var li = rows[i], pr = li.querySelectorAll('[class*="price___"]')[0], im = li.querySelectorAll('img')[0];
      if (!pr || !im || !li.querySelectorAll('[class*="sellerRow___"]').length) continue;
      var m = String(im.getAttribute('src') || '').match(/\/images\/items\/(\d+)\//), price = Number(String(pr.textContent || '').replace(/[^\d]/g, ''));
      if (!m || !(price > 0)) continue;
      list.push({ li: li, id: m[1], price: price });
      byId[m[1]] = 1;
    }
    var ids = Object.keys(byId).slice(0, 6), key = keyOk(), pct = Math.max(1, Number(ui.chpPct) || 10);
    for (var k = 0; k < ids.length; k++) {
      try { var q = await mfQuote(key, ids[k]); byId[ids[k]] = q; } catch (e) { byId[ids[k]] = null; }
    }
    list.forEach(function (r) {
      var q = byId[r.id];
      if (!q || !(q.avg > 0)) return;
      var exact = (q.avg - r.price) / q.avg * 100, off = Math.round(exact);
      if (exact >= pct) {
        if (r.li.getAttribute('data-thcheap') !== String(off)) {
          r.li.setAttribute('data-thcheap', String(off)); r.li.style.background = 'rgba(34,197,94,0.22)'; r.li.style.boxShadow = 'inset 4px 0 0 #22c55e';
          r.li.title = T('Piyasa ortalamasından %' + off + ' ucuz', off + '% below the market average');
        }
      } else if (r.li.hasAttribute('data-thcheap')) { r.li.removeAttribute('data-thcheap'); r.li.style.background = ''; r.li.style.boxShadow = ''; r.li.title = ''; }
    });
  }
  function chpSoon() { if (!ui.chp || chpTimer) return; chpTimer = setTimeout(chpScan, 500); }
  try { new MutationObserver(chpSoon).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  window.addEventListener('hashchange', function () { chpClear(); chpSoon(); });
  setTimeout(chpSoon, 1800);

  /* Kenar çubuğu: puan değeri, OC süresi, virüs sayacı */
  function sbFindNum(o, names, depth) {
    if (!o || typeof o !== 'object' || (depth || 0) > 5) return 0;
    for (var i = 0; i < names.length; i++) { var v = o[names[i]]; if (typeof v === 'number' && v > 0) return v; }
    for (var k in o) { var r = sbFindNum(o[k], names, (depth || 0) + 1); if (r) return r; }
    return 0;
  }
  function sbDur(s) {
    var d = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    if (d) return d + 'd ' + hh + 'h ' + m + 'm';
    if (hh) return hh + 'h ' + m + 'm ' + x + 's';
    return m + 'm ' + x + 's';
  }
  function sbXRender() {
    var d = gmGet('sb-x', null) || {}, now = Date.now(), chain = document.querySelectorAll('[class*="chainBar___"]')[0], box = document.getElementById('th-x');
    var lines = [];
    if (ui.sboc && d.oc) { var l1 = Math.round((d.oc - now) / 1000); lines.push(l1 > 0 ? 'OC: ' + sbDur(l1) : 'OC: ' + T('hazır', 'ready')); }
    if (ui.sbrw && d.rw && d.rw.start) {
      var rs = Math.round((d.rw.start - now) / 1000), re = d.rw.end ? Math.round((d.rw.end - now) / 1000) : 0;
      if (rs > 0) lines.push(T('RW başlıyor: ', 'RW starts in: ') + sbDur(rs));
      else if (d.rw.end && re <= 0) lines.push(T('RW bitti', 'RW ended'));
      else lines.push(T('RW sürüyor: ', 'RW live: ') + sbDur(Math.abs(rs)) + (d.rw.target ? ' · ' + T('hedef ', 'target ') + d.rw.target.toLocaleString('en-US') : '') + (re > 0 ? ' · ' + T('biter ', 'ends ') + sbDur(re) : ''));
    }
    if (ui.sbrm && d.nr) lines.push(T('Nerve refill hazır', 'Nerve refill ready'));
    if (ui.sbrm && d.bk) {
      if (d.bk.none) lines.push(T('Bank: yatırım yok', 'Bank: no investment'));
      else { var bl = Math.round((d.bk.end - now) / 1000); lines.push(bl > 0 ? 'Bank: ' + sbDur(bl) : T('Bank: yatırım bitti', 'Bank: investment done')); }
    }
    if (ui.sbvi && d.vi) { var l2 = Math.round((d.vi - now) / 1000); lines.push(l2 > 0 ? T('Virüs: ', 'Virus: ') + sbDur(l2) : T('Virüs: bitti', 'Virus: done')); }
    if (lines.length && chain) {
      if (!box || !box.isConnected) {
        box = document.createElement('div'); box.id = 'th-x';
        box.style.cssText = 'padding:2px 4px 0;font:700 12px Arial,sans-serif;line-height:1.35;color:#d1d5db;';
        chain.parentNode.insertBefore(box, chain.nextSibling);
      }
      var t = lines.join('\n');
      if (box.getAttribute('data-t') !== t) { box.setAttribute('data-t', t); box.style.whiteSpace = 'pre-line'; box.textContent = t; }
      box.style.display = 'block';
    } else if (box) box.style.display = 'none';
    var rows = document.querySelectorAll('[class*="point-block___"]'), mine = document.getElementById('th-pv');
    var row = null;
    for (var i = 0; i < rows.length; i++) { var nm = rows[i].querySelectorAll('[class*="name___"]')[0]; if (nm && /^\s*Points/i.test(nm.textContent || '')) { row = rows[i]; break; } }
    if (!ui.sbpv || !row || !d.pc) { if (mine) mine.remove(); return; }
    var vv = row.querySelectorAll('[class*="value___"]')[0], pts = vv ? Number(String(vv.textContent).replace(/[^\d]/g, '')) : 0;
    if (!(pts > 0)) { if (mine) mine.remove(); return; }
    if (!mine || !mine.isConnected) { mine = document.createElement('span'); mine.id = 'th-pv'; mine.style.cssText = 'margin-left:6px;font-size:11px;color:#9ca3af;'; vv.parentNode.insertBefore(mine, vv.nextSibling); }
    var tx = '≈ $' + Math.round(pts * d.pc).toLocaleString('en-US');
    if (mine.textContent !== tx) mine.textContent = tx;
    mine.title = T('Puan başına $' + d.pc.toLocaleString('en-US') + ' (en ucuz ilan)', '$' + d.pc.toLocaleString('en-US') + ' per point (cheapest listing)');
  }
  var sbXBusy = false;
  function sbXPoll(force) {
    if ((!ui.sbpv && !ui.sboc && !ui.sbvi && !ui.sbrw && !ui.sbrm) || sbXBusy || document.hidden) return;
    var key = keyOk();
    if (!key) return;
    if (!force && !THOST.pollGate('sbx', 60000)) return;
    var d0 = gmGet('sb-x', null) || {}, now = Date.now(), jobs = [];
    var base = 'https://api.torn.com/', tail = '&key=' + encodeURIComponent(key) + '&comment=torn-helper';
    if (ui.sboc && (force || !d0.ocAt || now - d0.ocAt > 120000)) jobs.push(['oc', base + 'v2/user/organizedcrime?' + tail.slice(1)]);
    if (ui.sbvi && (force || !d0.viAt || now - d0.viAt > 120000)) jobs.push(['vi', base + 'v2/user/virus?' + tail.slice(1)]);
    if (ui.sbrw && (force || !d0.rwAt || now - d0.rwAt > 120000)) jobs.push(['rw', base + 'v2/faction/rankedwars?limit=3' + tail]);
    if (ui.sbrm && (force || !d0.nrAt || now - d0.nrAt > 300000)) jobs.push(['nr', base + 'v2/user/refills?' + tail.slice(1)]);
    if (ui.sbrm && (force || !d0.bkAt || now - d0.bkAt > 300000)) jobs.push(['bk', base + 'v2/user/money?' + tail.slice(1)]);
    if (ui.sbpv && (force || !d0.pcAt || now - d0.pcAt > 300000)) jobs.push(['pc', base + 'market/?selections=pointsmarket' + tail]);
    if (!jobs.length) return;
    sbXBusy = true;
    var p = Promise.resolve();
    jobs.forEach(function (jb) {
      p = p.then(function () {
        if (!rateTake()) return;
        return gmFetch(jb[1]).then(function (r) { return r.json(); }).then(function (j) {
          var d = gmGet('sb-x', null) || {}, ts = Date.now();
          if (!j || j.error) { d[jb[0] + 'At'] = ts; gmSet('sb-x', d); return; }
          if (jb[0] === 'oc') { var v = sbFindNum(j, ['ready_at']); d.oc = v ? (v < 1e12 ? v * 1000 : v) : 0; }
          if (jb[0] === 'nr') {
            var rf = j.refills || j, nv = rf && rf.nerve;
            /* user/refills: nerve true = bugün kullanıldı (hazır değil). Nesne gelirse used/available alanına bak. */
            var nrReady = 0;
            if (nv === false) nrReady = 1;
            else if (nv && typeof nv === 'object') { if (nv.used === false || nv.available === true) nrReady = 1; }
            d.nr = nrReady;
            var ev = rf && rf.energy, erReady = 0;
            if (ev === false) erReady = 1; else if (ev && typeof ev === 'object') { if (ev.used === false || ev.available === true) erReady = 1; }
            d.er = erReady;
          }
          if (jb[0] === 'bk') {
            var cb = (function f(o, dp) { if (!o || typeof o !== 'object' || dp > 4) return undefined; if ('city_bank' in o) return o.city_bank; for (var q in o) { var r = f(o[q], dp + 1); if (r !== undefined) return r; } return undefined; })(j, 0);
            if (cb === undefined) d.bk = null;
            else if (!cb || typeof cb !== 'object' || !(Number(cb.amount) > 0 || sbFindNum(cb, ['until', 'time_left', 'end', 'ready_at']))) d.bk = { none: true };
            else {
              var tl = sbFindNum(cb, ['until', 'time_left', 'end', 'ready_at']);
              d.bk = { end: tl > 1e9 ? (tl < 1e12 ? tl * 1000 : tl) : ts + tl * 1000 };
            }
          }
          if (jb[0] === 'rw') {
            var wl = j.rankedwars || j.rankedwars_list || [], pick = null; d.rw = null;
            if (Array.isArray(wl)) wl.forEach(function (w) { if (!pick && w && !Number(w.winner) && (!Number(w.end) || Number(w.end) * 1000 > ts - 3600000)) pick = w; });
            if (pick) d.rw = { start: Number(pick.start) * 1000, end: Number(pick.end) > 0 ? Number(pick.end) * 1000 : 0, target: Number(pick.target) || 0 };
          }
          if (jb[0] === 'vi') { var u = sbFindNum(j, ['until', 'ready_at', 'end']); d.vi = u ? (u < 1e12 ? u * 1000 : u) : 0; }
          if (jb[0] === 'pc') {
            var pm = j.pointsmarket || j.points_market || j, best = 0;
            Object.keys(pm || {}).forEach(function (k) { var c = pm[k] && Number(pm[k].cost); if (c > 0 && (!best || c < best)) best = c; });
            d.pc = best;
          }
          d[jb[0] + 'At'] = ts; gmSet('sb-x', d);
        }).catch(function () {});
      });
    });
    p.then(function () { sbXBusy = false; sbXRender(); });
  }
  setInterval(function () { sbXRender(); sbXPoll(false); }, 1000);

  /* Eşyalar sayfası: ilaçların etkisini ürün adının yanına yaz */
  var ddTimer = 0;
  async function ddScan() {
    ddTimer = 0;
    if (!ui.dd || !keyOk() || !/\/item\.php/i.test(location.pathname)) return;
    var nodes = document.querySelectorAll('.name-wrap .name'), todo = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.parentNode.querySelector('.th-dd')) continue;
      var row = n.closest('.title') || n.parentNode, im = row.querySelectorAll('img')[0], m = im && String(im.getAttribute('src') || '').match(/\/images\/items\/(\d+)\//);
      if (m) todo.push({ n: n, id: m[1] });
    }
    if (!todo.length) return;
    var info = gmGet('item-drugs', null);
    if (!info || !info.d || Date.now() - info.at > 86400000) { try { await mfIds(keyOk()); } catch (e) {} info = gmGet('item-drugs', null); }
    var d = info && info.d;
    if (!d) return;
    todo.forEach(function (t) {
      var ef = d[t.id];
      if (!ef || t.n.parentNode.querySelector('.th-dd')) return;
      var sp = document.createElement('span'); sp.className = 'th-dd';
      sp.style.cssText = 'display:inline-block;vertical-align:bottom;max-width:min(46vw,420px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin-left:8px;font-size:11px;font-weight:400;color:#9ca3af;';
      var ef1 = String(ef).replace(/\s+/g, ' ').trim();
      sp.textContent = '· ' + ef1; sp.title = ef;
      t.n.parentNode.insertBefore(sp, t.n.nextSibling);
    });
  }
  function ddSoon() { if (!ui.dd || ddTimer) return; ddTimer = setTimeout(ddScan, 600); }
  try { new MutationObserver(ddSoon).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  window.addEventListener('hashchange', ddSoon);
  setTimeout(ddSoon, 1800);

  /* Kenar çubuğu: notlar, özel bağlantılar, ikonları gizle */
  var sbSaveT = 0;
  function sbInput(tag, ph) {
    var e = document.createElement(tag); if (ph) e.placeholder = ph;
    e.style.cssText = 'box-sizing:border-box;width:100%;background:#111;color:#e5e7eb;border:1px solid #374151;border-radius:4px;padding:4px 6px;font:12px Arial,sans-serif;margin-top:4px;';
    e.addEventListener('keydown', function (ev) { ev.stopPropagation(); });
    e.addEventListener('keyup', function (ev) { ev.stopPropagation(); });
    return e;
  }
  function sbDet(title) {
    var d = document.createElement('details'), s = document.createElement('summary');
    d.style.cssText = 'padding:4px 6px;font:700 12px Arial,sans-serif;color:#d1d5db;'; s.textContent = title; s.style.cursor = 'pointer';
    d.appendChild(s); return d;
  }
  function sbLinks() { var l = gmGet('sb-links', []); return Array.isArray(l) ? l : []; }
  function sbLinksFill(wrap) {
    wrap.textContent = '';
    sbLinks().forEach(function (l, i) {
      var row = document.createElement('div'); row.style.cssText = 'display:flex;justify-content:space-between;gap:6px;padding:2px 0;font:12px Arial,sans-serif;';
      var a = document.createElement('a'); a.href = l.u; a.textContent = l.n; a.style.cssText = 'color:#60a5fa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      var x = document.createElement('span'); x.textContent = '×'; x.title = T('Sil', 'Remove'); x.style.cssText = 'cursor:pointer;color:#9ca3af;padding:0 4px;';
      x.addEventListener('click', function () { var ls = sbLinks(); ls.splice(i, 1); gmSet('sb-links', ls); sbLinksFill(wrap); });
      row.appendChild(a); row.appendChild(x); wrap.appendChild(row);
    });
  }
  function sbNotesApply() {
    var st = document.getElementById('th-hideicons');
    if (ui.sbhi && !st) { st = document.createElement('style'); st.id = 'th-hideicons'; st.textContent = '[class*="statusIcons___"]{display:none !important;}'; document.head.appendChild(st); }
    else if (!ui.sbhi && st) st.remove();
    var ui0 = document.querySelectorAll('[class*="userInformation___"]')[0], box = document.getElementById('th-sbx2');
    if (!ui0 || (!ui.sbnote && !ui.sblk)) { if (box) box.remove(); return; }
    if (box && box.isConnected && box.getAttribute('data-n') === (ui.sbnote ? '1' : '0') + (ui.sblk ? '1' : '0') + T('t', 'e')) return;
    if (box) box.remove();
    box = document.createElement('div'); box.id = 'th-sbx2'; box.setAttribute('data-n', (ui.sbnote ? '1' : '0') + (ui.sblk ? '1' : '0') + T('t', 'e'));
    box.style.cssText = 'border-top:1px solid rgba(255,255,255,.12);margin-top:6px;';
    if (ui.sbnote) {
      var dn = sbDet(T('Notlar', 'Notes')), ta = sbInput('textarea'); ta.rows = 5; ta.style.resize = 'vertical';
      var cur = gmGet('sb-notes', ''); ta.value = typeof cur === 'string' ? cur : '';
      ta.addEventListener('input', function () { clearTimeout(sbSaveT); sbSaveT = setTimeout(function () { gmSet('sb-notes', ta.value.slice(0, 4000)); }, 400); });
      dn.appendChild(ta); box.appendChild(dn);
    }
    if (ui.sblk) {
      var dl = sbDet(T('Bağlantılar', 'Links')), lw = document.createElement('div'), nm = sbInput('input', T('Ad', 'Name')), ur = sbInput('input', 'https://www.torn.com/...'), ad = document.createElement('button');
      ad.type = 'button'; ad.textContent = T('Ekle', 'Add'); ad.style.cssText = 'margin-top:4px;padding:3px 10px;border-radius:4px;border:1px solid #374151;background:#1f2937;color:#e5e7eb;font:700 12px Arial,sans-serif;cursor:pointer;';
      ad.addEventListener('click', function () {
        var n = nm.value.trim().slice(0, 30), u = ur.value.trim();
        if (/^\//.test(u)) u = 'https://www.torn.com' + u;
        if (!n || !/^https:\/\/[^\s]+$/i.test(u)) { ur.style.borderColor = '#ef4444'; return; }
        ur.style.borderColor = '#374151';
        var ls = sbLinks(); if (ls.length >= 12) ls.shift(); ls.push({ n: n, u: u }); gmSet('sb-links', ls);
        nm.value = ''; ur.value = ''; sbLinksFill(lw);
      });
      sbLinksFill(lw); dl.appendChild(lw); dl.appendChild(nm); dl.appendChild(ur); dl.appendChild(ad); box.appendChild(dl);
    }
    ui0.appendChild(box);
  }
  setInterval(sbNotesApply, 2000);
  setTimeout(sbNotesApply, 1500);

  /* Kenar çubuğu Areas: gym ve gazete vurgusunu gizle, listeyi daralt, sayfayı sola yasla */
  function sbStrip(el) {
    if (!el) return;
    var toks = String(el.className || '').split(/\s+/).filter(function (c) { return c && !/^(attention|highlight|new)___/i.test(c); });
    var nc = toks.join(' ');
    if (nc !== String(el.className || '').trim()) el.className = nc;
    var ic = el.querySelectorAll('[class*="defaultIcon___"]');
    for (var i = 0; i < ic.length; i++) {
      var t2 = String(ic[i].className).split(/\s+/).filter(function (c) { return c && !/^(blue|green|red|orange|yellow)___/i.test(c); }).join(' ');
      if (t2 !== String(ic[i].className).trim()) ic[i].className = t2;
    }
  }
  function sbAreasApply() {
    if (ui.sbhg) sbStrip(document.getElementById('nav-gym'));
    if (ui.sbhn) sbStrip(document.getElementById('nav-newspaper'));
    var al = document.getElementById('th-alft');
    if (ui.alft && !al) { al = document.createElement('style'); al.id = 'th-alft'; al.textContent = '#mainContainer{margin-left:0 !important;margin-right:auto !important;}'; document.head.appendChild(al); }
    else if (!ui.alft && al) al.remove();
    var tu = document.getElementById('th-hdtu');
    if (ui.hdtu && !tu) { tu = document.createElement('style'); tu.id = 'th-hdtu'; tu.textContent = '.tutorial-switcher,.tutorial-cont{display:none !important;}'; document.head.appendChild(tu); }
    else if (!ui.hdtu && tu) tu.remove();
    var lu = document.getElementById('th-hdlu'), onLu = /\/level2\.php/i.test(location.pathname);
    if (ui.hdlu && !onLu && !lu) { lu = document.createElement('style'); lu.id = 'th-hdlu'; lu.textContent = 'a[href*="level2.php"]{display:none !important;}'; document.head.appendChild(lu); }
    else if ((!ui.hdlu || onLu) && lu) lu.remove();
    var lv = document.getElementById('th-hdlv');
    if (ui.hdlv && !lv) { lv = document.createElement('style'); lv.id = 'th-hdlv'; lv.textContent = '#top-page-links-list a.quit-job{display:none !important;}'; document.head.appendChild(lv); }
    else if (!ui.hdlv && lv) lv.remove();
    var area = document.querySelectorAll('[class*="areas___"]')[0], tg = document.getElementById('th-ca');
    if (!ui.sbca || !area) { if (tg) tg.remove(); if (area) area.style.display = ''; return; }
    if (!tg || !tg.isConnected) {
      tg = document.createElement('div'); tg.id = 'th-ca';
      tg.style.cssText = 'cursor:pointer;padding:3px 8px;font:700 11px Arial,sans-serif;color:#9ca3af;text-align:right;';
      tg.addEventListener('click', function () { ui.caOpen = !ui.caOpen; saveUi(); sbAreasApply(); });
      area.parentNode.insertBefore(tg, area);
    }
    tg.textContent = ui.caOpen ? T('▲ Alanları daralt', '▲ Collapse areas') : T('▼ Alanları aç', '▼ Expand areas');
    area.style.display = ui.caOpen ? '' : 'none';
  }
  setInterval(sbAreasApply, 1500);
  setTimeout(sbAreasApply, 1200);

  /* Trade sayfası: bitiş süresini saniyeli geri sayıma çevir */
  function trTick() {
    var old = document.querySelectorAll('.th-tt');
    if (!ui.trtm || !/\/trade\.php/i.test(location.pathname)) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    var msgs = document.querySelectorAll('.info-msg .msg'), now = Date.now();
    for (var i = 0; i < msgs.length; i++) {
      var el = msgs[i], tx = '';
      for (var c = 0; c < el.childNodes.length; c++) if (el.childNodes[c].nodeType === 3) tx += el.childNodes[c].nodeValue;
      var m = tx.match(/expires in\s+(?:(\d+)\s+days?[, ]*(?:and\s+)?)?(?:(\d+)\s+hours?[, ]*(?:and\s+)?)?(?:(\d+)\s+minutes?)?/i);
      if (!m || (m[1] == null && m[2] == null && m[3] == null)) continue;
      var key = tx.replace(/\s+/g, ' ').trim();
      if (!el._thB || el._thB.k !== key) el._thB = { k: key, at: now, s: (Number(m[1]) || 0) * 86400 + (Number(m[2]) || 0) * 3600 + (Number(m[3]) || 0) * 60 + 30 };
      var left = Math.max(0, el._thB.s - Math.round((now - el._thB.at) / 1000)), sp = el.querySelector('.th-tt');
      if (!sp) { sp = document.createElement('span'); sp.className = 'th-tt'; sp.style.cssText = 'margin-left:10px;font-weight:700;color:#fbbf24;'; el.appendChild(sp); }
      var end = new Date(el._thB.at + el._thB.s * 1000), p = function (n) { return (n < 10 ? '0' : '') + n; };
      var hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60), ss = left % 60;
      sp.textContent = '≈ ' + (hh > 0 ? hh + ':' : '') + p(mm) + ':' + p(ss) + '  (' + T('bitiş ', 'ends ') + p(end.getHours()) + ':' + p(end.getMinutes()) + ')';
    }
  }
  setInterval(trTick, 1000);

  /* Trade: iki tarafın toplam değerini yaz (eşya piyasa değeri + para) */
  var trvBusy = false;
  async function trvTick() {
    var old = document.querySelectorAll('.th-trv');
    if (!ui.trvl || !/\/trade\.php/i.test(location.pathname) || !document.querySelectorAll('.trade-cont .user').length) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    if (trvBusy) return;
    var key = keyOk();
    if (!key) return;
    var sides = document.querySelectorAll('.trade-cont .user');
    for (var si = 0; si < sides.length; si++) {
      var side = sides[si], cont = side.querySelectorAll('ul.cont')[0];
      if (!cont) continue;
      var lis = cont.children, items = [], money = 0, hasProp = false, sig = '';
      for (var li = 0; li < lis.length; li++) {
        var names = lis[li].querySelectorAll('.desc .name');
        for (var ni = 0; ni < names.length; ni++) {
          var nm = names[ni], tx = String(nm.textContent || '').replace(/\s+/g, ' ').trim();
          if (!tx || /(^| )inactive( |$)/.test(nm.className)) continue;
          sig += tx + '|';
          if (li === 0) { var mm = tx.replace(/[^\d]/g, ''); if (mm) money += Number(mm); }
          else if (li === 1) { var im = tx.match(/^(.*?)\s+x(\d+)$/i); items.push({ n: (im ? im[1] : tx).trim(), q: im ? Number(im[2]) : 1 }); }
          else hasProp = true;
        }
      }
      var box = side.querySelectorAll('.th-trv')[0];
      if (!box) { box = document.createElement('div'); box.className = 'th-trv'; box.style.cssText = 'padding:6px 8px;font:700 12px Arial,sans-serif;color:#fbbf24;'; cont.parentNode.insertBefore(box, cont.nextSibling); }
      if (box.getAttribute('data-s') === sig) continue;
      box.setAttribute('data-s', sig);
      if (!sig) { box.textContent = ''; continue; }
      trvBusy = true;
      try {
        var ids = await mfIds(key), mvs = gmGet('item-mv', {}) || {}, tot = 0, miss = 0;
        for (var ii = 0; ii < items.length; ii++) {
          var id = ids[items[ii].n.toLowerCase()], v = id ? mvs[id] : 0;
          if (!v && id) { try { var qq = await mfQuote(key, id); v = qq.avg || (qq.l[0] && qq.l[0].p) || 0; } catch (e) {} }
          if (v) tot += v * items[ii].q; else miss++;
        }
        var all = tot + money;
        box.textContent = T('Toplam ≈ $', 'Total ≈ $') + all.toLocaleString('en-US') + (money ? ' (' + T('para $', 'cash $') + money.toLocaleString('en-US') + ')' : '') + (miss ? ' · ' + miss + T(' eşya fiyatsız', ' items unpriced') : '') + (hasProp ? ' · ' + T('mülk dahil değil', 'properties not included') : '');
      } catch (e) { box.removeAttribute('data-s'); }
      trvBusy = false;
    }
  }
  setInterval(trvTick, 2500);

  /* Gym: uzman gymlerin (specialist) açılması için eksik stat hesabı */
  var GYS = [
    { k: 'bal', n: 'Balboas Gym', t: 'pair', a: ['defense', 'dexterity'], b: ['strength', 'speed'] },
    { k: 'fro', n: 'Frontline Fitness', t: 'pair', a: ['strength', 'speed'], b: ['defense', 'dexterity'] },
    { k: 'g3k', n: 'Gym 3000', t: 'one', a: 'strength' },
    { k: 'iso', n: "Mr. Isoyamas", t: 'one', a: 'defense' },
    { k: 'reb', n: 'Total Rebound', t: 'one', a: 'speed' },
    { k: 'eli', n: 'Elites', t: 'one', a: 'dexterity' }
  ], GYS_TR = { strength: 'Strength', defense: 'Defense', speed: 'Speed', dexterity: 'Dexterity' };
  function gysStats() {
    var lis = document.querySelectorAll('#gymroot ul[class*="properties___"] > li'), st = {}, ok = 0;
    for (var i = 0; i < lis.length; i++) {
      var c = String(lis[i].className || ''), v = lis[i].querySelectorAll('[class*="propertyValue___"]')[0];
      for (var k in GYS_TR) if (c.indexOf(k + '___') === 0 || c.indexOf(' ' + k + '___') >= 0) { var n = v ? Number(String(v.textContent).replace(/[^\d]/g, '')) : 0; if (n > 0) { st[k] = n; ok++; } }
    }
    return ok === 4 ? st : null;
  }
  function gysCalc(g, st) {
    var f = function (n) { return Math.round(n).toLocaleString('en-US'); };
    if (g.t === 'pair') {
      var A = st[g.a[0]] + st[g.a[1]], B = st[g.b[0]] + st[g.b[1]], need = Math.ceil(B * 1.25) - A;
      return need <= 0 ? { ok: true, tx: '✓ ' + T('şartı sağlıyor (%' + Math.round((A / B - 1) * 100) + ' fazla)', 'requirement met (' + Math.round((A / B - 1) * 100) + '% higher)') }
        : { ok: false, tx: T('eksik: ', 'missing: ') + f(need) + ' (' + GYS_TR[g.a[0]] + ' + ' + GYS_TR[g.a[1]] + ' ' + T('toplamına', 'combined') + ')' };
    }
    var sec = 0, o = Object.keys(GYS_TR); for (var i = 0; i < o.length; i++) if (o[i] !== g.a && st[o[i]] > sec) sec = st[o[i]];
    var nd = Math.ceil(sec * 1.25) - st[g.a];
    return nd <= 0 ? { ok: true, tx: '✓ ' + T('şartı sağlıyor (%' + Math.round((st[g.a] / sec - 1) * 100) + ' fazla)', 'requirement met (' + Math.round((st[g.a] / sec - 1) * 100) + '% higher)') }
      : { ok: false, tx: T('eksik: ', 'missing: ') + f(nd) + ' ' + GYS_TR[g.a] + ' (' + T('hedef ', 'target ') + f(Math.ceil(sec * 1.25)) + ')' };
  }
  function gysConflict(sel) {
    var singles = sel.filter(function (g) { return g.t === 'one'; }), pairs = sel.filter(function (g) { return g.t === 'pair'; });
    if (singles.length > 1) return singles[0].n + ' + ' + singles[1].n;
    if (pairs.length > 1) return pairs[0].n + ' + ' + pairs[1].n;
    return '';
  }
  var GYS_SH = { strength: 'Str', defense: 'Def', speed: 'Spd', dexterity: 'Dex' };
  function gysStatLines(chosen, st) {
    var f = function (n) { return Math.round(n).toLocaleString('en-US'); }, out = { strength: [], defense: [], speed: [], dexterity: [] };
    chosen.forEach(function (g) {
      if (g.t === 'one') {
        var X = g.a, sec = 0; for (var q in GYS_TR) if (q !== X && st[q] > sec) sec = st[q];
        var mn = Math.ceil(sec * 1.25), met = st[X] >= mn;
        out[X].push(met ? { ok: true, tx: '✓ ' + g.n } : { ok: false, tx: g.n + ': −' + f(mn - st[X]) });
        if (met) for (var o in GYS_TR) if (o !== X) out[o].push({ ok: true, tx: g.n + ': +' + f(Math.floor(st[X] / 1.25) - st[o]) });
      } else {
        var A = st[g.a[0]] + st[g.a[1]], B = st[g.b[0]] + st[g.b[1]], mA = Math.ceil(B * 1.25), m2 = A >= mA;
        g.a.forEach(function (x) { out[x].push(m2 ? { ok: true, tx: '✓ ' + g.n } : { ok: false, tx: g.n + ': −' + f(mA - A) }); });
        if (m2) g.b.forEach(function (x) { out[x].push({ ok: true, tx: g.n + ': +' + f(Math.floor(A / 1.25) - B) }); });
      }
    });
    return out;
  }
  var gybBusy = false, GYB_SRC = { faction_perks: ['fraksiyon', 'faction'], education_perks: ['eğitim', 'education'], property_perks: ['mülk', 'property'], job_perks: ['iş', 'job'], book_perks: ['kitap', 'book'], stock_perks: ['hisse', 'stock'], merit_perks: ['merit', 'merit'], enhancer_perks: ['enhancer', 'enhancer'], faction: ['fraksiyon', 'faction'], education: ['eğitim', 'education'], property: ['mülk', 'property'] };
  async function gybLoad() {
    var c = gmGet('gym-perks2', null);
    if (gybBusy || !keyOk() || (c && c.en && c.x && Date.now() - c.at < 3600000) || (c && c.fail && Date.now() - c.fail < 600000)) return;
    gybBusy = true;
    try {
      var out = [], seen = {};
      function walk(o, src, d) {
        if (!o || d > 5) return;
        if (typeof o === 'string') { if (!seen[o]) { seen[o] = 1; out.push([src, o]); } return; }
        if (Array.isArray(o)) { o.forEach(function (x) { walk(x, src, d + 1); }); return; }
        if (typeof o === 'object') Object.keys(o).forEach(function (k) {
          var v = o[k];
          if (typeof v === 'string' && !/^(ability|description|effect|perk|bonus|text)$/i.test(k)) return;
          walk(v, GYB_SRC[k] ? k : src, d + 1);
        });
      }
      var j = null;
      try { j = await prApi('user/perks'); } catch (e0) { j = null; }
      if (j && !j.error) walk(j, '', 0);
      try { var kk = keyOk(); var j1 = await (await gmFetch('https://api.torn.com/user/?selections=perks&comment=torn-helper&key=' + encodeURIComponent(kk))).json(); if (j1 && !j1.error) walk(j1, '', 0); } catch (e1) {}
      try { var ju = await prApi('faction/upgrades'); if (ju && !ju.error) walk(ju, 'faction_perks', 0); } catch (e2) {}
      var gm = out.filter(function (x) { return /%/.test(x[1]) && /gym|steadfast|strength|defense|speed|dexterity/i.test(x[1]); });
      var en = out.filter(function (x) { return /energy (drink|can)/i.test(x[1]) && !/cooldown/i.test(x[1]); });
      var xx = out.filter(function (x) { return /energy (drink|can)|alcohol|candy/i.test(x[1]) && !/cool ?down/i.test(x[1]); });
      gmSet('gym-perks2', { at: Date.now(), en: en, x: xx, d: gm, n: out.length, all: out.map(function (x) { return x[0] + ': ' + x[1]; }).slice(0, 80) });
      try { console.log('[torn-helper] gym perks', gm, out.length); } catch (e3) {}
    } catch (e) { gmSet('gym-perks2', { at: (c && c.at) || 0, d: c && c.d, en: (c && c.en) || [], fail: Date.now(), err: String((e && e.message) || e), x: (c && c.x) || [] }); }
    gybBusy = false;
  }
  function gybFor(stat) {
    var c = gmGet('gym-perks2', null); if (!c || !c.d || !c.d.length) return null;
    var tot = 0, by = {};
    c.d.forEach(function (x) {
      if (!/gain/i.test(x[1]) || /working|crime|racing|skill|point|nerve|merit|reward/i.test(x[1])) return;
      var m = /(\d+(?:\.\d+)?)\s*%/.exec(x[1]); if (!m) return;
      var w = /strength|defense|speed|dexterity/i.exec(x[1]);
      if (w && w[0].toLowerCase() !== stat) return;
      var v = Number(m[1]), sn = GYB_SRC[x[0]] ? T(GYB_SRC[x[0]][0], GYB_SRC[x[0]][1]) : T('diğer', 'other');
      tot += v; by[sn] = (by[sn] || 0) + v;
    });
    if (!tot) return null;
    var parts = Object.keys(by).map(function (k) { return k + ' +' + Math.round(by[k] * 100) / 100 + '%'; });
    return { ok: true, c: '#7dd3fc', tx: T('Bonus: +', 'Bonus: +') + Math.round(tot * 100) / 100 + '% (' + parts.join(', ') + ')' };
  }
  /* Esya sayfasi: enerji icecekleri icin bonuslu E (taban degerler Torn wiki) */
  var ENR = { 'goose juice': 5, 'damp valley': 10, 'crocozade': 15, 'munster': 20, 'santa shooters': 20, 'red cow': 25, 'rockstar rudolph': 25, 'taurine elite': 30, 'x-mass': 30 };
  /* Alkol (nerve) ve seker (happy) taban degerleri: Torn wiki */
  var ALC = { 'bottle of beer': 1, 'bottle of champagne': 1, 'bottle of sake': 1, 'bottle of tequila': 1, 'bottle of kandy kane': 2, 'bottle of pumpkin brew': 2, 'glass of beer': 2, 'bottle of christmas cocktail': 3, 'bottle of minty mayhem': 3, 'bottle of wicked witch': 3, 'bottle of mistletoe madness': 4, 'bottle of stinky swamp punch': 4, 'bottle of christmas spirit': 5, 'bottle of green stout': 5, 'bottle of moonshine': 5 };
  var CND = { 'box of bon bons': 25, 'box of chocolate bars': 25, 'bag of bon bons': 25, 'bag of chocolate kisses': 25, 'box of sweet hearts': 25, 'lollipop': 25, 'box of extra strong mints': 25, 'big box of chocolate bars': 35, 'bag of candy kisses': 50, 'chocolate egg': 50, 'bag of bloody eyeballs': 75, 'bag of tootsie rolls': 75, 'bag of reindeer droppings': 100, 'bag of chocolate truffles': 100, 'bag of sherbet': 150, 'bag of humbugs': 150, 'pixie sticks': 150, 'jawbreaker': 150, 'birthday cupcake': 250 };
  var ENR_RE = { e: /energy (drink|can)/i, a: /alcohol/i, c: /candy/i };
  function enrMult(cat) {
    var c = gmGet('gym-perks2', null), m = 1, by = [], list = ((c && (c.x || c.en)) || []), re = ENR_RE[cat || 'e'];
    list.forEach(function (x) {
      if (!re.test(x[1]) || /cool ?down/i.test(x[1])) return;
      var pc = /(\d+(?:\.\d+)?)\s*%/.exec(x[1]), f = pc ? 1 + Number(pc[1]) / 100 : (/doubl|2x|x2/i.test(x[1]) ? 2 : 1);
      if (f === 1) return;
      m *= f; var sn = GYB_SRC[x[0]] ? T(GYB_SRC[x[0]][0], GYB_SRC[x[0]][1]) : T('diğer', 'other');
      by.push(sn + ' ×' + Math.round(f * 100) / 100);
    });
    if (cat === 'c') { var d = new Date(); if (d.getUTCMonth() === 10 && d.getUTCDate() >= 13 && d.getUTCDate() <= 15) { m *= 3; by.push(T('etkinlik ×3', 'event ×3')); } }
    return { m: m, by: by, ok: !!(c && (c.x || c.en)) };
  }
  function enrTick() {
    if (!/item\.php/.test(location.pathname)) return;
    var root = document.querySelector('.main-items-cont-wrap') || document.body; if (!root) return;
    gybLoad();
    var mus = { e: enrMult('e'), a: enrMult('a'), c: enrMult('c') };
    var els = root.querySelectorAll('li[data-item]');
    for (var i = 0; i < els.length; i++) {
      var li = els[i], nmEl = li.querySelector('.name-wrap .name') || li.querySelector('.name');
      var raw = nmEl ? (nmEl.textContent || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase() : '', key = raw.replace(/^can of\s+/, ''), base = ENR[key], cat = 'e', ic = '⚡', un = ' E';
      if (!base && ALC[raw]) { base = ALC[raw]; cat = 'a'; ic = '🍺'; un = T(' nerve', ' nerve'); }
      else if (!base && CND[raw]) { base = CND[raw]; cat = 'c'; ic = '😊'; un = T(' happy', ' happy'); }
      var ex = li.querySelector('.th-enr');
      if (!base) { if (ex) ex.remove(); continue; }
      var mu = mus[cat], q = Number(li.getAttribute('data-qty')) || 1;
      var tot = Math.round(base * mu.m * 100) / 100;
      var txt = ic + ' ' + base + (mu.m !== 1 ? ' → ' + tot : '') + un + (q > 1 ? ' (×' + q + ' = ' + Math.round(tot * q * 100) / 100 + ')' : '') + (mu.by.length ? ' [' + mu.by.join(', ') + ']' : (mu.ok ? '' : ' …'));
      if (ex && ex.getAttribute('data-s') === txt) continue;
      if (!ex) {
        ex = document.createElement('span'); ex.className = 'th-enr';
        ex.style.cssText = 'margin-left:10px;color:#fbbf24;font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none;';
        nmEl.parentNode.insertBefore(ex, nmEl.nextSibling);
      }
      ex.setAttribute('data-s', txt); ex.textContent = txt;
    }
  }
  setInterval(enrTick, 1500);

  /* Esya sayfasi: kitaplarin yanina kisa etki ozeti (Torn API esya aciklamasindaki effect alani; Turkce ozet bilinen kaliplar icin, aksi halde Ingilizce metin) */
  function bkxKey(n) { return String(n).replace(/^\s*book\s*:\s*/i, '').trim().toLowerCase(); }
  var BKX_KIND = { 'alcohol': 'Alkol', 'energy drink': 'Enerji içeceği', 'candy': 'Şeker', 'medical': 'Medical', 'drug': 'Drug', 'booster': 'Booster', 'consumable': 'Tüketilebilir', 'nerve': 'Nerve', 'happiness': 'Happy', 'happy': 'Happy', 'life': 'Life', 'energy': 'Enerji' };
  var BKX_R = [
    [/doubles? (alcohol|energy drink|candy) effects?/i, function (m, a) { return BKX_KIND[a.toLowerCase()] + ' etkisi ×2'; }],
    [/reduces? all consumable cooldowns? by (\d+)%/i, 'Tüm tüketilebilir cooldownlar −%$1'],
    [/reduces? (medical|drug|booster|alcohol|candy|energy drink) cooldowns? by (\d+)%/i, function (m, a, p) { return BKX_KIND[a.toLowerCase()] + ' cooldown −%' + p; }],
    [/doubles? (nerve|happiness|happy|life|energy) regeneration/i, function (m, a) { return BKX_KIND[a.toLowerCase()] + ' yenilenmesi ×2'; }],
    [/happiness can regenerate above (the )?maximum/i, 'Happy maksimumun üstüne çıkabilir'],
    [/no drug addiction/i, 'Uyuşturucu bağımlılığı artmaz'],
    [/reduces? travel times? by (\d+)%/i, 'Uçuş süresi −%$1'],
    [/reduces? (hospital|jail) times? by (\d+)%/i, function (m, a, p) { return (a.toLowerCase() === 'jail' ? 'Hapis' : 'Hastane') + ' süresi −%' + p; }],
    [/increases? (strength|defense|speed|dexterity) by (\d+)%/i, '$1 +%$2'],
    [/improves (\w+) crime exp & skill gains by (\d+)%/i, '$1 crime exp ve skill +%$2'],
    [/increases? travel capacity by \+?(\d+)/i, 'Uçuş kapasitesi +$1'],
    [/improves success rate for the (.+?) crime in crimes 1\.0/i, '$1 crime başarı oranı artar (Crimes 1.0)']
  ];
  function bkxFirst(en) { var s = String(en).trim(), m = /^(.+?[a-z0-9%)])\.\s+[A-Z]/.exec(s); return (m ? m[1] : s).replace(/\.\s*$/, ''); }
  function bkxTr(en) {
    var s = bkxFirst(en), hit = false;
    BKX_R.forEach(function (r) { var n = s.replace(r[0], r[1]); if (n !== s) { hit = true; s = n; } });
    return hit ? s.replace(/\s*\bfor (\d+) days?\b/i, ' · $1 gün') : '';
  }
  var bkxTry = 0;
  function bkxTick() {
    if (!/item\.php/.test(location.pathname)) return;
    var root = document.querySelector('.main-items-cont-wrap') || document.body; if (!root) return;
    var els = root.querySelectorAll('li[data-item]'), books = [], i;
    var fx = gmGet('book-fx', null), mm = fx && fx.m ? fx.m : {};
    for (i = 0; i < els.length; i++) { var nm0 = els[i].querySelector('.name-wrap .name') || els[i].querySelector('.name'); if (!nm0) continue; var nk = bkxKey(nm0.textContent || ''); if (/^\s*book\s*:/i.test(nm0.textContent || '') || mm[nk]) books.push([els[i], nm0]); }
    if (!books.length && fx && fx.v === 2) return;
    if ((!fx || fx.v !== 2) && keyOk() && Date.now() - bkxTry > 600000) { bkxTry = Date.now(); thmItems(true); }
    var m = fx && fx.m ? fx.m : {};
    books.forEach(function (z) {
      var en = m[bkxKey(z[1].textContent || '')], ex = z[0].querySelector('.th-bkx');
      if (!en) { if (ex) ex.remove(); return; }
      var tr = bkxTr(en), txt = (T(tr || bkxFirst(en), bkxFirst(en))).slice(0, 110);
      if (ex && ex.getAttribute('data-s') === txt) return;
      if (!ex) {
        ex = document.createElement('span'); ex.className = 'th-bkx';
        ex.style.cssText = 'margin-left:10px;color:#fbbf24;font-size:11px;font-weight:700;pointer-events:auto;white-space:nowrap;';
        z[1].parentNode.insertBefore(ex, z[1].nextSibling);
      }
      ex.setAttribute('data-s', txt); ex.textContent = txt; ex.title = en;
    });
  }
  setInterval(bkxTick, 1500);
  function gysStatInject(chosen, st) {
    var lines = gysStatLines(chosen, st), lis = document.querySelectorAll('#gymroot ul[class*="properties___"] > li');
    gybLoad(); Object.keys(lines).forEach(function (k2) { var bl = gybFor(k2); if (bl) lines[k2].push(bl); });
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i], c = ' ' + String(li.className || ''), key = '';
      for (var k in GYS_TR) if (c.indexOf(' ' + k + '___') >= 0) key = k;
      var ex = li.querySelectorAll('.th-gyl')[0];
      if (!key || !lines[key].length) { if (ex) ex.remove(); continue; }
      var sg = JSON.stringify(lines[key]);
      if (ex && ex.getAttribute('data-s') === sg) continue;
      if (!ex) {
        ex = document.createElement('div'); ex.className = 'th-gyl'; ex.style.cssText = 'padding:4px 6px;font:700 11px/1.35 Arial,sans-serif;text-align:center;';
        var pc = li.querySelectorAll('[class*="propertyContent___"]')[0], kids = pc ? pc.children : [];
        if (pc && kids.length > 1) pc.insertBefore(ex, kids[1]); else if (pc) pc.appendChild(ex); else continue;
      }
      ex.setAttribute('data-s', sg); ex.innerHTML = '';
      lines[key].forEach(function (l) { var d = document.createElement('div'); d.textContent = l.tx; d.style.color = l.c || (l.ok ? '#86efac' : '#f87171'); ex.appendChild(d); });
    }
  }
  var gysSig = '';
  function gysTick() {
    var box = document.getElementById('th-gys');
    if (!ui.gys || !/\/gym\.php/i.test(location.pathname)) { if (box) box.remove(); var oy = document.querySelectorAll('.th-gyl'); for (var yy = 0; yy < oy.length; yy++) oy[yy].remove(); return; }
    var st = gysStats(), wrap = document.querySelectorAll('[class*="gymListWrapper___"]')[0];
    if (!st || !wrap) return;
    var sel = gmGet('gym-sel', []); if (!Array.isArray(sel)) sel = [];
    if (!box || !box.isConnected) {
      box = document.createElement('div'); box.id = 'th-gys'; gysSig = '';
      box.style.cssText = 'margin:10px 0;padding:10px;background:#2a2a2a;border-radius:6px;font:12px Arial,sans-serif;color:#ddd;';
      wrap.parentNode.insertBefore(box, wrap.nextSibling);
      box.addEventListener('change', function (ev) {
        var el = ev.target;
        if (el && (el.getAttribute('data-gc') || el.getAttribute('data-r') || el.getAttribute('data-gp') != null)) {
          var gc = gmGet('gym-ratio', { on: false, r: [1, 1, 1, 1] }) || { on: false, r: [1, 1, 1, 1] };
          if (el.getAttribute('data-gc')) gc.on = !!el.checked;
          else if (el.getAttribute('data-gp') != null) gc.p = el.value;
          else { var ri = Number(el.getAttribute('data-r')), rv = Number(String(el.value).replace(',', '.')); if (rv >= 0) gc.r[ri] = rv; }
          gmSet('gym-ratio', gc); gysSig = ''; gysTick(); return;
        }
        if (!el || !el.getAttribute('data-g')) return;
        var cur = gmGet('gym-sel', []); if (!Array.isArray(cur)) cur = [];
        var k = el.getAttribute('data-g'), ix = cur.indexOf(k);
        if (el.checked && ix < 0) cur.push(k); else if (!el.checked && ix >= 0) cur.splice(ix, 1);
        gmSet('gym-sel', cur); gysSig = ''; gysTick();
      });
    }
    gysStatInject(GYS.filter(function (g) { return sel.indexOf(g.k) >= 0; }), st);
    var sig = JSON.stringify([st, sel, curLang()]);
    if (sig === gysSig) return;
    gysSig = sig;
    var h = '<div style="font-weight:700;font-size:13px;margin-bottom:6px;">' + T('Uzman gym hedefleri', 'Specialist gym targets') + '</div><div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-bottom:8px;">';
    GYS.forEach(function (g) { h += '<label style="cursor:pointer;"><input type="checkbox" data-g="' + g.k + '"' + (sel.indexOf(g.k) >= 0 ? ' checked' : '') + '> ' + g.n + ' <span style="color:#9ca3af;">(' + (g.t === 'pair' ? g.a.map(function (x) { return GYS_SH[x]; }).join('+') : GYS_SH[g.a]) + ')</span></label>'; });
    h += '</div>';
    var chosen = GYS.filter(function (g) { return sel.indexOf(g.k) >= 0; });
    chosen.forEach(function (g) { var r = gysCalc(g, st); h += '<div style="padding:2px 0;color:' + (r.ok ? '#86efac' : '#fca5a5') + ';"><b>' + g.n + ':</b> ' + r.tx + '</div>'; });
    var cf = gysConflict(chosen);
    if (cf) h += '<div style="margin-top:6px;color:#fbbf24;">⚠ ' + T('Bu iki gym aynı anda sağlanamaz: ', 'These cannot be met at the same time: ') + cf + '</div>';
    if (!chosen.length) h += '<div style="color:#9ca3af;">' + T('Kullanmak istediğin gymleri işaretle.', 'Tick the gyms you want to use.') + '</div>';
    var gc2 = gmGet('gym-ratio', { on: false, r: [1, 1, 1, 1] }) || { on: false, r: [1, 1, 1, 1] }, rn = ['Str', 'Def', 'Spd', 'Dex'];
    h += '<div style="margin-top:10px;padding-top:8px;border-top:1px solid #4b5563;"><label style="cursor:pointer;font-weight:700;"><input type="checkbox" data-gc="1"' + (gc2.on ? ' checked' : '') + '> ' + T('Gym Coach: hedef oran', 'Gym Coach: target ratio') + '</label>';
    h += ' <select data-gp="1" style="margin-left:8px;background:#111827;color:#e5e7eb;border:1px solid #4b5563;border-radius:3px;"><option value=""' + (!gc2.p ? ' selected' : '') + '>' + T('Özel oran', 'Custom ratio') + '</option><option value="baldr"' + (gc2.p === 'baldr' ? ' selected' : '') + '>Baldr\'s Ratio</option><option value="hank"' + (gc2.p === 'hank' ? ' selected' : '') + '>Hank\'s Ratio</option></select>';
    h += '<span style="margin-left:10px;' + (gc2.p ? 'opacity:.4;' : '') + '">';
    rn.forEach(function (n, i) { h += n + ' <input type="text" data-r="' + i + '" value="' + (gc2.r[i] != null ? gc2.r[i] : 1) + '" style="width:44px;margin:0 8px 0 2px;padding:1px 3px;background:#111827;color:#e5e7eb;border:1px solid #4b5563;border-radius:3px;">'; });
    h += '</span><div id="th-gcmsg" style="margin-top:4px;color:#86efac;font-weight:700;"></div></div>';
    box.innerHTML = h;
  }
  /* Gym Coach: hedef orana göre en geride kalan statın antrenman düğmesini işaretle */
  function gcTick() {
    var gc = gmGet('gym-ratio', { on: false, r: [1, 1, 1, 1] }) || { on: false }, lis = document.querySelectorAll('#gymroot ul[class*="properties___"] > li'), st = gysStats(), msg = document.getElementById('th-gcmsg');
    for (var i = 0; i < lis.length; i++) { lis[i].style.boxShadow = ''; }
    if (!ui.gys || !gc.on || !st || !/\/gym\.php/i.test(location.pathname)) { if (msg) msg.textContent = ''; return; }
    var order = ['strength', 'defense', 'speed', 'dexterity'];
    if (gc.p === 'baldr' || gc.p === 'hank') {
      /* Baldr: yüksek 100 : eşi 80 : 72 : 72. Hank: yüksek 100 : 80 : 80 : en çok 28 (dump) — hedefler en yüksek stata göre */
      var hi = order[0]; order.forEach(function (k) { if (st[k] > st[hi]) hi = k; });
      var PB = { strength: ['speed', 'defense', 'dexterity'], speed: ['strength', 'defense', 'dexterity'], defense: ['dexterity', 'strength', 'speed'], dexterity: ['defense', 'strength', 'speed'] };
      var PH = { strength: ['defense', 'dexterity', 'speed'], speed: ['defense', 'dexterity', 'strength'], defense: ['strength', 'speed', 'dexterity'], dexterity: ['strength', 'speed', 'defense'] };
      var mp = gc.p === 'baldr' ? [0.80, 0.72, 0.72] : [0.80, 0.80, 0.28], rl = (gc.p === 'baldr' ? PB : PH)[hi], tg = {}, dump = '';
      tg[hi] = st[hi]; for (var m = 0; m < 3; m++) tg[rl[m]] = st[hi] * mp[m];
      if (gc.p === 'hank') dump = rl[2];
      var bk = '', bdv = 0;
      order.forEach(function (k) { if (k === hi || k === dump) return; var dv = tg[k] - st[k]; if (dv > bdv) { bdv = dv; bk = k; } });
      var lbl = gc.p === 'baldr' ? "Baldr's" : "Hank's", dumpTx = dump ? ' · ' + T('dump stat: ', 'dump stat: ') + GYS_TR[dump] + ' ' + T('en çok ', 'max ') + Math.round(tg[dump]).toLocaleString('en-US') + (st[dump] > tg[dump] ? ' (' + T('aştı!', 'exceeded!') + ')' : '') : '';
      if (!bk) { if (msg) msg.textContent = lbl + ': ✓ ' + T('Oran tutuyor', 'Ratio is on target') + ' (' + T('en yüksek: ', 'highest: ') + GYS_TR[hi] + ')' + dumpTx; return; }
      for (var q2 = 0; q2 < lis.length; q2++) { var c2 = ' ' + String(lis[q2].className || ''); if (c2.indexOf(' ' + bk + '___') >= 0) lis[q2].style.boxShadow = 'inset 0 0 0 2px #22c55e'; }
      if (msg) msg.textContent = lbl + ' · ' + T('Sıradaki: ', 'Next: ') + GYS_TR[bk] + ' (' + T('eksik ≈ ', 'short by ≈ ') + Math.round(bdv).toLocaleString('en-US') + ')' + dumpTx;
      return;
    }
    var rs = gc.r || [1, 1, 1, 1], sumR = 0, tot = 0;
    order.forEach(function (k, j) { sumR += Number(rs[j]) || 0; tot += st[k]; });
    if (!(sumR > 0)) { if (msg) msg.textContent = T('Oranlar geçersiz', 'Invalid ratio'); return; }
    var best = '', bd = 0, bn = '';
    order.forEach(function (k, j) { var d = (Number(rs[j]) || 0) / sumR * tot - st[k]; if (d > bd) { bd = d; best = k; } });
    if (!best) { if (msg) msg.textContent = '✓ ' + T('Oran tutuyor', 'Ratio is on target'); return; }
    for (var q = 0; q < lis.length; q++) { var c = ' ' + String(lis[q].className || ''); if (c.indexOf(' ' + best + '___') >= 0) { lis[q].style.boxShadow = 'inset 0 0 0 2px #22c55e'; bn = GYS_TR[best]; } }
    if (msg) msg.textContent = T('Sıradaki: ', 'Next: ') + (bn || best) + ' (' + T('eksik ≈ ', 'short by ≈ ') + Math.round(bd).toLocaleString('en-US') + ')';
  }
  setInterval(gcTick, 1500);
  setInterval(gysTick, 2000);

  /* Profil: Stake out (durum Okay olunca bildir) + kendi faction üyesinde Attack üstüne çarpı */
  function prId() { var m = /[?&]XID=(\d+)/i.exec(location.search); return m ? m[1] : ''; }
  function prFid(j) {
    if (!j || typeof j !== 'object') return '';
    if (j.faction && typeof j.faction === 'object') { var v = j.faction.id != null ? j.faction.id : j.faction.faction_id; if (v) return String(v); }
    if (j.faction_id) return String(j.faction_id);
    for (var k in j) { if (j[k] && typeof j[k] === 'object') { var r = prFid(j[k]); if (r) return r; } }
    return '';
  }
  async function prApi(path, lim) {
    var key = keyOk(); if (!key) throw new Error('key');
    if (!(await mfTake(lim))) throw new Error('rate');
    var r = await gmFetch('https://api.torn.com/v2/' + path + (path.indexOf('?') < 0 ? '?' : '&') + 'key=' + encodeURIComponent(key) + '&comment=torn-helper');
    return r.json();
  }
  var SK = [['hl', 'Hastaneden çıkınca', 'Leaves hospital'], ['jl', 'Hapisten çıkınca', 'Leaves jail'], ['bk', "Torn'a inince (seyahat bitince)", 'Lands in Torn'], ['ld', 'Yurtdışına inince', 'Lands abroad'], ['ok', 'Durumu Okay olunca', 'Becomes Okay'], ['hi', 'Hastaneye girince', 'Enters hospital'], ['ji', 'Hapse girince', 'Goes to jail'], ['tr', 'Seyahate çıkınca', 'Starts travelling']];
  function skEvents(prev, now) {
    var P = String(prev || '').toLowerCase(), N = String(now || '').toLowerCase(), e = [];
    if (!P || P === N) return e;
    if (P === 'hospital') e.push('hl');
    if (P === 'jail') e.push('jl');
    if (P === 'traveling' && N === 'okay') e.push('bk');
    if (P === 'traveling' && N === 'abroad') e.push('ld');
    if (N === 'okay') e.push('ok');
    if (N === 'hospital') e.push('hi');
    if (N === 'jail') e.push('ji');
    if (N === 'traveling') e.push('tr');
    return e;
  }
  function stkPanel(a, id) {
    var pn = document.getElementById('th-stkp');
    if (pn) { pn.remove(); return; }
    var all = gmGet('stake', {}) || {}, cur = all[id], o = (cur && cur.o) || { hl: 1, ok: 1 }, one = cur ? cur.one !== false : true;
    pn = document.createElement('div'); pn.id = 'th-stkp';
    var r = a.getBoundingClientRect();
    pn.style.cssText = 'position:fixed;z-index:2147483000;top:' + Math.round(r.bottom + 4) + 'px;left:' + Math.max(8, Math.round(Math.min(r.left, window.innerWidth - 290))) + 'px;width:270px;padding:10px;background:#1f2937;border:1px solid #4b5563;border-radius:6px;font:12px Arial,sans-serif;color:#e5e7eb;box-shadow:0 4px 14px rgba(0,0,0,.6);';
    var h = '<div style="font-weight:700;margin-bottom:6px;">' + T('Hangi durumda haber vereyim?', 'When should I alert you?') + '</div>';
    SK.forEach(function (x) { h += '<label style="display:block;padding:2px 0;cursor:pointer;"><input type="checkbox" data-k="' + x[0] + '"' + (o[x[0]] ? ' checked' : '') + '> ' + T(x[1], x[2]) + '</label>'; });
    h += '<div style="padding:6px 0 2px;">' + T('Canı şu %\'nin altına inince haber ver:', 'Alert when life drops below %:') + ' <input type="number" min="0" max="99" data-lp="1" value="' + ((cur && cur.lp) || '') + '" placeholder="' + T('kapalı', 'off') + '" style="width:56px;padding:2px 4px;border:1px solid #4b5563;border-radius:4px;background:#111827;color:#e5e7eb;"></div>';
    h += '<label style="display:block;padding:6px 0 2px;cursor:pointer;color:#9ca3af;"><input type="checkbox" data-one="1"' + (one ? ' checked' : '') + '> ' + T('Haber verdikten sonra gözlemi bırak', 'Stop watching after the alert') + '</label>';
    h += '<div style="margin-top:8px;display:flex;gap:6px;"><button type="button" data-go="1" style="flex:1;padding:4px;border:0;border-radius:4px;background:#2563eb;color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;">' + (cur ? T('Güncelle', 'Update') : T('Gözlemeye başla', 'Start watching')) + '</button>' + (cur ? '<button type="button" data-stop="1" style="padding:4px 8px;border:0;border-radius:4px;background:#7f1d1d;color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;">' + T('Bırak', 'Stop') + '</button>' : '') + '</div>';
    pn.innerHTML = h;
    document.body.appendChild(pn);
    pn.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.getAttribute && t.getAttribute('data-stop')) { var m = gmGet('stake', {}) || {}; delete m[id]; gmSet('stake', m); pn.remove(); toast('Stake out', T('Gözlem kapatıldı', 'Stopped'), 3000); stkRender(); return; }
      if (t && t.getAttribute && t.getAttribute('data-go')) {
        var oo = {}, any = false, bx = pn.querySelectorAll('input[data-k]');
        for (var i = 0; i < bx.length; i++) if (bx[i].checked) { oo[bx[i].getAttribute('data-k')] = 1; any = true; }
        var lpv = Math.max(0, Math.min(99, Number((pn.querySelector('input[data-lp]') || {}).value) || 0));
        if (!any && !lpv) { toast('Stake out', T('En az bir durum seç', 'Pick at least one'), 3000); return; }
        var mm = gmGet('stake', {}) || {}, nm = (document.title.split(/'s Profile/)[0] || '').replace(/^.*\|\s*/, '').trim() || id;
        mm[id] = { n: (mm[id] && mm[id].n) || nm, s: (mm[id] && mm[id].s) || '', o: oo, lp: lpv, one: !!pn.querySelector('input[data-one]').checked };
        gmSet('stake', mm); askPerm(); pn.remove();
        toast('Stake out', T(nm + ' gözleniyor.', 'Watching ' + nm + '.'), 4000);
        stkPoll(true); stkRender();
      }
    });
  }
  function stkRender() {
    var id = prId(), a = document.getElementById('th-stk');
    if (!ui.stk || !/\/profiles\.php/i.test(location.pathname) || !id) { if (a) a.remove(); var op = document.getElementById('th-stkp'); if (op) op.remove(); return; }
    var all = gmGet('stake', {}) || {}, on = !!all[id], tx = on ? T('Gözleniyor ✓ (ayarlar)', 'Watching ✓ (settings)') : T('Bu oyuncuyu gözle (Stake out)', 'Stake out this player');
    if (!a || !a.isConnected) {
      a = document.createElement('a'); a.id = 'th-stk'; a.href = '#';
      a.style.cssText = 'display:inline-block;margin:4px 0 0 0;padding:2px 8px;border-radius:4px;background:#374151;color:#fbbf24;font:700 12px Arial,sans-serif;text-decoration:none;cursor:pointer;';
      var host = document.getElementById('top-page-links-list') || document.querySelectorAll('.content-title')[0] || document.getElementById('mainContainer');
      if (!host) return;
      if (host.id === 'top-page-links-list') { a.style.margin = '0 8px'; host.insertBefore(a, host.firstChild); } else host.appendChild(a);
      a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); stkPanel(a, prId()); });
    }
    if (a.textContent !== tx) a.textContent = tx;
  }
  var stkBusy = false;
  async function stkPoll(force) {
    var all = gmGet('stake', {}) || {}, ids = Object.keys(all);
    if (!ids.length || stkBusy || !keyOk()) return;
    if (!force && !THOST.pollGate('stake', 30000)) return;
    stkBusy = true;
    try {
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i], j;
        try { j = await prApi('user/' + id + (all[id] && all[id].lp ? '/profile' : '/basic')); } catch (e) { continue; }
        var p = (j && j.profile) || j || {}, stt = String((p.status && p.status.state) || '').trim();
        if (!stt) continue;
        var cur = gmGet('stake', {}) || {}; if (!cur[id]) continue;
        var ev = skEvents(cur[id].s, stt).filter(function (k) { return cur[id].o && cur[id].o[k]; }), lw = '';
        if (cur[id].lp) {
          var lf = p.life, lc = lf && typeof lf === 'object' ? Number(lf.current) : NaN, lm = lf && typeof lf === 'object' ? Number(lf.maximum) : NaN;
          if (lm > 0 && lc >= 0) { var pc = Math.round(lc / lm * 100); if (pc <= cur[id].lp && (cur[id].lq == null || cur[id].lq > cur[id].lp)) lw = T('Canı %' + pc + ' (hedef %' + cur[id].lp + ' altı)', 'Life at ' + pc + '% (below ' + cur[id].lp + '%)'); cur[id].lq = pc; }
        }
        if (ev.length || lw) {
          var labs = ev.map(function (k) { for (var q = 0; q < SK.length; q++) if (SK[q][0] === k) return T(SK[q][1], SK[q][2]); return k; });
          if (lw) labs.push(lw);
          notifyOnce('stake-' + id + '-' + Date.now().toString().slice(0, -5), 'Stake out: ' + cur[id].n, labs.join(', ') + ' (' + cur[id].s + ' → ' + stt + ')', 12000);
          if (cur[id].one !== false) delete cur[id]; else cur[id].s = stt;
        } else cur[id].s = stt;
        gmSet('stake', cur);
      }
    } finally { stkBusy = false; }
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('a[data-thfx]') : null;
    if (b) { ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);
  var fcxId = '', fcxSame = null, fcxBusy = false;
  async function fcxTick() {
    var id = prId(), old = document.querySelectorAll('.th-fcx');
    if (!ui.fcx || !/\/profiles\.php/i.test(location.pathname) || !id) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    if (fcxId !== id) { fcxId = id; fcxSame = null; }
    if (fcxSame === null && !fcxBusy && keyOk()) {
      fcxBusy = true;
      try {
        var my = gmGet('myfac', null);
        if (!my || Date.now() - my.at > 86400000) { var jm = await prApi('user/faction'); my = { at: Date.now(), id: prFid(jm) }; gmSet('myfac', my); }
        var ct = gmGet('fac-of', {}) || {}, c = ct[id];
        if (!c || Date.now() - c.at > 3600000) { var jt = await prApi('user/' + id + '/faction'); c = { at: Date.now(), id: prFid(jt) }; ct[id] = c; gmSet('fac-of', ct); }
        fcxSame = !!(my.id && c.id && my.id === c.id);
      } catch (e) { fcxSame = false; }
      fcxBusy = false;
    }
    var btn = document.querySelectorAll('.profile-buttons a[class*="profile-button-attack"], a[class*="profile-button-attack"]')[0];
    for (var oz = 0; oz < old.length; oz++) if (!btn || old[oz].parentNode !== btn) old[oz].remove();
    if (!btn) return;
    var mark = btn.querySelectorAll('.th-fcx')[0];
    if (!fcxSame) { if (mark) mark.remove(); btn.style.background = ''; btn.style.cursor = ''; btn.removeAttribute('data-thfx'); var ic0 = btn.querySelectorAll('svg'); for (var q0 = 0; q0 < ic0.length; q0++) ic0[q0].style.opacity = ''; return; }
    btn.style.cursor = 'not-allowed'; btn.setAttribute('data-thfx', '1'); var ic1 = btn.querySelectorAll('svg'); for (var q1 = 0; q1 < ic1.length; q1++) ic1[q1].style.opacity = '0.3';
    if (mark) return;
    btn.style.position = 'relative';
    mark = document.createElement('span'); mark.className = 'th-fcx';
    mark.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;color:#3b82f6;font:900 36px Arial,sans-serif;text-shadow:0 0 3px #000;pointer-events:none;';
    mark.textContent = '✕';
    btn.appendChild(mark);
    btn.title = T('Bu oyuncu senin factionundan', 'This player is in your faction');
  }
  setInterval(function () { stkRender(); stkPoll(false); fcxTick(); }, 2500);

  /* Mülk kirası: Rental Market'e koyarken en ucuz ilanın günlük fiyatından otomatik fiyat yaz */
  function rnMods(x) {
    var m = x && (x.modifications != null ? x.modifications : x.upgrades);
    if (m == null) return null;
    if (!Array.isArray(m)) m = typeof m === 'object' ? Object.keys(m).filter(function (k) { return m[k]; }) : [m];
    return m.map(function (e) { return String(e && typeof e === 'object' ? (e.name || e.id || JSON.stringify(e)) : e).toLowerCase(); }).sort().join('|');
  }
  function rnPerDay(j, mine) {
    var arr = null;
    (function f(o, d) { if (arr || !o || typeof o !== 'object' || d > 4) return; if (Array.isArray(o.listings)) { arr = o.listings; return; } if (Array.isArray(o.rentals)) { arr = o.rentals; return; } for (var k in o) f(o[k], d + 1); })(j, 0);
    if (!arr) return { pd: 0, n: 0, t: 0, same: false };
    var rows = [];
    arr.forEach(function (x) {
      var pd = Number(x.cost_per_day) || 0;
      if (!pd) { var c = Number(x.cost) || Number(x.price) || 0, dy = Number(x.rental_period) || Number(x.period) || Number(x.days) || 0; if (c && dy) pd = c / dy; }
      if (pd > 0) rows.push({ pd: pd, m: rnMods(x) });
    });
    var use = rows, same = false;
    if (mine != null) { var eq = rows.filter(function (r) { return r.m != null && r.m === mine; }); if (eq.length) { use = eq; same = true; } }
    var best = 0; use.forEach(function (r) { if (!best || r.pd < best) best = r.pd; });
    return { pd: best, n: use.length, t: rows.length, same: same };
  }
  async function rnMine(pid) {
    if (!pid) return null;
    var c = gmGet('rent-mine', {}) || {};
    if (c[pid] && Date.now() - c[pid].at < 300000) return c[pid].m;
    var j = await prApi('user/properties'), found = null;
    (function f(o, d) { if (found || !o || typeof o !== 'object' || d > 5) return; if (String(o.id) === String(pid) && (o.modifications != null || o.upgrades != null)) { found = o; return; } for (var k in o) f(o[k], d + 1); })(j, 0);
    var m = found ? rnMods(found) : null;
    c[pid] = { at: Date.now(), m: m }; gmSet('rent-mine', c);
    return m;
  }
  async function rnQuote(name, myId) {
    var cache = gmGet('rent-q', {}) || {}, k = name.toLowerCase() + '#' + myId;
    if (cache[k] && Date.now() - cache[k].at < 300000) return cache[k].r;
    var ids = gmGet('prop-ids', null);
    if (!ids || Date.now() - ids.at > 7 * 86400000) {
      var jp = await prApi('torn/properties'), map = {}, list = [];
      (function f(o, d) { if (!o || typeof o !== 'object' || d > 4) return; if (Array.isArray(o)) { o.forEach(function (x) { if (x && x.name && x.id != null) list.push(x); }); return; } for (var q in o) { if (o[q] && typeof o[q] === 'object' && o[q].name && (o[q].id != null || /^\d+$/.test(q))) list.push({ id: o[q].id != null ? o[q].id : q, name: o[q].name }); else f(o[q], d + 1); } })(jp, 0);
      list.forEach(function (x) { map[String(x.name).toLowerCase()] = String(x.id); });
      ids = { at: Date.now(), m: map }; if (Object.keys(map).length) gmSet('prop-ids', ids);
    }
    var pid = ids.m[name.toLowerCase()];
    if (!pid) throw new Error(T('mülk türü bulunamadı', 'property type not found'));
    var mine = null; try { mine = await rnMine(myId); } catch (e) {}
    var jr = await prApi('market/' + pid + '/rentals?limit=100'), r = rnPerDay(jr, mine);
    if (!r.pd) throw new Error(T('ilan bulunamadı', 'no listings found'));
    r.known = mine != null;
    cache[k] = { at: Date.now(), r: r }; gmSet('rent-q', cache);
    return r;
  }
  function rnSet(inp, val) {
    var txt = Math.max(0, Math.floor(val)).toLocaleString('en-US');
    inp.value = txt;
    var hid = inp.parentNode.querySelectorAll('input[type="hidden"]')[0]; if (hid) hid.value = String(Math.max(0, Math.floor(val)));
    ['input', 'keyup', 'change'].forEach(function (n) { inp.dispatchEvent(new Event(n, { bubbles: true })); });
    if (hid) hid.value = String(Math.max(0, Math.floor(val)));
  }
  var rnBusy = false;
  async function rnTick() {
    var forms = document.querySelectorAll('form'), old = document.querySelectorAll('.th-rn');
    if (!ui.rnt || !/\/properties\.php/i.test(location.pathname)) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    for (var fi = 0; fi < forms.length; fi++) {
      var fm = forms[fi], ul = fm.querySelectorAll('ul.lease-input')[0], sb = fm.querySelectorAll('input[type="submit"][data-to="market"]')[0];
      if (!ul || !sb || fm.getAttribute('data-thrn') || rnBusy) continue;
      var st = fm.querySelectorAll('step.bold, .bold')[0], nm = st ? String(st.textContent || '').trim() : '';
      var cost = ul.querySelectorAll('input[data-name="money"][type="text"]')[0], days = ul.querySelectorAll('input[data-name="days"][type="text"]')[0];
      if (!nm || !cost || !days || !keyOk()) continue;
      fm.setAttribute('data-thrn', '1'); rnBusy = true;
      var box = document.createElement('div'); box.className = 'th-rn'; box.style.cssText = 'padding:6px 4px;font:700 12px Arial,sans-serif;color:#fbbf24;';
      box.textContent = T('En ucuz ilan aranıyor…', 'Looking up the cheapest listing…');
      ul.parentNode.insertBefore(box, ul.nextSibling);
      try {
        var rq = await rnQuote(nm, (fm.querySelectorAll('input[name="ID"]')[0] || {}).value || ''), pd = rq.pd, edited = false, tag = rq.same ? T(' (aynı geliştirmeli ' + rq.n + ' ilan içinden)', ' (among ' + rq.n + ' listings with the same upgrades)') : (rq.known ? T(' (aynı geliştirmeli ilan yok, tüm ' + rq.t + ' ilan içinden)', ' (no listing with the same upgrades; all ' + rq.t + ' listings)') : T(' (geliştirmelerin okunamadı, tüm ilanlar)', ' (could not read your upgrades; all listings)'));
        var apply = function () { var d = Number(String(days.value).replace(/[^\d]/g, '')) || 0; if (d > 0) rnSet(cost, pd * d); box.textContent = T('En ucuz ilan: $', 'Cheapest listing: $') + Math.round(pd).toLocaleString('en-US') + T('/gün', '/day') + ' · ' + d + T(' gün = $', ' days = $') + Math.floor(pd * d).toLocaleString('en-US') + tag; };
        cost.addEventListener('input', function (ev) { if (ev.isTrusted) { edited = true; box.textContent = T('Fiyatı elle değiştirdin, gün sayısı artık fiyatı değiştirmez. ', 'You edited the price; changing days no longer updates it. ') + T('En ucuz: $', 'Cheapest: $') + Math.round(pd).toLocaleString('en-US') + T('/gün', '/day') + tag; } });
        days.addEventListener('input', function (ev) { if (ev.isTrusted && !edited) apply(); });
        days.addEventListener('change', function (ev) { if (ev.isTrusted && !edited) apply(); });
        apply();
      } catch (e) { box.textContent = T('Fiyat otomatik yazılamadı: ', 'Could not fill the price: ') + (e && e.message ? e.message : ''); fm.removeAttribute('data-thrn'); setTimeout(function () {}, 0); }
      rnBusy = false;
    }
  }
  setInterval(rnTick, 3000);

  /* Cooldown bitmeden önce uyar + kenar çubuğunda TCT saati */
  function cdPreTick() {
    if (!ui.ntf || !(Number(ui.cdpre) > 0)) return;
    var ends = gmGet('ends', {}) || {}, now = Date.now();
    Object.keys(CD_NAMES).forEach(function (k) {
      if (ui[CD_FLAG[k]] === false) return;
      var e = Number(ends[k]) || 0, left = e - now;
      if (left > 0 && left <= Number(ui.cdpre) * 60000) notifyOnce('cdpre:' + k + ':' + e, T(CD_NAMES[k][0] + ' bitmek üzere', CD_NAMES[k][1] + ' ends soon'), T(Math.ceil(left / 60000) + ' dk kaldı', Math.ceil(left / 60000) + ' min left'), 8000);
    });
  }
  function tctTick() {
    var box = document.getElementById('th-tct');
    if (!ui.sbtct) { if (box) box.remove(); return; }
    var chain = document.querySelectorAll('[class*="chainBar___"]')[0];
    if (!chain) return;
    if (!box || !box.isConnected) { box = document.createElement('div'); box.id = 'th-tct'; box.style.cssText = 'padding:2px 4px 0;font:700 11px Arial,sans-serif;color:#9ca3af;'; chain.parentNode.insertBefore(box, chain.nextSibling); }
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }, tx = 'TCT ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds());
    if (box.textContent !== tx) box.textContent = tx;
  }
  setInterval(function () { cdPreTick(); tctTick(); }, 1000);

  /* Bounty sayfası: ödül, seviye ve duruma göre filtre */
  var BN_ST = ['Okay', 'Hospital', 'Traveling', 'Abroad', 'Jail', 'Federal'];
  function bnMoney(v) {
    var t = String(v == null ? '' : v).toLowerCase().replace(/[$,\s]/g, ''), m = /^([\d.]+)([kmb]?)$/.exec(t);
    if (!m) return 0;
    return Number(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1);
  }
  var bnBusy = false;
  async function bnFF(ids) {
    if (bnBusy || !ids.length) return;
    bnBusy = true;
    try {
      var fk = LS.getItem('torn-ff-key-v1') || keyOk(), cache = gmGet('bn-ff', {}) || {}, now = Date.now();
      if (!fk) return;
      for (var i = 0; i < ids.length; i += 40) {
        var part = ids.slice(i, i + 40);
        try {
          var r = await gmFetch('https://ffscouter.com/api/v1/get-stats?key=' + encodeURIComponent(fk) + '&targets=' + part.join(',')), j = await r.json();
          if (Array.isArray(j)) { part.forEach(function (id) { cache[id] = { at: now, ff: null }; }); j.forEach(function (it) { if (it && it.player_id != null && it.fair_fight != null && isFinite(Number(it.fair_fight))) cache[String(it.player_id)] = { at: now, ff: Number(it.fair_fight) }; }); }
        } catch (e) {}
      }
      Object.keys(cache).forEach(function (k) { if (now - cache[k].at > 1800000) delete cache[k]; });
      gmSet('bn-ff', cache);
    } finally { bnBusy = false; }
  }
  function bnTick() {
    var panel = document.getElementById('th-bnf'), cont = document.querySelectorAll('.bounties-cont')[0], rows = document.querySelectorAll('ul.bounties-list > li[data-id]');
    if (!ui.bnf || !/\/bounties\.php/i.test(location.pathname) || !cont) {
      if (panel) panel.remove();
      for (var z = 0; z < rows.length; z++) if (rows[z].getAttribute('data-thbn')) { rows[z].style.display = ''; rows[z].removeAttribute('data-thbn'); }
      return;
    }
    var f = gmGet('bn-f', null) || { min: '', lmin: '', lmax: '', st: BN_ST.slice() };
    if (!Array.isArray(f.st)) f.st = BN_ST.slice();
    if (!panel || !panel.isConnected) {
      panel = document.createElement('div'); panel.id = 'th-bnf';
      panel.style.cssText = 'margin:8px 0;padding:8px 10px;background:#2a2a2a;border-radius:6px;font:12px Arial,sans-serif;color:#ddd;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;';
      var inp = 'width:70px;margin:0 4px;padding:1px 4px;background:#111827;color:#e5e7eb;border:1px solid #4b5563;border-radius:3px;';
      var h = '<b>' + T('Bounty filtresi', 'Bounty filter') + '</b>';
      h += '<span>' + T('Ödül ≥', 'Reward ≥') + '<input type="text" data-f="min" placeholder="1m" style="' + inp + '" value="' + String(f.min || '').replace(/"/g, '') + '"></span>';
      h += '<span>' + T('Seviye', 'Level') + '<input type="text" data-f="lmin" placeholder="min" style="' + inp + 'width:46px;" value="' + (f.lmin || '') + '">–<input type="text" data-f="lmax" placeholder="max" style="' + inp + 'width:46px;" value="' + (f.lmax || '') + '"></span>';
      h += '<span>FF<input type="text" data-f="fmin" placeholder="min" style="' + inp + 'width:46px;" value="' + (f.fmin || '') + '">–<input type="text" data-f="fmax" placeholder="max" style="' + inp + 'width:46px;" value="' + (f.fmax || '') + '"></span>';
      BN_ST.forEach(function (n) { h += '<label style="cursor:pointer;"><input type="checkbox" data-st="' + n + '"' + (f.st.indexOf(n) >= 0 ? ' checked' : '') + '> ' + n + '</label>'; });
      h += '<span id="th-bnc" style="color:#9ca3af;"></span>';
      panel.innerHTML = h;
      cont.parentNode.insertBefore(panel, cont);
      panel.addEventListener('input', function (ev) {
        var el = ev.target, cur = gmGet('bn-f', null) || { min: '', lmin: '', lmax: '', st: BN_ST.slice() };
        if (!Array.isArray(cur.st)) cur.st = BN_ST.slice();
        if (el.getAttribute('data-f')) cur[el.getAttribute('data-f')] = el.value;
        if (el.getAttribute('data-st')) { var n = el.getAttribute('data-st'), ix = cur.st.indexOf(n); if (el.checked && ix < 0) cur.st.push(n); else if (!el.checked && ix >= 0) cur.st.splice(ix, 1); }
        gmSet('bn-f', cur); bnTick();
      });
    }
    var minR = bnMoney(f.min), lmin = Number(f.lmin) || 0, lmax = Number(f.lmax) || 0, shown = 0, fmin = Number(String(f.fmin || '').replace(',', '.')) || 0, fmax = Number(String(f.fmax || '').replace(',', '.')) || 0;
    var ffc = gmGet('bn-ff', {}) || {}, need = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], rw = r.querySelectorAll('.reward')[0], lv = r.querySelectorAll('.user-info-wrap .level')[0], stt = r.querySelectorAll('.user-info-wrap .status span:not(.t-show)')[0];
      var reward = rw ? Number(String(rw.textContent).replace(/[^\d]/g, '')) : 0, level = lv ? Number(String(lv.textContent).replace(/[^\d]/g, '')) : 0, status = stt ? String(stt.textContent).trim() : '';
      var ta = r.querySelectorAll('.target a[href*="XID="]')[0], tid = ta ? ((/XID=(\d+)/.exec(ta.getAttribute('href')) || [])[1] || '') : '', ffv = null;
      if (tid) { var ce = ffc[tid]; if (ce && Date.now() - ce.at < 1800000) ffv = ce.ff; else need.push(tid); }
      var bd = r.querySelectorAll('.th-bnff')[0];
      if (ffv != null) { if (!bd && ta) { bd = document.createElement('span'); bd.className = 'th-bnff'; bd.style.cssText = 'margin-left:6px;font:700 11px Arial,sans-serif;color:#fbbf24;'; ta.parentNode.insertBefore(bd, ta.nextSibling); } if (bd) bd.textContent = 'FF ' + ffv.toFixed(2); }
      var okF = ffv == null || ((!fmin || ffv >= fmin) && (!fmax || ffv <= fmax));
      var ok = okF && (!minR || reward >= minR) && (!lmin || level >= lmin) && (!lmax || level <= lmax) && (!status || f.st.indexOf(status) >= 0 || BN_ST.indexOf(status) < 0);
      r.setAttribute('data-thbn', '1'); r.style.display = ok ? '' : 'none'; if (ok) shown++;
    }
    if (need.length && !bnBusy) bnFF(need.filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var c = document.getElementById('th-bnc'); if (c) c.textContent = T(shown + ' / ' + rows.length + ' bu sayfada gösteriliyor', shown + ' / ' + rows.length + ' shown on this page');
  }
  setInterval(bnTick, 1000);

  /* Profil: seninle bu oyuncu arasındaki saldırı geçmişi (user/attacks'tan özet) */
  var ahsBusy = false;
  function ahsMe() { try { var e = document.getElementById('websocketConnectionData'); return e ? String(JSON.parse(e.textContent).userID || '') : ''; } catch (x) { return ''; } }
  function ahsWin(r) { return /attacked|mugged|hospitali|arrest|special|looted|bounty/i.test(r || ''); }
  function ahsAdd(db, me, a) {
    var at = a.attacker && a.attacker.id != null ? String(a.attacker.id) : '', df = a.defender && a.defender.id != null ? String(a.defender.id) : '';
    if (!at || !df || (at !== me && df !== me)) return;
    var mine = at === me, opp = mine ? df : at, o = db.o[opp] || (db.o[opp] = { a: 0, aw: 0, d: 0, dw: 0, rs: 0, last: 0, lr: '', lm: 1 });
    var w = ahsWin(a.result), t = Number(a.started || a.ended || 0);
    if (mine) { o.a++; if (w) { o.aw++; o.rs += Number(a.respect_gain) || 0; } } else { o.d++; if (w) o.dw++; }
    if (t >= o.last) { o.last = t; o.lr = String(a.result || ''); o.lm = mine ? 1 : 0; }
    db.n++;
  }
  async function ahsSync() {
    if (ahsBusy || !keyOk()) return;
    var me = ahsMe(); if (!me) return;
    var db = gmGet('atk-h', null);
    if (!db || db.me !== me) db = { me: me, n: 0, o: {}, ts: 0, bfTo: 0, bf: 0, at: 0 };
    if (Date.now() - db.at < 300000 && db.bf) return;
    if (!THOST.pollGate('ahs', 60000)) return;
    ahsBusy = true;
    try {
      var pages = 0;
      if (db.ts) {
        for (; pages < 3; pages++) {
          var j = await prApi('user/attacks?limit=100&sort=asc&from=' + (db.ts + 1)), list = (j && j.attacks) || [];
          if (j && j.error) throw new Error(j.error.error || 'api');
          if (Array.isArray(list)) list.forEach(function (a) { ahsAdd(db, me, a); var t = Number(a.started || 0); if (t > db.ts) db.ts = t; });
          if (!Array.isArray(list) || list.length < 100) break;
        }
      }
      if (!db.bf) {
        for (var q = 0; q < 4; q++) {
          var path = 'user/attacks?limit=100&sort=desc' + (db.bfTo ? '&to=' + db.bfTo : ''), j2 = await prApi(path);
          if (j2 && j2.error) throw new Error(j2.error.error || 'api');
          var l2 = (j2 && j2.attacks) || [], oldest = 0;
          if (!Array.isArray(l2)) break;
          l2.forEach(function (a) { ahsAdd(db, me, a); var t = Number(a.started || 0); if (t > db.ts) db.ts = t; if (t && (!oldest || t < oldest)) oldest = t; });
          if (l2.length < 100 || !oldest) { db.bf = 1; break; }
          db.bfTo = oldest - 1;
        }
      }
      db.at = Date.now(); db.err = '';
    } catch (e) { db.err = (e && e.message) || 'hata'; db.at = Date.now(); }
    gmSet('atk-h', db);
    ahsBusy = false;
  }
  function ahsAgo(t) { var d = Math.max(0, Date.now() / 1000 - t), h = d / 3600; return h < 1 ? Math.max(1, Math.round(d / 60)) + T(' dk', ' min') : h < 48 ? Math.round(h) + T(' sa', ' h') : Math.round(h / 24) + T(' gün', ' d'); }
  function ahsTick() {
    var id = prId(), old = document.getElementById('th-ahs');
    if (!ui.ahs || !/\/profiles\.php/i.test(location.pathname) || !id) { if (old) old.remove(); return; }
    ahsSync();
    var host = document.querySelectorAll('.profile-buttons')[0];
    if (!host) return;
    var db = gmGet('atk-h', null), el = old;
    if (!el || !el.isConnected) {
      el = document.createElement('div'); el.id = 'th-ahs';
      el.style.cssText = 'margin:6px 0;padding:6px 10px;background:#2a2a2a;border-radius:6px;font:12px Arial,sans-serif;color:#ddd;';
      host.parentNode.insertBefore(el, host.nextSibling);
    }
    var tx;
    if (!db || !db.me) tx = T('Saldırı geçmişi yükleniyor…', 'Loading attack history…');
    else if (db.err && !db.n) tx = T('Saldırı geçmişi alınamadı: ', 'Could not load attack history: ') + db.err;
    else {
      var o = db.o[id];
      tx = o ? T('Saldırı geçmişi: sen ', 'Attack history: you ') + o.a + T(' kez saldırdın (', ' attacks (') + o.aw + T(' kazanç)', ' won)') + (o.d ? T(' · o sana ', ' · they attacked ') + o.d + T(' kez (', ' times (') + o.dw + T(' kazanç)', ' won)') : '') + (o.rs ? ' · respect +' + o.rs.toFixed(2) : '') + T(' · son: ', ' · last: ') + ahsAgo(o.last) + T(' önce', ' ago') + ' (' + (o.lm ? T('sen: ', 'you: ') : T('o: ', 'they: ')) + o.lr + ')'
        : T('Saldırı geçmişi: bu oyuncuyla kayıtlı saldırı yok', 'Attack history: no recorded attacks with this player');
      if (!db.bf) tx += T(' · eski kayıtlar yükleniyor…', ' · loading older records…');
    }
    if (el.textContent !== tx) el.textContent = tx;
  }
  setInterval(ahsTick, 1500);

  /* Eşya sayfası: silah bonus açıklamasını görünür yaz */
  function wbnTick() {
    var old = document.querySelectorAll('.th-wbn');
    if (!ui.wbn) { for (var z = 0; z < old.length; z++) old[z].remove(); var dw = document.querySelectorAll('i[data-thw]'); for (var y = 0; y < dw.length; y++) dw[y].removeAttribute('data-thw'); return; }
    if (!/\/item\.php/i.test(location.pathname)) return;
    var lis = document.querySelectorAll('li[data-armoryid]');
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i], ic = li.querySelectorAll('.bonuses-wrap i[class^="bonus-attachment-"][title]'), parts = [];
      for (var k = 0; k < ic.length; k++) {
        if (/blank|item-damage|item-accuracy|item-stealth|item-rarity/.test(ic[k].className)) continue;
        var tt = String(ic[k].getAttribute('title') || '').replace(/<br\s*\/?>/gi, ': ').replace(/<[^>]+>/g, '').trim();
        if (tt) parts.push(tt);
      }
      var el = li.querySelectorAll('.th-wbn')[0], txt = parts.join(' · ');
      if (!txt) { if (el) el.remove(); continue; }
      if (!el) {
        var host = li.querySelectorAll('.name-wrap')[0] || li.querySelectorAll('.title-wrap')[0];
        if (!host) continue;
        el = document.createElement('span'); el.className = 'th-wbn';
        el.style.cssText = 'display:block;font:700 11px Arial,sans-serif;color:#fbbf24;white-space:normal;';
        host.appendChild(el);
      }
      if (el.textContent !== txt) el.textContent = txt;
    }
  }
  function wbnLoadout() {
    var rv = document.querySelectorAll('[class*="itemReview___"]');
    for (var i = 0; i < rv.length; i++) {
      var bt = rv[i].querySelectorAll('button[class*="bonus___"][aria-label*="bonus:"]'), parts = [];
      for (var k = 0; k < bt.length; k++) { var tx = String(bt[k].getAttribute('aria-label') || '').replace(/&quot;/g, '"').replace(/^"([^"]+)" bonus:\s*/i, '$1: ').trim(); if (tx && parts.indexOf(tx) < 0) parts.push(tx); }
      var host = rv[i].parentNode, el = host.querySelectorAll('.th-wbn')[0], txt = parts.join(' · ');
      if (!txt) { if (el) el.remove(); continue; }
      if (!el) { el = document.createElement('div'); el.className = 'th-wbn'; el.style.cssText = 'font:700 11px Arial,sans-serif;color:#fbbf24;text-align:center;padding:4px 6px;white-space:normal;'; host.appendChild(el); }
      if (el.textContent !== txt) el.textContent = txt;
    }
  }
  setInterval(function () { if (ui.wbn && /\/item\.php/i.test(location.pathname)) wbnLoadout(); }, 1500);
  function wbnTiles() {
    var tl = document.querySelectorAll('[class*="itemTile___"]');
    for (var i = 0; i < tl.length; i++) {
      var t = tl[i], ics = t.querySelectorAll('i[class^="bonus-attachment-"]'), parts = [], full = [];
      for (var k = 0; k < ics.length; k++) {
        var dT = ics[k].getAttribute('data-bonus-attachment-title'), dD = ics[k].getAttribute('data-bonus-attachment-description');
        if (dT && dD && !/^blank/.test(dT)) { var nm = /(\d+(?:\.\d+)?%)/.exec(dD); parts.push(dT + (nm ? ' ' + nm[1] : '')); full.push(dT + ': ' + dD); }
      }
      var host = null, ch = t.children;
      for (var c = 0; c < ch.length; c++) if (/title___/.test(ch[c].className) && !/th-wbn/.test(ch[c].className)) host = ch[c];
      if (!host) continue;
      var el = host.querySelectorAll('.th-wbn')[0], txt = parts.join(' · ');
      if (!txt) { if (el) el.remove(); continue; }
      if (!el) { el = document.createElement('div'); el.className = 'th-wbn'; el.style.cssText = 'font:700 10px/12px Arial,sans-serif;color:#fbbf24;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;'; host.appendChild(el); }
      if (el.textContent !== txt) el.textContent = txt;
      el.title = full.join('\n');
    }
  }
  function wbnGeneric() {
    var ics = document.querySelectorAll('i[class^="bonus-attachment-"]');
    for (var i = 0; i < ics.length; i++) {
      var ic = ics[i];
      if (ic.getAttribute('data-thw') || /blank|item-damage|item-accuracy|item-stealth|item-rarity/.test(ic.className)) continue;
      if (ic.closest && ic.closest('[class*="itemTile___"]')) continue; // ızgara kartları wbnTiles'ta
      var btn = ic.closest ? ic.closest('button') : null, dT = ic.getAttribute('data-bonus-attachment-title'), dD = ic.getAttribute('data-bonus-attachment-description'), raw = dT && dD ? dT + ': ' + dD : (ic.getAttribute('title') || ic.getAttribute('aria-label') || (btn && btn.getAttribute('aria-label')) || '');
      if (!raw && ic.parentNode && ic.parentNode.getAttribute) raw = ic.parentNode.getAttribute('aria-label') || ic.parentNode.getAttribute('title') || '';
      var tx = String(raw).replace(/<br\s*\/?>/gi, ': ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/^"([^"]+)" bonus:\s*/i, '$1: ').trim();
      if (!tx || /no bonus/i.test(tx)) continue;
      ic.setAttribute('data-thw', '1');
      var at = btn || ic, sp = document.createElement('span'); sp.className = 'th-wbn';
      sp.style.cssText = 'display:inline-block;margin:0 6px;font:700 10px Arial,sans-serif;color:#fbbf24;white-space:normal;vertical-align:middle;';
      sp.textContent = tx; at.parentNode.insertBefore(sp, at.nextSibling);
    }
  }
  setInterval(function () { if (ui.wbn && (/bazaar/i.test(location.pathname + location.search) || /ItemMarket/i.test(location.search + location.hash))) { wbnTiles(); wbnGeneric(); } }, 1500);
  setInterval(wbnTick, 1500);

  /* Merit Tracker: kenar çubuğunda Information altında açılır pencere */
  function mtRows(j) {
    var rows = [], extra = [];
    function lab(it, k) { return String(it.name || it.title || it.label || it.merit || k); }
    function walk(o, d, path) {
      if (!o || typeof o !== 'object' || d > 3) return;
      if (Array.isArray(o)) { o.forEach(function (it, ix) { if (it && typeof it === 'object') { var v = nwNum(it.level != null ? it.level : it); rows.push([lab(it, path + (ix + 1)), v != null ? v : JSON.stringify(it).slice(0, 60)]); } else rows.push([path + (ix + 1), it]); }); return; }
      for (var k in o) {
        var v = o[k];
        if (v != null && typeof v === 'object' && !Array.isArray(v) && (v.level != null || v.name || v.value != null)) rows.push([lab(v, k), nwNum(v.level != null ? v.level : v) != null ? nwNum(v.level != null ? v.level : v) : JSON.stringify(v).slice(0, 60)]);
        else if (v != null && typeof v === 'object') walk(v, d + 1, k + ' › ');
        else if (v != null) { if (d === 0 && /avail|unused|remain|points|spent|total/i.test(k)) extra.push([k, v]); else rows.push([path + k, v]); }
      }
    }
    walk(j, 0, '');
    return { rows: rows, extra: extra };
  }
  async function mtOpen(a) {
    var pn = document.getElementById('th-mtp');
    if (pn) { pn.remove(); return; }
    pn = document.createElement('div'); pn.id = 'th-mtp';
    var hostm = document.querySelectorAll('[class*="userInformation___"]')[0], r = a.getBoundingClientRect();
    pn.style.cssText = hostm ? 'box-sizing:border-box;width:100%;margin-top:6px;max-height:420px;overflow:auto;padding:8px;background:#1f2937;border:1px solid #4b5563;border-radius:4px;font:12px Arial,sans-serif;color:#e5e7eb;' : 'position:fixed;z-index:2147483000;top:' + Math.max(8, Math.round(Math.min(r.top, window.innerHeight - 380))) + 'px;left:' + Math.round(r.right + 8) + 'px;width:300px;max-height:360px;overflow:auto;padding:10px;background:#1f2937;border:1px solid #4b5563;border-radius:6px;font:12px Arial,sans-serif;color:#e5e7eb;box-shadow:0 4px 14px rgba(0,0,0,.6);';
    pn.textContent = T('Yükleniyor…', 'Loading…');
    var rowm = a.parentNode;
    if (hostm && rowm && rowm.parentNode === hostm) hostm.insertBefore(pn, rowm.nextSibling); else document.body.appendChild(pn);
    var c = gmGet('merits', null), j = null;
    try {
      if (c && c.d && Date.now() - c.at < 600000) j = c.d;
      else { j = await prApi('user/merits'); if (j && j.error) throw new Error(j.error.error || 'api'); gmSet('merits', { at: Date.now(), d: j }); }
      var ups = gmGet('merit-ups', null), me = (j && j.merits) || j || {}, h = '<div style="font-weight:700;margin-bottom:6px;">Merit Tracker</div>';
      var av = me.available, us = me.used;
      h += '<div style="color:#fbbf24;margin-bottom:6px;">' + T('Boşta merit: ', 'Available merits: ') + '<b>' + (av != null ? av : '?') + '</b> · ' + T('Harcanan: ', 'Used: ') + '<b>' + (us != null ? us : '?') + '</b></div>';
      mtTrvLoad(); var aw = gmGet('merit-aw', null), al = aw && aw.d ? Object.keys(aw.d).map(function (k) { return [k, mtEnr(aw.d[k])]; }).filter(function (x) { return x[1][0] > 0 && x[1][0] < 100; }).sort(function (x, y) { return y[1][0] - x[1][0]; }).slice(0, 12) : [];
      var pinL = mtPins().filter(function (k) { return aw && aw.d && aw.d[k]; });
      if (pinL.length) {
        h += '<div style="font-weight:700;margin:4px 0;">' + T('Sabitlenenler', 'Pinned') + '</div>';
        pinL.forEach(function (k) { h += mtAwRow(k, aw.d[k]); });
        al = al.filter(function (x) { return pinL.indexOf(x[0]) < 0; });
      }
      h += '<div style="font-weight:700;margin:4px 0;">' + T('Merit kazanmaya en yakın ödüller', 'Closest awards (merit sources)') + '</div>';
      if (al.length) {
        al.forEach(function (x) { h += mtAwRow(x[0], x[1]); });
        h += '<div style="margin-top:4px;color:#9ca3af;font-size:11px;">' + T('Awards sayfasında açtığın bölümlerden (Honors/Medals) okunur.', 'Read from the Awards page sections (Honors/Medals) you opened.') + '</div>';
      } else h += '<div style="color:#9ca3af;">' + T('Awards sayfasını (Honors ve Medals sekmeleri) bir kez aç, ilerleme buraya gelir.', 'Open the Awards page (Honors and Medals tabs) once to load progress.') + '</div>';
      var st = gmGet('merit-aw-st', null);
      h += '<div style="margin-top:6px;font-size:11px;color:#9ca3af;"><span id="th-mtst">' + (st ? String(st.m).replace(/</g, '&lt;') : '') + '</span> · <span id="th-mttrv">' + String(gmGet('merit-trv-st', '') || '').replace(/</g, '&lt;') + '</span> <a href="#" data-scan="1" style="color:#60a5fa;">' + T('Şimdi tara', 'Scan now') + '</a></div>';
      if (ups && ups.d && ups.d.length) {
        h += '<details style="margin-top:8px;"><summary style="cursor:pointer;color:#9ca3af;">' + T('Upgrade seviyeleri', 'Upgrade levels') + '</summary><table style="width:100%;border-collapse:collapse;">';
        ups.d.slice().sort(function (x, y) { return y[1] - x[1]; }).forEach(function (e) { var full = e[1] >= e[2]; h += '<tr><td style="padding:2px 4px;border-top:1px solid #374151;color:' + (e[1] ? '#e5e7eb' : '#6b7280') + ';">' + String(e[0]).replace(/</g, '&lt;') + '</td><td style="padding:2px 4px;border-top:1px solid #374151;text-align:right;font-weight:700;color:' + (full ? '#86efac' : e[1] ? '#e5e7eb' : '#6b7280') + ';">' + e[1] + ' / ' + e[2] + '</td></tr>'; });
        h += '</table></details>';
      } else h += '<div style="margin-top:6px;color:#9ca3af;font-size:11px;">' + T('Upgrade isimleri için bir kez Merits sayfasını aç.', 'Open the Merits page once for upgrade names.') + '</div>';
      pn.innerHTML = h;
      pn.addEventListener('click', function (ev) { if (mtPinToggle(ev)) { ev.preventDefault(); mtRefresh(); } });
      var sc = pn.querySelector('[data-scan]'); if (sc) sc.addEventListener('click', function (ev) { ev.preventDefault(); sc.textContent = T('taranıyor…', 'scanning…'); mtTrvLoad(true); mtFullScan(true); });
      return;
      var m = mtRows(j); h += '<div style="color:#9ca3af;margin-bottom:4px;">' + T('Upgrade isimleri için bir kez Merits sayfasını aç.', 'Open the Merits page once to get upgrade names.') + '</div>';
      m.extra.forEach(function (e) { h += '<div style="color:#fbbf24;">' + e[0] + ': <b>' + e[1] + '</b></div>'; });
      if (!m.rows.length && !m.extra.length) h += '<div style="color:#f87171;">' + T('Beklenmeyen yanıt: ', 'Unexpected response: ') + JSON.stringify(j).slice(0, 200) + '</div>';
      h += '<table style="width:100%;border-collapse:collapse;margin-top:6px;">';
      m.rows.forEach(function (e) { h += '<tr><td style="padding:2px 4px;border-top:1px solid #374151;">' + String(e[0]).replace(/</g, '&lt;') + '</td><td style="padding:2px 4px;border-top:1px solid #374151;text-align:right;font-weight:700;">' + String(e[1]).replace(/</g, '&lt;') + '</td></tr>'; });
      h += '</table>';
      pn.innerHTML = h;
    } catch (e) { pn.textContent = T('Alınamadı: ', 'Could not load: ') + ((e && e.message) || '?'); }
  }
  var MT_STAT = { 'Argentina': 'argtravel', 'Mexico': 'mextravel', 'UAE': 'uaetravel', 'United Arab Emirates': 'uaetravel', 'Hawaii': 'hawtravel', 'Japan': 'japtravel', 'United Kingdom': 'uktravel', 'South Africa': 'satravel', 'Switzerland': 'switravel', 'China': 'chitravel', 'Cayman Islands': 'caytravel', 'Canada': 'cantravel' };
  var MT_RULES = [
    [/finishing hits? with rifles?/i, /rifle.*hit|hit.*rifle/], [/finishing hits? with shotguns?/i, /shotgun.*hit|hit.*shotgun/], [/finishing hits? with pistols?/i, /pistol.*hit|hit.*pistol/],
    [/finishing hits? with smgs?/i, /smg.*hit|hit.*smg|submachine/], [/finishing hits? with (fists|fist)/i, /h2h|hand.*hit|fist|kick/], [/finishing hits? with clubbing/i, /club.*hit|hit.*club|axe/],
    [/finishing hits? with piercing/i, /pierc/], [/finishing hits? with slashing/i, /slash/], [/finishing hits? with mechanical/i, /mechanical/],
    [/finishing hits? with machine/i, /machine.*hit|hit.*machine/], [/finishing hits? with heavy/i, /heavy.*hit|hit.*heavy|artillery/], [/finishing hits? with temporary/i, /temp.*hit|hit.*temp|temporary/],
    [/critical hits/i, /critical/], [/successfully defend against|win [\d,]+ defends/i, /defendswon$|defends\.won$|defends\.won\./], [/\bwin [\d,]+ attacks?\b/i, /attackswon$|attacks\.won$/],
    [/rounds/i, /roundsfired|rounds.*fired|fired.*rounds/], [/refill your energy/i, /energyrefill|refills?\.energy|^refills$/], [/refill your nerve/i, /nerverefill|refills?\.nerve/], [/travel abroad|travel [\d,]+ times|trips/i, /traveltimes|travel.*(times|total)$/],
    [/defeat [\d,]+ people while abroad/i, /travel\.attacks_won$/],
    [/import [\d,]+ items? from abroad/i, /itemsboughtabroad|itemsabroad|boughtabroad|travel\.items_bought$/],
    [/collect [\d,]+ bount/i, /bountiescollected|bount.*collected/], [/organi[sz]ed crimes/i, /organi[sz]edcrimes|organi[sz]ed.*crimes/], [/revive/i, /revives/], [/go to (?:the )?hospital [\d,]+ times?/i, /hospital\.times_hospitali[sz]ed$|(^|\.)timeshospitali[sz]ed$|(^|\.)hospital$/],
    [/gain [\d,]+ strength/i, /(^|\.)strength$/], [/gain [\d,]+ speed/i, /(^|\.)speed$/], [/gain [\d,]+ dexterity/i, /(^|\.)dexterity$/], [/gain [\d,]+ defense/i, /(^|\.)defense$/], [/total stats/i, /totalstats|(^|\.)total$/],
    [/mug/i, /moneymugged|mugged/], [/stalemate|draw/i, /draw/]
  ];
  function mtFind(d, re) { var best = null; for (var k in d) if (re.test(k) && (best === null || k.length < best.length)) best = k; return best === null ? null : d[best]; }
  var mtTrvBusy = false;
  function mtTrvSt(m) { gmSet('merit-trv-st', m); var el = document.getElementById('th-mttrv'); if (el) el.textContent = m; }
  async function mtTrvLoad(force) {
    var c = gmGet('merit-trv', null);
    if (mtTrvBusy || !keyOk()) return;
    if (!force && ((c && Date.now() - c.at < 1800000) || (c && c.fail && Date.now() - c.fail < 600000))) return;
    mtTrvBusy = true;
    var tries = ['user/personalstats?stat=' + Object.keys(MT_STAT).map(function (k) { return MT_STAT[k]; }).filter(function (v, i2, a2) { return a2.indexOf(v) === i2; }).join(','), 'user/personalstats?cat=all'], out = {}, msg = '', nAll = 0;
    for (var ti = 0; ti < tries.length; ti++) {
      try {
        var j = await prApi(tries[ti]);
        if (j && j.error) { msg = (j.error.error || 'API') + ' (' + (j.error.code != null ? j.error.code : '?') + ')'; continue; }
        var cnt = 0;
        (function walk(o, d, path) {
          if (!o || typeof o !== 'object' || d > 7 || cnt > 2500) return;
          if (Array.isArray(o)) { o.forEach(function (it) { if (it && typeof it === 'object' && it.name && typeof it.value === 'number') { out[String(it.name).toLowerCase()] = it.value; cnt++; } else walk(it, d + 1, path); }); return; }
          for (var k in o) { var pk = (path ? path + '.' : '') + String(k).toLowerCase(); if (typeof o[k] === 'number') { out[pk] = o[k]; if (!(pk.indexOf('.') < 0)) out[String(k).toLowerCase()] = out[String(k).toLowerCase()] == null ? o[k] : out[String(k).toLowerCase()]; cnt++; } else walk(o[k], d + 1, pk); }
        })(j, 0, '');
        if (ti === 1) nAll = cnt;
        if (!cnt) msg = T('Yanıtta sayı yok: ', 'No numbers: ') + JSON.stringify(j).slice(0, 120);
      } catch (e) { msg = (e && e.message) || 'hata'; }
    }
    if (Object.keys(out).length) { gmSet('merit-trv', { at: Date.now(), d: out }); var ks = Object.keys(out), hit = ks.filter(function (k) { return /rifle|critical|defend|attack/.test(k); }).slice(0, 6); mtTrvSt(T('İstatistik okundu: ', 'Stats read: ') + ks.length + T(' alan', ' fields')); }
    else { gmSet('merit-trv', { at: 0, fail: Date.now(), d: {} }); mtTrvSt(T('İstatistik alınamadı: ', 'Stats failed: ') + msg); }
    mtTrvBusy = false; mtLast = ''; mtRefresh();
  }
  function mtEnr(v) {
    if (v[1] || v[0] > 0) return v;
    var t = gmGet('merit-trv', null); if (!t || !t.d) return v;
    var ds = v[2] || '', n = 0, c = null, m = /Travel to (.+?) ([\d,]+) times/i.exec(ds);
    if (m) { m[1] = m[1].trim().replace(/^the\s+/i, ''); var st = MT_STAT[m[1].trim()], tv = st ? mtFind(t.d, new RegExp(st + '$')) : null; if (tv == null) { var cn = m[1].trim().toLowerCase().replace(/[^a-z]/g, ''); tv = mtFind(t.d, new RegExp(cn + '.*trav|trav.*' + cn + '|travel\\.' + m[1].trim().toLowerCase().replace(/ /g, '_') + '$|^' + cn.slice(0, 3) + 'trav|\.' + cn.slice(0, 3) + 'trav')); } if (tv != null) { n = parseFloat(m[2].replace(/,/g, '')); c = Number(tv); } }
    else {
      var nm = /([\d,]*\d)/.exec(ds); if (!nm) return v;
      for (var i = 0; i < MT_RULES.length && c == null; i++) if (MT_RULES[i][0].test(ds)) { var fv = mtFind(t.d, MT_RULES[i][1]); if (fv != null) { c = Number(fv); n = parseFloat(nm[1].replace(/,/g, '')); } }
    }
    if (c == null) {
      var nm2 = /([\d,]*\d)/.exec(ds);
      if (nm2) {
        n = parseFloat(nm2[1].replace(/,/g, '')); var norm = ds.replace(/[\d,]*\d/, '#'), aw2 = gmGet('merit-aw', null), dd = aw2 && aw2.d || {};
        for (var kk in dd) { var vv = dd[kk]; if (vv && vv[1] && String(vv[2] || '').replace(/[\d,]*\d/, '#') === norm) { var pm = /^\s*([\d,]+)\s*\//.exec(String(vv[1])); if (pm) { c = parseFloat(pm[1].replace(/,/g, '')); break; } } }
      }
    }
    if (c == null || !(n > 0)) return v;
    if (c >= n) return [100, c.toLocaleString('en-US') + ' / ' + n.toLocaleString('en-US') + ' ✓', v[2], v[3]];
    return [Math.round(c / n * 1000) / 10, c.toLocaleString('en-US') + ' / ' + n.toLocaleString('en-US'), v[2], v[3]];
  }
  function mtPct(p) { return p >= 100 ? '100' : p >= 99.95 ? '99.9' : (p >= 10 ? String(Math.floor(p)) : String(Math.round(p * 10) / 10)); }
  function mtPins() { var p = gmGet('merit-pins', []); return Array.isArray(p) ? p : []; }
  function mtPinStar(nm) { var on = mtPins().indexOf(nm) >= 0; return '<span data-pin="' + encodeURIComponent(nm) + '" title="' + T('Üstte sabitle', 'Pin on top') + '" style="cursor:pointer;color:#fbbf24;margin-right:3px;">' + (on ? '★' : '☆') + '</span>'; }
  function mtPinToggle(ev) {
    var t = ev.target; if (!t || !t.getAttribute || !t.getAttribute('data-pin')) return false;
    var nm = decodeURIComponent(t.getAttribute('data-pin')), p = mtPins(), i = p.indexOf(nm);
    if (i >= 0) p.splice(i, 1); else p.push(nm);
    gmSet('merit-pins', p); return true;
  }
  function mtAwRow(nm, v) {
    v = mtEnr(v);
    return '<div title="' + String(v[2]).replace(/"/g, '&quot;') + '" style="padding:3px 0;border-top:1px solid #374151;"><div style="display:flex;justify-content:space-between;gap:6px;"><span style="min-width:0;">' + mtPinStar(nm) + String(nm).replace(/</g, '&lt;') + ' <span style="font-size:10px;color:#9ca3af;">' + (v[3] === 'm' ? 'medal' : 'honor') + '</span></span><b style="color:' + (v[0] >= 80 ? '#86efac' : '#e5e7eb') + ';white-space:nowrap;">' + (v[0] === 0 && !v[1] ? '—' : mtPct(v[0]) + '%') + '</b></div><div style="font-size:10px;color:#9ca3af;">' + String(v[2]).replace(/</g, '&lt;') + (v[1] ? ' · ' + v[1] : (v[0] === 0 ? ' · ' + T('Torn bu ödülün ilerlemesini göstermiyor', 'Torn does not show progress for this award') : '')) + '</div></div>';
  }
  /* Merit: bulunduğun sayfaya uygun ödüllerin ilerlemesini otomatik göster */
  var MT_CTX = [
    ['travel', /sid=travel|travelagency/i, /travel|flight|abroad/i, 'Uçuş'],
    ['gym', /gym\.php|sid=gym/i, /gain [\d,]+ (strength|speed|defense|dexterity)|total stats|gym|train/i, 'Gym'],
    ['attack', /sid=attack/i, /attack|defend|hit|damage|respect|mug|critical|stalemate|escape|assist|finishing|chain|bullet|rounds|hospitali[sz]/i, 'Saldırı'],
    ['crimes', /sid=crimes/i, /offenses|skill level|crime/i, 'Crimes'],
    ['oc', /organizedcrime|tab=crimes|sid=oc/i, /organi[sz]ed crime/i, 'OC'],
    ['jail', /jailview|jail\.php/i, /bust|jail|bail/i, 'Hapishane'],
    ['hosp', /hospitalview/i, /revive|hospital/i, 'Hastane'],
    ['bazaar', /bazaar|imarket|sid=ItemMarket|sid=market/i, /bazaar|market|sell|buy|purchase/i, 'Market'],
    ['casino', /casino|sid=(slots|roulette|blackjack|poker|keno|craps|bookie|lottery|highlow|wheel|spinthewheel)/i, /casino|bet|slot|roulette|poker|blackjack|lottery|wheel/i, 'Casino'],
    ['bank', /bank\.php/i, /bank|invest/i, 'Banka'],
    ['edu', /sid=education|education\.php/i, /education|course/i, 'Eğitim'],
    ['company', /sid=companies|companies\.php|jobs\.php/i, /company|employee|job|promot/i, 'Şirket'],
    ['stocks', /sid=stocks/i, /stock|dividend/i, 'Borsa']
  ];
  var MT_COUNTRIES = ['Mexico', 'Cayman Islands', 'Canada', 'Hawaii', 'United Kingdom', 'Argentina', 'Switzerland', 'Japan', 'China', 'UAE', 'United Arab Emirates', 'South Africa'];
  var mtCountry = '', mtLast = '';
  document.addEventListener('click', function (ev) {
    if (!/sid=travel|travelagency/i.test(location.pathname + location.search)) return;
    var el = ev.target, n = 0;
    while (el && el !== document.body && n < 6) {
      var tx = (el.textContent || '');
      if (tx.length < 600) { for (var i = 0; i < MT_COUNTRIES.length; i++) if (tx.indexOf(MT_COUNTRIES[i]) >= 0) { mtCountry = MT_COUNTRIES[i]; return; } }
      el = el.parentElement; n++;
    }
  }, true);
  function mtAutoTick() {
    var old = document.getElementById('th-mta');
    if (!ui.mtr || !ui.mta) { if (old) old.remove(); return; }
    var url = location.pathname + location.search, ctx = null;
    for (var i = 0; i < MT_CTX.length; i++) if (MT_CTX[i][1].test(url)) { ctx = MT_CTX[i]; break; }
    if (!ctx) { mtLast = ''; mtCountry = ''; if (old) old.remove(); return; }
    var bx = document.getElementById('th-sbx2'); if (old && bx && old.parentNode === bx.parentNode && (old.compareDocumentPosition(bx) & 4)) bx.parentNode.insertBefore(old, bx.nextSibling);
    if (ctx[0] === 'travel') {
      var tm = /(?:^|\n)\s*To:\s*([A-Za-z ]+?)\s*(?:\n|$)/.exec(document.body.innerText || '');
      if (tm) for (var ci = 0; ci < MT_COUNTRIES.length; ci++) if (MT_COUNTRIES[ci].toLowerCase() === tm[1].trim().toLowerCase()) { mtCountry = MT_COUNTRIES[ci]; break; }
    }
    if (ctx[0] === 'travel') mtTrvLoad();
    var key = ctx[0];
    if (key === mtLast) return;
    var aw = gmGet('merit-aw', null); if (!aw || !aw.d) aw = { d: {} };
    mtLast = key;
    var al = Object.keys(aw.d).map(function (k) { return [k, aw.d[k]]; }).filter(function (x) {
      var t = x[0] + ' ' + x[1][2]; if (x[1][0] >= 100 || !ctx[2].test(t)) return false;
      return true;
    }).map(function (x) { return [x[0], mtEnr(x[1])]; }).filter(function (x) { return x[1][0] < 100; }).sort(function (a, b) { var ma = ctx[0] === 'travel' && mtCountry && (a[0] + ' ' + a[1][2]).indexOf(mtCountry) >= 0 ? 1 : 0, mb = ctx[0] === 'travel' && mtCountry && (b[0] + ' ' + b[1][2]).indexOf(mtCountry) >= 0 ? 1 : 0; return (mb - ma) || (b[1][0] - a[1][0]); }).slice(0, ctx[0] === 'travel' ? 14 : 6);
    if (old) old.remove();
    var awc = gmGet('merit-aw', null);
    if (!al.length && awc && awc.full) return;
    var pn = document.createElement('div'); pn.id = 'th-mta';
    var host = document.querySelectorAll('[class*="userInformation___"]')[0];
    pn.style.cssText = host ? 'box-sizing:border-box;width:100%;margin-top:6px;padding:6px 8px;background:#1f2937;border:1px solid #4b5563;border-radius:4px;font:12px Arial,sans-serif;color:#e5e7eb;' : 'position:fixed;z-index:2147482000;right:14px;bottom:14px;width:270px;max-height:50vh;overflow:auto;padding:8px 10px;background:#1f2937;border:1px solid #4b5563;border-radius:6px;font:12px Arial,sans-serif;color:#e5e7eb;';
    var h = '<div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:4px;"><span>Merit · ' + T(ctx[3], ({ 'Uçuş': 'Travel', 'Saldırı': 'Attack', 'Hapishane': 'Jail', 'Hastane': 'Hospital', 'Banka': 'Bank', 'Eğitim': 'Education', 'Şirket': 'Company', 'Borsa': 'Stock market' })[ctx[3]] || ctx[3]) + '' + '</span><span data-x="1" style="cursor:pointer;color:#9ca3af;">✕</span></div>';
    al.forEach(function (x) { h += mtAwRow(x[0], x[1]); });
    if (!al.length) { var st2 = gmGet('merit-aw-st', null); h += '<div style="color:#9ca3af;">' + T('Bu sayfa için kayıtlı ödül yok. ', 'No stored awards for this page. ') + (st2 ? String(st2.m).replace(/</g, '&lt;') : '') + '</div>'; }
    if (al.some(function (x) { return x[1][0] === 0 && !x[1][1]; })) h += '<div style="margin-top:4px;font-size:10px;color:#9ca3af;">' + String(gmGet('merit-trv-st', '') || '').replace(/</g, '&lt;') + '</div>';
    pn.innerHTML = h;
    pn.addEventListener('click', function (e) { if (e.target && e.target.getAttribute && e.target.getAttribute('data-x')) pn.remove(); });
    pn.addEventListener('click', function (e) { if (mtPinToggle(e)) { mtLast = ''; mtAutoTick(); } });
    if (host) { var bx2 = document.getElementById('th-sbx2'); if (bx2 && bx2.parentNode === host) host.insertBefore(pn, bx2.nextSibling); else host.appendChild(pn); } else document.body.appendChild(pn);
  }
  setInterval(mtAutoTick, 1200);
  /* Ana sayfa: Battle Stats kutusunun altında modifier'lı (efektif) statlar */
  var bseSig = '', bseApiD = null, bseApiAt = 0, bseBusy = false, bseLog = false;
  async function bseLoad() {
    if (bseBusy || !keyOk() || Date.now() - bseApiAt < 60000) return;
    bseBusy = true; bseApiAt = Date.now();
    try {
      var j = await prApi('user/battlestats'), b = (j && j.battlestats) || j || {}, out = {};
      ['strength', 'defense', 'speed', 'dexterity'].forEach(function (k) {
        var o = b[k]; if (!o || typeof o !== 'object') return;
        var v = Number(o.value), md = Number(o.modifier), mo = Number(o.modified);
        if (!isFinite(v)) return;
        var pc = isFinite(md) ? md : null;
        if (isFinite(mo) && v) pc = Math.round((mo / v - 1) * 1000) / 10;
        out[k.charAt(0).toUpperCase() + k.slice(1)] = [v, pc == null ? 0 : pc, isFinite(mo) ? mo : null];
      });
      var oks = Object.keys(out), frac = oks.length === 4 && oks.every(function (kk) { return out[kk][2] == null && Math.abs(out[kk][1]) <= 3; }) && oks.some(function (kk) { return out[kk][1] % 1 !== 0; });
      if (frac) oks.forEach(function (kk) { out[kk][1] = Math.round(out[kk][1] * 1000) / 10; });
      if (Object.keys(out).length === 4) bseApiD = out; else if (!bseLog) { bseLog = true; try { console.log('[torn-helper] bse api', JSON.stringify(j).slice(0, 300)); } catch (e) {} }
    } catch (e) { if (!bseLog) { bseLog = true; try { console.log('[torn-helper] bse api error', e && e.message); } catch (e2) {} } }
    bseBusy = false;
  }
  function bseTick() {
    var old = document.getElementById('th-bse');
    if (!ui.bse || !/^\/(index\.php)?$/.test(location.pathname)) { if (old) old.remove(); bseSig = ''; return; }
    bseLoad();
    var heads = document.querySelectorAll('h1,h2,h3,h4,h5,div,span,p,a'), hd = null, i;
    for (i = 0; i < heads.length; i++) { if (/^\s*Battle Stats\s*$/i.test(heads[i].textContent || '') && !heads[i].querySelector('div')) hd = heads[i]; }
    if (!hd) { if (old) old.remove(); bseSig = ''; if (!bseLog) { bseLog = true; try { console.log('[torn-helper] bse: Battle Stats baslik bulunamadi'); } catch (e) {} } return; }
    var box = hd, n = 0;
    while (box && n < 10) {
      var tx = box.innerText || '';
      if (/Strength/.test(tx) && /Dexterity/.test(tx)) break;
      box = box.parentElement; n++;
    }
    if (!box || n >= 10 || /Working Stats|General Information/.test(box.innerText || '')) { if (old) old.remove(); return; }
    var rows = box.querySelectorAll('*'), got = {}, order = ['Strength', 'Defense', 'Speed', 'Dexterity'];
    for (i = 0; i < rows.length; i++) {
      if (rows[i].children.length > 8) continue;
      var t = (rows[i].innerText || '').replace(/\s+/g, ' ').trim(), m = /^(Strength|Defense|Speed|Dexterity)\s*([\d,]+)\s*(?:([+\-\u2212])\s*(\d+(?:\.\d+)?)\s*%)?/.exec(t);
      if (!m || got[m[1]]) continue;
      var base = Number(m[2].replace(/,/g, '')), pc = m[4] ? Number(m[4]) * (m[3] === '+' ? 1 : -1) : 0;
      if (isFinite(base)) got[m[1]] = [base, pc, null];
    }
    var useApi = !!bseApiD, src = useApi ? bseApiD : got;
    if (useApi && Object.keys(got).length === 4 && order.some(function (k) { return got[k][1] !== 0; })) {
      src = {}; order.forEach(function (k) { src[k] = [bseApiD[k][0], got[k][1], null]; });
    }
    if (Object.keys(src).length < 4) return;
    var sig = order.map(function (k) { return src[k].join(':'); }).join('|') + (lang0() || '') + (useApi ? 'a' : 'd');
    if (old && sig === bseSig && old.previousElementSibling === box) return;
    bseSig = sig;
    if (old) old.remove();
    var pn = document.createElement('div'); pn.id = 'th-bse';
    pn.style.cssText = 'box-sizing:border-box;margin-top:10px;background:#2c2c2c;border:1px solid #3a3a3a;border-radius:5px;font:13px Arial,sans-serif;color:#ddd;overflow:hidden;';
    var tot = 0, tb = 0, h = '<div style="padding:7px 10px;font-weight:700;background:#1f1f1f;color:#fff;">' + T('Efektif Battle Stats (modifier dahil)', 'Effective Battle Stats (with modifiers)') + '</div>';
    order.forEach(function (k) {
      var b = src[k][0], pc2 = src[k][1], ef = src[k][2] != null ? Math.round(src[k][2]) : Math.round(b * (1 + pc2 / 100)); tot += ef; tb += b;
      h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 10px;border-top:1px solid #3a3a3a;"><span style="font-weight:700;">' + k + '</span><span><b style="color:' + (pc2 > 0 ? '#9be36b' : (pc2 < 0 ? '#f87171' : '#ddd')) + ';">' + ef.toLocaleString('en-US') + '</b> <span style="color:#9ca3af;font-size:11px;">(' + (pc2 > 0 ? '+' : '') + pc2 + '%)</span></span></div>';
    });
    h += '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 10px;border-top:1px solid #3a3a3a;font-weight:700;"><span>Total</span><span>' + tot.toLocaleString('en-US') + ' <span style="color:' + (tot >= tb ? '#9be36b' : '#f87171') + ';font-size:11px;">(' + (tot >= tb ? '+' : '') + (tot - tb).toLocaleString('en-US') + ')</span></span></div>';
    pn.innerHTML = h;
    box.parentNode.insertBefore(pn, box.nextSibling);
  }
  function lang0() { try { return curLang(); } catch (e) { return 'en'; } }
  setInterval(bseTick, 1500);
  /* Şirket çalışanları: tek tuşla herkesi eğit */
  var ctrBusy = false; /* 1.7.12: one train per employee per click: key = data-user, hard cap = employees at start */
  function ctrEnabled() {
    var out = [], lis = document.querySelectorAll('ul.employee-list > li');
    for (var i = 0; i < lis.length; i++) { var b = lis[i].querySelector('.train .btn button.torn-btn'); if (b && !b.disabled) out.push([lis[i], b]); }
    return out;
  }
  function ctrKey(li) {
    var du = li.getAttribute && li.getAttribute('data-user');
    if (du) return 'u' + du;
    var tl = li.querySelector('[href*="trainemp"]'), tm = tl && /[?&]ID=(\d+)/.exec(tl.getAttribute('href') || '');
    if (tm) return 'u' + tm[1];
    var a = li.querySelector('a[href*="XID="]'), m = a && /XID=(\d+)/.exec(a.getAttribute('href') || '');
    if (m) return 'u' + m[1];
    var all = document.querySelectorAll('ul.employee-list > li');
    return 'i' + Array.prototype.indexOf.call(all, li) + ':' + (li.id || '');
  }
  function ctrTodo(run) {
    var done = (run && run.done) || [];
    return ctrEnabled().filter(function (z) { return done.indexOf(ctrKey(z[0])) < 0; });
  }
  function ctrWait(fn, ms) { return new Promise(function (res) { var t0 = Date.now(), iv = setInterval(function () { var r = fn(); if (r || Date.now() - t0 > ms) { clearInterval(iv); res(r); } }, 150); }); }
  async function ctrRun() {
    if (ctrBusy) return; ctrBusy = true;
    try {
      var run = gmGet('ctr-run', null) || { at: Date.now(), n: 0 };
      if (!run.done) run.done = [];
      if (!run.cap) { run.cap = ctrEnabled().length; gmSet('ctr-run', run); }
      for (var guard = 0; guard < 40; guard++) {
        if (run.n >= run.cap) break;
        var list = ctrTodo(run); if (!list.length) break;
        var li = list[0][0], b = list[0][1], key = ctrKey(li);
        if (run.done.indexOf(key) >= 0) break;
        /* shared 2-minute lock per employee: stops a second script instance, tab or reload from training the same person again */
        var clk = gmGet('ctr-clk', null) || {}, nowT = Date.now();
        Object.keys(clk).forEach(function (k0) { if (nowT - clk[k0] > 120000) delete clk[k0]; });
        if (clk[key]) { run.done.push(key); gmSet('ctr-run', run); continue; }
        clk[key] = nowT; gmSet('ctr-clk', clk);
        run.done.push(key); run.n++; run.at = Date.now(); gmSet('ctr-run', run);
        b.click();
        var conf = await ctrWait(function () {
          var bs = li.querySelectorAll('.train-info button, .train-info a'), k;
          for (k = 0; k < bs.length; k++) { var tx = (bs[k].textContent || '').trim(); if (tx && !/^(no|cancel|hayır|iptal)$/i.test(tx) && bs[k].offsetParent !== null) return bs[k]; }
          return null;
        }, 2500);
        if (conf) conf.click();
        await ctrWait(function () { if (!li.isConnected) return true; var bb = li.querySelector('.train .btn button.torn-btn'); return !bb || bb.disabled; }, 4000);
        await ctrWait(function () { return false; }, 900);
      }
    } catch (e) {}
    gmSet('ctr-run', null); ctrBusy = false;
  }
  function ctrTick() {
    var old = document.getElementById('th-ctr'), list = document.querySelector('ul.employee-list');
    if (!ui.ctr || !/companies\.php/i.test(location.pathname) || !list) { if (old) old.remove(); return; }
    var run = gmGet('ctr-run', null), n = ctrEnabled().length, nTodo = ctrTodo(run).length;
    if (!old) {
      old = document.createElement('div'); old.id = 'th-ctr'; old.style.cssText = 'text-align:right;padding:4px 8px;';
      var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'torn-btn'; bt.style.cssText = 'cursor:pointer;';
      bt.addEventListener('click', function () { if (!bt.disabled) { gmSet('ctr-run', { at: Date.now(), n: 0, done: [] }); ctrRun(); } });
      old.appendChild(bt); list.parentNode.insertBefore(old, list);
    }
    var b2 = old.firstChild, txt = T('HEPSİNİ EĞİT', 'TRAIN ALL') + ' (' + n + ')';
    if (b2.textContent !== txt) b2.textContent = txt;
    b2.disabled = !n || ctrBusy; b2.style.opacity = n ? '' : '0.5';
    if (run && Date.now() - run.at < 90000 && nTodo && !ctrBusy) ctrRun();
    else if (run && !ctrBusy && (!nTodo || Date.now() - run.at >= 90000)) gmSet('ctr-run', null);
  }
  setInterval(ctrTick, 1500);

  /* Company profile: which special unlocks at which star rating (data: tornstats.com company pages, Dec 2026) */
  var CPS_DATA = {"Hair Salon":[[1,"Debate",1,"Experience","Deneyim"],[3,"Gossip",10,"View a player's cash on hand","Oyuncunun elindeki paray\u0131 g\u00f6r"],[5,"Rumors",0,"2.0 opponent stealth reduction","Rakibin stealth de\u011ferini 2.0 d\u00fc\u015f\u00fcr\u00fcr"],[7,"Cutting Corners",1,"30 minute education time reduction","E\u011fitim s\u00fcresini 30 dakika k\u0131salt\u0131r"],[10,"Sweeney's Revenge",0,"20% slashing weapon damage","Kesici silah hasar\u0131 +%20"]],"Law Firm":[[1,"Bail Bondsman",0,"50% bail cost reduction","Kefalet maliyeti \u2212%50"],[3,"Background Check",10,"View someone's stats","Birinin statlar\u0131n\u0131 g\u00f6r"],[5,"Closing Argument",0,"Easier to bust more people at once","Birden fazla ki\u015fiyi bust etmek kolayla\u015f\u0131r"],[7,"Loophole",0,"20% organised crime skill","Organized crime becerisi +%20"],[10,"Educated Decisions",0,"View success chance of potential busts","Bust ba\u015far\u0131 \u015fans\u0131n\u0131 g\u00f6r"]],"Flower Shop":[[1,"Rare Import",3,"Special flower","\u00d6zel \u00e7i\u00e7ek"],[3,"Cultivation",0,"25% illegal production success & skill gain","Yasa d\u0131\u015f\u0131 \u00fcretim ba\u015far\u0131s\u0131 ve beceri kazanc\u0131 +%25"],[5,"Herbal Cleansing",1,"Lowers drug addiction","Uyu\u015fturucu ba\u011f\u0131ml\u0131l\u0131\u011f\u0131n\u0131 azalt\u0131r"],[7,"Over Capacity",0,"5 travel flower capacity","Seyahatte +5 \u00e7i\u00e7ek kapasitesi"],[10,"Floral Contacts",10,"View flower stock analysis in all countries","T\u00fcm \u00fclkelerde \u00e7i\u00e7ek stok analizini g\u00f6r"]],"Car Dealership":[[1,"Test Drive",5,"Racing point","Yar\u0131\u015f puan\u0131"],[3,"Discount Parts",0,"75% car parts cost reduction","Araba par\u00e7as\u0131 maliyeti \u2212%75"],[5,"Salesman",0,"Anonymous Item Market listings are free (fee 10% to 0%)","Item Market anonim ilan \u00fccreti %10 yerine %0"],[7,"Two-Faced",0,"25% fraud success & skill gain","Doland\u0131r\u0131c\u0131l\u0131k ba\u015far\u0131s\u0131 ve beceri kazanc\u0131 +%25"],[10,"Getaway Car",0,"Escape option always available in attacks","Sald\u0131r\u0131larda ka\u00e7\u0131\u015f se\u00e7ene\u011fi her zaman a\u00e7\u0131k"]],"Clothing Store":[[1,"Fashion Show",1,"Experience","Deneyim"],[3,"Nine to Five",10,"100 endurance","100 endurance"],[5,"Activewear",0,"25% passive dexterity","Pasif dexterity +%25"],[7,"Secret Pockets",0,"75% incoming mug reduction","Gelen mug kayb\u0131 \u2212%75"],[10,"Tailoring",0,"20% armor mitigation bonus","Z\u0131rh hasar azaltma +%20"]],"Gun Shop":[[1,"Sales Discount",0,"20% standard ammo cost reduction","Standart m\u00fchimmat maliyeti \u2212%20"],[3,"Surplus",15,"Random special ammunition","Rastgele \u00f6zel m\u00fchimmat"],[5,"Skilled Analysis",0,"Always see the target's loadout","Hedefin te\u00e7hizat\u0131n\u0131 her zaman g\u00f6r"],[7,"Bandoleer",0,"+1 extra clip per weapon in attacks","Sald\u0131r\u0131da silah ba\u015f\u0131na +1 \u015farj\u00f6r"],[10,"Firearms Expert",0,"10% primary & secondary weapon damage","Birincil ve ikincil silah hasar\u0131 +%10"]],"Game Shop":[[1,"Ub3rg33k",0,"50% coding time reduction","Kodlama s\u00fcresi \u2212%50"],[3,"Early Release",100,"Money","Para"],[5,"Gamer",0,"100% happy gain from Game Console","Game Console mutluluk kazanc\u0131 +%100"],[7,"Power Levelling",10,"View progress to your next level","Sonraki seviyeye ilerlemeni g\u00f6r"],[10,"Overpowered",1,"1 nerve, 5 energy, 50 happiness","1 nerve, 5 enerji, 50 mutluluk"]],"Candle Shop":[[1,"Warming Therapy",1,"50 happiness","50 mutluluk"],[3,"Illumination",0,"50% awareness","Awareness +%50"],[5,"Calming Therapy",1,"2 nerve","2 nerve"],[7,"Reinvigorating Therapy",1,"5 energy","5 enerji"],[10,"Meditation",250,"Reveals a player's true level","Oyuncunun ger\u00e7ek seviyesini g\u00f6sterir"]],"Toy Shop":[[1,"Memory Lane",1,"50 happiness","50 mutluluk"],[3,"Jumble Sale",3,"Special plushie","\u00d6zel plushie"],[5,"Gamer",0,"100% happy gain from Game Console","Game Console mutluluk kazanc\u0131 +%100"],[7,"Over Capacity",0,"5 travel plushie capacity","Seyahatte +5 plushie kapasitesi"],[10,"Toy Importer",10,"View plushie stock analysis in all countries","T\u00fcm \u00fclkelerde plushie stok analizini g\u00f6r"]],"Adult Novelties":[[1,"Blackmail",1,"Money","Para"],[3,"Voyeur",20,"Erotic DVD","Erotic DVD"],[5,"Party Supplies",500,"Pack of Trojans","Trojan paketi"],[7,"Bondage",0,"25% enemy speed reduction","D\u00fc\u015fman speed \u2212%25"],[10,"Indecent",0,"Double happy gain from Erotic DVDs","Erotic DVD mutluluk kazanc\u0131 \u00d72"]],"Cyber Cafe":[[1,"Ub3rg33k",0,"50% coding time reduction","Kodlama s\u00fcresi \u2212%50"],[3,"Clone Data",25,"Virus","Vir\u00fcs"],[5,"Proxy Hacking",25,"Cancel a target's virus programming","Hedefin vir\u00fcs yazmas\u0131n\u0131 iptal et"],[7,"IP Tracing",25,"View who placed anonymous bounties","Anonim \u00f6d\u00fcl\u00fc kimin koydu\u011funu g\u00f6r"],[10,"Financial Phishing",25,"View details of someone's investment account","Birinin yat\u0131r\u0131m hesab\u0131 detaylar\u0131n\u0131 g\u00f6r"]],"Grocery Store":[[1,"Bagged Down",2,"Bag of candy","\u015eeker torbas\u0131"],[3,"Fast Metabolism",0,"10% consumable cooldown reduction","T\u00fcketilebilir cooldown \u2212%10"],[5,"Bottled Up",5,"Bottle of alcohol","Alkol \u015fi\u015fesi"],[7,"Absorption",0,"10% consumable gain","T\u00fcketilebilir kazanc\u0131 +%10"],[10,"Canned In",12,"Can of energy drink","Enerji i\u00e7ece\u011fi"]],"Theater":[[1,"Stagecraft",1,"Experience","Deneyim"],[3,"Dramatics",10,"Maximum stealth","Maksimum stealth"],[5,"Masked",0,"Cannot be targeted by spies","Casuslar seni hedefleyemez"],[7,"Twinlike",0,"25% forgery success & skill gain","Sahtecilik ba\u015far\u0131s\u0131 ve beceri kazanc\u0131 +%25"],[10,"Disguised",0,"Hidden destination & travelling status","Seyahat durumu ve var\u0131\u015f yeri gizli"]],"Sweet Shop":[[1,"Sweet Tooth",1,"50 happiness","50 mutluluk"],[3,"Sugar Rush",2,"Bag of candy","\u015eeker torbas\u0131"],[5,"Gluttony",10,"1,000 happiness","1.000 mutluluk"],[7,"Energy Rush",15,"Can of energy drink","Enerji i\u00e7ece\u011fi"],[10,"Voracious",30,"4,500 happiness","4.500 mutluluk"]],"Cruise Line":[[1,"Bursar",1,"25 casino tokens","25 casino token"],[3,"Portage",0,"2 travel item capacity","Seyahatte +2 e\u015fya kapasitesi"],[5,"R&R",1,"Drug addiction reduction","Uyu\u015fturucu ba\u011f\u0131ml\u0131l\u0131\u011f\u0131n\u0131 azalt\u0131r"],[7,"Destination Report",10,"View stock analysis of all items in a chosen country","Se\u00e7ilen \u00fclkedeki t\u00fcm e\u015fyalar\u0131n stok analizini g\u00f6r"],[10,"Freight",0,"3 travel item capacity","Seyahatte +3 e\u015fya kapasitesi"]],"Television Network":[[1,"Propaganda",5,"1 faction respect","1 faction respect"],[3,"Scoop",0,"50% newspaper advertising cost reduction","Gazete reklam maliyeti \u2212%50"],[5,"Inside Story",15,"View a player's stats and money","Oyuncunun statlar\u0131n\u0131 ve paras\u0131n\u0131 g\u00f6r"],[7,"Bad Publicity",0,"25% extortion success & skill gain","\u015eantaj ba\u015far\u0131s\u0131 ve beceri kazanc\u0131 +%25"],[10,"Press Pass",25,"Unlocks special privileges","\u00d6zel ayr\u0131cal\u0131klar\u0131n kilidini a\u00e7ar"]],"Zoo":[[1,"Fulfillment",1,"50 happiness","50 mutluluk"],[3,"Animal Instinct",0,"25% hunting income","Avc\u0131l\u0131k geliri +%25"],[5,"Special K",5,"Ketamine","Ketamine"],[7,"Eye of the Tiger",0,"70% awareness","Awareness +%70"],[10,"Seasoned Poacher",0,"3.0 accuracy","Accuracy +3.0"]],"Firework Stand":[[1,"Audaciousness",1,"2 nerve","2 nerve"],[3,"Illumination",0,"50% awareness","Awareness +%50"],[5,"Pyromania",0,"Flamethrower damage & accuracy","Alev silah\u0131 hasar\u0131 ve accuracy"],[7,"Explosives Expert",5,"Random bomb parts","Rastgele bomba par\u00e7alar\u0131"],[10,"Inferno",25,"Random incendiary ammunition","Rastgele yang\u0131n m\u00fchimmat\u0131"]],"Property Broker":[[1,"Commission",1,"Money","Para"],[3,"Job Satisfaction",1,"50 happiness","50 mutluluk"],[5,"Vendor",0,"Anonymous Item Market listings are free (fee 10% to 0%)","Item Market anonim ilan \u00fccreti %10 yerine %0"],[7,"Insider Trading",150,"Random property","Rastgele m\u00fclk"],[10,"Interior Connections",0,"10% property upgrade cost reduction","M\u00fclk geli\u015ftirme maliyeti \u2212%10"]],"Furniture Store":[[1,"Coffee Break",1,"3 energy","3 enerji"],[3,"Heavy Lifting",1,"Strength","Strength"],[5,"Removal",0,"15% theft crime exp & skill gain","H\u0131rs\u0131zl\u0131k crime exp ve beceri kazanc\u0131 +%15"],[7,"Beefcake",0,"25% passive strength","Pasif strength +%25"],[10,"Brute Force",0,"100% fist & kick damage","Yumruk ve tekme hasar\u0131 +%100"]],"Gas Station":[[1,"Molotov Cocktail",3,"Molotov cocktail","Molotof kokteyli"],[3,"Fueled",0,"25% passive speed","Pasif speed +%25"],[5,"Cauterize",0,"Occasional healing during combat","Sava\u015fta ara s\u0131ra iyile\u015fme"],[7,"Fireproof",0,"50% fire damage mitigation","Ate\u015f hasar\u0131 \u2212%50"],[10,"Blaze of Glory",0,"50% fire damage dealt","Verilen ate\u015f hasar\u0131 +%50"]],"Music Store":[[1,"Ambience",1,"50 happiness","50 mutluluk"],[3,"Well Tuned",0,"30% gym experience","Gym experience +%30"],[5,"High-fidelity",0,"2.0 opponent stealth reduction","Rakibin stealth de\u011ferini 2.0 d\u00fc\u015f\u00fcr\u00fcr"],[7,"Deafened",10,"Maximum stealth","Maksimum stealth"],[10,"The Score",0,"15% passive battle stats","Pasif sava\u015f statlar\u0131 +%15"]],"Nightclub":[[1,"Criminal Connections",1,"Experience","Deneyim"],[3,"Target Market",0,"25% illicit service success & skill gain","Yasa d\u0131\u015f\u0131 hizmet ba\u015far\u0131s\u0131 ve beceri kazanc\u0131 +%25"],[5,"Suppression",1,"Reduces drug addiction","Uyu\u015fturucu ba\u011f\u0131ml\u0131l\u0131\u011f\u0131n\u0131 azalt\u0131r"],[7,"Tolerance",0,"50% drug overdose risk reduction","Overdose riski \u2212%50"],[10,"Restraint",0,"Education is unaffected by drug addiction","E\u011fitim uyu\u015fturucu ba\u011f\u0131ml\u0131l\u0131\u011f\u0131ndan etkilenmez"]],"Pub":[[1,"Pub Lunch",1,"3 energy","3 enerji"],[3,"Drunken Master",0,"10% melee weapon damage","Yak\u0131n d\u00f6v\u00fc\u015f silah\u0131 hasar\u0131 +%10"],[5,"Liquid Courage",25,"Refill nerve bar","Nerve bar\u0131n\u0131 doldurur"],[7,"Lightweight",0,"50% nerve gain from alcohol","Alkolden nerve kazanc\u0131 +%50"],[10,"Buzzed",0,"15 maximum nerve","Maksimum nerve +15"]],"Gents Strip Club":[[1,"Happy Ending",1,"50 happiness","50 mutluluk"],[3,"Dancer's Flair",0,"25% passive dexterity","Pasif dexterity +%25"],[5,"Supple",0,"50% Tyrosine effectiveness & duration","Tyrosine etkisi ve s\u00fcresi +%50"],[7,"Pilates",0,"10% dexterity gym gains","Dexterity gym kazanc\u0131 +%10"],[10,"No Touching",0,"25% chance of dodging melee attacks","Yak\u0131n d\u00f6v\u00fc\u015f sald\u0131r\u0131s\u0131ndan ka\u00e7\u0131nma \u015fans\u0131 %25"]],"Restaurant":[[1,"Free Meals",1,"3 energy","3 enerji"],[3,"Butcher",0,"10% melee weapon damage","Yak\u0131n d\u00f6v\u00fc\u015f silah\u0131 hasar\u0131 +%10"],[5,"Flambayed",50,"Flame thrower","Alev silah\u0131"],[7,"Healthy Diet",0,"2.0% life regeneration","Can yenilenmesi +%2.0"],[10,"Professional Metabolism",0,"25% consumable cooldown reduction","T\u00fcketilebilir cooldown \u2212%25"]],"Oil Rig":[[1,"Danger Money",1,"Money","Para"],[3,"Embargo",50,"Halve a target's happiness","Hedefin mutlulu\u011funu yar\u0131ya indir"],[5,"Oil Mogul",3,"Reduce bank investment time by 1 hour","Banka yat\u0131r\u0131m s\u00fcresini 1 saat k\u0131salt\u0131r"],[7,"Tax Haven",0,"10% offshore bank interest","Offshore banka faizi +%10"],[10,"Fat Cat",0,"50% investment banking limit","Yat\u0131r\u0131m bankac\u0131l\u0131\u011f\u0131 limiti +%50"]],"Fitness Center":[[1,"Healthy Mind",1,"30 minute education time reduction","E\u011fitim s\u00fcresini 30 dakika k\u0131salt\u0131r"],[3,"Goal Oriented",0,"50% happy loss reduction in gym","Gym mutluluk kayb\u0131 \u2212%50"],[5,"Roid Rage",1,"Strength","Strength"],[7,"Athlete",0,"3% life regeneration per tick","Tick ba\u015f\u0131na can yenilenmesi +%3"],[10,"Training Regime",0,"3% gym gains","Gym kazanc\u0131 +%3"]],"Mechanic Shop":[[1,"Machinist",5,"Racing point","Yar\u0131\u015f puan\u0131"],[3,"Discount Parts",0,"75% car parts cost reduction","Araba par\u00e7as\u0131 maliyeti \u2212%75"],[5,"Junkyard Dog",10,"Random car","Rastgele araba"],[7,"Refurbish",0,"No car parts lost after crashing","Kazadan sonra par\u00e7a kayb\u0131 yok"],[10,"Driver",0,"50% racing skill gain","Yar\u0131\u015f becerisi kazanc\u0131 +%50"]],"Amusement Park":[[1,"Dauntless",1,"2 nerve","2 nerve"],[3,"Free Ride",10,"250 happiness for a target","Hedef i\u00e7in 250 mutluluk"],[5,"Unflinching",0,"10 maximum nerve","Maksimum nerve +10"],[7,"Adrenaline Rush",0,"25% Epinephrine effectiveness & duration","Epinephrine etkisi ve s\u00fcresi +%25"],[10,"Thrill Seeker",0,"10% crime exp & skill gain","Crime exp ve beceri kazanc\u0131 +%10"]],"Lingerie Store":[[1,"Nine to Five",10,"100 endurance","100 endurance"],[3,"Concealment",0,"2 travel item capacity","Seyahatte +2 e\u015fya kapasitesi"],[5,"Born Free",0,"50% passive speed & dexterity when not wearing armor","Z\u0131rhs\u0131zken pasif speed ve dexterity +%50"],[7,"Simp",0,"No property upkeep or staff costs","M\u00fclk bak\u0131m ve personel gideri yok"],[10,"Sex Appeal",0,"Free business class upgrades","\u00dccretsiz business class y\u00fckseltmesi"]],"Meat Warehouse":[[1,"Blood Thirst",1,"2 nerve","2 nerve"],[3,"Blood Splatter",0,"50% crime XP penalty reduction","Crime XP cezas\u0131 \u2212%50"],[5,"Carnage",0,"10 maximum nerve","Maksimum nerve +10"],[7,"Huntsman",0,"25% hunting skill gain","Avc\u0131l\u0131k becerisi kazanc\u0131 +%25"],[10,"Vampiric",0,"3.0% life regeneration","Can yenilenmesi +%3.0"]],"Farm":[[1,"Fulfillment",1,"50 happiness","50 mutluluk"],[3,"Animal Instinct",0,"25% hunting income","Avc\u0131l\u0131k geliri +%25"],[5,"Special K",5,"Ketamine","Ketamine"],[7,"Fertilizer",100,"Small explosive device","K\u00fc\u00e7\u00fck patlay\u0131c\u0131"],[10,"Early Riser",1,"7 energy","7 enerji"]],"Software Corporation":[[1,"Ub3rg33k",0,"50% coding time reduction","Kodlama s\u00fcresi \u2212%50"],[3,"Proxy Hacking",25,"Cancel a target's virus programming","Hedefin vir\u00fcs yazmas\u0131n\u0131 iptal et"],[5,"Intricate Hack",250,"Hack a company's bank account","Bir \u015firketin banka hesab\u0131n\u0131 hackle"],[7,"Hack the Planet",0,"25% computer crime success & skill gain","Bilgisayar su\u00e7u ba\u015far\u0131s\u0131 ve beceri kazanc\u0131 +%25"],[10,"Corporate Espionage",50,"View a company's financial details","Bir \u015firketin mali detaylar\u0131n\u0131 g\u00f6r"]],"Ladies Strip Club":[[1,"Hot Flush",1,"50 happiness","50 mutluluk"],[3,"Hench",0,"25% passive defense","Pasif defense +%25"],[5,"Hormonal",0,"50% Serotonin effectiveness & duration","Serotonin etkisi ve s\u00fcresi +%50"],[7,"Boxercise",0,"10% defense gym gains","Defense gym kazanc\u0131 +%10"],[10,"Hardbody",0,"30% incoming melee damage reduction","Gelen yak\u0131n d\u00f6v\u00fc\u015f hasar\u0131 \u2212%30"]],"Private Security Firm":[[1,"Off the Grid",20,"Bounty protection (72 hours)","\u00d6d\u00fcl korumas\u0131 (72 saat)"],[3,"Tactical Breach",0,"50% flash grenade intensity","Flash grenade yo\u011funlu\u011fu +%50"],[5,"Open Arsenal",75,"Random primary or secondary weapon","Rastgele birincil veya ikincil silah"],[7,"Regulation",0,"25% armor mitigation bonus with a full armor set","Tam z\u0131rh setiyle z\u0131rh hasar azaltma +%25"],[10,"Mercenary",1,"Converts job points into mission credits","\u0130\u015f puan\u0131n\u0131 mission credit'e \u00e7evirir"]],"Mining Corporation":[[1,"Salty",5,"Salt shaker","Tuzluk"],[3,"Thirsty Work",0,"30% alcohol cooldown reduction","Alkol cooldown \u2212%30"],[5,"Rock Salt",1,"Defense","Defense"],[7,"Essential Salts",0,"10% maximum life","Maksimum can +%10"],[10,"Preserved Meat",25,"Boost current life to 150% of maximum","Mevcut can\u0131 maksimumun %150'sine \u00e7\u0131kar\u0131r"]],"Detective Agency":[[1,"References",2,"View someone's employment & faction history","Birinin i\u015f ve faction ge\u00e7mi\u015fini g\u00f6r"],[3,"Deputized",0,"Arrest ability","Tutuklama yetkisi"],[5,"Friend or Foe",100,"See who added someone to their friend / enemy list","Birini arkada\u015f / d\u00fc\u015fman listesine kimin ekledi\u011fini g\u00f6r"],[7,"Watchlist",50,"Anonymously extend a target's flight time","Hedefin u\u00e7u\u015f s\u00fcresini anonim uzat"],[10,"Most Wanted",25,"View the highest wanted rewards","En y\u00fcksek wanted \u00f6d\u00fcllerini g\u00f6r"]],"Logistics Management":[[1,"Efficiency",1,"Speed","Speed"],[3,"Organized",0,"2 additional open mission contracts","2 ek a\u00e7\u0131k mission s\u00f6zle\u015fmesi"],[5,"Repatriated",0,"Return from abroad while in hospital","Hastanedeyken yurtd\u0131\u015f\u0131ndan d\u00f6n"],[7,"Contraband",50,"Shipment of foreign goods","Yabanc\u0131 mal sevkiyat\u0131"],[10,"Logistics Report",250,"Company productivity boost","\u015eirket verimlili\u011fi art\u0131\u015f\u0131"]]};
  function cpsNorm(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function cpsLca(a, b) { var up = [], n; for (n = a; n; n = n.parentElement) up.push(n); for (n = b; n; n = n.parentElement) { if (up.indexOf(n) >= 0) return n; } return null; }
  function cpsAnc(n, top) { while (n && n.parentElement !== top) n = n.parentElement; return n; }
  function cpsFind() {
    if (document.querySelector('ul.employee-list')) return null;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nd, tN = null, eN = null;
    while ((nd = w.nextNode())) {
      var d = nd.data;
      if (!tN && /^\s*Type:/.test(d) && nd.parentElement && !/^(SCRIPT|STYLE)$/.test(nd.parentElement.tagName)) tN = nd;
      else if (!eN && /Company Employees/.test(d) && nd.parentElement && !/^(SCRIPT|STYLE)$/.test(nd.parentElement.tagName)) eN = nd;
      if (tN && eN) break;
    }
    if (!tN || !eN) return null;
    var row = tN.parentElement, rtx = cpsNorm(row.textContent);
    for (var up = 0; up < 3 && !/^type /.test(rtx) && row.parentElement; up++) { row = row.parentElement; rtx = cpsNorm(row.textContent); }
    rtx = rtx.replace(/^type /, '');
    var best = null, keys = Object.keys(CPS_DATA);
    keys.forEach(function (k) { var nk = cpsNorm(k); if ((rtx === nk || rtx.indexOf(nk + ' ') === 0) && (!best || nk.length > cpsNorm(best).length)) best = k; });
    if (!best) return null;
    var lca = cpsLca(tN.parentElement, eN.parentElement); if (!lca) return null;
    var cT = cpsAnc(tN.parentElement, lca), cE = cpsAnc(eN.parentElement, lca);
    if (!cT || !cE || cT === cE) return null;
    var stars = cT.querySelectorAll('.company-rating li.active').length;
    if (!stars) stars = cT.querySelectorAll('[class*="rating"] .active, [class*="star"].active').length;
    return { type: best, lca: lca, cE: cE, stars: stars };
  }
  function cpsTick() {
    var old = document.getElementById('th-cps');
    if (!ui.cps || !/companies\.php|joblist\.php/i.test(location.pathname)) { if (old) old.remove(); return; }
    var f = cpsFind();
    if (!f) { if (old) old.remove(); return; }
    var key = f.type + '|' + f.stars + '|' + lang0();
    if (old && old.getAttribute('data-k') === key && old.parentElement === f.lca && old.nextElementSibling === f.cE) return;
    if (old) old.remove();
    var rows = CPS_DATA[f.type], pn = document.createElement('div'); pn.id = 'th-cps'; pn.setAttribute('data-k', key);
    pn.style.cssText = 'margin:10px 0;border-radius:5px;overflow:hidden;background:#333;color:#ddd;font:12px/1.4 Arial,sans-serif;';
    var h = '<div style="padding:6px 10px;font-weight:700;color:#fff;background:#3a3a3a;border-bottom:1px solid #222;">' + T('Yıldıza göre özellikler', 'Specials by star rating') + ' · ' + f.type + (f.stars ? ' <span style="color:#a3c248;font-weight:400;">(' + f.stars + '★)</span>' : '') + '</div>';
    rows.forEach(function (r) {
      var on = f.stars && f.stars >= r[0], cost = r[2] ? r[2] + ' JP' : T('Pasif', 'Passive');
      h += '<div style="display:flex;flex-wrap:wrap;gap:4px 10px;padding:6px 10px;border-top:1px solid #444;align-items:center;' + (f.stars && !on ? 'opacity:.55;' : '') + '">'
        + '<span style="flex:0 0 46px;font-weight:700;color:' + (on ? '#a3c248' : '#aaa') + ';">' + r[0] + '★' + (on ? ' ✓' : '') + '</span>'
        + '<span style="flex:0 0 150px;font-weight:700;color:#fff;">' + r[1] + '</span>'
        + '<span style="flex:0 0 58px;color:' + (r[2] ? '#e8c36a' : '#9ca3af') + ';">' + cost + '</span>'
        + '<span style="flex:1 1 200px;">' + T(r[4], r[3]) + '</span></div>';
    });
    h += '<div style="padding:5px 10px;border-top:1px solid #444;font-size:11px;color:#9ca3af;">' + T('Pasif: çalışanlara otomatik uygulanır. JP: iş puanı harcayarak kullanılır. Veri: tornstats.com', 'Passive: applies automatically to employees. JP: job points spent to use it. Data: tornstats.com') + '</div>';
    pn.innerHTML = h;
    f.lca.insertBefore(pn, f.cE);
  }
  setInterval(cpsTick, 1500);
  /* Profil: yaş (gün) altına yıl */
  function payTick() {
    var old = document.getElementById('th-pay'), box = document.querySelector('.box-info.age');
    if (!ui.pay || !/profiles\.php/i.test(location.pathname) || !box) { if (old) old.remove(); return; }
    var ds = box.querySelectorAll('.box-value .digit'), str = '', i;
    for (i = 0; i < ds.length; i++) str += (ds[i].textContent || '').trim();
    var d = parseInt(str, 10); if (!(d >= 0)) return;
    var y = Math.floor(d / 365), r0 = d - y * 365, mo = Math.floor(r0 / 30.4375), dd = r0 - Math.floor(mo * 30.4375);
    var txt = y + T(' yıl ', ' y ') + mo + T(' ay ', ' mo ') + dd + T(' gün', ' d');
    if (!old) { old = document.createElement('div'); old.id = 'th-pay'; old.style.cssText = 'text-align:center;margin-top:6px;font-size:13px;font-weight:bold;color:#999;'; box.appendChild(old); }
    if (old.textContent !== txt) old.textContent = txt;
  }
  setInterval(payTick, 1500);
  /* Hisse buy/sell: para yaz, hisse adedi otomatik */
  function stkmNum(t) {
    t = String(t || '').toLowerCase().replace(/[$,\s]/g, ''); var m = /^(\d*\.?\d+)([kmb])?$/.exec(t); if (!m) return 0;
    return parseFloat(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[m[2]] || 1);
  }
  function stkmTick() {
    var olds = document.querySelectorAll('.th-stkm');
    if (!ui.stkm || !/sid=stocks/i.test(location.search)) { olds.forEach(function (e) { e.remove(); }); return; }
    var blocks = document.querySelectorAll('[class*="buyBlock___"] [class*="manageBlock___"], [class*="sellBlock___"] [class*="manageBlock___"]');
    blocks.forEach(function (mb) {
      if (mb.querySelector('.th-stkm')) return;
      var vis = mb.querySelector('input.input-money:not([type="hidden"])'), act = mb.querySelector('[class*="actions___"]');
      var dd = mb.closest('[class*="stockDropdown___"]'), ul = dd && dd.previousElementSibling;
      if (!vis || !act || !ul) return;
      var wrap = document.createElement('div'); wrap.className = 'th-stkm';
      wrap.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:6px;margin:4px 0;font:12px Arial,sans-serif;color:#9ca3af;';
      var inp = document.createElement('input'); inp.type = 'text'; inp.setAttribute('autocomplete', 'off'); inp.placeholder = T('$ miktar (5m, 250k…)', '$ amount (5m, 250k…)');
      inp.style.cssText = 'width:130px;padding:3px 6px;background:#000;color:#e5e7eb;border:1px solid #4b5563;border-radius:4px;font:12px Arial,sans-serif;';
      var out = document.createElement('span'); wrap.appendChild(inp); wrap.appendChild(out);
      act.parentNode.insertBefore(wrap, act);
      inp.addEventListener('input', function () {
        var pl = ul.querySelector('[class*="stockPrice"]'), pm = pl && /\$([\d,\.]+)/.exec(pl.getAttribute('aria-label') || '');
        var price = pm ? parseFloat(pm[1].replace(/,/g, '')) : 0, amt = stkmNum(inp.value);
        if (!price || !amt) { out.textContent = ''; return; }
        var n = Math.floor(amt / price), mx = Number(vis.getAttribute('data-money')) || 0;
        if (mx && n > mx) n = mx;
        out.textContent = '= ' + n.toLocaleString('en-US') + T(' hisse', ' shares') + ' ($' + Math.round(n * price).toLocaleString('en-US') + ')';
        var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(vis, String(n));
        ['input', 'keyup', 'change'].forEach(function (ev) { vis.dispatchEvent(new Event(ev, { bubbles: true })); });
      });
    });
  }
  setInterval(stkmTick, 1500);
  /* Yurtdışı mağaza: ürün yanında Torn piyasa değerine göre kâr */
  var absBusy = false;
  async function absTick() {
    var olds = document.querySelectorAll('.th-abs');
    if (!ui.abs || !/sid=travel/i.test(location.search)) { olds.forEach(function (e) { e.remove(); }); return; }
    var btns = document.querySelectorAll('button[class*="itemNameButton"][aria-controls]'); if (!btns.length) return;
    var mv = gmGet('item-mv', null);
    if (!mv || !Object.keys(mv).length) {
      if (absBusy || !keyOk()) return;
      absBusy = true; try { await mfIds(keyOk()); } catch (e) {} absBusy = false; mv = gmGet('item-mv', null); if (!mv) return;
    }
    btns.forEach(function (b) {
      var m = /item-(\d+)-/.exec(b.getAttribute('aria-controls') || ''), row = b.closest('[class*="row___"]'); if (!m || !row) return;
      var pe = row.querySelector('[class*="displayPrice"]'), cost = pe ? Number(String(pe.textContent).replace(/[^\d]/g, '')) : 0;
      var ref = Number(mv[m[1]]) || 0, cell = b.parentNode, el = cell.querySelector('.th-abs'), sig = cost + '|' + ref;
      if (!cost || !ref) { if (el) el.remove(); return; }
      if (el && el.getAttribute('data-s') === sig) return;
      if (!el) { el = document.createElement('div'); el.className = 'th-abs'; el.style.cssText = 'font:700 11px Arial,sans-serif;white-space:normal;'; cell.appendChild(el); }
      el.setAttribute('data-s', sig);
      var net = ref - cost, pct = net / cost * 100;
      el.textContent = T('Piyasa $', 'Market $') + ref.toLocaleString('en-US') + ' · ' + T('kâr ', 'profit ') + (net >= 0 ? '+' : '-') + '$' + Math.abs(net).toLocaleString('en-US') + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(0) + '%)';
      el.style.color = net > 0 ? '#86efac' : '#f87171';
      el.title = T('Torn ortalama piyasa değerine göre, kesinti düşülmemiş. Gerçek satış fiyatı farklı olabilir.', 'Based on Torn average market value, no fee deducted. Real selling price may differ.');
    });
  }
  setInterval(absTick, 1500);
  /* Supply pack / cache açma animasyonunu kısalt (yalnızca görsel, açma yine senin tıklamanla) */
  function spkTick() {
    var st = document.getElementById('th-spk');
    if (!ui.spk) { if (st) st.remove(); return; }
    if (st) return;
    st = document.createElement('style'); st.id = 'th-spk';
    st.textContent = '.use-cache-container *{animation-duration:.01s !important;animation-delay:0s !important;transition-duration:.01s !important;transition-delay:0s !important}.use-cache-container .cache-animation__wrapper{height:0 !important;min-height:0 !important;overflow:hidden !important;opacity:0 !important;margin:0 !important}';
    (document.head || document.documentElement).appendChild(st);
  }
  setInterval(spkTick, 2000);
  /* Rakip teçhizat hafızası: saldırı başlayınca görünen teçhizatı bu cihazda sakla, sonraki saldırı öncesinde göster */
  function ldoRead(p) {
    var w = {}, a = [], ids = { m: 'weapon_main', s: 'weapon_second', e: 'weapon_melee', t: 'weapon_temp' };
    Object.keys(ids).forEach(function (k) {
      var el = p.querySelector('#' + ids[k]); if (!el || /emptySlot/.test(el.className)) return;
      var im = el.querySelector('img[alt]'), nm = im ? im.getAttribute('alt') : ''; if (!nm) return;
      var bon = []; el.querySelectorAll('i[data-bonus-attachment-title]').forEach(function (i) { var t = i.getAttribute('data-bonus-attachment-title'); if (t && bon.indexOf(t) < 0) bon.push(t); });
      var bi = el.querySelectorAll('[class*="bonusInfo___"]');
      w[k] = { n: nm, d: bi[0] ? bi[0].textContent.trim() : '', a: bi[1] ? bi[1].textContent.trim() : '', b: bon };
    });
    p.querySelectorAll('map area[title]').forEach(function (ar) { var t = ar.getAttribute('title'); if (t && a.indexOf(t) < 0) a.push(t); });
    return { w: w, a: a };
  }
  function ldoAgo(t) {
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 60) return T(m + ' dk önce', m + ' min ago');
    if (m < 2880) return T(Math.round(m / 60) + ' saat önce', Math.round(m / 60) + ' h ago');
    return T(Math.round(m / 1440) + ' gün önce', Math.round(m / 1440) + ' days ago');
  }
  /* FF tahmini: respect = taban(seviye) x zincir x FF  =>  FF = respect / (taban x zincir). Sonuc carpani (mug vb.) bilinmiyor, bu yuzden "ham" deger; FF Scouter ile karsilastirilip carpan cikarilabilir. */
  function ldoFfr(r) {
    if (!r || !(r.resp > 0) || !(r.lvl > 0) || r.ch == null) return null;
    var base = Math.floor((r.lvl / 200 + 1) * 100) / 100, cs = r.ch >= 11 ? 0.25 * Math.log(r.ch) / Math.LN10 + 0.75 : 1;
    var v = r.resp / (base * cs); return isFinite(v) ? Math.round(v * 100) / 100 : null;
  }
  var ldoLvBusy = false;
  function ldoTick() {
    var old = document.getElementById('th-ldo');
    var mm = /sid=attack/i.test(location.search) && /user2ID=(\d+)/i.exec(location.search);
    if (!ui.ldo || !mm) { if (old) old.remove(); return; }
    if (document.hidden) return;
    var pl = document.querySelectorAll('[class*="player___"]'); if (pl.length < 2) return;
    var id = mm[1], d = pl[1], cur = ldoRead(d), has = Object.keys(cur.w).length > 0, db = gmGet('ldo', {}) || {};
    if (has) {
      if (old) old.remove();
      if (!cur.w.m && !cur.w.s && !cur.w.e) return;
      var ne = d.querySelector('[class*="userName___"]'), dn = ne ? ne.textContent.trim() : '', res = '', resp = null;
      document.querySelectorAll('[class*="message___"]').forEach(function (me) {
        var tx = (me.textContent || '').replace(/\s+/g, ' ').trim(), mr = /(mugged|hospitali[sz]ed|left|attacked).*\(\+([\d.,]+)\)/i.exec(tx);
        if (mr && dn && tx.indexOf(dn) >= 0) { res = mr[1].toLowerCase(); resp = parseFloat(mr[2].replace(/,/g, '')); }
      });
      var ch = null;
      document.querySelectorAll('[class*="labelTitle___"]').forEach(function (le) { var cm = /^([\d.,]+)\s*\(\d{1,2}:\d{2}\)$/.exec((le.textContent || '').replace(/\s+/g, ' ').trim()); if (cm) ch = parseInt(cm[1].replace(/\D/g, ''), 10) || null; });
      var sig = JSON.stringify([cur.w, cur.a, res, resp]), rec = db[id];
      if (!rec || rec.s !== sig || Date.now() - rec.t > 600000) {
        db[id] = { n: dn, t: Date.now(), s: sig, w: cur.w, a: cur.a, ch: ch, lvl: rec && rec.lvl, lt: rec && rec.lt };
        var fc0 = (gmGet('bn-ff', {}) || {})[id]; db[id].ffe = fc0 && fc0.ff != null ? fc0.ff : (rec && rec.ffe != null ? rec.ffe : null);
        if (res) { db[id].res = res; db[id].resp = resp; }
        var ks = Object.keys(db); if (ks.length > 300) { ks.sort(function (x, y) { return db[x].t - db[y].t; }); ks.slice(0, ks.length - 300).forEach(function (k) { delete db[k]; }); }
        gmSet('ldo', db);
      }
      var rc = db[id];
      if (rc && (!rc.lt || Date.now() - rc.lt > 86400000) && keyOk() && !ldoLvBusy) {
        ldoLvBusy = true;
        prApi('user/' + id + '/basic').then(function (j) {
          var pp = (j && j.profile) || j || {}, lv = Number(pp.level), d2 = gmGet('ldo', {}) || {};
          if (d2[id]) { if (lv > 0) d2[id].lvl = lv; d2[id].lt = Date.now(); gmSet('ldo', d2); }
        }).catch(function () {}).then(function () { ldoLvBusy = false; });
      }
      return;
    }
    var r = db[id], hd = document.querySelector('[class*="appHeaderWrapper"]');
    if (!r || !hd) { if (old) old.remove(); return; }
    if (shrOn()) { var ce0 = (gmGet('shr-c', {}) || {})[id]; if (ce0 && ce0.d && ce0.d.consensus) { if (old) old.remove(); return; } }
    var sg = r.t + '|' + T('t', 'e') + '|' + Math.floor(Date.now() / 60000);
    if (old && old.getAttribute('data-s') === sg && old.previousSibling === hd) return;
    if (old) old.remove();
    var box = document.createElement('div'); box.id = 'th-ldo'; box.setAttribute('data-s', sg);
    box.style.cssText = 'margin:6px 0;padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#1e293b;color:#e2e8f0;font:12px/1.5 Arial,sans-serif;';
    var lab = { m: T('Ana', 'Pri'), s: T('Yan', 'Sec'), e: T('Yakın', 'Melee'), t: T('Geçici', 'Temp') }, parts = [];
    ['m', 's', 'e', 't'].forEach(function (k) { var x = r.w[k]; if (!x) return; parts.push(lab[k] + ': ' + x.n + (x.d ? ' (' + x.d + '/' + x.a + ')' : '') + (x.b && x.b.length ? ' [' + x.b.join(', ') + ']' : '')); });
    var h = document.createElement('div'); h.style.cssText = 'font-weight:700;color:#fbbf24;';
    h.textContent = T('Son görülen teçhizat', 'Last seen loadout') + (r.n ? ' · ' + r.n : '') + ' · ' + ldoAgo(r.t);
    var l1 = document.createElement('div'); l1.textContent = T('Silahlar: ', 'Weapons: ') + parts.join(' · ');
    var l2 = document.createElement('div'); l2.textContent = T('Zırh: ', 'Armour: ') + (r.a && r.a.length ? r.a.join(' · ') : '-');
    box.appendChild(h); box.appendChild(l1); box.appendChild(l2);
    box.title = T('Bu cihazda, bu kişiye daha önce saldırdığında kaydedildi. Değişmiş olabilir.', 'Saved on this device the last time you attacked this person. It may have changed.');
    hd.parentNode.insertBefore(box, hd.nextSibling);
  }
  setInterval(ldoTick, 1500);
  /* Ortak sunucu (varsayilan kapali): kendi kayitlarini gonder, baskalarinin gordugu teçhizati goster */
  var SRV = 'https://torn-helper-server.th-helper.workers.dev', shrBusy = false, shrQ = {};
  function srvReq(method, path, body) {
    return new Promise(function (res, rej) {
      try {
        GM_xmlhttpRequest({ method: method, url: SRV + path, timeout: 15000, headers: body ? { 'Content-Type': 'application/json' } : {}, data: body ? JSON.stringify(body) : undefined,
          onload: function (r) { var j = null; try { j = JSON.parse(r.responseText); } catch (e) {} res({ status: r.status, json: j }); },
          onerror: function () { rej(new Error('network')); }, ontimeout: function () { rej(new Error('timeout')); } });
      } catch (e) { rej(e); }
    });
  }
  function shrOn() { return !!keyOk() && gmGet('shr-ok', null) === 1; }
  async function shrAtt() {
    var me = ahsMe(); if (me) gmSet('my-uid', me); me = me || gmGet('my-uid', '');
    if (!me || !(window.crypto && crypto.subtle)) return '';
    var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('th1:' + me));
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  async function shrUp() {
    if (!shrOn() || shrBusy || Date.now() < gmGet('shr-off', 0)) return;
    var db = gmGet('ldo', {}) || {}, up = gmGet('shr-up', {}) || {};
    var ids = Object.keys(db).filter(function (k) { var r = db[k]; return r && r.w && r.t < Date.now() - 90000 && (up[k] || 0) < r.t; }).sort(function (x, y) { return db[y].t - db[x].t; }).slice(0, 20);
    if (!ids.length) return;
    shrBusy = true;
    try {
      var att = await shrAtt(); if (!att) { shrBusy = false; return; }
      var recs = ids.map(function (k) { var r = db[k]; return { id: Number(k), level: r.lvl || null, chain: r.ch || null, result: r.res || null, respect: r.resp == null ? null : r.resp, w: r.w, a: r.a || [] }; });
      var rs = await srvReq('POST', '/v1/loadout', { schema: 1, att: att, records: recs });
      gmSet('shr-st', { t: Date.now(), s: rs.status, n: recs.length, e: rs.json && rs.json.error ? String(rs.json.error).slice(0, 40) + (rs.json.detail ? ': ' + String(rs.json.detail).slice(0, 80) : '') : '' });
      if (rs.status === 200) { ids.forEach(function (k) { up[k] = db[k].t; }); gmSet('shr-up', up); }
      else gmSet('shr-off', Date.now() + (rs.status === 429 ? 6 * 3600000 : 600000));
    } catch (e) { gmSet('shr-off', Date.now() + 600000); gmSet('shr-st', { t: Date.now(), s: 0, n: 0, e: String((e && e.message) || e).slice(0, 80) }); }
    shrBusy = false;
  }
  setInterval(shrUp, 60000);
  async function shrTick() {
    var old = document.getElementById('th-shr');
    var mm = /sid=attack/i.test(location.search) && /user2ID=(\d+)/i.exec(location.search);
    if (!shrOn() || !mm) { if (old) old.remove(); return; }
    var pl = document.querySelectorAll('[class*="player___"]'); if (pl.length < 2) return;
    if (Object.keys(ldoRead(pl[1]).w).length) { if (old) old.remove(); return; }
    var id = mm[1], c = gmGet('shr-c', {}) || {}, e = c[id], hd = document.querySelector('[class*="appHeaderWrapper"]');
    if ((!e || Date.now() - e.at > 600000) && !shrQ[id] && Date.now() >= gmGet('shr-off', 0)) {
      shrQ[id] = true;
      try {
        var rs = await srvReq('GET', '/v1/loadout/' + id);
        if (rs.status === 200 && rs.json) c[id] = { at: Date.now(), d: rs.json };
        else if (rs.status === 404) c[id] = { at: Date.now(), d: null };
        else gmSet('shr-off', Date.now() + 600000);
        var ks = Object.keys(c); if (ks.length > 200) { ks.sort(function (x, y) { return c[x].at - c[y].at; }).slice(0, ks.length - 200).forEach(function (k) { delete c[k]; }); }
        gmSet('shr-c', c); e = c[id];
      } catch (er) { gmSet('shr-off', Date.now() + 600000); }
      shrQ[id] = false;
    }
    var d = e && e.d, cs = d && d.consensus;
    if (!d || !cs || !cs.w || !hd) { if (old) old.remove(); return; }
    var sg = String(e.at) + '|' + T('t', 'e') + '|' + Math.floor(Date.now() / 60000);
    if (old && old.getAttribute('data-s') === sg) return;
    if (old) old.remove();
    var box = document.createElement('div'); box.id = 'th-shr'; box.setAttribute('data-s', sg);
    box.style.cssText = 'margin:6px 0;padding:6px 10px;border:1px solid #475569;border-radius:6px;background:#1e293b;color:#e2e8f0;font:12px/1.5 Arial,sans-serif;';
    var lab = { m: T('Ana', 'Pri'), s: T('Yan', 'Sec'), e: T('Yakın', 'Melee'), t: T('Geçici', 'Temp') }, parts = [];
    ['m', 's', 'e', 't'].forEach(function (k) { var x = cs.w[k]; if (!x) return; parts.push(lab[k] + ': ' + String(x.n) + (x.d ? ' (' + x.d + '/' + x.a + ')' : '') + (x.b && x.b.length ? ' [' + x.b.join(', ') + ']' : '')); });
    var lv = d.latest && d.latest.level, h = document.createElement('div'); h.style.cssText = 'font-weight:700;color:#38bdf8;';
    h.textContent = T('Bilinen son ekipman', 'Last known equipment') + ' · ' + cs.agree + '/' + cs.of + T(' rapor aynı', ' reports agree') + (lv ? ' · Lv ' + lv : '') + (d.latest && d.latest.t ? ' · ' + ldoAgo(d.latest.t * 1000) : '');
    var l1 = document.createElement('div'); l1.textContent = T('Silahlar: ', 'Weapons: ') + parts.join(' · ');
    var l2 = document.createElement('div'); l2.textContent = T('Zırh: ', 'Armour: ') + (cs.a && cs.a.length ? cs.a.join(' · ') : '-');
    box.appendChild(h); box.appendChild(l1); box.appendChild(l2);
    box.title = T('Aynı aracı kullanan oyuncuların gördüğü son teçhizat. Değişmiş olabilir.', 'Latest loadout seen by other users of this tool. It may have changed.');
    var lo = document.getElementById('th-ldo'), after = lo || hd;
    after.parentNode.insertBefore(box, after.nextSibling);
  }
  setInterval(shrTick, 1500);
  /* Ortak sunucu onayi: API anahtari kayitliysa ve henuz sorulmadiysa bir kez sor (ayar degil, tek seferlik onay) */
  function shrAsk() {
    if (document.getElementById('th-shrask') || !keyOk() || gmGet('shr-ok', null) !== null || !document.body) return;
    var bx = document.createElement('div'); bx.id = 'th-shrask';
    bx.style.cssText = 'position:fixed;z-index:2147483000;left:50%;bottom:16px;transform:translateX(-50%);width:min(440px,92vw);box-sizing:border-box;padding:10px 12px;background:#0f172a;color:#e2e8f0;border:1px solid #38bdf8;border-radius:8px;font:12px/1.5 Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5);';
    var h = document.createElement('div'); h.style.cssText = 'font-weight:700;color:#38bdf8;margin-bottom:4px;'; h.textContent = T('Torn-Helper: ortak teçhizat verisi', 'Torn-Helper: shared loadout data');
    var tx = document.createElement('div'); tx.textContent = T('Paylaşmak ister misin? Saldırdığın rakiplerin teçhizatı (rakibin Torn ID ve silahları, zırhı, seviyesi, zincir sayısı, saldırı sonucu ve respect) ortak sunucuya gider ve aynı aracı kullananlar görebilir; sen de onların gördüğünü saldırıdan önce görürsün. Senin kimliğin ve API anahtarın gönderilmez. Veri silinene kadar saklanır.', 'Do you want to share? The loadouts of opponents you attack (opponent Torn ID, weapons, armour, level, chain count, attack result and respect) go to a shared server and other users of this tool can see them; you also see what others saw before you attack. Your identity and API key are not sent. Data is kept until deleted.');
    var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:8px;justify-content:flex-end;';
    function mk(lbl, v, pri) { var b = document.createElement('button'); b.type = 'button'; b.textContent = lbl; b.style.cssText = 'cursor:pointer;padding:5px 10px;border-radius:5px;border:1px solid ' + (pri ? '#38bdf8' : '#64748b') + ';background:' + (pri ? '#0369a1' : 'transparent') + ';color:#fff;font:12px Arial,sans-serif;'; b.addEventListener('click', function () { gmSet('shr-ok', v); bx.remove(); }); return b; }
    row.appendChild(mk(T('Paylaşma', 'Do not share'), 0, false)); row.appendChild(mk(T('Tamam, paylaş', 'OK, share'), 1, true));
    bx.appendChild(h); bx.appendChild(tx); bx.appendChild(row); document.body.appendChild(bx);
  }
  setTimeout(function () { shrAsk(); setInterval(shrAsk, 30000); }, 6000);
  /* Sağlık kontrolü: Torn sayfası değişip özelliklerin dayandığı öğeler kaybolursa kaydet ve raporlanabilir yap */
  var HEALTH = [
    ['sidebar', 'Kenar çubuğu bilgileri', 'Sidebar info', /./, ['sbcd', 'sbtct', 'sbad', 'sbpv', 'sboc', 'sbrm', 'sbl', 'sbnote', 'sblk'], ['[class*="userInformation___"]']],
    ['gym', 'Gym', 'Gym', /\/gym\.php/i, ['gys', 'gye'], ['#gymroot ul[class*="properties___"] > li', '[class*="gymListWrapper___"]']],
    ['stocks', 'Borsa', 'Stocks', /sid=stocks/i, ['stk2'], ['ul[class*="stock___"][id]']],
    ['crimes', 'Crimes', 'Crimes', /sid=crimes/i, ['crm'], ['[class*="crimeOptionSection"][class*="flexGrow"]', '.crimes-app-header h4']],
    ['bounty', 'Bounty', 'Bounty', /\/bounties\.php/i, ['bnf'], ['.bounties-cont']],
    ['jail', 'Hapishane', 'Jail', /\/jailview\.php/i, ['jlf'], ['.userlist-wrapper']],
    ['missions', 'Duke görevleri', 'Duke missions', /sid=missions/i, ['msm'], ['.tab-cont-wrap[id^="mission"] .info']],
    ['bazaar', 'Bazaar (başkasının)', 'Bazaar (others)', /bazaar\.php\?userId=/i, ['bzm', 'bzt'], ['[data-testid="item"]']],
    ['shops', 'NPC mağazaları', 'NPC shops', /\/shops\.php/i, ['shp'], ['.buy-items-wrap span.item[itemid]']],
    ['profile', 'Profil sayfası', 'Profile page', /\/profiles\.php/i, ['ahs', 'fcx', 'stk'], ['.profile-buttons']],
    ['imadd', 'Item Market ekleme', 'Item Market listing', /ItemMarket.*addListing/i, ['mf'], ['input[aria-label$=" price"]']],
    ['home', 'Ana sayfa Battle Stats', 'Home Battle Stats', /^\/(index\.php)?$/, ['bse'], ['h5.box-title']]
  ];
  var hlSince = 0, hlUrl = '';
  function hlTick() {
    var url = location.pathname + location.search + location.hash;
    if (url !== hlUrl) { hlUrl = url; hlSince = Date.now(); }
    if (Date.now() - hlSince < 12000) return;
    var h = gmGet('health', {}) || {}, chg = false;
    HEALTH.forEach(function (c) {
      if (!c[3].test(url) || !c[4].some(function (k) { return ui[k]; })) return;
      var miss = c[5].filter(function (sel) { try { return !document.querySelector(sel); } catch (e) { return false; } });
      if (miss.length) { var o = h[c[0]] || { n: 0 }; h[c[0]] = { l: [c[1], c[2]], miss: miss, at: Date.now(), n: o.n + (o.miss && o.miss.join() === miss.join() && Date.now() - o.at < 60000 ? 0 : 1), url: url.slice(0, 80) }; chg = true; }
      else if (h[c[0]]) { delete h[c[0]]; chg = true; }
    });
    if (chg) gmSet('health', h);
  }
  setInterval(hlTick, 4000);
  window.addEventListener('error', function (ev) {
    try {
      var f = String(ev.filename || ''), st = String((ev.error && ev.error.stack) || '');
      if (!/userscript|tampermonkey|Torn-Helper/i.test(f + st)) return;
      var e = gmGet('health-err', []) || []; e.unshift({ m: String(ev.message || '').slice(0, 160), l: ev.lineno, at: Date.now(), u: (location.pathname + location.search).slice(0, 80) });
      gmSet('health-err', e.slice(0, 5));
    } catch (x) {}
  });
  /* Duke görevleri: ne istendiğinin kısa özeti */
  function msmObj(t) {
    var tr = lang0() !== 'en', m;
    t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t || !tr) return t;
    t = t.replace(/\.$/, '');
    if ((m = /^Successfully mug (.+)$/i.exec(t))) return 'Mug başarıyla yap: ' + m[1];
    if ((m = /^Successfully (?:defeat|beat) (.+)$/i.exec(t))) return 'Başarıyla yen: ' + m[1];
    if (/^Give them all of their money back$/i.test(t)) return 'Aldığın tüm parayı ona geri ver';
    if ((m = /^Give (?:the |an? )?(.+?) (?:back )?to (.+)$/i.exec(t))) return 'Ver: ' + m[1] + ' → ' + m[2];
    if ((m = /^Defeat (.+?) without using any guns$/i.exec(t))) return 'Yen: ' + m[1] + ' — silah kullanmadan';
    if ((m = /^Within an? (\d+) minute window, defeat (.+)$/i.exec(t))) return m[1] + ' dakika içinde yen: ' + m[2].replace(/,? and /, ' ve ');
    if ((m = /^Hospitali[sz]e (.+?) (\d+) times?(?: \((.*)\))?$/i.exec(t))) return 'Hastaneye yolla: ' + m[1] + ' — ' + m[2] + ' kez' + (m[3] ? ' (' + m[3] + ')' : '');
    if ((m = /^Hospitali[sz]e (.+)$/i.exec(t))) return 'Hastaneye yolla: ' + m[1];
    if ((m = /^Go to (.+?) and defeat (.+)$/i.exec(t))) return 'Git: ' + m[1] + ' — orada yen: ' + m[2];
    if ((m = /^Obtain an? (.+)$/i.exec(t))) return 'Edin: ' + m[1];
    if ((m = /^Place the (.+?) in an empty box$/i.exec(t))) return 'Boş kutuya koy: ' + m[1];
    if (/^Giftwrap the parcel$/i.test(t)) return 'Paketi hediye paketine sar';
    if ((m = /^Send the giftwrapped (.+?) to (.+)$/i.exec(t))) return 'Gönder: hediye paketli ' + m[1] + ' → ' + m[2];
    if (/^Find and defeat the target$/i.test(t)) return 'Hedefi bul ve yen';
    if ((m = /^Use (?:an? |the )?(.+?) while (?:in|at) (?:the )?(jail|hospital)$/i.exec(t))) return 'Kullan: ' + m[1] + ' — ' + (/jail/i.test(m[2]) ? 'hapisteyken' : 'hastanedeyken');
    if ((m = /^Use (?:an? |the )?(.+)$/i.exec(t))) return 'Kullan: ' + m[1];
    if ((m = /^Mug (.+?)(?: (\d+) times?)?$/i.exec(t))) return 'Mug: ' + m[1] + (m[2] ? ' — ' + m[2] + ' kez' : '');
    if ((m = /^Bust (.+?)(?: (?:out of jail|from jail))?$/i.exec(t))) return 'Hapisten çıkar: ' + m[1];
    if ((m = /^Attack (.+?)(?: (\d+) times?)?$/i.exec(t))) return 'Saldır: ' + m[1] + (m[2] ? ' — ' + m[2] + ' kez' : '');
    if ((m = /^Defeat (.+?) (\d+) times?(?: \((.*)\))?$/i.exec(t))) return 'Yen: ' + m[1] + ' — ' + m[2] + ' kez' + (m[3] ? ' (' + m[3] + ')' : '');
    if ((m = /^Travel to (.+)$/i.exec(t))) return 'Seyahat et: ' + m[1];
    if ((m = /^Buy (?:an? |the )?(.+)$/i.exec(t))) return 'Satın al: ' + m[1];
    if ((m = /^Send (?:an? |the )?(.+?) to (.+)$/i.exec(t))) return 'Gönder: ' + m[1] + ' → ' + m[2];
    if ((m = /^(?:Get|End up) (?:in )?jail(?:ed)?$/i.exec(t))) return 'Hapse gir';
    if ((m = /^Defeat (.+)$/i.exec(t))) return 'Yen: ' + m[1];
    return t;
  }
  function msmStory(title, tgt) {
    var tr = lang0() !== 'en', k = String(title || '').trim().toLowerCase();
    if (k === 'out of the frying pan') return tr ? ['Hapse gir (nasıl olursa), Felovax ile hastaneye kaldırıl, sonra Vetoquinol Zylkene ile hastaneden çık. İlaçlar sana verilir.'] : ['Get jailed (any way you can), use Felovax to get hospitalised, then use Vetoquinol Zylkene to leave the hospital. The meds are provided.'];
    if (k === 'keeping up appearances') return tr ? ['Mug: ' + (tgt || 'hedef') + ' (üzerinde ne varsa, gerekirse birkaç denemeyle).', 'Aldığın parayı ona geri ver.'] : ['Mug ' + (tgt || 'the target') + ' for whatever cash they have (retry if needed).', 'Then give that money straight back.'];
    if (k === 'an honorary degree') return tr ? ['Yen: ' + (tgt || 'hedef') + ' — silah kullanmadan'] : ['Defeat ' + (tgt || 'the target') + ' without using any guns'];
    return null;
  }
  function msmTick() {
    var panels = document.querySelectorAll('.tab-cont-wrap[id^="mission"]'), i, j;
    for (i = 0; i < panels.length; i++) {
      var pn = panels[i], old = pn.querySelector('.th-msm');
      if (!ui.msm) { if (old) old.remove(); continue; }
      var cont = pn.querySelector('.tab-cont'), info = pn.querySelector('.info'); if (!cont || !info) continue;
      var tt = pn.querySelector('.title-black'), title = tt ? (tt.childNodes[0] ? tt.childNodes[0].textContent : tt.textContent) : '';
      var items = [], lis = pn.querySelectorAll('.tasks-list li');
      for (j = 0; j < lis.length; j++) { var tw = lis[j].querySelector('.title-wrap'); if (tw) items.push([msmObj(tw.textContent), lis[j].classList.contains('completed')]); }
      var firstA = info.querySelector('a[href*="profiles.php"]'), lines;
      if (!items.length) {
        lines = msmStory(title, firstA ? firstA.textContent : '');
        if (lines) items = lines.map(function (x) { return [x, false]; });
        else { var parts = (info.innerText || '').split(/\n\s*\n/).filter(function (x) { return x.trim(); }), last = parts.length ? parts[parts.length - 1].replace(/\s+/g, ' ').trim() : ''; if (last) items = [[last, false]]; }
      }
      if (!items.length) { if (old) old.remove(); continue; }
      var sig = lang0() + '|' + items.map(function (x) { return x[0] + (x[1] ? '1' : '0'); }).join('#');
      if (old && old.getAttribute('data-sig') === sig) continue;
      if (old) old.remove();
      var bx = document.createElement('div'); bx.className = 'th-msm'; bx.setAttribute('data-sig', sig);
      bx.style.cssText = 'margin:8px;padding:8px 10px;background:#1e293b;border-left:3px solid #fbbf24;border-radius:4px;color:#e5e7eb;font:13px/1.4 Arial,sans-serif;';
      var hd = document.createElement('div'); hd.style.cssText = 'font-weight:700;color:#fbbf24;margin-bottom:3px;'; hd.textContent = T('Görev özeti', 'Quest summary'); bx.appendChild(hd);
      items.forEach(function (x) { var d = document.createElement('div'); d.textContent = (x[1] ? '✓ ' : '• ') + x[0]; if (x[1]) d.style.color = '#86efac'; bx.appendChild(d); });
      cont.insertBefore(bx, cont.firstChild);
    }
  }
  setInterval(msmTick, 1500);
  /* Gym: son antrenmandan çarpanı öğrenip sonraki kazancı tahmin et (Vladar formülü) */
  var GYE_AB = { strength: [1600, 1700], defense: [2100, -600], speed: [1600, 2000], dexterity: [1800, 1500] };
  var GYE_ST = ['strength', 'defense', 'speed', 'dexterity'], gyePend = null, gyeLast = '';
  function gyeBase(stat, S, H) { var ab = GYE_AB[stat]; return S * (1 + 0.07 * (Math.round(Math.log(1 + H / 250) * 10000) / 10000)) + 8 * Math.pow(H, 1.05) + (1 - Math.pow(H / 99999, 2)) * ab[0] + ab[1]; }
  function gyeSim(stat, k, S, H, E, n) { var tot = 0, i; for (i = 0; i < n; i++) { var d = gyeBase(stat, S, H) / 200000 * E * k; S += d; tot += d; H = Math.max(0, H - E / 2); } return tot; }
  function gyeNum(t) { return Number(String(t || '').replace(/,/g, '')); }
  function gyeBar() {
    var sb = document.getElementById('sidebar'), tx = sb ? (sb.innerText || '') : '', h = /Happy:\s*([\d,]+)\s*\/\s*([\d,]+)/.exec(tx), e = /Energy:\s*([\d,]+)\s*\/\s*([\d,]+)/.exec(tx);
    return { h: h ? gyeNum(h[1]) : 0, e: e ? gyeNum(e[1]) : 0, em: e ? gyeNum(e[2]) : 0 };
  }
  var gyeActive = '';
  function gyeGym() {
    var r = document.getElementById('gymroot'); if (!r) return gyeActive || 'gym';
    if (r.querySelector('[class*="gymDetailsWrapper___"]') && gyeActive) return gyeActive;
    var m = /Welcome to (.+?)\s*!/.exec(r.innerText || ''); if (m) gyeActive = m[1].trim();
    return gyeActive || 'gym';
  }
  document.addEventListener('click', function (ev) {
    if (!ui.gye) return;
    var b = ev.target && ev.target.closest ? ev.target.closest('button[aria-label^="Train "]') : null; if (!b) return;
    var m = /^Train (strength|defense|speed|dexterity)/i.exec(b.getAttribute('aria-label') || ''); if (!m) return;
    var li = b.closest('li'), inp = li ? li.querySelector('input') : null, tx = li ? (li.innerText || '') : '';
    var sm = new RegExp(m[1] + '\\s*([\\d,]+)', 'i').exec(tx), ep = /(\d+) energy per train/i.exec(tx), bar = gyeBar();
    if (!sm || !ep || !inp) return;
    var st = m[1].toLowerCase(), E = Number(ep[1]), n = Math.max(1, Math.min(Number(String(inp.value).replace(/\D/g, '')) || 1, Math.floor(bar.e / E)));
    gyePend = { st: st, E: E, n: n, S: gyeNum(sm[1]), H: bar.h, gym: gyeGym(), t: Date.now() };
  }, true);
  function gyeLearn() {
    var el = document.querySelector('#gymroot [class*="gained___"]'); if (!el || !gyePend) return;
    var m = /gained\s+([\d,.]+)\s+(strength|defense|speed|dexterity)/i.exec(el.textContent || ''); if (!m) return;
    var key = m[0] + '|' + gyePend.t; if (key === gyeLast) return; gyeLast = key;
    var g = Number(m[1].replace(/,/g, '')), p = gyePend, st = m[2].toLowerCase(); if (st !== p.st || !isFinite(g) || g <= 0) return;
    var lo = 0.01, hi = 60, i;
    for (i = 0; i < 60; i++) { var mid = (lo + hi) / 2; if (gyeSim(st, mid, p.S, p.H, p.E, p.n) < g) lo = mid; else hi = mid; }
    var ks = gmGet('gym-k', {}) || {}; ks[p.gym + '|' + st] = Math.round((lo + hi) / 2 * 10000) / 10000; gmSet('gym-k', ks); gyePend = null;
  }
  var gyeApiBusy = false, gyeNorm = function (n) { return String(n || '').toLowerCase().replace(/[\u2019\u2018`]/g, "'").replace(/\s+/g, ' ').trim(); };
  async function gyeApiLoad() {
    var c = gmGet('gym-api', null);
    if (gyeApiBusy || !keyOk() || (c && Date.now() - (c.at || 0) < 86400000)) return;
    gyeApiBusy = true;
    try {
      var j = await prApi('torn/gyms'), rows = [];
      (function walk(o, d) {
        if (!o || typeof o !== 'object' || d > 4) return;
        if (!Array.isArray(o) && typeof o.name === 'string' && ['strength', 'speed', 'defense', 'dexterity'].some(function (k) { return typeof o[k] === 'number'; })) { rows.push(o); return; }
        Object.keys(o).forEach(function (k) { walk(o[k], d + 1); });
      })(j, 0);
      var mx = 0; rows.forEach(function (r) { ['strength', 'speed', 'defense', 'dexterity'].forEach(function (k) { if (typeof r[k] === 'number' && r[k] > mx) mx = r[k]; }); });
      var sc = mx > 10 ? 10 : 1, d = {};
      rows.forEach(function (r) { var o = {}; ['strength', 'speed', 'defense', 'dexterity'].forEach(function (k) { if (typeof r[k] === 'number') o[k] = r[k] / sc; }); d[gyeNorm(r.name)] = o; });
      gmSet('gym-api', { at: Date.now(), d: d, n: rows.length });
      if (!rows.length) { try { console.log('[torn-helper] gyms api', JSON.stringify(j).slice(0, 300)); } catch (e0) {} }
    } catch (e) { gmSet('gym-api', { at: Date.now() - 82800000, d: (c && c.d) || {}, err: String((e && e.message) || e) }); }
    gyeApiBusy = false;
  }
  function gyeReadPanel() {
    var i;
    var pbs = document.querySelectorAll('#gymroot [class*="progressBar___"][aria-label]'), ttl = document.querySelector('#gymroot [class*="gymTitle___"] h3');
    if (ttl && pbs.length) {
      var gd = gmGet('gym-dots', {}) || {}, nm = ttl.textContent.trim(), cur = gd[nm] || {}, chg = false;
      for (i = 0; i < pbs.length; i++) { var dm = /^(Strength|Defense|Speed|Dexterity) Gains ([\d.]+) out of 10/i.exec(pbs[i].getAttribute('aria-label') || ''); if (dm && cur[dm[1].toLowerCase()] !== Number(dm[2])) { cur[dm[1].toLowerCase()] = Number(dm[2]); chg = true; } }
      if (chg) { gd[nm] = cur; gmSet('gym-dots', gd); }
    }
  }
  var gyeAct = Date.now(), gyeTried = {}, gyeCrawlBusy = false;
  ['mousemove', 'keydown', 'mousedown', 'touchstart', 'wheel'].forEach(function (n) { document.addEventListener(n, function () { gyeAct = Date.now(); }, true); });
  function gyeSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function gyeBackBtn() { var bs = document.querySelectorAll('#gymroot [class*="actionWrapper___"] button'); for (var i = 0; i < bs.length; i++) if (/^\s*(back to gym|cancel)\s*$/i.test(bs[i].textContent || '')) return bs[i]; return null; }
  /* Gym simge verileri resmi API verisinden (torn/gyms); sayfada gym acinca gorunen de kaydedilir. Otomatik tiklama yok. */
  /* Sonraki gym: tile uzerindeki "Unlock progress - N percent" x esik (TornTools ile ayni mantik: yuzde x gymin gym EXP esigi) */
  var GNX = { 'average joes': 200, "woody's workout": 500, 'beach bods': 1000, 'silver gym': 2000, 'pour femme': 2750, 'davies den': 3000, 'global gym': 3500, 'knuckle heads': 4000, 'pioneer fitness': 6000, 'anabolic anomalies': 7000, 'core': 8000, 'racing fitness': 11000, 'complete cardio': 12420, 'legs, bums and tums': 18000, 'deep burn': 18100, 'apollo gym': 24140, 'gun shop': 31260, 'force training': 36610, "cha cha's": 46640, 'atlas': 56520, 'last round': 67775, 'the edge': 84535, "george's": 106305 };
  function gnxTick() {
    var old = document.getElementById('th-gnx');
    if (!/\/gym\.php/i.test(location.pathname)) { if (old) old.remove(); return; }
    var root = document.getElementById('gymroot'), tb = root && root.querySelector('button[class*="gymButton___"][class*="inProgress___"]');
    var tx = root && root.querySelector('[class*="notificationText___"]');
    if (!tb || !tx || tx.querySelector('.tt-gym-energy-progress')) { if (old) old.remove(); return; }
    var lb = (tb.getAttribute('aria-label') || '').replace(/\s+/g, ' '), m = /^(.+?)\.\s*Membership cost/i.exec(lb), pm = /Unlock progress - (\d+) percent/i.exec(lb);
    var nm = m ? m[1].trim() : '', th = GNX[nm.toLowerCase()];
    if (!m || !pm || !th) { if (old) old.remove(); return; }
    var pc = Number(pm[1]), cur = Math.round(th * pc / 100), left = Math.max(0, th - cur);
    var txt = T('Sıradaki gym: ', 'Next gym: ') + nm + ' · %' + pc + ' · ' + cur.toLocaleString('en-US') + '/' + th.toLocaleString('en-US') + ' E · ' + T('kalan ≈ ', 'left ≈ ') + left.toLocaleString('en-US') + ' E';
    var full = txt;
    if (hdrIsNarrow()) txt = T('Sıradaki: ', 'Next: ') + nm + ' · %' + pc + ' · ≈' + left.toLocaleString('en-US') + ' E';
    if (old && old.textContent === txt && old.parentNode === tx) return;
    if (old) old.remove();
    var el = document.createElement('p'); el.id = 'th-gnx'; el.style.cssText = 'color:#fbbf24;font-weight:700;' + (hdrIsNarrow() ? 'font-size:12px;line-height:1.25;margin:2px 0 0;' : ''); el.textContent = txt;
    el.title = full + '\n' + T('Tahmin: tile üzerindeki yüzde × gymin gym EXP eşiği. Yüzde tam sayıya yuvarlandığı için yaklaşıktır.', 'Estimate: tile percent x the gym EXP threshold. Approximate because the percent is rounded.');
    tx.appendChild(el);
  }
  setInterval(gnxTick, 1500);
  /* Gym: stat kilitleme (TornTools Disable Stats): isaretli statin TRAIN dugmesi calismaz */
  var GDS_ST = ['strength', 'defense', 'speed', 'dexterity'];
  function gdsKey(li) { var c = ' ' + String(li.className || ''); for (var i = 0; i < GDS_ST.length; i++) if (c.indexOf(' ' + GDS_ST[i] + '___') >= 0) return GDS_ST[i]; return ''; }
  function gdsBlock(e) {
    var t = e.target; if (!t || !t.closest) return;
    var li = t.closest('#gymroot ul[class*="properties___"] > li'); if (!li) return;
    var k = gdsKey(li), dis = gmGet('gym-dis', {}) || {}; if (!k || !dis[k]) return;
    if (e.type === 'keydown' && e.key !== 'Enter') return;
    if (t.closest('.th-gds') || (e.type !== 'keydown' && !t.closest('button.torn-btn'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }
  ['click', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'pointerdown', 'keydown'].forEach(function (n) { document.addEventListener(n, gdsBlock, true); });
  function gdsTick() {
    if (!/\/gym\.php/i.test(location.pathname)) return;
    var lis = document.querySelectorAll('#gymroot ul[class*="properties___"] > li'), dis = gmGet('gym-dis', {}) || {};
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i], k = gdsKey(li); if (!k) continue;
      var lb = li.querySelector('.th-gds');
      if (!lb) {
        lb = document.createElement('label'); lb.className = 'th-gds'; lb.style.cssText = 'display:block;margin:4px 6px;font:700 11px Arial,sans-serif;color:#fca5a5;cursor:pointer;text-align:center;';
        var cb = document.createElement('input'); cb.type = 'checkbox'; cb.style.cssText = 'vertical-align:middle;margin-right:4px;';
        cb.addEventListener('change', function (kk) { return function (ev) { var d2 = gmGet('gym-dis', {}) || {}; d2[kk] = !!ev.target.checked; gmSet('gym-dis', d2); }; }(k));
        lb.appendChild(cb); lb.appendChild(document.createTextNode(T('Bu statı kilitle', 'Lock this stat'))); li.appendChild(lb);
      }
      var c0 = lb.querySelector('input'); if (c0 && c0.checked !== !!dis[k]) c0.checked = !!dis[k];
      var tb = li.querySelector('button.torn-btn');
      if (tb) { var st = dis[k] ? '0.4' : ''; if (tb.style.opacity !== st) tb.style.opacity = st; }
      var op = dis[k] ? '0.6' : ''; if (li.style.opacity !== op) li.style.opacity = op;
    }
  }
  setInterval(gdsTick, 1000);
  /* Kenar cubugu: hazir refill varsa Energy/Nerve bar adini vurgula (sbrm acikken, refill durumu user/refills'ten) */
  function rfhTick() {
    if (!ui.sbrm) return;
    var d = gmGet('sb-x', null) || {}, bars = [['energy', d.er], ['nerve', d.nr]];
    for (var i = 0; i < bars.length; i++) {
      var el = document.querySelector('[class*="bar___"][class*="' + bars[i][0] + '___"] [class*="barName___"]'); if (!el) continue;
      var on = bars[i][1] === 1, cur = el.getAttribute('data-th-rf') === '1';
      if (on && !cur) { el.setAttribute('data-th-rf', '1'); el.style.cssText += ';background:#facc15;color:#111;border-radius:3px;padding:0 4px;'; el.title = T('Refill hazır', 'Refill ready'); }
      else if (!on && cur) { el.removeAttribute('data-th-rf'); el.style.background = ''; el.style.color = ''; el.style.padding = ''; el.title = ''; }
    }
  }
  setInterval(rfhTick, 2000);
  /* Mini profil: son aktif olma zamani (user/<id>/profile, mini profil acilinca, 2 dk onbellek) */
  var mplBusy = {}, mplC = {};
  function mplTick() {
    var mr = document.getElementById('profile-mini-root'), ex = mr && mr.querySelector('.th-mpl');
    if (!ui.mpl || !mr) { if (ex) ex.remove(); return; }
    var id = '', as = mr.getElementsByTagName('a');
    for (var i = 0; i < as.length && !id; i++) { var mm = /(?:XID=|userId=)(\d+)/.exec(as[i].href || ''); if (mm) id = mm[1]; }
    if (!id) return;
    if (ex && ex.getAttribute('data-id') !== id) { ex.remove(); ex = null; }
    var c = mplC[id];
    if (!c || Date.now() - c.at > 120000) {
      if (!mplBusy[id] && keyOk()) {
        mplBusy[id] = 1;
        prApi('user/' + id + '/profile').then(function (j) {
          var la = null; (function f(o, dp) { if (la || !o || typeof o !== 'object' || dp > 5) return; if (o.last_action && typeof o.last_action === 'object') { la = o.last_action; return; } for (var q in o) f(o[q], dp + 1); })(j, 0);
          mplC[id] = { at: Date.now(), la: la };
        }).catch(function () { mplC[id] = { at: Date.now(), la: null }; }).then(function () { mplBusy[id] = 0; });
      }
      if (!c) return;
    }
    if (!c.la) { if (ex) ex.remove(); return; }
    var rel = c.la.relative ? String(c.la.relative) : (c.la.timestamp ? ldoAgo(c.la.timestamp * 1000) : ''), txt = T('Son aktif: ', 'Last action: ') + (rel || '?');
    if (ex && ex.textContent === txt) return;
    if (!ex) { ex = document.createElement('div'); ex.className = 'th-mpl'; ex.setAttribute('data-id', id); ex.style.cssText = 'padding:2px 8px;font:700 11px Arial,sans-serif;color:#fbbf24;'; (mr.querySelector('.profile-container') || mr).appendChild(ex); }
    ex.textContent = txt;
  }
  setInterval(mplTick, 1000);
  /* Kenar cubugu Job/Company ipucu: is puanlarini ekle (user/jobpoints, 30 dk onbellek) */
  var jptBusy = 0;
  function jptData() {
    var c = gmGet('jpt-c', null);
    if ((!c || Date.now() - c.at > 1800000) && !jptBusy && keyOk()) {
      jptBusy = 1;
      prApi('user/jobpoints').then(function (j) {
        var jp = null; (function f(o, dp) { if (jp || !o || typeof o !== 'object' || dp > 4) return; if (o.jobpoints && typeof o.jobpoints === 'object') { jp = o.jobpoints; return; } for (var q in o) f(o[q], dp + 1); })(j, 0);
        gmSet('jpt-c', { at: Date.now(), d: jp });
      }).catch(function () { gmSet('jpt-c', { at: Date.now() - 1500000, d: c && c.d || null }); }).then(function () { jptBusy = 0; });
    }
    return c && c.d;
  }
  function jptTick() {
    if (!ui.jpt) return;
    var ha = document.querySelector('#sidebarroot a[data-is-tooltip-opened="true"][aria-label^="Company"], #sidebarroot a[data-is-tooltip-opened="true"][aria-label^="Job"]');
    if (!ha) return;
    var nm = String(ha.getAttribute('aria-label') || '').replace(/^[^:]*:\s*/, '').trim(), cs = document.querySelectorAll('div,span,p'), hit = [];
    if (!nm) return;
    for (var i = 0; i < cs.length; i++) { var e = cs[i]; if (ha.contains(e) || e.id === 'sidebarroot') continue; var t = (e.textContent || '').replace(/\s+/g, ' ').trim(); if (t.length < 250 && /^(Company|Job)/.test(t) && t.indexOf(nm) >= 0 && !e.querySelector('.th-jpt')) hit.push(e); }
    if (!hit.length) return;
    var d = jptData(); if (!d) return;
    for (var k = 0; k < hit.length; k++) {
      var el = hit[k], inner = false;
      for (var m = 0; m < hit.length; m++) if (m !== k && el.contains(hit[m])) inner = true;
      if (inner) continue;
      var tx = (el.textContent || '').replace(/\s+/g, ' ').trim(), pts = null, comps = d.companies || {};
      for (var id in comps) { var cc = comps[id] || {}, cn = (cc.company && cc.company.name) || cc.name; if (cn && tx.indexOf(cn) >= 0) { pts = cc.points; break; } }
      if (pts === null && d.jobs) for (var jn in d.jobs) if (new RegExp('\\b' + jn + '\\b', 'i').test(tx)) { pts = d.jobs[jn]; break; }
      if (pts === null || pts === undefined) continue;
      var sp = document.createElement('div'); sp.className = 'th-jpt'; sp.style.cssText = 'color:#fbbf24;font-weight:700;'; sp.textContent = T('İş puanı: ', 'Job points: ') + pts; el.appendChild(sp);
    }
  }
  setInterval(jptTick, 400);
  /* Mulkler sayfasi: baslik yanina piyasa degeri + happy, oturdugun mulku ve bitmek uzere olan kirayi vurgula (sayfadaki veriden, API yok) */
  function prpTick() {
    if (!ui.prp || !/\/properties\.php/i.test(location.pathname)) return;
    var lis = document.querySelectorAll('ul.properties-list > li');
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i], ds = li.querySelector('.image-description'); if (!ds || li.getAttribute('data-th-prp')) continue;
      li.setAttribute('data-th-prp', '1');
      var inf = li.querySelectorAll('ul.info > li'), val = '', hap = '';
      for (var k = 0; k < inf.length; k++) { var w = inf[k].querySelector('.wai'), lb = w ? w.textContent.trim() : '', tx = (inf[k].textContent || '').replace(lb, '').trim(); if (lb === 'Market price') val = tx; else if (lb === 'Happiness') hap = tx; }
      var ttl = ds.querySelector('p.title'), txt = (ds.textContent || '').replace(/\s+/g, ' ');
      if (ttl && !li.querySelector('.tt-property-value') && val) { var sv = document.createElement('span'); sv.className = 'th-prp'; sv.style.cssText = 'color:#9ca3af;font-weight:400;'; sv.textContent = ' (' + val + ')'; ttl.appendChild(sv); }
      if (!li.querySelector('.tt-property-happiness') && hap) { var hd = document.createElement('div'); hd.className = 'th-prp'; hd.style.cssText = 'position:absolute;top:6px;left:6px;z-index:3;background:rgba(0,0,0,.65);color:#fbbf24;font:700 11px Arial,sans-serif;padding:2px 6px;border-radius:3px;pointer-events:none;'; hd.textContent = 'Happy: ' + hap; if (getComputedStyle(li).position === 'static') li.style.position = 'relative'; li.appendChild(hd); }
      if (/living here/i.test(txt)) li.style.boxShadow = 'inset 0 0 0 2px #22c55e';
      var m = /\((\d+)\s*\/\s*(\d+)\s*days?\)/i.exec(txt);
      if (m && +m[1] <= 3) { li.style.boxShadow = 'inset 0 0 0 2px #f59e0b'; var ld = document.createElement('div'); ld.className = 'th-prp'; ld.style.cssText = 'position:absolute;top:6px;right:6px;z-index:3;background:rgba(0,0,0,.65);color:#f59e0b;font:700 11px Arial,sans-serif;padding:2px 6px;border-radius:3px;pointer-events:none;'; ld.textContent = T('Kira ', 'Lease ') + (+m[1]) + T(' gün sonra bitiyor', ' day(s) left'); if (getComputedStyle(li).position === 'static') li.style.position = 'relative'; li.appendChild(ld); }
    }
  }
  setInterval(prpTick, 1000);
  /* Mulkler filtresi: kalan kira gunu araligi + durum (sayfadaki veriden) */
  var prfV = { mn: '', mx: '', st: 'all' };
  function prfInfo(li) {
    var ds = li.querySelector('.image-description'), tx = ds ? (ds.textContent || '').replace(/\s+/g, ' ') : '', m = /\((\d+)\s*\/\s*(\d+)\s*days?\)/i.exec(tx);
    return { left: m ? +m[1] : null, st: /living here/i.test(tx) ? 'occupied' : (/Leased to/i.test(tx) ? 'leased' : 'empty') };
  }
  function prfApply() {
    var lis = document.querySelectorAll('ul.properties-list > li'), n = 0, tot = 0, mn = prfV.mn === '' ? null : +prfV.mn, mx = prfV.mx === '' ? null : +prfV.mx;
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i]; if (li.classList.contains('clear') || !li.querySelector('.image-description')) continue;
      tot++; var f = prfInfo(li), ok = true;
      if (prfV.st !== 'all' && f.st !== prfV.st) ok = false;
      if ((mn !== null || mx !== null) && (f.left === null || (mn !== null && f.left < mn) || (mx !== null && f.left > mx))) ok = false;
      var d = ok ? '' : 'none'; if (li.style.display !== d) li.style.display = d;
      if (ok) n++;
    }
    var c = document.getElementById('th-prf-n'); if (c) c.textContent = n + ' / ' + tot;
  }
  function prfTick() {
    if (!ui.prp || !/\/properties\.php/i.test(location.pathname)) return;
    var ul = document.querySelector('ul.properties-list'); if (!ul) return;
    if (!document.getElementById('th-prf')) {
      var bx = document.createElement('div'); bx.id = 'th-prf'; bx.style.cssText = 'margin:8px 0;padding:6px 10px;background:#222;border:1px solid #374151;border-radius:4px;font:700 12px Arial,sans-serif;color:#d1d5db;display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
      var inp = 'width:56px;background:#111;color:#e5e7eb;border:1px solid #374151;border-radius:3px;padding:2px 4px;font:12px Arial,sans-serif;';
      bx.innerHTML = '<span>' + T('Kalan kira günü', 'Lease days left') + '</span><input id="th-prf-mn" type="number" min="0" placeholder="min" style="' + inp + '"><span>-</span><input id="th-prf-mx" type="number" min="0" placeholder="max" style="' + inp + '"><select id="th-prf-st" style="background:#111;color:#e5e7eb;border:1px solid #374151;border-radius:3px;padding:2px 4px;font:12px Arial,sans-serif;"><option value="all">' + T('Hepsi', 'All') + '</option><option value="occupied">' + T('Oturulan', 'Occupied') + '</option><option value="leased">' + T('Kirada', 'Leased') + '</option><option value="empty">' + T('Boş', 'Empty') + '</option></select><span id="th-prf-n" style="color:#fbbf24;"></span>';
      ul.parentNode.insertBefore(bx, ul);
      var mnE = bx.querySelector('#th-prf-mn'), mxE = bx.querySelector('#th-prf-mx'), stE = bx.querySelector('#th-prf-st');
      mnE.value = prfV.mn; mxE.value = prfV.mx; stE.value = prfV.st;
      var up = function () { prfV.mn = mnE.value; prfV.mx = mxE.value; prfV.st = stE.value; prfApply(); };
      mnE.addEventListener('input', up); mxE.addEventListener('input', up); stE.addEventListener('change', up);
    }
    prfApply();
  }
  setInterval(prfTick, 1000);
  /* THM: ust cubukta Item Market hizli arama (esya listesi API'den bir kez, 1 gun onbellek) */
  var thmBusy = 0;
  function thmItems(force) {
    var c = gmGet('thm-items', null);
    if ((force || !c || !c.l || Date.now() - c.at > 3600000) && !thmBusy && keyOk()) {
      thmBusy = 1;
      prApi('torn?selections=items').then(function (j) {
        var it = j && j.items, l = [];
        if (it) { var arr = Array.isArray(it) ? it : Object.keys(it).map(function (k) { return Object.assign({ id: k }, it[k]); }); arr.forEach(function (x) { if (x && x.name && x.id != null) l.push([String(x.id), String(x.name), String(x.type || ''), String(x.sub_type || (x.details && x.details.sub_type) || '')]); }); }
        var bkm = {};
        if (it) { (Array.isArray(it) ? it : Object.keys(it).map(function (k) { return it[k]; })).forEach(function (x) { if (x && x.name && typeof x.effect === 'string' && x.effect && (/^\s*book\s*:/i.test(x.name) || /book|enhancer/i.test(String(x.type || '')))) bkm[bkxKey(x.name)] = x.effect; }); gmSet('book-fx', { at: Date.now(), v: 2, m: bkm }); }
        var mvm = {};
        if (it) { var arr2 = Array.isArray(it) ? it : Object.keys(it).map(function (k) { return Object.assign({ id: k }, it[k]); }); arr2.forEach(function (x) { if (!x || x.id == null) return; var mv = Number(x.market_value) || Number(x.value && typeof x.value === 'object' ? (x.value.market_price || x.value.market_value) : x.value) || 0; if (mv > 0) mvm[String(x.id)] = mv; }); }
        if (Object.keys(mvm).length) gmSet('thm-mv', mvm);
        if (l.length) gmSet('thm-items', { at: Date.now(), l: l });
      }).catch(function () { if (c) gmSet('thm-items', { at: Date.now() - 3000000, l: c.l }); }).then(function () { thmBusy = 0; var rb = document.getElementById('th-thm-rf'); if (rb) { rb.disabled = false; rb.textContent = '⟳'; } thmRender(); });
    }
    return c && c.l;
  }
  var THM_BID = { 'Achilles': 50, 'Assassinate': 72, 'Backstab': 52, 'Berserk': 54, 'Bleed': 57, 'Blindfire': 33, 'Blindside': 51, 'Bloodlust': 85, 'Burn': 30, 'Comeback': 67, 'Conserve': 55, 'Cripple': 45, 'Crusher': 49, 'Cupid': 47, 'Deadeye': 63, 'Deadly': 62, 'Disarm': 86, 'Double Tap': 105, 'Double-edged': 74, 'Empower': 87, 'Eviscerate': 56, 'Execute': 75, 'Expose': 1, 'Finale': 82, 'Focus': 79, 'Freeze': 38, 'Frenzy': 80, 'Fury': 64, 'Grace': 53, 'Home run': 83, 'Irradiate': 102, 'Lacerate': 89, 'Motivation': 61, 'Paralyze': 59, 'Parry': 84, 'Penetrate': 101, 'Plunder': 21, 'Poison': 32, 'Powerful': 68, 'Proficience': 14, 'Puncture': 66, 'Quicken': 88, 'Rage': 65, 'Revitalize': 41, 'Roshambo': 43, 'Shock': 120, 'Slow': 44, 'Smash': 104, 'Smurf': 73, 'Specialist': 71, 'Spray': 35, 'Stricken': 20, 'Stun': 58, 'Suppress': 60, 'Sure Shot': 78, 'Throttle': 48, 'Toxin': 103, 'Warlord': 81, 'Weaken': 46, 'Wind-up': 76, 'Wither': 42 };
  function thmBids() { var m = gmGet('thm-bid', null); m = m && typeof m === 'object' ? m : {}; for (var k in THM_BID) m[k] = THM_BID[k]; return m; }
  function thmLearn(listings) {
    var m = thmBids(), ch = 0;
    listings.forEach(function (x) { var b = x && x.item_details && Array.isArray(x.item_details.bonuses) ? x.item_details.bonuses : []; b.forEach(function (z) { if (z && z.title && z.id != null && m[z.title] !== z.id) { m[z.title] = z.id; ch = 1; } }); });
    if (ch) gmSet('thm-bid', m);
  }
  function thmGo(r, bon) {
    var id = bon ? thmBids()[bon] : null;
    location.assign('https://www.torn.com/page.php?sid=ItemMarket#/market/view=search&itemID=' + encodeURIComponent(r[0]) + '&sortField=price&sortOrder=ASC&itemName=' + encodeURIComponent(r[1]) + (r[2] ? '&itemType=' + encodeURIComponent(r[2]) : '') + (id != null ? '&bonuses%5B0%5D=' + encodeURIComponent(id) : ''));
  }
  var thmMk = {};
  var THM_BM = ['Achilles', 'Assassinate', 'Backstab', 'Berserk', 'Bleed', 'Bloodlust', 'Crusher', 'Cupid', 'Deadeye', 'Disarm', 'Double-edged', 'Empower', 'Eviscerate', 'Expose', 'Frenzy', 'Fury', 'Grace', 'Home run', 'Irradiate', 'Lacerate', 'Motivation', 'Parry', 'Penetrate', 'Plunder', 'Powerful', 'Puncture', 'Quicken', 'Rage', 'Roshambo', 'Shock', 'Slow', 'Smash', 'Stun', 'Throttle', 'Toxin', 'Weaken', 'Wind-up', 'Wither'];
  var THM_BP = ['Achilles', 'Assassinate', 'Bleed', 'Blindfire', 'Blindside', 'Comeback', 'Conserve', 'Cripple', 'Cupid', 'Deadeye', 'Deadly', 'Disarm', 'Eviscerate', 'Expose', 'Focus', 'Freeze', 'Motivation', 'Penetrate', 'Powerful', 'Proficience', 'Puncture', 'Quicken', 'Revitalize', 'Slow', 'Smurf', 'Specialist', 'Spray', 'Stun', 'Suppress', 'Sure Shot', 'Throttle', 'Warlord', 'Weaken', 'Wither'];
  var THM_BS = ['Achilles', 'Assassinate', 'Bleed', 'Blindside', 'Burn', 'Comeback', 'Conserve', 'Cripple', 'Cupid', 'Deadeye', 'Deadly', 'Disarm', 'Double Tap', 'Eviscerate', 'Execute', 'Expose', 'Finale', 'Motivation', 'Paralyze', 'Poison', 'Powerful', 'Proficience', 'Quicken', 'Revitalize', 'Shock', 'Slow', 'Specialist', 'Stricken', 'Stun', 'Throttle', 'Warlord', 'Wither'];
  var THM_BA = ['Impassable', 'Impenetrable', 'Imperviable', 'Impregnable', 'Insurmountable', 'Invulnerable', 'Immutable', 'Kinetic'];
  function thmFmtStat(d) {
    if (!d) return '';
    var st = d.stats || d, o = [];
    if (st.damage != null) o.push(T('Hasar ', 'Dmg ') + st.damage);
    if (st.accuracy != null) o.push(T('İsabet ', 'Acc ') + st.accuracy);
    if (st.armor != null) o.push(T('Zırh ', 'Arm ') + st.armor);
    if (st.quality != null) o.push('Q ' + st.quality);
    return o.join(' · ');
  }
  function thmBon(d) {
    var b = d && Array.isArray(d.bonuses) ? d.bonuses : [];
    return b.map(function (x) { return x ? String(x.title || x.name || x.description || '') + (x.value != null && x.value !== '' ? ' ' + x.value : '') : ''; }).filter(function (z) { return z; });
  }
  function thmShow(r) {
    var pn = document.getElementById('th-thm-pn'); if (!pn) return;
    var ls = pn.querySelector('.th-thm-l'), adv = /^(Weapon|Armor|Armour|Primary|Secondary|Melee|Defensive)$/i.test(r[2]), fl = {};
    pn.setAttribute('data-d', '1'); ls.innerHTML = '';
    var inpS = 'width:62px;background:#111;color:#e5e7eb;border:1px solid #374151;border-radius:3px;padding:2px 4px;font:12px Arial,sans-serif;';
    var hd = document.createElement('div'); hd.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:6px;font-weight:700;';
    var bk = document.createElement('a'); bk.href = '#'; bk.textContent = '←'; bk.style.cssText = 'color:#fbbf24;text-decoration:none;font-size:15px;';
    bk.addEventListener('click', function (e) { e.preventDefault(); pn.removeAttribute('data-d'); thmRender(); });
    var nm = document.createElement('span'); nm.textContent = r[1]; nm.style.flex = '1';
    var op = document.createElement('a'); op.href = '#'; op.textContent = T('Markette aç', 'Open in market'); op.style.cssText = 'color:#60a5fa;font-size:12px;';
    op.addEventListener('click', function (e) { e.preventDefault(); thmGo(r, fl.bon); });
    hd.appendChild(bk); hd.appendChild(nm); hd.appendChild(op); ls.appendChild(hd);
    if (adv) {
      var ad = document.createElement('div'); ad.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;font-size:12px;font-weight:400;';
      var fs = /^(Armor|Armour|Defensive)$/i.test(r[2]) ? [['arm', T('Min zırh', 'Min armor')], ['q', T('Min kalite', 'Min quality')]] : [['dmg', T('Min hasar', 'Min damage')], ['acc', T('Min isabet', 'Min accuracy')], ['q', T('Min kalite', 'Min quality')]];
      fs.forEach(function (f) { var i = document.createElement('input'); i.type = 'number'; i.placeholder = f[1]; i.style.cssText = inpS; i.addEventListener('input', function () { fl[f[0]] = i.value === '' ? null : +i.value; draw(); }); ad.appendChild(i); });
      var isArm = /^(Armor|Armour|Defensive)$/i.test(r[2]), sb = String(r[3] || r[2]).toLowerCase(), bw = sb === 'melee' ? THM_BM : sb === 'primary' ? THM_BP : sb === 'secondary' ? THM_BS : Array.from(new Set(THM_BM.concat(THM_BP, THM_BS))).sort(), bl = isArm ? THM_BA : bw, bi = document.createElement('select');
      bi.style.cssText = inpS.replace('width:62px', 'width:140px');
      bi.innerHTML = '<option value="">' + T('Bonus: hepsi', 'Bonus: any') + '</option>' + bl.map(function (z) { return '<option value="' + z + '">' + z + '</option>'; }).join('') + '<option value="__o">' + T('Diğer (yaz)…', 'Other (type)…') + '</option>';
      var bo = document.createElement('input'); bo.type = 'text'; bo.placeholder = T('Bonus adı', 'Bonus name'); bo.style.cssText = inpS.replace('width:62px', 'width:110px') + 'display:none;'; var bt = 0;
      bo.addEventListener('input', function () { clearTimeout(bt); bt = setTimeout(function () { fl.bon = bo.value.trim(); if (fl.bon) load(false); }, 600); });
      bi.addEventListener('change', function () { if (bi.value === '__o') { bo.style.display = ''; bo.focus(); fl.bon = bo.value.trim(); } else { bo.style.display = 'none'; fl.bon = bi.value; } load(false); }); if (!isArm) { ad.appendChild(bi); ad.appendChild(bo); }
      ls.appendChild(ad);
    }
    var body = document.createElement('div'); ls.appendChild(body);
    var note = document.createElement('div'); note.style.cssText = 'margin-top:4px;font-size:11px;font-weight:400;color:#9ca3af;'; ls.appendChild(note);
    var data = null;
    function draw() {
      body.innerHTML = '';
      if (!data) return;
      var rows = data.filter(function (x) {
        var st = (x.d && (x.d.stats || x.d)) || {};
        if (fl.dmg != null && !(Number(st.damage) >= fl.dmg)) return false;
        if (fl.acc != null && !(Number(st.accuracy) >= fl.acc)) return false;
        if (fl.arm != null && !(Number(st.armor) >= fl.arm)) return false;
        if (fl.q != null && !(Number(st.quality) >= fl.q)) return false;
        return true;
      });
      if (!rows.length) { body.textContent = T('Uygun ilan yok', 'No matching listing'); return; }
      rows.slice(0, 5).forEach(function (x) {
        var d = document.createElement('div'); d.style.cssText = 'padding:4px 6px;margin-bottom:3px;background:#111827;border-radius:3px;cursor:pointer;font-weight:400;font-size:13px;';
        var bn = thmBon(x.d), sx = thmFmtStat(x.d);
        d.innerHTML = '<b style="color:#86efac;">$' + Number(x.p).toLocaleString('en-US') + '</b> <span style="color:#9ca3af;">x' + x.a + '</span>' + (sx ? '<div style="font-size:11px;color:#d1d5db;">' + sx + '</div>' : '') + (bn.length ? '<div style="font-size:11px;color:#fbbf24;">' + bn.join(', ') + '</div>' : '');
        d.addEventListener('click', function () { thmGo(r, fl.bon); });
        body.appendChild(d);
      });
    }
    function load(force) {
      var ck = r[0] + '|' + (fl.bon || ''), c = thmMk[ck];
      if (c && !force && Date.now() - c.at < 45000) { data = c.l; fin(); return; }
      if (!keyOk()) { body.textContent = T('API anahtarı gerekli', 'API key required'); return; }
      body.textContent = T('Yükleniyor…', 'Loading…');
      var want = fl.bon || '';
      prApi('market/' + encodeURIComponent(r[0]) + '/itemmarket?limit=100' + (want ? '&bonus=' + encodeURIComponent(want) : '')).then(function (j) {
        if (want !== (fl.bon || '')) return;
        var im = j && j.itemmarket; if (!im || !Array.isArray(im.listings)) throw new Error('x');
        thmLearn(im.listings);
        data = im.listings.map(function (x) { return { p: Number(x.price) || 0, a: Number(x.amount) || 0, d: x.item_details || null }; }).sort(function (u, v2) { return u.p - v2.p; });
        thmMk[ck] = { at: Date.now(), l: data }; fin();
      }).catch(function () { body.textContent = T('Piyasa verisi alınamadı', 'Could not load market data'); });
    }
    function fin() {
      var w = fl.bon ? data.filter(function (x) { return thmBon(x.d).join(' ').toLowerCase().indexOf(fl.bon.toLowerCase().slice(0, 5)) >= 0; }).length : 1;
      note.textContent = (fl.bon ? fl.bon + T(' bonuslu en ucuz ', ' bonus, cheapest ') : T('En ucuz ', 'Cheapest ')) + data.length + T(' ilan içinden', ' listings searched') + (fl.bon && data.length && !w ? T(' · uyarı: ilanlarda bu bonus görünmüyor, API bonus süzmesi çalışmamış olabilir', ' · warning: no listing shows this bonus, the API bonus filter may not have worked') : '');
      draw();
    }
    load(false);
  }
  function thmRender() {
    var pn = document.getElementById('th-thm-pn'); if (!pn) return;
    var q = pn.querySelector('input').value.trim().toLowerCase(), ls = pn.querySelector('.th-thm-l'), l = thmItems();
    ls.innerHTML = '';
    if (!l) { ls.textContent = keyOk() ? T('Eşya listesi yükleniyor…', 'Loading item list…') : T('API anahtarı gerekli', 'API key required'); return; }
    if (!q) { ls.textContent = T('Eşya adı yaz', 'Type an item name'); return; }
    var hit = [];
    for (var i = 0; i < l.length; i++) { var n = l[i][1].toLowerCase(), p = n.indexOf(q); if (p >= 0) hit.push([p === 0 ? 0 : 1, n, l[i]]); }
    hit.sort(function (a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0); });
    if (!hit.length) { ls.textContent = T('Sonuç yok', 'No results'); return; }
    hit.slice(0, 30).forEach(function (h) {
      var d = document.createElement('div'); d.textContent = h[2][1] + (h[2][2] ? '  (' + h[2][2] + ')' : ''); d.style.cssText = 'padding:4px 8px;cursor:pointer;border-radius:3px;';
      d.addEventListener('mouseenter', function () { d.style.background = '#374151'; }); d.addEventListener('mouseleave', function () { d.style.background = ''; });
      d.addEventListener('click', function () { thmShow(h[2]); });
      d.setAttribute('data-first', ''); ls.appendChild(d);
    });
  }
  function thmToggle(ev) {
    if (ev) ev.preventDefault();
    var pn = document.getElementById('th-thm-pn');
    if (pn) { pn.remove(); return; }
    pn = document.createElement('div'); pn.id = 'th-thm-pn';
    pn.style.cssText = 'position:fixed;top:48px;right:16px;width:300px;max-width:calc(100vw - 32px);z-index:2147483000;background:#1f2937;border:1px solid #374151;border-radius:6px;padding:8px;font:700 12px Arial,sans-serif;color:#e5e7eb;box-shadow:0 6px 24px rgba(0,0,0,.6);';
    pn.innerHTML = '<div style="margin-bottom:6px;color:#fbbf24;display:flex;justify-content:space-between;align-items:center;"><span>' + T('Hızlı Market', 'Quick Market') + ' · Item Market</span><button id="th-thm-rf" type="button" title="' + T('Eşya listesini şimdi yenile', 'Refresh item list now') + '" style="background:#111;color:#fbbf24;border:1px solid #374151;border-radius:4px;padding:1px 8px;cursor:pointer;font:700 13px Arial,sans-serif;">⟳</button></div><input type="text" placeholder="' + T('Eşya ara…', 'Search item…') + '" style="box-sizing:border-box;width:100%;background:#111;color:#e5e7eb;border:1px solid #374151;border-radius:4px;padding:5px 8px;font:13px Arial,sans-serif;"><div class="th-thm-l" style="margin-top:6px;max-height:320px;overflow:auto;font-weight:400;font-size:13px;"></div>';
    document.body.appendChild(pn);
    var inp = pn.querySelector('input'); inp.addEventListener('input', function () { pn.removeAttribute('data-d'); thmRender(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var f = pn.querySelector('[data-first]'); if (f) f.click(); } else if (e.key === 'Escape') pn.remove(); });
    pn.querySelector('#th-thm-rf').addEventListener('click', function (e) { e.preventDefault(); if (thmBusy || !keyOk()) return; e.target.disabled = true; e.target.textContent = '…'; thmItems(true); });
    inp.focus(); thmRender(); thmItems();
  }
  function thmAlign() {
    var a = document.getElementById('th-thm-a'), ref = document.querySelector('#topHeaderBanner ul.toolbar input[name="userword"]');
    if (!a || !ref) return;
    var rr = ref.getBoundingClientRect(), ra = a.getBoundingClientRect(); if (!rr.height || !ra.height) return;
    var d = (rr.top + rr.height / 2) - (ra.top + ra.height / 2), cur = parseFloat(a.style.top) || 0;
    if (Math.abs(d) > 1 && Math.abs(d) < 60) { a.style.position = 'relative'; a.style.top = (cur + d) + 'px'; }
  }
  function hdrBox() {
    var bx = document.getElementById('th-hdr');
    if (!bx && document.body) {
      bx = document.createElement('div'); bx.id = 'th-hdr';
      bx.style.cssText = 'position:fixed;top:4px;right:8px;z-index:2147482000;display:flex;gap:6px;align-items:center;font:700 11px Arial,sans-serif;';
      var gr = document.createElement('span'); gr.id = 'th-hdr-g'; gr.textContent = '⠿'; gr.title = T('Sürükle: düğmeleri taşı. Çift tık: otomatik konuma dön', 'Drag to move the buttons. Double-click: back to automatic position');
      gr.style.cssText = 'cursor:move;color:#fbbf24;opacity:.75;font-size:14px;line-height:16px;padding:0 2px;touch-action:none;user-select:none;';
      gr.addEventListener('pointerdown', function (e) {
        e.preventDefault(); var r = bx.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
        try { gr.setPointerCapture(e.pointerId); } catch (er) {}
        var mv = function (ev) { var x = Math.max(0, Math.min(window.innerWidth - r.width, ev.clientX - dx)), y = Math.max(0, Math.min(window.innerHeight - r.height, ev.clientY - dy)); bx.style.left = x + 'px'; bx.style.top = y + 'px'; bx.style.right = 'auto'; bx.setAttribute('data-x', Math.round(x)); bx.setAttribute('data-y', Math.round(y)); };
        var up = function () { gr.removeEventListener('pointermove', mv); gr.removeEventListener('pointerup', up); gr.removeEventListener('pointercancel', up); if (bx.getAttribute('data-x') != null) gmSet('hdr-pos', { x: Number(bx.getAttribute('data-x')), y: Number(bx.getAttribute('data-y')) }); };
        gr.addEventListener('pointermove', mv); gr.addEventListener('pointerup', up); gr.addEventListener('pointercancel', up);
      });
      gr.addEventListener('dblclick', function () { gmSet('hdr-pos', null); bx.removeAttribute('data-x'); bx.removeAttribute('data-y'); hdrPlace(); });
      bx.appendChild(gr);
      var tg = document.createElement('a'); tg.id = 'th-hdr-t'; tg.href = '#'; tg.textContent = 'TH ▾'; tg.title = T('Torn-Helper düğmelerini aç / kapat', 'Show / hide the Torn-Helper buttons');
      tg.style.cssText = 'display:none;padding:2px 8px;color:#fbbf24;background:rgba(17,17,17,.85);border:1px solid #fbbf24;border-radius:4px;text-decoration:none;line-height:16px;';
      tg.addEventListener('click', function (e) { e.preventDefault(); hdrExp = !hdrExp; hdrNarrow(); hdrPanels(); });
      bx.appendChild(tg);
      bx.addEventListener('click', function (e) { var a = e.target && e.target.closest ? e.target.closest('a') : null; if (hdrIsNarrow() && a && a.id !== 'th-hdr-t') setTimeout(function () { hdrExp = false; hdrNarrow(); }, 60); });
      document.body.appendChild(bx);
    }
    return bx;
  }
  /* Dugme cubugu konumu: kullanici surukledi ise onu kullan; degilse sag ustte Torn ogeleriyle (link/dugme/arama) cakisiyorsa asagi kaydir. */
  function hdrHit(bx, r, y) {
    var fr = [-0.2, 0.2, 0.5, 0.8, 1.2], n = 7, i, j, els, k;
    for (j = 0; j < fr.length; j++) for (i = 0; i < n; i++) {
      var px = Math.round(r.left + 2 + (r.width - 4) * i / (n - 1)), py = Math.round(y + r.height * fr[j]);
      if (px < 0 || py < 0 || px >= window.innerWidth || py >= window.innerHeight) continue;
      els = document.elementsFromPoint(px, py);
      for (k = 0; k < els.length; k++) { var e = els[k]; if (bx.contains(e)) continue; if (e.closest && e.closest('a,button,input,select,textarea,svg,img,[role="button"]')) return true; }
    }
    return false;
  }
  var hdrSig = '', hdrExp = false;
  function hdrIsNarrow() { return Math.min(window.innerWidth, (window.screen && window.screen.width) || 9999) <= 600; }
  /* Dar ekranda (telefon / PDA) sari dugmeler tek bir TH dugmesinin arkasina saklanir, sayfa metnini ortmesin */
  function hdrNarrow() {
    var bx = document.getElementById('th-hdr'); if (!bx) return;
    var nar = hdrIsNarrow(), tg = bx.querySelector('#th-hdr-t'), as = bx.querySelectorAll('a'), i, hide = nar && !hdrExp;
    if (tg) { tg.style.display = nar ? '' : 'none'; var tx = hdrExp ? 'TH ▴' : 'TH ▾'; if (tg.textContent !== tx) tg.textContent = tx; }
    for (i = 0; i < as.length; i++) { if (as[i].id === 'th-hdr-t') continue; if ((as[i].style.display === 'none') !== hide) as[i].style.display = hide ? 'none' : ''; }
  }
  function hdrPanels() {
    var bx = document.getElementById('th-hdr'), ids = ['th-thm-pn', 'th-chs-pn', 'th-rcr-pn'], i; if (!bx) return;
    var r = bx.getBoundingClientRect(), top = Math.round(r.bottom + 6), pn;
    for (i = 0; i < ids.length; i++) {
      pn = document.getElementById(ids[i]); if (!pn) continue;
      var rr = bx.getBoundingClientRect(), left = Math.max(8, Math.min(window.innerWidth - pn.offsetWidth - 8, rr.right - pn.offsetWidth));
      if (pn.style.top !== top + 'px') pn.style.top = top + 'px';
      pn.style.right = 'auto'; pn.style.left = left + 'px';
      pn.style.maxHeight = Math.max(120, window.innerHeight - top - 12) + 'px'; pn.style.overflowY = 'auto';
    }
  }
  function hdrPlace() {
    var bx = document.getElementById('th-hdr'); if (!bx || !bx.firstChild) return;
    hdrNarrow(); hdrPanels();
    var sp = gmGet('hdr-pos', null), r = bx.getBoundingClientRect(); if (!r.width) return;
    if (sp && typeof sp.x === 'number' && typeof sp.y === 'number') {
      var x = Math.max(0, Math.min(window.innerWidth - r.width, sp.x)), y = Math.max(0, Math.min(window.innerHeight - r.height, sp.y));
      bx.style.left = x + 'px'; bx.style.top = y + 'px'; bx.style.right = 'auto'; return;
    }
    var sg = window.innerWidth + 'x' + window.innerHeight + ':' + Math.round(r.width) + ':' + bx.style.top;
    if (sg === hdrSig) return; hdrSig = sg;
    bx.style.left = 'auto'; bx.style.right = '8px'; r = bx.getBoundingClientRect();
    var best = 4, y2;
    for (y2 = 4; y2 <= 200; y2 += 4) { if (!hdrHit(bx, r, y2)) { best = y2; break; } }
    bx.style.top = best + 'px'; hdrSig = window.innerWidth + 'x' + window.innerHeight + ':' + Math.round(r.width) + ':' + bx.style.top;
  }
  setInterval(hdrPlace, 1500); setInterval(hdrPanels, 400); window.addEventListener('resize', function () { hdrSig = ''; hdrPlace(); });
  function hdrBtn(id, label, title, fn) {
    var bx = hdrBox(); if (!bx) return;
    var a = document.createElement('a'); a.id = id; a.href = '#'; a.textContent = label; a.title = title;
    a.style.cssText = xmasOn() ? 'padding:2px 8px;color:#fff;background:#b3261e;border:1px solid #22c55e;border-radius:4px;text-decoration:none;line-height:16px;' : 'padding:2px 8px;color:#fbbf24;background:rgba(17,17,17,.85);border:1px solid #fbbf24;border-radius:4px;text-decoration:none;line-height:16px;';
    a.addEventListener('click', fn); bx.appendChild(a);
  }
  function thmTick() {
    var ex = document.getElementById('th-thm-a');
    if (!ui.thm) { if (ex) ex.remove(); var pp = document.getElementById('th-thm-pn'); if (pp) pp.remove(); return; }
    var pn = document.getElementById('th-thm-pn'); if (pn && !pn.getAttribute('data-d') && thmItems() && pn.querySelector('.th-thm-l').childNodes.length <= 1 && !pn.querySelector('[data-first]')) thmRender();
    if (ex) { var l2 = T('Hızlı Market', 'Quick Market'); if (ex.textContent !== l2) { ex.textContent = l2; ex.title = T('Item Market hızlı arama', 'Item Market quick search'); } return; }
    hdrBtn('th-thm-a', T('Hızlı Market', 'Quick Market'), T('Item Market hızlı arama', 'Item Market quick search'), thmToggle);
  }
  setInterval(thmTick, 1500);
  /* Envanter: esya adinin yanina Item Market fiyati. Duz esya: en ucuz ilan. Silah/zirh: ayni bonuslu ve en az ayni istatistikli en ucuz ilan (>= ile). Ekranda gorunen esyalar, tek tek, 20 dk onbellek. */
  var ivpBusy = 0;
  function ivpFmt(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function ivpParse(li) {
    var lv = li.querySelectorAll('*'), dec = [], bn = '', bv = 0, bids = thmBids();
    for (var i = 0; i < lv.length; i++) {
      var e = lv[i]; if (e.children.length || e.classList.contains('th-ivp') || e.classList.contains('th-enr') || e.classList.contains('th-bkx')) continue;
      var t = (e.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^\d{1,3}\.\d{2}$/.test(t)) dec.push(t);
      else if (!bn) { var mm = /^([A-Z][A-Za-z -]{2,20}):\s.*?(\d+(?:\.\d+)?)\s*%/.exec(t); if (mm && bids[mm[1]] != null) { bn = mm[1]; bv = Number(mm[2]) || 0; } }
    }
    if (!dec.length || dec.length > 2) return null;
    return dec.length === 2 ? { b: bn, bv: bv, d: Number(dec[0]), a: Number(dec[1]), r: 0 } : { b: bn, bv: bv, d: 0, a: 0, r: Number(dec[0]) };
  }
  function ivpWeaponPrice(rows, w) {
    var best = 0;
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i];
      if (w.b && (x.b !== w.b || x.bv < w.bv - 0.5)) continue;
      if (w.r ? !(x.r >= w.r - 0.005) : !(x.d >= w.d - 0.005 && x.a >= w.a - 0.005)) continue;
      if (!best || x.p < best) best = x.p;
    }
    return best;
  }
  function ivpTick() {
    if (!ui.ivp || !/item\.php/.test(location.pathname)) return;
    var root = document.querySelector('.main-items-cont-wrap') || document.body; if (!root) return;
    thmItems();
    var mv = gmGet('thm-mv', null) || {}, pc = gmGet('ivp-p', null) || {}, wc = gmGet('ivp-w', null) || {}, now = Date.now(), els = root.querySelectorAll('li[data-item]'), need = null;
    for (var i = 0; i < els.length; i++) {
      var li = els[i], id = li.getAttribute('data-item'), ex = li.querySelector('.th-ivp');
      var nmEl = li.querySelector('.name-wrap .name') || li.querySelector('.name');
      var wp = ivpParse(li), wk = wp ? id + '|' + wp.b : '', we = wp ? wc[wk] : null, c = pc[id];
      var low = c && c.p ? c.p : 0, sim = we && we.rows ? ivpWeaponPrice(we.rows, wp) : 0, v = sim || low || mv[id] || 0;
      if (!v || !nmEl) { if (ex) ex.remove(); }
      else {
        var q = Number(li.getAttribute('data-qty')) || 1;
        var txt = (sim ? '≥' : low ? '' : '~') + ivpFmt(v) + (q > 1 ? ' (x' + q + ' = ' + ivpFmt(v * q) + ')' : '');
        if (!ex || ex.getAttribute('data-s') !== txt) {
          if (!ex) {
            ex = document.createElement('span'); ex.className = 'th-ivp';
            ex.style.cssText = 'margin-left:10px;font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none;';
            var an = li.querySelector('.th-enr'); (an || nmEl).parentNode.insertBefore(ex, (an || nmEl).nextSibling);
          }
          ex.setAttribute('data-s', txt); ex.textContent = txt; ex.style.color = sim || low ? '#86efac' : '#9ca3af';
          ex.title = sim ? T('Ayni bonuslu ve en az ayni istatistikli en ucuz ilan', 'Cheapest listing with the same bonus and at least the same stats') : low ? T('Item Market en ucuz ilan', 'Item Market lowest listing') : T('Torn market value (en ucuz ilan henuz alinmadi)', 'Torn market value (lowest listing not loaded yet)');
        }
      }
      if (!need) {
        var r0 = li.getBoundingClientRect(), vis = r0.height > 0 && r0.bottom > 0 && r0.top < window.innerHeight;
        if (vis) { if (wp) { if (!(we && now - we.at < 1200000)) need = { k: 'w', id: id, b: wp.b, key: wk }; } else if (!(c && now - c.at < 1200000)) need = { k: 'g', id: id }; }
      }
    }
    if (need && !ivpBusy && keyOk()) {
      ivpBusy = 1;
      var w = need.k === 'w';
      prApi('market/' + encodeURIComponent(need.id) + '/itemmarket?limit=' + (w ? 100 : 1) + (w && need.b ? '&bonus=' + encodeURIComponent(need.b) : '')).then(function (j) {
        var im = j && j.itemmarket, l = im && Array.isArray(im.listings) ? im.listings : [], t = Date.now();
        if (w) {
          var all = gmGet('ivp-w', null) || {};
          Object.keys(all).forEach(function (k) { if (t - all[k].at > 3600000) delete all[k]; });
          all[need.key] = { at: t, rows: l.map(function (x) { var d = x.item_details || {}, st = d.stats || d, bb = Array.isArray(d.bonuses) && d.bonuses[0] ? d.bonuses[0] : {}; return { p: Number(x.price) || 0, d: Number(st.damage) || 0, a: Number(st.accuracy) || 0, r: Number(st.armor) || 0, b: String(bb.title || bb.name || ''), bv: Number(bb.value) || 0 }; }) };
          gmSet('ivp-w', all);
        }
        var pa = gmGet('ivp-p', null) || {}; Object.keys(pa).forEach(function (k) { if (t - pa[k].at > 3600000) delete pa[k]; });
        pa[need.id] = { at: t, p: l.length ? Number(l[0].price) || 0 : 0 }; gmSet('ivp-p', pa);
      }).catch(function () { var pa = gmGet('ivp-p', null) || {}; pa[need.id] = { at: Date.now() - 900000, p: 0 }; gmSet('ivp-p', pa); if (w) { var aw = gmGet('ivp-w', null) || {}; aw[need.key] = { at: Date.now() - 900000, rows: [] }; gmSet('ivp-w', aw); } }).then(function () { ivpBusy = 0; });
    }
  }
  setInterval(ivpTick, 1500);
  /* Sohbet: oyuncu adinin yanina kisa baglantilar, anahtar kelime vurgusu + bildirim, gorulen mesajlarda arama (sadece ekranda acik sohbet mesajlari, kayit bu cihazda) */
  var chSeen = {}, chInit = false, chLog = null, chSaveT = 0;
  function chOwn() { var a = document.querySelector('#sidebarroot a[class*="menuValue___"][href*="XID="]'); return a ? (a.textContent || '').trim() : ''; }
  function chWords() {
    var w = String(ui.chw || '').split(',').map(function (z) { return z.trim().toLowerCase(); }).filter(function (z) { return z; });
    if (!w.length) { var o = chOwn().toLowerCase(); if (o) w = [o]; }
    return w;
  }
  function chLoad() { if (!chLog) { chLog = gmGet('chat-log', null); if (!Array.isArray(chLog)) chLog = []; } return chLog; }
  function chTick() {
    var items = document.querySelectorAll('[class*="virtualItem___"]');
    if (!items.length || !(ui.chl || ui.chn || ui.chs)) return;
    var words = ui.chn ? chWords() : [], own = chOwn(), fresh = [], logged = false;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], sa = it.querySelector('a[class*="sender___"]'), bd = it.querySelector('[class*="message___"]'); if (!sa || !bd) continue;
      var id = sa.id || '', nm = (sa.textContent || '').replace(/:\s*$/, '').trim(), mx = /XID=(\d+)/.exec(sa.getAttribute('href') || ''), xid = mx ? mx[1] : '';
      var txt = (bd.textContent || '').replace(/\s+/g, ' ').trim(), box = it.querySelector('[class*="box___"]') || it;
      if (ui.chl && xid && !it.querySelector('.th-chl')) {
        var sc = sa.parentNode, lk = document.createElement('span'); lk.className = 'th-chl'; lk.style.cssText = 'margin-left:4px;font-size:11px;white-space:nowrap;';
        [['⚔', '/loader.php?sid=attack&user2ID=' + xid, T('Saldır', 'Attack')], ['✉', '/messages.php#/p=compose&XID=' + xid, T('Mesaj gönder', 'Send message')], ['💰', '/bounties.php?p=add&XID=' + xid, T('Ödül koy', 'Add bounty')]].forEach(function (z) {
          var a = document.createElement('a'); a.href = z[1]; a.title = z[2]; a.textContent = z[0]; a.style.cssText = 'text-decoration:none;margin-right:3px;opacity:.85;'; lk.appendChild(a);
        });
        sc.appendChild(lk);
      }
      var hit = false; if (words.length) { var lt = txt.toLowerCase(); for (var w = 0; w < words.length; w++) if (lt.indexOf(words[w]) >= 0) { hit = true; break; } }
      if (hit && nm !== own) { if (box.getAttribute('data-th-hl') !== '1') { box.setAttribute('data-th-hl', '1'); box.style.background = 'rgba(251,191,36,.18)'; box.style.borderLeft = '3px solid #fbbf24'; } }
      else if (box.getAttribute('data-th-hl') === '1') { box.removeAttribute('data-th-hl'); box.style.background = ''; box.style.borderLeft = ''; }
      if (id && !chSeen[id]) {
        chSeen[id] = 1; fresh.push({ id: id, nm: nm, x: xid, m: txt, hit: hit && nm !== own });
        if (ui.chs) { var lg = chLoad(); lg.push({ n: nm, x: xid, m: txt.slice(0, 300), t: Date.now() }); logged = true; }
      }
    }
    if (logged) { var L = chLoad(); if (L.length > 600) L.splice(0, L.length - 600); clearTimeout(chSaveT); chSaveT = setTimeout(function () { gmSet('chat-log', chLoad()); }, 3000); }
    if (chInit && fresh.length && fresh.length <= 3 && ui.chn) fresh.forEach(function (f) { if (f.hit) notifyOnce('chat:' + f.id, T('Sohbet: ', 'Chat: ') + f.nm, f.m.slice(0, 140)); });
    chInit = true;
  }
  setInterval(chTick, 1000);
  function chsRender() {
    var pn = document.getElementById('th-chs-pn'); if (!pn) return;
    var q = pn.querySelector('input').value.trim().toLowerCase(), ls = pn.querySelector('.th-chs-l'); ls.innerHTML = '';
    if (!q) { ls.textContent = T('Aranacak kelime yaz (bu cihazda görülen mesajlarda aranır)', 'Type a word (searches messages seen on this device)'); return; }
    var L = chLoad().slice().reverse().filter(function (z) { return z.m.toLowerCase().indexOf(q) >= 0 || z.n.toLowerCase().indexOf(q) >= 0; }).slice(0, 40);
    if (!L.length) { ls.textContent = T('Sonuç yok', 'No results'); return; }
    L.forEach(function (z) {
      var d = document.createElement('div'); d.style.cssText = 'padding:4px 6px;margin-bottom:3px;background:#111827;border-radius:3px;font-weight:400;font-size:13px;';
      var a = document.createElement('a'); a.href = '/profiles.php?XID=' + z.x; a.textContent = z.n + ': '; a.style.cssText = 'color:#60a5fa;text-decoration:none;font-weight:700;';
      var sp = document.createElement('span'); sp.textContent = z.m; var tm = document.createElement('div'); tm.style.cssText = 'font-size:10px;color:#9ca3af;'; tm.textContent = ldoAgo(z.t);
      d.appendChild(a); d.appendChild(sp); d.appendChild(tm); ls.appendChild(d);
    });
  }
  function chsToggle(ev) {
    if (ev) ev.preventDefault();
    var pn = document.getElementById('th-chs-pn'); if (pn) { pn.remove(); return; }
    pn = document.createElement('div'); pn.id = 'th-chs-pn';
    pn.style.cssText = 'position:fixed;top:48px;right:16px;width:340px;max-width:calc(100vw - 32px);z-index:2147483000;background:#1f2937;border:1px solid #374151;border-radius:6px;padding:8px;font:700 12px Arial,sans-serif;color:#e5e7eb;box-shadow:0 6px 24px rgba(0,0,0,.6);';
    pn.innerHTML = '<div style="margin-bottom:6px;color:#fbbf24;">' + T('Sohbet arama', 'Chat search') + '</div><input type="text" placeholder="' + T('Mesaj veya isim ara…', 'Search message or name…') + '" style="box-sizing:border-box;width:100%;background:#111;color:#e5e7eb;border:1px solid #374151;border-radius:4px;padding:5px 8px;font:13px Arial,sans-serif;"><div class="th-chs-l" style="margin-top:6px;max-height:340px;overflow:auto;font-weight:400;font-size:13px;"></div>';
    document.body.appendChild(pn);
    var inp = pn.querySelector('input'); inp.addEventListener('input', chsRender); inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') pn.remove(); });
    inp.focus(); chsRender();
  }
  function chsTick() {
    var ex = document.getElementById('th-chs-a');
    if (!ui.chs) { if (ex) ex.remove(); var pp = document.getElementById('th-chs-pn'); if (pp) pp.remove(); return; }
    if (ex) { var l1 = T('SohbetAra', 'ChatSearch'); if (ex.textContent !== l1) { ex.textContent = l1; ex.title = T('Sohbet mesajlarında ara', 'Search chat messages'); } return; }
    hdrBtn('th-chs-a', T('SohbetAra', 'ChatSearch'), T('Sohbet mesajlarında ara', 'Search chat messages'), chsToggle);
  }
  setInterval(chsTick, 1500);

  /* Recruit: find new, factionless, recently active players and prepare a message. The Torn API is read-only, so YOU press Send on the message page. */
  var rcrBusy = false, rcrStop = false, rcrTmT = 0;
  function rcrEsc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var RCR_TPL_TR = 'Selam {name}! Torn\'a hoş geldin. Yeni kurduğumuz samimi bir faction\'ız, aktif oyuncu arıyoruz ve başlangıçta yardımcı oluruz. İlgilenirsen cevap yaz, detayı anlatayım.';
  var RCR_TPL_EN = 'Hi {name}! Welcome to Torn. We are a new, friendly faction looking for active players, and we are happy to help you get started. If you are interested, reply here and I will tell you more.';
  function rcrLoad() {
    var o = gmGet('rcr', null); if (!o || typeof o !== 'object') o = {};
    if (!Array.isArray(o.list)) o.list = []; if (!o.sent || typeof o.sent !== 'object') o.sent = {};
    if (o.ageD == null) o.ageD = 7; if (!o.maxLvl) o.maxLvl = 30; if (!o.days) o.days = 2;
    return o;
  }
  function rcrSave(o) { if (o.list.length > 300) o.list.splice(0, o.list.length - 300); gmSet('rcr', o); }
  /* Team sync: the shared "already messaged" list. Only player IDs and a team code leave the device (never the API key). */
  var rcrSyncBusy = false, rcrSyncAt = 0;
  function rcrNoTeamMsg(v) {
    v = String(v || '');
    return v.length > 0 && v.length < 10 ? T('Ekip kodu çok kısa (' + v.length + '/10): en az 10 karakter olmalı.', 'Team code too short (' + v.length + '/10): it needs at least 10 characters.') : T('Ekip kodu yok: liste yalnızca bu cihazda tutulur.', 'No team code: the list stays on this device only.');
  }
  function rcrTeamOk(o) { return typeof o.team === 'string' && o.team.length >= 10; }
  function rcrSyncStatus(txt, bad) { var el = document.querySelector('#th-rcr-pn .th-rcr-sy'); if (el) { el.textContent = txt; el.style.color = bad ? '#fca5a5' : '#d1d5db'; } }
  async function rcrSync(force) {
    var o = rcrLoad(); if (!rcrTeamOk(o) || rcrSyncBusy) return;
    if (!force && Date.now() - rcrSyncAt < 10000) return;
    rcrSyncBusy = true; rcrSyncAt = Date.now();
    try {
      var pend = (o.pend || []).slice(0, 100);
      if (pend.length) {
        var a = await srvReq('POST', '/v1/rcr/sent', { schema: 1, team: o.team, ids: pend.map(Number) });
        if (a.status !== 200) throw new Error(a.status === 404 || a.status === 0 ? 'srv' : (a.json && a.json.error) || ('http ' + a.status));
        o = rcrLoad(); o.pend = (o.pend || []).filter(function (x) { return pend.indexOf(x) < 0; }); rcrSave(o);
      }
      var r = await srvReq('POST', '/v1/rcr/list', { schema: 1, team: o.team, since: o.pull || 0 });
      if (r.status !== 200 || !r.json || !r.json.ids) throw new Error((r.json && r.json.error) || ('http ' + r.status));
      o = rcrLoad(); var add = 0, i, pr;
      for (i = 0; i < r.json.ids.length; i++) { pr = r.json.ids[i]; var id = String(pr[0]); if (!o.sent[id]) { o.sent[id] = pr[1] * 1000; add++; } }
      var before = o.list.length; o.list = o.list.filter(function (z) { return !o.sent[z.id]; });
      o.pull = r.json.now || o.pull || 0; rcrSave(o);
      rcrSyncStatus(T('Ekip listesi: eşitlendi (', 'Team list: synced (') + (function (d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); })(new Date()) + (add ? ', +' + add : '') + ')', false);
      if (add || before !== o.list.length) rcrRender();
    } catch (e) {
      rcrSyncStatus(T('Ekip listesi: hata (', 'Team list: error (') + (e && e.message || e) + ')', true);
    }
    rcrSyncBusy = false;
  }
  function rcrMark(id) { var o = rcrLoad(); o.sent[id] = Date.now(); id = String(id); o.sent[id] = o.sent[id] || Date.now(); o.list = o.list.filter(function (z) { return String(z.id) !== id; }); if (rcrTeamOk(o)) { o.pend = o.pend || []; if (o.pend.indexOf(id) < 0) o.pend.push(id); } rcrSave(o); rcrRender(); if (rcrTeamOk(o)) rcrSync(true); }
  function rcrAgo(sec) {
    var d = Math.max(0, Math.floor(Date.now() / 1000 - sec)), m = Math.floor(d / 60), h = Math.floor(m / 60), dd = Math.floor(h / 24);
    if (!sec) return '?';
    if (m < 60) return T(m + ' dk önce', m + ' min ago');
    if (h < 48) return T(h + ' sa önce', h + ' h ago');
    return T(dd + ' gün önce', dd + ' d ago');
  }
  async function rcrProf(id) {
    var j = await prApi('user/' + id + '/profile', 92), er = j && j.error;
    if (er) {
      var c = Number(er.code);
      if (c === 6 || c === 7) return null;
      var e1 = new Error(er.error || ('API error ' + c));
      if (c === 5 || c === 8 || c === 14 || c === 17) e1.wait = true; else e1.fatal = true;
      throw e1;
    }
    var p = (j && j.profile) || j || {}, hasF = ('faction_id' in p) || ('faction' in p), fid = p.faction_id;
    if (fid == null && p.faction && typeof p.faction === 'object') fid = p.faction.id != null ? p.faction.id : p.faction.faction_id;
    var la = p.last_action && p.last_action.timestamp != null ? Number(p.last_action.timestamp) : 0;
    var st = (p.status && (p.status.state || p.status.description)) || '';
    return { id: String(id), name: String(p.name || ''), lvl: Number(p.level) || 0, fac: hasF ? (Number(fid) || 0) : -1, la: la, st: String(st), age: p.age != null && p.age !== '' && !isNaN(Number(p.age)) ? Number(p.age) : -1 };
  }
  async function rcrExists(id) { try { return !!(await rcrProf(id)); } catch (e) { if (e.wait || e.fatal || e.message === 'rate') throw e; return false; } }
  async function rcrFindMax(seed) {
    var lo = seed && seed > 3600000 ? seed : 3637531, step = 100000, g = 0;
    while (g++ < 40 && !rcrStop && await rcrExists(lo + step)) lo += step;
    var hi = lo + step;
    while (hi - lo > 1 && g++ < 90 && !rcrStop) { var mid = Math.floor((lo + hi) / 2); if (await rcrExists(mid)) lo = mid; else hi = mid; }
    return lo;
  }
  function rcrOk(p, o) {
    if (!p.name || /^(Fallen|Federal)$/i.test(p.st)) return false;
    if (p.fac > 0) return false;
    if (p.lvl > o.maxLvl) return false;
    if (p.lvl < (o.minLvl || 0)) return false;
    if (o.ageD > 0 && p.age >= 0 && p.age > o.ageD) return false;
    if (!p.la || Date.now() / 1000 - p.la > o.days * 86400) return false;
    if (o.sent[p.id]) return false;
    for (var i = 0; i < o.list.length; i++) if (o.list[i].id === p.id) return false;
    return true;
  }
  function rcrStatus(txt, bad) { var el = document.querySelector('#th-rcr-pn .th-rcr-st'); if (el) { el.textContent = txt; el.style.color = bad ? '#fca5a5' : '#d1d5db'; } }
  var rcrSigV = '';
  function rcrSig(o) { return o.list.map(function (z) { return z.id; }).join(',') + '|' + Object.keys(o.sent).length; }
  function rcrRender() {
    var pn = document.getElementById('th-rcr-pn'); if (!pn) return;
    var o = rcrLoad(), ls = pn.querySelector('.th-rcr-l'), h = '', day = 0, k;
    for (k in o.sent) if (Date.now() - o.sent[k] < 86400000) day++;
    var rows = o.list.slice().reverse();
    if (!rows.length) h = '<div style="color:#d1d5db;font-weight:400;">' + T('Henüz aday yok. "Tara" düğmesine bas.', 'No candidates yet. Press "Scan".') + '</div>';
    rows.forEach(function (p) {
      h += '<div data-id="' + rcrEsc(p.id) + '" style="padding:6px 8px;margin-bottom:4px;background:#111827;border-radius:4px;font-weight:400;font-size:14px;color:#f3f4f6;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;">'
        + '<a href="/profiles.php?XID=' + rcrEsc(p.id) + '" style="color:#93c5fd;text-decoration:none;font-weight:700;">' + rcrEsc(p.name) + '</a>'
        + '<span style="color:#d1d5db;">[' + rcrEsc(p.id) + ']</span><span>Lv ' + rcrEsc(p.lvl) + '</span>'
        + '<span style="color:#d1d5db;">' + rcrAgo(p.la) + '</span>' + (p.fac === -1 ? '<span style="color:#fbbf24;">' + T('faction ?', 'faction ?') + '</span>' : '')
        + '<span style="flex:1"></span><button type="button" data-act="msg">' + T('Mesaj', 'Message') + '</button>'
        + '<button type="button" data-act="skip" title="' + T('Listeden kaldır', 'Remove from list') + '">×</button></div>';
    });
    ls.innerHTML = h; rcrSigV = rcrSig(o);
    var ct = pn.querySelector('.th-rcr-ct'); if (ct) ct.textContent = T('Mesaj hazırlanan: ', 'Messages prepared: ') + Object.keys(o.sent).length + T(' (son 24 saat: ', ' (last 24 h: ') + day + ')';
  }
  var rcrTried = {};
  async function rcrEstLo(o) {
    var r = o.rate || 1000, k, X, id, a, pr;
    for (k = 0; k < 3 && !rcrStop; k++) {
      X = Math.max(1000, Math.round(o.max - r * o.ageD)); pr = null;
      for (id = X; id < X + 8 && !pr; id++) { try { pr = await rcrProf(id); } catch (e) { if (e.wait || e.fatal || e.message === 'rate') throw e; } }
      if (!pr || pr.age < 0) return null;
      a = Math.max(0.5, pr.age); r = Math.max(50, (o.max - (id - 1)) / a);
      if (Math.abs(pr.age - o.ageD) <= 1) break;
    }
    o.rate = r; return Math.max(1000, Math.round(o.max - r * o.ageD));
  }
  async function rcrScan(n, target) {
    if (rcrBusy) return;
    if (!keyOk()) { rcrStatus(T('Önce API anahtarını kaydet (Torn-Helper ana ekranı).', 'Save your API key first (Torn-Helper home screen).'), true); return; }
    rcrBusy = true; rcrStop = false; await rcrSync(true);
    var o = rcrLoad(), done = 0, found = 0, sid = Number((document.querySelector('#th-rcr-pn .th-rcr-sid') || {}).value) || 0;
    try {
      if (sid > 0) { o.next = sid; o.max = Math.max(o.max || 0, sid); }
      if (o.rnd && !o.max) { rcrStatus(T('En yeni hesap ID\'si aranıyor…', 'Looking for the newest account ID…'), false); o.max = await rcrFindMax(o.max); rcrSave(o); }
      if (o.rnd && o.ageD > 0 && o.max && (!o.lo || o.loD !== o.ageD || Date.now() - (o.loAt || 0) > 21600000)) {
        rcrStatus(T('Hesap yaşı aralığı hesaplanıyor…', 'Working out the account age range…'), false);
        var lo0 = await rcrEstLo(o), rt0 = o.rate; o = rcrLoad(); o.rate = rt0; o.lo = lo0 || 0; o.loD = o.ageD; o.loAt = Date.now(); rcrSave(o);
      }
      if (!o.rnd && !o.next) {
        rcrStatus(T('En yeni hesap ID\'si aranıyor…', 'Looking for the newest account ID…'), false);
        o.max = await rcrFindMax(o.max); o.next = o.max; rcrSave(o);
      }
      while (done < n && !rcrStop && !(target && found >= target) && (o.rnd || o.next > 1)) {
        var id = o.next, p;
        if (o.rnd) { for (var tr = 0; tr < 8; tr++) { id = o.ageD > 0 && o.lo ? o.lo + Math.floor(Math.random() * (o.max - o.lo + 1)) : Math.max(1, Math.floor(o.max - o.max * Math.pow(Math.random(), 3))); if (!o.sent[id] && !rcrTried[id]) break; } rcrTried[id] = 1; }
        try { p = await rcrProf(id); }
        catch (e3) { if (e3 && e3.message === 'rate' && !rcrStop) { rcrStatus(T('Torn istek bütçesi dolu, bekleniyor…', 'Waiting for the request budget…'), false); await mfSleep(8000); continue; } throw e3; }
        if (done % 5 === 4) await rcrSync(false);
        done++; o = rcrLoad(); if (!o.rnd) o.next = Math.min(o.next || id, id - 1);
        if (p && rcrOk(p, o)) { o.list.push(p); found++; }
        rcrSave(o); rcrRender();
        rcrStatus(T('Taranan: ', 'Scanned: ') + done + '/' + n + ' · ID ' + id + ' · ' + T('bulunan: ', 'found: ') + found, false);
        await mfSleep(120);
      }
      rcrStatus((rcrStop ? T('Durduruldu. ', 'Stopped. ') : T('Bitti. ', 'Done. ')) + T('Bulunan: ', 'Found: ') + found + ' · ' + (o.rnd ? T('rastgele mod', 'random mode') : T('sonraki ID: ', 'next ID: ') + o.next), false);
    } catch (e) {
      rcrStatus(e && e.wait ? T('Torn istek sınırı. Bir dakika sonra tekrar dene.', 'Torn rate limit. Try again in a minute.') : (e && e.message === 'rate' ? T('İstek sınırı dolu, biraz bekle.', 'Request budget is full, wait a bit.') : T('Hata: ', 'Error: ') + (e && e.message || e)), true);
    }
    rcrBusy = false;
  }
  function rcrMsg(id) {
    var o = rcrLoad(), p = null, i; for (i = 0; i < o.list.length; i++) if (String(o.list[i].id) === String(id)) p = o.list[i];
    if (!p) { rcrMark(id); return; }
    var tpl = typeof o.tpl === 'string' ? o.tpl : T(RCR_TPL_TR, RCR_TPL_EN), txt = tpl.replace(/\{name\}/g, p.name);
    rcrMark(id);
    try { GM_setClipboard(txt); } catch (e) {}
    toast(T('Mesaj kopyalandı', 'Message copied'), T('Profilde mesaj/sohbet düğmesine bas ve Ctrl+V ile yapıştır.', 'On the profile use the message/chat button and paste with Ctrl+V.'), 7000);
    var w = null; try { w = window.open('/profiles.php?XID=' + id, '_blank'); } catch (e2) {}
    if (!w) location.href = '/profiles.php?XID=' + id;
  }
  function rcrToggle(ev) {
    if (ev) ev.preventDefault();
    var pn = document.getElementById('th-rcr-pn'); if (pn) { pn.remove(); return; }
    var o = rcrLoad(); pn = document.createElement('div'); pn.id = 'th-rcr-pn';
    pn.style.cssText = 'position:fixed;top:48px;right:16px;width:440px;box-sizing:border-box;max-width:calc(100vw - 16px);max-height:calc(100vh - 64px);overflow-y:auto;z-index:2147483000;background:#1f2937;border:1px solid #4b5563;border-radius:6px;padding:10px;font:700 14px Arial,sans-serif;color:#f3f4f6;box-shadow:0 4px 14px rgba(0,0,0,.5);';
    var inp = 'style="width:60px;background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:3px;padding:3px 5px;"';
    pn.innerHTML = '<style>#th-rcr-pn button[data-act=close]{padding:2px 10px;font-size:18px;line-height:1.1;}#th-rcr-pn button{cursor:pointer;background:#374151;color:#f9fafb;border:1px solid #6b7280;border-radius:4px;padding:4px 10px;font:700 13px Arial,sans-serif;line-height:1.2;white-space:nowrap;}#th-rcr-pn button:hover{background:#4b5563;}#th-rcr-pn button[data-act=scan]{background:#b45309;border-color:#f59e0b;}#th-rcr-pn button[data-act=skip]{padding:4px 8px;}#th-rcr-pn label{color:#e5e7eb;}#th-rcr-pn input,#th-rcr-pn textarea{font-size:13px;}</style>'
      + '<div style="margin-bottom:8px;color:#fbbf24;font-size:15px;display:flex;align-items:center;justify-content:space-between;gap:8px;"><span>' + T('Oyuncu bul (yeni, factionsız, aktif)', 'Recruit (new, factionless, active)') + '</span><button type="button" data-act="close" title="' + T('Kapat', 'Close') + '" aria-label="' + T('Kapat', 'Close') + '">×</button></div>'
      + '<div style="display:flex;gap:6px;margin-bottom:6px;"><button type="button" data-act="scan" style="cursor:pointer;">' + T('Tara', 'Scan') + '</button><button type="button" data-act="stop" style="cursor:pointer;">' + T('Durdur', 'Stop') + '</button><button type="button" data-act="reset" style="cursor:pointer;" title="' + T('Aramayı en yeni ID\'den yeniden başlat', 'Restart the search from the newest ID') + '">' + T('Baştan', 'Restart') + '</button><button type="button" data-act="clear" style="cursor:pointer;" title="' + T('Listedeki tüm adayları temizle', 'Clear all candidates from the list') + '">' + T('Listeyi temizle', 'Clear list') + '</button></div>'
      + '<div class="th-rcr-st" style="font-weight:400;color:#d1d5db;margin-bottom:8px;font-size:13px;"></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px 10px;margin-bottom:8px;font-weight:400;font-size:13px;"><label title="' + T('Tarama bu kadar aday bulunca otomatik durur (0 = 1000 ID taranana kadar)', 'The scan stops by itself once this many candidates are found (0 = scan all 1000 IDs)') + '">' + T('Bulunca dur', 'Stop after found') + ' <input class="th-rcr-tg" type="number" min="0" max="500" value="' + rcrEsc(o.tg == null ? 5 : o.tg) + '" ' + inp + '></label><label>' + T('En az seviye', 'Min level') + ' <input class="th-rcr-mn" type="number" min="0" max="100" value="' + rcrEsc(o.minLvl || 0) + '" ' + inp + '></label><label>' + T('Hesap yaşı en çok (gün, 0=sınırsız)', 'Account age up to (days, 0 = any)') + ' <input class="th-rcr-ag" type="number" min="0" max="3650" value="' + rcrEsc(o.ageD == null ? 7 : o.ageD) + '" ' + inp + '></label><label>' + T('En çok seviye', 'Max level') + ' <input class="th-rcr-lv" type="number" min="1" max="100" value="' + rcrEsc(o.maxLvl) + '" ' + inp + '></label>'
      + '<label title="' + T('Yeni hesaplarla sınırlı kalmadan tüm hesaplardan rastgele ID dener (yeni ID\'ler daha sık)', 'Tries random IDs across all accounts instead of only the newest ones (newer IDs are picked more often)') + '"><input class="th-rcr-rn" type="checkbox" ' + (o.rnd ? 'checked' : '') + '> ' + T('Tüm hesaplar (rastgele)', 'All accounts (random)') + '</label><label>' + T('Son aktiflik (gün)', 'Active within (days)') + ' <input class="th-rcr-dy" type="number" min="1" max="30" value="' + rcrEsc(o.days) + '" ' + inp + '></label>'
      + '<label>' + T('Başlangıç ID (isteğe bağlı)', 'Start ID (optional)') + ' <input class="th-rcr-sid" type="number" min="1" ' + inp.replace('60px', '90px') + '></label></div>'
      + '<div style="font-weight:400;font-size:13px;margin-bottom:2px;">' + T('Ekip kodu (yöneticilerle ortak, en az 10 karakter)', 'Team code (shared with your officers, at least 10 characters)') + '</div>'
      + '<input class="th-rcr-tm" type="password" autocomplete="off" maxlength="64" ' + inp.replace('width:60px;', 'box-sizing:border-box;width:100%;margin-bottom:4px;') + '>'
      + '<div class="th-rcr-sy" style="font-weight:400;font-size:13px;color:#d1d5db;margin-bottom:8px;"></div>'
      + '<div style="font-weight:400;margin-bottom:2px;">' + T('Mesaj şablonu ({name} = oyuncunun adı)', 'Message template ({name} = player name)') + '</div>'
      + '<textarea class="th-rcr-tp" rows="4" style="box-sizing:border-box;width:100%;background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:3px;padding:4px;font:400 12px Arial,sans-serif;margin-bottom:6px;"></textarea>'
      + '<div class="th-rcr-l" style="max-height:300px;overflow-y:auto;"></div><div class="th-rcr-ct" style="font-weight:400;font-size:13px;color:#d1d5db;margin-top:6px;"></div>';
    document.body.appendChild(pn);
    pn.querySelector('.th-rcr-tm').value = o.team || '';
    rcrSyncStatus(rcrTeamOk(o) ? T('Ekip listesi: bağlanıyor…', 'Team list: connecting…') : rcrNoTeamMsg(o.team), false);
    rcrSync(true);
    pn.querySelector('.th-rcr-tp').value = typeof o.tpl === 'string' ? o.tpl : T(RCR_TPL_TR, RCR_TPL_EN);
    pn.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act'), row = b.closest('[data-id]'), id = row && row.getAttribute('data-id');
      if (act === 'close') pn.remove();
      else if (act === 'scan') rcrScan(1000, (function (g) { return g == null ? 5 : g; })(rcrLoad().tg));
      else if (act === 'stop') rcrStop = true;
      else if (act === 'reset') { var z = rcrLoad(); z.next = 0; rcrSave(z); rcrStatus(T('Sonraki taramada en yeni ID\'den başlanacak.', 'The next scan starts from the newest ID.'), false); }
      else if (act === 'clear') {
        if (b.getAttribute('data-arm')) { b.removeAttribute('data-arm'); b.textContent = T('Listeyi temizle', 'Clear list'); var zc = rcrLoad(); zc.list = []; rcrSave(zc); rcrRender(); rcrStatus(T('Liste temizlendi.', 'List cleared.'), false); }
        else { b.setAttribute('data-arm', '1'); b.textContent = T('Emin misin? Tekrar bas', 'Sure? Press again'); setTimeout(function () { if (b.getAttribute('data-arm')) { b.removeAttribute('data-arm'); b.textContent = T('Listeyi temizle', 'Clear list'); } }, 4000); }
      }
      else if (act === 'msg' && id) rcrMsg(id);
      else if (act === 'skip' && id) rcrMark(id);
    });
    pn.addEventListener('input', function (e) {
      var z = rcrLoad(), c = e.target.className || '';
      if (c.indexOf('th-rcr-tp') >= 0) z.tpl = e.target.value;
      else if (c.indexOf('th-rcr-tm') >= 0) { z.team = String(e.target.value || '').trim().slice(0, 64); z.pull = 0; clearTimeout(rcrTmT); rcrTmT = setTimeout(function () { rcrSave(z); if (rcrTeamOk(z)) { var zz = rcrLoad(); zz.pend = Object.keys(zz.sent); rcrSave(zz); rcrSync(true); } else rcrSyncStatus(rcrNoTeamMsg(z.team), false); }, 700); return; }
      else if (c.indexOf('th-rcr-tg') >= 0) z.tg = Math.max(0, Math.min(500, Number(e.target.value) || 0));
      else if (c.indexOf('th-rcr-ag') >= 0) z.ageD = Math.max(0, Math.min(3650, Number(e.target.value) || 0));
      else if (c.indexOf('th-rcr-rn') >= 0) z.rnd = !!e.target.checked;
      else if (c.indexOf('th-rcr-mn') >= 0) z.minLvl = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      else if (c.indexOf('th-rcr-lv') >= 0) z.maxLvl = Math.max(1, Math.min(100, Number(e.target.value) || 30));
      else if (c.indexOf('th-rcr-dy') >= 0) z.days = Math.max(1, Math.min(30, Number(e.target.value) || 2));
      else return;
      rcrSave(z);
    });
    pn.addEventListener('keydown', function (e) { if (e.key === 'Escape') pn.remove(); });
    rcrRender();
  }
  function rcrTick() {
    var ex = document.getElementById('th-rcr-a');
    if (ui.rcr && Date.now() - rcrSyncAt > (document.getElementById('th-rcr-pn') ? 15000 : 60000)) rcrSync(false);
    if (document.getElementById('th-rcr-pn')) { try { if (rcrSig(rcrLoad()) !== rcrSigV) rcrRender(); } catch (e) {} }
    if (!ui.rcr) { if (ex) ex.remove(); var pp = document.getElementById('th-rcr-pn'); if (pp) pp.remove(); return; }
    if (ex) { var l1 = T('OyuncuBul', 'Recruit'); if (ex.textContent !== l1) { ex.textContent = l1; ex.title = T('Yeni oyuncuları bul ve mesaj hazırla', 'Find new players and prepare a message'); } return; }
    hdrBtn('th-rcr-a', T('OyuncuBul', 'Recruit'), T('Yeni oyuncuları bul ve mesaj hazırla', 'Find new players and prepare a message'), rcrToggle);
  }

  /* Ranked war report: market value of the rewards ("received 1,018 bonus respect, 1x Medium Arms Cache") */
  var wrpPr = { q: {}, at: 0, busy: false, err: '' }, wrpKey = '';
  function wrpMoney(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  /* Price = cheapest Item Market listing (same number Quick Market shows); falls back to the average, then Torn's market value */
  function wrpLoadPrices(names) {
    if (wrpPr.busy) return;
    var need = names.filter(function (n) { var c = wrpPr.q[n]; return !c || Date.now() - c.at > 600000; });
    if (!need.length) return;
    var key = keyOk(); if (!key) { wrpPr.err = 'key'; return; }
    if (wrpPr.err && wrpPr.err !== 'key' && Date.now() - (wrpPr.errAt || 0) < 120000) return;
    wrpPr.busy = true; wrpPr.err = '';
    (async function () {
      try {
        var ids = await mfIds(key), mv = gmGet('item-mv', {}) || {};
        for (var i = 0; i < need.length; i++) {
          var n = need[i], id = ids[n], price = 0, src = '';
          if (!id) { wrpPr.q[n] = { p: 0, at: Date.now() }; continue; }
          try { var q = await mfQuote(key, id); if (q.l && q.l[0] && q.l[0].p > 0) { price = q.l[0].p; src = 'low'; } else if (q.avg > 0) { price = q.avg; src = 'avg'; } } catch (e) { if (String(e && e.message || e).indexOf('sınırına') > -1 || /limit/i.test(String(e && e.message))) throw e; }
          if (!price && mv[id]) { price = Number(mv[id]); src = 'mv'; }
          wrpPr.q[n] = { p: price, at: Date.now(), src: src };
        }
        wrpPr.at = Date.now();
      } catch (e) { wrpPr.err = String(e && e.message || e); wrpPr.errAt = Date.now(); }
      wrpPr.busy = false; wrpKey = '';
    })();
  }
  function wrpParse(txt) {
    var m = /\breceived\s+(.*)$/i.exec(txt); if (!m) return null;
    var out = { items: [], cash: 0 };
    m[1].split(/,\s*|\s+and\s+/i).forEach(function (p) {
      p = p.trim().replace(/\.$/, '');
      var q = /^(\d[\d,]*)\s*x\s+(.+)$/i.exec(p);
      if (q) { out.items.push({ n: q[2].trim(), q: parseInt(q[1].replace(/,/g, ''), 10) }); return; }
      var c = /^\$\s*([\d,]+)$/.exec(p); if (c) out.cash += parseInt(c[1].replace(/,/g, ''), 10);
    });
    return out;
  }
  function wrpTick() {
    var on = ui.wrp && /war\.php/i.test(location.pathname) && /rankreport/i.test(location.search + location.hash);
    if (!on) { if (wrpKey) { document.querySelectorAll('.th-wrp').forEach(function (x) { x.remove(); }); wrpKey = ''; } return; }
    var cand = [];
    document.querySelectorAll('div,p,li,td,span').forEach(function (el) {
      if (el.closest('.th-wrp') || el.id === 'th-host') return;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.length > 500 || !/\breceived\b/i.test(t) || !/(bonus respect|\d\s*x\s+[A-Za-z])/i.test(t)) return;
      for (var i = 0; i < el.children.length; i++) { var ct = (el.children[i].textContent || '').replace(/\s+/g, ' '); if (/\breceived\b/i.test(ct) && /(bonus respect|\d\s*x\s+[A-Za-z])/i.test(ct)) return; }
      cand.push({ el: el, t: t });
    });
    var key = cand.map(function (c) { return c.t; }).join('|') + '#' + wrpPr.at + wrpPr.err + wrpPr.busy + curLang();
    if (key === wrpKey && document.querySelector('.th-wrp')) return;
    if (!cand.length) return;
    wrpKey = key;
    document.querySelectorAll('.th-wrp').forEach(function (x) { x.remove(); });
    var allN = {}; cand.forEach(function (c) { var pp = wrpParse(c.t); if (pp) pp.items.forEach(function (it) { allN[it.n.toLowerCase()] = 1; }); });
    wrpLoadPrices(Object.keys(allN));
    var total = 0, miss = 0, last = null;
    cand.forEach(function (c) {
      var p = wrpParse(c.t); if (!p) return;
      var sum = p.cash, parts = [], bad = 0;
      p.items.forEach(function (it) {
        var qq = wrpPr.q[it.n.toLowerCase()], v = qq && qq.p;
        if (v) { sum += v * it.q; parts.push(it.q + '× ' + it.n + ' ' + wrpMoney(v * it.q)); } else bad++;
      });
      total += sum; miss += bad;
      var d = document.createElement('div'); d.className = 'th-wrp';
      d.style.cssText = 'text-align:center;font:600 12px Arial,sans-serif;color:#fbbf24;padding:3px 8px 6px;';
      var msg;
      if (wrpPr.busy) msg = T('fiyatlar yükleniyor…', 'loading prices…');
      else if (wrpPr.err === 'key') msg = T('Değerler için Torn API anahtarı gerekir.', 'A Torn API key is needed for values.');
      else if (wrpPr.err && wrpPr.err !== 'key' && !Object.keys(wrpPr.q).length) msg = T('Fiyatlar alınamadı (', 'Prices unavailable (') + wrpPr.err + ')';
      else msg = T('Piyasa değeri (en ucuz ilan): ', 'Market value (lowest listing): ') + wrpMoney(sum) + (bad ? ' · ' + bad + T(' kalem fiyatsız', ' unpriced') : '');
      d.textContent = msg;
      if (parts.length && !wrpPr.busy && !wrpPr.err) { var d2 = document.createElement('div'); d2.style.cssText = 'font:400 11px Arial,sans-serif;color:#d1d5db;margin-top:2px;'; d2.textContent = parts.join(' · '); d.appendChild(d2); }
      c.el.parentNode.insertBefore(d, c.el.nextSibling); last = d;
    });
  }
  setInterval(wrpTick, 1500);
  /* Player hover card (host scope) */
  var hovEl = null, hovT = 0, hovHide = 0, hovCur = '', hovCache = {};
  function hovEsc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hovId(a) { var m = /[?&#]XID=(\d{1,10})/i.exec(a.getAttribute('href') || ''); return m ? m[1] : ''; }
  function hovClose() { clearTimeout(hovT); clearTimeout(hovHide); if (hovEl) { hovEl.remove(); hovEl = null; } hovCur = ''; }
  function hovCss() {
    if (document.getElementById('th-hov-css')) return;
    var st = document.createElement('style'); st.id = 'th-hov-css';
    st.textContent = '#th-hov{position:fixed;z-index:2147483000;width:250px;box-sizing:border-box;background:#1f2937;border:1px solid #4b5563;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.6);padding:10px;color:#e5e7eb;font:13px/1.35 Arial,sans-serif}' +
      '#th-hov .hv-top{display:flex;gap:10px;align-items:center}#th-hov .hv-img{width:56px;height:56px;border-radius:6px;background:#111827;border:1px solid #374151;object-fit:cover;flex:none;display:flex;align-items:center;justify-content:center;font-size:22px;color:#9ca3af}' +
      '#th-hov .hv-nm{font-weight:bold;font-size:14px;color:#fff;word-break:break-word}#th-hov .hv-id{color:#9ca3af;font-weight:normal}' +
      '#th-hov .hv-in{margin-top:8px;color:#d1d5db}#th-hov .hv-in div{margin:2px 0}#th-hov .hv-bt{display:flex;gap:6px;margin-top:9px}' +
      '#th-hov .hv-bt a{flex:1;text-align:center;padding:6px 2px;border-radius:5px;background:#374151;color:#f9fafb !important;text-decoration:none !important;font-size:12px;font-weight:bold;border:1px solid #4b5563}' +
      '#th-hov .hv-bt a.atk{background:#b91c1c;border-color:#ef4444}#th-hov .hv-bt a:hover{filter:brightness(1.25)}';
    document.head.appendChild(st);
  }
  function hovPos(a) {
    if (!hovEl) return;
    var r = a.getBoundingClientRect(), w = 250, h = hovEl.offsetHeight;
    var left = Math.max(6, Math.min(r.left, window.innerWidth - w - 6));
    var top = r.bottom + 6; if (top + h > window.innerHeight - 6) top = Math.max(6, r.top - h - 6);
    hovEl.style.left = left + 'px'; hovEl.style.top = top + 'px';
  }
  function hovRender(a, id, p) {
    if (!hovEl || hovCur !== id) return;
    var nm = (p && p.name) || (a.textContent || '').replace(/\s*\[\d+\]\s*$/, '').trim() || ('#' + id);
    var img = p && p.profile_image ? '<img class="hv-img" src="' + hovEsc(p.profile_image) + '" alt="">' : '<div class="hv-img">' + hovEsc(nm.charAt(0).toUpperCase()) + '</div>';
    var info = '';
    if (p) {
      var stt = p.status || {}, st = stt.state || stt.description || '';
      var col = /hospital|jail|federal|fallen/i.test(st) ? '#f87171' : /travel|abroad/i.test(st) ? '#60a5fa' : '#86efac';
      if (p.level != null) info += '<div>' + T('Seviye', 'Level') + ': <b>' + hovEsc(p.level) + '</b>' + (p.age != null ? ' · ' + hovEsc(p.age) + ' ' + T('gün', 'days') : '') + '</div>';
      if (stt.description || stt.state) info += '<div>' + T('Durum', 'Status') + ': <b style="color:' + col + '">' + hovEsc(stt.description || stt.state) + '</b></div>';
      if (p.last_action && (p.last_action.relative || p.last_action.status)) info += '<div>' + T('Son aktif', 'Last action') + ': ' + hovEsc(p.last_action.relative || p.last_action.status) + '</div>';
      if (p.life && p.life.maximum) info += '<div>' + T('Can', 'Life') + ': ' + hovEsc(p.life.current) + ' / ' + hovEsc(p.life.maximum) + '</div>';
    } else if (hovCache[id] === 'err') info = '<div style="color:#9ca3af">' + T('Bilgi alınamadı.', 'Could not load info.') + '</div>';
    else info = '<div style="color:#9ca3af">' + T('Yükleniyor…', 'Loading…') + '</div>';
    hovEl.innerHTML = '<div class="hv-top">' + img + '<div class="hv-nm">' + hovEsc(nm) + ' <span class="hv-id">[' + id + ']</span></div></div><div class="hv-in">' + info + '</div>' +
      '<div class="hv-bt"><a class="atk" href="/loader.php?sid=attack&user2ID=' + id + '">' + T('Saldır', 'Attack') + '</a><a href="/messages.php#/p=compose&XID=' + id + '">' + T('Mesaj', 'Message') + '</a><a href="/profiles.php?XID=' + id + '">' + T('Profil', 'Profile') + '</a><a href="/trade.php#step=start&userID=' + id + '">' + T('Takas', 'Trade') + '</a></div>';
    hovPos(a);
  }
  function hovOpen(a, id) {
    hovCss(); if (hovEl) hovEl.remove();
    hovEl = document.createElement('div'); hovEl.id = 'th-hov'; document.body.appendChild(hovEl); hovCur = id;
    var c = hovCache[id];
    hovRender(a, id, c && c !== 'err' && Date.now() - c.at < 120000 ? c.p : null);
    if (c && c !== 'err' && Date.now() - c.at < 120000) return;
    if (!keyOk()) return;
    prApi('user/' + id + '/profile?striptags=true').then(function (j) {
      var p = j && (j.profile || (j.name ? j : null));
      if (!p || j.error) { hovCache[id] = 'err'; hovRender(a, id, null); return; }
      hovCache[id] = { p: p, at: Date.now() }; hovRender(a, id, p);
    }).catch(function () { hovCache[id] = 'err'; hovRender(a, id, null); });
  }
  document.addEventListener('mouseover', function (e) {
    if (!ui.hov || (window.matchMedia && window.matchMedia('(hover: none)').matches)) return;
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#th-hov')) { clearTimeout(hovHide); return; }
    var a = t.closest('a[href*="XID="]'); if (!a || a.closest('#th-host')) return;
    var id = hovId(a); if (!id) return;
    clearTimeout(hovHide); if (hovCur === id && hovEl) return;
    clearTimeout(hovT); hovT = setTimeout(function () { hovOpen(a, id); }, 350);
  }, true);
  document.addEventListener('mouseout', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#th-hov') || t.closest('a[href*="XID="]')) { clearTimeout(hovT); clearTimeout(hovHide); hovHide = setTimeout(hovClose, 250); }
  }, true);
  /* Christmas Wreath minigame: ring every ornament (you still click them yourself) */
  var ctwN = -1;
  function ctwTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), imgs = on ? document.querySelectorAll('img[src*="christams_wreath/items"]') : [], i, el, b = document.getElementById('th-ctw-b');
    var old = document.querySelectorAll('[data-th-ctw]');
    if (!on || !imgs.length) { for (i = 0; i < old.length; i++) { old[i].style.boxShadow = ''; old[i].style.borderRadius = ''; old[i].style.animation = ''; old[i].removeAttribute('data-th-ctw'); } if (b) b.remove(); ctwN = -1; return; }
    if (!document.getElementById('th-ctw-css')) { var st = document.createElement('style'); st.id = 'th-ctw-css'; st.textContent = '@keyframes thctw{0%,100%{box-shadow:0 0 0 2px #ef4444,0 0 8px 3px #fde047}50%{box-shadow:0 0 0 3px #fff,0 0 14px 6px #ef4444}}'; document.head.appendChild(st); }
    for (i = 0; i < imgs.length; i++) { el = imgs[i].parentElement; if (!el || el.getAttribute('data-th-ctw')) continue; el.setAttribute('data-th-ctw', '1'); el.style.borderRadius = '50%'; el.style.animation = 'thctw 1s infinite'; }
    if (!b) { b = document.createElement('div'); b.id = 'th-ctw-b'; b.style.cssText = 'position:fixed;top:70px;left:8px;z-index:100001;background:#1f2937;border:1px solid #ef4444;border-radius:8px;padding:6px 10px;color:#fde68a;font:bold 13px Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)'; document.body.appendChild(b); }
    var t = T('Süs sayısı', 'Ornaments') + ': ' + imgs.length; if (b.textContent !== t) b.textContent = t;
  }
  setInterval(ctwTick, 700);
  /* Snowball Shooter: mark Grinch (shoot) and Santa (do not shoot); you still click yourself */
  function ctsTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), btns = on ? document.querySelectorAll('[class*="moving-block"] button[class*="figureWrapper"]') : [], i, bt, im, alt, san, old = document.querySelectorAll('[data-th-cts]');
    if (!on || !btns.length) { for (i = 0; i < old.length; i++) { old[i].style.outline = ''; old[i].style.filter = ''; var lb = old[i].querySelector('.th-cts-l'); if (lb) lb.remove(); old[i].removeAttribute('data-th-cts'); } return; }
    for (i = 0; i < btns.length; i++) {
      bt = btns[i]; if (bt.getAttribute('data-th-cts')) continue;
      im = bt.querySelector('img[class*="mainImage"]') || bt.querySelector('img[alt]'); alt = String((im && im.getAttribute('alt')) || '').toLowerCase(); san = alt.indexOf('santa') >= 0;
      var col = san ? '#ef4444' : '#22c55e';
      bt.setAttribute('data-th-cts', san ? 'santa' : 'grinch'); bt.style.outline = '3px solid ' + col; bt.style.filter = 'drop-shadow(0 0 8px ' + col + ')';
      var l = document.createElement('span'); l.className = 'th-cts-l'; l.textContent = san ? '\u2716 ' + T('VURMA', "DON'T") : '\u2714 ' + T('VUR', 'SHOOT');
      l.style.cssText = 'position:absolute;left:50%;top:-18px;transform:translateX(-50%);white-space:nowrap;background:' + col + ';color:#fff;border-radius:4px;padding:0 5px;font:bold 11px/1.5 Arial,sans-serif;pointer-events:none;z-index:10';
      bt.appendChild(l);
    }
  }
  setInterval(ctsTick, 250);
  /* Hangman: suggest the next letter from a Christmas word list (you still click the letter yourself) */
  var CTH_WORDS = ('christmas santa claus reindeer rudolph sleigh snowman snowflake snowflakes snowball snowfall winter holly ivy mistletoe tinsel ornament ornaments wreath garland stocking stockings chimney fireplace present presents gifts gift elf elves workshop northpole candy candycane cane peppermint gingerbread cookie cookies eggnog cocoa carol carols caroling jingle bells bell angel star stars manger nativity shepherd shepherds wiseman magi gold frankincense myrrh bethlehem advent calendar eve noel yule yuletide tree evergreen pinecone fir spruce lights candle candles ribbon bow wrapping paper card cards grinch scrooge frosty dasher dancer prancer vixen comet cupid donner blitzen jolly merry festive cheer joy peace love family feast turkey ham pudding fruitcake stuffing cranberry chestnut chestnuts roasting sledding skating skates snowshoe scarf mittens gloves boots hat coat igloo icicle icicles frost freeze blizzard snowstorm ice snowy sparkle glitter shimmer wonderland december holiday holidays tradition toys toy doll train teddy teddybear rocking drum drummer partridge pear turtle doves hens geese swans maids ladies lords pipers twelve boxing kwanzaa hanukkah menorah dreidel latke new year midnight countdown fireworks champagne resolution party confetti balloon toast sparkler solstice midwinter krampus nutcracker sugarplum fairy mouse king polar express conductor ticket hotchocolate marshmallow whipped cream cinnamon nutmeg ginger clove spice spiced cider wassail mulled wine brandy fudge toffee caramel chocolate truffle panettone stollen yulelog shortbread snowangel snowfort sleighbells santasack reindeers rooftop rooftops stockingstuffer lump coal naughty nice list wish wishes dream dreams magic magical miracle blessing blessings sleigh ride sled toboggan snowboard skiing lodge cabin cottage hearth ember embers log logs fire flames warm cozy blanket pajamas slippers').split(/\s+/).filter(function (w, i, a) { return w && a.indexOf(w) === i; });
  var ctHSig = '';
  function cthTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), cells = on ? document.querySelectorAll('ul[class*="word"] li[class*="cell"]') : [], lis = on ? document.querySelectorAll('ul[class*="alphabet"] li') : [], b = document.getElementById('th-cth-b'), i;
    if (!on || !cells.length || !lis.length) { if (b) b.remove(); var oo = document.querySelectorAll('[data-th-cth]'); for (i = 0; i < oo.length; i++) { oo[i].style.outline = ''; oo[i].removeAttribute('data-th-cth'); } ctHSig = ''; return; }
    var pat = [], used = [], revealed = {}, wrong = {}, lt;
    for (i = 0; i < cells.length; i++) { lt = (cells[i].textContent || '').trim().toLowerCase().charAt(0); pat.push(lt && /[a-z]/.test(lt) ? lt : '_'); if (pat[i] !== '_') revealed[pat[i]] = 1; }
    for (i = 0; i < lis.length; i++) { lt = (lis[i].textContent || '').trim().toLowerCase().charAt(0); if (lt && (lis[i].className || '').trim()) { used.push(lt); if (!revealed[lt]) wrong[lt] = 1; } }
    var sig = pat.join('') + '|' + used.join(''); if (sig === ctHSig && b) return; ctHSig = sig;
    var fil = function (w) {
      if (w.length !== pat.length) return false; var k;
      for (k = 0; k < w.length; k++) { if (pat[k] !== '_') { if (w[k] !== pat[k]) return false; } else if (revealed[w[k]] || wrong[w[k]]) return false; }
      return true;
    }, cand = CTH_WORDS.filter(fil), fromDict = false, score = {}, best = '';
    if (!cand.length && typeof WF_DICT === 'string') { cand = WF_DICT.split(' ').filter(fil); fromDict = true; }
    var pool = cand.length ? cand : [], unused = 'etaoinshrdlucmfwygpbvkxjqz'.split('').filter(function (c) { return used.indexOf(c) < 0; });
    pool.forEach(function (w) { var seen = {}; w.split('').forEach(function (c, k) { if (pat[k] === '_' && !seen[c] && used.indexOf(c) < 0) { seen[c] = 1; score[c] = (score[c] || 0) + 1; } }); });
    var ranked = cand.length ? Object.keys(score).sort(function (a, c) { return score[c] - score[a]; }) : unused;
    best = ranked[0] || '';
    for (i = 0; i < lis.length; i++) { lt = (lis[i].textContent || '').trim().toLowerCase().charAt(0); if (lt === best) { lis[i].setAttribute('data-th-cth', '1'); lis[i].style.outline = '3px solid #22c55e'; } else if (lis[i].getAttribute('data-th-cth')) { lis[i].style.outline = ''; lis[i].removeAttribute('data-th-cth'); } }
    if (!b) { b = document.createElement('div'); b.id = 'th-cth-b'; b.style.cssText = 'position:fixed;top:70px;left:8px;z-index:100001;max-width:230px;background:#1f2937;border:1px solid #22c55e;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:12px/1.4 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)'; document.body.appendChild(b); }
    b.innerHTML = '<div style="color:#86efac;font-weight:bold;margin-bottom:3px">Hangman</div><div style="font:bold 15px monospace;letter-spacing:2px">' + pat.join(' ').toUpperCase() + '</div>' +
      '<div style="margin-top:4px">' + T('Öneri', 'Suggestion') + ': <b style="color:#fde68a;font-size:16px">' + (best ? best.toUpperCase() : '-') + '</b></div>' +
      '<div style="margin-top:4px;color:#9ca3af">' + (cand.length ? T('Olası kelimeler', 'Possible words') + (fromDict ? ' [' + T('genel sözlük', 'general dictionary') + ']' : '') + ' (' + cand.length + '): ' + cand.slice(0, 8).join(', ') : T('Kelime listemde yok, harf sıklığına göre öneriyorum.', 'Not in my word list, suggesting by letter frequency.')) + '</div>';
  }
  setInterval(cthTick, 500);
  /* Garland Assemble: find a path between the two entrances and show how many clicks each tile needs (you click yourself) */
  var ctgDir = 1;
  function ctgRot(el) { var m = /rotate[Z]?\((-?[\d.]+)deg\)/i.exec((el && el.style && el.style.transform) || ''); return m ? ((Math.round(Number(m[1]) / 90) % 4) + 4) % 4 : 0; }
  function ctgSolve(g, ent) {
    var R = g.length, C = g[0].length, q = [], seen = {}, par = {}, e1 = ent[0], e2 = ent[1], head = 0, k, out, cur, t;
    function ok(t, a, b) { if (a === b) return false; if (t === 'cross') return true; if (t === 'straight') return (a + 2) % 4 === b; return (a + 2) % 4 !== b; }
    var DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
    k = e1.r + ',' + e1.c + ',' + e1.d; q.push({ r: e1.r, c: e1.c, i: e1.d }); seen[k] = 1; par[k] = null;
    while (head < q.length) {
      cur = q[head++]; t = g[cur.r][cur.c].t;
      if (cur.r === e2.r && cur.c === e2.c && ok(t, cur.i, e2.d)) { var path = [{ r: cur.r, c: cur.c, i: cur.i, o: e2.d }], pk = cur.r + ',' + cur.c + ',' + cur.i; while (par[pk]) { var pp = par[pk]; path.unshift({ r: pp.r, c: pp.c, i: pp.i, o: pp.o }); pk = pp.r + ',' + pp.c + ',' + pp.i; } return path; }
      for (out = 0; out < 4; out++) {
        if (!ok(t, cur.i, out)) continue;
        var nr = cur.r + DR[out], nc = cur.c + DC[out]; if (nr < 0 || nc < 0 || nr >= R || nc >= C || !g[nr][nc]) continue;
        var ni = (out + 2) % 4, nk = nr + ',' + nc + ',' + ni; if (seen[nk]) continue; seen[nk] = 1; par[nk] = { r: cur.r, c: cur.c, i: cur.i, o: out }; q.push({ r: nr, c: nc, i: ni });
      }
    }
    return null;
  }
  function ctgTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), rows = on ? document.querySelectorAll('[class*="fixedSizeBoard"] [class*="tileRow"]') : [], b = document.getElementById('th-ctg-b'), i, j;
    if (!on || !rows.length) { if (b) b.remove(); var ol = document.querySelectorAll('.th-ctg-l'); for (i = 0; i < ol.length; i++) ol[i].remove(); return; }
    var g = [], ent = [], tiles = [];
    for (i = 0; i < rows.length; i++) {
      g[i] = []; tiles[i] = []; var cs = rows[i].children;
      for (j = 0; j < cs.length; j++) {
        var el = cs[j], imgs = el.querySelectorAll('img'), main = null, en = null, x;
        for (x = 0; x < imgs.length; x++) { var sr = imgs[x].getAttribute('src') || ''; if (/entrance/i.test(sr)) en = imgs[x]; else main = imgs[x]; }
        tiles[i][j] = el;
        if (!main) { g[i][j] = null; continue; }
        var sm = main.getAttribute('src') || '', ty = /cross/i.test(sm) ? 'cross' : /straight/i.test(sm) ? 'straight' : 'angle', rt = ctgRot(main), pv = el.getAttribute('data-th-rot');
        if (pv !== null && Number(pv) !== rt) { var dl = ((rt - Number(pv)) % 4 + 4) % 4; if (dl === 1) ctgDir = 1; else if (dl === 3) ctgDir = -1; }
        el.setAttribute('data-th-rot', String(rt));
        g[i][j] = { t: ty, rot: rt };
        if (en) ent.push({ r: i, c: j, d: (3 + ctgRot(en)) % 4 });
      }
    }
    var txt = '', path = null, need = {}, total = 0;
    if (ent.length === 2) { path = ctgSolve(g, ent); if (!path) txt = T('Yol bulunamadı.', 'No path found.'); }
    else txt = T('Giriş sayısı: ', 'Entrances: ') + ent.length + ' (' + T('yalnızca 2 giriş destekleniyor', 'only 2 are supported') + ')';
    if (path) path.forEach(function (p) {
      var t = g[p.r][p.c].t, cur = g[p.r][p.c].rot, ok = [], n;
      if (t === 'cross') ok = [cur]; else if (t === 'straight') { ok = ((p.i % 2) === 1) ? [0, 2] : [1, 3]; } else { var r0 = (p.o === (p.i + 1) % 4) ? p.i : p.o; ok = [r0]; }
      if (t === 'angle' && p.o !== (p.i + 1) % 4 && p.i !== (p.o + 1) % 4) ok = [];
      var best = 9; ok.forEach(function (a) { var d = (((a - cur) * ctgDir) % 4 + 4) % 4; if (d < best) best = d; }); if (best === 9) best = 0;
      need[p.r + ',' + p.c] = best; total += best;
    });
    var old = document.querySelectorAll('.th-ctg-l'); for (i = 0; i < old.length; i++) old[i].remove();
    if (path) path.forEach(function (p) {
      var el = tiles[p.r][p.c], n = need[p.r + ',' + p.c], l = document.createElement('span'); l.className = 'th-ctg-l';
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      l.textContent = n ? '\u21BB' + n : '\u2714'; l.style.cssText = 'position:absolute;left:4px;top:4px;z-index:50;padding:0 6px;border-radius:5px;font:bold 15px/1.5 Arial,sans-serif;pointer-events:none;color:#fff;background:' + (n ? '#ef4444' : '#22c55e');
      el.appendChild(l);
    });
    if (path) txt = T('Yol: ', 'Path: ') + path.length + ' ' + T('kare', 'tiles') + ' · ' + T('toplam tıklama: ', 'clicks needed: ') + total;
    if (!b) { b = document.createElement('div'); b.id = 'th-ctg-b'; b.style.cssText = 'position:fixed;top:70px;left:8px;z-index:100001;max-width:240px;background:#1f2937;border:1px solid #22c55e;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:12px/1.4 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)'; document.body.appendChild(b); }
    var h = '<div style="color:#86efac;font-weight:bold;margin-bottom:3px">Garland Assemble</div><div>' + txt + '</div><div style="margin-top:4px;color:#9ca3af">' + T('Kırmızı ↻N: o kareye N kez tıkla. Yeşil ✔: tamam.', 'Red ↻N: click that tile N times. Green ✔: done.') + '</div>';
    if (b.innerHTML !== h) b.innerHTML = h;
  }
  setInterval(ctgTick, 500);
  /* Santa Claws: the cats are the targets. Images are matched by fingerprint, unknown ones are flagged so they can be added */
  var CCL_DB = { '152c5024': 0, 'd20291ca': 0, '41b5b80e': 1, '54196c68': 0, 'a1e53a89': 0, '9c02870b': 1, '164b6384': 1, '8fcd4aae': 0, 'e6b29901': 0 }, cclUnk = {};
  function cclHash(t) { var h = 0x811c9dc5, i; for (i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; } return ('00000000' + h.toString(16)).slice(-8); }
  function cclTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), msg = on ? document.querySelector('[class*="ctMiniGameWrapper"] [class*="messageHeading"]') : null, b = document.getElementById('th-ccl-b'), i;
    var cells = msg && /claws/i.test(msg.textContent || '') ? document.querySelectorAll('[class*="ctMiniGameWrapper"] ul[class*="board"] li[class*="cell"]') : [];
    if (!cells.length) { if (b) b.remove(); return; }
    var cats = 0, unk = 0; cclUnk = {};
    for (i = 0; i < cells.length; i++) {
      var im = cells[i].querySelector('img'), src = im ? (im.getAttribute('src') || '') : '', h = src ? cclHash(src) : '', v = CCL_DB[h], st = v === 1 ? 'cat' : v === 0 ? 'no' : 'unk', lb = cells[i].querySelector('.th-ccl-l');
      if (cells[i].getAttribute('data-th-ccl') === st + h && (lb || st === 'no')) { if (st === 'cat') cats++; else if (st === 'unk') { unk++; cclUnk[h] = src; } continue; }
      cells[i].setAttribute('data-th-ccl', st + h); if (lb) lb.remove();
      cells[i].style.position = 'relative'; cells[i].style.outline = st === 'cat' ? '4px solid #22c55e' : st === 'unk' ? '4px dashed #f59e0b' : ''; cells[i].style.opacity = st === 'no' ? '0.4' : '';
      if (st !== 'no') { var l = document.createElement('span'); l.className = 'th-ccl-l'; l.textContent = st === 'cat' ? '\uD83D\uDC31 ' + T('KEDİ', 'CAT') : '?'; l.style.cssText = 'position:absolute;left:4px;top:4px;z-index:5;padding:0 6px;border-radius:5px;font:bold 14px/1.5 Arial,sans-serif;pointer-events:none;color:#fff;background:' + (st === 'cat' ? '#16a34a' : '#d97706'); cells[i].appendChild(l); }
      if (st === 'cat') cats++; else if (st === 'unk') { unk++; cclUnk[h] = src; }
    }
    if (!b) { b = document.createElement('div'); b.id = 'th-ccl-b'; b.style.cssText = 'position:fixed;top:70px;left:8px;z-index:100001;max-width:240px;background:#1f2937;border:1px solid #22c55e;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:12px/1.4 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)'; document.body.appendChild(b); }
    var hh = '<div style="color:#86efac;font-weight:bold;margin-bottom:3px">Santa Claws</div><div>' + T('Kedi: ', 'Cats: ') + '<b>' + cats + '</b>' + (unk ? ' · ' + T('Bilinmeyen: ', 'Unknown: ') + '<b style="color:#fbbf24">' + unk + '</b>' : '') + '</div>' +
      (unk ? '<div style="margin-top:4px;color:#9ca3af">' + T('Turuncu "?" resimleri tanımıyorum. Kopyalayıp bana gönder, listeye ekleyeyim.', 'I do not know the orange "?" pictures. Copy them and send them to me so I can add them.') + '</div><button type="button" id="th-ccl-cp" style="margin-top:4px;width:100%;cursor:pointer;background:#374151;color:#f9fafb;border:1px solid #4b5563;border-radius:5px;padding:4px">' + T('Bilinmeyenleri kopyala', 'Copy unknown pictures') + '</button>' : '');
    if (b.getAttribute('data-h') !== hh) { b.setAttribute('data-h', hh); b.innerHTML = hh; var bt = b.querySelector('#th-ccl-cp'); if (bt) bt.addEventListener('click', function () { try { GM_setClipboard(JSON.stringify(cclUnk)); } catch (e) {} this.textContent = T('Kopyalandı', 'Copied'); }); }
  }
  setInterval(cclTick, 400);
  /* Combination Chest: the game flags every wrong wheel, so remember them and suggest only untried digits (you set the wheels yourself) */
  function cccTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), box = on ? document.querySelector('[class*="combination___"]') : null, b = document.getElementById('th-ccc-b');
    if (!box) { if (b) b.remove(); return; }
    var nbs = box.querySelectorAll('[class*="number-block"]'), msg = document.querySelector('[class*="game-actions"] [class*="message"]'), mm = msg ? /(\d+)\s*attempt/i.exec(msg.textContent || '') : null, rem = mm ? Number(mm[1]) : -1, i;
    if (nbs.length !== 3) return;
    var hist = gmGet('cc-hist', null); if (!hist || typeof hist !== 'object' || !Array.isArray(hist.att)) hist = { att: [], rem: -1 };
    if (rem > hist.rem && hist.rem >= 0) hist = { att: [], rem: rem };
    var d = [], w = [], anyW = false;
    for (i = 0; i < 3; i++) {
      var sw = nbs[i].querySelector('[class*="swiper-wrapper"]'), ty = sw ? /translate3d\(\s*[-\d.]+px,\s*(-?[\d.]+)px/.exec(sw.style.transform || '') : null, ov = nbs[i].querySelector('[class*="overlay"]');
      d.push(ty ? Math.round(Math.abs(Number(ty[1])) / 33) : 0); var wr = !!(ov && /wrong/i.test(ov.className)); w.push(wr ? 1 : 0); if (wr) anyW = true;
    }
    /* record only when the attempts counter drops (a fresh result), not when you turn a wheel and its red flag clears */
    if (anyW && rem >= 0 && (rem < hist.rem || (hist.rem < 0 && !hist.att.length)) && d.every(function (x) { return x >= 1 && x <= 9; })) hist.att.push({ d: d, w: w });
    hist.rem = rem >= 0 ? rem : hist.rem; gmSet('cc-hist', hist);
    var known = [0, 0, 0], tried = [{}, {}, {}], p;
    hist.att.forEach(function (a) { for (p = 0; p < 3; p++) { if (a.w[p]) tried[p][a.d[p]] = 1; else known[p] = a.d[p]; } });
    var sug = [], i2; for (p = 0; p < 3; p++) { if (known[p]) { sug.push(known[p]); continue; } var dg = 0; for (i2 = 1; i2 <= 9; i2++) { if (!tried[p][i2]) { dg = i2; break; } } sug.push(dg || '?'); }
    var left = [0, 1, 2].map(function (q) { if (known[q]) return '\u2714'; var c = 0, z; for (z = 1; z <= 9; z++) if (!tried[q][z]) c++; return c; });
    if (!b) { b = document.createElement('div'); b.id = 'th-ccc-b'; b.style.cssText = 'position:fixed;top:70px;left:8px;z-index:100001;max-width:240px;background:#1f2937;border:1px solid #22c55e;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:12px/1.4 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)'; document.body.appendChild(b); }
    var h = '<div style="color:#86efac;font-weight:bold;margin-bottom:3px">Combination Chest</div>' +
      (hist.att.length ? hist.att.map(function (a) { return '<div style="font-family:monospace">' + a.d.map(function (x, k) { return a.w[k] ? '<span style="color:#f87171">' + x + '\u2717</span>' : '<span style="color:#86efac">' + x + '\u2714</span>'; }).join(' ') + '</div>'; }).join('') : '<div style="color:#9ca3af">' + T('Henüz deneme yok.', 'No attempts yet.') + '</div>') +
      '<div style="margin-top:5px">' + T('Sıradaki öneri', 'Next suggestion') + ': <b style="color:#fde68a;font-size:16px;font-family:monospace">' + sug.join(' - ') + '</b></div>' +
      '<div style="margin-top:3px;color:#9ca3af">' + T('Kalan olasılık (haneye göre)', 'Digits left per position') + ': ' + left.join(' / ') + (rem >= 0 ? ' · ' + T('hak', 'attempts') + ': ' + rem : '') + '</div>';
    if (b.innerHTML !== h) b.innerHTML = h;
  }
  setInterval(cccTick, 400);
  /* Word Fixer helper: lists real words that can be made from the scrambled letters (you drag the letters yourself) */
  var WF_DICT = "the and that for you with was this are have not from but your all his they one can will just like about what out when has more who were their had there which her time get would been she people new how some them also now other our its than only good into him first after two see know think over make then any could want these back well because way said where very much most should even may really need here years year work right did too day being going why off before take still made never many got those world say life great down through while last such best man love use something look long home used same every both three state part come between around find better always since old little high help things own does another under thing game during school place house give next again without each show must found end against team sure feel big put please might keep family ever money someone second free number left away until play night name lot days city real let few doing company thought set having different called however done women top public looking group government god getting week times system start care business today person nothing case anything already yet told read point making live full everything enough change tell support once mean hard four bad water stop states seen power music including white took small national men head call believe based yes went try though side job far came service says run party order line less later actually thank shit season open country using united trying general everyone children whole war together makes law following black area working story president per maybe kind five face car within news means least important hope health games course young video thanks post local friends early book able talk social others ago single often mind level hand half guys given fact court true south problem pay office hours guy food death control coming body become wrong win university taking started several room research lost large known history fuck almost remember pretty matter john girl else anyone along york yeah understand saying probably playing nice needs hit friend bit air wanted possible past looks idea comes close class woman wait series question move months members human happy due cause watch special saw north leave late data community ask taken stay short police morning million low light future fucking either whether turn third soon report red reason rather deal buy age yourself services myself minutes heart further form check among players phone media major living fun fire child asked although act works west talking six quite political plan non near market gonna easy building behind art street son sometimes ready list kids front former final education available according type program meet heard experience example current college bring word study song process march father chance baby words students self outside month himself gets gave clear action across wants town thinking seems road mother moment main instead held field cut cost board wife term summer space shows running results rest price points played issue hear force fine fight energy department strong site shot sex project miss land killed goes date beautiful total similar record position period parents include eyes especially account won share security personal perfect military likely lead knew happened film died common club above weeks view test star sense rights return problems private player online issues inside industry hold happen english dead couple county center wish training takes sorry result present needed middle member hour higher event companies break society policy learn king interest guess gone gold girls finally design boy answer worth worked tried themselves sent role received press park original movie medical longer hot hands east church certain brought bank average alone added value usually source sound questions provide meeting ground giving exactly director cool books bill became areas whatever tax stuff stand save round reading rate production official lives follow evidence trust step size picture model match management league green felt feeling federal fast fall eat drive countries blue amount various upon trade science review range paid page mom key hey groups forward changes central vote style send quality property natural lower looked led james hate football cup chief character cannot brother attention title terms stage serious related oil november lord language itself involved hell economic dog complete china blood august amazing written website turned technology situation release poor perhaps met kill french entire enjoy decision decided damn born attack article add walk union super staff simply simple sign seven seem race pick michael lose legal increase hair foreign financial events election door currently cover council continue considered code choice writing whose voice version systems starting safe published popular parts paper ones modern loss knows hospital figure difficult die daughter daily crazy changed career built began bed ways waiting towards success sir sea rules practice okay listen internet huge goal forget earth army truth ten table sleep schools risk released pass offer missing mark followed deep created below base access wrote wanna wall visit straight seeing recent products piece percent note minister mine india district dark cases card build box ball write tonight standard specific speak shall rock river response respect places paul pain officer married included growth gives fans culture boys allowed weight watching via track tomorrow student store spent sales required recently provided peace network moving limited funny eye except eight effect create cold charge century album western treatment text station radio pressure potential population plans normal moved island gas expect double difference conference committee chinese capital brown beat anti allow ahead addition travel speed sort section reported region quickly previous particular nearly miles message loved leading kept join individual ice husband focus female despite described cross credit content completely certainly campaign beginning ass welcome tour throughout sale positive link kid jesus feet fair drop contact consider winning unless studies sell quick numbers nature minute leaving jobs forces extra earlier conditions beyond additional absolutely teams sun statement spend sounds sold scene san safety posted photo movement manager levels justice income favorite episode computer clean canada agree wow wide train subject search knowledge includes heavy happens gun expected designed definitely costs continued collection coach calling asking announced ability workers unit stories sister secretary regular product pre plus nobody named material lines letter leader lady judge interested hotel gotta goals global german generally fit fear developed dad claim centre author successful stupid sports seriously rule reach pro physical opinion opening meant majority insurance image hurt growing floor finished features families degree contract brain battle bar anymore annual worst wonder weekend trump stock ship russia reasons none master direction defense dance civil cancer biggest approach active wear telling spring senior secret protect pictures passed operation older multiple learning latest lack impact imagine fighting fan ended effort compared commercial clearly cash beach band awesome yesterday touch thus sweet supposed speaking skin rich resources patients necessary names marriage luck literally increased grand finish easily dream direct details commission color choose calls bought anyway analysis address activities trip sit shown reports records programs professor planning overall notice machine largest grow greater glad gay fish feels facebook driving drink doubt doctor disease directly damage congress closed caught worse winter texas spot smith reality plant parties male laws japan holding highly fully explain effects effective crime cars carry captain basic associated william uses theory teacher sick showing shop rates purpose primary prices peter otherwise nation lots lived killing holy helped eventually equipment comment christian characters challenge caused broken block award agreement advice weather truly trial therefore status ran produced pop politics operations officers nine mission meaning mass hall foot executive economy drug comments coast cell catch camera avoid agency walking stars standing sitting showed seconds queen putting offered murder location located library interview highest heat google freedom flight evening division condition complex coffee claims app activity wonderful whom wearing types tree traffic speech species slow signed serve screen royal ride religious receive reached protection prior powerful placed opened northern mobile losing learned glass finding fell fat exchange eating distance channel broke attempt appear actual accept worry wind twice structure stopped square southern sources songs solution sad runs raised plays partner notes lie keeping investment ideas famous everybody engine demand cities bottom benefits begin appears animals airport agreed wedding views twitter totally tom throw surface starts smart separate score scale remain realize previously photos owner mouth mostly missed mentioned mental lake fresh fourth forced digital critical covered count cent bus brand becomes appeared village target sexual seemed seat rose returned push pull profile paris mid metal louis larger jack hill hearing generation fund feature fashion faith failed estate click budget benefit arms actions acting weird waste supply spread soul silver served selling rise ring projects prime memory leaders gain foundation follows enter employees dude draw becoming basis authority apply animal agent winner window wild users strength stone somebody smaller senate remains provides prison option obviously nations mike method institute healthy happening grade edition chairman artist apparently adult videos trouble till television spirit removed prevent negative movies leaves indeed improve handle greatest firm extremely dangerous correct continues cast camp bet bag arrived wood van thinks tells standards shut shooting require proud progress produce nor materials mary marketing los joe items influence impossible herself helping gift function fifth eastern dollars dinner decide customers cat aware apart advantage units tough thousands software skills setting rare prove possibly patient onto neither lucky length leadership labor journal housing host garden efforts drugs dogs dear copy concept completed classes carried bridge birth background wake volume vehicle turns stick request owned net map managed magic liked knowing horse fellow easier dress connection changing cards boss bitch birthday balance apple alive youth yours weapons violence variety unique treat thoughts technical surprise suggest slightly roll raise presented paying operating images guide frank fly fix file farm existing ends driver develop cultural criminal corner concerned cells buying busy billion believed beauty aid wine web teachers strategy stated somewhere sites religion reference prepared parliament ordered offers models martin magazine mad lovely iron injury henry helps funds forever excited evil edge dry discovered breaking bigger appreciate victory tea taste stress steps sport solid sides shoot reduce reaction presence port orders nuclear mountain mention medicine likes lies lee jones joined issued honest guard forms figures exist excellent dropped democratic core closer blog bay audience arm accounts zone windows willing watched valley useful upper transfer toward teaching sky shape session regional quarter providing proper prince plenty plane pieces picked pair matters massive mail links kick johnson introduced initial ill houses hello harry fuel flat festival failure facts entirely entered emergency electric decisions clothes classic citizens assistant afternoon warm vice turning treated tired terrible supporting steel spending signs remove rain purchase proposed promise policies plants path options museum mix joint industrial hundred governor flying feelings fantastic duty drinking discussion climate cheap capacity bringing boat bear awards articles anywhere advanced accident wins suit soldiers republican proof profit powers ocean moon limit labour intended forest fixed filled ensure enemy elements dick dating crowd crew command border beer arts afraid younger yellow writer user update trees tech survey supreme suddenly sets ray planned originally noted native minimum listed launch jump honor honestly homes historical grew expensive domestic debt creating chair buildings brothers bodies ben behavior banks attorney appearance transport taught surprised supported suggested sugar stuck soft shopping shared selected restaurant planet performed officials methods loan joke increasing illegal hero girlfriend formed flow express exercise ending email download contains connected combined charges attacks ancient williams walked values tests testing teach squad smoke shoes scientific schedule saved route requires relations regarding pulled pool platform mistake measures lying legs lawyer keeps hoping heads grown grant golden feed factor era entry drama device confirmed boston artists applied appeal allows affairs adding accepted weak sub studio strike streets storm snow sharing sector relatively recorded perform payment pack milk max lunch loves listening liberal letters leg laugh jersey internal interests holiday hole guns fox falling facilities everywhere emotional elections discuss developing concern candidate businesses angry abuse urban twenty taxes task split revealed quiet properties posts owners numerous measure maintain leads kitchen journey identity hits focused finance fake equal cute cook confidence committed chapter chain apartment advance actor votes truck troops tony thousand talent strange smile secure sat sam revenue residents reduced pure properly phase mixed millions lights lay ladies friendly flowers films fill fault faster factors extended escape documents determined debate corporate conflict claimed arrested argument approved aircraft affected acts zero worried whenever vision trading surgery stores stadium slowly shots shirt scored remaining positions passing obvious novel noticed neck mode ministry meat launched inspired incredible identified funding forgot fired false falls examples elected dying display determine coverage context collected chicken causes bowl bob blame bird besides basically wave walls voting voted virginia vehicles usual typically tiny theme talked suicide struggle stream signal serving selection remained pages ourselves orange opposite moments minor mayor literature kingdom jail giant estimated editor delivered crisis cream charged champion begins allowing wing upset unable ticket talks stands spoke solo sending seek relevant referred recommend perfectly papers medium markets laughing largely improved hundreds humans guilty granted finds familiar fail essential drunk draft destroyed desire cutting customer chosen carrying capable brings bright breakfast assembly alcohol wales tickets threat territory switch statistics shares scared salt row returns reserve republic painting offering newspaper maximum mainly info holds hang goods fields facility extreme don directed dealing cycle creative bomb birds answers wars warning universe typical tools spain singing sees saving rural resolution register receiving reasonable realized prize pacific nick moves motion mile matches kinda instance gender fucked folks faces explained enjoyed empty dreams dollar devices deserve delivery deals danger cry controlled concerns careful boyfriend bond blow bell assistance aside armed appointed affect adults understood trained tips teeth sentence senator seeking scenes reviews represent replace rent recovery random plot load kiss heaven guest frame flag favor drawing definition dedicated decades conducted brazil branch attitude admit yard weekly unlike ultimately tight tend tank storage stood shift scheme programme prefer pleasure personally permanent parent opposition occurred normally navy mess lane item index harder fruit favourite diet detail chemical cheese chat category bunch bottle assume afford achieve accurate academy academic victims victim turkey tournament tool suppose sleeping severe rooms revolution promote premier pregnant personnel performing pattern partners object mining latter laid importance identify hopefully grace golf frequently expert excuse exclusive employment drivers describe depression depending defined crying crown creation counter consumer combat candidates button basketball assets anybody writers updated tip surely stronger staying somewhat ships shame roof roads rice retail resistance replaced relief prepare practices plate panel origin noise nearby matt mate manner joy interior headed factory expression existence error electronic earned doctors dirty deputy depth deliver declared crash concert circle chose catholic carbon brilliant ban attend arrest amazon agents worldwide widely wet weapon soviet sing sight reporting refused quit print michigan messages manage linked incident hide heavily expansion exciting empire dumb driven doors democrats degrees dates constant client checked calm cable bible bathroom baseball agencies absolute wondering unknown ultimate tries suffering stayed somehow solar secondary seats sample retirement respond regions reform raw puts protein princess pounds portion peak officially motor marine manchester loud letting invited hong hidden height hat hardly haha fees drawn depends deaths contest constantly closely causing cake burn broad bike attractive ages witness therapy theatre tall survive suffered steam smoking singer shipping seasons rising regularly registered recognized recognize principal pink pilot paint license joseph immediate grab fantasy external expressed experts engaged destroy decade debut conduct chest brief breath blind bills battery balls attacked attached yards wise wealth valuable trend tie techniques swear suspect statements semi recording quote purposes protected plastic organized opposed objects nose musical lock loans lets kinds jordan injured fee fed exposed exact entitled detailed democracy defence defeat dan covers comparison commander comedy clubs clinical childhood chances cap campus aim adopted wheel visual visited tradition tower stations sons solutions shower shoulder scientists roman rid reply racing porn permission operate mountains monthly miller memories marked lift islands inner hanging greek graduate gang functions founded ford fingers fairly facing equivalent engineer employee eggs document dancing convention contain champions burning bread attempts aspects approval aged wanting visitors vast universal topic tone suggests studied speaker sought smell settlement rough riding returning repeat promised pride philosophy obtained monster marks jury junior initially inch hunt historic highway gallery gained fought formation filed faced extensive eric criticism colour coal chocolate challenges celebrate cabinet bush barely authors admitted achieved trick tested temporary symptoms supplies structures stable soccer sharp sessions rush resulting rescue represents relative regardless rape proved primarily practical pocket percentage payments pants offices naturally meetings meanwhile meal lewis involving ignore heading guitar grey finger exists earn continuing consistent auto tied thin technique tears strongly situations shortly rolling reputation purchased province proposal parking occur nights mount mirror membership managers loving limits lesson killer joining jews impressive household healthcare harm gotten gate gap format fishing extent everyday divided defend confused clothing circuit chart chamber bullshit bone audio attended wash voters violent transition tons threw thick supporters superior soldier silence shock server sensitive ridiculous reaching railway qualified processing processes poverty pointed package offensive moral machines loose locations increases hitting hip hills gear founder files extension establish elsewhere element egg drew courts courses contrast colors colorado cloud closing choices cats carefully breaks bound belief bedroom awful atmosphere assessment argue adventure accused woods waters unusual uncle trail tracks temple suffer spoken silent select scheduled refer rating protest producing phones pet penalty passes palace olympics networks mystery mistakes minds math mac luke losses jeff innocent informed hungry horses gross gray fort formula formal flash finals featuring encourage duke discussed discovery directors curious covering cooking contained compare clients charity castle bonus bars babies anxiety angel alongside alan actress acid wings wage visiting victoria thread tape tag singles shadow settled savings sand roles retired rank pushing producer procedure pleased picking passion muscle mood mini lieutenant legend kelly jimmy injuries ideal horrible hearts happiness guarantee fiction featured exposure deeply concrete components chase captured bath badly awareness assault asks arrival worker wire winners welfare swimming strategic stages speaks sisters scores romantic reveal rear raising pushed plain pizza pitch persons output opens naked locked label horror helpful gym grounds farmers episodes ear drinks desk denied custom crimes copies containing confident commitment clock checking charlie boring blocks believes beating bags avenue whoever walker virus vegas ugly trash supports suck studying struck stomach solve soil skill sexy references rarely racist principles prayer ordinary odd newly nervous morgan maps languages lab kit judges jane industries hunting hockey handed guests ghost flower explains expecting entering enjoying employed electrical efficient economics dressed diamond designer cuts cops comic ceremony centers capture belt behalf attempted assist anger android alright afterwards whereas vol ups trans titles tho telephone stolen steal saint root repair remote readers rail promotion priority presents patterns opinions mum minority memorial lowest lately knife kings illness hired foods evolution engineers dutch dust dramatic dragon dies demands deck crack cousin controls comfort colonel bureau boost banned aspect amounts vacation thrown throwing sudden string stops spiritual smooth signing sheet sake rugby recall printed pray pot poetry ownership organic obtain nurse nowhere nah marry managing layer landing installed insane hopes hop hire gods forth forgotten enemies elite downtown desert describes delay decline decent dean crystal crap convinced contracts confirm conclusion cares butter buried buddy bro bid annoying alliance alexander actors acquired abandoned yep visible towns subsequent silly shell serves sciences roger resource refuse reflect reduction posting physics pan observed narrow narrative mortgage medal makeup liquid lifetime lawyers keys intense idiot handling friendship fitness figured fallen equally entrance discover disaster damaged critics cricket consumers consists compete cleaning citizen bye broadcast bother bench assumed associate assigned abroad whilst vital valid thirty suitable sucks subjects styles spin sixth shaped rocks resident regulation rapid races possession pope pen passenger pace oxford occasion mill maintained lists lessons kicked journalist jay incredibly hence grass gifts forum firms findings females experiment enterprise efficiency designs defensive connect commonly channels bishop berlin belong arrive angle amendment adds waves ward tongue sword survival summary spell sin settle seed scary routine reverse resulted resort remind rejected regret ratio publishing prisoners patrick monitor merely log legacy lands introduce improving immigrants hunter hook honour honey genuine funeral fraud exhibition emotions currency creek cop commerce collect christians bands anna alleged writes tube threatened surrounded strip sections searching script scoring salary roughly residence regard reducing profits procedures privacy objective meets logic landscape juice jean interviews initiative heritage glory gene gaming frequency fate engage ears drove doc divorce diseases daddy consent coat cents behaviour begun automatic asleep argued wolf wishes voices virgin versions twelve ties theater terrorist tennis tear stretch sequence sept screaming rob risks reporter rep removal referring ranked pulling preferred poll painted outcome ought operated movements masters lyrics luxury lips leather knock josh johnny input indicate inches impression holes heroes grateful gorgeous fancy expand exit exception epic engines dozen discount crossed cotton corruption concluded chemistry carter cant breast banking awarded apps ann ambassador veterans upcoming twin texts tail swing sum shops samples roots reveals reader rapidly rally punishment producers principle passengers occurs monitoring ministers maria liberty kills involves investors instant indicated impressed glasses genetic generated flood fame extend ease deserves deny delicious couples contribute cameras bull boxes blues bears athletes ate asshole absence wooden wildlife uniform trap teen struggling stats spots shore shake satellite robin rings reward requested remembered radical proven prominent priest pretend preparing premium pregnancy precious periods parks mechanical knee jokes intention infection hospitals guidance greatly genius gen foster fleet expenses ethnic elementary drops dropping difficulty density defending crossing computers commit column claiming brave boots boom billy arguments arena alert wounded walks virtual versus trials trends trailer tissue suspended survived sufficient submitted romance rick releases railroad purple punch pound painful operator ongoing occupied nursing murdered mothers manual listing jacket invest innovation humanity hiding guards frozen fighter feedback faculty eve encouraged duties diversity desperate del cure courage component complaint communist centuries brands bones blast bang apparent answered aggressive ads viewed updates unlikely triple treaty toilet terminal symbol stones steady stability slave secrets sec sean ruin rocket relation psychology praise piano packed oscar mouse midnight mask literary laboratory jazz grave giants footage fewer favour explore engagement edited dynamic domain districts disorder define database dare concerning chip checks categories burned boards blocked bite biological attracted attending arsenal arranged amongst wisdom warriors visits toy touched tiger throat talented summit stem slide similarly shield separated seal sauce ruled rounds rivers regime rated racial protecting physically phrase petition partly nuts invite hurts hardware graham goodbye gates fortune finishing failing estimates equity enable edit devil deeper darkness craft collective cape calendar bow bat agenda affair worthy worship wore witnesses volunteers ton timing targets tale tables succeed strategies stopping sole sacrifice ruling responses remarkable rely reliable relax regarded recover polish overseas mall loop lighting lifestyle jet integrated guaranteed furniture funded franchise framework fool followers fifty existed execution estimate eligible educated drag distinct disabled dialogue derived default dated colleagues coaching clay cited celebrity carrier candy beef beast awkward attacking alien accounting volunteer tourism threats tap surprising submit stranger stocks specialist spare spaces slip signals seeds satisfied revenge requests replied repeated pump publicly promoting printing prevention pin peaceful odds nazi mature logo las knight judgment involve intent hoped highlights gulf greece grades globe galaxy filter feeding expanded equipped dual drives dependent daughters crucial creates counts con butt breathing bloody bass alarm acted wherever weed vessel utility tune treating traveling trains topics tanks stunning stroke sized shocked radiation quest pit passage parallel overcome opera murray moderate mechanism mars margin ignored huh hilarious gathered gardens frequent fits firing executed editing earnings dispute dawn credits counting corps copper composed churches chaos bonds auction attempting allies acceptable yea worn warren waited virtually venture terror ted stays spectrum segment scope ruined rip responded removing refugees realise pursue peoples pays panic oral offense occasions nope mutual mounted menu mainstream lover jerry instrument homeless guardian fiscal federation fails exam equality encounter cooper convince conspiracy concepts coins coaches clip classified classical choosing breathe borders bold barry backed autumn announce anime angels addressed wheels wells wages venue vary trigger tribute tracking toys suits suggesting strikes spider sooner signature shelter seventh screw rude refers recovered reads ratings racism quotes promises powered powder poem pissed pipe oxygen outer newspapers mercy measured lonely loaded lion khan jumped inspector inquiry hosted handled guidelines gathering garage gains forgive focusing errors enormous employers emperor designated danny colleges brick boundaries boats beliefs arguing approaches alpha aimed aids wound wider warrant upgrade unions tunnel treasury toxic terry terrorism suspension supplied steven spy springs speakers shoe securities sacred robot relate reactions pussy popularity picks pat oldest noble neutral nelson neighbors naval municipal modified marshall mama lazy laura laughed landed knocked jealous isolated indicates habit gather functional formerly fastest export emails divine diverse dirt deposit democrat counties copyright conversion celebrated carl burns bullet beneath belongs artificial applying albert accuracy abortion worlds usage unexpected ultra trips tasks syndrome suggestion substance strict stealing sponsored snake shed settings serial secured rubber rolls reviewed regulatory recipe reception ranks rangers quarters pub pole photograph parker palm outdoor opponents maker legendary laptop jumping invasion instantly hosts hiring healing graphic explaining expense essay emma earning dominant disgusting discussing discipline directions describing complaints complain cock coalition civilian chef charter certified casual carries burden brush blessed baker backing assuming asset applies actively woke winds viewers useless unity ugh twist touching theories tension targeted sue streaming socialist slight shorter shirts safely reserves reminds productive portrait pleasant plates perry permit pension outfit oliver nasty motivation mills magical longest loads lightning legitimate leaf integrity hotels holidays handsome generate folk fluid fever explosion employer eagles dig developers departure delete custody cruise completion competing climb cheaper charlotte cancelled canal briefly bobby biology bin beats bearing batman appeals amateur affordable wealthy vulnerable veteran swiss swim stole souls sorts snap slavery skip sink scientist rolled repeatedly relating quoted poet playoffs phoenix owns orleans nonsense nail meters males listened lied legally ken imperial identical hung hood holder highlight habits gravity gradually franklin forming forcing flights fighters fence farming excess evaluation egyptian duck dish disability detective declined criteria creatures creator correctly converted continuous closest clinic clever chips campaigns branches blown bitter beaten backup arc aims advocate abilities yoga wright wrap wondered wireless websites volumes villa vessels trusted trucks transit tourist terrorists striking stepped solely resist relatives regards radar punk protests proposals privilege prisoner precisely pollution pointing pic patience patch paintings opponent occupation missions mentally marijuana loyal laser kidding influenced implement hated germans generous forty flip flesh eighth dose dismissed diagnosis developer depend delayed dealt cultures convicted cleared chronic cheating cave catching caring bug bronze bored blowing beta attract widespread weakness wasted turner trapped trace tobacco themes taxi sustained spreading spotted slaves situated sheep scenario sandy routes restricted respective receives ranking ranging ram raid qualify produces preserve poster platforms pie partially overnight operators nightmare nerve meals mar lit invested insight humor graphics filming filling fights excitement ethics emphasis emotion emerging distant destiny deemed dealer customs cried corn confusion commentary colored coin coastal census cargo camps bulk bucks bottles boot blade beside beings bacteria anytime albums alaska airlines adopt warned vintage victor verse tropical suite structural stressed stored spray soap slept sizes sits shoulders sadly runner rival rifle restore reserved pupils proceed portland physician perception patent oak nominated mixture mines metro liver lions lap knees heating grows grid grain gospel garbage floating examine escaped endless earl dominated displayed devoted deleted craig costume contents conscious compound collecting collapse cole codes clue chill cherry ceiling carpet cancel bits bias battles bases basement bare balanced assignment animation advisory advised accessible accepting villages unfair underlying tyler tweet trophy treasure testimony tactics substitute shine scandal resolve reminded reflection rat propaganda placing piss partial notion mysterious monsters metres magnetic madison loyalty licensed lens lease layers kent jam jake invented grammar gentle genre fires fears expanding dressing diabetes defeated decrease dam crush couch contrary compliance comics colonial cinema chuck chemicals charging boxing bless beloved beds barrel aviation attendance artistic anonymous adoption adapted acres yield worries warrior vocal travelling tommy tier thou teens sunshine strictly sporting spirits sometime shy sheriff sheets shade scratch saints rocky retain remarks realistic react reaches presidency premiere politician planes pics perceived paradise parade ours moreover marvel marathon manhattan makers liability laying kicking inter infinite indigenous imposed icon hosting hammer gentleman flew exhibit emerged embrace desired decides deadly creature counsel connecting clouds charts casino buyers bubble benjamin aunt ash arriving approached apologize annually affects accidents acceptance wrapped workshop welsh wallet violation vertical vegetables urgent twins tricks translated traded torture timeline tigers tackle swift suspected strain stating stake southeast soup smiling sends screening salad replacing quietly protocol promoted portfolio podcast par morris minded medication lovers lesbian ion inform incidents hates harbor grants finest farmer eliminate elderly earthquake crop criminals costa convenient compromise colours collins classroom cattle casting caps burst bombs blacks believing barrier bacon appearing aka adventures admission zoo wrestling trauma tragedy tours thunder teenage tattoo switched sweat succeeded strangers sticks staring stairs scream rod revised requiring releasing provision plug pile pig pepper peer pearl patrol organ nurses northwest norman nancy muscles motivated missile migration meaningful mason logical libraries lecture lean lakes kyle justify judicial invitation inventory intensity install inspection inflation immune hurry horn heights harsh graduated genes flows fifteen farms duration disorders dining deserved depressed curve cow corrupt conviction contacts commons buffalo blank binding beans beam awake associates addiction accent abstract aboard washing visa valve theft surgeon sterling skilled ski sexually separation sentences seeks sandwich rookie retreat reportedly publisher providers protective prospect profession precise playoff phenomenon permitted owe operates murphy mud miracle mere mechanics mandatory lip liberals lesser keen infected iconic households homework helicopter haven guilt goodness gentlemen gaining flexible fitted financing engaging embassy eaten eagle dozens dishes disc demanding damages courtesy controller consultant comparing companion combine closet circles cheers chancellor cage cabin breach boundary bend arrow applicable alike addresses activists activist acquire accordance zones worrying variable tribe tends strongest streams sri sounded sealed scholars ridge rev resume restored reminder reflected rap pursuit provisions prof preventing pressed predicted prayers pilots oriented occasional linear jungle journalism jewelry ios interface heal ham governing feminist exercises excessive entity eleven electoral easter divide dive demanded delta deer deadline curriculum cruel cookies colony climbing chasing charm brad blocking blew banner authorized athletic agreements adjacent witch wasting warner voter urge thy throne stamp silk sergeant selfish respected reflects rage purchases proportion promising preference potter potato poems pathetic parish pairs overview openly nowadays noon neighbor nearest molecular mixing minimal mild loses locally lasting keyboard investing intentions hybrid hurting humble hmm harmony happily handful grip grandma generic freeze eternal est enabled editorial drum divisions diplomatic dental defender deciding cups cooked convert cognitive closure chains cared canon bankruptcy babe attraction athlete artwork arrives alternate adjusted ace watches washed unlimited traditions titled tales survivors studios southwest shocking shark severely senators seemingly sang rewards resolved rental ralph purely publish provider proteins pour pose poorly polls pine outcomes ore nutrition novels monetary mighty matching lung loading lifted les lemon laughter innovative import hurricane hunger honored holland hardest genuinely fitting fig fatal faithful facial examined draws dragons donations derby cycling consensus conflicts cliff civilians chapters centres cam calculated brutal bridges breakdown booth belly backs assisted array archives ally advantages wont variations vacuum tweeted treatments thoroughly tender teenager suspicious surrender statue smash slot skull setup servant sentenced sells safer roster rogers riot receiver prevented potatoes passionate olive musicians mice meter mentions lighter leak lawsuit lasted jets jeans invisible intend indoor indicating hug heated governance forecast flies flags fixing exports evolved euro entries edges earliest drill disappear disagree diary destroying delivering delighted darling dairy cult consisting colin cigarettes challenged cafe bombing bee anxious advise wives widow wears warehouse viral viewing variation underneath trainer tragic torn tooth toll throws tastes subtle struggles starring solved societies shaw shaking separately rotation repairs rebel realised raped provincial prints pressing presidents presenting predict poison pockets pets penalties pastor particles pale organised obsessed objectives myth micro merit merchant lords lodge lined layout laughs lacking labels inevitable hub grief glorious gently gambling frustrated freak fold focuses fathers fairy fabulous fabric exhausted essays enhanced elephant dynamics duo dump diameter contractor console comparable coke chick cartoon careers butler bud bros broadway bride breeding breed bleeding beneficial basin architect approve agrees advances wounds valued tremendous tops toe testament supporter sunny submission spencer span shorts sectors scare scan saves rises retained responding reign reed recognised rebels rainbow quantum quantity publishers prospects programmes preserved ports petty penny outlook optical obligation notable nomination ninth nicely nest nationwide motorcycle monkey momentum miserable measuring matrix magazines legends kicks intel inn ink imagined hostile horizon hint graduation grabbed fruits freely forests flame excellence ethical emissions drain displays curse cookie continent conducting computing commented chiefs charming capability burger bucket brains blanket bio beard basket avoiding avoided assured assumption assess answering animated altogether allied affecting adjust yup whites unhappy treats traveled tourists tolerance switching streak specified smartphone sierra shout shadows rope ripped rides revenues reforms realm rational queens qualities purchasing pulse proves pronounced priorities pretending presumably password panels packing observe northeast martial lifting laundry intimate intensive instances insisted indication hull heels happier halfway guinea guided grocery fried filmed fiber exploring expertise elder elaborate donated doll detection detected demon demo deficit corners cooling consulting completing compact cigarette chile cheer cheat chambers cemetery blessing batteries ballot bailey assure ashamed ambulance allegedly adorable addressing youngest withdrawal withdraw weekends warming warfare travels tide thesis tent tablet symbols surgical supportive subway static stance stack speeds spam someday slim siblings shooter shook servers savage ruth rhythm retire rats ranges raises rabbit proceeds planets pills penis passport oven murders mobility medieval median majesty lamp knights judging interact influences ignorant hatred hack graph freezing frankly foul fled filing eliminated dresses dot disturbing dip dimensions diesel diagnosed detect designers declare crops cos comeback buzz brass bowling bout booked belonging beg attributed apology alter adequate accomplish yelling workplace witnessed transform trades thermal thee sunset strings strengthen sponsor spite soda smells sketch sins shitty shanghai shallow resigned renewed recreation pricing planted placement pipeline physicians origins opposing nut newest nails meantime logan lineup likewise joking joins jesse invention inspiring induced immigrant ignoring ignorance hart harper gloves freaking floors flavor finale extending enhance editors echo dried drawings donate divorced cum creepy crashed counted cope comply collar clips clearing bust bugs brooks bolt blows blonde backwards ave authentic audit argues anyways airline aging verdict varied vampire trunk tribes tribal tires tin til threshold thereby surviving supplement suited socks shipped servants sentiment semester seized screens schemes remainder reject reasonably rays ranch provinces profitable pork pill peninsula passive paragraph orbit navigation motors modest mob mineral mechanisms marc lobby ladder kidney junk insist impacts hype headline harvest fur fork flames executives essence elevated elect eager differ deployed crushed cowboys container considers cloth chapel cease cannabis calories buyer burnt bristol assists arctic arabic analyst aliens achieving workout width warn voltage utterly transfers towers tire surfaces superman subscribe sticking starter stakes slam shelf ruins ritual rider refuses questioned premises praised possess platinum pending peers paths palmer ordering nerves needing namely mercury mega mansion machinery liar lamb keeper justified isolation instructor insects innings inclusion idiots ideology holders helmet heck gut graduates goat gauge fusion fridge flowing fisher ferry favorites extract equation enthusiasm ego diving dimension dignity dictionary diamonds confusing complexity cleaned chairs carriers carol cannon buses bullets bounce bizarre badge axis audiences arch anchor altered algorithm aesthetic abandon wrist wolves wipe whip wheat voluntary void vitamin visitor urged upside tweets travis timber thumb teenagers tan sympathy struggled stark specially smallest shifts sheer sen seller secretly salmon sail rumors roses reporters relaxed reasoning qualifying pulls prizes privately priests precision pad packages orchestra notably nephew musician messed matched massage loser liquor legit insert hats harassment gov goddess frames formally evaluate enters disk desires den delicate dealers creativity congrats buck broader belonged barriers bail attorneys attitudes apartments aluminum advisor adaptation activated wonders wished vinyl vaccine tits telegraph survivor surveys spurs spelling slice silicon shades screwed puppy punished publicity proving protesters portal pledge pause parameters outlets outlet organs nude noting minus magnitude lottery locals leaked kindness kindly jerk java interim inspire indirect indie holdings geneva flour firmly exams escort ensuring encounters drone dragged donation documented disposal disclosure deposits demons defended decreased dash crude criticized coup cottage contacted clerk civic chin capitol camping borrow betting behave banana arrange admiral acute abused wicked whatsoever weigh violations vector upload uncertain troubles triggered targeting successor straw stevens steep spark sore solving sneak slipped skinny shapes sailing roller rockets robots riders resistant remix refusing recruiting recipes quarterly propose projected prohibited probe praying practicing posters pirates pigs perfection pal outbreak offset negotiate neat mates linux liking launching interstate insult injection initiated infant honesty guides goddamn generating freight founding fossil feat failures facilitate extends expressing expedition evident dock digging denial debts deaf dancer cylinder cracked compounds complained cluster clause centered cathedral brussels bent barn asylum affiliate accurately writings whale wade vienna twisted travelled township touches teammates stepping spinning slower shining shifting shifted sequel sensible segments seasonal scales satisfy sanders rushed ruby rounded regulated refugee referendum reduces recalled prophet prey portions porter pond pity oval organize olds needle moses mistaken medals lawn kitty jin jaw irrelevant intake intact implies hydrogen hazard harbour habitat gig geography gameplay furious freshman expose doctrine dense delays defendant debates dale cyber crowded cord construct compiled compelling colleague cohen cocaine circus cart buttons bump bicycle bean atomic archive ancestors adapt acoustic absent wholesale varying variables tumor tuition thorough thereafter therapist talents tactical sweep suspicion succession steak slap shouting sexuality searched scout scattered sally runners rub robbery revealing resign realizing rankings randomly quebec priced portable poker performs organizing occurring minorities merger memorable manga mandate madness lungs licence lanes kissing infections inclusive incentive hers headache harmful hardcore handy grasp grande geographic frontier fortunate flooding explosive exceptions entities delight curiosity coupled convincing condemned concerts compatible columns clash clan caution capitalism bullying bulls billions berry bachelor autism armor ankle amber admire wreck wit welcomed waist viable unto underwear triumph tricky trek traits touchdown toes toast theirs tendency tab supposedly superb suburbs stuffed stir sprint spike spa socially skirt shoots sharks scholar revelation renowned rapper puzzle pursuing processed preview prediction polar pirate pillow pee patriots packaging offence oath nominee modes melt maritime marble maintains linking lightly lectures kidnapped judged investor integral infantry hes fraction forbidden flu florence eyed explicitly explicit enforce employ drake disputes detention defining dedication deceased dame curry countless cooler conscience commands comedian closes clearance circular cheek canyon canvas bothered boarding bees beaches assembled artillery apples affiliated wilderness wang waking vegan varieties troy traders tracked terrifying tense teaches synthetic supervisor stat spouse spends sovereign sixteen sigh secular sanctions salvation rushing rivals rhetoric replies relieved ref purse punish plea plasma pipes pencil missiles metals messenger meditation marking mainland locker limiting lily licensing lame kissed kane ing imported homeland hollow hike herald frost feast factories execute excuses exchanges elevator elegant eats dudes drank doubts distress depot denying defenders critic cousins cough correction corrected consumed compassion collision col chi cab builds brake blogs blend binary bargain ballet appealing annoyed amid ambitious advocates absurd zombie workforce wishing virtue vibe verified vegetable varies tubes trio towel thrilled threaten themed terrified terrain swept swap suspects storms squeeze spice sober simulation sided scam robust risky rescued refund recipient rebellion prosecutor profound prep postal pops permits packs overtime optimal oppose newton newer networking nazis motive modeling medicare masses manages lynch lou locks locate leap lance junction jun incorrect illusion idol hunters hobby gum guessing grove grinding grind generator float feared fashioned fare enables dull dreaming delegates decorated cox councils consist composite colonies citing chess cement breasts automobile applicants announces anatomy anal aggregate adviser admits yankees wizard upgraded unclear triangle treasurer translate thankful texture tenure sustain substances steering spine speeches soundtrack sonic sleeve sixty siege shells sensors securing seas satisfying sanctuary revival reunion remembers regiment reflecting readily raiders prone printer pistol pierce painter pac overhead orthodox offended occupy obtaining norm noah monk miners minerals mentor litigation kay jar incoming inability impress implied imaging han halt guild governors ginger enjoys drums drilling downs dodge discusses discharge directory dial desktop descent davies darker cycles cries cows costly committees clown chad catches casualties buys butterfly bundle bore bloom begging automotive ashes arise amen airports acre yay wax venues velocity uploaded underwater trails topped theology tenth subsidiary smoked showcase sharon sensor senses sculpture runway romans reviewing retailers researcher recognise receipt randy quicker professors polite pasta outline nova molecules mint marines manuscript luckily lounge lengths lend leisure journals joey ins inequality indicator impose hooked honda heroin hail gratitude garlic forgetting fierce excluding exceed enrollment enrolled enabling educate easiest donor delegation debris crane cracking competent coloured collapsed boo biblical betty baking baked attributes altitude airplane affection admin absorbed yang wool vocals violated verbal turtle troubled toss thriller thirds terribly tablets suppliers sung suburban stare stamps sponsors sphere smiles smarter skies shortage sack rode renewable religions refuge reds prosperity pressures prescribed plaza pioneer paste parked papa optional offshore observer nickname necessity nationals mod mitch meme massacre lone likelihood liberation labeled killers inherited immunity hometown headlines hay glow glance genocide fury fountain firearms feminine exterior exotic enjoyable drafted deployment def danish damaging consisted compliment collector clicking charitable catalogue catalog borrowed batch bake automated architects anthem ammunition ambition amazed alcoholic albeit aerial withdrawn wagon vet vault unlock unite unemployed trinity tory tomatoes titans theres terrific tel sworn sums sued striker stiff stern stabbed spotlight sounding snack slope shuttle shepherd shaft sensation scrap riley respects reservoir relaxing rejection recordings rebuild rack petroleum persistent peanut particle opt obsession notices mortality monument moisture misleading migrants marriages literacy listings leagues lasts lakers lad inevitably hottest hostage horizontal historian griffin gosh gilbert gif gibson gesture fucks framed fog finishes finances explored esteem elevation dumped ducks drought dope dome ditch discretion directing dancers cracks conclude combining cleaner classics clarity chrome chorus cheated champagne champ cardinal canceled burial brigade brakes bosses boobs blunt blamed bells beers balloon assessed armies arguably angles analyzed aggression aftermath advocacy yields willie weaker voyage utilities umbrella trim trademark traces touring tomb thirteen tens surprises specialty solidarity sings sincerely showers sharply seated salaries rogue rex resting recruit raids pursued profiles prevents positively plains plague phrases onion nursery museums moss mosque mommy module misery midst liable leaning launches landmark landlord lacks jenny hon homer holocaust heir hawks hacking gifted fry frog foolish fond fist feeds farewell expects excluded emerge embedded economies doubles doubled dislike develops designing dangers cuz cubs crews counseling costumes contracted consuming cod cocktail cellular bury browser broker biography bikes behaviors bastard aye awhile ana alumni aiming adverse accessed yearly yale workshops whistle whats villain verify uniforms tribunal thief terrace tenants teddy sucking stretched stressful spoon sour socialism shiny seniors selective scenarios sadness robbed reversed rented rendered ranger proximity prompted poles pointless performers opener obstacles node naming militia metric med masks mapping mankind manila lining leverage leaks knocking karma juvenile interfere incentives imports immense holly highways headphones header haul gossip ghosts geometry fourteen fools filters estates dolphins distracted critically credited corridor consume confession comprising committing coconut clutch choir carved candle bunny bomber blaming blah baron attachment adjustment accepts abbey zip woo wee vague upstairs unstable unified underway uncommon unaware tuned theaters systematic swallow surplus sodium sliding shields seventeen salon saga rubbish roast riots repeal regulate pros processor proceeded pools pharmacy peaks parenting owl outlined optimistic ninja neighbours molly messy maya maturity marshal marsh marker lending learnt jew informal inclined illegally hypothesis hiking heather haunted graves glen gem foreigners forehead festivals examining endorsed economist dynasty dominate dissolved damned cunt crowds crashes consult conceived chicks calculate cables burke bully blades billboard bids beth backyard appetite announcing alley abusive yourselves yahoo wiped whore wheelchair weights trilogy thrust tempted taxpayer sync symbolic surf sunlight sucked subjected stunt strips snakes snacks smiled searches scroll rows risen rig relay referee radius quantities prompt pouring portraits pickup patches panama owed outs operative oils nonprofit mounting mortal morality monkeys mon moms mistress mindset midfielder mickey maple manning maid lowered logistics lively lime lethal legion lads jumps judiciary judgement irony inviting instinct insights honors hardy handbook greens granite gaps fulfill fringe fragile fictional fellowship fatigue fade exhibited envelope endangered dug dough dodgers dentist delivers defines curves curtain crosses coupon coral containers commodity carnival browns breeze booking behavioral baptist autonomy antique ant advancing abundance abs yell wires volleyball utter uranium undertaken tub tomato timely threads taxpayers superhero successive stretching splash spit spiral spinal settling sequences secondly seals rim recession readings railways possessed portrayed porch popped para obscure niche necklace mock misses merchants levy lengthy lang kirk kerry ivory incomplete hints heavier handles halls grandson governed genesis gasoline galleries freed forums flaws feminism favorable farther explorer erected editions dismiss diagram desirable defendants cowboy constitute comprises composer comp climbed clarify censorship carriage cakes builder bra blogger bets bark bait averaged autonomous arbitrary apologies allowance aired acids weighing violet vanilla urine typing trustees treason travelers tolerate testify teammate tattoos tasty synthesis switches swan swamp supplier stripped steadily spill sperm sox smashed slaughter skiing skating sincere sights sellers screams ruler rifles repeating renewal recovering rains promptly poisoning poets pitched paperwork pains owning outrage nationally monopoly mat marina margins knives johns instructed inmates hut heroic heel hating grounded grill goose genetics gel futures exile envy encourages elbow donna doe disclose devon dee daylight creep crashing confronted confirms commanding catholics cardiac branded bracket bitches batting bangkok analyze analysts zoom wholly vodka vikings victories vicious utilized toddler tissues thru thoughtful thieves superstar suffers strengths stems statute startup staged sorted slots sinking simpler sickness shave sage reset remedies reinforced refusal refreshing refined reef reactor rand ramp punched pumps pumpkin prototype prisons popping polling phases panthers oversight overly outright outfits obey notorious notified naughty missionary mick merry manners mafia livestock licenses ivy isle innocence inning inland inherent indicators imply imagery humour humidity guarantees gateway freeman founders flown fireworks exploit evaluated entertain downloaded donors dominance distances discourse diane diagnostic dessert depressing declining decay curved crushing critique convey connects cone commenting chooses cheering charities calif borough boil barrels bald applause appealed allocated agreeing afterward afghan activation yacht worthless woody whoa wellington vocabulary verses vagina twilight tunnels tunes tornado token timothy testified tee tapes tags tagged surge sunrise structured stimulus spells slate scent rooted revision replay remedy relied relates redemption reckless recipients rainfall quiz premise practiced poured pier persuade pardon overlooked offerings numbered niece nickel nap murderer monitors metallic messing membrane marching maiden louder losers lace labs kilometers joints infinity inadequate hormone historians hatch hacked guru grams globally geological fuels fragments fellows extensions exhibits enzyme endure electron educators dye drift dragging dividend despair deliberate decree decoration declaring cube coordinate confined confess comprised clues citation chickens cheeks certainty capita candles calcium broadly bot bats basics athletics archbishop apollo addicted accounted accidental weighed venus undergo temper taxation surgeons suburb submarine spoiled spoil sofa snapped singers shotgun shawn shah selecting schedules sands rotten roommate ribbon rewarded retention relying reluctant relies reliance recruited pupil pumping protestant promo prolonged privileged posed pony planting partisan obesity nets narrator mirrors mic memo melody manor logs lid kindle jill jackets intro interpret insulin inquiries injustice inferior infectious honorable homemade healthier hawk glimpse gal fries forwards flee expired exhaust enjoyment elephants eighteen eclipse dubbed doom dolls dioxide detained cuisine creators competitor coding ceased carpenter buddies bricks boycott bidding battalion bash barber assurance archer anglo alt algorithms accord accompany absorb wired wines weaknesses warmth wardrobe wandering wan vicinity vent vacant unrelated unpleasant twentieth tutorial trusts traced tick thrones thankfully sting sticky spicy skeleton sim seize sausage royalty rivalry righteous ribs retrieved retiring restrict responds requesting puppet psychic providence primitive pins picnic performer pensions peel ounce originated organisms ops morocco modi minimize microwave messaging melting mel maggie madame luggage lin lacked ironic introduces horns homicide hairy grandpa glue freestyle font flush fletcher filthy fatty extraction explode evolve eternity epidemic disturbed displaced disclosed definitive decorative decisive crow confront conductor communism combo colorful collectors coffin cavalry cans caesar burton builders broncos bishops banning balancing awe automation atlas arrows amp altar aligned admitting additions acquiring watts vendor tucker trillion traumatic tearing swinging sweeping surround subjective strap starving stall stained spokesman spelled slopes skins shrimp res rendering remake rehab receptor raven rails pumped promotes projection probation probable prejudice positioned poses populated playground pitcher pictured patriotic oppression offenders neglect modify mechanic loudly latino judy iso imprisoned imaginary hygiene horny hopeful hips hid hesitate hearings harmless guardians goalkeeper gamble fuller flooded fixtures feathers fascist faction explosives enforced dong distribute discounts devils detached destined deeds dances curb counselor copied cooperate constable companions clinics cautious capitalist bulletin buddha bubbles bred bonuses bombers bites belle axe assisting asses analyses amendments worms whiskey wherein warnings visibility vegetarian variant upgrades unwanted turnover trout tractor traction tortured tensions tenant sweater stab splitting specify somerset sociology slides sims shouted seventy sailor retaining render regrets queue python promotions prom prevalent precedent photoshop phantom penguin parole parody parental paired packers onions omega notch nodes newborn negotiated neglected metabolism melted lowering kits jointly jade invalid identities ideals hierarchy hears greenhouse forge foremost folded foam floods fines fertility faint exposing exempt exclude euros ecosystem ecological drones drawer doses dom disco depths departed definite daisy crystals cosmic compensate commenced chopped chapman buffer bodily bliss banker balcony backpack avengers assumes apparatus amended allergic alignment adopting academics aboriginal zombies worm wheeler whales welcoming viewer vendors velvet vein vegetation valentine undercover trader textbook tesla symphony surrey stereo specimens softly slightest simplicity silva shores seminar seating scripture scouts scar satellites sandwiches rotating repaired remarkably relieve registry recommends prop proclaimed presenter polo plots persuaded peach pathway patents pads packet outrageous offspring occurrence observers obliged objection napoleon nailed mold memoir medicines maxwell maternal lunar literal lick lenses kilometres kidnapping kai jelly interval insider incumbent immortal husbands herd herb hearted handing hairs guts grabbing fulfilled fortress floral flint flats felony favored fairness exploded evolving equations drowning drainage doomed dinosaur digit determines depicted delightful defects deepest cursed credible crawl continuity contested conquest conquer complement commanded circuits chop chatting charleston cardinals busted bravo branding biting bankers audition attribute antenna analytics algebra abundant yelled weddings webster warmer volcano voiced visions ventures veins vaccines username unveiled unusually unlocked twitch turf traps transplant tories tones tina tightly teachings tapping tackles syrup swords summoned stubborn stripes stellar statutory stainless spatial sparks slut shipment shelves scars rover resumed recycling reckon rebounds queer pushes protocols protesting privileges pots polished ping pinch philippine phenomenal payroll ooh oceans norms nitrogen nineteenth newsletter neural miracles metre mentality logging locking lifts issuing iris insect infants horrific hormones heavenly heath gram graduating geology formats foil factions extinction exceeded elders eds economists dunno duchess dots disputed dispatch discharged disasters diploma dice dev dementia cruelty crab corpse cons concludes celebrates cedar catalyst capturing cane bypass brewing bloggers biased betrayed behold beams amusing alison admissions activate accountant waving vivid violate villagers veterinary valuation utilize upwards unsure tray tossed threatens thickness textile terminated tended temp telescope supplying summers successes strokes splendid spiders spacecraft signatures shattered settlers screenshot sampling sailors rom rigid retailer resorts remotely relevance realizes pyramid protects prestige premiums pleasing pitching perfume pens pedro opted observing noticeable noises nat naive myths mortar moron monitored migrant mesh merge mentioning memes maths marrying marched majors liner limestone lifelong lib lent lateral kashmir internally infamous improves identifies ideally halo greedy gown gore glucose glowing gems gallon forensic flagship finite eyebrows enlisted enacted embraced eighty dwarf dreamed deed cue congo conception compares communists cheapest chandler butcher bum bowls borrowing boiling blessings bind awaiting attach atoms assaulted armour ark advertised worthwhile whisper whereby violin vanity vain uprising upright unchanged turbo torch thirsty thereof tempo systemic sweetheart supper sunk subsidies stud stray storyline skate singular serum seizure scrutiny scots salty rust rewarding reverend renovation recognizes ranged rams rainy psycho predators preceding potent postponed policeman pneumonia phenomena palette overweight offs offline notebook nod mil meta medicaid lionel limbs learns laden kisses joker jewellery jealousy ironically invaded inserted initiate ingredient icons hedge groove frightened folder favors falcon exchanged evacuation erotic equals endurance enclosed emergence einstein ecology dwelling drying drowned descended cured contempt compass commanders coma cola coats clergy chased challenger cereal ceramic cartoons canterbury budgets brook briefing boxer bounty belts beacon baggage auxiliary assessing arrogant arrests amusement allocation aided accusing yen weakened warranty warns viruses violating vine vest unpaid undertake uncovered troll thrive thigh taller stoke starters squares sorrow solitary sniper shrink shrine sherlock schooling saddle sacked rumor ruining roasted rightly revolt retro retarded resemble renew reminding regain proxy preserving popcorn patron patriot paranoid paramount pact owing oriental oops ole null notify nightmares negro mysteries motives metaphor magnet madonna longtime lava lamps lambert imposing impacted hose hank greet greed grapes grabs glove gloria genus gases gangs franco fluids flex flavour firstly faded exercising excel eventual ethnicity escaping employs employing emmy emirates disgrace dis dilemma devotion denies das crafts covenant converting contention confessed combines coil clearer chili childish chang ceremonies brighter blink bankrupt bacterial averaging aurora asthma arose arcade anticipate analytical analog aluminium aerospace withdrew volatile verb vanished vanessa unpopular unlawful unhealthy unfinished unarmed turtles trusting trainers tow tonnes tile thrill temptation tate surfing sunglasses strive strawberry strains steer steals specimen slogan shaping screamed scanning sacrifices rug royals rory rocking reunited restoring removes razor rang raining quoting prose props presently plantation pixel pits petrol perceive owes onset obstacle natives murdering mouths motto monks miniature microphone mayo markers lust lecturer landscapes knot jeep ish integrate institutes insecure insanity indies incapable impulse hydraulic hulk homosexual heavens hallway guessed grease goats genres generals forged flawed feasible ensemble empathy downstairs domains dismissal disguise dinosaurs devastated deluxe condemn concealed compelled clicks classy choke captures caption burgers brace bleed bilateral bedrooms awakening auburn atom artifacts arising apparel ants amino almighty aisle airways admired winding wildly volcanic vogue vista vera upward undergoing tribune treaties tract tore tiles theorem texting template tactic stove sticker stationed starred slowing slowed slick sleeps slack sketches shutting shady severity scum scripts salute sailed rubbing routinely romeo roma richer respectful resembles relaxation recurring recorder rebuilding proudly prophecy programmed preferably predator posing pod pedestrian outdoors openings nutrients ninety neurons ned mushrooms mug milestone masculine marginal magistrate mag macro lump litter listeners linguistic limitation jong invites installing insists infrared induction indirectly illustrate hourly hopeless hooker hazardous hackers guiding grilled greatness funk fulfilling friction fills fest engineered energetic emphasized eco ebook downward distract disruption directive diplomacy digest detector deputies defenses defeats declares cyprus cubic cosmetic cork convoy coating clarence calf brock boulder bon boiler blogging bingo beck barred badass backward assholes appliances apocalypse apex analyzing analogy ample adjusting accuse accredited abnormal yuan wrath whipped whichever vows varsity variants validity unwilling trousers trench treasures transcript tidal temples technician tasted sur subs stylish stretches stranded stella stain spies spear songwriter sleeves seahawks santos sank rulers rot ronnie roar richest responsive residency quitting quartz quad premature prank prairie pottery pos peters pentagon peek patrons overlap oracle offender noodles needles nam moody modules modelling millennium manually mammals mack limb leaking justices jumper juicy irregular insulting indictment idle hustle hugs honoured histories highland hastings hangs haired haircut gravel grape grains genome gaze gays gamma fracture folding flora fined fin expelled evaluating emission domination dividends dietary deploy delegate daring cutter crust crisp creed corey coping contests compulsory comprehend cinnamon chronicle christie cha carr captive capsule bracelet boulevard bisexual bikini beware benedict beasts baseline bananas apprentice appoint alphabet akin adore acclaimed willow weighs watt wallpaper urges updating uni truths troop traitor trait titan tinder thumbs tapped takeover taco stigma stickers squirrel squadron spreads sophomore solicitor sol slipping simplified shootings shin shale sewing separating scrub scotch scoop scheduling retrieve receipts realism rabbi purity proposing princes preaching preach poetic plaque persona objections neighbour negatively mustard mourning mortgages monuments monte monarch moist minors midway midlands mart manipulate lipstick liberties lastly killings irrigation invasive intriguing intervals intends insured injected hyper housed hides hemisphere helpless grim ghetto forestry footsteps footballer flyers flock fisheries firearm financed figuring feather fallout explosions exodus entirety emphasize eldest drained dos diplomat deprived cyclists councillor costing contingent coated coaster chilling chalk caves bumper bullied broadband brent blaze beverage beads battling bans bangalore avatar attracting apt allegiance aide abuses weighted wakes waits visually vengeance validation urging unanimous tying turnout trustee travellers timer theatrical tails swelling suspend sushi stunned strand stirring staple speeding smoothly sleepy skeptical sidewalk shelters sensory selections scenery scarf ringing rigorous revive restart reinforce rehearsal reg refs reel recruits ransom rabbits pulp protector preceded preacher piper pike perimeter passages pandemic outreach obese navigate mutually mets mans manifest jewel incomes impaired ignition honeymoon headaches greeting granting gin freelance flashing faults extracted exploited exclusion efficacy durable drummer drown displaying disastrous defect decreasing debating danced courier countdown copying consortium communal clusters clone chic breeds bounds bonding boiled betrayal bending bathing banging assistants ale addict yeast wander vibrant verge unsafe tutor tuning trophies transmit translator translates toilets toby tipped thighs surveyed strangely stimulate spun snail slapped sip scenic savior sane sacrificed sac riverside rituals ripe reside replica rejects referenced receivers recalls realities rash rant puppies punching prostate proposes prefers prayed penguins peculiar partition parcel panties otto orgasm noisy neutrality muscular monarchy molecule mole mist merits merged mattress malicious lure locality lenders lays lag intern insulation inaugural imminent illnesses honourable holt heh heartbeat hashtag harness hacker groceries greetings gradual govern goodwill gladly generates gears garrison gardening gala fucker focal fixture fibre enduring embracing dusty dumping dove dolphin disappoint disappears diminished detectives destroys depart dent dell dammit coward cosmetics confuse confirming classrooms cite chargers chaotic capped caffeine bunker brokers borne blankets benefited believer baths bathrooms barracks bakery alas airborne advent activism wed warsaw versatile veil unofficial turks trivial tougher tilt textbooks tara tangible swings sweating suppress stupidity stumbled spur spectators specials spears softball soaked snaps smashing skipped shove shooters shaved screened scares saturated rumours rouge ropes repay remark ravens punches pronounce proceeding prevalence prepares poop pleaded pint pinned peripheral peppers pence peasants paints oxide outdated optimism novelty nominees nerd needless mute mornings morale misconduct meanings maternity manly laps knit jess imperative immature honorary herein healed hare greeted freezer forgiven forbid extinct evacuated erase eng earnest drunken dreadful drafting downhill dominion disregard disciples dire dime digits differs diets dictator dependence demise deliveries daytime curtains crunch crossover criticisms criticised creditors conquered congestion collateral cliffs chew chartered casually cardboard bulb brewery bonnie believers balloons backlash assign assassin apologise advertise acne accelerate absorption zinc woodland withstand wickets vocational villains veto var vacancy underwent undermine trailers towels torque terminate tempting tasting sway stein statues standpoint staging spying speedy spaghetti slash simplest signaling shakes seafood saul satire samurai salvage ruthless resonance refresh receptors raging preseason posture perkins peas panther panda optic offences obsolete numerical nightclub nicer nexus negligence narrowly mutations morals monastery methodist maze masked manifesto malaria mae loops loneliness logged lobster kris kirby kin jessie jerseys intervene inception inaccurate imagining hypocrisy hugely hooks honours highlands herbs helm hamlet guitars grenade graffiti gothic fuzzy furnished formidable flipped fishermen fetch exemption evenly elf duel driveway discomfort derivative defeating decor deception dang crowned crest crafted courtyard corporal cooks chord cellphone caliber buzzing booze blackberry basil bamboo artery alec wig warrants wards vinegar viewpoint valleys unused tuna thirst thanked symptom swell swallowed supremacy sultan substrate stitch stalking spared sonny smack shits shipments sewer sensing screws scarlet salesman rift revived retains rests restraint reacted rapids rallies query quarantine pup polymer poly pledged plausible pitches pillar pest pedal pathways nun noticing neon neal mythology mutation mutant mileage marketed lever leone lender knicks kitten kat intimacy incidence hostages hazards handmade gus goodnight generators gamers gallons forex flirting fleeing flare flank fibers favourites expo explores erosion enhancing electorate dummy dub dread deserted deposited deported deficiency currents culturally cozy cove coupons corpus cooled comet cocoa coca classmates chunk chronicles chefs checkout charger catering camel bulldogs brew breakup births beginnings baton bates bargaining bam ballots averages assemble applicant ambitions amazingly adequately accustomed yogurt womb winters whisky warp warden vomiting utilizing unlucky turbine tracker temporal tariffs tar succeeding styled stationary statewide stacked squash spilled soy slices slams sis seldom scorer scaling safari rum rite rigged reproduce replaces refrain reductions redskins reconsider ratios puck progressed portray podium plead periodic peacefully paradox organizers occupying noel mushroom morally maximize lyric lizard legitimacy leftist lawsuits laurel lana knots instincts inspectors inspect inputs inactive hydro holden hogan hash halftime guitarist guarded groom gill gigantic gee gag funky fowler flick fiat fax evenings endorse edible drastic downloads dow dividing divers distorted disrespect ding dicks decreases dads crooked criticize consulted condo conceded comrades comfy coherent chewing carrots carmen cache buds bothering bing bastards await attracts attic atop astronomy assertion apologized amnesty allergies align advocating advisors accessory wrecked wizards wisely wedge violently vile vastly valencia vale upgrading unfamiliar undefeated tumors tucked trolls trending timed thriving termed tally sweets surpassed stresses slammed sic shutdown shaving sexist sentencing seekers scans savannah sarcasm sanctioned sabotage ridden renting regulator rec rebuilt reacting rapist printers presumed presume predicting policing pointer pillars perks peasant pavilion paved paperback paddy ottoman nostalgia militant midfield meth metabolic mascot mantle malik mails luna lotus loosely leased lawmakers lawful labelled journeys jedi inflicted humanities humane hath harvested hamburg gorilla goodman gluten generosity gamer gale fuss fuse furnace freedoms frankfurt fortunes formations filmmaker feud fertile faulty fantasies enzymes enlarged empirical elites earrings downstream doo donkey discovers dim detailing denis demolition debit databases damp currencies coolest conceptual comprise compressed chanting carrot caravan captains canned bombed bolts blossom bladder bipolar beforehand barbecue bandwidth balances atheist assert armored argentine aquatic ambient alpine abusing abolished youths witches willy wills wiki weary waiter utmost unseen unrest underrated triggers trajectory toughest thrilling terminals tailor tabs symposium suicidal storey stint spectacle sorting sock soak slips slippery simulator sibling scarce rusty rotary resisted resin resentment reps regina reformed pudding pseudo prosecuted precinct possessing possesses playlist plateau pigeon physiology perpetual payday pavement paradigm overthrow onwards oaks novelist noun narratives motel mosquito moose moonlight lookout linen lantern knockout jasmine irritating invade interrupt internship hymn hostility homo homage handicap granny geo geek gazette freshly freeway fraudulent flavors feminists fares famine falsely fading factual exquisite expresses exceeding enclosure emerges doubling dispatched disgust differing diaries decks darn crank courthouse comforting colts cites chap cavity casualty caller boasts beaver barton bale authorised arthritis arises apartheid alloy affinity addictive adaptive yarn yankee weber weaver viking tis thicker tents teamed sylvia suppressed strait stared sinister shines sheikh shaken scholarly sarcastic sap sammy rugged restless respecting repost referral quarry prosperous prolific prick praising poorer poke pertaining parsons pam pairing outlines oscars ordinance nominal ness mystic muddy mound motivate ministries meadows meadow mare mailing listens lesbians knocks isolate indoors incurred ignores humorous hotter hereby hercules helmets hale gymnastics grad gigs fooled flawless flaw fetus fences fascinated famed extras exhausting evidently ensures emerald electrons duh discs dexter debated curly cultivated crypto crimson contender consul condom communion colon cocktails cockpit clippers climax cinematic cheerful chant champs cerebral cellar caste careless capitals cancers calculus bumps brutality browsing breaker bourbon bouncing bloc biscuits binge beverages benny benchmark banners backstage attendant attain astronaut allergy agony affiliates advocated advisers adulthood adjustable adapter accusation worcester wicket weakest wartime vitamins vibration vampires valves upheld unreal typhoon titanic tiffany tendencies tease surreal supervised suns sucker sponge spec soviets societal socialists sloppy slender shes sermon seizures sacks rods rib rested remarked rejecting regulators redundant readiness raced protested pratt poppy plumbing piles patriotism pas pancakes overhaul outgoing organism orbital nucleus nipples nineteen nanny muse multitude mis meds marital madam lumber lobbying librarian leopard juliet jewels jasper jailed inventor insults inherently humility hum highs heap happiest grin gracious gestures geometric garment gaga gadgets funniest fundraiser fluffy fixes fetish fearing fart exposition exceeds examines empowered elastic economical echoes dynamite duplicate drills donating disrupt discarded devised cynical crusade crawling courageous cortex converts commence coloring collects claw cis calorie buff brutally browse brit bravery brackets booty billing billed behaved barker banquet avail attacker asserted altering aesthetics admiration abide youthful wrapping willingly undergone trumpet toxicity touchdowns tolerant tighter telecom tango tang swipe stitches steroids stamped staircase stabbing smelling similarity silently shri shampoo seaside scissors sans rotate roofs resisting resilience residing rents reflective prostitute projecting priceless potassium poisoned plastics plaintiffs pissing pineapple pies patty passions orphan optics offenses needy mustang mosaic miner memoirs lima liaison larvae kernel isles informing influx improper implying hurricanes hunted glacier geared framing foreman forecasts flyer festive fearful fats fascism falcons fabrics expands endured emblem electro educating eccentric duct drip drafts dorm doris dominating discounted directs dictate darkest cyclist cushion courtroom contexts contagious contacting competence columnist coded coached clocks clad citrus choking cheesy charcoal caucus casts cartel bushes brushes bluff blackout begged beau backdrop baba awaited announcer airing adolescent abdominal youngsters wraps winger windy whispers wellness watering wary visuals vines victorious venom vans upsetting unnamed undo umm traveler tor swollen sweetie summed storing stokes staples springer soils sliced skirts skipping shortest shameful separates seeded secrecy sculptures scooter sanitation sandstone rubbed rosemary ripping riches rhino relocation reacts purge procession pretended pounding poisonous plotting piercing peggy pathology passwords parameter parallels paragraphs overdose outraged organizer orchard offend nominate mummy metropolis mats mastery mastered mariners majestic lea latitude landlords jolly jockey isabel invent intuitive intercept indicative immensely homeowners hog hobbies hicks hector hassle goofy gimme fueled flux flipping finalists fiery fasting essentials enforcing dwell dungeon dover distressed disposable disgusted discourage deserving defective crises crescent condoms concession combustion colt cologne cloak citations circa cigar cashier cartridge campuses brushed bruins brightness blockade blitz berries baltic autopsy attained arse ambiguous alma alliances alarms advising adhere accents zack woven witty winchester waterfront walnut waitress vow veronica vapor upstream tracing topping tipping thugs thinner taps tanner tame tailored sweaty sup subsidy submitting spree sparkling sheila scratching scanner savvy safest rue rhyme reversal researched repetitive renovated recycled pursuant pubs psychiatry psalm promoter programmer processors porcelain playboy planetary pals painters pagan paced overs outskirts outsiders ouch oppressed ons oddly oasis multimedia moderately mister milo militants mango mandated managerial lucrative lowe lithium lettuce leafs jaws irrational inventions insecurity induce hoover hen hardship hanged graveyard glitter furry fronts frogs freaks fraternity franchises follower flop fleming flashes filtering fencing exported escapes erica endeavor encryption eminent earns docks disturb dissent disguised discrete din departing culinary craving convict contend consulate concussion commute clicked clears cleansing claws cinemas captivity calmly calculator bun braves booster blush belongings bedtime baxter batter barbie asteroid aspiring aquarium antibodies antarctic amidst alps alerts aha abruptly abducted abdomen wording whining welcomes waterproof ware vibes urgency uneven ulster turbulence tuck trailing titanium telegram teasing tavern sustaining survives summon suitcase spoiler spirited spices sparked slid slang sitcom shoppers sewage sentiments sedan scaled safeguard routing rooting rooftop risking replying replicate repeats repairing regulating rampant raj rag puzzles pun puff publishes prevailing prevail portrayal plural plum planners plaintiff pioneers phi penetrate palms overcoming outsider oneself onboard odyssey mystical motions monty mocking meteor messiah meltdown meg mash mal luxurious lush lore longevity lighthouse leasing labeling kite kingdoms karate kara kang intricate insisting impatient impairment hesitation heater harassed gypsy graphs giveaway garner gangster galaxies fulfil fragment finch fearless favoured faux educator edged drifting dramas drains draining doctoral distortion disposed diarrhea deity curator cumulative creeping crater cory continents comrade colourful cloudy circulated chimney cater canton cabbage bulbs brow brightest bowel bothers booker boogie blur blond bloke blasting blames baptism awaits attendees arrogance arranging amend amelia ambush yummy yah welding weaving waved waterfall viola vineyard vat vase uniquely unicorn tweeting tolerated theatres swiftly stroll striped stash squads specs softer smuggling slain skipper skinned sighted sideways shouts seminary seismic sect scriptures screenplay sawyer runaway robotic resides renamed reboot reactive raping radically quartet prosecute prophets prominence poultry poo policemen pleasures pioneering pearls pea patented pastoral oyster ounces optimum nausea nana mona mitigate misuse ming methane menace markings lest lax lasers laptops kylie kettle kaiser invaluable intuition inmate indulge icy hyped hurdles homecoming headset hazel haunt hah fugitive fossils flair fireplace expire executing ethic ensured ensuing energies endings dunk dryer downside downfall dolly dipped dialect depicting deferred dealings dagger cringe covert counters consoles concluding colder clap chores chassis charms catcher casa cain burner buffet brits brewer bowie boutique bearings barney avoidance asbestos articulate ariel apache algae admittedly administer academia wiring weave watershed waiver vulgar vomit vanguard usable upbeat unreliable tokens timeless tidy thyroid tertiary tempered televised tasked tandem tad syntax swore swearing suspense subset subscribed strained stealth staffing squeezed spooky spikes sneakers snatch shocks severed scanned salsa runoff rocked robotics residue regimes redeem recess rebound reap rationale quota quirky pleading playful plaster planner persist pediatric pawn pastry partnered overlook originals omitted numb nas murderers mono medicinal mattered mas marvelous marrow maneuver mali magician madden lurking logos localities lite lingerie liberated insurer impending hoax heroine harvesting gunfire guarding fungus fragrance fractures flowering flourish favourable exploits exploding exits evacuate distinctly dispose diplomats dinners devote depicts declines debuted dalton customary cues creations countess conversely conform clint clashes choked chevy celestial butts burgess brawl bottoms booklet bolivia blizzard beetle backbone bach atrocities asphalt amused amounted amenities almond alarming ala adobe abortions zoning wrestler wonderland wellbeing weir weeds waterloo vita uphold unfit tyres tyranny typed turmoil turbines tsunami truce tripping tread toledo thanking tex taxed subscriber stripping stricken stool starve starvation spouses specifics spanning socket sneaky smokers sexism sails rye robe residual resembling reigns reeves recreate reactors rave presses practise platoon piracy pep peanuts passports packets packaged overrated outward oranges notions nos nordic nicotine nicest mounts morse morons mixes mediocre matte mast mandarin lockdown listener joanna jeopardy ions intensely insulted injections initiation inherit inhabited howe horrors honoring hepatitis haunting hateful hardened harden halted grouped freshwater freaked formulated forefront fore footprint flute fluent flirt finely fidelity feds fauna expires exercised examiner eruption erection erect enrichment engraved endowment ecosystems doubtful dosage dishonest disable dickens dew detecting dependency denim demolished defends dart dared dams curl cruising cruiser cores conceal complexes completes comb civilized chuckle cherish canopy bundles brewers boosting bonded bombings bilingual beginners beginner ballroom aura ashore anarchy alleviate adrenaline yielded workouts witnessing wholesome vets vascular vacations usher ultrasound tyre twelfth trenches tighten tae syndicate symmetry surgeries submerged stripe stalls stadiums spins spectator sourced sigma shootout seasoned scrapped scandals roaring resolving reprinted repression remnants relentless registers rappers quotation provoked prohibit profoundly procedural preschool praises postage pleas piers perennial parenthood parasite parachute pageant oversee outlaw occupies nutrient modular metrics mediation mediated massively loft ling licking judgments jaguar inspected informs influenza inflated infinitely inbox heirs glamour getaway gatherings foe filtered filmmakers fandom fabricated existent excerpt empower emailed dumpster drilled doorway diversion diligence descending descend derive deposition delusional deleting dedicate cyclone curling cuff crafting cosmos competed cobra coastline chemist cheeky carving brink brethren brandy boast bleach benign behaving barking auditorium attackers appendix anterior angular aloud airs airplanes acquainted abolition abandoning woodward wink walkers twists tug troubling toxins tedious taped tallest tai tackling synonymous surname suing striving statutes staggering splits smelled skinner shovel shortened shortages seminars scouting sabbath routines router roaming resilient regression reconcile raspberry radicals rad punishing pulmonary provoke primer preventive pressured pivotal pivot pillows pilgrimage peaked peaches paycheck payable parasites overload overdue outing organise obligated objected obedience nuisance nuggets narcotics multiply moth monumental moe modeled mixer milky microscope mesa mating marcel mapped mantra mailed longing locomotive litre liberalism lex legged knowingly kangaroo jurassic jackpot irritated invading indicted implants imam humid homophobic hive hitter hind havoc haters hangover handler growers glamorous garments footing foley fellas faa equip enriched embarked doorstep docs dispersed diocese destroyer despise deficits decency crippled crappy cradle correspond correlated corpses cobb clueless clowns cider chords chilly centred canoe bursts buckle buckets brushing broccoli broadcasts bridal bribe bows bounded bong bohemian blended bland birch bartender barge badges avoids avid avenues augmented arresting antibiotic annexed annex ankles ancestry allegation adjoining addicts adapting absorbing yorker wen webcam weaken volatility violates vacancies traveller trance therapies textiles teller techno tariff tao swimmer suspicions suites stocking startups stacks sprayed slab skyline simulated siding shuts shuffle showdown sharia ser sears scratched scotia sanity rhymes revoked reopened remorse regained refinery radiant quasi primaries pragmatic powerless plunge pixels pesticides peg partying parrot paddle overwatch overturned organising odor nuns noteworthy negativity neatly nautical nasal nan myriad musk mural mindful mimic malware magnesium loot login lodged loaf ledger laundering lapse knob kidneys jihad isabella intending intellect insurers idols icing hue horsepower horribly homestead hiatus hereditary hailed habitats gunshot grazing grassroots glee gardener galactic fractured forgiving folklore flap fisherman fielding fella famously expectancy exhaustion escorted erased elk egyptians eagerly durant dubious diverted dissolve disagreed dine diaper derrick cub crocodile corrupted concurrent commits comedians coincide coco cling clarified cisco chilled cheque ceremonial catchy bursting bumped breakout brag braces bottled botanical blasts blasted bitten barley axle ava autograph authored attire attends arbor ancestor actresses yates wrestle wiser wharf waived vouchers virtues virginity urgently upfront unnatural uncover ufo twenties triggering totals toned tit thug thorn thinkers textures tequila teamwork sweetness subtitles sublime styling stressing stoned stew squat spinach speculate sparrow spans snatched smartest shutter sheltered sheds sealing scrolling scalp sal robbins rinse revise repetition raptors punt psych propelled postpone pointers podcasts placebo pisses pilgrims pickles pianist paw patrols patiently paralysis pans orphans ordained noir nightly meats liquids learners lama kiev kidnap keynote jays instituted innate injunction inducing implant hysterical hugging hopper hires herring harmed grenades gravy gradient goalie fungi fullest frontal francs foreigner fir faggot expressly exploiting expiration envoy empowering emphasizes eleventh eighteenth ecstasy dripping dipping diner deter defiance dearly crossroads crib corrosion correcting converse convent contestant conducts concede chunks chromosome caramel canals cameo bowler boosted bodied blueprint blazing birthdays bidder banter ballistic badger avalanche auditor assemblies assaults arrivals ape anyhow antiques anthology analysed ammo ama alarmed admirable accumulate accessing abolish warmed wanderers wand voucher vortex visas veggies vaguely unmarried unleashed underage unbearable twisting turbulent trumps trivia trimmed trendy tides throttle thatcher teaser taboo swung summons succeeds stuffing stockings stirred starved spitting sobbing snapping slit sinks shire rodeo rewrite reviewers reviewer rethink relegated reggae railroads raided puberty provoking principals pollen politely plugs piston pear paranormal painfully ordeal onstage notation nobility moderation mermaid mercer memorandum melodies mater manned makeover leash landslide landmarks kittens intrinsic intrigued interfaces inspires immersion imitation hush horizons heightened halves guise grumpy grips graft grading gloss funnel flashback fanny extremists extremes espionage elusive eddy doping diluted denounced crows crave crate coupling connie connector concord complains cleanse char casinos cascade buster bullies breadth boarded blurred blinded biomedical benches aspire apostles aperture anomaly analyse alto alleging aggravated yum wrongly wandered vigorous vertically vectors underworld underwood tutorials tram ticking tangled symbolism swine swat surrounds suffice stormy stink statesman standings stalk stains stabilize spoilers spectral snowy smear sleeper slater siren simplify shoved sesame serpent sandals roam reproduced ren relics rejoice raft propulsion privy presiding postseason ponds plight plank pistols pierced petals permitting penal peck ovarian opium operatives onward octopus occupants obscene motorway mitigation martyr manpower magnus looting liter lineage liars leukemia ketchup keepers kappa jurors jeez initials implicated immoral imbalance iced horrifying holiness grouping graphical grail garland forcibly floats flattering flashlight feeder extremist excavation ethanol estimation epilepsy enthusiast endlessly disruptive disconnect disclaimer diminish digestive dialog detectors detachment despicable deduction cylinders crowns crossings criterion coughing concise compose cocks cleanup cleaners chestnut che changer castles cabinets burgundy brunch breeders bowman bounced boredom bondage billie baptized astronauts arteries applaud appalling apostle antibody annoy anchored alias ain afforded advert yells workload wavelength wally wagons vols vested variance unfold uneasy transforms topical tongues texted tentative synagogue swimmers submarines stump stripper stout steward stature statistic stalker spawned soothing smokes slayer shredded sham shaky sew scratches scrambled rovers roadside revisions resumes rendition reigning regent recap realms radial racer queries quake psi prosper prompting poorest pong pods plated plagued pinnacle pearce patronage oppressive nostalgic noses nipple niger mould mistakenly merging mayhem marquis mara mains lows lotion loch liquidity lieu layered kudos knitting keystone jars islanders inlet implicit imperfect hoops homepage hideous heed hamburger hacks grooming grieving greasy graders graded gong glitch genital gasp gadget forks finalist fatalities extracts evidenced entrusted enroll endeavour empress durability dorsal donuts divinity divides discord digitally diaspora diabetic depleted depiction cunning crackers cracker coronation composers clans clamp cheshire checklist cervical ceilings carts caretaker candid bunk brat boyfriends boon blatant bitterness biscuit beep bathtub baskets bashing bangs avocado audible auctions atheism astounding arches apes amplifier alcoholism abiding yikes yearbook wrought wolverine wiping winged widening whispered wat villas viability verbs vaginal undertook trolling trolley traitors torpedo timetable terra taxis tanker swarm sturdy streamed strapped stoked stocked squid spaced solvent soluble soaring sniff sloan simulate shrinking servicing sectional seam screwing sapphire rubble royalties roe roach rites riddle rhythms restrained residences repayment renal rematch relocate reflex reclaim purposely proponents prism preferable precursor powerhouse pow postcard plugged pitchers pines peacock patio parted parry paralyzed outset orient orderly nicknamed newcomers neutron mythical mule menus medically mania malls lodging lemonade lavender lashes lam kinetic jubilee jams invincible invariably interiors insistence inject illusions gran godfather fuckers frenzy formulas flavored federally faking executions excellency escalated episcopal enchanted edits dusk duly downing doubted disrupted depended defences daft customized curated cupboard coworkers composing commuter clumsy clauses cheats ceramics cardio capacities cannons canary cafeteria busting burglary brightly bragging blindness blending blackmail berth bead barring aiding ageing admiralty acquitted whoops whack warehouses walled wager vivo vis uploading upbringing unjust tummy trunks trough tripped trey trainee torrent therapists tacos surfaced sulfur stringent stride sterile stereotype stale soaking slated sire sinners shack sexes sanction saloon rumble reversing repository repertoire relegation referees racists psychotic protestors progresses probes predicts pouch posterior pol poised pipelines pimp pharma petitions petite pendant paws overboard offseason offending obsessive nutshell nests nay narrowed mundane mourn mosquitoes mos mocked moaning miraculous mildly migrate mergers mead mastering lyrical lunatic lucifer logically locating lingering limp lesions lagoon kemp karaoke juniors invaders insomnia importing illicit hugged hound hostel horrified horrendous hopping hectares hauled harassing haram hammered grit glossy fortified folds foes flaming fists fiddle expressive exporting enact dyed duet dizzy discreet disbelief dirk diapers cubes creamy corridors coroner contenders collusion clement chubby chow chlorine chaplain chaired centric cages bruises booming bogus blender bleak bins bearer autistic aspen aqua appraisal antiquity anchors ancestral afro advises ache abduction abbot wrestlers witchcraft wilder wigan voodoo visionary vin vibrations vega untouched unnoticed ubiquitous turret truthful trooper tricked triangular therein theorists talbot suicides stumble stronghold strikers straps standby spacing solitude sneaking selves seeming sediment rotor rigging reopen rentals reluctance relocated redesign quickest psyche proton pronouns prohibits plurality piping physicist phosphate persecuted paving paranoia ozone override nylon noodle muted mutants muster morrow misguided midland merlin medic marches livelihood lavish keywords juices irritation inverted inverse intrusion inhibitors hoc hitch hemp helium haze handbag goodies frying froze fritz foxes footwear flea fishes filler fertilizer farmhouse facade exposes escorts encrypted elegance eater drawers divert diva disparity diagrams devoid derives densely denotes defy decker dearest dealership curls cultivate cruises cowardly corona continuum compliant chills childbirth chiefly camouflage busiest buffy brute broom breakers bots boomers bookstore bigotry betray bel banged ballad assassins ascent approves annexation anchorage ames acrylic accuses zodiac windshield whispering weeping vitality verbally untrue unleash tumble torso torah taxing sweetest sugars starr sprung spraying spheres spacious solemn sirens signalling sentinel seeker scrolls sampled salts robbers ripple rink revolving revolver reputable reliant regretted refining realising ratified radios qualifier prudent projector prob proactive prevailed presided postwar populous poking piled pew pests persuasive parity owls ordination obituary novice nodded natal mustache morphology monstrous momma moderator mined michaels melts mayors malt madeleine lunches levin ledge leases leaned kicker jacks insightful indices indefinite immersed hurdle humiliated hubby hoop hesitant helper heats goo glued genie funnier fortnight forgets foliage floated filth figs fedex fades expulsion explorers explodes excerpts eviction evergreen evasion enquiry endowed emulate embarrass drifted dotted dormant diver disliked diagnose depict deco darts cupcakes cucumber crook cottages coronary coop converter compute collegiate coarse clubhouse climbs cherished carve cartridges candidacy cad bullock browning boxers bouquet boosts boob biking battered barca axes awfully austerity artifact aristotle aides agile adultery abbas zebra yielding wrists wipes wildcats weakening warranted vocalist vid validate uterus turnaround traverse toured thrift tenor tattooed stylist strife strands startling stables sponsoring snoop smiley sly skepticism silicone shitting sherry shedding shear semantic scripted scrape scattering riff revolves retina reservoirs reliably rehearsals recharge rebirth reassuring rampage puppets precaution practising posh pores polly plunged playable peril papal paolo panicked pandora oversized overheard optimized openness ominous oats nobles newcomer necks motif mosques modem meh matchup marvellous martyrs mammoth malibu localized leftover latex lars lacrosse kickoff joyful insure hypocrite hubs housewives housewife hoodie hinted heartfelt harp gutted groves greenwood gorge goa fused freeing flushing fittings finer fiance fetal fender exhibiting etiquette ether empires embark elves elbows echoed dominates distrust dildo diffusion deviation demos daunting culprit cuddle crabs conveyed convened condensed conceive cohort clones cleavage chocolates childcare chants cassette cactus buzzer brunette bribery braking bourgeois boi bicycles bender bedding batsman basal barren awarding auditions arson arithmetic archived amir amateurs accession abyss wrecking wetlands waterways vowed visibly vigorously vanish utopia twain tumour tossing tonic thinker stimuli stamina squirrels squared spruce sprinkle spotting spherical soar snapshot slows skulls skeletons skeletal sinner silenced showtime sharif shameless settles semantics segregated scraps scramble scatter satin rupees rumored rulings rowing rounding roulette roommates robes robber rhythmic restroom reprint reddish reborn rainforest quits punitive prescribe preface predatory pledges playwright pinky pickle pervasive pencils peep pascal panorama oxidation overflow outputs outpost ornaments oceanic obligatory nudity nesting negligible negatives nearing mop monsieur modifying misty misplaced milf melancholy maxim mashed martian mandates magnum liners langley kremlin kitchens joys iteration integer inhibition hotline hospice horseback hobbit hinder heist heartbreak gritty grievances graceful gloomy glands glacial germs genera futile freshmen freaky fairs fab evade espresso erupted err enormously engages encore elevators eff edgy dismissing disks dino dictated detainees desks dentistry delaying deceived debuts deacon dazzling cones conductors condemning collisions collapsing coined cocky clinically classify chloride checkpoint centenary campaigned cabins buns bruised broth brilliance bordering bethesda bestowed beauties barrage barefoot banished bandits babes aria anonymity anesthesia aft aces workings wooded waltz validated uphill treatise trapping towed toothbrush toddlers ticks tainted synopsis surrogate superiors suffrage successors spawn sparkle sow slime sixteenth sighs shorten shea sequencing semen savages safeguards rumour robbing rightful rhetorical retreated resent recalling rake qualifies positives plainly pilgrim phoebe penned paused overseeing orphanage obnoxious nearer moons misfortune mir midi meridian mecca manuals manageable magnets madras louie leftovers latina lash landowners kraft keyboards kale jumbo jogging insulated inscribed inquire injuring initiating inhibitor infused infancy imprint impartial hysteria hun hovering hoo hillside hearty gutter guerrilla gotcha gland gemini geez flavours flakes fife expansive exited exemplary excludes encoding eliminates elevate elemental electrode dwellings dumbest dues downright doctorate divergent ditto disciple digs defamation deceive deadlines cutler creeps cougar contrasts conn conferred compressor compile comedic cleric chops cheered chatter censored bulldog bras botany borrowers bodyguard blouse biomass binds begs barrow baroness authorize astrology asserts artworks antics affidavit advertiser adversity acronym abrupt abigail wretched wrench woken woes welch weep wallets vicar vending unheard undone unborn umpire triumphant transient totaled toothpaste tiring ting throats tart tagging tack swapped surpass subdued stun straits stimulated stalled squeezing spilling speculated spartan soho smoker slippers sizable shrubs shaming setback scorpion scarcity scams saturation sanitary rutherford rustic roadway risked reuse reunite retard relic rein regulars registrar refunds racks racially pulses proofs predictive preached porous populist pigment percussion pelvic parting otter originate ordnance opaque oatmeal nonstop nirvana murderous motherhood morphine moods moan midday matured loosen lifespan lessen legality launcher landings kinky judas jai itching inward intruder insurgents infested improvised immaculate illiterate hybrids hauling haste hallmark gearing futuristic fulham flashbacks fascists eyebrow exiled exchanging eta envisioned entails enlist endemic ejected ecstatic eclectic echoing dyke dunes douche dopamine dixie div discontent discard designate delusion decidedly curfew crore cropped crispy contour conserve compiler commodore comm colossal collier collapses cobalt coasts closures cigars chopping chats chained carriages carpets butch buildup brokerage brochure brides bracelets birthplace bipartisan biker bazaar barrister bandit arid antitrust annals anguish ambiguity als affluent adorned adhesive wreath withheld wildfire widows whipping wheeled webpage weaponry wastewater wastes vineyards unfairly unbeaten tyrant torment topless thirteenth tailed swallowing surveyor sunflower suction subsidized steamer spinner sparse spaceship souvenir sos soften slump slapping sixties sensual screenings satirical santo ribbons revisit reptiles repealed reminders reefs rebellious realty rarity rapes purchaser promoters preserves portfolios porno plumber plentiful pigeons pertinent payout payload pasture parcels overrun opposes oncology occupancy noticeably nerds mums mischief metadata materially mastermind marketers magically lowers linebacker lends leaps lattice itch intrigue insertion infect incest implements ids idiotic hump hops hippie herbal hefty hayward harming handshake handheld gripping gourmet glare git giggles fumble forwarded fodder fleece flattened fins feudal felicity faculties exert estrogen equitable enquiries ems elm ebooks duff dresser discredit diagonal deductible decorating decorate crippling coyote counselors cookbook coils coatings clover clinging clapping cher centennial censor cavaliers carbs burr breached bordeaux bop barlow baffled avant assaulting archaic apron animations anecdotes anarchist analogous ammonia allowances afterlife affirmed yin widened whores westward watermelon wasp warped vie unilateral trucking treadmill taxable tat tammy takeoff tackled synth sweeney summarized stunts stumbling staffed spills spence smoother slay slamming shortcut sha sermons senseless saliva rubin ridges revert rescuing repent reinstated recycle rattle ramen pursuits prowess ponder pleasantly pip pinpoint phony pennies pedigree pedestal parkway pancake palate pacing outspoken outbreaks ostensibly olives oily obi nigger muffin moor mina masonry maroon lowry lighten learner landfill jab intervened interns ingenious improperly ignite ideologies iceberg hunts hostess hipster herpes heresy heaviest handgun graphite golfer goggles giggle genealogy geese frontline fourteenth fostering flashed fiercely fetched farmland faked evils evicted escalate enamel embraces elongated dyer dumps dui dreaded deli degrading davenport cupcake crusaders craze crackdown cords contradict continual conjecture compounded colonists collage coincided clerical catfish casing calming cadet byzantine burying breeder breaches bourne bonnet bois boilers blowjob biologist besieged bedside azure awaken asserting aroused appliance annuity agitated afar worldly wick watered washer volcanoes viva visitation vigilant upstate undeniable uncles unaffected troopers tombs toad textual teaming syllabus sweeps swam subpoena sturgeon studs steamed solicitors sling slew sleek slander sinful sincerity showcasing sheen shalt semifinals sculptor rotting rocker roasting ridley ridicule revered relativity regal redeemed rector rapists randomized radiator quieter prompts profiling prized prima pricey populace pizzas pistons picky pharmacist persisted peeled pebble partnering parlor pancreatic oysters ornamental orioles nemesis myrtle munitions motivating mods minnie milling milestones malice maize ludicrous loom lofty loaned lizzie likeness ligament libel latch junta jammed itchy issuance insanely inhibit ingram inflict infirmary hymns homophobia hinges hindsight hikes highness hardwood gon glazed garnered fumes folly fiesta fang exiting erratic ensued embryo embodied ebony dod divisive devout deem deceptive curled cures crumbs coveted coupe cooker cognition classmate charisma capitalize cams burglar bungalow brows boxed borderline bog blossoms blooded blends blazers bis bestseller benevolent bends beetles bearded bard atheists aspirin ascension armoured approving appellate angrily angola amplified amnesia adjourned adjective adherence acidic academies wrongful werewolf weld weirdo voyager vowel vibrating vandalism usefulness untreated ungrateful unfolding underdog uncanny unbiased turquoise treble toaster tilted threesome thematic temps temperate swans surveying steroid spoils spade solos solids smoky slogans signings siemens shrugged shiva scraping scarcely saviour saline roundabout rotated retrieval resided resembled relatable reclaimed rags racket quotas pyramids propeller prognosis pristine previews preferring precedence practised positivity portrays portraying plush playback plaid phased persuasion pathogens pastors optimize opioid norma nil negligent morales montage monsoon molten mitt millennial migraine microbial mich mentoring mend measles maverick mascara mane malignant mace lux lunchtime lulu limo licences leaflets latinos kiwi joyous jackass invoked invoke intrusive inhabit informant implanted hormonal hooper holistic hectic heartless headlights harmonic hardships hairstyle grudge grossly grimes grieve glover glide gemma fudge frantic fragmented flung flowed fling fatally farce exemptions excursion estimating eroded envelopes enraged electing eerie dun dreamt dole doggy disdain deterrent demonic degenerate deficient dashboard cutest cunts cranes cowards corvette comforts climates citadel circling christy centrally causal carver carb capsules canine cafes bullpen bowed bookings bonfire boating blooms blooming bloated bidders behaviours bailed assembling appointing ante anon annoyance alteration alba airbus agility afloat aero adept additive achieves yeh wrongs wits wingers wielding volt voicemail vents vaccinated upsets uplifting untold undermined towing thorpe tees teased takeaway synod syllable sweeter swapping supervise steaming stares stabilized spawning soc skincare skater simplistic sidelines sideline shred sensed seizing seams scumbag rowan rodents reversible republics rendezvous relish relapse reindeer reelection redundancy receptive quid pups psychopath psalms princesses primal prettier pretends premiered potion polluted photon pharaoh pervert perish pats parishes pamphlet outpatient ornament oilers observes oblivion nye nip narration napa mojo mirrored melon mellow meek medina measurable manifold manic mamma lifestyles knuckles kneeling jumpers jock irons intra intestinal insiders indexes hurley hinge heals healer hardcover hampered gunman grinder giraffe funerals fro fractions foundry forging forfeit flourished fleeting fil favours fag eyewitness exec eureka ethos escalation entrances enslaved endeavors emitted elective eaters earthly dodgy dictates deserts deploying dentists darcy dab cutie cramps couture countered counsellor cor celery ceasefire cautiously canonical calves bundled buggy brig blindly binder biases bergen berg benefiting bays baroque attendants assurances aromatic antagonist annoys amends alligator alleges alerted adored aba wrinkles woe whistles weirdest weekday viper vigilante valiant urinary uptown uniting unethical unanswered tractors toughness thine tendon tanning summaries strung strides streaks steaks startled stagnant soprano smug smackdown slug silhouette sidewalks sickening shoreline shite shelly shattering sequels selects seamless scuba scooby salads rushes routed rooster rollers roc resurgence reins regulates rebate reasoned raja rained raider quarrel proprietor prioritize presenters powdered plotted pious persists perjury penthouse patriarch pajamas paisley pacers overt outlining ode oblivious nurture myspace muzzle muir migrated midtown midterm membranes mammal mailbox luncheon lousy linger limbo latency lac labyrinth kyrie jamming intimidate insurgency instruct indigo incidental hydra hopped hooking hex heaps hamster hammers gunner goblin gloom glaring glaciers garth fungal fracking formatting fooling fleets flagged finalized filtration fairies extremism entrenched enhances engraving encoded emptied embodiment embargo effected dungeons doubting donut dodging docking dismantled digestion desserts delights degraded deadliest cursing crease coyotes cosy contra conquering computed commando cohesive clerks classed chunky chopper canning cancelling briefs bray bolster biopsy bey bastion barb ascending ans analytic allocate zipper writ winery wha wasps washes warships waffle venetian veg vacated unresolved unequal typo turk trademarks toxin totaling tolls tightening templates teaspoon taper taj surfer superstars subtly stormed stony starch stacking spat sonar siri sipping singled sighting shrug shading serenity selfless sclerosis scented sausages satanic rounder renders remnant regiments redesigned reassure reaper punishable priesthood prepaid prelude portals polarized piling piggy physicists perished periphery perfected peptide pedophile peat pax paramedics overtake orchid orbits omission ollie nods meddling margarita loo lobe leafy latte labrador kinder jug jog inverness inferno incur illuminate hurtful headphone hastily hallelujah gilded gastric gall fruitful fright footed flops flares fifteenth fiasco fanbase externally exporters exhaustive errands entrants enrich emery ecommerce downed dives disperse dips descendant depressive deductions daycare dans cultured coo conclusive compiling commune commended comedies colleen chateau cavities carnage cameraman camels calendars cadets burdens bulky bubba broaden brigadier bribes breathes bran boar blueberry blinking blinds blasphemy beige beak barbarians ballpark awakened auntie attentive aspiration ascended ami admiring adjunct zeppelin wreckage wearable wealthiest wacky viewpoints upscale unsettling unionist undue twat turnovers tubing truss tripoli transports tragedies tofu tights tightened thankyou terraces tending tempest tau sykes sunscreen stationery sporadic sorta solves smelly skates signifies shafts sequential sensations roundup retrospect retires responders repaid removable regimen recourse readable quotations purported pst proficient prettiest pooh ponies pollutants plywood pleases playbook pioneered physique perch pediatrics payback parades palaces oversees ovation opting occult nuke navigator navigating narrower narrated muller motorists modulation mockery mirage minions meow mentors mein mediator markedly mana mahogany lordship looming lipid lemons laced laborers keyword kelvin kart justifying jaguars infusion ineligible impulses improbable imitate husky hijacked hasty harms hangar greats grange generously freezes frameworks fountains footprints flips feral fay extracting extortion exporter excite eradicate embryos electrodes dyes draper dossier doodle doctrines dishwasher detox denote dei daredevil dangling crumbling crumble coworker corrective consular construed congenital compulsive complexion commuting collide clipped clinch cholera chilli cheddar chariot chai cello cairns burrows bumping brigades breaths boko boils bloodshed bitterly billboards believable beards bargains audits assam ascertain arrays archers angered alienated airfield afflicted adversary acquires aching acclaim zeal worshipped withhold whine whim watchers waller waldo virgins ventured vantage uptake unsolved unmanned unintended topography tinker timers terminator tenders tam swimsuit stung stoner stills standout squire squats spoons splinter specialize spanking solace skid sinus sightings showcased shabby securely seasoning scot scandalous salted rupture rosy rips rhine retake resale rem reiterated regents refine reckoning recite recital ramps quadrant puzzled puke proverbs prem postcards pore polymers polishing phoned pap orbiting multiplied misled minimalist medley mayoral marries manifested leveled legions leggings legalized leftists lawless joked jerks jacked indexed horrid hooded harass gunners grotesque grizzly goldfish glaze gathers fray frail forearm flooring fishy finder eyesight excused esteemed epitome entropy dwellers dune dreamer dignified diffuse differed departures degrade defunct decimal dashed dae cutters crawled crates cramped conveyor constraint conduit compel cohesion clogged climbers cheaply charters budding brittle booths boomer boldly boasting boardwalk bedrock barbarian badminton axel assorted assigning assay arenas ardent archival anomalies annotated analogue amplitude almonds allotted airspace adamant aches youngster waterfalls wasteful vulcan visualize venerable vanishing utilizes uplift unsuitable unprepared unlocking unison undead ubuntu tweak trident tributes triangles trembling transverse trainees tote tornadoes tinted thinly syringe sweaters straighten sourcing sob snuck snag smokey simmer silica shipyard shaded seventies serene seminal sectarian secession scarred saver sai rookies rioting richly retreating restrain recovers rallied raiding raccoon qualifiers quaint proclaim pretext precarious potency polio poignant placements picket petit pendulum parsley parasitic outweigh numbering normalized nonlinear nighttime nervously nephews nagging mutiny musically monoxide monologue minimizing midwife midget merciful martini lymphoma lucid lowly literate limitless lew leans latent lacey junkie invoice inventing inserting injure inhuman incense impulsive impetus imaginable hydrated huts heller hedges harshly guineas gruesome grasses granger grader genders geeks frontiers fret formative flushed flatter flanked fixation firepower fingertips fern faithfully expansions evoke escalating ensign encompass emptiness dogma divisional ditched distal dialysis dharma deposed dashing customize crucified crotch cravings convicts constructs concerted competency comma coercion clinicians chevron cherries camped breweries bravely blurry blower blazer biz benchmarks beech battled barbed barbaric banjo audacity astonished assertions antennas angled alfredo agendas afternoons adversely abound abort wrongdoing worldview wiggle whaling welded wannabe vividly visceral veiled veggie undisputed typewriter tragically tortoise toasted sunken strategist stemming starship stair spurred spores speechless sped sorority snoring snails smallpox slaying silky shorty serviced serotonin sediments secretive scanners riviera richness revoke restraints resigning reputed repressed replicated reload reforming recruiter reckoned realist railing quay puddle prussian protracted projectile powering potty penetrated pelvis pellets paternal packer overcame outage orthodoxy ordinarily orchestral orb nuanced nouns nonfiction motifs morbid moi missy microscopy mercenary meditate maxi matilda maneuvers maestro macho lured longitude licked librarians legalize kosher knack kinase khalifa inversion inventive infidelity inducted humbled howling hover hornets homie heroism helix hatched hamper gunpowder grounding groin golfers godly germain gals fruity frown foreground forcefully fledged fitch fad facets exposures expel excise eternally etched estuary equator electors dodger distilled disparate dismay dismal dialects dex detriment dehydrated daphne dank curing crouch convex concerto complicate collided clothed claimants charley casket cartilage camper calmed bytes burrito brothel blanks blacksmith blacked bison birdie bios billings basins bane bandwagon auditing attaching assortment artisan arcs apathy angst advisable adverts adopts activating yelp yachts wigs widest widen weekdays webinar uncut ultimatum tweed troupe trickle triathlon tracts towering timid tiers throwback thorns teal tabloid swedes summertime suede subsection submissive studded straws strata strangest stomp stag spoiling spines spectra sod snowflake snipers snare smoothie slum sluggish slade showcases sharper shan seasonally scrum scaring sauna sama sag revisited residues rescues reptile regency refreshed rees realtor rapping rai quilt pundits prototypes prodigy prod premieres preachers pounded platter phosphorus pesticide payoff patterned pastel oversaw oft nitrate nectar narrowing modernity modelled migrating marginally maids mach lefty leach lament kilos judo jellyfish intolerant inhale inflatable infiltrate inference inbound impeccable immersive hypnosis hoe hens heinous hedgehog heartland headmaster guideline grooves grasping gowns gospels giggling geologic gardeners frat fluoride floppy flashy firsthand fictitious fiancee fathom farmed extant excursions excavated emit emigration emeritus elevations easing eased donny disagrees dickhead dependable dandy dal cypress cruisers crochet cricketer complied commend commencing combating collagen colby chipped chemo chemists charmed cessation cemented ceases campers budgeting brood brighten bridging borrower bony bona bolted bologna bikers biennial behaves balm badgers awkwardly aversion avenge auditory auditors attest asparagus artisans arterial archery anus antidote alum alkaline ahem additives abusers yearning woodlands wis winnings wildest whirlwind whew wept wavy warmly waive voyages volley voicing vigil urn upkeep unmarked unloading unload uneducated underside turkeys tumbling tubular trays toro titties tickle thumbnail thistle thirties tester terrier tenderness taping tapestry tak syllables strangled stepfather stallion sprinkled spectre specifies spartans softened skewed sidekick shun shadowy sens semifinal seduce secluded saddest saddened rubs rolf ritz rigs rightfully rewind revolve requisite reopening renewing relive reinforces reflexes refill recurrent rectangle recount recon rations rallying rabies quantify psychosis plutonium plethora pitiful perched peeling peeing paternity pastures paralympic overlay orgy offside nudes nozzle nocturnal nigh nevermind netting naw mugs muffins moustache modesty meticulous memorials melodic mayonnaise marshals marseille marlins luminous loophole logistical lizards liberate leakage lakh ladders kneel kilograms kayak jargon intimately insidious impacting ifs hitters hitman hem hawking hanger greener grassy gladstone gibbons gangsters frowned fours forte forceful fonts flattered firewall euphoria estranged enigma endorsing emo embroidery eastward drugged drags disrupting dismantle diagnoses derogatory denounce delusions deceit cyanide cuffs critiques contrasted consumes consensual confines conducive commandant cleans chewed chemically catheter caregivers cabaret bulge brewster branching braid blight biologists bas bandage ascend arched appalled apiece amassed worded wight watercolor warcraft waivers waiters waffles vox virtuous vernacular valor untitled uninsured unfounded truthfully trimming triad townships torturing tong threaded telescopes taker sympathies summarize subtitle stricter stretcher stiles staffs staffers sprouts spiked speedway spamming sorrows sniffing sludge sled sizeable sissy shone shielding shaker seductive scrambling sash rudd rotational roofing ripper resorted renegade remastered relational redhead recounts pussies puncture pulpit pueblo proto prologue proctor prefix pollock polled pollard polk poked plagiarism pesos pedals partake parchment pantry overland notebooks nitro newt neurology nebula musicals moot molded metaphors messes mani mam lovable lotto looms lobbyists lifeline lifeless liberating leaping lambs lair lacy justifies juggling itinerary isolating intestine inorganic injecting ingenuity implicitly imp ignited humming horde hoard hawthorn gunmen gracefully goth glorified glam girly gated franks forts formulate firmware filmmaking feats fanatic fakes equities endanger embryonic eel earners dung dummies dukes droid drenched dreamy downgrade domino dislikes discern diligent deletion deities deb curses culminated cryptic crucible countrymen corny converge comical clout cloning cheeses cheater budge bubbling bowled beggars batches basing backers assures assigns arsenic aroma wilt whopping whiff weiner versed unveiling unsettled unbroken triumphs tint thingy testifying tempt takers synergy superpower straining storylines stoppage stitched squirt southbound snowfall smuggled sketchy signify shoving shepherds shatter shaman sexiest sewers sevens setbacks servicemen serge seduction seaweed scrubs sabine rims richter reverence relieving redwood reciprocal racers puma prosthetic prospectus prejudices pours ploy pints pictorial payer pantheon panicking padres padded overturn ovens outlawed obscured nurturing nudge northward nom nicknames negotiable mounds mislead mindless methyl merch menstrual memorize melee medalist mavericks maniac madman lodges litres lineman levied leveling lear laureate knuckle kiddo jesuit ire inventors intestines intangible inserts ich hye haunts hanks handlers gunshots grappling grandeur giddy gators galley gage fullback fuji fruition frivolous folders fishery filings feces fashions familial erroneous erm envious enlighten enactment eighties drumming distillery dialogues despised deflection dares cyborg curvature crunchy crooks cripple cretaceous creams craftsman convection conflicted configured competes combatants colouring coldest clientele clam chronology choral cheesecake chases cemeteries catalytic carbonate calamity breathed boroughs boasted beheaded bathe awakens auspices att ars armory armistice analysing ailments adoptive accomplice abrasive yellowish woodwork wield whistling wheeling vowels vertex vertebrae uniqueness unbalanced trot trashed transistor tramp tonne tome timeout tic theses takin synonyms symmetric swallows surfers suggestive sufferers subversive substrates stipulated stemmed stalked staining staggered someones soma smiths smacked slider skiers skateboard shamed septic seneca sender seeding scoreboard schoolboy sassy saffron rowdy robberies rin reusable remanded redirect recruiters ras rambling queues purest publicized propane prolong probing primetime plow playhouse pave pauses paparazzi panoramic pamphlets outcry outback organisers nee movers mover moths modernist mingle migratory mercantile medial magnolia loudest lorry looted loco lice levant lawns laguna lagging kink kilometre kali jingle jerking ionic interfered interacts inquest indecent indebted hui horsemen hookers hindered hermit herds handcuffs gums guesses goons golfing goldsmith geologist genitals gazing gallant fragrant forwarding forensics flake fifties ferocious fend feeble fallacy fairytale eyeballs eth eras equatorial entail emperors emitting eminence eloquent elliptical drawbacks drawback dominique disarm directives detain deformed defiant debacle cutoff crusader crickets crafty cot conqueror condemns compost complying commuters clutter clarifying chihuahua chico cartwright carousel cardigan carcass captives caliphate calibre bunnies brownie bouts botched boner bling bled bile backlog babysitter aunts armchair applauded apostolic antigen anatomical ambushed alchemy achievable absurdity whoop warmest waged volts vocation vids vaults utensils unworthy unveil undecided tutoring topology tentacles telly swoop swayed stiffness staunch sprays spiderman sockets slums slumber slabs skyscraper skier sizing showered shielded seaman scraped satisfies rung rudder rodent revamp resigns researches repel relocating refinement referrals recurrence recounted recapture rattling rancho primates polka platonic payers patrolling partridge palsy operas opal onslaught obscurity oblique northbound nominating newbie multiplier misogyny millie militias meteorite meningitis meatballs manure mansions lymph lyme lupus linden limousine lien legislator launchers lanterns judgmental janitor jails insurgent imposes imitating hypotheses huskies hooray homeowner heartache haute hades gunpoint gnome giver gis germ gearbox frosty footnotes fondly fluff flask flaps fireman favorably fanfare fanatics faiths expanse ethereal equestrian equate enlarge dries downwards downtime docked dissenting diff detour detergent deranged deplorable demeanor defer damning curiously cupid criticise craftsmen courteous cougars correlate consort confronts conformity coincides clockwork clockwise climatic cheetah chainsaw cereals canceling bundy bummer bubbly brisk booted blowout blocker blinding blatantly bespoke bein bassist backside asteroids arisen aptitude appease ani anew anecdote alloys airy agrarian affirm ado acidity zulu zoology zest workplaces whips weasel watery watchdog wasteland warms vests variously unravel uniformly unearthed undergoes tracer touted tori tangent sweatshirt swag sulfate stinks stead stagnation sprite sprinter sprawling sorely som sobriety soaps sneeze sluts slag skis signage shrub shopper scourge scholastic sauces sacrament rugs rotations ridiculed riddled rewritten reviving resonate repentance renounce remission relays rejoin redo recorders recoil rainbows ragged raffle radiology purified pumpkins prophetic prequel plump plume playlists photons perverted perverse perpetuate perk patched paramedic palpable ousted ornate originates orgasms oculus obedient nutty nuclei notoriety nodding motorbike mortals molding millennia milking marbles mammalian magma lumps liturgy liters lifeboat lewd lettering labourers kilometer keel johannes iodine invasions intersect indulgence impromptu imposition hounds henley hays hammering gymnasium groundwork grizzlies grinning glossary glittering glimpses gladiator gimmick germanic gentry gator gaping furiously frequented forgery foggy fielder fibrosis fibres femme fated farts excelled exaggerate evo epoch entourage enclave embodies dystopian drier downturn disclosing devotees devise destroyers derry deprive deepening deepen cushions craven crammed courtship counteract coolant confer complicit complacent comets clot clipping chute chests chandelier cert celeste cayman carton caricature carefree captions cabs browsers brownies briefed breathless breakdowns breakaway bitching batted baseman backseat bachelors augment assertive artefacts analyzes amaze algebraic airway agreeable agitation aerobic admirer waterway wares vulture uttered unloaded unionists uniformed undertaker unbeatable unattended turnpike tulip tripod tout timelines throughput thaw testicles terminus telephones tankers tampering tamara tacky swears sulphur suckers streamline stamping stalling spelt souvenirs soothe soles sobs snowball slur sleepless slashed slant sixers sitter shrunk shelling shaggy sewn scorers samba sadistic saber rhinos revising revamped ret respite repulsive rename refunded reconciled recognises rebates prepping posse popularly plucked playa plastered plaques pharmacies perilous passover pant padding overdrive nutritious nook neglecting nativity nag moors mobilize midterms microbes menacing melanoma matrices masturbate marquee makeshift locus laughable kinks juveniles jokingly insolvency indexing impunity improv hydration howl hopelessly hookup heres heaters handbags grievous gist geothermal genoa fringes frees foresee floss flannel firth fireball finesse ferries fermented fates facet entangled emphasised eels drinker draped doomsday dispersion disabling dilute dictators deport demolish delicacy defying davy craziest cowan cornered conveying conte concur composure collars codex coasters clocked cleverly cleopatra cicero charting castor carp bums bumpy bullion bruising bruise britt britannia branched boa bigot biggie basque barometer bagged bagel attaining arduous announcers andromeda allege alcoholics aeroplane adventurer adjectives activates abstinence absorbs aborted yorkers wildfires wildcard wiener weakly vendetta vehemently valet upholding unspoken unsigned unforeseen uncharted tyne twinkle tormented timbers teas tarzan swirling surpassing superseded stupidest stewards stardust starboard specifying slaps skim shutters shroud shilling shawl selector seine seduced seconded scariest sayings salle sabres rivalries rectify reconnect ravaged ration rapture rapport proximal pronoun promenade prefecture pranks possessive pom pickled piazza pensioners pelicans pebbles pathogen passer parmesan palladium paces ova orphaned nifty nerdy mutilation mustered motivates mor miserably minimise madly libs lei leech laziness lauded ironman inertia incumbents inciting humbly hotspot hone hogs hilly helpers hardness gyms grossed greyhound grate grapefruit glanced garnet furthest frontman fostered footnote flammable felon euthanasia esoteric eruptions ers envision enrolling embody dwarfs doughnut doubly divergence dishonesty disgraced digger devour desolate departs denoted deflect defaults deceiving custard croft criticizes cranberry councilman conveys contiguous conner connectors congested condone combs coliseum clutching clinched climber clergyman circulate circled childs chauffeur chatted chakra centrist cavalier cartels capacitor canteen calibrated busts bouncy bounces boulders bombarded beggar battalions barons bakers autoimmune appoints animosity anemia anecdotal anarchists amin admirers accolades absentee zoned zee yogi wrapper workflow windmill whistler westerners walkway viscount vigilance vertigo uproar unorthodox unfolded undeniably tycoon tsar tropics tot tod timeframe thumping thrills thong theta theorist swirl swagger succumbed strut strippers storming stepmother stalks squarely sportsman spinoff socialize snowman shrines shreds shorthand shortcuts shillings sheath severance seniority sar ruse ruptured rundown rosary retreats resorting renters remodeling receptions realises rattled purchasers propensity propel procure probate prenatal politico poisons pleads pitted pears painless overtly ovaries outlaws orchards opus ono nugget nuances neuron nelly napkin mutilated mol mobs menopause martyrdom manhood loyalists loathing lighted letterman laird lager knitted kern kennel intensify inspecting inpatient infer incision horseshoe hordes hamstring hackney groomed greenfield geniuses gabby forsaken foresight foothills firewood fenced favoring fatality fable eyeliner eyelids eyeing evolves epiphany endgame embarking elixir dynamo diversify devotional descends deducted cyclical cyclic curt cumbersome contends composites cockroach clutches cliche chipping cavendish carte carers camo bustling budgetary brasil bottling bordered bluegrass blackjack biotech bigfoot ballast ballads bailout baggy autopilot aunty attrition attested astronomer apologizes anorexia amplify altitudes alienation alderman zenith wounding worsening willed widowed whooping weathered warship utopian utilised unsecured unites unifying unfolds unchecked tweaks tutors turrets turd trumpets tributary torpedoes torches tombstone thwarted thresholds thrash textured temperance taser tapered tablespoon swaps swamps suspending supersonic stoic starry stairway solidly snuff skit skips singleton sickle shutout shrapnel showering shortening shellfish sharpen sever settler scarves saxophone sax samaritan romances rife retirees replays renewables reigned regenerate redress recreated raving ravine ratchet raptor rana racking quaker quadruple putt provost provenance protectors proponent prog primed powders poaching ply pixie pitfalls peptides pegasus overwhelm overseen outburst opposites oof omnibus nightlife newsroom necklaces naturalist nameless mulberry mucus movable moo monograph monies molested mobilized mink masse marshes machete lollipop lilies lev layouts lander labelling kindred jus juniper jigsaw isotope interplay insignia incubation incline impedance impeached hyperbolic hornet hogg hitherto hijab hast hashtags harmonious halal hailing gusts grunt grievance governs goliath glitches gents gent gambler fueling fouls fortitude formality footy flanks filly exchequer exalted entice enchanting emergent embassies embankment elaborated edging eau drizzle doughnuts dons distraught disorderly disbanded deluded curvy cults crushes crunching crept cranky coz corrugated corolla contrived conserved coles clique circumvent cid chore caviar caveat carrick carcinoma carat cancerous byte buyout buttocks burnout brewed bowing bombshell bertha bayonet battleship axial awoke authorship auctioneer attainment aqueous anthrax amps allure aisles airstrikes affirming acetate abba whitehead whit wetland warring venting vacate unwell unwelcome unplanned tranquil trampoline touchy thrice thinning tay stylistic stuffs stroking stoop stomping stimulates steadfast starlight spleen speciality spades sorcery sorcerer someplace soggy slicing skaters showroom shocker shivering sheriffs sedentary sects sculpted rewriting reverted refute refineries recited ranting raisins quests puns proverb primate prentice powerfully potts postmaster postings pont plating pinched pickups phew periodical pasha parlour pandas pancreas overtaken ordinances ombudsman nukes nosed nineties newfound nada murals multiples mortars monarchs mohawk moderated mitigating messengers ment meng medics masonic manifests lovingly louvre lobes linkage lecturing lecturers lark jobless jinx italics innocents inhumane inflamed induces impede idealistic ide hypocrites hurried hurling het hazy hater hammock habitual growl grouse gripped grilling grating googled gliding giveaways ghostly geologists gauntlet furnish fondness fluke finisher fave eyeshadow ere effortless dwarves dumber downgraded doth diss dispersal depletion delve decipher decaying dak cuddly cuckoo crossword crazed cram coulter cordon contextual contended conceding closeness claimant chromium chime chastity chairmen carney cantor candies bullish bugging briefings bodyguards blueprints bayou barns backstory avian avert atrocious asymmetric arming animate adhesion actin accrued accords abuser zoos worsened wiz wai wafer vouch viscosity viewership veneer valuations uploads upheaval unmatched undermines tweaking tung treachery toxicology templar tele tectonic tapering tantrum tanned synonym supernova suitably sugary steered stately standoff stampede soulful sonata slowest skillful sizzling sighed shippers shetland shay scorn schema scammers retinal resultant resonant resolves reiterate rehearsing reformers reformer redneck rabid quirk quail puzzling puffy proverbial prophecies pressuring pluck planks pinning pigments peroxide penance overloaded observance nomadic negotiator narrows moira modernism moderates modal moans millimeter mediate maximizing masking martins mak macon lube lockout likened lids liang lenient lat lactose kinship kilo juror juries invests innovate inept incubator inaction imagines hypnotic hippo hegemony harem hallways hails habitable grossing grids grandchild golds garages gamblers foreword forbids foraging focussed flotation firefly fancied eyre etching epilogue endearing duplex duality drinkers dowry diners diligently dieting devolved debatable dazed darkened cynicism cummins concierge commotion coates clams chipotle chaser burdened bummed brownish bowlers booing blunder blockers blacklist bhai betraying bathed banded bal baffling audited astray astral approvals anxieties antisocial angelic amplifiers allotment adhering adherents acutely acer abode yak wrinkle workable woof wondrous whomever wedges uva untimely unharmed umpires twigs tungsten treasured trailed tilting throbbing tarot surcharge summarizes stumps strives strikingly strenuous stockpile stitching stinky sprang spotless somethings snippet slutty slurs sera separatist sentient seedlings secures secs seawater scoreless schematic scents salient runways rethinking retainer restricts resolute resists relinquish rei reels reciting reaffirmed readership rants professed premiers predictor pinto piedmont perm pedagogy peaking patsy patriarchy partitions parramatta pallet overruled overpriced overlooks overgrown orchids orally ora omen neutralize neuronal neonatal nab murky muck mouthpiece motorized molds moat minding midwestern mediums mediocrity maturing massacres massacred massa leaflet lasagna lamented laces kant jagged isotopes insides inhibits inhalation informally inferred increments incite identifier hunk huff hoist hiya hives hickory headers hangout handouts gunned grub groan greets grated grapple gauges galilee fronted freshness fraught forage footwork flared figurative fickle ferns femininity feline fainted eyelashes excesses evoked ethnically enticing emigrated dredging dormitory dodged dobson disapprove detonated deodorant delinquent decisively dah cyst custodian crutches crocodiles criminally creme cookery contraband contesting consented confluence confesses condos comforted clashed clarinet cipher churning chaps cashmere cancels cadence burgeoning brunt breezy bracing bouncer bearers beacons barrie bah backups autos autographs atypical atrium assuring artistry arousal armada aptly ancients amuse adjutant adhered adaptable wynn wrestled wishful whisk wailing vibrator vetting vases unplugged umbrellas tuxedo trespass topper tolerable tenacity tellin superhuman sully stochastic stings stench sprout spout spire spectacles sparring spanned sous solder snowflakes smuggle slalom shunned shudder shrewd shirtless shipwreck shambles secretion screeching schooled scapegoat salaam rut rower roundtable reworked revel renown reassured quill pug protester porridge polynomial polyester pointy pneumatic plugging pia perils partisans pardoned pang padre paddock outfield organiser omissions occupant observable notary nightfall nightclubs mules mou mora momentous mimics milligrams mig midsummer mayan mattresses mantis manganese macaroni loopholes logistic lobbied loathe lister limelight lilac levers leveraged landowner kiln judgements iterations ita intruders interacted inhibited ingested indulging immunology humankind homicides hologram hikers hijack hickey hectare harmonies handball gurney gully groovy grandkids graces goon glimmer gestapo genomic galore fugitives frugal franc fosters folio flurry fleas fives fission firemen fanning exhale ethically esquire envisaged enigmatic enacting dusted ducts dizziness dispense diseased dill derailed depictions defied daw dahl cyclops cuddling crusher cowardice courting corrosive contours conspiring conspired coerced clerics clapped championed celebs caregiver canes brooding bree bowers bora bookshop bethel backfire attaches amounting alters alluded affliction adoration abundantly abstracts wrenching whimsical whence warlord vultures violinist vial valuables unlicensed universes unfriendly underlined undercut tumours tufts trope transcend trackers tort tonga todays tingling tiki thrives thermostat tangle tactile tabletop syphilis sweats supermodel subtract subdivided stuttering staffer sporty spoof spoilt spindle sparsely soups solstice snug snowing snitch snapshots smugglers slowdown sloth skunk sine signaled sidelined shockingly sheik sensei semblance seater seamlessly schoolgirl scant sampler sabha rouse rook roo rockers riffs retaliate restarted repo reliever rebuttal rebuke rearing raps purgatory pullman pseudonym prays postman plunder plenary plat planter pinball phobia pesky pellet pell peeps peed pedophilia patchwork pastime parable palliative overthrown oiled ogre oblige nurtured nostrils normative nominally nellie namesake mutated munster mozzarella mower mow mot monopolies monastic mismatch medusa medallion maximise marguerite magicians macintosh lurk loosing lobbyist loader livery littered lifetimes licks lexicon lawfully lakeside junctions jig jerky jeopardize jagger ironing invoking impeach illegals idealism hurst humanoid horoscope hoods homers hoarding hinting hijacking hereafter hemorrhage heathen hearth haw happenings hae gypsies gust gullible grille gleaming gambit forza footer fob flimsy flicker fledgling fiend eyeball evangelist epoxy elicit elasticity egregious egos edict dusting droplets doves dory dork ditches dissident dispel dismisses detects derelict delegated deems decreed custodial crypt crores creditor creatively craziness coy cordial copious conjure conical concealing compulsion clit clasp cheques checkers chameleon causation catered catalysts caster cashed campfire callers calculates burrow burlesque brazen bonkers binoculars bien bewildered bennet batters bashed ballerina bac audiobook attainable astute arias anointed alibi alf addictions actuality acoustics abolishing yoke wronged wren wrecks wayward watchful verifying valentines unwise unwind unveils unlawfully unicorns ultrasonic ulcers tripled tourney totem tonal toggle tiered tenets swells subtlety strolling stopper stomachs steamy stardom splashing soybean softening smeared shrinks shiv servings scrubbing sceptical scarecrow savoy salmonella rout riggs revere reused retrograde retailing resumption respondent remixes remit reinstate reeling redefine propagate prevails prefect potentials plough planters placenta pinot piety persuading percentile peppermint pane overriding outings outcast outages orthopedic oftentimes obstruct nuance nit nieces netball mussels mowing mouthed motley mongolian mixtures miniseries midwives marred markup marathons luxuries luv lumen lumbar lukewarm lug lonesome lis ligaments leviathan laminated joss johnnie irritable invoices interrupts interlude initiates inflicting inert indulgent incoherent impart illuminati illogical heyday heron harman guerrillas grime gravely goers glider gilt ger genitalia gait fuselage frigate fresco fra foyer flemish filament fairest fairer expressway exiles exerted exempted enrolment emphatic dwindling dreamers doubtless dissidents dispensing dispensary diminutive dichotomy diaphragm deduct cursor crowning crisps cricketers crazier consonant conforming coherence clustered cloths chuckles caters cate canons canister campsite butte bunkers bugged briefcase boyhood booed bollocks blackness biographer benefactor beater baseless barricade avenger auspicious auf atonement assailant ares anxiously angelica aloha alimony accordion zeta willful whiting webs wearer waxed videotape viceroy venomous vegans veal vaulted valuing unruly undoing tweaked tunic tundra tribunals toolkit toms tiresome tirelessly tinged taxonomy tact swaying supra subgroup stub stroller strewn steeped statehood spits spinners spied specter sparking spank soliciting snout sloping slipper slimy skillet silverware silencing shingles shelled sexton sentry scribe scorching rotates resonates repressive repealing remedial remarried reddy recoveries rationally pursues purged puffs pry prudential prudence proxies procured precincts postmodern popes pondering piercings penalized organizes oldies oda octave octane novella newborns neurotic netted nascent naps muppet munch mulligan mullen morgue moratorium momentary mite migraines memorized medallist massages marge mackerel machining lullaby lull lesion lass lakhs keenly jive irritate inked injustices inhaled ingrained importer hurled humiliate huddle hoy howdy housework hobo hilltop hesitated henceforth hatchet harrow hairstyles haiku gunning guilds guernsey goddesses gendered gallows gags gable frighten foregoing flicks fished fingered felicia fared evokes enclosures emptying earring duplicated duped dropout dreary draught diverting distort dissolving dispatches dispatcher disallowed desi derail densities denouncing debtor dada currie crossfire creeks credence cornerback cooperated constants confessing comms cocoon civilised chivalry checker channeling champaign certify cavern cautioned catalogs cashing capping brochures brie bridesmaid braided bowels blushing bleep blaster bitchy beset bassett basilica barre automate arcadia antelope aneurysm amman amazes aloft alamo airflow ailing aga acorn yawn willfully voiceover verbatim ushered upped upland unify unholy unfaithful tum tubs tron trimester trashy trampled trafficked totalling toner tiniest thyme thence tenancy telecast summoning subbed stinging steamship squeaky sponges sparkly southward sociopath slotted sledge slashing skeptics sidebar shortlist sharpened shank seatbelt scripting scorched scheming scarring sacking rosters roper roosters romano robins rioters rigor revue resented refuted reared rascal rarest ranchers rabbis quorum purses purposeful publicist pubic primordial poplar ponytail polygamy polluting planar penchant pembroke pelican pegged pathfinder paraphrase pacifist oxidative outlying outlandish otters oncoming omit obtainable nouveau nomad nimble nicks nauseous mysticism motorist mort morph moles mogul mistook minimally mimicking longed loner lockers limerick lifeguard layoffs lawmaker landfall lancet koi keg issuer innovators infringing hunch humanist horseman holster hinged hells heiress headlining harrowing handset handcuffed hairline haircuts gymnast gratifying gorillas ghastly gan fuses functioned frau fraternal fouled forfeited forbidding foothold flexing fink feisty feeders faucet failings exes equine engulfed emphasise emailing elitist ejection eczema drugstore dolce dissipated dilution dexterity destitute deflected decrees decimated dainty cystic curtailed cubicle crusades creole correlates coon compress cloves cloned clearances circuitry churn charred cellulose casserole cartoonist carlin cardiology callous butchers busty brine bos bootleg boosters bohemia bluntly blob blisters bellows beets banish backpacks averted ard aortic ambulances alp allegory alfa alchemist airliner aggregates affections abstain abnormally zeros yuck yakuza xenophobic xenophobia worsen wildcat whiplash weirdly waging wad vibrate ventral valkyrie vail unitary unclean tumultuous truffle tres transpired townhouse tortilla tins ticked thwart thirdly talisman tagline tabernacle sympathize syed surgically sumo succumb subdue stylized stow stimulant sprints spooked spar solvents solidified solicit soared snippets slough skirmish shuffling serpentine semis scrappy scrapping saucer sari salvaged sae rooftops rollout ringer resurrect requiem reinvent reimburse rehearsed regroup regaining rah rages raged quarries quack purify pundit protruding profanity portman pompous polarity plunging payouts parkland palatable nonviolent nib needlessly nave moniker modestly mobiles mites mistrust minivan mime millers maximal masterful marketable mannequin mainstay mainline mahatma mage lynx lynching loyalties linn libido leaky lambda kam jesuits jest ism islander insofar inns innocuous inks inhibiting incognito impurities impala humbling hues housemates hoof homegrown hertz hepatic hatching harsher gout goodyear gills fuzz furnaces foodie flutter flamingo flamboyant flak fillers fer fedora fatter fateful farthest executes excitedly ester equates epithelial energized endocrine earbuds dutchman dribble downer donkeys ditching distancing discharges diode dialing dey devolution deviate deus detonation deepened decked deans curving curricular cremation countering cortical corral corals coney conductive colossus coalitions clouded closets clipper cleanser chimes childless chao chalet cauldron castes carpenters caged broadening brim brill breton boomerang blokes blanco biceps beavers beagle beaded barges bandages averse ascot apologised antiquated anesthetic ancillary analyzer amphibious aloe almanac alleys ais aegis adrift zig woolly willpower whey waning wallpapers wading vetted vehicular unwritten unskilled undivided uncovering twister triplets tremor trams ticketing thoracic tendered teeny tailoring syndicated swede surveyors surges suffix sues subunit stools standstill stabs sprinkler springtime splendor somber smoothies smog slugs ska sinned shiver shards shackles secondhand schiller rump ruff reverses retracted restores renovate reimbursed regretting redacted rarer quizzes queuing quark qin punter pruning protons propped prejudiced plankton phenotype petting perplexed pastries parochial paragon overcast ostrich opioids observant ninjas niches narcissism napkins motherland morn mons misused mistreated minion minimized melodrama meager masquerade mags lubricant liturgical ligand leisurely leapt kidnappers jag interferes instigated insistent incendiary inactivity impediment hotspur hiss hiccups heretics glorify globes gasping fuelled frosting freighter fractional flax fifths fiduciary fervor feathered fearsome fastball expedite exclaimed excites errand emu emir eastbound duplicates ducking drooling doorbell doable divas dismissive devoured desist deluge delicately defiantly decoding cusp curators crux crowding crossbow cropping cremated crayon cools convoluted compendium clarendon chuckled centurion catalogues cannibal calmer bribed bosom bonanza bod bistro bigoted biggs beet barter bacterium azalea asterisk assimilate asp arrears argus antichrist albino affords acreage yolk yawning yam winch westerly westbound weakens wanders wainwright victimized vetoed unpack undefined undated trove trillions tremble toothed tireless tenacious tarmac symbolizes symbolize swelled swami sus supremely sunsets summits stringer streetcar streamer strangle stinking stave stalemate squishy spewing spares snuggle snipe sneaks smoothing smirk smashes sleepers sleazy shotguns shortstop shoddy sedition seaboard scrimmage scrabble scooped sanctity saltwater rupee rubles roscoe rheumatoid replenish remodeled rammed radiance promos precursors ported polygon poise plumbers petitioned petal perfecting penicillin pausing obtuse obtains obstetrics nutmeg notched muses muppets muffled mortuary monochrome mongols monde mocks misfits milder merle merciless maud mannered magneto magnate macs lightening levelled lees lectured lashing kos koala kip khaki junkies jimmie jetty jeanette jackman intrepid integrates instalment insatiable impotent idyllic hutch horner horned honed holed hoa hippies hideout hearsay headway hap hajj grassland graciously goody gnu glances genomes garnish fussy fruitless friar forties forgave forfeiture foray flavoured fixer fisk fiberglass fervent federalist fas extinguish evasive evaporated escrow erasing enshrined enriching emulation ecu ebb earths dumbledore drool dredge draco divorces discreetly diced deviations detectable derivation depraved demoted defies decoy decadent curricula curran cucumbers cramp covent convene contending consummate consenting conquests coinage coffins coexist cob cleaver clearest clamps causeway canyons campground cadre cabal burials bunting bulletins brooch broadened boundless botanic bookmark bleeds bleaching bibles bastille balconies backfired auctioned ascribed armament anvil aggregated admins acquittal zoological yew yanks wraith wot wobbly widower wealthier watcher warhead walnuts wag vigor vee varnish ute untrained uniformity undetected ulcer twig trusty truncated toot toon tomography toil tiff ticker tian terminally tensor tasteless tas takedown syn sumatra suitcases sui subversion stumbles stuffy stingy steamboat starling squadrons sprained splashed sores solemnly snooker smacks slumped sickly showbiz servitude secularism scion schooner scavenger scaffold russel rumoured rondo roared ripples ria retract restrooms resounding reprints regularity redding reclaiming rancher radiating racked puss profiled priory pricks prickly preorder preclude pointe pinching piloted piccolo pheasant petrified pertains pedophiles parton paintball olfactory obeying numerals notifying nested natured nats modernize mixers milkshake migrations meditating mays maximus masons mariner manoeuvre manhunt maltese magnetism luz loyalist locator licensee kebab juncture jarring jailbreak ionization invariant inundated insular inhaling infringed informants incurable incessant hydrate hove handguns halting hallowed groupings gosling giro gentile gallop furthering fullness frosted fronting friendlies frauds forested forbade flocks flirty fingering fielded fewest fancies faintly evocative erode eradicated ensues endeavours emanating dugout dubstep dragonfly dorado dispenser dislocated dilemmas devious deviant desolation defenseman defected daybreak dawned cuttings curate crock craters cortisol corset convoys contagion configure confetti conf complicity commandos clustering civility cheaters ceded cathode bystanders byproduct burners bulging braced boycotting bowser boos bookstores boggling bode blot bloods bleached biopic bigots beaming bantu banco bagels backdoor babysit atrocity assent annuities amour ammonium alienate aerosol adjusts zed wobble wither withdraws winn whereupon weirder waxing warheads veer vas vapour vanishes uterine unhinged umbilical tutu trekking transmits threes tenuous tailgate synaptic suture sumptuous suk submits subclass stylus stoves spiced speck sparingly sopranos soot snooping sneezing smothered smacking silo sift shrugs shortfall shoemaker shifter shahid shag seagull scooters sandbox salons sabre roadways roadshow roadblock retrieving resuming rescinded relayed rejoined reeds redirected racetrack pus precedes populism poodle piloting pied piccadilly phonetic perfumes pasted papacy panned overuse overlord outwardly optimist obeyed nonprofits nobleman negroes napping nailing nacho mythic mus moray monogram mints miniatures mince methodical mee magenta longs likeable levies leveraging legacies knobs keto kerosene kayaking kangaroos kami jumpsuit jukebox juggle jolt integers insulating infallible indistinct improvise imbalances huddled hottie hoodies headlined hatches gump grunge grower graze grasped graphene gladiators gambia galvanized furnishing fructose fresher fluency flinders flanking fawn fastened fangs fanatical excitation eventful eulogy escalator erotica equinox endorses emits emigrants elevating elects editorials earthy dyslexia duress dup dissonance disposing discerning dieter diarrhoea diagnosing depriving decode dazzle daggers cyclones crucifix cree coughs corrects consequent confuses concave colorless coffees cleanly chino chia catchment bystander bylaws buzzed burrell buffs buffers buckeyes brothels breather bor blackwater blackboard birthright betterment bequeathed belated beatings basalt barista banger axiom apprehend anarchism amputation alluring aligning alameda airmen agnostic agar accorded yoghurt yeti xerox watchman warts wanderer vices veritable usability unwavering untenable uncensored ump ukulele typos typography twas tumbled tsk tropes transcends toppings titty tickled thrived testers terraced tendons tec taunting tampons tamed swimwear swims sweetly sweetened surging subsided stipend stanza sprinting spiegel spicer sparing solitaire snowboard snort sneaker snappy smitten skydiving skimming skew sketching shopped shipper shh shelved sharpness sharpening sepsis seer scrubbed schism scarier scala saucepan sahib rune ruddy roux rousseau rhea rhapsody revolting resistor repulsed remade reissue redeeming redeemer recreating rearrange reappear rationing raisin rafters rabble quinoa quart puritan principled pretense pox pooping placid pitchfork pes perforated pepperoni peddling passively parrots parr overture overtook overtaking outperform outflow outfielder orc optimizing oop ohm oars numeric novelists newell neutrons nestled neoliberal mutton mustangs mun mouthful moderators mistaking mirroring meaty matron marlin looping lohan lingo legislate lashed landline kilogram kanji innovator inflate infield inanimate impressing ills hula hindrance healthiest headless groping grocer greenish granular googling goblins glazing glaucoma glancing gentiles gassed garvey garb gangsta formatted foreplay florist flapping flagrant fitter financier ferret fecal fainting eyelid expiring expat exorbitant exo exhibitors execs evaporate eucalyptus equipping epidemics enmity engravings eggplant ducked dubs drab dissuade dissimilar dissection diplomas diminishes digested dialed detract deciduous decal cutlery cumin crusty cronies crayons cray connective coloration cohorts cog chit chimneys cheery cervix censors catapult captivated canoes bypassing butchered braille braids bovine bickering berserk barks baiting ats antennae anil angling amethyst ambivalent aggressor adorn acacia absences abridged yank wrinkled wicker whiteness whatnot weavers vials vengeful vane unisex tricking travesty tots tiled theologian testifies tenet telemetry tasteful swarming swain surpasses surged supercar superbly succulent stifle starfish stances spore sphinx sowing soreness soloist snickers snapper silvery sill sieve shard shalom semesters segmented scorpions savory routers roost rogues rigorously revolved revisiting reread replicas renounced regimental reflector rebounding rainwater railings racecourse quell pushy propagated progeny predicated postcode positional portage pompey playtime plagues pitting pita peso permian peacetime pantomime overworked overalls outsourced outbursts outbound orcs nurseries nucleotide normalize nix nite nefarious narcotic mystique moulded mott motoring monolithic monographs molasses moby mishap minced militarily mew meteorites metastatic mes mallet magnifying looney locust lisp leprosy lentils legalizing lags kiosk kingpin jazzy isolates invalidate instill infernal hummus hippy hernia heretic heralded henning headband havens harbors handout halfback gusto gulls gull guillotine gestation gelatin furs freelancer freckles foxy fowl femur felonies extremity expiry eros episodic encased embedding ecumenical earmarked dumplings duchy domes doggie dissolves dials depots czar coven coursework conundrum combing colorectal coll clippings chas chalice cellars celeb carvings capes capacitors campaigner buoy bugger budgeted breasted bravest bower booms bluffs bloodbath blondes blockage blister blissful blinked betrays beamed barricades banked banda bailiff bagging backer austere armpit appointees apnea amending amazement alight alienating afield affective actionable abject";
  var wfIdx = null;
  function wfBuild() {
    if (wfIdx) return wfIdx; wfIdx = {};
    var all = CTH_WORDS.concat(WF_DICT.split(' ')), i, w, k;
    for (i = 0; i < all.length; i++) { w = all[i]; if (!w || w.length < 3 || w.length > 10) continue; k = w.split('').sort().join(''); (wfIdx[k] = wfIdx[k] || []); if (wfIdx[k].indexOf(w) < 0) wfIdx[k].push(w); }
    return wfIdx;
  }
  function wfTick() {
    var on = ui.ctn && /\/christmas_town\.php/i.test(location.pathname), st = on ? document.querySelector('.status-title') : null, b = document.getElementById('th-cwf-b');
    var lis = (st && /word\s*fixer/i.test(st.textContent || '')) ? document.querySelectorAll('[class*="lists-draggable"] > li') : [];
    if (!lis.length) { if (b) b.remove(); return; }
    var L = [], i; for (i = 0; i < lis.length; i++) L.push(((lis[i].textContent || '').trim() || '?').toLowerCase());
    var key = L.slice().sort().join(''), res = wfBuild()[key] || [], cur = L.join('');
    var lv = /level:\s*(\d+\s*\/\s*\d+)/i.exec(st.textContent || '');
    if (!b) { b = document.createElement('div'); b.id = 'th-cwf-b'; b.style.cssText = 'position:fixed;top:70px;left:8px;z-index:100001;max-width:240px;background:#1f2937;border:1px solid #22c55e;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:12px/1.4 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)'; document.body.appendChild(b); }
    var h = '<div style="color:#86efac;font-weight:bold;margin-bottom:3px">Word Fixer' + (lv ? ' \u00b7 ' + lv[1] : '') + '</div>' +
      '<div style="font-family:monospace;color:#9ca3af">' + L.join(' ').toUpperCase() + '</div>' +
      (res.length ? res.slice(0, 8).map(function (w) { return '<div style="font-family:monospace;font-size:16px;font-weight:bold;color:' + (w === cur ? '#4ade80' : '#fde68a') + '">' + w.toUpperCase() + (w === cur ? ' \u2714' : '') + '</div>'; }).join('') : '<div style="color:#f87171">' + T('Kelime bulunamadı', 'No word found') + '</div>');
    if (b.innerHTML !== h) b.innerHTML = h;
  }
  setInterval(wfTick, 500);
  /* Christmas / New Year theme: switches on and off by date */
  function xmasOn() { if (ui.xms === false) return false; var n = Date.now(), y = new Date().getUTCFullYear(); return n >= Date.UTC(y, 11, 19, 10) && n < Date.UTC(y, 11, 31, 10); }
  var xmCv = null, xmTm = 0, xmFl = [];
  function xmasPage(on) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!on || reduce) { if (xmCv) { clearInterval(xmTm); xmCv.remove(); xmCv = null; } return; }
    if (xmCv) return;
    xmCv = document.createElement('canvas'); xmCv.id = 'th-xms-cv';
    xmCv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147482000;opacity:.85';
    document.body.appendChild(xmCv);
    var cx = xmCv.getContext('2d'), n = window.innerWidth < 700 ? 28 : 55, i;
    function fit() { xmCv.width = window.innerWidth; xmCv.height = window.innerHeight; }
    fit(); window.addEventListener('resize', fit);
    xmFl = []; for (i = 0; i < n; i++) xmFl.push({ x: Math.random() * xmCv.width, y: Math.random() * xmCv.height, r: 1 + Math.random() * 2.6, s: 0.4 + Math.random() * 1.1, d: Math.random() * 6.28 });
    xmTm = setInterval(function () {
      if (document.hidden || !xmCv) return;
      cx.clearRect(0, 0, xmCv.width, xmCv.height); cx.fillStyle = '#fff'; cx.beginPath();
      xmFl.forEach(function (f) { f.y += f.s; f.d += 0.02; f.x += Math.sin(f.d) * 0.5; if (f.y > xmCv.height + 5) { f.y = -5; f.x = Math.random() * xmCv.width; } cx.moveTo(f.x + f.r, f.y); cx.arc(f.x, f.y, f.r, 0, 6.2832); });
      cx.fill();
    }, 50);
  }
  function xmLeft() { var b = root.querySelector('.x-open'), r = b && b.getBoundingClientRect(); return r && r.width ? r.left < 80 : /l$/.test(ui.corner || ''); }
  var xmSide = null;
  setInterval(function () { var st = root.getElementById('xm-css'); if (!st) return; var l = xmLeft(); if (xmSide !== null && xmSide !== l) { st.remove(); xmasApply(); } xmSide = l; }, 2000);
  function xmDeco() {
    var top = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 105 36\"><g transform=\"translate(0 5)\"><path d=\"M70 26C70 17 78 12 86 14C94 16 98 24 96 30L70 30Z\" fill=\"#c9924e\"/><path d=\"M70 26C70 20 74 15 79 14C75 19 75 25 78 30L70 30Z\" fill=\"#a8692b\"/><path d=\"M80 14L83 8L85.5 13L88.5 7L90 13L94 9L93 15Z\" fill=\"#c9924e\" stroke=\"#a8692b\" stroke-width=\".8\"/><path d=\"M80 14C85 17 90 16 94 14\" fill=\"none\" stroke=\"#b0221c\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><rect x=\"82\" y=\"3\" width=\"6.5\" height=\"6.5\" rx=\".8\" fill=\"#2e9e57\" transform=\"rotate(-12 85 6)\"/><rect x=\"84.2\" y=\"3\" width=\"2\" height=\"6.5\" fill=\"#ffd54a\" transform=\"rotate(-12 85 6)\"/><rect x=\"88\" y=\"5\" width=\"5.5\" height=\"5.5\" rx=\".8\" fill=\"#d62828\" transform=\"rotate(14 90 8)\"/><rect x=\"90\" y=\"5\" width=\"1.6\" height=\"5.5\" fill=\"#fff\" transform=\"rotate(14 90 8)\"/><path d=\"M39 30C37 21 43 15 52 15C61 15 67 21 65 30Z\" fill=\"#d62828\"/><path d=\"M39 30C37 23 40 18 45 16C43 21 43 26 46 30Z\" fill=\"#a31d1d\"/><rect x=\"40\" y=\"23.5\" width=\"24\" height=\"3.2\" fill=\"#2b2b2b\"/><rect x=\"49\" y=\"22.8\" width=\"6\" height=\"4.6\" rx=\"1\" fill=\"#ffd54a\"/><path d=\"M44 21C40 22 36 25 33 26\" fill=\"none\" stroke=\"#d62828\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"31.5\" cy=\"26.4\" r=\"3\" fill=\"#fff\"/><circle cx=\"52\" cy=\"11.5\" r=\"6.4\" fill=\"#f2c9a0\"/><circle cx=\"48.6\" cy=\"13\" r=\"1.3\" fill=\"#f0a08a\" opacity=\".8\"/><circle cx=\"55.4\" cy=\"13\" r=\"1.3\" fill=\"#f0a08a\" opacity=\".8\"/><circle cx=\"49.8\" cy=\"10.3\" r=\".9\" fill=\"#222\"/><circle cx=\"54.2\" cy=\"10.3\" r=\".9\" fill=\"#222\"/><circle cx=\"52\" cy=\"12.4\" r=\"1.2\" fill=\"#e8907a\"/><path d=\"M45.4 12C45 22.5 59 22.5 58.6 12C57 15.6 53.8 15 52 15C50.2 15 47 15.6 45.4 12Z\" fill=\"#fff\"/><path d=\"M49.4 15.6Q52 17.2 54.6 15.6\" fill=\"none\" stroke=\"#c9a28a\" stroke-width=\".8\" stroke-linecap=\"round\"/><path d=\"M45.2 9.4C44.6 1.5 52 -2 61 3.2C58.4 3 56.6 5 58.8 9.4Z\" fill=\"#d62828\"/><path d=\"M45.2 9.4C44.8 5 47 1.5 51 .4C48.6 3.6 48.6 6.6 49.6 9.4Z\" fill=\"#a31d1d\"/><rect x=\"44.4\" y=\"7.6\" width=\"15.2\" height=\"4\" rx=\"2\" fill=\"#fff\"/><circle cx=\"62\" cy=\"4\" r=\"3.2\" fill=\"#fff\"/></g></svg>", deer = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 178 54\"><path d=\"M63 40Q63 48.5 73 48.5L170 48.5\" fill=\"none\" stroke=\"#7a5a12\" stroke-width=\"4.4\" stroke-linecap=\"round\"/><path d=\"M63 40Q63 48.5 73 48.5L170 48.5\" fill=\"none\" stroke=\"#e0b73a\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><path d=\"M84 43L84 48M150 43L150 48\" stroke=\"#8b6b1a\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M26 28Q46 18 68 23M30 31Q50 27 68 26\" fill=\"none\" stroke=\"#7a4a1e\" stroke-width=\"1.2\" stroke-linecap=\"round\"/><path d=\"M38 38L34 48L38 48M44 38L46 48L50 48M24 38L18 46L21.500 48M30 38L28 48L32 48\" fill=\"none\" stroke=\"#7a4f28\" stroke-width=\"3.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M52 29Q57 25 55 21\" fill=\"none\" stroke=\"#9b6a3c\" stroke-width=\"3\" stroke-linecap=\"round\"/><ellipse cx=\"38\" cy=\"30\" rx=\"17\" ry=\"9\" fill=\"#9b6a3c\"/><ellipse cx=\"36\" cy=\"34\" rx=\"12\" ry=\"4.200\" fill=\"#d7b98f\" opacity=\".7\"/><path d=\"M26 26C20 24 18 20 18 15L24 15C25 19 28 22 32 23Z\" fill=\"#9b6a3c\"/><path d=\"M26 30L34 22L38 26L30 34Z\" fill=\"#c8102e\" opacity=\".9\"/><circle cx=\"30\" cy=\"32\" r=\"2.2\" fill=\"#ffd54a\"/><ellipse cx=\"15\" cy=\"15.5\" rx=\"7.500\" ry=\"5.200\" fill=\"#9b6a3c\"/><ellipse cx=\"9\" cy=\"17.500\" rx=\"3.800\" ry=\"3\" fill=\"#c79a68\"/><circle cx=\"6.800\" cy=\"17.200\" r=\"2.600\" fill=\"#e63946\"/><circle cx=\"6.200\" cy=\"16.400\" r=\".8\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"14\" cy=\"13\" r=\"1.100\" fill=\"#222\"/><path d=\"M17 11L21 8L25 9M21 8L22 3M24 9L28 5M19 10.500L15 5M15 5L12 1.500M15 5L18 1\" fill=\"none\" stroke=\"#d9b98a\" stroke-width=\"1.800\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M20.500 11L20.500 15L24 14\" fill=\"#8a5a30\"/></svg>";
    var art = gmGet('xm-art3', null) || {};
    if (art.top && art.deer) { top = art.top; deer = art.deer; }
    var lf = xmLeft(), U = function (x) { return 'url("data:image/svg+xml,' + encodeURIComponent(x) + '")'; };
    var pc = '';
    if (art.garland) pc += '.xm-bar{position:relative;margin-top:16px !important}.xm-bar::before{content:"";position:absolute;left:0;right:0;top:-15px;height:26px;pointer-events:none;background:' + U(art.garland) + ' repeat-x left top/160px 26px}';
    if (art.hat) pc += 'h1{position:relative;display:inline-block}h1::before{content:"";position:absolute;left:calc(100% - 22px);top:-17px;width:34px;height:26px;transform:rotate(12deg);pointer-events:none;background:' + U(art.hat) + ' center/contain no-repeat;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}';
    if (art.snowcap) pc += '.mode{position:relative}.mode::before{content:"";position:absolute;left:12px;right:12px;top:-10px;height:12px;pointer-events:none;background:' + U(art.snowcap) + ' repeat-x left top/100px 12px}';
    pc += '.mode:nth-child(odd){border-color:rgba(214,40,40,.6)}.mode:nth-child(even){border-color:rgba(34,197,94,.6)}.foot{border-top:3px solid transparent;border-image:repeating-linear-gradient(135deg,#d62828 0 8px,#fff 8px 16px) 3}';
    return pc + '.x-open::before{content:"";position:absolute;left:0;top:-33px;width:105px;height:36px;pointer-events:none;background:' + U(top) + ' center/contain no-repeat;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}' +
      '.x-open::after{content:"";position:absolute;' + (lf ? 'right:-68px;transform:scaleX(-1);' : 'left:-68px;') + 'top:-8px;width:178px;height:54px;pointer-events:none;background:' + U(deer) + ' center/contain no-repeat;filter:drop-shadow(0 1px 1px rgba(0,0,0,.4))}';
  }
  function xmArtLoad() {
    var art = gmGet('xm-art3', null);
    if (art && art.at && art.top && art.deer && art.garland && Date.now() - art.at < 12 * 3600 * 1000) return;
    var base = 'https://raw.githubusercontent.com/DgkYY/Torn-Helper/main/assets/christmas/', q = '?t=' + Math.floor(Date.now() / 3600000);
    var files = { top: 'button-top.svg', deer: 'button-deer.svg', garland: 'garland.svg', snowcap: 'snowcap.svg', hat: 'hat.svg' }, keys = Object.keys(files);
    function get(n) { return gmFetch(base + n + q).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { t = String(t || '').trim(); return /^<svg[\s>]/.test(t) && t.length < 30000 && !/<script|onload|<foreignObject/i.test(t) ? t : ''; }).catch(function () { return ''; }); }
    Promise.all(keys.map(function (k) { return get(files[k]); })).then(function (r) {
      var n = { at: Date.now() }, ch = false;
      keys.forEach(function (k, i) { n[k] = r[i] || (art && art[k]) || ''; if (n[k] !== ((art && art[k]) || '')) ch = true; });
      if (!r.some(function (x) { return x; })) { if (art) { art.at = Date.now() - 11 * 3600 * 1000 - 3000000; gmSet('xm-art3', art); } return; }
      gmSet('xm-art3', n);
      if (ch) { var st = root.getElementById('xm-css'); if (st) { st.remove(); xmasApply(); } }
    });
  }
  function xmasApply() {
    var on = xmasOn(), st = root.getElementById('xm-css'), bar = root.getElementById('xm-bar'), sn = root.getElementById('xm-snow');
    if (!on) { [st, bar, sn].forEach(function (x) { if (x) x.remove(); }); xmasPage(false); if (gmGet('xm-art3', null)) gmSet('xm-art3', null); return; }
    if (!st) {
      st = document.createElement('style'); st.id = 'xm-css';
      st.textContent = ':host{--accent:#c8102e;--bg:#eef6ef;--surface:#fbfffb;--line:#c3d9c8;--chip:#dcebdf;--focus:#1b7f3b}@media (prefers-color-scheme:dark){:host{--accent:#d63a30;--bg:#0f1a14;--surface:#15241b;--line:#27492f;--chip:#1f3a29;--focus:#6ee7a0}}' +
        '.x-open{background:#b3261e !important;color:#fff !important;border:2px solid #22c55e !important}' + xmDeco() + '' +
        '.xm-bar{margin:0 0 12px;padding:8px 12px;text-align:center;font-weight:700;color:#fff;border-radius:8px;background:linear-gradient(90deg,#b3261e,#1b7f3b,#b3261e)}' +
        '#xm-snow{position:fixed;inset:0;pointer-events:none;z-index:2147483001;overflow:hidden}#xm-snow span{position:absolute;top:-20px;color:#fff;text-shadow:0 0 3px rgba(0,0,0,.45);animation:xmf linear infinite}@keyframes xmf{to{transform:translate(24px,105vh)}}@media (prefers-reduced-motion:reduce){#xm-snow{display:none}}';
      root.appendChild(st);
    }
    if (!bar && shell) { bar = document.createElement('div'); bar.id = 'xm-bar'; bar.className = 'xm-bar'; shell.insertBefore(bar, shell.firstChild); }
    if (bar) bar.textContent = '\uD83C\uDF84 ' + T('Mutlu Noeller ve Mutlu Yıllar!', 'Merry Christmas & Happy New Year!') + ' \uD83C\uDF86';
    if (!sn) {
      sn = document.createElement('div'); sn.id = 'xm-snow'; var h = '', k;
      for (k = 0; k < 16; k++) h += '<span style="left:' + Math.round(Math.random() * 100) + '%;font-size:' + (10 + Math.round(Math.random() * 12)) + 'px;animation-duration:' + (7 + Math.round(Math.random() * 9)) + 's;animation-delay:-' + Math.round(Math.random() * 12) + 's">\u2744</span>';
      sn.innerHTML = h; root.appendChild(sn);
    }
    xmasPage(true); xmArtLoad();
  }
  setTimeout(xmasApply, 1500); setInterval(xmasApply, 600000); document.addEventListener('th-lang', function () { setTimeout(xmasApply, 50); });
  /* Christmas Town helper (host scope) */
  var ctnLast = '', ctnHooked = false;
  function ctnHook() {
    if (ctnHooked) return; ctnHooked = true;
    window.addEventListener('message', function (e) {
      var d = e.data; if (!d || d.thCt !== 1 || e.source !== window) return;
      var a = gmGet('ct-cap', []); if (!Array.isArray(a)) a = [];
      a.push({ t: Date.now(), u: String(d.u || '').slice(0, 200), q: String(d.q || '').slice(0, 300), r: String(d.r || '').slice(0, 2500) });
      gmSet('ct-cap', a.slice(-40));
    });
    var sc = document.createElement('script');
    sc.textContent = '(function(){if(window.__thCt)return;window.__thCt=1;function sd(u,q,r){try{if(String(u).indexOf("christmas_town")<0)return;window.postMessage({thCt:1,u:String(u),q:q||"",r:r||""},"*")}catch(e){}}' +
      'var of=window.fetch;if(of)window.fetch=function(a,b){var u=typeof a==="string"?a:(a&&a.url)||"";var q=b&&typeof b.body==="string"?b.body:"";var p=of.apply(this,arguments);try{p.then(function(r){try{r.clone().text().then(function(t){sd(u,q,t)})}catch(e){}})}catch(e){}return p};' +
      'var X=XMLHttpRequest.prototype,oo=X.open,os=X.send;X.open=function(m,u){this.__thu=u;return oo.apply(this,arguments)};X.send=function(b){var x=this,q=typeof b==="string"?b:"";x.addEventListener("load",function(){try{sd(x.__thu,q,x.responseText)}catch(e){}});return os.apply(this,arguments)}})();';
    (document.head || document.documentElement).appendChild(sc); sc.remove();
  }
  function ctnType(src) {
    src = String(src || '').toLowerCase();
    if (src.indexOf('chest') >= 0) return 'Chest'; if (src.indexOf('key') >= 0) return 'Key'; if (src.indexOf('gift') >= 0) return 'Gift'; return 'Item';
  }
  function ctnClear() {
    var o = document.querySelectorAll('.th-ctn-l, #th-ctn-box'), i; for (i = 0; i < o.length; i++) o[i].remove();
    var m = document.querySelectorAll('[data-th-ctn]'); for (i = 0; i < m.length; i++) { m[i].style.scale = ''; m[i].style.filter = ''; m[i].style.outline = ''; m[i].style.zIndex = ''; m[i].removeAttribute('data-th-ctn'); }
  }
  function ctnMark(el, label, col, sc) {
    el.setAttribute('data-th-ctn', '1'); el.style.scale = String(sc); el.style.outline = '3px solid ' + col; el.style.zIndex = '99999'; el.style.filter = 'drop-shadow(0 0 8px ' + col + ')';
    var l = document.createElement('span'); l.className = 'th-ctn-l'; l.textContent = label;
    l.style.cssText = 'position:absolute;left:50%;bottom:100%;transform:translateX(-50%);white-space:nowrap;background:rgba(17,24,39,.95);color:' + col + ';border:1px solid ' + col + ';border-radius:4px;padding:0 4px;font:bold 11px/1.3 Arial,sans-serif;pointer-events:none;z-index:100000';
    el.appendChild(l);
  }
  function ctnTick() {
    if (!/\/christmas_town\.php/i.test(location.pathname)) { if (ctnLast) { ctnClear(); ctnLast = ''; } return; }
    ctnHook();
    if (!ui.ctn) { if (ctnLast) { ctnClear(); ctnLast = ''; } return; }
    var items = document.querySelectorAll('.items-layer .ct-item'), npcs = document.querySelectorAll('.npc'), cap = gmGet('ct-cap', []) || [];
    var sig = items.length + '|' + npcs.length + '|' + cap.length + '|' + (document.getElementById('th-ctn-box') ? 1 : 0) + '|' + document.querySelectorAll('[data-th-ctn]').length;
    if (sig === ctnLast) return;
    ctnClear(); ctnLast = '';
    var cnt = {}, i, nn = [];
    for (i = 0; i < items.length; i++) { var im = items[i].querySelector('img'), ty = ctnType(im && im.getAttribute('src')); cnt[ty] = (cnt[ty] || 0) + 1; ctnMark(items[i], ty, ty === 'Chest' ? '#f59e0b' : ty === 'Key' ? '#a78bfa' : '#34d399', ty === 'Chest' ? 1.9 : 1.6); }
    for (i = 0; i < npcs.length; i++) { var h = (npcs[i].innerHTML || '').toLowerCase(), nm = h.indexOf('santa') >= 0 ? 'Santa' : h.indexOf('grinch') >= 0 ? 'Grinch' : 'NPC'; nn.push(nm); ctnMark(npcs[i], nm, nm === 'Grinch' ? '#f87171' : '#60a5fa', 1.3); }
    var box = document.createElement('div'); box.id = 'th-ctn-box';
    box.style.cssText = 'position:fixed;top:70px;right:8px;z-index:100001;width:190px;background:#1f2937;border:1px solid #f59e0b;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:12px/1.4 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.6)';
    var rows = Object.keys(cnt).map(function (k) { return '<div style="display:flex;justify-content:space-between"><span>' + k + '</span><b>' + cnt[k] + '</b></div>'; }).join('');
    box.innerHTML = '<div style="color:#fbbf24;font-weight:bold;margin-bottom:3px">' + T('Christmas Town yardımcı', 'Christmas Town helper') + '</div>' + (rows || '<div style="color:#9ca3af">' + T('Yakında item yok', 'No items nearby') + '</div>') +
      (nn.length ? '<div style="margin-top:3px;color:#93c5fd">NPC: ' + nn.join(', ') + '</div>' : '') +
      '<div style="margin-top:6px;border-top:1px solid #374151;padding-top:5px;color:#9ca3af">' + T('Kayıtlı yanıt', 'Captured replies') + ': ' + cap.length + '</div>' +
      '<button type="button" id="th-ctn-cp" style="margin-top:4px;width:100%;cursor:pointer;background:#374151;color:#f9fafb;border:1px solid #4b5563;border-radius:5px;padding:4px">' + T('Kayıtları kopyala', 'Copy captured data') + '</button>';
    document.body.appendChild(box);
    box.querySelector('#th-ctn-cp').addEventListener('click', function (e) { e.stopPropagation(); var t = JSON.stringify(gmGet('ct-cap', []) || []); try { GM_setClipboard(t); } catch (x) {} this.textContent = T('Kopyalandı', 'Copied'); });
    ctnLast = items.length + '|' + npcs.length + '|' + cap.length + '|1|' + document.querySelectorAll('[data-th-ctn]').length;
  }
  setInterval(ctnTick, 1000);
  /* New faction member notice (host scope) */
  var fjName = '';
  function fjSt() { var o = gmGet('fjoin', null); return o && typeof o === 'object' ? o : { ids: [], recent: [], at: 0 }; }
  async function fjPoll() {
    if (!ui.fjn || !keyOk()) return;
    var st = fjSt(); if (Date.now() - (st.at || 0) < 80000) return;
    st.at = Date.now(); gmSet('fjoin', st);
    try {
      var j = await prApi('faction/members?striptags=true'), arr = j && (Array.isArray(j.members) ? j.members : (j.members && typeof j.members === 'object' ? Object.keys(j.members).map(function (k) { return Object.assign({ id: k }, j.members[k]); }) : null));
      if (!arr || !arr.length) return;
      st = fjSt(); var seen = {}, ids = [], nu = [];
      (st.ids || []).forEach(function (x) { seen[String(x)] = 1; });
      arr.forEach(function (m) { var id = String(m.id); ids.push(id); if ((st.ids || []).length && !seen[id]) nu.push({ id: id, name: m.name || ('#' + id), t: Date.now() }); });
      st.ids = ids; st.recent = (st.recent || []).concat(nu).filter(function (x) { return Date.now() - x.t < 3600000; }).slice(-8); st.at = Date.now(); gmSet('fjoin', st);
      nu.forEach(function (x) { try { toast(T('Faction\'a yeni üye', 'New faction member'), x.name + ' [' + x.id + '] ' + T('faction\'a katıldı.', 'joined the faction.'), 8000); } catch (e) {} });
      if (!fjName) { try { var b = await prApi('faction/basic'); var nm = b && (b.basic && b.basic.name || b.name); if (nm) fjName = String(nm); } catch (e2) {} }
    } catch (e) {}
  }
  function fjBox() {
    var boxes = document.querySelectorAll('#chatRoot [class*="chat-box_"]'), i, t;
    for (i = 0; i < boxes.length; i++) {
      t = (boxes[i].innerText || '').slice(0, 120).toLowerCase();
      if (fjName ? t.indexOf(fjName.toLowerCase()) >= 0 : /faction/.test(t)) { var ov = boxes[i].querySelector('[class*="overview_"]') || boxes[i].querySelector('[class*="chat-box-content_"]'); if (ov) return ov; }
    }
    return null;
  }
  function fjTick() {
    if (!ui.fjn) return;
    var st = fjSt(), ov = null, i, ln;
    if (!st.recent || !st.recent.length) return;
    ov = fjBox(); if (!ov) return;
    for (i = 0; i < st.recent.length; i++) {
      var x = st.recent[i], id = 'th-fj-' + x.id + '-' + x.t;
      if (document.getElementById(id)) continue;
      ln = document.createElement('div'); ln.id = id; ln.className = 'th-fj';
      var d = new Date(x.t), hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      ln.style.cssText = 'margin:6px 8px;padding:5px 8px;border-radius:6px;background:rgba(37,99,235,.18);border-left:3px solid #3b82f6;color:#60a5fa;font:bold 12px/1.4 Arial,sans-serif;word-break:break-word';
      ln.textContent = hh + ' · ' + x.name + ' [' + x.id + '] ' + T('faction\'a katıldı!', 'joined the faction!');
      ov.appendChild(ln); try { ov.scrollTop = ov.scrollHeight; } catch (e) {}
    }
  }
  setTimeout(fjPoll, 20000); setInterval(fjPoll, 90000); setInterval(fjTick, 2000);
  /* City map: items on the ground (host scope) */
  var ctyNames = null, ctyLoad = false, ctyLast = '';
  function ctyEsc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ctyMoney(n) { n = Number(n) || 0; return '$' + (n >= 1e9 ? (n / 1e9).toFixed(2) + 'b' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'm' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n.toLocaleString('en-US')); }
  function ctyClear() {
    var o = document.querySelectorAll('.th-cty, .th-ctl'), i; for (i = 0; i < o.length; i++) o[i].remove();
    var m = document.querySelectorAll('[data-th-cty]'); for (i = 0; i < m.length; i++) { m[i].style.scale = ''; m[i].style.outline = ''; m[i].style.borderRadius = ''; m[i].style.zIndex = ''; m[i].removeAttribute('data-th-cty'); }
  }
  function ctyMarkers() {
    var out = [], seen = [], nodes = document.querySelectorAll('.leaflet-container [src*="/images/items/"]'), i, m;
    for (i = 0; i < nodes.length; i++) {
      var el = nodes[i]; if (el.closest('.th-cty,.th-ctl') || seen.indexOf(el) >= 0) continue; seen.push(el);
      m = /\/images\/items\/(\d+)\//.exec(el.getAttribute('src') || ''); if (!m) continue;
      var mk = el.closest('.leaflet-marker-icon') || el; out.push({ el: mk, id: m[1] });
    }
    return out;
  }
  function ctyCss() {
    if (document.getElementById('th-cty-css')) return;
    var st = document.createElement('style'); st.id = 'th-cty-css';
    st.textContent = '.th-ctl{position:absolute;left:0;top:0;z-index:100000;pointer-events:none;white-space:nowrap;background:rgba(17,24,39,.92);color:#fde68a;border:1px solid #f59e0b;border-radius:5px;padding:1px 5px;font:bold 11px/1.3 Arial,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.7)}.th-ctl b{color:#fff}' +
      '.th-cty{box-sizing:border-box;margin:0 0 8px;background:#1f2937;border:1px solid #f59e0b;border-radius:8px;padding:8px 10px;color:#e5e7eb;font:13px/1.4 Arial,sans-serif}.th-cty h4{margin:0 0 4px;color:#fbbf24;font-size:14px}.th-cty .r{display:flex;justify-content:space-between;gap:10px}.th-cty .t{margin-top:4px;padding-top:4px;border-top:1px solid #374151;font-weight:bold;color:#86efac}';
    document.head.appendChild(st);
  }
  function ctySync() {
    var ls = document.querySelectorAll('.th-ctl'), i, mk;
    for (i = 0; i < ls.length; i++) {
      mk = ls[i]._mk; if (!mk || !mk.isConnected) { ls[i].remove(); continue; }
      var h = (mk.offsetHeight || 30) * 1.6 + 6;
      ls[i].style.transform = (mk.style.transform || '') + ' translate(-50%,-' + h + 'px)';
    }
  }
  function ctyTick() {
    if (!ui.cty || !/\/city\.php/i.test(location.pathname)) { if (ctyLast) { ctyClear(); ctyLast = ''; } return; }
    var cont = document.querySelector('.leaflet-container'); if (!cont) return;
    var key = keyOk();
    if (key && !ctyNames && !ctyLoad) { ctyLoad = true; mfIds(key).then(function (ids) { var r = {}; Object.keys(ids || {}).forEach(function (n) { r[ids[n]] = n; }); ctyNames = r; }).catch(function () {}).then(function () { ctyLoad = false; }); }
    var mv = gmGet('item-mv', {}) || {}, mks = ctyMarkers();
    var sig = mks.map(function (x) { return x.id; }).join(',') + '|' + (ctyNames ? 1 : 0) + '|' + Object.keys(mv).length;
    var have = document.querySelectorAll('.th-ctl').length;
    if (sig === ctyLast && have === mks.length && document.querySelector('.th-cty')) return;
    ctyLast = sig; ctyCss(); ctyClear();
    var groups = {}, total = 0, pane = cont.querySelector('.leaflet-marker-pane') || cont;
    mks.forEach(function (x) {
      var val = Number(mv[x.id]) || 0, nm = ctyNames && ctyNames[x.id] ? ctyNames[x.id].replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : 'Item #' + x.id;
      total += val; var g = groups[x.id] = groups[x.id] || { nm: nm, n: 0, val: val }; g.n++;
      x.el.setAttribute('data-th-cty', '1'); x.el.style.scale = val >= 1e6 ? '2.4' : val >= 1e5 ? '2' : '1.6'; x.el.style.outline = '3px solid #f59e0b'; x.el.style.borderRadius = '50%'; x.el.style.zIndex = '99999';
      var l = document.createElement('div'); l.className = 'th-ctl'; l.innerHTML = ctyEsc(nm) + ' <b>' + (val ? ctyMoney(val) : '?') + '</b>'; l._mk = x.el; pane.appendChild(l);
    });
    var rows = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) { return b.val * b.n - a.val * a.n; });
    var box = document.createElement('div'); box.className = 'th-cty';
    box.innerHTML = '<h4>' + T('Haritadaki itemler', 'Items on the map') + ' (' + mks.length + ')</h4>' + (rows.length ? rows.map(function (g) { return '<div class="r"><span>' + (g.n > 1 ? g.n + '× ' : '') + ctyEsc(g.nm) + '</span><span>' + (g.val ? ctyMoney(g.val * g.n) : '?') + '</span></div>'; }).join('') + '<div class="t">' + T('Toplam değer', 'Total value') + ': ' + ctyMoney(total) + '</div>' : '<div style="color:#9ca3af">' + T('Şu an haritada item yok.', 'No items on the map right now.') + '</div>');
    cont.parentNode.insertBefore(box, cont); ctySync();
  }
  setInterval(ctyTick, 1500); setInterval(ctySync, 250);
  window.addEventListener('scroll', function () { if (hovEl) hovClose(); }, { passive: true, capture: true });
  document.addEventListener('click', function (e) { if (hovEl && e.target && e.target.closest && e.target.closest('a[href*="XID="]')) hovClose(); }, true);
  document.addEventListener('th-rcr-open', function () { if (ui.rcr && !document.getElementById('th-rcr-pn')) rcrToggle(); });
  setInterval(rcrTick, 1500);

  /* Sohbet: gizle dugmesi, boyutlandirma tutamaci, @ ile isim tamamlama, takas mesaj sayaci. Sadece ekranda gorunen sohbet ogelerine dokunur. */
  var cxHidden = !!gmGet('chat-hidden', false), cxSz = gmGet('chat-size', {}) || {}, cxAcBox = null, cxAcTa = null, cxAcList = [], cxAcSel = 0, cxAcNav = false;
  function cxBoxes() {
    var root = document.getElementById('chatRoot'), out = [];
    if (!root) return out;
    var ds = root.querySelectorAll('div[id]');
    for (var i = 0; i < ds.length; i++) if (ds[i].id.indexOf('Dnd') !== 0 && ds[i].querySelector('button[class*="header___"]') && ds[i].querySelector('[class*="content___"]')) out.push(ds[i]);
    return out;
  }
  function cxHideApply() {
    var st = document.getElementById('th-chh-st');
    if (ui.cht && cxHidden) { if (!st && document.head) { st = document.createElement('style'); st.id = 'th-chh-st'; st.textContent = '#chatRoot{display:none !important;}'; document.head.appendChild(st); } }
    else if (st) st.remove();
    var a = document.getElementById('th-chh-a'); if (a) { var t = cxHidden ? T('Sohbeti göster', 'Show chat') : T('Sohbeti gizle', 'Hide chat'); if (a.textContent !== t) a.textContent = t; }
  }
  function chhTick() {
    var ex = document.getElementById('th-chh-a');
    if (!ui.cht) { if (ex) ex.remove(); cxHideApply(); return; }
    if (!ex) hdrBtn('th-chh-a', '', T('Sohbet kutularını gizle / göster', 'Hide / show the chat boxes'), function (e) { e.preventDefault(); cxHidden = !cxHidden; gmSet('chat-hidden', cxHidden); cxHideApply(); });
    cxHideApply();
  }
  setInterval(chhTick, 1500);
  function cxHandle(b) {
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    var h = document.createElement('div'); h.className = 'th-crs'; h.title = T('Boyutlandır (sürükle)', 'Resize (drag)');
    h.style.cssText = 'position:absolute;top:0;left:0;width:16px;height:16px;cursor:nwse-resize;z-index:50;touch-action:none;background:linear-gradient(135deg,#fbbf24 0,#fbbf24 45%,transparent 45%);opacity:.7;border-top-left-radius:4px;';
    h.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      var r = b.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, w0 = r.width, h0 = r.height;
      b.setAttribute('data-th-drag', '1'); try { h.setPointerCapture(e.pointerId); } catch (er) {}
      var mv = function (ev) {
        var w = Math.max(220, Math.min(window.innerWidth - 20, Math.round(w0 + x0 - ev.clientX))), hh = Math.max(160, Math.min(window.innerHeight - 20, Math.round(h0 + y0 - ev.clientY)));
        b.style.setProperty('width', w + 'px', 'important'); b.style.setProperty('height', hh + 'px', 'important'); b.setAttribute('data-th-sized', '1'); cxSz[b.id] = [w, hh];
      };
      var up = function () { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); b.removeAttribute('data-th-drag'); gmSet('chat-size', cxSz); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    b.appendChild(h);
  }
  function cxAcHide() { if (cxAcBox) { cxAcBox.remove(); cxAcBox = null; } }
  function cxAcPaint() {
    if (!cxAcBox) return;
    for (var i = 0; i < cxAcBox.childNodes.length; i++) cxAcBox.childNodes[i].style.background = i === cxAcSel ? '#374151' : 'transparent';
  }
  function cxAcPick(name) {
    var ta = cxAcTa; if (!ta || !name) return;
    var v = ta.value, cp = ta.selectionStart == null ? v.length : ta.selectionStart, m = /(^|\s)@([^\s@]*)$/.exec(v.slice(0, cp)); if (!m) { cxAcHide(); return; }
    var at = cp - m[2].length - 1, nv = v.slice(0, at) + name + ' ' + v.slice(cp), np = at + name.length + 1;
    try { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, nv); } catch (er) { ta.value = nv; }
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    try { ta.setSelectionRange(np, np); } catch (er2) {}
    cxAcHide(); ta.focus();
  }
  function cxAcRun(ta, b) {
    var v = ta.value, cp = ta.selectionStart == null ? v.length : ta.selectionStart, m = /(^|\s)@([^\s@]*)$/.exec(v.slice(0, cp));
    if (!ui.cha || !m) { cxAcHide(); return; }
    var q = m[2].toLowerCase(), seen = {}, pre = [], inc = [], as = b.querySelectorAll('a[class*="sender___"]');
    for (var i = as.length - 1; i >= 0; i--) {
      var n = (as[i].textContent || '').replace(/:\s*$/, '').trim(), l = n.toLowerCase(); if (!n || seen[l]) continue; seen[l] = 1;
      if (!q || l.indexOf(q) === 0) pre.push(n); else if (l.indexOf(q) > 0) inc.push(n);
    }
    var list = pre.concat(inc).slice(0, 6);
    if (!list.length) { cxAcHide(); return; }
    if (cxAcTa !== ta || cxAcList.join('|') !== list.join('|')) { cxAcSel = 0; cxAcNav = false; }
    cxAcTa = ta; cxAcList = list;
    var rc = ta.getBoundingClientRect();
    if (!cxAcBox) { cxAcBox = document.createElement('div'); cxAcBox.id = 'th-ac'; document.body.appendChild(cxAcBox); }
    cxAcBox.style.cssText = 'position:fixed;left:' + Math.round(rc.left) + 'px;bottom:' + Math.round(window.innerHeight - rc.top + 2) + 'px;min-width:' + Math.min(Math.round(rc.width), 220) + 'px;z-index:2147483000;background:#1f2937;border:1px solid #374151;border-radius:4px;font:700 13px Arial,sans-serif;color:#e5e7eb;box-shadow:0 4px 16px rgba(0,0,0,.6);';
    cxAcBox.innerHTML = '';
    list.forEach(function (nm, ix) {
      var d = document.createElement('div'); d.textContent = nm; d.style.cssText = 'padding:5px 10px;cursor:pointer;';
      d.addEventListener('mousedown', function (e) { e.preventDefault(); cxAcPick(nm); });
      cxAcBox.appendChild(d);
    });
    cxAcPaint();
  }
  function cxAcAttach(ta, b) {
    ta.setAttribute('data-th-ac', '1');
    ta.addEventListener('input', function () { cxAcRun(ta, b); });
    ta.addEventListener('click', function () { cxAcRun(ta, b); });
    ta.addEventListener('keyup', function (e) { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== 'Tab' && e.key !== 'Enter' && e.key !== 'Escape') cxAcRun(ta, b); });
    ta.addEventListener('blur', function () { setTimeout(function () { if (cxAcTa === ta) cxAcHide(); }, 150); });
    ta.addEventListener('keydown', function (e) {
      if (b.id === 'trade' && ui.ctt && e.key === 'Enter' && !e.shiftKey && ta.value.trim()) cxTradeSent();
      if (!cxAcBox || cxAcTa !== ta) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); cxAcNav = true; cxAcSel = (cxAcSel + (e.key === 'ArrowDown' ? 1 : cxAcList.length - 1)) % cxAcList.length; cxAcPaint(); }
      else if (e.key === 'Tab' || (e.key === 'Enter' && cxAcNav)) { e.preventDefault(); e.stopPropagation(); cxAcPick(cxAcList[cxAcSel]); }
      else if (e.key === 'Escape') cxAcHide();
    }, true);
  }
  function cxTradeSent() {
    var sec = Number(ui.cttSec) || 60, last = Number(gmGet('trade-last', 0)) || 0;
    if (Date.now() - last >= sec * 1000) gmSet('trade-last', Date.now());
  }
  function cxTimerShow(b) {
    var hd = b.querySelector('button[class*="header___"]'), sp = hd && hd.querySelector('.th-ttm');
    if (!ui.ctt || b.id !== 'trade') { if (sp) sp.remove(); return; }
    if (!hd) return;
    if (!sp) {
      sp = document.createElement('span'); sp.className = 'th-ttm'; sp.style.cssText = 'margin-left:6px;font:700 11px Arial,sans-serif;white-space:nowrap;';
      sp.title = T('Takas sohbetinde bir sonraki mesaja kalan süre (ayarlardaki aralığa göre)', 'Time left until the next trade chat message (based on the interval in settings)');
      var ac = hd.querySelector('[class*="actionButton___"]') || hd; ac.appendChild(sp);
    }
    var sec = Number(ui.cttSec) || 60, last = Number(gmGet('trade-last', 0)) || 0, left = Math.ceil((last + sec * 1000 - Date.now()) / 1000), t, col;
    if (!last || left <= 0) { t = '⏱ OK'; col = '#4ade80'; }
    else { t = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2); col = '#fbbf24'; }
    if (sp.textContent !== t) sp.textContent = t;
    sp.style.color = col;
  }
  function cxTick() {
    var bs = cxBoxes();
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], hd = b.querySelector('.th-crs'), z = cxSz[b.id];
      if (ui.chr) {
        if (z && !b.getAttribute('data-th-drag')) {
          if (b.style.width !== z[0] + 'px') b.style.setProperty('width', z[0] + 'px', 'important');
          if (b.style.height !== z[1] + 'px') b.style.setProperty('height', z[1] + 'px', 'important');
          b.setAttribute('data-th-sized', '1');
        }
        if (!hd) cxHandle(b);
      } else {
        if (hd) hd.remove();
        if (b.getAttribute('data-th-sized')) { b.removeAttribute('data-th-sized'); b.style.removeProperty('width'); b.style.removeProperty('height'); b.style.width = '300px'; b.style.height = '400px'; }
      }
      var ta = b.querySelector('textarea');
      if (ta && !ta.getAttribute('data-th-ac')) cxAcAttach(ta, b);
      if (!b.getAttribute('data-th-tt')) {
        b.setAttribute('data-th-tt', '1');
        b.addEventListener('click', function (e) {
          var bt = e.target && e.target.closest && e.target.closest('button[class*="iconWrapper___"]'), t2 = this.querySelector('textarea');
          if (this.id === 'trade' && ui.ctt && bt && !bt.disabled && t2 && t2.value.trim()) cxTradeSent();
        }, true);
      }
      cxTimerShow(b);
    }
    if (!ui.cha && cxAcBox) cxAcHide();
  }
  setInterval(cxTick, 500);
  function gyeTick() {
    var old = document.querySelectorAll('.th-gye'), i;
    if (!ui.gye || !/\/gym\.php/i.test(location.pathname)) { for (i = 0; i < old.length; i++) old[i].remove(); return; }
    gyeLearn();
    gyeReadPanel();
    var lis = document.querySelectorAll('#gymroot ul[class*="properties___"] > li'), ks = gmGet('gym-k', {}) || {}, gym = gyeGym(), bar = gyeBar(), dots = (gmGet('gym-dots', {}) || {})[gym] || {};
    gyeApiLoad(); var ga = gmGet('gym-api', null); if (ga && ga.d && ga.d[gyeNorm(gym)]) dots = Object.assign({}, ga.d[gyeNorm(gym)], dots);
    for (i = 0; i < lis.length && i < 4; i++) {
      var st = GYE_ST[i], li = lis[i], tx = li.innerText || '', sm = new RegExp(st + '\\s*([\\d,]+)', 'i').exec(tx), ep = /(\d+) energy per train/i.exec(tx), k = ks[gym + '|' + st];
      if (!k && dots[st]) { var bm = /Bonus:\s*\+(\d+(?:\.\d+)?)%/.exec(tx); k = dots[st] * (1 + (bm ? Number(bm[1]) : 0) / 100); }
      var el = li.querySelector('.th-gye'), txt;
      if (!sm || !ep) { if (el) el.remove(); continue; }
      var S = gyeNum(sm[1]), E = Number(ep[1]), H = bar.h || 5000;
      if (!k) txt = T('Tahmin için bir antrenman yap ya da gym bilgisini aç', 'Train once or open the gym info to enable the estimate');
      else if (S > 50000000) txt = T('Tahmin: 50M üstü statta kapalı', 'Estimate off above 50M stat');
      else {
        var one = gyeSim(st, k, S, H, E, 1), fmt = function (v) { return Math.round(v).toLocaleString('en-US'); }, full = Math.floor((bar.em || 150) / E), cur = Math.floor(bar.e / E);
        txt = T('Tahmin: +', 'Estimate: +') + fmt(one) + T(' / antrenman', ' / train') + (cur > 0 ? ' · ' + bar.e + T(' enerji: +', ' energy: +') + fmt(gyeSim(st, k, S, H, E, cur)) : '') + ' · ' + (bar.em || 150) + T(' enerji: +', ' energy: +') + fmt(gyeSim(st, k, S, H, E, full));
      }
      if (!el) { el = document.createElement('div'); el.className = 'th-gye'; el.style.cssText = 'padding:3px 6px;font:700 11px/1.35 Arial,sans-serif;text-align:center;color:#fbbf24;'; var anchor = li.querySelector('.th-gyl') || li.querySelector('[class*="description___"]'); if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling); else li.appendChild(el); }
      if (el.textContent !== txt) el.textContent = txt;
    }
  }
  setInterval(gyeTick, 1200);
  /* Awards sayfasını gezip (gizli iframe ya da sayfa açıkken) tüm honor/medal ilerlemesini otomatik topla */
  var mtFullBusy = false;
  function mtSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function mtStat(msg) { gmSet('merit-aw-st', { at: Date.now(), m: msg }); var el = document.getElementById('th-mtst'); if (el) el.textContent = msg; }
  function mtRefresh() { var o = document.getElementById('th-mtp'), l = document.getElementById('th-mt'); if (o && l) { o.remove(); mtOpen(l); } }
  /* Resmi API: odul tanimlari (torn/honors, torn/medals) + kazanilanlar (user/honors, user/medals); ilerleme personalstats ile hesaplanir */
  var mtApiBusy = false;
  function mtList(j, k) { var o = j && (j[k] || j.data || j); return Array.isArray(o) ? o : (o && typeof o === 'object' ? Object.keys(o).map(function (x) { var v = o[x]; if (v && typeof v === 'object' && v.id == null) v.id = x; return v; }) : []); }
  async function mtApiAwards(force) {
    if (mtApiBusy || !keyOk() || !ui.mtr) return;
    var c0 = gmGet('merit-api', null);
    if (!force && c0 && Date.now() - (c0.at || 0) < 6 * 3600000) return;
    if (!force && c0 && c0.fail && Date.now() - c0.fail < 900000) return;
    mtApiBusy = true;
    try {
      var kinds = [['honors', 'h'], ['medals', 'm']], c = gmGet('merit-aw', null) || { d: {} }, n = 0, err = '';
      for (var i = 0; i < kinds.length; i++) {
        var k = kinds[i][0], t = kinds[i][1], defs = null, own = null;
        try { defs = await prApi('torn/' + k); } catch (e1) { err = String((e1 && e1.message) || e1); }
        try { own = await prApi('user/' + k); } catch (e2) { err = err || String((e2 && e2.message) || e2); }
        if (defs && defs.error) { err = (defs.error.error || 'API') + ' (' + defs.error.code + ')'; defs = null; }
        var done = {}; mtList(own && !own.error ? own : null, k).forEach(function (x) { if (x && x.id != null) done[x.id] = 1; });
        mtList(defs, k).forEach(function (x) {
          if (!x || !x.name || !x.description || done[x.id]) return;
          var ex = c.d[x.name]; if (ex && ex[0] > 0) return;
          c.d[x.name] = [0, '', String(x.description).replace(/\s+/g, ' ').trim(), t]; n++;
        });
      }
      if (n) { c.at = Date.now(); gmSet('merit-aw', c); }
      gmSet('merit-api', n ? { at: Date.now(), n: n } : { at: (c0 && c0.at) || 0, fail: Date.now(), err: err });
    } catch (e) { gmSet('merit-api', { at: (c0 && c0.at) || 0, fail: Date.now(), err: String((e && e.message) || e) }); }
    mtApiBusy = false; mtLast = ''; mtRefresh();
  }
  setTimeout(function () { mtApiAwards(); setInterval(mtApiAwards, 1800000); }, 9000);
  /* Torn kurali: arka plan/gizli sayfa taramasi ve sayfayi otomatik tiklama yok; yalnizca acik awards sayfasinda gorunenler okunur */
  async function mtFullScan(force) {
    if (!ui.mtr) return;
    if (/sid=awards/i.test(location.search)) { mtAwScrape(document); mtStat(T('Awards sayfasında görünenler kaydedildi. Sekme/kategori gezdikçe daha fazlası eklenir.', 'Recorded what the Awards page shows. Browse tabs/categories to add more.')); }
    else if (force) mtStat(T('Awards sayfasını kendin aç; orada görünenler otomatik kaydedilir.', 'Open the Awards page yourself; what it shows is recorded automatically.'));
    mtApiAwards(true);
  }
  function mtAwScrape(doc) {
    doc = doc || document;
    var lis = doc.querySelectorAll('li[class*="locked___"]'), mds = doc.querySelectorAll('li[class*="medal___"]'); if (!lis.length && !mds.length && !doc.querySelector('li[class*="progressZero"]')) return;
    var c = gmGet('merit-aw', null) || { d: {} }, ch = false;
    doc.querySelectorAll('li[class*="progressZero"]').forEach(function (li) {
      var ds0 = li.querySelector('[class*="description"]'), nm0 = (li.getAttribute('aria-label') || '').replace(/\.\s*Rarity.*$/i, '').trim();
      if (!ds0 || !nm0) return;
      var e0 = [0, '', ds0.textContent.replace(/\s+/g, ' ').trim(), 'h'];
      if (JSON.stringify(c.d[nm0]) !== JSON.stringify(e0) && !(c.d[nm0] && c.d[nm0][0] > 0)) { c.d[nm0] = e0; ch = true; }
    });
    mds.forEach(function (li) {
      var pp = li.querySelector('p[class*="progress___"]'), mm = pp && /([\d,\.]+)\s*\/\s*([\d,\.]+)/.exec(pp.textContent), ti = li.querySelector('[class*="title___"]'), ds = li.querySelector('[class*="description___"]');
      if (!mm && ti && /locked/i.test(li.textContent) && !/\d{4}/.test(li.textContent)) { var nm1 = ti.textContent.trim(), e1 = [0, '', ds ? ds.textContent.replace(/\s+/g, ' ').trim() : '', 'm']; if (!(c.d[nm1] && c.d[nm1][0] > 0) && JSON.stringify(c.d[nm1]) !== JSON.stringify(e1)) { c.d[nm1] = e1; ch = true; } return; }
      if (!mm || !ti) return;
      var a = parseFloat(mm[1].replace(/,/g, '')), b = parseFloat(mm[2].replace(/,/g, '')), nm = ti.textContent.trim();
      var e = [b ? Math.round(a / b * 1000) / 10 : 0, mm[1] + ' / ' + mm[2], ds ? ds.textContent.replace(/\s+/g, ' ').trim() : '', 'm'];
      if (JSON.stringify(c.d[nm]) !== JSON.stringify(e)) { c.d[nm] = e; ch = true; }
    });
    lis.forEach(function (li) {
      var pe = li.querySelector('[class*="progressEffect"]'), nm = (li.getAttribute('aria-label') || '').replace(/\.\s*Rarity.*$/i, '').trim();
      if (!pe || !nm) return;
      var pc = parseFloat(pe.style.width) || 0, tx = (li.textContent || '').match(/([\d,\.]+)\s*\/\s*([\d,\.]+)/), ds = li.querySelector('[class*="description"]');
      var e = [pc, tx ? tx[1] + ' / ' + tx[2] : '', ds ? ds.textContent.replace(/\s+/g, ' ').trim() : '', /medal/i.test(location.hash + location.search) ? 'm' : ''];
      if (JSON.stringify(c.d[nm]) !== JSON.stringify(e)) { c.d[nm] = e; ch = true; }
    });
    if (ch) { c.at = Date.now(); gmSet('merit-aw', c); }
  }
  function mtScrape() {
    var lis = document.querySelectorAll('li[aria-label*="Upgraded:"]'); if (lis.length < 5) return;
    var out = [];
    lis.forEach(function (li) { var m = /^(.*?)\.\s*Upgraded:\s*(\d+)\s*\/\s*(\d+)/.exec(li.getAttribute('aria-label') || ''); if (m) out.push([m[1], +m[2], +m[3]]); });
    if (out.length >= 5) { var old = gmGet('merit-ups', null); if (!old || JSON.stringify(old.d) !== JSON.stringify(out)) gmSet('merit-ups', { at: Date.now(), d: out }); }
  }
  function mtTick() {
    mtScrape(); mtAwScrape();
    var a = document.getElementById('th-mt'), row = a && a.parentNode;
    if (!ui.mtr) { if (row) row.remove(); ['th-mtp', 'th-mta'].forEach(function (id) { var o = document.getElementById(id); if (o) o.remove(); }); return; }
    var host = document.querySelectorAll('[class*="userInformation___"]')[0]; if (!host) return;
    if (!row || !row.isConnected) {
      row = document.createElement('div'); row.style.cssText = 'padding:4px 6px;font:700 12px Arial,sans-serif;';
      a = document.createElement('a'); a.id = 'th-mt'; a.href = '#'; a.textContent = '▸ Merit Tracker';
      a.style.cssText = 'color:#fbbf24;text-decoration:none;cursor:pointer;';
      a.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); mtOpen(a); });
      row.appendChild(a);
    }
    var bx = document.getElementById('th-sbx2'), want = bx && bx.parentNode === host ? bx.nextSibling : null;
    if (row.parentNode !== host || (bx && bx.parentNode === host && bx.nextSibling !== row)) host.insertBefore(row, want);
    var o1 = document.getElementById('th-mtp'), o2 = document.getElementById('th-mta');
    if (o1 && o1.previousSibling !== row) host.insertBefore(o1, row.nextSibling);
    if (o2) { var pv = o1 && o1.parentNode === host ? o1 : row; if (o2.previousSibling !== pv) host.insertBefore(o2, pv.nextSibling); }
  }
  setInterval(mtTick, 1500);

  /* Hapishane: BUST onay kutusunu otomatik Yes yap (yalnızca breakout; bail'e dokunmaz) */
  function jlbTick() {
    if (!ui.jlb) return;
    var bx = document.querySelectorAll('.confirm-bust');
    for (var i = 0; i < bx.length; i++) {
      var b = bx[i], y = b.querySelector('a.action-yes');
      if (!y || b.getAttribute('data-thauto')) continue;
      var vis = b.offsetParent !== null || (b.style && b.style.display === 'block');
      if (!vis || !/breakout/i.test(y.getAttribute('href') || '')) continue;
      b.setAttribute('data-thauto', '1');
      setTimeout(function (yy) { return function () { try { yy.click(); } catch (e) {} }; }(y), 150);
    }
  }
  setInterval(jlbTick, 400);

  /* NPC loot seviyesi: hastaneden çıkıştan itibaren 30 / 90 / 210 / 450 dk (Torn wiki, patch #101) */
  var NPCS = [['Duke', 4], ['Leslie', 15], ['Jimmy', 19], ['Fernando', 20], ['Tiny', 21], ['Scrooge', 10]], NPC_T = [30, 90, 210, 450], npcBusy = false;
  function npcDur(ms) { var m = Math.max(0, Math.round(ms / 60000)), u = T(['g', 's', 'dk'], ['d', 'h', 'm']); return m >= 1440 ? Math.floor(m / 1440) + u[0] + ' ' + Math.floor(m % 1440 / 60) + u[1] : m >= 60 ? Math.floor(m / 60) + u[1] + ' ' + (m % 60) + u[2] : m + u[2]; }
  async function npcLoad(force) {
    var c = gmGet('npc-d', null);
    if (npcBusy || (!force && c && Date.now() - c.at < 90000) || !keyOk()) return;
    npcBusy = true;
    var rel = gmGet('npc-rel', {}) || {}, res = {}, err = '';
    for (var i = 0; i < NPCS.length; i++) {
      try {
        var j = await prApi('user/' + NPCS[i][1] + '/profile'), p = (j && j.profile) || j || {}, st = p.status || {}, la = p.last_action || {};
        if (j && j.error) { err = j.error.error || 'API'; break; }
        var until = Number(st.until) || 0, state = String(st.state || '');
        if (/hospital/i.test(state) && until > 0) { rel[NPCS[i][1]] = until * 1000; res[NPCS[i][1]] = { h: until * 1000 }; }
        else res[NPCS[i][1]] = { h: 0, st: state, la: Number(la.timestamp) * 1000 || 0 };
      } catch (e) { err = (e && e.message) || '?'; break; }
    }
    gmSet('npc-rel', rel); gmSet('npc-d', { at: Date.now(), d: res, e: err });
    npcBusy = false;
  }
  function npcHtml() {
    var c = gmGet('npc-d', null), rel = gmGet('npc-rel', {}) || {}, now = Date.now(), h = '';
    if (!c) return T('Yükleniyor…', 'Loading…');
    if (c.e) h += '<div style="color:#f87171;">' + String(c.e).replace(/</g, '&lt;') + '</div>';
    NPCS.forEach(function (n) {
      var d = c.d[n[1]] || {}, r = d.h || rel[n[1]] || 0, line;
      if (d.h && d.h > now) line = '<span style="color:#f87171;">' + T('Hastanede, çıkışa ', 'In hospital, out in ') + npcDur(d.h - now) + '</span> · ' + T('sonra seviye 1', 'then level 1');
      else if (r) {
        var el = (now - r) / 60000, lv = 1; for (var k = 0; k < NPC_T.length; k++) if (el >= NPC_T[k]) lv = k + 2;
        var nx = lv <= 4 ? npcDur((NPC_T[lv - 1] - el) * 60000) : '';
        line = '<b style="color:' + (lv >= 4 ? '#86efac' : '#e5e7eb') + ';">' + T('Seviye ', 'Level ') + lv + '</b>' + (nx ? ' · ' + T('sonraki seviye ', 'next level in ') + nx : ' · ' + T('en yüksek', 'max'));
      } else if (d.la) {
        var el2 = (now - d.la) / 60000, lv2 = 1; for (var k2 = 0; k2 < NPC_T.length; k2++) if (el2 >= NPC_T[k2]) lv2 = k2 + 2;
        line = '<span style="color:#9ca3af;">' + T('Tahmini (son aktiviteye göre, doğrulanmadı): ', 'Estimate (from last action, unverified): ') + '</span><b>' + T('Seviye ', 'Level ') + lv2 + '</b> <span style="color:#9ca3af;">· ' + T('son aktivite ', 'last action ') + npcDur(now - d.la) + T(' önce', ' ago') + '</span>';
      } else line = '<span style="color:#9ca3af;">' + T('Çıkış zamanı bilinmiyor (hastanedeyken henüz görülmedi)', 'Release time unknown (not seen in hospital yet)') + '</span>';
      h += '<div style="padding:2px 0;border-top:1px solid #374151;"><b>' + n[0] + '</b> ' + line + '</div>';
    });
    return h + '<div style="margin-top:4px;font-size:10px;color:#9ca3af;">' + T('Seviye hastaneden çıkıştan itibaren sayılır (30/90/210/450 dk). Çıkış zamanı, NPC hastanedeyken görüldüğü anda kaydedilir.', 'Level counts from hospital release (30/90/210/450 min). Release time is stored when the NPC is seen in hospital.') + '</div>';
  }
  function npcTick() {
    var row = document.getElementById('th-npcrow'), pn = document.getElementById('th-npcp');
    if (!ui.npc) { if (row) row.remove(); if (pn) pn.remove(); return; }
    var host = document.querySelectorAll('[class*="userInformation___"]')[0], anchor = document.getElementById('th-mt');
    if (!host) return;
    if (!row || !row.isConnected) {
      row = document.createElement('div'); row.id = 'th-npcrow'; row.style.cssText = 'padding:4px 6px;font:700 12px Arial,sans-serif;';
      var a = document.createElement('a'); a.href = '#'; a.textContent = '▸ NPC Loot'; a.style.cssText = 'color:#fbbf24;text-decoration:none;cursor:pointer;';
      a.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var o = document.getElementById('th-npcp'); if (o) { o.remove(); return; }
        o = document.createElement('div'); o.id = 'th-npcp'; o.style.cssText = 'box-sizing:border-box;width:100%;margin-top:4px;padding:6px 8px;background:#1f2937;border:1px solid #4b5563;border-radius:4px;font:12px Arial,sans-serif;color:#e5e7eb;';
        o.innerHTML = npcHtml(); row.parentNode.insertBefore(o, row.nextSibling); npcLoad(true).then(function () { var q = document.getElementById('th-npcp'); if (q) q.innerHTML = npcHtml(); });
      });
      row.appendChild(a);
    }
    var ref = anchor && anchor.parentNode && anchor.parentNode.parentNode === host ? (document.getElementById('th-mta') && document.getElementById('th-mta').parentNode === host ? document.getElementById('th-mta') : (document.getElementById('th-mtp') && document.getElementById('th-mtp').parentNode === host ? document.getElementById('th-mtp') : anchor.parentNode)) : null;
    var want = ref ? ref.nextSibling : null;
    if (row.parentNode !== host || (ref && row.previousSibling !== ref)) host.insertBefore(row, want);
    if (pn && pn.previousSibling !== row) host.insertBefore(pn, row.nextSibling);
    npcLoad(false);
    if (pn) pn.innerHTML = npcHtml();
  }
  setInterval(npcTick, 5000);

  /* Borsa: her hissenin altına blok maliyeti ve günlük getiri (yalnızca veri) */
  var stkBusy = false;
  function stkFmt(n) { n = Number(n) || 0; return n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n); }
  async function stkLoad() {
    var c = gmGet('stk-data', null);
    if (stkBusy || (c && Date.now() - c.at < 3600000) || (c && c.fail && Date.now() - c.fail < 300000) || !keyOk()) return;
    stkBusy = true;
    try {
      var j = await prApi('torn/stocks');
      if (j && j.error) throw new Error(j.error.error || 'API');
      var st = (j && j.stocks) || j, list = Array.isArray(st) ? st : Object.keys(st || {}).map(function (k) { return Object.assign({ id: k }, st[k]); }), out = {};
      list.forEach(function (x) {
        if (!x || typeof x !== 'object') return;
        var b = x.bonus || x.benefit || {}, req = Number(b.requirement || b.required_shares || b.shares || x.requirement), fq = Number(b.frequency || b.days || b.period || x.frequency);
        if (x.id != null && req > 0 && fq > 0) out[String(x.id)] = { r: req, f: fq };
      });
      if (!Object.keys(out).length) throw new Error(T('Beklenmeyen yanıt: ', 'Unexpected response: ') + JSON.stringify(j).slice(0, 120));
      gmSet('stk-data', { at: Date.now(), d: out });
    } catch (e) { gmSet('stk-data', { at: 0, fail: Date.now(), d: {}, m: (e && e.message) || '?' }); }
    stkBusy = false;
  }
  async function stkValue(desc) {
    var m = /^\$([\d,]+)$/.exec(desc.trim()); if (m) return parseFloat(m[1].replace(/,/g, ''));
    var it = /^(\d+)x (.+)$/i.exec(desc.trim()); if (!it) return null;
    try {
      var key = keyOk(); if (!key) return null;
      var ids = await mfIds(key), nm0 = it[2].trim().toLowerCase(), id = ids[nm0], mv = gmGet('item-mv', null);
      if (!id) { var nn = nm0.replace(/[^a-z0-9]/g, ''); Object.keys(ids).some(function (k) { if (k.replace(/[^a-z0-9]/g, '') === nn) { id = ids[k]; return true; } return false; }); }
      if (id && mv && mv[id]) return Number(it[1]) * Number(mv[id]);
      if (id) {
        var sc = gmGet('stk-mv', {}) || {}, ce = sc[id];
        if (ce && Date.now() - ce.at < 86400000) return ce.v ? Number(it[1]) * ce.v : null;
        var q = await mfQuote(key, id), v = Number(q.avg) || (q.l && q.l[0] ? q.l[0].p : 0) || 0;
        sc = gmGet('stk-mv', {}) || {}; sc[id] = { at: Date.now(), v: v }; gmSet('stk-mv', sc);
        return v ? Number(it[1]) * v : null;
      }
    } catch (e) {}
    return null;
  }
  async function stkTick() {
    var old = document.querySelectorAll('.th-stk');
    if (!ui.stk2) { old.forEach(function (e) { e.remove(); }); return; }
    if (!/sid=stocks/i.test(location.search)) return;
    var rows = document.querySelectorAll('ul[class*="stock___"][id]'); if (!rows.length) return;
    await stkLoad();
    var c = gmGet('stk-data', null), d = c && c.d || {};
    for (var i = 0; i < rows.length; i++) {
      var ul = rows[i], id = ul.id, nx = ul.previousElementSibling, el = nx && nx.classList && nx.classList.contains('th-stk') ? nx : null;
      var pl = ul.querySelector('[class*="stockPrice"]'), dv = ul.querySelector('[class*="stockDividend"]');
      var pm = pl && /\$([\d,\.]+)/.exec(pl.getAttribute('aria-label') || ''), dm = dv && /Dividend:\s*(.*?)\.\s*Status/.exec(dv.getAttribute('aria-label') || '');
      var sig = (pm ? pm[1] : '') + '|' + (dm ? dm[1] : '') + '|' + (d[id] ? 1 : 0);
      if (el && el.getAttribute('data-s') === sig) continue;
      if (!el) { el = document.createElement('div'); el.className = 'th-stk'; ul.parentNode.insertBefore(el, ul); }
      el.setAttribute('data-s', sig);
      el.style.cssText = 'font:12px Arial,sans-serif;color:#9ca3af;padding:6px 12px 2px;border-left:3px solid #4b5563;';
      if (!d[id]) { el.textContent = T('Blok bilgisi yok', 'No block data') + (c && c.m ? ' (' + c.m + ')' : ''); continue; }
      var price = pm ? parseFloat(pm[1].replace(/,/g, '')) : 0, cost = price * d[id].r, val = dm ? await stkValue(dm[1]) : null;
      var txt = T('Blok: ', 'Block: ') + d[id].r.toLocaleString('en-US') + T(' pay = ', ' shares = ') + stkFmt(cost) + ' · ' + T('her ', 'every ') + d[id].f + T(' günde ', ' days ');
      txt += val != null && cost > 0 ? (dm && /^\d+x /i.test(dm[1].trim()) ? dm[1].trim() + ' ≈ ' : '') + stkFmt(val) + ' → ' + T('günlük ', 'daily ') + stkFmt(val / d[id].f) + ' (' + (val / d[id].f / cost * 100).toFixed(3) + '%)' : T('(değer hesaplanamadı)', '(value unknown)');
      el.textContent = txt;
      if (val != null && cost > 0) { el.setAttribute('data-r', String(val / d[id].f / cost)); el.setAttribute('data-c', String(cost)); el.setAttribute('data-n', (ul.querySelector('[class*="nameContainer"]') || {}).textContent || id); el.setAttribute('data-t', txt); }
      else { el.removeAttribute('data-r'); }
    }
    var all = [].slice.call(document.querySelectorAll('.th-stk[data-r]')).sort(function (x, y) { return Number(y.getAttribute('data-r')) - Number(x.getAttribute('data-r')); });
    all.forEach(function (e, k) { var t = e.getAttribute('data-t'); e.textContent = '#' + (k + 1) + ' · ' + t; });
    var host = rows[0].parentNode, sum = document.getElementById('th-stks');
    if (!all.length) { if (sum) sum.remove(); return; }
    if (!sum) { sum = document.createElement('div'); sum.id = 'th-stks'; sum.style.cssText = 'font:12px Arial,sans-serif;color:#e5e7eb;background:#1f2937;border:1px solid #4b5563;border-radius:4px;padding:6px 10px;margin:4px 0 6px;'; host.insertBefore(sum, host.firstChild); }
    var money = Number((document.getElementById('user-money') || { dataset: {} }).dataset.money) || 0;
    var lines = all.slice(0, 5).map(function (e, k) { var c = Number(e.getAttribute('data-c')); return (k + 1) + '. ' + String(e.getAttribute('data-n')).trim() + ' · ' + T('günlük ', 'daily ') + (Number(e.getAttribute('data-r')) * 100).toFixed(3) + '% · ' + T('blok ', 'block ') + stkFmt(c) + (money && c <= money ? ' ✓' : ''); });
    sum.textContent = T('Günlük getiriye göre ilk 5 (✓ = parana yetiyor). Geçmiş ödeme/maliyet oranıdır, hisse fiyatı değişir; kâr garantisi değildir.', 'Top 5 by daily return (✓ = you can afford it). Based on payout/cost ratio; share prices move and nothing is guaranteed.') + '\n' + lines.join('\n');
    sum.style.whiteSpace = 'pre-line';
  }
  setInterval(stkTick, 2500);

  /* Faction OC: her suç için slot başarı şansı özeti (ağırlıklı + ortalama, en zayıf halka) */
  var ocwBusy = false;
  function ocN(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  async function ocwLoad() {
    var c = gmGet('oc-w', null);
    if (c && c.d && Date.now() - c.at < 86400000) return;
    if (ocwBusy || (c && c.fail && Date.now() - c.fail < 600000)) return;
    ocwBusy = true;
    try {
      var r = await gmFetch('https://tornprobability.com:3000/api/GetRoleWeights'), j = await r.json(), m = {};
      Object.keys(j || {}).forEach(function (cn) { var roles = j[cn]; if (!roles || typeof roles !== 'object') return; var o = {}; Object.keys(roles).forEach(function (rn) { var w = Number(roles[rn]); if (isFinite(w)) o[ocN(rn)] = w; }); m[ocN(cn)] = o; });
      if (Object.keys(m).length) gmSet('oc-w', { at: Date.now(), d: m }); else gmSet('oc-w', { at: (c && c.at) || 0, d: c && c.d, fail: Date.now() });
    } catch (e) { gmSet('oc-w', { at: (c && c.at) || 0, d: c && c.d, fail: Date.now() }); }
    ocwBusy = false;
  }
  function ocsTick() {
    var old = document.querySelectorAll('.th-ocs, .th-ocw');
    if (!ui.ocs || !/factions\.php/i.test(location.pathname)) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    ocwLoad();
    var wc = gmGet('oc-w', null), W = wc && wc.d ? wc.d : null;
    var sc = document.querySelectorAll('[class*="successChance___"]'), groups = [], gh = [];
    for (var i = 0; i < sc.length; i++) {
      var g = sc[i].parentNode && sc[i].parentNode.parentNode ? sc[i].parentNode.parentNode.parentNode : null;
      if (!g) continue;
      var ix = groups.indexOf(g); if (ix < 0) { groups.push(g); gh.push([]); ix = groups.length - 1; }
      var te = sc[i].parentNode.querySelectorAll('[class*="title___"]')[0], v = Number(String(sc[i].textContent).replace(/[^\d.]/g, ''));
      if (isFinite(v) && String(sc[i].textContent).trim() !== '') gh[ix].push([te ? te.textContent.trim() : '?', v, te]);
    }
    for (var q = 0; q < groups.length; q++) {
      var arr = gh[q], el = groups[q].querySelectorAll('.th-ocs')[0];
      if (!arr.length) { if (el) el.remove(); continue; }
      var sum = 0, mn = arr[0]; arr.forEach(function (a) { sum += a[1]; if (a[1] < mn[1]) mn = a; });
      var card = groups[q].closest ? groups[q].closest('[data-oc-id]') : null, pt = card ? card.querySelectorAll('[class*="panelTitle"]')[0] : null, cw = W && pt ? W[ocN(pt.textContent)] : null;
      var wsum = 0, wtot = 0, miss = 0;
      if (cw) arr.forEach(function (a) { var rn = ocN(a[0]), w = cw[rn]; if (w == null) w = cw[rn.replace(/\d+$/, '')]; if (w == null) { miss++; return; } wsum += w * a[1]; wtot += w; });
      arr.forEach(function (a) {
        if (!a[2] || !a[2].isConnected) return;
        var rn = ocN(a[0]), w = cw ? cw[rn] : null; if (w == null && cw) w = cw[rn.replace(/\d+$/, '')];
        var wp = w != null && wtot > 0 && !miss ? Math.round(w / wtot * 100) : (w != null ? Math.round(w) : null), sp = a[2].parentNode.querySelectorAll('.th-ocw')[0];
        if (wp == null) { if (sp) sp.remove(); return; }
        if (!sp) { sp = document.createElement('span'); sp.className = 'th-ocw'; sp.style.cssText = 'margin-left:5px;font:700 10px Arial,sans-serif;color:#9ca3af;'; a[2].parentNode.insertBefore(sp, a[2].nextSibling); }
        var tw = wp + (wtot > 0 && !miss ? '%' : '');
        if (sp.textContent !== tw) sp.textContent = tw;
        sp.title = T('Bu rolün ağırlıklı hesaptaki payı (tornprobability.com)', 'This role share in the weighted calculation (tornprobability.com)');
      });
      var txt = (cw && !miss && wtot > 0 ? T('Ağırlıklı %', 'Weighted ') + (wsum / wtot).toFixed(1) + (T('', '%')) + ' · ' : '') + T('Ortalama %', 'Average ') + (sum / arr.length).toFixed(0) + (T('', '%')) + ' · ' + T('en düşük: ', 'lowest: ') + mn[0] + ' ' + mn[1] + '%';
      if (!el) { el = document.createElement('div'); el.className = 'th-ocs'; el.style.cssText = 'margin:4px 0;padding:3px 8px;border-radius:4px;background:#2a2a2a;font:700 11px Arial,sans-serif;'; groups[q].appendChild(el); }
      var main = cw && !miss && wtot > 0 ? wsum / wtot : mn[1];
      el.style.color = main >= 75 ? '#86efac' : main >= 60 ? '#fbbf24' : '#f87171';
      el.title = cw && !miss ? T('Ağırlıklı değer: tornprobability.com rol ağırlıklarıyla hesaplandı', 'Weighted value uses the role weights from tornprobability.com') : T('Ağırlık verisi yok ya da bu suç için eşleşmedi; basit ortalama gösteriliyor', 'No weights for this crime; showing the simple average');
      if (el.textContent !== txt) el.textContent = txt;
    }
  }
  setInterval(ocsTick, 1500);

  /* Şirket: Stock Shipments formunu hedef güne göre otomatik doldur */
  function cstNum(t) { return Number(String(t || '').replace(/[^\d]/g, '')) || 0; }
  function cstFire(el) { ['input', 'keyup', 'change', 'blur'].forEach(function (n) { try { el.dispatchEvent(new Event(n, { bubbles: true })); } catch (e) {} }); }
  function cstFill(form, days, clear, all, sold0) {
    var lis = form.querySelectorAll('ul.stock-list > li'), items = [], sumNeed = 0, stockTot = 0, cap = 0;
    var scope = form.parentNode ? form.parentNode.textContent : '', cm = /Storage capacity:\s*([\d,]+)\s*\/\s*([\d,]+)/i.exec(scope);
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i], st = li.querySelectorAll('.info-wrap .stock')[0], sd = li.querySelectorAll('.info-wrap .sold-daily')[0], vis = li.querySelectorAll('input[type="text"].input-money')[0], hid = li.querySelectorAll('input[type="hidden"].input-money')[0];
      if (!vis) continue;
      var stock = st ? cstNum(String(st.textContent).replace(/In Stock:?/i, '')) : 0, sold = sd ? cstNum(String(sd.textContent).replace(/Sold Daily:?/i, '')) : 0;
      var need = clear ? 0 : (sold0 ? sold : Math.max(0, Math.ceil(sold * days - stock)));
      items.push({ vis: vis, hid: hid, need: need, stock: stock, sold: sold }); sumNeed += need; stockTot += stock;
    }
    cap = cm ? cstNum(cm[2]) : 0;
    var free = cap ? Math.max(0, cap - stockTot) : Infinity, ratio = sumNeed > free ? free / sumNeed : 1;
    if (all && cap && !clear) {
      var lo = 0, hi = 100000, need2 = function (D) { var t = 0; items.forEach(function (it) { t += Math.max(0, Math.ceil(it.sold * D - it.stock)); }); return t; };
      for (var bi = 0; bi < 60; bi++) { var mid = (lo + hi) / 2; if (need2(mid) > free) hi = mid; else lo = mid; }
      items.forEach(function (it) { it.need = Math.max(0, Math.floor(it.sold * lo - it.stock)); });
      ratio = 1; sumNeed = need2(lo); days = lo;
    }
    items.forEach(function (it) {
      var q = Math.floor(it.need * ratio), v = q > 0 ? String(q) : '';
      it.vis.value = v; if (it.hid) it.hid.value = v;
      cstFire(it.vis);
    });
    return { sumNeed: sumNeed, free: free, ratio: ratio, n: items.length, days: days, cap: cap };
  }
  function cstTick() {
    var panel = document.getElementById('th-cst'), form = document.querySelectorAll('form[action*="step=stock1"]')[0];
    if (!ui.cst || !/companies\.php/i.test(location.pathname) || !form) { if (panel) panel.remove(); return; }
    if (panel && panel.isConnected && panel.nextSibling && form.contains(panel)) return;
    if (panel) panel.remove();
    var wrap = form.querySelectorAll('.stock-list-wrap')[0] || form.firstChild;
    panel = document.createElement('div'); panel.id = 'th-cst';
    panel.style.cssText = 'margin:8px 10px;padding:8px 10px;background:#2a2a2a;border-radius:6px;font:12px Arial,sans-serif;color:#ddd;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;';
    var d = Number(gmGet('cst-days', 2)) || 2;
    panel.innerHTML = '<b>' + T('Otomatik sipariş', 'Auto order') + '</b><button type="button" data-sold="1" title="' + T('Her ürün için günlük satış adedi kadar sipariş yazar (mevcut stoğa bakmaz)', 'Enters the Sold Daily amount for every item (ignores current stock)') + '" style="padding:3px 10px;border:0;border-radius:4px;background:#b45309;color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;">' + T('Satılan kadar al', 'Buy sold amount') + '</button><span>' + T('Hedef stok (gün):', 'Target stock (days):') + ' <input type="text" data-d="1" value="' + d + '" style="width:44px;padding:1px 4px;background:#111827;color:#e5e7eb;border:1px solid #4b5563;border-radius:3px;"></span>'
      + '<button type="button" data-go="1" style="padding:3px 10px;border:0;border-radius:4px;background:#2563eb;color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;">' + T('Doldur', 'Fill') + '</button>'
      + '<button type="button" data-all="1" style="padding:3px 10px;border:0;border-radius:4px;background:#047857;color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;">' + T('Depoyu doldur', 'Fill storage') + '</button>'
      + '<button type="button" data-clr="1" style="padding:3px 10px;border:0;border-radius:4px;background:#4b5563;color:#fff;font:700 12px Arial,sans-serif;cursor:pointer;">' + T('Temizle', 'Clear') + '</button><span id="th-cstm" style="color:#9ca3af;"></span>';
    form.insertBefore(panel, wrap);
    panel.addEventListener('click', function (ev) {
      var t = ev.target; if (!t || !t.getAttribute) return;
      var go = t.getAttribute('data-go'), clr = t.getAttribute('data-clr'), all = t.getAttribute('data-all'), sld = t.getAttribute('data-sold');
      if (!go && !clr && !all && !sld) return;
      ev.preventDefault(); ev.stopPropagation();
      var dd = Number(String(panel.querySelector('input[data-d]').value).replace(',', '.')) || 0;
      if (go && dd <= 0) { document.getElementById('th-cstm').textContent = T('Gün sayısı gir', 'Enter days'); return; }
      if (go) gmSet('cst-days', dd);
      var r = cstFill(form, dd, !!clr, !!all, !!sld), m = document.getElementById('th-cstm');
      if (sld) { if (m) m.textContent = r.ratio < 1 ? T('Satılan kadar yazıldı; depo dolu olacağı için %' + Math.round(r.ratio * 100) + ' oranında kısıldı', 'Sold amount entered; scaled to ' + Math.round(r.ratio * 100) + '% to fit the storage') : T('Her ürüne günlük satış adedi kadar yazıldı', 'Entered the Sold Daily amount for every item'); return; }
      if (all && !r.cap) { m.textContent = T('Depo kapasitesi sayfada bulunamadı', 'Storage capacity not found on the page'); return; }
      if (m) m.textContent = clr ? T('Temizlendi', 'Cleared') : all ? T('Depo dolduruldu: her ürün yaklaşık ' + r.days.toFixed(1) + ' günlük stoğa getirildi', 'Storage filled: every item brought to about ' + r.days.toFixed(1) + ' days of stock') : r.ratio < 1 ? T('Depo dolu olacağı için sipariş %' + Math.round(r.ratio * 100) + ' oranında kısıldı', 'Order scaled to ' + Math.round(r.ratio * 100) + '% to fit storage') : T(r.n + ' ürün dolduruldu', r.n + ' items filled');
    });
  }
  setInterval(cstTick, 1000);

  /* Güncelleme notları: sürüm değişince atlanan tüm sürümleri sırayla göster */
  var TH_VER = '1.7.62';
  var PN_LOC = { o: ['Ayarlar › Diğer sayfalar', 'Settings › Other pages'], s: ['Ayarlar › Kenar çubuğu', 'Settings › Sidebar'], b: ['Ayarlar › Bildirimler', 'Settings › Notifications'], n: ['Ayarı yok, otomatik çalışır', 'No setting, works automatically'] };
  var CHANGES = [
    ['1.5.86', 'o', ['NPC mağazalarında Shop Analyzer: piyasa fiyatı ve tahmini kâr.'], ['Shop Analyzer in NPC shops: market price and estimated profit.']],
    ['1.5.87', 'o', ['Crimes: seçenek bazında ortalama $/nerve ve başarı oranı kaydı (Search for Cash, Bootlegging, Graffiti, Shoplifting, Pickpocketing).'], ['Crimes: logs average $/nerve and success rate per option (Search for Cash, Bootlegging, Graffiti, Shoplifting, Pickpocketing).']],
    ['1.5.91', 'o', ['Stake out: can yüzdesi eşiğinin altına inince uyarı (profildeki Stake out panelinden ayarlanır).'], ['Stake out: alert when life drops below a percentage (set in the profile Stake out panel).']],
    ['1.5.92', 'o', ['Hapishane sayfasında seviye, süre ve FF filtresi.'], ['Jail page: level, time and FF filter.']],
    ['1.5.93', 'o', ['Profil sayfasında seninle bu oyuncu arasındaki saldırı geçmişi özeti.'], ['Profile page: attack history summary between you and the player.']],
    ['1.5.94', 'o', ['Pickpocketing: hedefler kayıtlı başarı oranına göre renkleniyor (Crimes kaydı açık olmalı).'], ['Pickpocketing: targets are coloured by your logged success rate (needs the Crimes logging option).']],
    ['1.5.99', 'o', ['Merit Tracker: kenar çubuğunda Merits altında açılır pencere.'], ['Merit Tracker: popup under Merits in the sidebar.']],
    ['1.5.98', 'o', ['Silah bonus açıklamaları: Eşyalar sayfası, loadout, Item Market ve Bazaar.'], ['Weapon bonus descriptions: Items page, loadout, Item Market and Bazaar.']],
    ['1.6.0', 'o', ['Faction OC sayfasında her suç için slot başarı ortalaması ve en zayıf halka.'], ['Faction OC page: average slot success and weakest slot per crime.']],
    ['1.6.3', 'o', ['Şirket Stock Shipments: hedef gün sayısına göre otomatik sipariş doldurma ve "Depoyu doldur" düğmesi.'], ['Company Stock Shipments: auto-fill the order for a target number of days, plus a "Fill storage" button.']],
    ['1.6.5', 's', ['"Nerve refill hazır" uyarısı bugün kullanılmışsa artık çıkmıyor.'], ['"Nerve refill ready" no longer shows when it was already used today.']],
    ['1.6.6', 'o', ['Gym Coach: Baldr\'s Ratio ve Hank\'s Ratio hazır oranları (Gym sayfasındaki panelden seçilir).'], ['Gym Coach: Baldr\'s and Hank\'s ratio presets (chosen in the panel on the Gym page).']],
    ['1.6.7', 'o', ['OC sayfasında ağırlıklı başarı değeri (tornprobability.com rol ağırlıkları).'], ['Weighted success on the OC page (role weights from tornprobability.com).']],
    ['1.6.8', 'n', ['Güncelleme notu penceresi: her yeni sürümde bir kez açılır.'], ['Patch notes window: shown once per new version.']],
    ['1.6.9', 'n', ['Güncelleme notlarında yeniliğin hangi ayarlarda olduğu yazıyor; atlanan sürümler sırayla gösteriliyor (Sonraki / Önceki).'], ['Patch notes now say where each feature is in the settings; skipped versions are shown one by one (Next / Back).']],
    ['1.6.10', 'o', ['Merit Tracker: upgrade isimleri ve seviyeleri (Life 4 / 10 gibi), boşta ve harcanan merit. Merits sayfasını bir kez açman yeter.'], ['Merit Tracker: upgrade names and levels (e.g. Life 4 / 10), available and used merits. Open the Merits page once.']],
    ['1.6.11', 'o', ['Merit Tracker: Awards sayfasında açtığın honor ve medalların ilerlemesinden "kazanmaya en yakın ödüller" listesi.'], ['Merit Tracker: "closest awards" list built from the honors and medals progress on the Awards page you opened.']],
    ['1.6.12', 'o', ['Merit Tracker: en üstte merit kazanmaya en yakın ödüller, upgrade seviyeleri açılır bölüme alındı; koyu satır yazıları düzeltildi.'], ['Merit Tracker: closest awards first, upgrade levels moved into a collapsible section; dark row text fixed.']],
    ['1.6.13', 'o', ['Merit Tracker: uçuş, saldırı, gym, crimes gibi sayfalara girince o sayfayla ilgili ödüllerin (örn. Güney Afrika için uçarken Travel ödüllerinin) ilerlemesi kenar çubuğunda, Bağlantılar bölümünün altında otomatik açılır. Kapatmak için ayarlardaki yeni kutuyu kaldır.'], ['Merit Tracker: on pages like travel, attack, gym and crimes, a small popup automatically shows progress of the awards related to that page (e.g. Travel awards when flying to South Africa). Untick the new setting to turn it off.']],
    ['1.6.14', 'o', ['Merit Tracker: ödül ilerlemesi artık Awards sayfasını elle gezmeden otomatik toplanıyor (arka planda, 6 saatte bir); popup kenar çubuğunda Bağlantılar\u0027ın altında açılıyor.'], ['Merit Tracker: award progress is now collected automatically in the background (every 6 hours) without visiting the Awards page; the popup opens in the sidebar under Links.']],
    ['1.6.15', 'b', ['Ayarlar toparlandı: yeni "Bildirimler" bölümü (enerji, ilaç, tıbbi, booster, chain, hastane olaylarını tek tek seçebilirsin, ses ve ön uyarı da burada); Kenar çubuğu ve Diğer sayfalar alt başlıklara bölündü.'], ['Settings reorganised: new "Notifications" section (pick energy, drug, medical, booster, chain and hospital events individually; sound and early warning are here too); Sidebar and Other pages are split into sub-sections.']],
    ['1.6.16', 'o', ['Merit Tracker satırı artık Notlar/Bağlantılar gibi kenar çubuğunda Bağlantılar\u0027ın altında; ödül taraması arka planda başarısız olursa Awards sayfasını açınca orada otomatik taranır; popupta "Şimdi tara" ve durum yazısı var.'], ['The Merit Tracker row now sits under Links in the sidebar; if the background scan fails, opening the Awards page scans it there automatically; the popup has a "Scan now" link and a status line.']],
    ['1.6.17', 'o', ['Merit Tracker: uçuş sayfasında seçtiğin ülke otomatik algılanıyor; henüz ilerlemesi sıfır olan honorlar da otomatik pencerede çıkıyor; satır düzeni daraltıldı, yüzdeler artık taşmıyor.'], ['Merit Tracker: the destination chosen on the travel page is detected automatically; honors with zero progress now show in the auto popup; rows are narrower and percentages no longer overflow.']],
    ['1.6.18', 'o', ['Merit Tracker: ödül verisi yenilenince (sıfır ilerlemeli honorlar dahil) bir kez otomatik yeniden taranır; ülke seçilince ülkeye özel ve genel uçuş ödülleri birlikte gösterilir.'], ['Merit Tracker: award data is rescanned once automatically (including zero-progress honors); with a destination chosen, country-specific and generic travel awards are shown together.']],
    ['1.6.19', 'o', ['Merit Tracker: tarama durumu canlı güncelleniyor (hangi sekme/kategori), bitince açık pencere kendini yeniler.'], ['Merit Tracker: scan status updates live (tab/category), and the open panel refreshes itself when the scan ends.']],
    ['1.6.20', 'o', ['Merit Tracker: uçuş sayfasında artık tüm ülkelerin olası ödülleri gösteriliyor (seçtiğin ülke en üstte).'], ['Merit Tracker: the travel page now shows possible awards for all countries (the chosen country first).']],
    ['1.6.21', 'o', ['Merit Tracker: Torn ilerlemesini göstermediği honorlarda yanlış "%0" yazmak yerine "—" gösteriliyor.'], ['Merit Tracker: honors where Torn does not show progress now display "—" instead of a wrong "0%".']],
    ['1.6.22', 'o', ['Merit Tracker: "Travel to <ülke> N times" honorlarında ilerleme API kişisel istatistiklerinden (ülkeye uçuş sayın) hesaplanıyor.'], ['Merit Tracker: for "Travel to <country> N times" honors, progress is computed from your API personal stats (flights per country).']],
    ['1.6.23', 'o', ['Merit Tracker: ilerlemesi gösterilmeyen honorlar için (uçuş, finishing hit, defend, critical, rounds, refill, bounty, OC, stat kazanımı vb.) ilerleme API kişisel istatistiklerinden hesaplanıyor.'], ['Merit Tracker: for honors without shown progress (travel, finishing hits, defends, criticals, rounds, refills, bounties, OC, stat gains etc.) progress is computed from your API personal stats.']],
    ['1.6.24', 'o', ['Merit Tracker: istatistik çekme iki yolla deneniyor ve sonucu (başarı ya da hata nedeni) pencerede yazıyor.'], ['Merit Tracker: stats are fetched in two ways and the result (success or error reason) is shown in the panel.']],
    ['1.6.25', 'o', ['Merit Tracker: otomatik tarama artık Awards sayfasının arama kutusunu da kullanıyor (aramada tüm ödüllerin ilerlemesi görünüyor).'], ['Merit Tracker: the automatic scan now also uses the Awards page search box (search shows progress for all awards).']],
    ['1.6.26', 'o', ['Merit Tracker: okunan istatistik alanlarının adları durum satırında yazıyor.'], ['Merit Tracker: the names of the stat fields read are shown in the status line.']],
    ['1.6.27', 'o', ['Merit Tracker: tüm istatistik yolları okunup ödül açıklamalarıyla esnek eşleştiriliyor; medalların "Locked" (ilerlemesiz) olanları da kaydediliyor.'], ['Merit Tracker: all stat paths are read and matched flexibly to award descriptions; locked medals without progress are also stored.']],
    ['1.6.28', 'o', ['Borsa sayfası: her hissenin altına blok maliyeti, ödeme sıklığı ve günlük getiri (yalnızca veri, öneri değil). Ayar: Mağaza, mülk ve takas bölümünde.'], ['Stock market page: block cost, payout frequency and daily return under every stock (data only, no advice). Setting: Shops, property and trades section.']],
    ['1.6.29', 'o', ['Hapishane: BUST onay kutusu (Yes) otomatik onaylanabiliyor. Dikkat: 5 nerve harcar. Ayar: Suçlar, OC ve hapishane bölümünde.'], ['Jail: the BUST confirmation (Yes) can be confirmed automatically. Careful: it spends 5 nerve. Setting: Crimes, OC and jail section.']],
    ['1.6.30', 'o', ['Borsa sayfası: hisseler günlük getiriye göre sıralanıyor (#1, #2…) ve üstte parana yetenlerin işaretlendiği ilk 5 listesi var. Ayar aynı: Mağaza, mülk ve takas.'], ['Stock market page: stocks are ranked by daily return (#1, #2…) with a top-5 list on top marking the ones you can afford. Same setting: Shops, property and trades.']],
    ['1.6.31', 'o', ['NPC Loot: kenar çubuğunda Duke, Leslie, Jimmy, Fernando, Tiny ve Scrooge için hastaneden çıkışa kalan süre ve loot seviyesi (30/90/210/450 dk). Ayar: Profil ve saldırı bölümünde.'], ['NPC Loot: sidebar panel with time to hospital release and loot level (30/90/210/450 min) for Duke, Leslie, Jimmy, Fernando, Tiny and Scrooge. Setting: Profile and attacks section.']],
    ['1.6.32', 'o', ['NPC Loot: çıkış zamanı bilinmiyorsa son aktivite zamanına göre tahmini seviye de gösteriliyor (doğrulanmadı, gerçek seviyeyle karşılaştır).'], ['NPC Loot: when the release time is unknown, an estimated level from the last action time is shown (unverified, compare with the real level).']],
    ['1.6.33', 'o', [
      'Crimes kaydı: Hustling oyun satırlarında (Cornhole, Snail Racing, Find the Lady, Shell Game) $/nerve artık Gather Audience nerve payını da içeriyor.'
    ], [
      'Crimes logging: Hustling game rows (Cornhole, Snail Racing, Find the Lady, Shell Game) now include a share of the Gather Audience nerve in $/nerve.'
    ]],
    ['1.6.34', 'o', [
      'Disposal: kayıt artık seçilen yönteme göre ayrı tutuluyor (örn. General Waste · Bury), çünkü yöntemlerin nerve ve kazancı farklı.',
      'NPC Loot: geçen süre artık gün olarak gösteriliyor (örn. 79g 17s); Merit istatistik durum satırı kısaltıldı.',
      'Hisseler: eşya veren bonuslarda eşya adı ve piyasa değeri yazılıyor (örn. 1x Drug Pack ≈ $4.48M). Katalog değeri olmayan eşyalar Item Market ortalamasından fiyatlanıyor.',
      'Faction OC: her rolün adının yanında ağırlıklı hesaptaki payı yazıyor.'
    ], [
      'Disposal: logging is now kept per chosen method (e.g. General Waste · Bury) because methods differ in nerve and payout.',
      'NPC Loot: elapsed time now shows days (e.g. 79d 17h) and the Merit stats status line is shorter.',
      'Stocks: for item bonuses the item and its market value are written (e.g. 1x Drug Pack ≈ $4.48M). Items without a catalogue value are priced from the Item Market average.',
      'Faction OC: each role now shows its weight (share in the weighted success) next to its name.'
    ]],
    ['1.6.35', 'n', ['Kenar çubuğundaki Notlar ve Bağlantılar başlıkları dil değişince artık yenileniyor (İngilizce seçince Türkçe kalıyordu).'], ['The sidebar Notes and Links headings now update when you switch language (they stayed Turkish before).']],
    ['1.6.36', 'n', ['İngilizce arayüzde Yurtdışı fiyatları kartındaki "/ SAAT" artık "/ HOUR" yazıyor.'], ['In the English interface the Abroad prices card now says "/ HOUR" instead of "/ SAAT".']],
    ['1.6.37', 'n', ['İngilizce arayüzde Merit Tracker pencere başlığı (Uçuş, Saldırı, Borsa vb.) artık İngilizce.'], ['In the English interface the Merit Tracker panel title (Travel, Attack, Stock market and so on) is now in English.']],
    ['1.6.38', 'o', ['Borsa: her hissenin bilgi satırı artık kendi satırının üstünde (altında olunca bir sonraki hisseye aitmiş gibi görünüyordu).'], ['Stocks: each stock info line now sits above its own row (below it, it looked like it belonged to the next stock).']],
    ['1.6.39', 'n', ['Ayarlarda arama kutusu: yazdıkça yalnızca eşleşen ayarlar görünür (Esc temizler).'], ['Settings search box: only matching settings are shown as you type (Esc clears).']],
    ['1.6.40', 'o', ['Scamming: Farm Email Addresses artık çiftlenen e-posta sayısını nerve başına kaydediyor (örn. ort. 13.3 email/nerve).'], ['Scamming: Farm Email Addresses now logs the number of emails farmed per nerve (e.g. avg 13.3 email/nerve).']],
    ['1.6.41', 'o', ['Scamming: hedef satırları artık yönteme göre (Delivery scam vb.) ve adıma göre (Respond, Capitalize) ayrı kaydediliyor; satırda yöntemin toplamı görünüyor.'], ['Scamming: target rows are now logged per method (Delivery scam and so on) and per step (Respond, Capitalize); each row shows the method total.']],
    ['1.6.42', 'o', ['Card Skimming: Recover sonucundaki kart sayısı artık kaydediliyor ve satırda nerve başına kart olarak görünüyor.'], ['Card Skimming: the number of card details in a Recover result is now logged and shown per nerve on the row.']],
    ['1.6.43', 'o', ['Gym: her statın altında, fraksiyon (Steadfast vb.), eğitim ve diğer kaynaklardan gelen gym kazanç bonusu (+%) gösteriliyor (API perks).'], ['Gym: under each stat the gym gain bonus (+%) from faction (Steadfast and so on), education and other sources is shown (API perks).']],
    ['1.6.44', 'o', ['Gym bonus: fraksiyon (Steadfast) bonusları için ek kaynaklar (eski API perks + faction upgrades) ve daha geniş filtre eklendi.'], ['Gym bonus: extra sources (legacy API perks + faction upgrades) and a wider filter for faction (Steadfast) bonuses.']],
    ['1.6.45', 'o', ['Gym bonus: sadece gym kazanç (gain) bonusları gösteriliyor; diğer stat bonusları (savaş modifier vb.) çıkarıldı.'], ['Gym bonus: only gym gain bonuses are shown; other stat bonuses (battle modifiers and so on) are excluded.']],
    ['1.6.46', 'o', ['Ayarlar: hazır profiller (Sade / Tam, Geri al ile), sürüm göstergesi ve "Güncellemeyi kontrol et". Merit Tracker: ödülleri ★ ile üstte sabitleme.'], ['Settings: preset profiles (Minimal / Full, with Undo), a version indicator and "Check for updates". Merit Tracker: pin awards on top with a star.']],
    ['1.6.47', 'o', ['Ana sayfa: Battle Stats kutusunun altında yeni pencere, modifier dahil (ilaç vb. etkili) güncel statlar ve toplam. Ayarlardan kapatılabilir.'], ['Home page: a new panel under the Battle Stats box shows current stats with modifiers (drugs and so on) and the total. Can be turned off in settings.']],
    ['1.6.48', 'o', ['Efektif Battle Stats penceresi: modifier değerleri artık API (user/battlestats) üzerinden de okunuyor, başlık/satır bulma daha esnek.'], ['Effective Battle Stats panel: modifiers are now also read from the API (user/battlestats), and heading/row detection is more flexible.']],
    ['1.6.49', 'o', ['Duke görevleri: her görevin üstünde "Görev özeti" kutusu (ne istendiği, Türkçe/İngilizce). Henüz kabul edilmemiş bilinen görevler için hikâyeden özetlendi. Ayarlardan kapatılabilir.'], ['Duke missions: a "Quest summary" box on top of each mission (what is asked, in Turkish/English). Known not-yet-accepted missions are summarised from the story. Can be turned off in settings.']],
    ['1.6.50', 'o', ['Duke görev özeti: "Use X while in jail/hospital" gibi daha fazla hedef cümlesi Türkçeye çevriliyor; çeviri kontrolü yapıldı.'], ['Duke quest summary: more objective phrases (such as "Use X while in jail/hospital") are translated to Turkish; translation audit done.']],
    ['1.6.51', 'o', ['Duke görev özeti: "Successfully mug X" ve "Give them all of their money back" gibi hedef cümleleri Türkçeye çevriliyor.'], ['Duke quest summary: objective phrases like "Successfully mug X" and "Give them all of their money back" are now translated to Turkish.']],
    ['1.6.52', 'o', ['Gym: her statın altında tahmini kazanç (antrenman başına, şu anki ve dolu enerjiyle); gym çarpanları API ve gym bilgi kutusundan, sen boştayken arka planda otomatik okunuyor ve kaydediliyor. Ayarlardan kapatılabilir. İletişim bilgileri eklendi.'], ['Gym: estimated gain under each stat (per train, with current and full energy); gym multipliers are read automatically from the API and the gym info boxes while you are idle, then stored. Can be turned off in settings. Contact info added.']],
    ['1.6.53', 'o', ['Gym tahmini: sahip olmadığın gymlerin bilgi kutusu da arka planda okunabiliyor (Cancel düğmesi ile kapatılıyor, üyelik etkinleştirilmez).'], ['Gym estimate: info boxes of gyms you do not own can now be read in the background too (closed with Cancel, membership is never activated).']],
    ['1.6.54', 'n', ['Yeni kurulumlarda varsayılan ayarlar: kenar çubuğu bilgileri (ilaç/tıbbi/booster cooldown, TCT saati, şirket bağımlılığı, puan değeri, OC süresi, hatırlatıcılar), Gym uzman hesabı ve tahmini, Item Market Doldur düğmesi ve ucuz ilan vurgusu açık; geri kalanı kapalı. Mevcut ayarların değişmez.'], ['Defaults for new installs: sidebar info (drug/medical/booster cooldowns, TCT clock, company addiction, point value, OC timer, reminders), Gym specialist calculator and estimate, the Item Market Fill button and cheap-listing highlight are on; the rest is off. Your existing settings do not change.']],
    ['1.6.55', 'n', ['Gym tahmini: bir gym simgesine tıklayınca bilgi kutusu açıkken tahmin başka gymin değerine kaymıyor; aktif gym sabit kalıyor.'], ['Gym estimate: while a gym info box is open after clicking a gym icon, the estimate no longer jumps to another gym; the active gym stays fixed.']],
    ['1.6.56', 'n', ['Gym: arka planda gym bilgisi okunurken sayfa artık kararmıyor; okunamayan gymler 14 gün boyunca tekrar denenmiyor.'], ['Gym: the page no longer goes dark while gym info is read in the background; gyms that cannot be read are not retried for 14 days.']],
    ['1.6.57', 'o', ['Sağlık kontrolü: Torn sayfası değişip bir özelliğin dayandığı öğe kaybolursa araç bunu kaydeder; Ayarlar > Sağlık kontrolü bölümünde görünür ve "Raporu kopyala" ile hata raporuna eklenir. Betik hataları da kaydedilir.'], ['Health check: if a Torn page change makes an element a feature relies on disappear, the tool records it; it shows under Settings > Health check and is added to the bug report with "Copy report". Script errors are recorded too.']],
    ['1.6.58', 'n', ['Sağlık kontrolü: Bazaar, NPC mağazaları, profil sayfası ve Item Market ekleme sayfası da izleniyor.'], ['Health check: Bazaar, NPC shops, the profile page and the Item Market listing page are now monitored too.']],
    ['1.6.59', 'o', ['Şirket çalışanları sayfasında (Company Employees) listenin üstüne "HEPSİNİ EĞİT" düğmesi: eğitime açık çalışanları sırayla eğitir, onay kutusu çıkarsa onaylar. Ayarlardan kapatılabilir.'], ['Company Employees page: a "TRAIN ALL" button above the list trains every employee that can be trained, one after another, and confirms if a confirmation appears. Can be turned off in settings.']],
    ['1.6.60', 'o', ['Profil sayfasında Age (gün) kutusunun altına yıl karşılığı eklendi. Ayarlardan kapatılabilir.'], ['Profile page: years equivalent shown under the Age (days) box. Can be turned off in settings.']],
    ['1.6.61', 'o', ['Telefon (Torn PDA) görünümü: küçük ekranda Saldır penceresi, Uçuş önerileri ve Torn-Helper düğmesi daha az yer kaplıyor (küçük yazı, sıkı satırlar, kaydırılabilir kısa pencere).'], ['Phone (Torn PDA) layout: on small screens the Attack panel, Flight tips and the Torn-Helper button take less space (smaller text, tighter rows, a shorter scrollable panel).']],
    ['1.6.62', 'o', ['Telefonda Saldır penceresi çok daha minimal: yalnızca enerji, hedef adı/durumu, Saldır ve Atla görünüyor.'], ['On phones the Attack panel is much more minimal: only energy, target name/status, Attack and Skip are shown.']],
    ['1.6.63', 'o', ['Hisse senetleri: Buy ve Sell kutularının üstüne "$ miktar" alanı eklendi; para yazınca (5m, 250k gibi kısaltmalar da olur) hisse adedi otomatik hesaplanıp Torn kutusuna yazılıyor. Ayarlardan kapatılabilir.'], ['Stock market: a "$ amount" field above the Buy and Sell boxes; type money (shorthands like 5m, 250k work) and the share count is calculated and filled into Torn box automatically. Can be turned off in settings.']],
    ['1.6.64', 'o', ['Profildeki yaş artık yıl + ay + gün olarak yazılıyor. Torn PDA uyumluluğu: PDA ile eksik olabilen GM_ fonksiyonları için yedekler eklendi.'], ['Profile age now shows years + months + days. Torn PDA compatibility: fallbacks added for GM_ functions that may be missing in PDA.']],
    ['1.6.66', 'n', ['Merit Tracker: İsviçre, Çin, Meksika gibi ülkelerin "Travel to" honorları için daha esnek istatistik eşleştirmesi; "Import N items from abroad" honorlarına ilerleme eklendi.'], ['Merit Tracker: more flexible stat matching for "Travel to" honors (Switzerland, China, Mexico...), and "Import N items from abroad" honors get progress.']],
    ['1.6.67', 'n', ['Merit Tracker: hedef sayıya ulaşılmış honorlar (ör. Mule, Smuggler, Travel to ...) artık "—" yerine %100 ve ✓ ile gösteriliyor.'], ['Merit Tracker: awards whose target is already reached now show 100% with a check mark instead of a dash.']],
    ['1.6.68', 'o', ['Merit Tracker: tamamlanmış (%100) honor ve medaller sayfa panellerinden kaldırıldı. Aynı türden başka kademenin ilerlemesi biliniyorsa (ör. Import 10,000 eşya) küçük kademeler (Mule, Smuggler) için de bundan yararlanılıyor.'], ['Merit Tracker: completed (100%) honors and medals are removed from the page panels. When another tier of the same award has known progress (e.g. Import 10,000 items), it is also used for the lower tiers (Mule, Smuggler).']],
    ['1.6.69', 'n', ['Merit Tracker: Güney Afrika, BAE ve Birleşik Krallık seyahat sayaçlarının doğru adları kullanıldı; "Import N items" honorları için gerçek sayaç bağlandı.'], ['Merit Tracker: correct stat names for South Africa, UAE and United Kingdom travel counters; real counter wired to the "Import N items" honors.']],
    ['1.6.70', 'n', ['Merit Tracker: "Travel to the United Arab Emirates" gibi "the" ile başlayan ülke adları artık eşleşiyor; "Defeat 100 people while abroad" honoru yurtdışı galibiyet sayacına bağlandı.'], ['Merit Tracker: country names starting with "the" (e.g. the United Arab Emirates) now match, and "Defeat 100 people while abroad" uses the abroad-wins counter.']],
    ['1.6.71', 'n', ['Kod temizliği: kullanılmayan değişkenler silindi, genel denetim yapıldı.'], ['Code cleanup: unused variables removed after a full review.']],
    ['1.6.72', 'o', ['Yurtdışı mağaza sayfasında her ürünün altına Torn piyasa değeri ve birim başına kâr yazılıyor (ortalama piyasa değerine göre). Ayarlardan kapatılabilir.'], ['Abroad shop page: each item now shows the Torn market value and the profit per unit (based on average market value). Can be turned off in settings.']],
    ['1.6.73', 'n', ['Tampermonkey betik bilgisine geliştirici adı eklendi.'], ['Developer name added to the Tampermonkey script info.']],
    ['1.6.74', 'o', ['Efektif Battle Stats: eksi modifier (ör. Defense -%3) yanlış okunuyordu (-%300 gösteriyordu); sayfadaki yüzde değerleri artık doğrudan kullanılıyor.'], ['Effective Battle Stats: negative modifiers (e.g. Defense -3%) were misread (shown as -300%); the percentages shown on the page are now used directly.']],
    ['1.6.75', 'o', ['Supply pack / kutu açarken çıkan animasyon gizleniyor ve kısaltılıyor (açma yine senin tıklamanla olur). Ayarlardan kapatılabilir.'], ['The animation shown when opening a supply pack or crate is hidden and shortened (opening still needs your click). Can be turned off in settings.']],
    ['1.6.76', 'o', ['Saldırıda rakibin teçhizatı (silahlar, bonuslar, zırh) bu cihaza kaydediliyor; aynı kişiye tekrar saldırmadan önce sayfada "son görülen teçhizat" olarak gösteriliyor. Ayarlardan kapatılabilir.'], ['The opponent loadout (weapons, bonuses, armour) is saved on this device during an attack and shown as "last seen loadout" before you attack the same person again. Can be turned off in settings.']],
    ['1.6.77', 'n', ['Merit takibi: Go to hospital N times ödülü için hastaneye düşme sayısı okunuyor.'], ['Merit tracker: the hospital visits count is now read for the Go to hospital N times award.']],
    ['1.6.78', 'o', ['Ayarlara teçhizat kayıtları eklendi: bu cihazdaki rakip teçhizat kayıtlarını JSON olarak kopyalayabilir veya temizleyebilirsin (ileride ortak veri için hazırlık).'], ['Settings now has loadout records: copy the opponent loadouts saved on this device as JSON or clear them (preparation for shared data later).']],
    ['1.6.79', 'n', ['Teçhizat kaydına saldırı sonucu, kazanılan respect ve (API ile) rakip seviyesi eklendi. Merit takibinde Win N attacks ödülü için eşleştirme kuralı düzeltildi. Saldırı sayfasındaki zincir sayısı da kaydediliyor.'], ['Loadout records now also keep the attack result, respect gained and (via API) the opponent level. Fixed the matching rule for the Win N attacks merit. The chain count shown on the attack page is saved too.']],
    ['1.7.56', 'o', ['Duzeltme: Hangman, Noel listesinde olmayan kelimelerde (ornegin _OOSE) artik genel sozlukten olasi kelimeleri bulup ona gore harf onerir.'], ['Fix: Hangman now falls back to the general dictionary when the word is not in the Christmas list (e.g. _OOSE) and suggests letters from the possible words.']],
    ['1.7.55', 'o', ['Yeni: Christmas Town Word Fixer mini oyununda karisik harflerden yapilabilen kelimeleri listeler. Harfleri sen surukleyip birakirsin.'], ['New: Christmas Town Word Fixer minigame shows real words that can be made from the scrambled letters. You drag the letters yourself.']],
    ['1.7.54', 'o', ['Duzeltme: Combination Chest yardimcisi artik cark cevirince kirmizi isaret kalkinca sahte deneme eklemiyor; sadece hak sayisi dusunce kaydeder.'], ['Fix: the Combination Chest helper no longer logs fake attempts when a wheel is turned and its red mark clears; it records only when the attempts counter drops.']],
    ['1.7.53', 'o', ['Yeni: Combination Chest mini oyununda her yanlis denemeden sonra hangi hanenin yanlis oldugunu hatirlar, denenmemis rakamlardan bir sonraki oneriyi gosterir. Rakamlari sen cevirirsin.'], ['New: in the Combination Chest minigame it remembers which wheel was wrong after each attempt and suggests the next untried digits. You set the wheels yourself.']],
    ['1.7.52', 'o', ['Yeni: Santa Claws mini oyununda kedi resimleri yesil cerceve ve KEDI etiketi alir, diger bilinen resimler soluklasir, tanimadigi resimler turuncu soru isareti alir (Bilinmeyenleri kopyala ile bana gonderirsen listeye eklerim). Tiklamayi sen yaparsin.'], ['New: in the Santa Claws minigame cat pictures get a green frame and a CAT label, other known pictures are dimmed and pictures it does not know get an orange question mark (send them with Copy unknown pictures and I will add them). You still do the clicking.']],
    ['1.7.51', 'o', ['Yeni: Garland Assemble mini oyununda iki giris arasindaki en kisa yolu bulur; yoldaki her karede kac kez tiklaman gerektigini gosterir (kirmizi N, yesil tamam). Tiklamayi sen yaparsin.'], ['New: in the Garland Assemble minigame it finds the shortest path between the two entrances and shows how many clicks each tile on the path needs (red N, green done). You still do the clicking.']],
    ['1.7.50', 'o', ['Iyilestirme: Noel temasinda Torn-Helper dugmesindeki Noel Baba sapkasi ve baston seker daha ayrintili cizildi (golgeli, kivrimli sapka; kancali baston).'], ['Improvement: the Santa hat and candy cane on the Torn-Helper button in the Christmas theme are drawn in more detail (shaded curved hat, hooked cane).']],
    ['1.7.49', 'o', ['Yeni: Hangman mini oyununda kelime kaliplarini ve harf oneri kutusu. Noel kelime listesinden olasi kelimeleri filtreler, sonraki en iyi harfi yesil cerceveyle gosterir. Harfe sen tiklarsin. Kelime listede yoksa harf sikligina gore onerir.'], ['New: Hangman minigame helper with the word pattern and a suggestion box. It filters a Christmas word list and outlines the best next letter in green. You click the letter yourself. If the word is not in the list it falls back to letter frequency.']],
    ['1.7.48', 'o', ['Yeni: Snowball Shooter mini oyununda Grinch yesil cerceve ve VUR, Noel Baba kirmizi cerceve ve VURMA etiketi alir. Tiklamayi sen yaparsin. Christmas Town yardimcisi ayariyla acilip kapanir.'], ['New: in the Snowball Shooter minigame the Grinch gets a green frame and SHOOT, Santa gets a red frame and DONT. You still do the clicking. Controlled by the Christmas Town helper setting.']],
    ['1.7.47', 'o', ['Duzeltme: Noel temasinda Torn-Helper dugmesindeki bozuk yazi (uD83C...) giderildi; dugmenin ustune Noel Baba sapkasi, altina sarkan baston seker eklendi.'], ['Fix: the broken text (uD83C...) on the Torn-Helper button in the Christmas theme is gone; the button now has a Santa hat on top and a candy cane hanging below.']],
    ['1.7.46', 'o', ['Yeni: Christmas Wreath mini oyununda tum suslerin etrafina yanip sonen halka cizilir ve kac sus kaldigi yazar. Tiklamayi sen yaparsin. Christmas Town yardimcisi ayariyla acilip kapanir.'], ['New: in the Christmas Wreath minigame every ornament gets a pulsing ring and the number left is shown. You still do the clicking. Controlled by the Christmas Town helper setting.']],
    ['1.7.45', 'o', ['Yeni: Noel / yilbasi temasi. 1 Aralik - 5 Ocak arasi kendiliginden acilir (kirmizi-yesil renkler, ust seritte tebrik, kar taneleri, Helper dugmeleri) ve 5 Ocak ten sonra kendiliginden kapanir. Ayarlardan erken kapatilabilir.'], ['New: Christmas / New Year theme. It turns on by itself from Dec 1 to Jan 5 (red-green colours, greeting bar, falling snow, Helper buttons) and switches off by itself after Jan 5. Can be turned off earlier in Settings.']],
    ['1.7.44', 'o', ['Yeni (ilk surum): Christmas Town da yerdeki item, sandik, anahtar ve NPC ler buyutulup etiketlenir; sagda sayim kutusu. Ayrica Christmas Town yanitlarini kaydeder; Kayitlari kopyala ile bana gonderirsen bulunan itemler tablosu ve mini oyun yardimcilarini yapabilirim. Ayarlardan kapatilabilir.'], ['New (first version): in Christmas Town, items, chests, keys and NPCs are enlarged and labelled, with a count box on the right. It also records Christmas Town replies; send me the data via Copy captured data and I can build the found-items table and the minigame helpers. Can be turned off in Settings.']],
    ['1.7.43', 'o', ['Yeni: Faction a biri katilinca bildirim ve faction sohbetinde mavi satir ("X katildi!"). Sadece senin ekraninda gorunur, sohbete mesaj gonderilmez. Faction API yetkisi olan anahtar gerekir. Ayarlardan kapatilabilir.'], ['New: when someone joins the faction you get a notice and a blue line in the faction chat ("X joined!"). Only shown on your screen, nothing is sent to the chat. Needs an API key with faction access. Can be turned off in Settings.']],
    ['1.7.42', 'o', ['Yeni: Sehir haritasinda yerdeki itemler buyutulur, uzerinde ad ve piyasa degeri yazar; haritanin ustunde item listesi ve toplam deger gorunur. Ayarlardan kapatilabilir.'], ['New: items lying on the City map are enlarged with their name and market value on top; a list with the total value is shown above the map. Can be turned off in Settings.']],
    ['1.7.41', 'o', ['Recruit: tarama sirasinda istek payinin neredeyse tamami (92/100) taramaya gider, diger ozellikler tarama bitene kadar bekler. 1000 ID yaklasik 11 dakika.'], ['Recruit: while scanning, almost the whole request budget (92/100 per minute) goes to the scan and other features wait until it finishes. 1000 IDs take about 11 minutes.']],
    ['1.7.40', 'o', ['Recruit: tek taramada en cok 1000 ID (Bulunca dur = 0 ise hepsini tarar). Tarama dakikada ~70 istege cikti (Torn siniri 100); diger ozellikler icin pay birakildi.'], ['Recruit: one scan now covers up to 1000 IDs (set Stop after found to 0 to scan them all). Scan pace raised to about 70 requests/min (Torn limit is 100), leaving room for the other features.']],
    ['1.7.39', 'o', ['Recruit: Tara artik tek basista kendiliginden devam eder, "Bulunca dur" kadar aday (varsayilan 5) bulunca ya da en cok 400 ID taranince durur. Tarama hizi yaklasik %50 artti.'], ['Recruit: Scan now keeps going on its own after one press and stops after "Stop after found" candidates (default 5) or 400 IDs. Scan speed is about 50% higher.']],
    ['1.7.38', 'o', ['Recruit: Hesap yasi en cok (gun) kutusu (varsayilan 7). Rastgele modda sadece son 7 gunde acilan hesaplar denenir, boylece bulma cok kolaylasir.'], ['Recruit: new Account age up to (days) box (default 7). In random mode only accounts created in the last 7 days are tried, which makes finding players much easier.']],
    ['1.7.37', 'o', ['Recruit: "Tum hesaplar (rastgele)" secenegi. Sadece en yeni ID lerden degil, tum hesaplardan rastgele ID deneyip faction siz + aktif + seviye araligina uyanlari bulur (yeni ID ler daha sik secilir).'], ['Recruit: new "All accounts (random)" option. Instead of only the newest IDs, it tries random IDs across all accounts and keeps factionless + active + in-level-range players (newer IDs are picked more often).']],
    ['1.7.36', 'o', ['Recruit: En az seviye kutusu eklendi; tarama bu seviyenin ustundekileri (dahil) bulur. 0 = sinir yok.'], ['Recruit: new Min level box; the scan only finds players at or above that level. 0 = no limit.']],
    ['1.7.35', 'o', ['Recruit: Mesaj dugmesi artik mesaj yazma sayfasi yerine oyuncunun profilini acar (metin yine kopyalanir).'], ['Recruit: the Message button now opens the player profile instead of the compose page (text is still copied).']],
    ['1.7.34', 'o', ['Recruit: Listeyi temizle dugmesi (iki kez basinca temizler). Mesaj / x ile isaretlenen kisi artik her durumda aninda listeden silinir ve tekrar bulunmaz.'], ['Recruit: new Clear list button (press twice to confirm). A player marked with Message / x is now always removed from the list instantly and never found again.']],
    ['1.7.33', 'o', ['Yeni: Faction yönetiminde War payout ve OC takibi sekmelerine Discord kutusu. Kanalın webhook linkini kaydet, "Discord\'a gönder" ile payout listesini ya da OC özetini kanala at.'], ['New: Discord box in the War payout and OC tracking tabs of Faction management. Save a channel webhook link, then "Send to Discord" posts the payout list or the OC summary to that channel.']],
    ['1.7.32', 'o', ['Yeni: Torn sayfalarinda oyuncu adinin uzerine fareyi getirince mini profil karti (foto, seviye, durum, son aktiflik; Saldir / Mesaj / Profil / Takas). Ayarlardan kapatilabilir. Telefonda (hover yok) calismaz.'], ['New: hovering a player name on Torn pages shows a mini profile card (photo, level, status, last action; Attack / Message / Profile / Trade). Can be turned off in Settings. Not shown on touch devices (no hover).']],
    ['1.7.31', 'o', ['Recruit: ekip kodu 10 karakterden kisaysa artik "kod yok" yerine "cok kisa (9/10)" uyarisi gosterilir.'], ['Recruit: a team code shorter than 10 characters now shows "too short (9/10)" instead of "no team code".']],
    ['1.7.30', 'o', ['War raporu: iki tarafin odullerini toplayan genel toplam satiri kaldirildi. Her tarafin odul toplami kendi satirinda, esya dokumu altinda kucuk yaziyla.'], ['War report: removed the combined total of both sides. Each side shows its own reward total on its own line, with the item breakdown in small text below.']],
    ['1.7.29', 'o', ['War raporu odul degeri artik Item Market en ucuz ilan fiyatina gore hesaplanir (Quick Market ile ayni rakam); ilan yoksa ortalama, o da yoksa Torn piyasa degeri kullanilir.'], ['War report reward value now uses the cheapest Item Market listing (the same number Quick Market shows); falls back to the average, then Torn\'s market value.']],
    ['1.7.28', 'o', ['Ranked war raporunda kazanilan odullerin (cache vb.) piyasa degeri her faction icin ve toplam olarak gosterilir. Ayarlardan kapatilabilir.'], ['The ranked war report now shows the market value of the rewards (caches etc.) for each faction and in total. Can be switched off in Settings.']],
    ['1.7.27', 'o', ['Ranked War: son savasin rakibi eskisinden farkliysa skor kutusunda Bu rakibi yukle dugmesi cikar; eski savas Eski savas diye isaretlenir. Savas bitince ya da factionu birakinca eski war skoru ve rakip artik takili kalmiyor. Yeni Rakibi temizle dugmesi, bitmis savasta skor kutusunda da cikar. Skor kutusu Bitti / Baslamasina / Devam ediyor durumlarini dogru gosterir.'], ['Ranked War: if your latest war is against a different enemy than the loaded one, the score box offers a Load this enemy button and marks the old war as Older war. An old war score and enemy no longer stay stuck after a war ends or you leave the faction. New Clear enemy button, also shown in the score box once a war is over. The score box shows Finished / Starts in / In progress correctly.']],
    ['1.7.26', 'o', ['Dil bayraklarinin yaninda ? dugmesi: scriptin ne yaptigini ve nasil kullanildigini anlatan kisa Nasil kullanilir bolumu.'], ['A ? button next to the language flags opens a short How to use section explaining what the script does and how to use it.']],
    ['1.7.25', 'o', ['Sadelestirme: Yedek sekmesi Faction yonetiminden kalkti (ayni islev Ayarlar > Araclar altinda, eski yedek dosyalari da yuklenir). Ayarlardaki guncelleme, saglik, teçhizat ve yedek satirlari tek Araclar grubunda. Halloween / Mug modu karti Hedef listesi oldu.'], ['Cleanup: the Backup tab is gone from Faction management (the same function is under Settings > Tools, and old backup files still load). The update, health, loadout and backup rows in Settings are in one Tools group. The Halloween / Mug mode card is now Target list.']],
    ['1.7.24', 'o', ['Faction yonetiminden Cooldown ve barlar sekmesi kaldirildi (kisisel bir ozellikti; enerji, nerve ve cooldown sureleri ana ekrandaki seritte zaten var).'], ['Removed the Cooldowns and bars tab from Faction management (it was a personal feature; energy, nerve and cooldown timers are already in the strip on the home screen).']],
    ['1.7.23', 'o', ['OyuncuBul paneline kapatma dugmesi eklendi; panel telefonda ekrandan tasmiyor.'], ['Added a close button to the Recruit panel; the panel no longer overflows the screen on phones.']],
    ['1.7.22', 'o', ['Ana ekran iki sekme oldu: Bireysel (Halloween / Mug, Yurtdisi fiyatlari) ve Faction (Ranked War, Faction yonetimi). Son kullandigin sekme hatirlanir.'], ['Home screen now has two tabs: Personal (Halloween / Mug, Abroad prices) and Faction (Ranked War, Faction management). The last tab you used is remembered.']],
    ['1.7.21', 'o', ['Ana ekran iki basliga ayrildi: Faction (Ranked War, Faction yonetimi) ve Diger (Halloween / Mug, Yurtdisi fiyatlari).'], ['Home screen is split into two headings: Faction (Ranked War, Faction management) and Other (Halloween / Mug, Abroad prices).']],
    ['1.7.20', 'o', ['Faction yonetiminde yeni Recruit sekmesi: ekip kodu durumu, aday ve mesaj sayilari, Recruit panelini acan dugme.'], ['Faction management has a new Recruit tab: team code status, candidate and message counts, and a button that opens the Recruit panel.']],
    ['1.7.19', 'o', ['OyuncuBul: ekip kodu ile ortak "mesaj atildi" listesi. Ayni kodu giren yoneticiler birbirinin mesaj attigi oyunculara tekrar mesaj atmaz. Sunucuya sadece oyuncu ID si ve ekip kodu gider.'], ['Recruit: shared "already messaged" list via a team code. Officers who enter the same code never message the same player twice. Only player IDs and the team code are sent to the server, never your API key.']],
    ['1.7.18', 'o', ['Telefonda Siradaki gym satiri tek satira sigacak kadar kisaltildi.'], ['On phones the Next gym line is short enough to fit on one line.']],
    ['1.7.17', 'o', ['Telefonda (PDA) Gym sayfasindaki Siradaki gym satiri kisaldi ve kutudan tasmiyor.'], ['On phones (PDA) the Next gym line on the Gym page is shorter and no longer overflows its box.']],
    ['1.7.16', 'o', ['OyuncuBul paneli daha okunakli: daha buyuk yazi, yuksek kontrastli renkler ve belirgin dugmeler. Mesaj veya x ile cikarilan oyuncu tum sekmelerde listeden kalkar ve sonraki taramalarda tekrar cikmaz.'], ['Recruit panel is easier to read: larger text, higher-contrast colors and clearly visible buttons. A player you press Message or x on disappears from the list in every open tab and is not found again by later scans.']],
    ['1.7.15', 'o', ['Yeni: ust cubukta OyuncuBul. En yeni, factionsiz ve yakin zamanda aktif dusuk seviyeli oyunculari bulur; her oyuncu icin Mesaj dugmesi sablonu kopyalar ve mesaj sayfasini acar (Gonder dugmesine sen basarsin).', 'Duzeltme: sirket yildiz tablosu Job Listing (joblist.php) sirket profil sayfasinda da gorunuyor.'], ['New: Recruit button in the top bar. Finds the newest, factionless, recently active low-level players; the Message button copies your template and opens the message page (you press Send yourself).', 'Fix: the company star table now also shows on the Job Listing (joblist.php) company profile page.']],
    ['1.7.14', 'o', ['Sirket profili yildiz tablosunun ayari "Gym, sirket ve esyalar" grubuna tasindi (Stock Shipments ayarinin altinda).'], ['The company profile star table setting moved to the "Gym, company and items" group (under the Stock Shipments setting).']],
    ['1.7.13', 'o', ['Sirket profillerinde iki cercevenin arasina, hangi yildizda hangi ozelligin acildigini gosteren tablo eklendi (acik olanlar isaretli).'], ['Company profiles: added a table between the two frames showing which special unlocks at which star rating (unlocked ones are marked).']],
    ['1.7.12', 'o', ['Sirket Hepsini egit: ayni kisiye birden fazla train atma sorunu duzeltildi; her calisan en fazla 1 kez egitiliyor.'], ['Company Train all: fixed the same employee being trained several times; each employee is now trained at most once per click.']],
    ['1.7.11', 'o', ['Ingilizce arayuzde Paylasim dugmesi, kayit sayilari satiri, ust cubuktaki Enerji/Mutluluk/Can etiketleri ve enerji noktasi ipucu Turkce kaliyordu, duzeltildi.'], ['Fixed the Sharing button, the records line, the top-bar Energy/Happy/Life labels and the energy-dot tooltip staying in Turkish in the English UI.']],
    ['1.7.10', 'o', ['Telefon / Torn PDA: ust sari dugmeler dar ekranda tek bir TH dugmesinin arkasina saklandi (basinca acilir, secince kapanir); sayfa metnini ortmuyor.'], ['Phone / Torn PDA: on narrow screens the yellow top buttons are tucked behind a single TH button (tap to open, closes after a choice) so they no longer cover page text.']],
    ['1.7.09', 'o', ['Telefon / Torn PDA: Hizli Market ve SohbetAra pencereleri artik ustteki sari dugmelerin altinda aciliyor ve dugmeleri ortmuyor.'], ['Phone / Torn PDA: the Quick Market and ChatSearch windows now open below the yellow top buttons instead of covering them.']],
    ['1.7.08', 'o', ['Varsayilan dil Ingilizce oldu (yeni kurulumlarda); dil degisince ustteki sari dugmeler (Hizli Market, SohbetAra, Sohbeti gizle) de aninda yeni dile geciyor. Mevcut kullanicilarin secili dili degismez.'], ['Default language is now English on new installs; the yellow top buttons (Quick Market, ChatSearch, Hide chat) now switch language immediately. Existing users keep their chosen language.']],
    ['1.7.07', 'o', ['Sirket Stock Shipments: Otomatik siparis kutusuna Satilan kadar al dugmesi eklendi; her urune gunluk satis (Sold Daily) adedi kadar siparis yazar.'], ['Company Stock Shipments: added a Buy sold amount button to the Auto order box; it enters the Sold Daily amount for every item.']],
    ['1.7.06', 'o', ['Sirket Hepsini egit: ayni calisana tekrar tekrar egitim gondermesi duzeltildi; her calisan bir tur icinde en fazla bir kez egitilir.'], ['Company Train all: fixed it sending repeated trains to the same employee; each employee is trained at most once per run.']],
    ['1.7.05', 'o', ['Ust cubuktaki Hizli Market / SohbetAra / Sohbeti gizle dugmeleri Torn ogeleriyle (ornegin Opera gibi dar pencerelerde ust simgeler) cakisirsa otomatik asagi kayar; ayrica soldaki tutamactan surukleyip istedigin yere tasiyabilirsin (konum hatirlanir, cift tik sifirlar).'], ['The Quick Market / ChatSearch / Hide chat buttons now move down automatically when they would cover Torn elements (for example the top icons in narrow windows such as Opera); you can also drag them with the left handle (position is remembered, double-click resets).']],
    ['1.7.04', 'o', ['Items sayfasi: kitap ve enhancer aciklamalari tek satira sigacak sekilde kisaltildi (ilk cumle, Turkce karsiliklariyla; tam metin uzerine gelince), satirlar artik ust uste binmiyor.'], ['Items page: book and enhancer descriptions shortened to one line (first sentence, with Turkish equivalents; full text on hover); rows no longer overlap.']],
    ['1.7.03', 'n', ['Ceviri kontrolu yapildi, eksik ya da hatali ceviri bulunmadi.'], ['Translation review done; no missing or wrong translations found.']],
    ['1.7.02', 'o', ['Items sayfasi: kitaplarin ve Enhancer esyalarinin yanina kisa etki ozeti (Torn API esya aciklamasindan; bilinen kaliplar Turkce, digerleri Ingilizce, uzerine gelince tam metin).'], ['Items page: a short effect summary next to each book and enhancer (from the Torn API item effect text; full text on hover).']],
    ['1.7.01', 'o', ['Items sayfasi: alkolde nerve, sekerde happy miktari taban ve faction/kitap/sirket bonuslariyla gercek degeriyle gosteriliyor (enerji iceceklerindeki gibi; adet varsa toplam).'], ['Items page: alcohol shows nerve and candy shows happy, base and real value with faction/book/company bonuses (like energy drinks; total when you own several).']],
    ['1.7.0', 'o', ['THM düğmesinin adı Hızlı Market oldu. Sohbet özellikleri (gizle, boyutlandırma, @ ile isim tamamlama, takas sayacı) ve Item Market araçları bu sürümde bir arada.'], ['The THM button is now called Quick Market. Chat features (hide, resize, @name autocomplete, trade timer) and the Item Market tools ship together in this release.']],
    ['1.6.126', 'o', ['Sohbet: ustte Sohbeti gizle / goster dugmesi; kutularin sol ust kosesinden surukleyerek boyutlandirma (boyut hatirlanir); mesaj yazarken @ ile baslayan ismi sohbette gorunen oyunculardan Tab ile tamamlama; Takas sohbeti basliginda bir sonraki mesaja kalan sure sayaci (aralik ayarlardan).'], ['Chat: Hide / Show chat button in the top bar; resize chat boxes by dragging the top-left corner (size is remembered); @name autocomplete with Tab from players seen in the chat; Trade chat header timer showing time left until the next message (interval in settings).']],
    ['1.6.125', 'n', ['Kullanici scripti yazar bilgisi GitHub adi olan DgkYY olarak guncellendi.'], ['Userscript author field updated to the GitHub name DgkYY.']],
    ['1.6.124', 'n', ['Ayarlar bolumunde surum satirindaki tekrar eden isim ve Discord bilgisi kaldirildi (en altta zaten var).'], ['Removed the duplicated name/Discord info from the settings version line (it is already in the footer).']],
    ['1.6.123', 'n', ['THM ve SohbetAra dugmeleri sayfanin sag ust kosesine sabitlendi (ust cubuk satirini artik bozmaz).'], ['THM and ChatSearch buttons are pinned to the top-right corner (they no longer disturb the top bar row).']],
    ['1.6.122', 'o', ['Yeni: Sohbet araçları. Oyuncu adının yanında saldır/mesaj/ödül bağlantıları, seçtiğin kelimeler (varsayılan adın) geçen mesajlar vurgulanır ve yeni gelince bildirim verilir, üst çubukta SohbetAra ile görülen mesajlarda arama yapılır.'], ['New: chat tools. Attack/message/bounty links next to player names, messages containing your chosen words (default your name) are highlighted and notify when new, and ChatSearch in the top bar searches seen messages.']],
    ['1.6.121', 'n', ['THM dugmesi ust cubukta Wiki Rules Forums satirina tasindi (arama kutusu satiri kayma sorunu giderildi).'], ['THM button moved to the Wiki/Rules/Forums row (fixes the search row being pushed down).']],
    ['1.6.120', 'o', ['Envanterde silah ve zırhta fiyat artık bonus ve istatistiğe göre: aynı bonuslu ve en az aynı hasar/isabet (zırhta zırh değeri) olan en ucuz Item Market ilanı, başında ≥ ile.'], ['Inventory weapon and armor prices now consider bonus and stats: the cheapest Item Market listing with the same bonus and at least the same damage/accuracy (armor value for armor), shown with a leading ≥.']],
    ['1.6.119', 'o', ['Envanterde fiyat artık Item Marketteki en ucuz ilan fiyatı (ekranda görünen eşyalar için, 1,5 sn arayla istek, 20 dk önbellek); gelene kadar Torn market value gri ve ~ ile gösterilir.'], ['Inventory price is now the Item Market lowest listing (for items on screen, one request per 1.5 s, 20 min cache); until it loads the Torn market value is shown in grey with a ~.']],
    ['1.6.118', 'o', ['Yeni: Envanterde (Items sayfası) her eşyanın adının yanına piyasa değeri, birden fazlaysa toplamı yazılır.'], ['New: the Items page shows each item market value next to its name, with the total when you own several.']],
    ['1.6.117', 'o', ['THM: 61 silah bonusunun Torn numarası eklendi; bonus seçince Item Market o bonus filtresi açık gelir. Zırhta bonus seçimi kaldırıldı (ad yeterli).'], ['THM: Torn IDs for 61 weapon bonuses added; with a bonus picked the Item Market opens with that filter on. Armor bonus picker removed (name is enough).']],
    ['1.6.116', 'o', ['THM: bonus secili iken Item Market o bonus filtresi acik olarak acilir (Penetrate ve Achilles biliniyor, digerleri ilanlardan ogrenilir).'], ['THM: with a bonus selected the Item Market opens with that bonus filter on (Penetrate and Achilles are known, others are learned from listings).']],
    ['1.6.115', 'n', ['THM: Melee, Primary ve Secondary icin gercek bonus listeleri; listede olmayan bonus icin Diger (yaz) secenegi.'], ['THM: real bonus lists for Melee, Primary and Secondary; an Other (type) option for any bonus not listed.']],
    ['1.6.114', 'o', ['THM: bonus artık açılır listeden seçilir; bonus seçilince API o bonuslu en ucuz 100 ilanı getirir ve fiyata göre sıralar.'], ['THM: bonus is now picked from a dropdown; picking one loads the 100 cheapest listings with that bonus, sorted by price.']],
    ['1.6.113', 'n', ['THM dugmesi ust cubugun yuksekligini degistirmez (sayfa asagi kaymasi giderildi).'], ['THM button no longer changes the top bar height (page no longer shifts down).']],
    ['1.6.112', 'n', ['THM dugmesi ust cubuktaki diger simgelerle ayni hizaya otomatik oturtulur.'], ['THM button auto-aligns vertically with the other top-bar icons.']],
    ['1.6.111', 'n', ['THM: silah/zirh suzme kutulari Weapon/Armor turu icin de gosterilir.'], ['THM: weapon/armor filter boxes now also appear for the Weapon/Armor item types.']],
    ['1.6.110', 'o', ['THM: bir eşyaya tıklayınca en ucuz 5 ilan fiyat sırasıyla gösterilir; silah/zırhta min hasar, isabet, zırh, kalite ve bonus ile süzme eklendi. İlana tıklayınca Item Market açılır.'], ['THM: clicking an item shows the 5 cheapest listings by price; weapons/armor can be filtered by min damage, accuracy, armor, quality and bonus. Click a listing to open the Item Market.']],
    ['1.6.109', 'o', ['THM: eşya listesi saatte bir yenilenir; pencerede anında yenile (⟳) düğmesi eklendi.'], ['THM: item list refreshes hourly; added a refresh (⟳) button in the panel.']],
    ['1.6.108', 'n', ['THM esya listesi gunde bir yenilenir.'], ['THM item list refreshes daily.']],
    ['1.6.107', 'n', ['THM esya listesi yenileme suresi 30 gune cikarildi.'], ['THM item list refresh interval raised to 30 days.']],
    ['1.6.106', 'o', ['Yeni: Üst çubukta THM düğmesi: eşya adı yaz, sıralı sonuçlardan birine tıklayınca Item Market o eşyanın sayfasına gider.'], ['New: THM button in the top bar: type an item name, click a result to open it in the Item Market.']],
    ['1.6.105', 'n', ['Mulkler: kalan kira gunu duzeltildi (89 / 90 ifadesinde ilk sayi kalan gundur).'], ['Properties: lease days left fixed (first number in 89 / 90 is days left).']],
    ['1.6.104', 'o', ['Yeni: Mülkler sayfasına filtre kutusu: kalan kira günü aralığı ve durum (oturulan / kirada / boş).'], ['New: properties page filter: lease days left range and status (occupied / leased / empty).']],
    ['1.6.103', 'n', ['Mulkler: Happy ve kira uyarisi resmin ustunde rozet olarak gosterilir (kesilme duzeltildi).'], ['Properties: happiness and lease badges are shown over the image (clipping fixed).']],
    ['1.6.102', 'o', ['Yeni: Mülkler sayfasında başlığa piyasa değeri ve Happy eklendi; oturduğun mülk yeşil, kirası 3 gün içinde bitecek olan mülk turuncu çerçeveyle vurgulanır.'], ['New: properties page shows market value and happiness; the property you live in is outlined green, leases ending within 3 days orange.']],
    ['1.6.101', 'n', ['Refill vurgusu ipucu metni duzeltildi (ucretsiz ibaresi kaldirildi).'], ['Refill highlight tooltip text fixed.']],
    ['1.6.100', 'n', ['Job puani ipucu: API cevap bicimine uyum (companies listesi).'], ['Job points tooltip: matches the real API response shape (companies list).']],
    ['1.6.99', 'n', ['Job puani ipucu: ipucu kutusu ustundeki simgeden bulunuyor.'], ['Job points tooltip: tooltip found via the hovered icon.']],
    ['1.6.98', 'n', ['Job puani ipucu: Torn ipucu kutusu secicisi genisletildi.'], ['Job points tooltip: wider tooltip selector.']],
    ['1.6.97', 'o', ['Yeni: Kenar çubuğunda Job/Company ipucuna iş puanın eklendi.'], ['New: your job points are added to the sidebar Job/Company tooltip.']],
    ['1.6.96', 'o', ['Yeni: Gym ekranında her statın altında "Bu statı kilitle" kutusu (kilitliyse TRAIN çalışmaz); kenar çubuğunda hazır Energy/Nerve refill için bar adı vurgusu; mini profilde son aktif olma zamanı.'], ['New: a "Lock this stat" box under each gym stat (TRAIN is blocked when locked); sidebar highlight for ready Energy/Nerve refill; last action time in mini profiles.']],
    ['1.6.95', 'o', ['Gym: sayfanın üstüne sıradaki gym için ilerleme ve kalan enerji tahmini eklendi (örnek: The Edge · %45 · 38,040/84,535 E · kalan ≈ 46,495 E).'], ['Gym: the page header now shows progress and estimated energy left for the next gym (e.g. The Edge · 45% · 38,040/84,535 E · left ≈ 46,495 E).']],
    ['1.6.94', 'n', ['Crimes: satır yazısı kısaltıldı ("$666/nerve · %50 (8)"), dar satırlarda başarı yüzdesi artık kesilmiyor.'], ['Crimes: shortened the row text ("$666/nerve · 50% (8)") so the success rate is no longer cut off on narrow rows.']],
    ['1.6.93', 'o', ['Saldırı sayfasında artık tek kutu var: "Bilinen son ekipman" (ortak veri). Ortak veri yoksa ya da paylaşım kapalıysa yerel kayıt gösterilir.'], ['The attack page now shows one box: "Last known equipment" (shared data). Falls back to the local record when there is no shared data or sharing is off.']],
    ['1.6.92', 'n', ['Teçhizat kayıtlarına arka planda FF verisi (hesaplanan ve FF Scouter) kaydediliyor; ekranda gösterilmiyor, JSON dışa aktarımında var.'], ['Loadout records now silently store FF data (computed and FF Scouter); not shown on screen, included in the JSON export.']],
    ['1.6.91', 'n', ['Ortak paylaşım: sunucunun hata nedeni durum satırında gösteriliyor.'], ['Shared data: the server error reason is shown in the status line.']],
    ['1.6.90', 'n', ['Ortak paylaşım: ayarlarda kayıt/yükleme durumu satırı eklendi.'], ['Shared data: added a record/upload status line in settings.']],
    ['1.6.89', 'n', ['Ortak sunucu adresi yeni alt alan adına taşındı.'], ['Shared server address moved to the new subdomain.']],
    ['1.6.88', 'o', ['Gym: Torn kurallarına uyum için gym panellerini otomatik açıp kapatan tarama kaldırıldı. Gym bilgileri artık resmi API verisinden (torn/gyms) alınıyor; açtığın gym de kaydedilmeye devam ediyor.'], ['Gym: removed the automatic opening/closing of gym panels (Torn rules). Gym data now comes from the official API (torn/gyms); gyms you open yourself are still recorded.']],
    ['1.6.87', 'o', ['Merit: ödül listesi artık resmi API verisinden (torn/honors, torn/medals, user/honors, user/medals) alınıyor; ilerleme istatistiklerden hesaplanıyor. Sayfa taraması gerekmiyor.'], ['Merit: awards list now comes from the official API (torn/honors, torn/medals, user/honors, user/medals); progress is computed from stats. No page scan needed.']],
    ['1.6.86', 'o', ['Torn kurallarına uyum: Awards için gizli sayfa açıp otomatik gezme kaldırıldı. Artık yalnızca sen Awards sayfasını açınca, ekranda görünenler kaydediliyor. Teçhizat kaydı da sadece sekme görünürken alınıyor.'], ['Torn rules compliance: removed the hidden-page auto scan for Awards. Now only what is shown while you have the Awards page open is recorded. Loadout capture also only runs while the tab is visible.']],
    ['1.6.85', 'n', ['Teçhizat kaydı yalnızca sekme görünürken alınıyor (Torn kuralı: arka plandaki sayfadan veri çekilmez).'], ['Loadout capture now only runs while the tab is visible (Torn rule: no data from background pages).']],
    ['1.6.84', 'o', ['Ortak paylaşım: API anahtarı bölümüne paylaşımı açıp kapatan düğme eklendi (daha önce "Paylaşma" dediysen buradan açabilirsin).'], ['Shared data: added a button in the API key section to turn sharing on or off (use it if you earlier chose not to share).']],
    ['1.6.83', 'o', ['Eşya sayfası: enerji içeceklerinin yanında taban E ve fraksiyon/kitap/diğer bonuslarla gerçek E miktarı gösteriliyor (adet varsa toplam). Gerçek sayfa yapısına göre düzeltildi.'], ['Items page: energy drinks now show base E and the real E with faction/book/other bonuses (total when you own several).']],
    ['1.6.81', 'o', ['Ortak teçhizat sunucusu: API anahtarı kayıtlıysa bir kez onay sorulur. Onaylarsan kendi teçhizat kayıtların paylaşılır ve saldırı sayfasında başkalarının gördüğü teçhizat gösterilir. API anahtarın ve kimliğin gönderilmez.'], ['Shared loadout server: if an API key is saved you are asked once. If you agree, your loadout records are shared and the attack page shows loadouts seen by other users. Your API key and identity are not sent.']]
  ];
  function thVerCmp(a, b) { var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (var i = 0; i < 3; i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
  var pnShown = false;
  function pnTick() {
    if (pnShown || window.top !== window || !document.body) return;
    var seen = gmGet('seen-ver', '');
    if (seen && thVerCmp(seen, TH_VER) >= 0) { pnShown = true; return; }
    var list = CHANGES.filter(function (c) { return thVerCmp(c[0], TH_VER) <= 0 && (!seen || thVerCmp(c[0], seen) > 0); }).sort(function (a, b) { return thVerCmp(a[0], b[0]); });
    if (!seen) list = list.slice(-1);
    pnShown = true;
    if (!list.length) { gmSet('seen-ver', TH_VER); return; }
    var idx = 0, pn = document.createElement('div'); pn.id = 'th-pn';
    pn.style.cssText = 'position:fixed;z-index:2147483001;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,92vw);max-height:78vh;overflow:auto;padding:14px 16px;background:#1f2937;border:1px solid #4b5563;border-radius:8px;font:13px Arial,sans-serif;color:#e5e7eb;box-shadow:0 8px 30px rgba(0,0,0,.7);';
    function draw() {
      var c = list[idx], last = idx === list.length - 1, h = '<div style="font:700 15px Arial,sans-serif;margin-bottom:2px;">Torn-Helper ' + T('güncellendi', 'updated') + '</div>';
      h += '<div style="color:#9ca3af;margin-bottom:8px;">' + T('Yenilik ', 'Update ') + (idx + 1) + ' / ' + list.length + '</div>';
      h += '<div style="margin:6px 0;"><b style="color:#fbbf24;font-size:14px;">v' + c[0] + '</b>';
      (T(c[2], c[3]) || []).forEach(function (l) { h += '<div style="padding:2px 0 2px 10px;">• ' + String(l).replace(/</g, '&lt;') + '</div>'; });
      h += '<div style="padding:4px 0 0 10px;color:#86efac;">' + T('Nerede: ', 'Where: ') + T(PN_LOC[c[1]][0], PN_LOC[c[1]][1]) + '</div></div>';
      h += '<div style="margin-top:12px;display:flex;justify-content:space-between;gap:8px;">' + (idx > 0 ? '<button type="button" data-prev="1" style="padding:5px 14px;border:0;border-radius:5px;background:#4b5563;color:#fff;font:700 13px Arial,sans-serif;cursor:pointer;">‹ ' + T('Önceki', 'Back') + '</button>' : '<span></span>');
      h += '<button type="button" ' + (last ? 'data-ok="1"' : 'data-next="1"') + ' style="padding:5px 16px;border:0;border-radius:5px;background:#2563eb;color:#fff;font:700 13px Arial,sans-serif;cursor:pointer;">' + (last ? T('Tamam', 'OK') : T('Sonraki', 'Next') + ' ›') + '</button></div>';
      pn.innerHTML = h;
    }
    pn.addEventListener('click', function (ev) {
      var t = ev.target; if (!t || !t.getAttribute) return;
      if (t.getAttribute('data-next') && idx < list.length - 1) { idx++; draw(); }
      else if (t.getAttribute('data-prev') && idx > 0) { idx--; draw(); }
      else if (t.getAttribute('data-ok')) { gmSet('seen-ver', TH_VER); pn.remove(); }
    });
    draw(); document.body.appendChild(pn);
  }
  setTimeout(pnTick, 2500);

  /* Hapishane: seviye / süre / FF filtresi */
  function jlHours(t) {
    var s0 = String(t || '').replace(/TIME\s*:/i, ''), m, h = 0, ok = false;
    if ((m = /(\d+)\s*d/i.exec(s0))) { h += Number(m[1]) * 24; ok = true; }
    if ((m = /(\d+)\s*h/i.exec(s0))) { h += Number(m[1]); ok = true; }
    if ((m = /(\d+)\s*m/i.exec(s0))) { h += Number(m[1]) / 60; ok = true; }
    if ((m = /(\d+)\s*s/i.exec(s0))) { h += Number(m[1]) / 3600; ok = true; }
    return ok ? h : -1;
  }
  function jlTick() {
    var panel = document.getElementById('th-jlf'), wrap = document.querySelectorAll('.userlist-wrapper')[0], rows = document.querySelectorAll('ul.user-info-list-wrap > li');
    if (!ui.jlf || !/\/jailview\.php/i.test(location.pathname) || !wrap) {
      if (panel) panel.remove();
      for (var z = 0; z < rows.length; z++) if (rows[z].getAttribute('data-thjl')) { rows[z].style.display = ''; rows[z].removeAttribute('data-thjl'); }
      return;
    }
    var f = gmGet('jl-f', null) || {};
    if (!panel || !panel.isConnected) {
      panel = document.createElement('div'); panel.id = 'th-jlf';
      panel.style.cssText = 'margin:8px 0;padding:8px 10px;background:#2a2a2a;border-radius:6px;font:12px Arial,sans-serif;color:#ddd;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;';
      var inp = 'width:46px;margin:0 4px;padding:1px 4px;background:#111827;color:#e5e7eb;border:1px solid #4b5563;border-radius:3px;';
      var h = '<b>' + T('Hapishane filtresi', 'Jail filter') + '</b>';
      h += '<span>' + T('Seviye', 'Level') + '<input type="text" data-f="lmin" placeholder="min" style="' + inp + '" value="' + (f.lmin || '') + '">–<input type="text" data-f="lmax" placeholder="max" style="' + inp + '" value="' + (f.lmax || '') + '"></span>';
      h += '<span>' + T('Süre (saat)', 'Time (hours)') + '<input type="text" data-f="tmin" placeholder="min" style="' + inp + '" value="' + (f.tmin || '') + '">–<input type="text" data-f="tmax" placeholder="max" style="' + inp + '" value="' + (f.tmax || '') + '"></span>';
      h += '<span>FF<input type="text" data-f="fmin" placeholder="min" style="' + inp + '" value="' + (f.fmin || '') + '">–<input type="text" data-f="fmax" placeholder="max" style="' + inp + '" value="' + (f.fmax || '') + '"></span>';
      h += '<span id="th-jlc" style="color:#9ca3af;"></span>';
      panel.innerHTML = h;
      wrap.parentNode.insertBefore(panel, wrap);
      panel.addEventListener('input', function (ev) {
        var el = ev.target, cur = gmGet('jl-f', null) || {};
        if (el.getAttribute('data-f')) cur[el.getAttribute('data-f')] = el.value;
        gmSet('jl-f', cur); jlTick();
      });
    }
    function nn(v) { return Number(String(v || '').replace(',', '.')) || 0; }
    var lmin = nn(f.lmin), lmax = nn(f.lmax), tmin = nn(f.tmin), tmax = nn(f.tmax), fmin = nn(f.fmin), fmax = nn(f.fmax), shown = 0, ffc = gmGet('bn-ff', {}) || {}, need = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], te = r.querySelectorAll('.info-wrap .time')[0], le = r.querySelectorAll('.info-wrap .level')[0];
      if (!te || !le) continue;
      var hrs = jlHours(te.textContent), lv = Number(String(le.textContent).replace(/[^\d]/g, '')) || 0;
      var na = r.querySelectorAll('a.user.name[href*="XID="]')[0], tid = na ? ((/XID=(\d+)/.exec(na.getAttribute('href')) || [])[1] || '') : '', ffv = null;
      if ((fmin || fmax) && tid) { var ce = ffc[tid]; if (ce && Date.now() - ce.at < 1800000) ffv = ce.ff; else need.push(tid); }
      var ok = (!lmin || lv >= lmin) && (!lmax || lv <= lmax) && (hrs < 0 || ((!tmin || hrs >= tmin) && (!tmax || hrs <= tmax))) && (ffv == null || ((!fmin || ffv >= fmin) && (!fmax || ffv <= fmax)));
      r.setAttribute('data-thjl', '1'); r.style.display = ok ? '' : 'none'; if (ok) shown++;
    }
    if (need.length && !bnBusy) bnFF(need.filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var c = document.getElementById('th-jlc'); if (c) c.textContent = T(shown + ' / ' + rows.length + ' bu sayfada gösteriliyor', shown + ' / ' + rows.length + ' shown on this page');
  }
  setInterval(jlTick, 1000);

  /* NPC mağaza: ürün fiyatını Item Market'in en ucuz ilanıyla karşılaştır (Shop Analyzer) */
  var shpBusy = false;
  async function shpTick() {
    var old = document.querySelectorAll('.th-shp');
    if (!ui.shp || !/\/shops\.php/i.test(location.pathname)) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    if (shpBusy || !keyOk()) return;
    var its = document.querySelectorAll('.buy-items-wrap span.item[itemid]'), key = keyOk();
    for (var i = 0; i < its.length; i++) {
      var it = its[i], id = it.getAttribute('itemid'), desc = it.parentNode.querySelectorAll('.desc')[0];
      if (!desc || desc.querySelectorAll('.th-shp')[0]) continue;
      var pe = desc.querySelectorAll('.price')[0], npc = pe ? Number(String(pe.textContent).replace(/[^\d]/g, '')) : 0;
      if (!npc) continue;
      shpBusy = true;
      var line = document.createElement('span'); line.className = 'th-shp'; line.style.cssText = 'display:block;font:700 11px Arial,sans-serif;color:#9ca3af;white-space:normal;';
      line.textContent = '…'; desc.appendChild(line);
      try {
        var q = await mfQuote(key, id), low = q.l && q.l[0] ? q.l[0].p : 0, ref = low || q.avg || 0;
        if (!ref) throw new Error(T('ilan yok', 'no listings'));
        var net = Math.floor(ref * 0.95) - npc, pct = net / npc * 100;
        line.textContent = T('Piyasa $', 'Market $') + ref.toLocaleString('en-US') + ' · ' + T('kâr ', 'profit ') + (net >= 0 ? '+' : '-') + '$' + Math.abs(net).toLocaleString('en-US') + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(0) + '%)';
        line.style.color = net > 0 ? '#86efac' : '#f87171';
        line.title = T('En ucuz ilan fiyatı, %5 ücret düşülmüş kâr', 'Cheapest listing, profit after the 5% fee');
      } catch (e) { line.textContent = (e && e.message) || '?'; }
      shpBusy = false;
      return;
    }
  }
  setInterval(shpTick, 800);

  /* Crime Profitability: her denemenin sonucunu seçenek bazında kaydet, ortalama $/nerve göster */
  var crmSeen = false, crmReset = 0;
  function crmFmt(n) { n = Math.round(n); return n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'm' : n >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'k' : '$' + n.toLocaleString('en-US'); }
  function crmName(nm) {
    var w = document.createTreeWalker(nm, 4, null, false), n;
    while ((n = w.nextNode())) { if (n.parentNode && n.parentNode.className && String(n.parentNode.className).indexOf('th-crm') >= 0) continue; var t = n.textContent.trim(); if (t) return t; }
    return '';
  }
  function crmRow(w) { var r = w; for (var i = 0; i < 4 && r; i++) { if (r.querySelectorAll && r.querySelectorAll('.crime-option')[0]) return r; r = r.parentNode; } return null; }
  function crmScam(row, crime) {
    if (!row || !/scamming/i.test(crime)) return null;
    var m = row.querySelector('[class*="scamMethod"]'), b = row.querySelector('.commit-button [class*="title___"]');
    return m ? { m: m.textContent.trim() + ' scam', b: b ? b.textContent.trim() : '' } : null;
  }
  function crmMeth(row, crime) {
    if (!/disposal/i.test(crime) || !row) return '';
    var b = row.querySelector('.commit-button [class*="title___"]'), t = b ? b.textContent.trim() : '', n = row.querySelector('.commit-button [class*="nerve___"]');
    return t && !/^dispose$/i.test(t) && n && /\d/.test(n.textContent) ? ' · ' + t : '';
  }
  async function crmTick() {
    var old = document.querySelectorAll('.th-crm, .th-crms');
    if (!ui.crm || !/crimes\.php|sid=crimes/i.test(location.pathname + location.search)) { for (var z = 0; z < old.length; z++) old[z].remove(); crmSeen = false; return; }
    var app = document.querySelectorAll('.crimes-app')[0];
    if (!app) { crmSeen = false; return; }
    var hd = app.querySelectorAll('.crimes-app-header h4')[0], crime = hd && hd.childNodes[0] ? hd.childNodes[0].textContent.trim() : '';
    var data = gmGet('crm', {}) || {};
    var outs = app.querySelectorAll('.innerOutcomeWrapper___flX_Q, [class*="innerOutcomeWrapper"]');
    for (var i = 0; i < outs.length; i++) {
      var o = outs[i];
      if (o.getAttribute('data-thcr')) continue;
      o.setAttribute('data-thcr', '1');
      if (!crmSeen) continue; // sayfa açılırken zaten duran sonuç: sayma
      var row = crmRow(o.parentNode), opt = '', nv = 0, scm = crmScam(crmRow(o.parentNode), crime);
      if (row) {
        var nm = row.querySelectorAll('[class*="crimeOptionSection"][class*="flexGrow"]')[0];
        if (nm) opt = crmName(nm) + crmMeth(row, crime);
        if (scm) opt = scm.m + (scm.b ? ' · ' + scm.b : '');
        var ne = row.querySelectorAll('[class*="nerve___"]')[0];
        nv = ne ? Number(String(ne.textContent).replace(/[^\d]/g, '')) : 0;
      }
      var te = o.querySelectorAll('[class*="outcomeReward"] [class*="title___"]')[0], title = te ? te.textContent.trim() : '';
      var ok = scm ? !/fail/i.test(title) : /success/i.test(title), money = 0, itv = 0, itn = 0, dvd = 0, emc = 0, cdc = 0, rw = o.querySelectorAll('[class*="rewards___"] [class*="reward___"]');
      for (var r = 0; r < rw.length; r++) {
        var tx = rw[r].textContent.trim();
        var ims = rw[r].querySelectorAll('img.torn-item');
        if (ims.length) {
          try { var kk2 = keyOk(); if (kk2 && !Object.keys(gmGet('item-mv', {}) || {}).length) await mfIds(kk2); } catch (e) {}
          var mv2 = gmGet('item-mv', {}) || {};
          for (var im = 0; im < ims.length; im++) {
            var idm = String(ims[im].getAttribute('src') || '').match(/items\/(\d+)/), cn = ims[im].parentNode && ims[im].parentNode.parentNode ? ims[im].parentNode.parentNode.querySelectorAll('[class*="tileCounterText"]')[0] : null, ct = cn ? Number(String(cn.textContent).replace(/[^\d]/g, '')) || 1 : 1;
            if (idm && mv2[idm[1]]) itv += mv2[idm[1]] * ct; else itn += ct;
          }
          continue;
        }
        var cd2 = tx.match(/^(\d[\d,]*)\s+card details?/i);
        if (cd2) { cdc += Number(cd2[1].replace(/,/g, '')); continue; }
        var em2 = tx.match(/^farmed\s+(\d[\d,]*)\s+email/i);
        if (em2) { emc += Number(em2[1].replace(/,/g, '')); continue; }
        var dm = tx.match(/^copying\s+(\d[\d,]*)\s/i);
        if (dm) { dvd += Number(dm[1].replace(/,/g, '')); continue; }
        var mo = tx.match(/\$\s*(\d[\d,]*)/);
        if (mo) { money += Number(mo[1].replace(/,/g, '')) || 0; continue; }
        var mm = tx.match(/^(\d[\d,]*)\s*x\s+(.+)$/i), cnt = mm ? Number(mm[1].replace(/,/g, '')) : 1, nmx = (mm ? mm[2] : tx).trim().toLowerCase(), val = 0;
        try { var key = keyOk(); if (key && nmx) { var ids = await mfIds(key), mvs = gmGet('item-mv', {}) || {}, id = ids[nmx]; if (id && mvs[id]) val = mvs[id] * cnt; } } catch (e) {}
        if (val) itv += val; else if (mm) itn += cnt;
      }
      var ks = [crime + '|' + opt];
      var ae = row ? row.querySelectorAll('[class*="activity___"]')[0] : null, act = ae && ae.childNodes[0] ? String(ae.childNodes[0].textContent || '').trim() : '';
      if (act && /pickpocket/i.test(crime)) ks.push(crime + '|@' + act);
      for (var ki = 0; ki < ks.length; ki++) {
        var k = ks[ki], d = data[k] || { n: 0, ok: 0, m: 0, nv: 0, it: 0, dv: 0 };
        d.n++; d.dv = (d.dv || 0) + dvd; d.em = (d.em || 0) + emc; d.cd = (d.cd || 0) + cdc; if (ok) d.ok++; d.m += money + itv; d.nv += nv; d.it += itn;
        data[k] = d;
      }
      gmSet('crm', data);
    }
    crmSeen = true;
    var rows = app.querySelectorAll('.virtual-item'), best = null, bestV = -1, lines = [];
    for (var j = 0; j < rows.length; j++) {
      var nm2 = rows[j].querySelectorAll('[class*="crimeOptionSection"][class*="flexGrow"]')[0];
      if (!nm2) continue;
      var nmt = crmName(nm2) + crmMeth(rows[j], crime);
      var dd = data[crime + '|' + nmt], ln = nm2.querySelectorAll('.th-crm')[0], scj = crmScam(rows[j], crime);
      if (scj) {
        dd = { n: 0, ok: 0, m: 0, nv: 0, it: 0, dv: 0, em: 0 };
        Object.keys(data).forEach(function (kx) { if (kx.indexOf(crime + '|' + scj.m + ' · ') === 0) { var q = data[kx]; dd.n += q.n; dd.ok += q.ok; dd.m += q.m; dd.nv += q.nv; dd.it += q.it || 0; dd.dv += q.dv || 0; dd.em += q.em || 0; } });
        nmt = scj.m;
      }
      if (!ln) { ln = document.createElement('span'); ln.className = 'th-crm'; ln.style.cssText = 'display:block;font:700 10px/11px Arial,sans-serif;color:#9ca3af;white-space:nowrap;'; nm2.appendChild(ln); }
      var txt = T('veri yok', 'no data');
      if (dd && dd.n) {
        var pn = dd.nv ? dd.m / dd.nv : 0, nvA = dd.nv, gsh = false;
        if (/hustling/i.test(crime) && /^(cornhole|snail racing|find the lady|shell game)$/i.test(nmt)) {
          var gn = 0, gnv = (data[crime + '|Audience'] || {}).nv || 0;
          ['Cornhole', 'Snail Racing', 'Find the Lady', 'Shell Game'].forEach(function (g) { gn += (data[crime + '|' + g] || {}).n || 0; });
          if (gn && gnv && dd.nv) { nvA = dd.nv + gnv * dd.n / gn; pn = dd.m / nvA; gsh = true; }
        }
        txt = (dd.nv && (dd.m || dd.dv || dd.em || dd.cd) ? (dd.cd && !dd.m && !dd.dv && !dd.em ? Math.round(dd.cd / dd.nv * 10) / 10 + T(' kart', ' cards') : dd.em && !dd.m && !dd.dv ? Math.round(dd.em / dd.nv * 10) / 10 + ' email' : dd.dv && !dd.m ? Math.round(dd.dv / dd.nv) + ' DVD' : crmFmt(pn)) + (gsh ? T('/nerve (Gather dahil) · ', '/nerve (incl. Gather) · ') : '/nerve · ') : '') + T('%', '') + Math.round(dd.ok / dd.n * 100) + T('', '%') + ' (' + dd.n + ')' + (dd.it ? ' · +' + dd.it + T(' eşya', ' items') : '');
        dd._pn = pn;
        if (dd.n >= 10 && !(dd.dv && !dd.m) && dd.m && pn > bestV) { bestV = pn; best = ln; }
      }
      if (/pickpocket/i.test(crime)) {
        var ae2 = rows[j].querySelectorAll('[class*="activity___"]')[0], act2 = ae2 && ae2.childNodes[0] ? String(ae2.childNodes[0].textContent || '').trim() : '', da = act2 ? data[crime + '|@' + act2] : null, tt = rows[j].querySelectorAll('[class*="titleAndProps"] > div')[0];
        if (da && da.n >= 3) txt += ' · ' + act2 + ' %' + Math.round(da.ok / da.n * 100) + ' (' + da.n + ')';
        var src = da && da.n >= 5 ? da : (dd && dd.n >= 5 ? dd : null), rate = src ? src.ok / src.n : -1;
        if (tt) { tt.style.color = rate < 0 ? '' : rate >= 0.8 ? '#86efac' : rate >= 0.5 ? '#fbbf24' : '#f87171'; tt.title = rate < 0 ? T('Yeterli kayıt yok (en az 5 deneme)', 'Not enough data (5+ tries)') : T('Kayıtlı başarı: %' + Math.round(rate * 100), 'Logged success: ' + Math.round(rate * 100) + '%'); }
      }
      ln.textContent = txt; ln.style.color = '#9ca3af'; ln.title = T('Ortalama kazanç/nerve · başarı oranı (deneme sayısı). Kayıtlı denemelerden, başarısızlar dahil.', 'Average gain/nerve · success rate (tries). From recorded attempts, fails included.');
    }
    if (best && bestV > 0) { best.style.color = '#86efac'; best.textContent = '★ ' + best.textContent; }
    var tot = { n: 0, m: 0, nv: 0 };
    for (var kk in data) if (kk.indexOf(crime + '|') === 0) { tot.n += data[kk].n; tot.m += data[kk].m; tot.nv += data[kk].nv; }
    var sm = app.querySelectorAll('.th-crms')[0];
    if (!sm && hd) { sm = document.createElement('span'); sm.className = 'th-crms'; sm.style.cssText = 'margin-left:10px;font:700 11px Arial,sans-serif;color:#9ca3af;'; hd.appendChild(sm); sm.addEventListener('click', function (ev) { var t = ev.target; if (!t || !t.getAttribute || t.getAttribute('data-r') !== '1') return; ev.preventDefault(); ev.stopPropagation(); if (Date.now() - crmReset < 4000) { var dx = gmGet('crm', {}) || {}, h = document.querySelectorAll('.crimes-app-header h4')[0], cn = h ? h.childNodes[0].textContent.trim() : ''; for (var q in dx) if (q.indexOf(cn + '|') === 0) delete dx[q]; gmSet('crm', dx); crmReset = 0; } else { crmReset = Date.now(); t.textContent = T(' emin misin?', ' sure?'); } }); }
    if (sm && !(Date.now() - crmReset < 4000)) sm.innerHTML = (tot.n ? T('Kayıtlı: ', 'Logged: ') + tot.n + T(' deneme', ' tries') + (tot.nv && tot.m ? ' · ' + crmFmt(tot.m / tot.nv) + '/nerve' : '') : T('Henüz kayıt yok', 'No data yet')) + (tot.n ? ' <a data-r="1" href="#" style="color:#f87171;margin-left:6px;">' + T('sıfırla', 'reset') + '</a>' : '');
  }
  setInterval(crmTick, 700);

  /* Ana sayfa: canlı networth + dökümü */
  var NW_LAB = { wallet: ['Cüzdan', 'Wallet'], bank: ['Banka', 'Bank'], points: ['Puanlar', 'Points'], cayman: ['Cayman', 'Cayman'], vault: ['Mülk kasası', 'Property vault'], piggybank: ['Kumbara', 'Piggy bank'], items: ['Eşyalar', 'Items'], displaycase: ['Vitrin', 'Display case'], bazaar: ['Bazaar', 'Bazaar'], trade: ['Trade', 'Trade'], itemmarket: ['Item Market', 'Item Market'], properties: ['Mülkler', 'Properties'], stockmarket: ['Hisse senetleri', 'Stocks'], auctionhouse: ['Açık artırma', 'Auction house'], company: ['Şirket', 'Company'], bookie: ['Bookie', 'Bookie'], enlistedcars: ['Yarış arabaları', 'Enlisted cars'], loan: ['Kredi', 'Loan'], unpaidfees: ['Ödenmemiş ücretler', 'Unpaid fees'], pending: ['Bekleyen', 'Pending'] };
  var nwBusy = false, nwOpen = false;
  async function nwPoll(force) {
    if (!ui.nwl || nwBusy || !keyOk() || document.hidden) return;
    if (!force && !THOST.pollGate('nw', 300000)) return;
    nwBusy = true;
    try {
      var j = await prApi('user/networth'), obj = null;
      (function f(o, d) { if (obj || !o || typeof o !== 'object' || d > 4) return; if (o.total != null && (o.wallet != null || o.bank != null || o.items != null)) { obj = o; return; } for (var k in o) f(o[k], d + 1); })(j, 0);
      if (!obj) { var er = j && j.error; gmSet('nw', { at: Date.now(), err: er ? (er.error || er.message || JSON.stringify(er)) : T('beklenmeyen yanıt', 'unexpected response') }); }
      else gmSet('nw', { at: Date.now(), d: obj });
    } catch (e) { gmSet('nw', { at: Date.now(), err: (e && e.message) || 'hata' }); }
    nwBusy = false;
  }
  function nwNum(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && /^-?[\d.]+$/.test(v)) return Number(v);
    if (v && typeof v === 'object') {
      var ks = ['value', 'total', 'amount', 'worth', 'networth', 'market_value'];
      for (var i = 0; i < ks.length; i++) if (v[ks[i]] != null) { var r = nwNum(v[ks[i]]); if (r != null) return r; }
      var sum = 0, any = false; for (var k in v) { if (typeof v[k] === 'number') { sum += v[k]; any = true; } }
      return any ? sum : null;
    }
    return null;
  }
  function nwFmt(n) { return (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US'); }
  function nwRender() {
    var li = document.getElementById('th-nw'), det = document.getElementById('th-nwd'), base = document.querySelectorAll('li[aria-label^="Networth"]')[0];
    if (!ui.nwl || !base) { if (li) li.remove(); if (det) det.remove(); return; }
    var d = gmGet('nw', null);
    if (!li || !li.isConnected) {
      li = document.createElement('li'); li.id = 'th-nw'; li.className = base.className.replace(/\blast\b/, '').trim(); li.setAttribute('tabindex', '0');
      li.innerHTML = '<span class="divider"><span>' + T('Canlı networth', 'Live networth') + '</span></span><span class="desc"><span class="th-nwv">…</span> <i class="networth-info-icon th-nwi" style="cursor:pointer;" title="' + T('Dökümü aç/kapat', 'Show/hide breakdown') + '"></i></span>';
      base.classList.remove('last'); base.parentNode.insertBefore(li, base.nextSibling); li.classList.add('last');
      li.querySelector('.th-nwi').addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); nwOpen = !nwOpen; nwRender(); });
    }
    var v = li.querySelector('.th-nwv'), tx = d && d.d ? nwFmt(nwNum(d.d.total) || 0) : (d && d.err ? T('okunamadı', 'unavailable') : '…');
    if (v.textContent !== tx) v.textContent = tx;
    if (!nwOpen) { if (det) det.remove(); return; }
    if (!det || !det.isConnected) { det = document.createElement('li'); det.id = 'th-nwd'; det.style.cssText = 'list-style:none;padding:6px 10px;background:rgba(0,0,0,.25);font:12px Arial,sans-serif;'; li.parentNode.insertBefore(det, li.nextSibling); }
    var h = '';
    if (d && d.d) {
      var o = d.d, total = Number(nwNum(o.total)) || 1, rows = [];
      Object.keys(o).forEach(function (k) {
        if (/^(total|parsetime|timestamp|time|id|name)$/i.test(k)) return;
        var v = nwNum(o[k]);
        if (v == null || !isFinite(v) || v === 0) { if (v == null && o[k] != null && typeof o[k] === 'object') rows.push({ k: k, raw: JSON.stringify(o[k]).slice(0, 80) }); return; }
        rows.push({ k: k, v: v });
      });
      rows.sort(function (a, b) { return Math.abs(b.v || 0) - Math.abs(a.v || 0); });
      rows.forEach(function (r) {
        var lab = NW_LAB[r.k] ? T(NW_LAB[r.k][0], NW_LAB[r.k][1]) : r.k.replace(/_/g, ' ');
        if (r.raw) { h += '<div style="display:flex;justify-content:space-between;gap:12px;padding:1px 0;color:#9ca3af;"><span>' + lab + '</span><span style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + r.raw.replace(/</g, '&lt;') + '</span></div>'; return; }
        h += '<div style="display:flex;justify-content:space-between;gap:12px;padding:1px 0;color:' + (r.v < 0 ? '#f87171' : '#e5e7eb') + ';"><span>' + lab + '</span><span>' + nwFmt(r.v) + ' <span style="color:#9ca3af;">(' + (r.v / total * 100).toFixed(1) + '%)</span></span></div>';
      });
      h += '<div style="margin-top:4px;color:#9ca3af;">' + T('Güncellendi: ', 'Updated: ') + Math.max(0, Math.round((Date.now() - d.at) / 60000)) + T(' dk önce', ' min ago') + '</div>';
    } else h = '<div style="color:#fca5a5;">' + (d && d.err ? T('Networth okunamadı: ', 'Could not read networth: ') + d.err : '…') + '</div>';
    if (det.getAttribute('data-h') !== h) { det.setAttribute('data-h', h); det.innerHTML = h; }
  }
  setInterval(function () { nwRender(); nwPoll(false); }, 2000);

  /* Bazaar: ürünün altına piyasa ortalamasını ve tahmini kârı yaz, ucuz olanları boya */
  var bzTimer = 0, bzBusy = false;
  function bzClear() {
    var e = document.querySelectorAll('.th-bz'), i;
    for (i = 0; i < e.length; i++) e[i].remove();
    var r = document.querySelectorAll('[data-thbz]');
    for (i = 0; i < r.length; i++) { r[i].removeAttribute('data-thbz'); r[i].style.boxShadow = ''; r[i].style.background = ''; }
  }
  async function bzAvg(key, id) {
    var m = gmGet('bz-avg', {}), now = Date.now();
    if (!m || typeof m !== 'object') m = {};
    if (m[id] && now - m[id].at < 1800000) return m[id];
    var q = await mfQuote(key, id), v = { at: now, a: q.avg, u: UNIQUE_TYPES.indexOf(q.type) > -1 ? 1 : 0 };
    m = gmGet('bz-avg', {}) || {}; m[id] = v;
    Object.keys(m).forEach(function (k) { if (now - m[k].at > 7200000) delete m[k]; });
    gmSet('bz-avg', m);
    return v;
  }
  async function bzScan() {
    bzTimer = 0;
    if (!ui.bzm || !keyOk() || !/\/bazaar\.php/i.test(location.pathname)) { if (document.querySelector('.th-bz')) bzClear(); return; }
    if (bzBusy) { bzSoon(); return; }
    bzBusy = true;
    try {
      var items = document.querySelectorAll('[data-testid="item"]'), todo = [], seen = {};
      for (var i = 0; i < items.length; i++) {
        var it = items[i], pe = it.querySelector('[data-testid="price"]');
        if (!pe || it.querySelector('.th-bz')) continue;
        var im = it.querySelector('img'), m = im && String(im.getAttribute('src') || '').match(/\/images\/items\/(\d+)\//), price = 0;
        for (var c = 0; c < pe.childNodes.length; c++) if (pe.childNodes[c].nodeType === 3) price += Number(String(pe.childNodes[c].nodeValue).replace(/[^\d]/g, '')) || 0;
        if (!m || !(price > 0)) continue;
        todo.push({ it: it, pe: pe, id: m[1], price: price });
      }
      var key = keyOk(), pct = Math.max(1, Number(ui.chpPct) || 10), n = 0;
      for (var k = 0; k < todo.length; k++) {
        var t = todo[k], v = null;
        if (!seen[t.id] && ++n > 8) continue;
        try { v = seen[t.id] || (seen[t.id] = await bzAvg(key, t.id)); } catch (e) { v = null; }
        if (!v || v.u || !(v.a > 0) || !t.it.isConnected || t.it.querySelector('.th-bz')) continue;
        var profit = Math.round(v.a * 0.95 - t.price), off = (v.a - t.price) / v.a * 100;
        var sp = document.createElement('div'); sp.className = 'th-bz';
        sp.style.cssText = 'font:700 11px Arial,sans-serif;color:' + (profit > 0 ? '#4ade80' : '#9ca3af') + ';line-height:1.3;';
        sp.textContent = T('Piyasa $', 'Market $') + v.a.toLocaleString('en-US') + ' · ' + T('kâr ', 'profit ') + (profit < 0 ? '-' : '') + '$' + Math.abs(profit).toLocaleString('en-US');
        sp.title = T('Ortalama piyasa fiyatı ve %5 satış kesintisinden sonra adet başına tahmini kâr', 'Average market price and estimated profit per item after the 5% sale fee');
        t.pe.parentNode.insertBefore(sp, t.pe.nextSibling);
        if (off >= pct) { t.it.setAttribute('data-thbz', '1'); t.it.style.boxShadow = 'inset 0 0 0 2px #22c55e'; t.it.style.background = 'rgba(34,197,94,0.14)'; }
      }
    } catch (e) {}
    bzBusy = false;
  }
  function bzSoon() { if (!ui.bzm || bzTimer) return; bzTimer = setTimeout(bzScan, 700); }
  try { new MutationObserver(bzSoon).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  setTimeout(bzSoon, 2000);

  /* Bazaar satın alma paneli: fiyat x adet toplamını canlı göster */
  function btTick() {
    var old = document.querySelectorAll('.th-bt');
    if (!ui.bzt || !/\/bazaar\.php/i.test(location.pathname)) { for (var z = 0; z < old.length; z++) old[z].remove(); return; }
    var prices = document.querySelectorAll('[data-testid="buy-item-price"]');
    for (var i = 0; i < prices.length; i++) {
      var pe = prices[i], p = pe.parentNode, price = Number(String(pe.textContent).replace(/[^\d]/g, '')) || 0;
      var am = p.querySelector('[data-testid="buy-item-amount"]'), stock = am ? Number(String(am.textContent).replace(/[^\d]/g, '')) || 0 : 0;
      var el = p, inp = null;
      for (var u = 0; u < 5 && el && !inp; u++) { el = el.parentNode; inp = el && el.querySelector ? el.querySelector('input:not([type="hidden"])') : null; }
      if (!inp || !(price > 0)) continue;
      var raw = String(inp.value || '').trim().toLowerCase(), qty = Number(raw.replace(/[^\d]/g, '')) || 0;
      if (raw === 'max' && stock) qty = stock;
      qty = stock ? Math.min(qty, stock) : qty;
      var sp = p.querySelector('.th-bt');
      if (!sp) { sp = document.createElement('div'); sp.className = 'th-bt'; sp.style.cssText = 'margin-top:4px;font:700 12px Arial,sans-serif;color:#fbbf24;'; p.appendChild(sp); }
      var tx = T('Toplam: $', 'Total: $') + (price * qty).toLocaleString('en-US') + '  (' + qty.toLocaleString('en-US') + ' × $' + price.toLocaleString('en-US') + ')';
      if (sp.textContent !== tx) sp.textContent = tx;
    }
  }
  setInterval(btTick, 400);

  /* Item Market: senin BUY tıklamandan sonra çıkan onay kutusunda "Yes"i tıkla (üst tutar sınırıyla) */
  var cfLast = 0, cfTimer = 0;
  document.addEventListener('click', function (ev) { if (ev.isTrusted) cfLast = Date.now(); }, true);
  function cfScan() {
    cfTimer = 0;
    if (!ui.nocf || !/sid=ItemMarket/i.test(location.search)) return;
    var ws = document.querySelectorAll('[class*="confirmWrapper___"]');
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (w.getAttribute('data-thcf')) continue;
      var tx = String((w.querySelector('[class*="confirmText___"]') || w).textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^Buy(?![A-Za-z])/i.test(tx)) continue;
      w.setAttribute('data-thcf', '1');
      var pm = tx.match(/\$([\d,]+)/), amt = pm ? Number(pm[1].replace(/,/g, '')) : -1;
      if (Date.now() - cfLast > 4000 || amt < 0 || amt > Math.max(0, Number(ui.cfMax) || 0)) {
        if (amt > Math.max(0, Number(ui.cfMax) || 0) && amt >= 0) toast('Torn-Helper', T('Tutar $' + amt.toLocaleString('en-US') + ' sınırın üstünde, onayı sen ver.', 'Total $' + amt.toLocaleString('en-US') + ' is above your limit, confirm it yourself.'), 6000);
        continue;
      }
      var btns = w.querySelectorAll('button'), yes = null;
      for (var k = 0; k < btns.length; k++) if (/^\s*yes\s*$/i.test(btns[k].textContent || '')) { yes = btns[k]; break; }
      if (yes) setTimeout(function (y) { return function () { try { y.click(); } catch (e) {} }; }(yes), 60);
    }
  }
  function cfSoon() { if (!ui.nocf || cfTimer) return; cfTimer = setTimeout(cfScan, 50); }
  try { new MutationObserver(cfSoon).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}

  /* Yurtdışı alışveriş: BUY tıklamalarını kaydet (profit sütununu başka script ekler, ona güvenmiyoruz) */
  function buyNums() {
    var t = (document.body && document.body.innerText) || '', m = t.match(/purchased\s+(\d+)\s*\/\s*(\d+)/i);
    return m ? { n: Number(m[1]), max: Number(m[2]) } : null;
  }
  function buysList() { var a = gmGet('buys', []); return Array.isArray(a) ? a : []; }
  function buyHead(tbl, label, dflt) {
    var ths = tbl ? tbl.querySelectorAll('th') : [];
    for (var i = 0; i < ths.length; i++) if ((ths[i].textContent || '').trim().toLowerCase() === label) return i;
    return dflt;
  }
  var buyBusy = false;
  document.addEventListener('click', function (ev) {
    try {
      if (buyBusy || !(document.body && document.body.dataset && document.body.dataset.abroad === 'true')) return;
      var btn = null, n = ev.target, d = 0;
      for (; n && n !== document.body && d < 5; n = n.parentNode, d++) {
        if (n.nodeType === 1 && /^\s*buy\s*$/i.test(n.textContent || '')) { btn = n; break; }
      }
      if (!btn) return;
      var row = btn.closest('tr'); if (!row) return;
      var tbl = row.closest('table'), cells = row.children;
      var ni = buyHead(tbl, 'name', 1), ci = buyHead(tbl, 'cost', 3);
      var name = cells[ni] ? (cells[ni].textContent || '').trim() : '';
      var cost = cells[ci] ? Number(String(cells[ci].textContent || '').replace(/[^0-9]/g, '')) : 0;
      var inp = row.querySelector('input'), qty = inp ? Number(String(inp.value || '').replace(/[^0-9]/g, '')) : 0;
      var before = buyNums();
      if (!name || !(cost > 0) || !(qty > 0) || !before) return;
      var ct = ((document.body.innerText || '').match(/You are in ([A-Za-z .]+?) and have/i) || [])[1] || '';
      buyBusy = true;
      var tries = 0;
      (function check() {
        tries++;
        var now = buyNums();
        if (now && now.n > before.n) {
          var tr = gmGet('trip', { id: 1, last: 0 });
          if (before.n < tr.last) tr.id++;
          tr.last = now.n; gmSet('trip', tr);
          var l = buysList(); l.push({ t: Date.now(), trip: tr.id, name: name.slice(0, 40), cost: cost, qty: now.n - before.n, c: ct.slice(0, 20) });
          gmSet('buys', l.slice(-300));
          buyBusy = false; return;
        }
        if (tries >= 8) { buyBusy = false; return; }
        setTimeout(check, 700);
      })();
    } catch (e) { buyBusy = false; }
  }, true);
  THOST.buysGet = function () { var t = gmGet('trip', { id: 1, last: 0 }); return { list: buysList(), trip: t.id }; };
  THOST.buysClear = function () { gmSet('buys', []); };
  THOST.shareSet = function (n, o) { gmSet('sh-' + n, o); };
  THOST.shareGet = function (n) { return gmGet('sh-' + n, null); };
  THOST.energyGet = function () { return readEnergy(); };
  THOST.energySet = function (o) { try { GM_setValue('energy-now', o); } catch (e) {} };

  /* Retal: faction üyesine saldıran, avlanabilir durumdaysa düğmenin altında göster */
  var retalBusy = false, RETAL_MS = 300000;
  function gmGet(k, d) { try { var v = GM_getValue(k, d); return v == null ? d : v; } catch (e) { return d; } }
  function gmSet(k, v) { try { GM_setValue(k, v); } catch (e) {} }
  function rateTake(lim) {
    var now = Date.now(), a = THOST.rateGet().filter(function (t) { return now - t < 60000; });
    if (a.length >= (lim || 90)) return false;
    a.push(now); THOST.rateSet(a); return true;
  }
  function retalParse(d) {
    var s = String(d || '');
    if (!/(attacked|hospitalized|mugged)[^<]*? by/i.test(s)) return null;
    var id = s.match(/XID=(\d{1,10})/i);
    if (!id) return null;
    return { aid: id[1], an: s.replace(/<[^>]*>/g, '').replace(/^.*? by\s+/i, '').trim().slice(0, 40) };
  }
  function retalList() {
    var a = gmGet('retal-list', []);
    return Array.isArray(a) ? a : [];
  }
  function retalChk(key, ents) {
    var now = Date.now(), todo = ents.filter(function (e) { return !e.dis && now - e.at < RETAL_MS && (now - (e.sat || 0) > 55000 || (e.ff == null && now - (e.fft || 0) > 300000)); }).slice(0, 3);
    var p = Promise.resolve();
    todo.forEach(function (e) {
      p = p.then(function () {
        if (Date.now() - (e.sat || 0) <= 55000 || !rateTake()) return;
        return gmFetch('https://api.torn.com/v2/user/' + e.aid + '/basic?striptags=true&key=' + encodeURIComponent(key) + '&comment=torn-helper').then(function (r) { return r.json(); }).then(function (j) {
          var pr = (j && j.profile) || j || {}, st = pr.status || {};
          if (j && j.error) { e.sat = Date.now(); return; }
          e.state = String(st.state || ''); e.lvl = Number(pr.level) || 0; e.sat = Date.now();
        }).catch(function () {});
      }).then(function () {
        if (e.ff != null || Date.now() - (e.fft || 0) <= 300000) return;
        e.fft = Date.now();
        var fk = LS.getItem('torn-ff-key-v1') || key;
        return gmFetch('https://ffscouter.com/api/v1/get-stats?key=' + encodeURIComponent(fk) + '&targets=' + e.aid).then(function (r) { return r.json(); }).then(function (j) {
          if (Array.isArray(j) && j[0] && j[0].fair_fight != null && isFinite(Number(j[0].fair_fight))) e.ff = Number(j[0].fair_fight);
        }).catch(function () {});
      });
    });
    return p.then(function () { gmSet('retal-list', ents); updateRet(); });
  }
  function retalPoll(key) {
    if (retalBusy) return;
    retalBusy = true;
    gmFetch('https://api.torn.com/v2/faction/members?striptags=false&key=' + encodeURIComponent(key) + '&comment=torn-helper').then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.error) { var c = Number(j.error.code); gmSet('retal-off', Date.now() + ((c === 2 || c === 7 || c === 16) ? 1800000 : 120000)); return; }
      var list = (j && j.members) || [];
      if (!Array.isArray(list)) list = Object.keys(list).map(function (k) { var o = list[k]; if (o && o.id == null) o.id = k; return o; });
      var ids = {}; list.forEach(function (m) { if (m && m.id != null) ids[String(m.id)] = 1; });
      var seen = gmGet('retal-seen', null), first = !seen || typeof seen !== 'object';
      if (first) seen = {};
      var now = Date.now(), ents = retalList().filter(function (e) { return now - e.at < RETAL_MS; }), next = {};
      list.forEach(function (m) {
        var st = m && m.status;
        if (!st || st.state !== 'Hospital') return;
        var p = retalParse(st.details);
        if (!p) return;
        var k = m.id + ':' + st.until;
        next[k] = 1;
        if (first || seen[k] || ids[p.aid]) return;
        ents = ents.filter(function (e) { return e.aid !== p.aid; });
        ents.push({ aid: p.aid, an: p.an, vn: String(m.name || '').slice(0, 40), at: now, sat: 0, state: '' });
      });
      ents.sort(function (a, b) { return b.at - a.at; });
      ents = ents.slice(0, 5);
      gmSet('retal-seen', next);
      gmSet('retal-list', ents);
      return retalChk(key, ents);
    }).catch(function () {}).then(function () { retalBusy = false; updateRet(); });
  }
  function retalTick() {
    try { updateRet(); } catch (e) {}
    if (!ui.retal || document.hidden) return;
    var key = LS.getItem('torn-api-key-v1');
    if (!key || !/^[A-Za-z0-9]{12,32}$/.test(key)) return;
    if (Date.now() < Number(gmGet('retal-off', 0))) return;
    var ents = retalList();
    if (!THOST.pollGate('retal', (ui.retalSec === 60 ? 60 : 30) * 1000)) {
      if (ents.length && THOST.pollGate('retal-chk', 60000)) retalChk(key, ents);
      return;
    }
    if (!rateTake()) return;
    retalPoll(key);
  }
  function retalTop() {
    var now = Date.now();
    var l = retalList().filter(function (e) { return !e.dis && now - e.at < RETAL_MS && e.state === 'Okay'; });
    return l.length ? { top: l[0], n: l.length } : null;
  }
  function updateRet() {
    var box = root.getElementById('x-ret');
    if (!box) return;
    var t = (ui.state === 'btn' && ui.retal) ? retalTop() : null;
    box.hidden = !t;
    if (!t) return;
    var go = root.getElementById('x-ret-go');
    var ff = t.top.ff, rc = ff == null ? '#5f6b7a' : ff <= 2 ? '#3b82f6' : ff <= 3.5 ? '#eab308' : ff <= 4.5 ? '#f97316' : '#ef4444';
    box.style.setProperty('--rc', rc); box.style.setProperty('--rt', ff != null && ff > 2 && ff <= 3.5 ? '#1a1a1a' : '#fff');
    go.textContent = 'Retal: ' + t.top.an + (ff != null ? ' · FF ' + ff.toFixed(2) : (t.top.fft ? ' · FF ?' : '')) + ' · ' + Math.max(1, Math.round((Date.now() - t.top.at) / 60000)) + (curLang() === 'en' ? ' min' : ' dk') + (t.n > 1 ? ' +' + (t.n - 1) : '');
    go.title = (t.top.vn ? t.top.vn + ' · ' : '') + (t.top.lvl ? 'Lv ' + t.top.lvl : '');
    var r = openBtn.getBoundingClientRect(), h = box.offsetHeight || 30;
    var top = r.bottom + 6;
    if (top + h > window.innerHeight - 4) top = Math.max(4, r.top - h - 6);
    var w = box.offsetWidth || 120, left = r.left;
    if (left + w > window.innerWidth - 4) left = Math.max(4, window.innerWidth - w - 4);
    box.style.left = left + 'px'; box.style.top = top + 'px';
  }
  function retalMark(dis) {
    var t = retalTop();
    if (!t) return null;
    var l = retalList();
    l.forEach(function (e) { if (e.aid === t.top.aid) e.dis = true; });
    gmSet('retal-list', l);
    updateRet();
    return t.top;
  }
  root.getElementById('x-ret-go').addEventListener('click', function () {
    var e = retalMark();
    if (e) location.href = 'https://www.torn.com/page.php?sid=attack&user2ID=' + e.aid;
  });
  root.getElementById('x-ret-x').addEventListener('click', function () { retalMark(); });
  window.addEventListener('resize', function () { try { updateRet(); } catch (e) {} });
  setInterval(retalTick, 10000);
  setTimeout(retalTick, 4000);
  root.getElementById('x-atk').addEventListener('click', function () {
    if (atkBusy) return;
    var a = root.getElementById('x-atk'), old = a.textContent;
    atkBusy = true; a.textContent = '...';
    var fail = function (msg) { a.textContent = msg; setTimeout(function () { a.textContent = old; atkBusy = false; updateAtk(); }, 2600); };
    try { if (!booted) boot(); } catch (e) { fail('Hata'); return; }
    if (!THOST.quickAttack) { fail('Hata'); return; }
    THOST.quickAttack().then(function (r) {
      if (r && r.url) { THOST.prepare('halloween'); applyUi(); location.href = r.url; }
      else fail((r && r.err) || 'Hedef yok');
    }, function () { fail('Hata'); });
  });
  window.addEventListener('resize', updateAtk);
  setInterval(dotCheck, 30000);
  setTimeout(dotCheck, 3000);
  document.addEventListener('keydown', function (ev) {
    if (!(ev.altKey && ev.shiftKey && (ev.key === 'T' || ev.key === 't'))) return;
    var tg = ev.target, tn = tg && tg.tagName;
    if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT' || (tg && tg.isContentEditable)) return;
    ev.preventDefault();
    setState(ui.state === 'full' ? 'btn' : 'full');
  });
  root.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && ui.state === 'full' && ev.target && !/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName || '')) setState('btn');
  });
  applyUi();
  if (ui.state !== 'btn') boot();
  checkTravel();
  setInterval(checkTravel, 2000);
})();
