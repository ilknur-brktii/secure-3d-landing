import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Color } from "three";
import { createScene, FINISHES } from "./scene.js";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

// Where the ring sits for each section (x is scaled down on narrow screens).
const STEPS = [
  { x: 1.3, y: 0.0, rx: 1.15, ry: 0.4, rz: -0.35, scale: 1.0, glow: 1.6 },   // hero
  { x: -1.25, y: 0.1, rx: 0.3, ry: -0.6, rz: 0.2, scale: 1.05, glow: 1.6 },  // sleep
  { x: 1.25, y: 0.0, rx: 1.45, ry: 2.4, rz: 0.0, scale: 1.25, glow: 3.2 },   // heart: show the sensors
  { x: -1.3, y: 0.0, rx: 0.9, ry: 3.6, rz: -0.25, scale: 1.05, glow: 1.6 },  // finishes
  { x: 0.0, y: -1.3, rx: 0.12, ry: 4.4, rz: 0.0, scale: 0.6, glow: 1.2 },   // specs: lying below the grid
  { x: 0.0, y: 0.02, rx: 1.57, ry: 6.6, rz: 0.0, scale: 1.42, glow: 2.0 },   // order: face-on, framing the text
];

function setupScroll(view) {
  const tl = gsap.timeline({ defaults: { ease: "power2.inOut", duration: 1 } });
  STEPS.slice(1).forEach((step) => tl.to(view.state, step));
  ScrollTrigger.create({
    trigger: "main",
    start: "top top",
    end: "bottom bottom",
    scrub: reducedMotion ? true : 1.2,
    animation: tl,
  });
}

function setupFinishes(view) {
  const buttons = document.querySelectorAll(".swatch");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const finish = FINISHES[btn.dataset.finish];
      if (!finish) return;
      buttons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-checked", String(on));
      });
      const target = new Color(finish.color);
      const duration = reducedMotion ? 0 : 0.8;
      gsap.to(view.material.color, { r: target.r, g: target.g, b: target.b, duration, ease: "power2.out" });
      gsap.to(view.material, { roughness: finish.roughness, metalness: finish.metalness, duration });
    });
  });
}

function revealText() {
  if (reducedMotion) return;
  document.querySelectorAll(".panel").forEach((panel) => {
    gsap.from(panel.children, {
      opacity: 0,
      y: 28,
      duration: 0.9,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: panel, start: "top 70%" },
    });
  });
}

function start() {
  revealText();
  if (!webglAvailable()) {
    document.documentElement.classList.add("no-webgl");
    return;
  }
  try {
    const view = createScene(document.getElementById("scene"), { reducedMotion });
    setupScroll(view);
    setupFinishes(view);
  } catch (err) {
    console.error("3D view failed, showing the static image instead.", err);
    document.documentElement.classList.add("no-webgl");
  }
}

start();
