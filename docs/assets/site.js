/*
 * ID Card Printer website: theme toggle and OS detection for the download links.
 * No dependencies, no analytics, no third-party requests.
 */
(function () {
  "use strict";

  var RELEASES = "https://github.com/sarathkcm/id-card-printer/releases/latest/download/";

  // Keep these file names in sync with scripts/collect-installers.mjs.
  var DOWNLOADS = {
    macos: {
      os: "macOS",
      label: "Download for macOS",
      meta: "Universal .dmg · macOS 14 or later",
      href: RELEASES + "ID-Card-Printer-macOS-universal.dmg"
    },
    windows: {
      os: "Windows",
      label: "Download for Windows",
      meta: ".exe installer · 64-bit",
      href: RELEASES + "ID-Card-Printer-Windows-x64-setup.exe"
    },
    linux: {
      os: "Linux",
      label: "Download for Linux",
      meta: ".AppImage · x86_64",
      href: RELEASES + "ID-Card-Printer-Linux-x86_64.AppImage"
    }
  };

  /**
   * Works out which desktop OS the visitor is on: "macos", "windows", "linux",
   * "mobile" or "unknown". Only uses what the browser reports about itself.
   */
  function detectPlatform(nav) {
    nav = nav || (typeof navigator !== "undefined" ? navigator : {});
    var ua = String(nav.userAgent || "");
    var u = ua.toLowerCase();
    var platform = String((nav.userAgentData && nav.userAgentData.platform) || nav.platform || "");
    var p = platform.toLowerCase();
    var touch = Number(nav.maxTouchPoints || 0);

    // Phones and tablets first: iPadOS claims to be a Mac, Android claims to be Linux.
    if (u.indexOf("android") !== -1 || /iphone|ipad|ipod/.test(u)) return "mobile";
    if (/android|ios/.test(p)) return "mobile";
    if (p === "macintel" && touch > 1) return "mobile";

    // ChromeOS reports Linux as its platform; there is no desktop app for it.
    if (/cros|chrome os/.test(p) || u.indexOf("cros") !== -1) return "unknown";

    if (/mac/.test(p) || u.indexOf("mac os x") !== -1 || u.indexOf("macintosh") !== -1) return "macos";
    if (/win/.test(p) || u.indexOf("windows") !== -1) return "windows";
    if (/linux|x11/.test(p) || /linux|x11/.test(u)) return "linux";
    return "unknown";
  }

  function setHeroButton(button, label, meta) {
    var labelEl = button.querySelector(".btn-label");
    var metaEl = button.querySelector(".btn-meta");
    if (labelEl) labelEl.textContent = label;
    if (metaEl) metaEl.textContent = meta;
  }

  function init() {
    var root = document.documentElement;

    // Theme toggle. The first theme is picked by a small inline script in <head>.
    var toggle = document.querySelector(".theme-toggle");
    function applyTheme(theme) {
      root.setAttribute("data-theme", theme);
      if (!toggle) return;
      toggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      var label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("title", label);
    }
    applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem("idcp-theme", next);
        } catch (e) {
          // Private mode: the choice simply lasts for this visit.
        }
      });
    }

    // Downloads: put the visitor's platform first and point the hero button at it.
    var os = detectPlatform();
    root.setAttribute("data-os", os);

    var hero = document.getElementById("hero-download");
    var note = document.getElementById("detected-note");
    var detected = DOWNLOADS[os];

    if (detected) {
      var card = document.querySelector('.dl-card[data-os="' + os + '"]');
      if (card) {
        card.classList.add("is-detected");
        var badge = card.querySelector(".badge-detected");
        if (badge) badge.hidden = false;
      }
      if (hero) {
        hero.setAttribute("href", detected.href);
        setHeroButton(hero, detected.label, detected.meta);
      }
      if (note) {
        note.textContent = "Detected " + detected.os + ". The right download is first below.";
        note.hidden = false;
      }
    } else if (os === "mobile") {
      if (hero) {
        hero.setAttribute("href", "#download");
        setHeroButton(hero, "See the downloads", "For Mac, Windows and Linux");
      }
      if (note) {
        note.textContent = "ID Card Printer is a desktop app for macOS, Windows and Linux. Open this page on your computer to download it.";
        note.hidden = false;
      }
    }
  }

  // Node (tests) can require this file without a DOM.
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { detectPlatform: detectPlatform, DOWNLOADS: DOWNLOADS };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
