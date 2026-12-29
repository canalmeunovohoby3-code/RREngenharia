/* =========================================================
   RR ENGENHARIA — LANDING PAGE
   Interações: menu, header sticky, progresso de rolagem,
   revelação em stagger, títulos com digitação contínua,
   parallax leve, mídia automática, galeria (lightbox),
   vídeos sob demanda e formulário → WhatsApp.
   ========================================================= */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var WHATSAPP_NUMBER = "5527995326191";
  var MEDIA_EXTENSIONS = ["jpg", "jpeg", "webp", "png"];

  function $(selector, context) {
    return (context || document).querySelector(selector);
  }

  function $$(selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      var ctx = this;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  /* ---------------------------------------------------------
     Ano automático no rodapé
  --------------------------------------------------------- */
  function initYear() {
    var el = $("#year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------------------------------------------------------
     Header sticky + progresso de rolagem + parallax do hero
  --------------------------------------------------------- */
  function initScrollEffects() {
    var header = $("#header");
    var progress = $("#scroll-progress");
    var hero = $(".hero");
    var heroMedia = $(".hero__media");
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;

      if (header) header.classList.toggle("is-scrolled", y > 8);

      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
        progress.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }

      if (heroMedia && hero) {
        if (window.innerWidth > 767) {
          var offset = Math.min(y, hero.offsetHeight) * 0.12;
          heroMedia.style.transform = "translate3d(0," + offset.toFixed(1) + "px,0)";
        } else {
          heroMedia.style.transform = "";
        }
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------------------------------------------------------
     Menu mobile (drawer)
  --------------------------------------------------------- */
  function initHeader() {
    var header = $("#header");
    var toggle = $("#nav-toggle");
    var nav = $("#nav");
    var overlay = $("#nav-overlay");
    if (!header || !toggle || !nav) return;

    var mobileQuery = window.matchMedia("(max-width: 1024px)");
    var overlayTimer = null;

    function isOpen() {
      return nav.classList.contains("is-open");
    }

    function setDrawerTop() {
      if (!mobileQuery.matches) return;
      var top = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
      document.documentElement.style.setProperty("--drawer-top", top + "px");
    }

    function openNav() {
      if (overlayTimer) {
        window.clearTimeout(overlayTimer);
        overlayTimer = null;
      }
      setDrawerTop();
      nav.classList.add("is-open");
      if (overlay) {
        overlay.hidden = false;
        window.requestAnimationFrame(function () {
          overlay.classList.add("is-open");
        });
      }
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Fechar menu de navegação");
      document.body.classList.add("nav-open");
    }

    function closeNav() {
      if (!isOpen()) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu de navegação");
      document.body.classList.remove("nav-open");
      if (overlay) {
        overlay.classList.remove("is-open");
        overlayTimer = window.setTimeout(function () {
          if (!isOpen()) overlay.hidden = true;
        }, 320);
      }
    }

    toggle.addEventListener("click", function () {
      if (isOpen()) closeNav();
      else openNav();
    });

    if (overlay) overlay.addEventListener("click", closeNav);

    $$("a", nav).forEach(function (link) {
      link.addEventListener("click", function () {
        if (isOpen()) closeNav();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) {
        closeNav();
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (!mobileQuery.matches && isOpen()) closeNav();
      if (isOpen()) setDrawerTop();
    });

    function onMediaChange() {
      if (!mobileQuery.matches && isOpen()) closeNav();
    }
    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", onMediaChange);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(onMediaChange);
    }
  }

  /* ---------------------------------------------------------
     Stagger: calcula atrasos progressivos dentro de cada grupo
  --------------------------------------------------------- */
  function assignGalleryDelays(container, step) {
    var items = $$(".reveal", container).filter(function (el) {
      return el.closest("[data-stagger]") === container;
    });
    // Galeria em colunas (masonry): o atraso é por coluna, para que a
    // primeira fotografia de cada coluna apareça em conjunto.
    var columns = [];
    items.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      var centerX = rect.left + rect.width / 2;
      var column = null;
      for (var i = 0; i < columns.length; i++) {
        if (Math.abs(columns[i].centerX - centerX) < 60) {
          column = columns[i];
          break;
        }
      }
      if (!column) {
        column = { centerX: centerX, count: 0 };
        columns.push(column);
      }
      el.style.setProperty("--delay", (column.count * step) + "ms");
      column.count++;
    });
  }

  function initStagger() {
    $$("[data-stagger]").forEach(function (container) {
      var step = parseInt(container.getAttribute("data-stagger"), 10);
      if (!step || step < 0) step = 80;

      if (container.classList.contains("gallery__grid")) {
        assignGalleryDelays(container, step);
        return;
      }

      var items = $$(".reveal", container).filter(function (el) {
        return el.closest("[data-stagger]") === container;
      });
      items.forEach(function (el, index) {
        el.style.setProperty("--delay", (index * step) + "ms");
      });
    });
  }

  /* ---------------------------------------------------------
     Revelação suave ao rolar (variantes: up, down, left, right,
     scale, fade) com IntersectionObserver reutilizável
  --------------------------------------------------------- */
  var revealObserver = null;

  function observeReveal(elements) {
    var list = Array.prototype.slice.call(elements || []);
    if (!list.length) return;
    if (!("IntersectionObserver" in window)) {
      list.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    }
    list.forEach(function (el) { revealObserver.observe(el); });
  }

  function initReveal() {
    observeReveal($$(".reveal"));
  }

  /* ---------------------------------------------------------
     Títulos com efeito de digitação contínua (typewriter)
     - Mantém a altura/ocupação do texto desde o início (sem CLS)
     - Cursor discreto posicionado por medição (sem afetar layout)
     - Reinicia sozinho em ciclo suave; pausa fora da viewport
     - Desativado automaticamente com prefers-reduced-motion
  --------------------------------------------------------- */
  function initTypewriters() {
    var titles = $$("[data-typewriter]");
    if (!titles.length) return;
    if (!("IntersectionObserver" in window)) return;

    var instances = [];

    titles.forEach(function (el) {
      var text = (el.getAttribute("data-typewriter-text") || el.textContent || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!text) return;

      el.setAttribute("aria-label", text);

      var words = text.split(" ");
      var wrap = document.createElement("span");
      wrap.className = "tw";
      wrap.setAttribute("aria-hidden", "true");

      var chars = [];
      words.forEach(function (word, wi) {
        var wordEl = document.createElement("span");
        wordEl.className = "tw-word";
        Array.prototype.forEach.call(word, function (ch) {
          var charEl = document.createElement("span");
          charEl.className = "tw-char";
          charEl.textContent = ch;
          wordEl.appendChild(charEl);
          chars.push(charEl);
        });
        wrap.appendChild(wordEl);
        if (wi < words.length - 1) wrap.appendChild(document.createTextNode(" "));
      });

      var cursor = document.createElement("span");
      cursor.className = "tw-cursor";
      wrap.appendChild(cursor);

      el.textContent = "";
      el.appendChild(wrap);

      var state = {
        el: el,
        wrap: wrap,
        chars: chars,
        cursor: cursor,
        speed: parseInt(el.getAttribute("data-type-speed"), 10) || 44,
        index: 0,
        running: false,
        started: false,
        timer: 0,
        resetTimer: 0
      };
      instances.push(state);
    });

    if (!instances.length) return;

    function layoutCursor(state) {
      var chars = state.chars;
      if (!chars.length) return;
      var i = Math.min(Math.max(state.index - 1, 0), chars.length - 1);
      var ch = chars[i];
      if (!ch) return;
      var x = state.index === 0 ? ch.offsetLeft : ch.offsetLeft + ch.offsetWidth;
      state.cursor.style.transform = "translate(" + x + "px," + ch.offsetTop + "px)";
    }

    function clearTimers(state) {
      window.clearTimeout(state.timer);
      window.clearTimeout(state.resetTimer);
      state.timer = 0;
      state.resetTimer = 0;
    }

    function setChars(state, on) {
      state.chars.forEach(function (ch) { ch.classList.toggle("is-on", on); });
    }

    function typeNext(state) {
      if (!state.running) return;

      if (state.index >= state.chars.length) {
        // Texto completo: pausa com cursor piscando e inicia o apagamento
        state.wrap.classList.add("tw--idle");
        state.cursor.classList.add("is-on");
        state.timer = window.setTimeout(function () {
          if (!state.running) return;
          state.wrap.classList.remove("tw--idle");
          eraseNext(state);
        }, 1700);
        return;
      }

      var ch = state.chars[state.index];
      ch.classList.add("is-on");
      state.index++;
      layoutCursor(state);

      var delay = state.speed + Math.random() * state.speed * 0.65;
      var c = ch.textContent;
      if (c === "," || c === "." || c === "?" || c === "!" || c === ":") delay += 170;

      state.timer = window.setTimeout(function () { typeNext(state); }, delay);
    }

    function eraseNext(state) {
      if (!state.running) return;

      if (state.index <= 0) {
        // Texto apagado: pausa breve e recomeça a digitação
        state.index = 0;
        layoutCursor(state);
        state.wrap.classList.add("tw--idle");
        state.cursor.classList.add("is-on");
        state.timer = window.setTimeout(function () {
          if (!state.running) return;
          state.wrap.classList.remove("tw--idle");
          typeNext(state);
        }, 560);
        return;
      }

      state.index--;
      state.chars[state.index].classList.remove("is-on");
      layoutCursor(state);

      var delay = 24 + Math.random() * 16;
      state.timer = window.setTimeout(function () { eraseNext(state); }, delay);
    }

    function start(state) {
      clearTimers(state);
      state.wrap.classList.remove("tw--idle", "tw--resetting");
      setChars(state, false);
      state.index = 0;
      state.running = true;
      layoutCursor(state);
      state.cursor.classList.add("is-on");
      var initialDelay = state.started ? 420 : 620;
      state.started = true;
      state.timer = window.setTimeout(function () { typeNext(state); }, initialDelay);
    }

    function stop(state) {
      state.running = false;
      clearTimers(state);
      state.wrap.classList.remove("tw--idle", "tw--resetting");
      setChars(state, false);
      state.index = 0;
      state.cursor.classList.remove("is-on");
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var state = null;
        for (var i = 0; i < instances.length; i++) {
          if (instances[i].el === entry.target) { state = instances[i]; break; }
        }
        if (!state) return;
        if (entry.isIntersecting) {
          if (!state.running) start(state);
        } else if (state.running) {
          stop(state);
        }
      });
    }, { threshold: 0.35, rootMargin: "0px 0px -8% 0px" });

    instances.forEach(function (state) { observer.observe(state.el); });

    var refreshCursors = debounce(function () {
      instances.forEach(function (state) {
        if (state.wrap && state.cursor) layoutCursor(state);
      });
    }, 120);

    window.addEventListener("resize", refreshCursors);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
      document.fonts.ready.then(refreshCursors);
    }
    window.addEventListener("load", refreshCursors, { once: true });
  }

  /* ---------------------------------------------------------
     Link ativo no menu conforme a seção visível
  --------------------------------------------------------- */
  function initActiveNav() {
    var links = $$(".nav__link");
    if (!links.length || !("IntersectionObserver" in window)) return;

    var linkByTarget = {};
    links.forEach(function (link) {
      var id = (link.getAttribute("href") || "").replace("#", "");
      if (id) linkByTarget[id] = link;
    });

    // Seções intermediárias apontam para o item de menu mais próximo
    var aliases = {
      videos: "projetos",
      diferenciais: "sobre",
      orcamento: "contato"
    };

    var sectionToLink = new Map();
    Object.keys(linkByTarget).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) sectionToLink.set(el, linkByTarget[id]);
    });
    Object.keys(aliases).forEach(function (id) {
      var el = document.getElementById(id);
      var link = linkByTarget[aliases[id]];
      if (el && link) sectionToLink.set(el, link);
    });
    if (!sectionToLink.size) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var active = sectionToLink.get(entry.target);
        if (!active) return;
        links.forEach(function (link) {
          link.classList.toggle("is-active", link === active);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sectionToLink.forEach(function (_link, section) { observer.observe(section); });
  }

  /* ---------------------------------------------------------
     Mídia automática: procura versões reais (.jpg/.webp/.png)
     com o mesmo nome-base dos placeholders.
  --------------------------------------------------------- */
  function probeFile(basePath, extensions, onFound) {
    var index = 0;
    function tryNext() {
      if (index >= extensions.length) return;
      var ext = extensions[index++];
      var probe = new Image();
      probe.onload = function () { onFound(basePath + "." + ext); };
      probe.onerror = tryNext;
      probe.src = basePath + "." + ext;
    }
    tryNext();
  }

  function afterLoad(callback) {
    if (document.readyState === "complete") {
      window.setTimeout(callback, 250);
    } else {
      window.addEventListener("load", function () {
        window.setTimeout(callback, 250);
      }, { once: true });
    }
  }

  function initMediaSwap() {
    var mediaEls = $$("[data-media]");
    if (!mediaEls.length) return;

    afterLoad(function () {
      mediaEls.forEach(function (el) {
        var img = el.tagName === "IMG" ? el : $("img", el);
        if (!img || !el.dataset.media) return;
        var base = "assets/img/" + el.dataset.media;
        probeFile(base, MEDIA_EXTENSIONS, function (src) {
          img.src = src;
          var galleryItem = img.closest("[data-gallery]");
          if (galleryItem) {
            galleryItem.classList.remove("is-placeholder");
            var caption = galleryItem.dataset.caption || "";
            img.alt = caption ? caption + " — RR Engenharia" : "Projeto RR Engenharia";
            galleryItem.setAttribute("aria-label", "Ampliar fotografia: " + (caption || "Projeto"));
          }
        });
      });
    });
  }

  /* ---------------------------------------------------------
     Galeria com lightbox (ampliação, navegação, teclado, swipe)
  --------------------------------------------------------- */
  function initGallery() {
    var lightbox = $("#lightbox");
    if (!lightbox) return;
    function getItems() { return $$("[data-gallery]"); }

    var imageEl = $("#lightbox-img");
    var captionEl = $("#lightbox-caption");
    var counterEl = $("#lightbox-counter");
    var closeBtn = $(".lightbox__close", lightbox);
    var prevBtn = $("#lightbox-prev");
    var nextBtn = $("#lightbox-next");

    var current = 0;
    var lastFocused = null;
    var closeTimer = null;

    function render(animate) {
      var items = getItems();
      var item = items[current];
      if (!item) return;
      var img = $("img", item);
      var caption = item.dataset.caption || "Projeto";
      if (!img) return;

      imageEl.src = img.currentSrc || img.src;
      imageEl.alt = caption + " — RR Engenharia";
      captionEl.textContent = caption;
      counterEl.textContent = (current + 1) + " / " + items.length;

      if (animate) {
        imageEl.classList.remove("is-switching");
        void imageEl.offsetWidth;
        imageEl.classList.add("is-switching");
      }
    }

    function open(index) {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      current = index;
      lastFocused = document.activeElement;
      render(false);
      lightbox.hidden = false;
      window.requestAnimationFrame(function () {
        lightbox.classList.add("is-open");
      });
      document.body.classList.add("lightbox-open");
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      if (lightbox.hidden) return;
      lightbox.classList.remove("is-open");
      document.body.classList.remove("lightbox-open");
      closeTimer = window.setTimeout(function () {
        lightbox.hidden = true;
      }, 260);
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    function show(delta) {
      var items = getItems();
      if (!items.length) return;
      current = (current + delta + items.length) % items.length;
      render(true);
    }

    // Delegação de evento: funciona também para as fotos dinâmicas do armazenamento
    document.addEventListener("click", function (event) {
      var trigger = event.target && event.target.closest ? event.target.closest("[data-gallery]") : null;
      if (!trigger) return;
      var items = getItems();
      var index = items.indexOf(trigger);
      if (index >= 0) open(index);
    });

    $$("[data-lightbox-close]", lightbox).forEach(function (el) {
      el.addEventListener("click", close);
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { show(-1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { show(1); });

    document.addEventListener("keydown", function (event) {
      if (lightbox.hidden) return;

      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        show(1);
      } else if (event.key === "Tab") {
        var focusables = [closeBtn, prevBtn, nextBtn].filter(Boolean);
        if (!focusables.length) return;
        var idx = focusables.indexOf(document.activeElement);
        event.preventDefault();
        var nextIdx;
        if (event.shiftKey) {
          nextIdx = idx <= 0 ? focusables.length - 1 : idx - 1;
        } else {
          nextIdx = (idx === -1 || idx === focusables.length - 1) ? 0 : idx + 1;
        }
        focusables[nextIdx].focus();
      }
    });

    var touchStartX = null;
    var touchStartY = null;
    lightbox.addEventListener("touchstart", function (event) {
      if (event.touches.length !== 1) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    }, { passive: true });
    lightbox.addEventListener("touchend", function (event) {
      if (touchStartX === null) return;
      var dx = event.changedTouches[0].clientX - touchStartX;
      var dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        show(dx < 0 ? 1 : -1);
      }
      touchStartX = null;
      touchStartY = null;
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Vídeos carregados sob demanda (MP4 local ou YouTube)
  --------------------------------------------------------- */
  function extractYouTubeId(value) {
    var v = String(value || "").trim();
    if (!v) return "";
    if (/^[\w-]{11}$/.test(v)) return v;
    var patterns = [
      /(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/,
      /(?:youtu\.be\/)([\w-]{11})/,
      /(?:youtube\.com\/shorts\/)([\w-]{11})/,
      /(?:youtube\.com\/embed\/)([\w-]{11})/,
      /(?:youtube-nocookie\.com\/embed\/)([\w-]{11})/
    ];
    for (var i = 0; i < patterns.length; i++) {
      var match = v.match(patterns[i]);
      if (match) return match[1];
    }
    return "";
  }

  function setupVideoCard(card) {
    if (!card || card.dataset.videoBound === "1") return;
    card.dataset.videoBound = "1";
    var frame = $(".video-card__frame", card);
    var playBtn = $(".video-card__play", card);
    var statusEl = $(".video-card__status", card);
    if (!frame || !playBtn) return;

      function showStatus(message) {
        if (!statusEl) return;
        statusEl.textContent = message;
        statusEl.hidden = false;
      }

      playBtn.addEventListener("click", function () {
        if (statusEl) statusEl.hidden = true;

        var youtubeId = extractYouTubeId(card.dataset.youtube);
        if (youtubeId) {
          var iframe = document.createElement("iframe");
          iframe.src = "https://www.youtube-nocookie.com/embed/" + youtubeId + "?autoplay=1&rel=0&modestbranding=1&mute=1";
          iframe.title = card.dataset.title || "Vídeo RR Engenharia";
          iframe.loading = "lazy";
          iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
          iframe.allowFullscreen = true;
          frame.classList.add("is-playing");
          frame.appendChild(iframe);
          return;
        }

        var mp4 = String(card.dataset.video || "").trim();
        if (!mp4) {
          showStatus("Vídeo em preparação. Em breve este conteúdo estará disponível.");
          return;
        }
        if ($("video", frame)) return;

        playBtn.disabled = true;
        var video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.preload = "auto";
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute("muted", "");
        video.src = mp4;
        video.setAttribute("aria-label", card.dataset.title || "Vídeo RR Engenharia");

        var failed = false;
        function fail() {
          if (failed) return;
          failed = true;
          if (video.parentNode) video.parentNode.removeChild(video);
          frame.classList.remove("is-playing");
          playBtn.disabled = false;
          showStatus("Vídeo em preparação. O arquivo de mídia ainda não foi adicionado.");
        }

        video.addEventListener("error", fail);
        video.addEventListener("loadeddata", function () {
          failed = true;
        });

        frame.classList.add("is-playing");
        frame.appendChild(video);
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function () {});
        }
      });
  }

  function initVideos() {
    $$(".video-card").forEach(setupVideoCard);
  }

  /* ---------------------------------------------------------
     Links de orçamento dos cards de serviço → WhatsApp com
     mensagem personalizada por serviço.
  --------------------------------------------------------- */
  function initServiceLinks() {
    $$("a[data-service]").forEach(function (link) {
      var service = link.dataset.serviceName || link.dataset.service || "";
      var message = service
        ? "Olá! Gostaria de solicitar um orçamento de " + service + " com a RR Engenharia."
        : "Olá! Gostaria de solicitar um orçamento com a RR Engenharia.";
      link.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
      link.target = "_blank";
      link.rel = "noopener";
    });
  }

  /* ---------------------------------------------------------
     Formulário de orçamento → WhatsApp
  --------------------------------------------------------- */
  function initForm() {
    var form = $("#quote-form");
    if (!form) return;

    var statusEl = $("#form-status");
    var phoneInput = $("#telefone");
    var chipsWrap = $("#servicos-chips");
    var servicesErrorEl = $("#err-servicos");

    var validators = {
      nome: function (value) {
        var t = value.trim();
        if (!t) return "Informe seu nome completo.";
        if (t.split(/\s+/).length < 2 || t.length < 5) return "Informe seu nome e sobrenome.";
        return "";
      },
      cidade: function (value) {
        var t = value.trim();
        if (!t) return "Informe sua cidade.";
        if (t.length < 2) return "Informe uma cidade válida.";
        return "";
      },
      telefone: function (value) {
        var digits = value.replace(/\D/g, "");
        if (!digits) return "Informe seu telefone/WhatsApp.";
        if (digits.length < 10 || digits.length > 11) return "Informe um telefone com DDD, ex.: (27) 99532-6191.";
        var ddd = Number(digits.slice(0, 2));
        if (ddd < 11 || ddd > 99) return "Informe um DDD válido.";
        return "";
      },
      email: function (value) {
        var t = value.trim();
        if (!t) return "Informe seu e-mail.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return "Informe um e-mail válido.";
        return "";
      },
      descricao: function (value) {
        var t = value.trim();
        if (!t) return "Descreva brevemente sua necessidade.";
        if (t.length < 10) return "Descreva com um pouco mais de detalhe (mínimo de 10 caracteres).";
        return "";
      }
    };

    function setFieldError(name, message) {
      var errorEl = document.getElementById("err-" + name);
      var input = form.elements[name];
      if (errorEl) errorEl.textContent = message;
      if (input && input.classList) {
        input.classList.toggle("is-invalid", Boolean(message));
        input.setAttribute("aria-invalid", message ? "true" : "false");
      }
    }

    function validateField(name) {
      var input = form.elements[name];
      if (!input || !validators[name]) return true;
      var message = validators[name](input.value);
      setFieldError(name, message);
      return !message;
    }

    function validateServices() {
      var checked = $$('input[name="servicos"]:checked', form);
      var message = checked.length ? "" : "Selecione pelo menos um serviço.";
      if (servicesErrorEl) servicesErrorEl.textContent = message;
      if (chipsWrap) chipsWrap.classList.toggle("is-invalid", Boolean(message));
      return !message;
    }

    function validateAll() {
      var fieldsOk = ["nome", "cidade", "telefone", "email", "descricao"].map(validateField);
      var servicesOk = validateServices();
      return fieldsOk.every(Boolean) && servicesOk;
    }

    function formatPhone(value) {
      var d = value.replace(/\D/g, "").slice(0, 11);
      if (!d) return "";
      if (d.length <= 2) return "(" + d;
      if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
      if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
      return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    }

    if (phoneInput) {
      phoneInput.addEventListener("input", function () {
        var raw = phoneInput.value;
        var caret = typeof phoneInput.selectionStart === "number" ? phoneInput.selectionStart : raw.length;
        var totalDigits = raw.replace(/\D/g, "").length;
        var digitsBefore = raw.slice(0, caret).replace(/\D/g, "").length;
        var formatted = formatPhone(raw);
        phoneInput.value = formatted;

        if (totalDigits === 0) {
          phoneInput.setSelectionRange(0, 0);
          return;
        }
        var pos = formatted.length;
        if (digitsBefore < totalDigits) {
          var count = 0;
          var i = 0;
          for (; i < formatted.length; i++) {
            if (/\d/.test(formatted.charAt(i))) count++;
            if (count >= digitsBefore) { i++; break; }
          }
          pos = Math.min(i, formatted.length);
        }
        phoneInput.setSelectionRange(pos, pos);
      });
      phoneInput.addEventListener("blur", function () { validateField("telefone"); });
    }

    ["nome", "cidade", "email", "descricao"].forEach(function (name) {
      var input = form.elements[name];
      if (!input) return;
      input.addEventListener("blur", function () { validateField(name); });
      input.addEventListener("input", function () {
        if (input.classList.contains("is-invalid")) validateField(name);
      });
    });

    $$('input[name="servicos"]', form).forEach(function (checkbox) {
      checkbox.addEventListener("change", function () {
        if (servicesErrorEl && servicesErrorEl.textContent) validateServices();
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      if (statusEl) {
        statusEl.textContent = "";
        statusEl.className = "form__status";
      }

      if (!validateAll()) {
        if (statusEl) {
          statusEl.textContent = "Verifique os campos destacados antes de enviar.";
          statusEl.className = "form__status is-error";
        }
        var target = form.querySelector("input.is-invalid, textarea.is-invalid");
        if (!target && servicesErrorEl && servicesErrorEl.textContent && chipsWrap) {
          target = $("input", chipsWrap);
        }
        if (target) target.focus();
        return;
      }

      var data = new FormData(form);
      var services = data.getAll("servicos");
      var lines = [
        "*Solicitação de orçamento — Site RR Engenharia*",
        "",
        "*Nome:* " + String(data.get("nome") || "").trim(),
        "*Condomínio/Empresa:* " + (String(data.get("condominio") || "").trim() || "Não informado"),
        "*Telefone/WhatsApp:* " + String(data.get("telefone") || "").trim(),
        "*E-mail:* " + String(data.get("email") || "").trim(),
        "*Cidade:* " + String(data.get("cidade") || "").trim(),
        "*Serviços:* " + services.join(", "),
        "*Descrição:* " + String(data.get("descricao") || "").trim()
      ];
      var url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));

      var opened = window.open(url, "_blank", "noopener");
      if (!opened) window.location.href = url;

      if (statusEl) {
        statusEl.textContent = "Solicitação preparada! Estamos abrindo o WhatsApp com sua mensagem preenchida. Se a janela não abrir, verifique o bloqueador de pop-ups.";
        statusEl.className = "form__status is-success";
      }
    });
  }

  /* ---------------------------------------------------------
     Mídia pública dinâmica (Vercel Blob via /api/media)
     - Se o painel administrativo já gerenciou as mídias, a galeria
       e os vídeos são montados a partir do armazenamento.
     - Caso contrário (ou em falha), o acervo local do HTML é mantido.
  --------------------------------------------------------- */
  var DEFAULT_VIDEO_META = {
    "video-01": { title: "Vídeo institucional", desc: "Registros em vídeo de serviços e da atuação da RR Engenharia." },
    "video-02": { title: "Demonstração de serviços", desc: "Detalhes de execução, acabamento e iluminação em serviços realizados." },
    "video-03": { title: "Projeto em destaque", desc: "Conheça de perto um dos projetos executados pela RR Engenharia." }
  };

  function normalizeMediaUrl(url) {
    return typeof url === "string" && (url.indexOf("https://") === 0 || url.indexOf("/") === 0) ? url : "";
  }

  function pad2(number) {
    return number < 10 ? "0" + number : String(number);
  }

  function renderPublicGallery(photos) {
    var grid = $("#galeria");
    if (!grid) return;
    if (!photos.length) {
      var empty = document.createElement("p");
      empty.className = "gallery__empty";
      empty.textContent = "Nenhuma fotografia publicada no momento.";
      grid.replaceChildren(empty);
      return;
    }

    var fragment = document.createDocumentFragment();
    var index = 0;
    photos.forEach(function (photo) {
      var url = normalizeMediaUrl(photo && photo.url);
      if (!url) return;
      index++;
      var caption = "Projeto " + pad2(index);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gallery__item reveal reveal--scale";
      btn.setAttribute("data-gallery", "");
      btn.setAttribute("data-caption", caption);
      btn.setAttribute("aria-label", "Ampliar fotografia: " + caption);

      var img = document.createElement("img");
      img.src = url;
      img.alt = caption + " — RR Engenharia";
      img.loading = "lazy";
      img.decoding = "async";
      if (Number(photo.width) > 0 && Number(photo.height) > 0) {
        img.width = Number(photo.width);
        img.height = Number(photo.height);
      }
      btn.appendChild(img);

      var overlay = document.createElement("span");
      overlay.className = "gallery__overlay";
      overlay.setAttribute("aria-hidden", "true");
      var tag = document.createElement("span");
      tag.className = "gallery__tag";
      tag.textContent = caption;
      var zoom = document.createElement("span");
      zoom.className = "gallery__zoom";
      zoom.innerHTML = '<svg class="icon"><use href="#i-zoom"></use></svg>';
      overlay.append(tag, zoom);
      btn.appendChild(overlay);
      fragment.appendChild(btn);
    });

    grid.replaceChildren(fragment);
    assignGalleryDelays(grid, 90);
    observeReveal($$(".reveal", grid));
  }

  function renderPublicVideos(videos) {
    var grid = $(".videos__grid");
    if (!grid) return;
    if (!videos.length) {
      var empty = document.createElement("p");
      empty.className = "videos__empty";
      empty.textContent = "Nenhum vídeo publicado no momento.";
      grid.replaceChildren(empty);
      return;
    }

    var revealCycle = ["reveal--left", "reveal--scale", "reveal--right"];
    var fragment = document.createDocumentFragment();
    var index = 0;

    videos.forEach(function (video) {
      var url = normalizeMediaUrl(video && video.url);
      if (!url) return;
      index++;
      var pad = pad2(index);
      var name = String(video.name || "");
      var keyMatch = name.match(/^(video-0[123])/i);
      var meta = keyMatch ? DEFAULT_VIDEO_META[keyMatch[1].toLowerCase()] : null;
      var title = meta ? meta.title : "Vídeo " + pad;
      var desc = meta ? meta.desc : "Registro em vídeo de serviços e projetos da RR Engenharia.";

      var card = document.createElement("article");
      card.className = "video-card reveal " + revealCycle[(index - 1) % revealCycle.length];
      card.dataset.title = title;
      card.dataset.video = url;
      card.dataset.youtube = "";

      var frame = document.createElement("div");
      frame.className = "video-card__frame";
      var posterUrl = normalizeMediaUrl(video.posterUrl);
      if (posterUrl) {
        var img = document.createElement("img");
        img.src = posterUrl;
        img.alt = title + " — RR Engenharia";
        img.loading = "lazy";
        img.decoding = "async";
        frame.appendChild(img);
      } else {
        var fallback = document.createElement("div");
        fallback.className = "video-card__poster-fallback";
        frame.appendChild(fallback);
      }

      var play = document.createElement("button");
      play.type = "button";
      play.className = "video-card__play";
      play.setAttribute("aria-label", "Reproduzir vídeo " + pad + " — " + title);
      play.innerHTML = '<svg class="icon icon--fill" aria-hidden="true"><use href="#i-play"></use></svg>';

      var status = document.createElement("p");
      status.className = "video-card__status";
      status.setAttribute("role", "status");
      status.hidden = true;

      frame.append(play, status);

      var metaWrap = document.createElement("div");
      metaWrap.className = "video-card__meta";
      var tag = document.createElement("span");
      tag.className = "video-card__tag";
      tag.textContent = "Vídeo " + pad;
      var heading = document.createElement("h3");
      heading.textContent = title;
      var paragraph = document.createElement("p");
      paragraph.textContent = desc;
      metaWrap.append(tag, heading, paragraph);

      card.append(frame, metaWrap);
      fragment.appendChild(card);
    });

    grid.replaceChildren(fragment);
    var cards = $$(".video-card", grid);
    cards.forEach(function (card, i) {
      card.style.setProperty("--delay", (i * 150) + "ms");
      setupVideoCard(card);
    });
    observeReveal(cards);
  }

  function initPublicMedia() {
    if (location.protocol !== "http:" && location.protocol !== "https:") return;
    if (typeof fetch !== "function") return;
    fetch("/api/media?ts=" + Date.now(), {
      cache: "no-store",
      headers: { Accept: "application/json" }
    })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        if (!data || !data.configured || !data.managed) return;
        if (Array.isArray(data.photos)) renderPublicGallery(data.photos);
        if (Array.isArray(data.videos)) renderPublicVideos(data.videos);
      })
      .catch(function () { /* mantém o acervo local */ });
  }

  /* ---------------------------------------------------------
     Inicialização
  --------------------------------------------------------- */
  initYear();
  initScrollEffects();
  initHeader();
  initStagger();
  initReveal();
  initTypewriters();
  initActiveNav();
  initMediaSwap();
  initGallery();
  initVideos();
  initServiceLinks();
  initForm();
  initPublicMedia();
})();
