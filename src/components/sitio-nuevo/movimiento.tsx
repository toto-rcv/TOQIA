"use client";

import { useEffect } from "react";

/**
 * Las animaciones de scroll de Inicio y Club, con las mismas curvas que Motion
 * (ease [0.16, 1, 0.3, 1]): revelados escalonados, titular por líneas, sellos y
 * estrellas que se completan, números que cuentan, barra de progreso, cabecera
 * que se compacta, método ligado al scroll, parallax e inclinación 3D.
 *
 * Trabaja sobre el HTML que ya vino renderizado del servidor y solo toca
 * clases, atributos `data-m` y variables CSS: no cambia el árbol de React.
 * Sin JavaScript (o con "reducir movimiento") todo se ve igual, pero quieto.
 */
export function Movimiento() {
  useEffect(() => iniciar(), []);
  return null;
}

function iniciar(): () => void {
  const doc = document;
  const win = window;
  const limpiar: Array<() => void> = [];
  const on = (t: Window | Document | Element, ev: string, fn: (e: any) => void, opts?: AddEventListenerOptions) => {
    t.addEventListener(ev, fn, opts);
    limpiar.push(() => t.removeEventListener(ev, fn, opts));
  };
  const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = doc) => Array.from(root.querySelectorAll<T>(sel as any)) as unknown as T[];
  const reduce = win.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  doc.documentElement.classList.add("m-listo");

  /* 1. Qué se anima */
  const heroCopy = doc.querySelector(".hybrid-copy") ?? doc.querySelector("#inicio .r-fixed");
  const heroSec = heroCopy?.closest("section") ?? null;
  heroSec?.classList.add("m-hero");
  const marcar = (sel: string, v: string) =>
    $$(sel).forEach((el) => {
      if (!el.hasAttribute("data-m") && !el.closest(".m-hero")) el.setAttribute("data-m", v);
    });
  marcar(".rv", "up");
  marcar(".service-lead > *, .v6-points > div, .service-foot, .v4-mini > div, #por-que h2, #por-que > div > p", "up");
  marcar("#planes .r-fixed, #tus-reglas .r-fixed", "scale");
  marcar("#contacto form", "right");
  $$("#funcionamiento .rv").forEach((el) => {
    const telefono = el.querySelector('[style*="border-radius: 44px"]') || el.querySelector('[style*="max-width: 480px"]');
    if (telefono) el.setAttribute("data-m", el.previousElementSibling ? "right" : "left");
  });

  /* 2. Escalonado entre hermanos */
  $$("[data-m]").forEach((el) => {
    const p = el.parentElement;
    if (!p) return;
    const hermanos = Array.from(p.children).filter((c) => c.hasAttribute("data-m"));
    const i = hermanos.indexOf(el);
    if (hermanos.length > 1 && i > 0) el.style.setProperty("--m-delay", Math.min(i * 0.08, 0.48) + "s");
  });

  /* 3. Detalles */
  const timers: number[] = [];
  limpiar.push(() => timers.forEach((t) => clearTimeout(t)));
  const estrellas = (el: HTMLElement) => el.classList.add("m-in");
  const sellos = (el: HTMLElement) => {
    if (el.dataset.mHecho) return;
    el.dataset.mHecho = "1";
    const hechos = $$("span.done", el);
    hechos.forEach((s) => s.classList.remove("done"));
    hechos.forEach((s, i) =>
      timers.push(
        win.setTimeout(() => {
          s.classList.add("done", "m-pop");
          timers.push(win.setTimeout(() => s.classList.remove("m-pop"), 260));
        }, 220 + i * 230)
      )
    );
  };
  const contar = (el: HTMLElement) => {
    if (el.dataset.mHecho) return;
    el.dataset.mHecho = "1";
    const fin = parseFloat(el.dataset.count ?? "0");
    const suf = el.dataset.suffix ?? "";
    const t0 = performance.now();
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 4))) + suf;
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const detalles = (root: HTMLElement) => {
    $$(".hybrid-stars", root).forEach(estrellas);
    $$(".hybrid-stamps", root).forEach(sellos);
    $$("[data-count]", root).forEach(contar);
  };

  if (reduce || !("IntersectionObserver" in win)) {
    $$("[data-m], .m-split, .pg-line, .gbar, .hybrid-stars").forEach((el) => el.classList.add("m-in"));
  } else {
    /* 4. Entrada del hero */
    if (heroSec) {
      const items = $$(".hybrid-copy > *:not(h1), #inicio .r-fixed > *:not(h1)", heroSec);
      items.forEach((el, i) => { el.setAttribute("data-m", "up"); el.style.setProperty("--m-delay", 0.35 + i * 0.07 + "s"); });
      const tiles = $$(".hybrid-tile", heroSec);
      tiles.forEach((el, i) => { el.setAttribute("data-m", "scale"); el.style.setProperty("--m-delay", 0.25 + i * 0.1 + "s"); });
      const vis = $$("#inicio > div > .r-hide, #inicio .r-show", heroSec);
      vis.forEach((el) => { el.setAttribute("data-m", "scale"); el.style.setProperty("--m-delay", ".35s"); });
      requestAnimationFrame(() => requestAnimationFrame(() => {
        $$("h1.m-split", heroSec).forEach((h) => h.classList.add("m-in"));
        [...items, ...tiles, ...vis].forEach((el) => el.classList.add("m-in"));
        timers.push(win.setTimeout(() => detalles(heroSec as HTMLElement), 900));
      }));
    }
    const io = new IntersectionObserver(
      (entradas) =>
        entradas.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target as HTMLElement;
          el.classList.add("m-in");
          io.unobserve(el);
          detalles(el);
          if (el.matches("[data-count]")) contar(el);
        }),
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
    );
    $$("[data-m]:not(.m-in), .pg-line, [data-count]").forEach((el) => {
      if (!el.closest(".m-hero") || el.matches("[data-count]")) io.observe(el);
    });
    $$(".gbar").forEach((b, i) => b.style.setProperty("--m-delay", (i % 7) * 0.08 + "s"));
    limpiar.push(() => io.disconnect());
  }

  /* 5. Barra de progreso, cabecera, enlace activo, método y parallax */
  const barra = doc.createElement("div");
  barra.className = "m-progress";
  barra.setAttribute("aria-hidden", "true");
  doc.body.appendChild(barra);
  limpiar.push(() => barra.remove());
  const header = doc.querySelector("header");
  const enlaces = $$<HTMLAnchorElement>("header .tq-links a[href^='#']").filter((a) => doc.getElementById(a.hash.slice(1)));
  const metodo = doc.querySelector<HTMLElement>("#acompanamiento");
  const metodoLinea = metodo?.querySelector<HTMLElement>(".pg-line") ?? null;
  const pasos = metodo ? $$(".v5-method > div", metodo) : [];
  if (metodoLinea) { metodoLinea.classList.add("m-method-line"); metodoLinea.classList.remove("pg-line"); }
  const parallax = $$(".hybrid-mosaic, #inicio .r-hide > div");
  let pendiente = false;
  const alScroll = () => {
    pendiente = false;
    const y = win.scrollY;
    const alto = doc.documentElement.scrollHeight - win.innerHeight;
    barra.style.transform = `scaleX(${alto > 0 ? y / alto : 0})`;
    header?.classList.toggle("is-scrolled", y > 10);
    let actual: string | null = null;
    enlaces.forEach((a) => {
      const s = doc.getElementById(a.hash.slice(1));
      if (s && s.getBoundingClientRect().top < win.innerHeight * 0.35) actual = a.hash;
    });
    enlaces.forEach((a) => a.classList.toggle("is-active", a.hash === actual));
    if (metodo && !reduce) {
      const r = metodo.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (win.innerHeight * 0.85 - r.top) / (r.height * 0.75)));
      metodoLinea?.style.setProperty("--m-p", p.toFixed(3));
      pasos.forEach((d, i) => d.classList.toggle("m-on", p >= (i + 0.5) / pasos.length));
    } else pasos.forEach((d) => d.classList.add("m-on"));
    if (!reduce && win.innerWidth > 860)
      parallax.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < win.innerHeight) el.style.translate = `0 ${(-(r.top - win.innerHeight / 2) * 0.04).toFixed(1)}px`;
      });
  };
  on(win, "scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(alScroll); } }, { passive: true });
  on(win, "resize", alScroll);
  alScroll();

  /* 6. Inclinación 3D con el ratón (escritorio) */
  if (!reduce && win.matchMedia("(hover: hover)").matches) {
    $$(".hybrid-main, #inicio .r-hide").forEach((zona) => {
      const obj = (zona.matches(".hybrid-main") ? zona : zona.firstElementChild) as HTMLElement | null;
      if (!obj) return;
      const base = obj.style.transform || "";
      obj.classList.add("m-tilt");
      on(zona, "mousemove", (e: MouseEvent) => {
        const r = zona.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        obj.style.transform = `${base ? base + " " : "perspective(1200px) "}rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
      });
      on(zona, "mouseleave", () => { obj.style.transform = base; });
      limpiar.push(() => { obj.style.transform = base; });
    });
  }

  /* 7. Preguntas con apertura suave */
  if (!reduce)
    $$<HTMLDetailsElement>("details:not(.r-menu):not([data-cerrable])").forEach((d) => {
      const s = d.querySelector("summary");
      if (!s) return;
      on(s, "click", (e: Event) => {
        e.preventDefault();
        const cuerpo = s.nextElementSibling as HTMLElement | null;
        if (!cuerpo) { d.open = !d.open; return; }
        if (d.open) {
          const h = cuerpo.offsetHeight;
          cuerpo.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 280, easing: "cubic-bezier(.16,1,.3,1)" }).onfinish = () => { d.open = false; };
        } else {
          d.open = true;
          const h = cuerpo.offsetHeight;
          cuerpo.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
        }
      });
    });

  /* 8. Menú móvil e idiomas: se cierran al elegir, al tocar fuera o con Esc */
  $$<HTMLDetailsElement>("details.r-menu, details[data-cerrable]").forEach((m) => {
    $$("a", m).forEach((a) => on(a, "click", () => { m.open = false; }));
    on(doc, "click", (e: Event) => { if (m.open && !m.contains(e.target as Node)) m.open = false; });
    on(doc, "keydown", (e: KeyboardEvent) => { if (e.key === "Escape") m.open = false; });
  });

  /* 9. Traspaso entre Inicio y Club (y entre idiomas). Donde el navegador
     tiene transiciones entre documentos lo hace el CSS (@view-transition);
     acá solo va el telón de respaldo para los que no (Firefox). */
  const conTransicionNativa = "onpagereveal" in (win as object);
  if (!reduce && !conTransicionNativa) {
    const PAGINA = /^\/(es|en|it|fr|de|nl|ru)(\/club)?\/?$/;
    on(doc, "click", (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !PAGINA.test(url.pathname)) return;
      if (url.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "")) return;
      e.preventDefault();
      const telon = doc.createElement("div");
      telon.className = "tq-telon-sale";
      doc.body.appendChild(telon);
      try { sessionStorage.setItem("tq-telon", "1"); } catch {}
      win.setTimeout(() => { location.href = url.href; }, 480);
    });
    // Al volver con "atrás", el navegador puede restaurar la página tal
    // como quedó: con el telón puesto. Se quita.
    on(win, "pageshow", () => $$(".tq-telon-sale").forEach((t) => t.remove()));
  }

  return () => limpiar.forEach((f) => f());
}
