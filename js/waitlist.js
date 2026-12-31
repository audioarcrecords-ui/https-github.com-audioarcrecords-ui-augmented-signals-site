/* VoidSynth waitlist sign-up, shared by the product pages and blog articles.
 * Forms: <form class="wl-form">. The captcha is only loaded once someone uses the form.
 * After a click on any installer link, a small prompt points to the nearest sign-up form. */
(function () {
  "use strict";
  var SITEKEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";
  var FALLBACK = "Email augmentedsignals@outlook.com instead.";

  function store(area, key, value) {
    try {
      if (value === undefined) return window[area].getItem(key);
      window[area].setItem(key, value);
    } catch (e) { /* storage blocked: carry on without it */ }
    return null;
  }

  var captchaLoad;
  function loadCaptcha() {
    if (!captchaLoad) {
      captchaLoad = new Promise(function (resolve, reject) {
        window.wlCaptchaReady = resolve;
        var s = document.createElement("script");
        s.src = "https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&onload=wlCaptchaReady";
        s.async = true;
        s.onerror = function () { captchaLoad = null; s.remove(); reject(new Error("captcha")); };
        document.head.appendChild(s);
      });
    }
    return captchaLoad;
  }

  document.querySelectorAll(".wl-form").forEach(function (form) {
    var box = form.querySelector(".wl-captcha");
    var status = form.querySelector(".wl-status");
    var button = form.querySelector("button");
    var widget = null;

    function say(text, kind) {
      status.textContent = text;
      status.className = "wl-status" + (kind ? " " + kind : "");
    }
    function showCaptcha() {
      return loadCaptcha().then(function () {
        if (widget === null) {
          widget = window.hcaptcha.render(box, {
            sitekey: SITEKEY, theme: "dark",
            size: box.clientWidth < 303 ? "compact" : "normal"
          });
        }
      });
    }
    ["focusin", "pointerdown", "input"].forEach(function (type) {
      form.addEventListener(type, function () { if (widget === null) showCaptcha().catch(function () {}); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (button.disabled) return;
      showCaptcha().then(function () {
        var token = window.hcaptcha.getResponse(widget);
        if (!token) { say("Please tick the captcha, then press Join again.", "err"); return; }
        var data = new FormData(form);
        data.set("h-captcha-response", token);
        button.disabled = true;
        say("Transmitting…");
        return fetch(form.action, { method: "POST", body: data })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (!res.success) throw new Error("rejected");
            form.reset();
            store("localStorage", "wl-joined", "1");
            say("✓ You're on the list. We'll signal you at launch.", "ok");
          })
          .catch(function () { say("Sign-up failed. " + FALLBACK, "err"); })
          .then(function () { button.disabled = false; window.hcaptcha.reset(widget); });
      }).catch(function () { say("The captcha couldn't load. " + FALLBACK, "err"); });
    });
  });

  // Links we post elsewhere carry ?from=youtube etc., so each sign-up says where it came from.
  var from = new URLSearchParams(location.search).get("from");
  if (from && /^[\w-]{1,30}$/.test(from)) {
    document.querySelectorAll('[name="signup_page"]').forEach(function (i) { i.value += " (from " + from + ")"; });
  }

  function showPrompt() {
    if (document.querySelector(".wl-prompt") || store("localStorage", "wl-joined") || store("sessionStorage", "wl-dismissed")) return;
    var form = document.querySelector(".wl-form") || document.getElementById("waitlist-form");
    if (!form) return;
    var card = document.createElement("div");
    card.className = "wl-prompt";
    card.setAttribute("role", "status");
    card.innerHTML = '<button type="button" class="wl-prompt-x" aria-label="Close">×</button>' +
      "<strong>Your download is starting</strong>" +
      "<p>Next from us: VoidSynth, a synth that builds sounds from a text prompt. Want early access?</p>" +
      '<a class="wl-prompt-go" href="#waitlist">Join the waitlist →</a>';
    card.querySelector("button").addEventListener("click", function () {
      store("sessionStorage", "wl-dismissed", "1");
      card.remove();
    });
    card.querySelector("a").addEventListener("click", function (e) {
      e.preventDefault();
      card.remove();
      var page = form.querySelector('[name="signup_page"]');
      if (page && !/after download/.test(page.value)) page.value += " (after download)";
      form.scrollIntoView({ block: "center" });
      form.querySelector('input[type="email"]').focus({ preventScroll: true });
    });
    document.body.appendChild(card);
  }
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href*="downloads/"]');
    if (link) setTimeout(showPrompt, 600);
  });
})();
