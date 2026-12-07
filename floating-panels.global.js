/*!
 * floating-panels: a 3D hero background of app screens floating in a soft, foggy space, with a
 * dotted floor, gentle bobbing, pointer parallax and a slow pull-back as you scroll.
 * MIT licence. Needs three.js (you pass it in, so any recent version works).
 * https://snw.com.au/demos/floating-panels
 *
 * How it works: nine rounded panels sit at hand-placed spots in a three.js scene with
 * exponential fog, so the far ones melt into the background. Panels can show your screenshots
 * (image URLs or canvases, with optional light/dark versions); the rest show simple UI bars. A
 * dot-grid floor is drawn by one small shader, fading out with distance. Each frame the panels
 * bob on their own slow sine waves, the camera drifts a little, leans toward the pointer and
 * eases back as the page scrolls. Switching theme fades every colour over 0.4 s.
 */
// Generated from floating-panels.js by build.mjs. Do not edit. Exposes window.FloatingPanels.
(function () {

  // Hand-placed layout: position on desktop and on phones, size, tilt (degrees) and bob timing.
  // `screen: true` panels show a screenshot (in order); the others show simple UI bars.
  const PANELS = [
    { pos: [1.55, 0.2, -2.4], mobile: [0.42, 0.55, -3.2], size: [0.92, 1.98], rot: [-4, -11, 2], period: 7.4, phase: 0.2, amp: 0.065, screen: true, onMobile: true },
    { pos: [3.05, 0.45, -3.3], mobile: [-0.55, -0.35, -3.8], size: [0.9, 1.94], rot: [3, -12, -3], period: 8.8, phase: 1.5, amp: 0.07, screen: true, onMobile: true },
    { pos: [2.5, -0.95, -2.85], mobile: [0.3, -0.95, -3.5], size: [1.65, 1.04], rot: [-6, -9, 1.5], period: 9.6, phase: 2.7, amp: 0.055, screen: true, onMobile: true },
    { pos: [4.25, -0.15, -4.3], mobile: [-0.45, 0.95, -4.5], size: [0.88, 1.9], rot: [4, -12, 2], period: 6.8, phase: 3.9, amp: 0.075, screen: true, onMobile: true },
    { pos: [0.68, 1.18, -3.9], mobile: [0.65, -0.1, -4.8], size: [1.22, 0.78], rot: [5, -6, -2], period: 10.4, phase: 0.9, amp: 0.05, onMobile: true },
    { pos: [1.15, -1.25, -4.6], mobile: [0, 0, -6], size: [1.1, 0.72], rot: [-5, -8, 3], period: 8.1, phase: 2.1, amp: 0.06 },
    { pos: [3.65, 1.48, -5.4], mobile: [0, 0, -6], size: [1.45, 0.92], rot: [6, -10, -2], period: 10.9, phase: 4.4, amp: 0.065 },
    { pos: [5.1, 0.85, -6.4], mobile: [0, 0, -7], size: [0.95, 1.85], rot: [-3, -11, 2], period: 9.2, phase: 5.1, amp: 0.07 },
    { pos: [2.25, 0.55, -7.2], mobile: [0, 0, -7.5], size: [1.75, 1.08], rot: [3, -7, -1], period: 11.0, phase: 1.8, amp: 0.055 },
  ];

  const PALETTES = {
    light: { bg: '#fafaf9', panel: '#ffffff', line: '#d6d3d1', ambient: 1.45, dir: 1.05, emissive: 0.04, shadow: 0.12 },
    dark: { bg: '#0b0b0c', panel: '#17171a', line: '#2a2a2e', ambient: 0.55, dir: 0.45, emissive: 0.35, shadow: 0 },
  };

  const DEFAULTS = {
    /**
     * Screenshots for the screen panels, in order: URL, canvas/image, or { light, dark }.
     * @type {Array<string | HTMLCanvasElement | HTMLImageElement | { light?: any, dark?: any }>}
     */
    screens: [],
    /** 'light', 'dark' or 'auto' (follows the system setting). @type {'light' | 'dark' | 'auto'} */
    theme: 'auto',
    /** Accent colour for the centrepiece and its glow. */
    accent: '#ff4b26',
    /** Colour overrides per theme, e.g. { dark: { bg: '#000' } }. @type {{ light?: object, dark?: object }} */
    palettes: {},
    /** true = a spinning accent cube; false = nothing; or pass your own THREE.Object3D. @type {boolean | object} */
    centerpiece: true,
    /** Lean toward the pointer. */
    pointer: true,
    /** Pull back as the page scrolls (over one viewport height). */
    scroll: true,
    /** Viewport width (CSS px) below which the phone layout is used. */
    mobileBelow: 768,
    /** Max device pixel ratio to render at. */
    maxDpr: 1.75,
  };

  /**
   * Start the scene on a canvas (sized by your CSS). Returns a controller, or null without WebGL.
   * @param {typeof import('three')} THREE  the three.js module, e.g. import * as THREE from 'three'
   * @param {HTMLCanvasElement} canvas
   * @param {Partial<typeof DEFAULTS>} [options]
   */
  function floatingPanels(THREE, canvas, options = {}) {
    const o = { ...DEFAULTS, ...options };
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    } catch {
      return null;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const dark = matchMedia('(prefers-color-scheme: dark)');
    const resolveTheme = () => (o.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : o.theme);
    const palette = (theme) => {
      const p = { ...PALETTES[theme], ...(o.palettes[theme] || {}) };
      return { ...p, bg: new THREE.Color(p.bg), panel: new THREE.Color(p.panel), line: new THREE.Color(p.line) };
    };
    let theme = resolveTheme();
    let mobile = innerWidth < o.mobileBelow;
    const pal = palette(theme);
    const disposables = [];
    const keep = (...d) => (disposables.push(...d), d[0]);

    const scene = new THREE.Scene();
    scene.background = pal.bg.clone();
    scene.fog = new THREE.FogExp2(pal.bg.getHex(), 0.095);
    const camera = new THREE.PerspectiveCamera(mobile ? 50 : 42, 16 / 10, 0.1, 32);
    camera.position.set(0, 0.15, 2.8);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd6d3d1, pal.ambient);
    const dir = new THREE.DirectionalLight(0xffffff, pal.dir);
    dir.position.set(3.5, 6, 4.5);
    scene.add(hemi, dir);

    // Centrepiece: an accent cube with a glow, your own object, or nothing.
    const accent = new THREE.Color(o.accent);
    let center = null;
    if (o.centerpiece === true) {
      const geo = keep(roundedSlab(THREE, 0.3, 0.3, 0.3, 0.05));
      const mat = keep(new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4, emissive: accent, emissiveIntensity: 0.25 }));
      center = new THREE.Mesh(geo, mat);
    } else if (o.centerpiece && o.centerpiece.isObject3D) {
      center = o.centerpiece;
    }
    const glow = new THREE.PointLight(accent, 1.35, 4.2, 1.6);
    if (center) scene.add(center, glow);

    // Dot-grid floor that fades with distance into the fog.
    const gridGeo = keep(new THREE.PlaneGeometry(36, 36));
    const gridMat = keep(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uLine: { value: pal.line.clone() }, uBg: { value: pal.bg.clone() } },
        vertexShader: `varying vec3 vW;
          void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 uLine; uniform vec3 uBg; varying vec3 vW;
          void main() {
            float d = length(fract(vW.xz * 2.6) - 0.5);
            float a = (1.0 - smoothstep(0.055, 0.095, d)) * (1.0 - smoothstep(2.5, 13.5, length(vW.xz - vec2(1.5, -2.5)))) * 0.72;
            if (a < 0.01) discard;
            gl_FragColor = vec4(mix(uBg, uLine, 0.95), a);
          }`,
      }),
    );
    const grid = new THREE.Mesh(gridGeo, gridMat);
    grid.rotation.x = -Math.PI / 2;
    grid.position.set(1.5, -2.05, -4);
    scene.add(grid);

    // Soft contact shadow under each panel (light theme).
    const shadowTex = keep(shadowTexture(THREE));
    const shadowGeo = keep(new THREE.PlaneGeometry(1, 1));

    // Panels.
    const panels = [];
    let screenIndex = 0;
    for (const spec of PANELS) {
      const [w, h] = spec.size;
      const group = new THREE.Group();
      const slabMat = keep(new THREE.MeshLambertMaterial({ color: pal.panel.clone(), transparent: true }));
      group.add(new THREE.Mesh(keep(roundedSlab(THREE, w, h, 0.04, 0.065)), slabMat));
      const edgeMat = keep(new THREE.LineBasicMaterial({ color: pal.line.clone(), transparent: true }));
      const edge = new THREE.Line(keep(roundedOutline(THREE, w - 0.01, h - 0.01, 0.06)), edgeMat);
      edge.position.z = 0.022;
      group.add(edge);

      let screenMat = null;
      let screen = null;
      const bars = [];
      if (spec.screen && o.screens[screenIndex]) {
        screen = o.screens[screenIndex++];
        screenMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
        const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w - 0.09, h - 0.11)), screenMat);
        m.position.z = 0.0215;
        group.add(m);
      } else {
        [w * 0.42, w * 0.68, w * 0.54].forEach((lw, i) => {
          const mat = keep(new THREE.MeshBasicMaterial({ color: pal.line.clone(), transparent: true }));
          const bar = new THREE.Mesh(keep(new THREE.PlaneGeometry(lw, 0.026)), mat);
          bar.position.set(-(w * 0.76 - lw) / 2, h * 0.24 - i * 0.14, 0.022);
          group.add(bar);
          bars.push(mat);
        });
      }
      group.rotation.set(...spec.rot.map(THREE.MathUtils.degToRad));
      scene.add(group);

      const shadowMat = keep(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.set(w * 1.45, 0.85, 1);
      scene.add(shadow);
      panels.push({ spec, group, slabMat, edgeMat, screenMat, screen, bars, shadow, shadowMat });
    }

    // Screenshot textures, per theme, loaded on demand.
    const loader = new THREE.TextureLoader();
    const cache = new Map();
    const texture = (src) => {
      if (!src) return Promise.resolve(null);
      if (cache.has(src)) return cache.get(src);
      const p =
        typeof src === 'string'
          ? new Promise((res) => loader.load(src, res, undefined, () => res(null)))
          : Promise.resolve(new THREE.CanvasTexture(src));
      const done = p.then((t) => {
        if (t) {
          t.colorSpace = THREE.SRGBColorSpace;
          t.minFilter = THREE.LinearFilter;
          t.generateMipmaps = false;
          keep(t);
        }
        return t;
      });
      cache.set(src, done);
      return done;
    };
    const pickSrc = (s, th) => (s && typeof s === 'object' && ('light' in s || 'dark' in s) ? s[th] || s.light : s);
    const applyScreens = (th) =>
      Promise.all(
        panels.map(async (p) => {
          if (!p.screenMat) return;
          const t = await texture(pickSrc(p.screen, th));
          if (t && th === theme) {
            p.screenMat.map = t;
            p.screenMat.needsUpdate = true;
          }
        }),
      );
    const ready = applyScreens(theme);

    // Theme colours and their 0.4 s fade.
    const from = {};
    const to = {};
    let fade = 1;
    const snapshot = (p) => ({ bg: p.bg.clone(), panel: p.panel.clone(), line: p.line.clone(), ambient: p.ambient, dir: p.dir, emissive: p.emissive, shadow: p.shadow });
    Object.assign(from, snapshot(pal));
    Object.assign(to, snapshot(pal));
    const lerp = THREE.MathUtils.lerp;
    function applyColors(t) {
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const bg = from.bg.clone().lerp(to.bg, e);
      const panel = from.panel.clone().lerp(to.panel, e);
      const line = from.line.clone().lerp(to.line, e);
      const em = lerp(from.emissive, to.emissive, e);
      const sh = lerp(from.shadow, to.shadow, e);
      scene.background = bg;
      scene.fog.color.copy(bg);
      gridMat.uniforms.uBg.value.copy(bg);
      gridMat.uniforms.uLine.value.copy(line);
      hemi.intensity = lerp(from.ambient, to.ambient, e);
      dir.intensity = lerp(from.dir, to.dir, e);
      for (const p of panels) {
        p.slabMat.color.copy(panel);
        p.edgeMat.color.copy(line);
        for (const b of p.bars) b.color.copy(line);
        if (p.screenMat) p.screenMat.color.setScalar(Math.min(1, 0.94 + em * 0.16));
        p.shadowMat.opacity = mobile ? 0 : sh;
      }
    }
    function setTheme(next, instant = false) {
      theme = next;
      const target = snapshot(palette(next));
      Object.assign(from, instant ? target : { ...snapshot({ ...to, bg: scene.background, panel: panels[0].slabMat.color, line: panels[0].edgeMat.color }), ambient: hemi.intensity, dir: dir.intensity, shadow: panels[0].shadowMat.opacity });
      Object.assign(to, target);
      fade = instant ? 1 : 0;
      applyColors(fade);
      void applyScreens(next);
    }
    const onScheme = () => o.theme === 'auto' && setTheme(resolveTheme());
    dark.addEventListener('change', onScheme);

    // Layout: desktop or phone positions, opacity and which panels show.
    function layout() {
      mobile = innerWidth < o.mobileBelow;
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, o.maxDpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
      camera.aspect = Math.max(0.5, r.width / Math.max(1, r.height));
      camera.fov = mobile ? 50 : 42;
      camera.updateProjectionMatrix();
      for (const p of panels) {
        p.group.visible = !mobile || !!p.spec.onMobile;
        p.shadow.visible = !mobile;
        p.slabMat.opacity = mobile ? 0.35 : 1;
        p.edgeMat.opacity = mobile ? 0.35 : 0.9;
        if (p.screenMat) p.screenMat.opacity = mobile ? 0.35 : 1;
        p.bars.forEach((b, i) => (b.opacity = mobile ? 0.22 : i === 0 ? 0.85 : 0.5));
      }
      applyColors(fade);
    }
    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    layout();

    // Input.
    const target = new THREE.Vector2();
    const smooth = new THREE.Vector2();
    let scroll = 0;
    const onPointer = (e) => {
      if (!o.pointer) return;
      target.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    };
    const onScroll = () => {
      scroll = o.scroll ? THREE.MathUtils.clamp(scrollY / Math.max(1, innerHeight), 0, 1) : 0;
    };
    addEventListener('pointermove', onPointer, { passive: true });
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Loop, paused off screen or in a hidden tab.
    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(canvas);
    const onVis = () => start();
    document.addEventListener('visibilitychange', onVis);
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let stopped = false;
    function frame(now) {
      raf = 0;
      if (stopped || !visible || document.hidden) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      if (fade < 1) {
        fade = Math.min(1, fade + dt / 0.4);
        applyColors(fade);
      }
      smooth.lerp(target, 1 - Math.exp(-4.5 * dt));
      camera.position.set(Math.sin(elapsed * 0.32) * 0.08, 0.15 + Math.cos(elapsed * 0.23) * 0.05, 2.8 + scroll * 1.5);
      camera.rotation.y = -smooth.x * THREE.MathUtils.degToRad(3);
      camera.rotation.x = smooth.y * THREE.MathUtils.degToRad(2);
      for (const p of panels) {
        const base = mobile ? p.spec.mobile : p.spec.pos;
        const a = (elapsed * Math.PI * 2) / p.spec.period + p.spec.phase;
        const sway = Math.cos(a * 0.7) * p.spec.amp * 0.45;
        p.group.position.set(base[0] + sway, base[1] + Math.sin(a) * p.spec.amp, base[2]);
        p.group.rotation.z = THREE.MathUtils.degToRad(p.spec.rot[2]) + Math.sin(a * 0.85) * 0.022;
        p.shadow.position.set(base[0] + sway, -2.03, base[2]);
      }
      if (center) {
        center.position.set((mobile ? 0.15 : 1.95) + smooth.x * 0.16, (mobile ? 0.25 : 0.32) + Math.sin(elapsed * 0.9) * 0.05 + smooth.y * 0.1, -1.95);
        center.rotation.x = Math.sin(elapsed * 0.38) * 0.35;
        center.rotation.y = elapsed * 0.52;
        glow.position.copy(center.position);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (!raf && !stopped && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }
    start();

    return {
      /** Resolves once the first screenshots are loaded. */
      ready,
      /** 'light' or 'dark' (fades over 0.4 s), or 'auto' to follow the system again. */
      setTheme(next, instant = false) {
        o.theme = next;
        setTheme(resolveTheme(), instant);
      },
      /** The three.js scene and camera, if you want to add your own objects. */
      scene,
      camera,
      /** Stop and free everything. */
      destroy() {
        stopped = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        dark.removeEventListener('change', onScheme);
        document.removeEventListener('visibilitychange', onVis);
        removeEventListener('pointermove', onPointer);
        removeEventListener('scroll', onScroll);
        for (const d of disposables) d.dispose();
        renderer.dispose();
      },
    };
  }

  /** Thin box with rounded corners (extruded rounded rectangle), centred on the origin. */
  function roundedSlab(THREE, w, h, depth, r) {
    const shape = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    const bevel = Math.min(0.01, depth / 4);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    g.center();
    return g;
  }

  /** Rounded-rectangle outline as a line loop. */
  function roundedOutline(THREE, w, h, r, seg = 4) {
    const hw = w / 2;
    const hh = h / 2;
    r = Math.min(r, hw, hh);
    const pts = [];
    const corners = [
      [hw - r, hh - r, 0],
      [-hw + r, hh - r, Math.PI / 2],
      [-hw + r, -hh + r, Math.PI],
      [hw - r, -hh + r, (3 * Math.PI) / 2],
    ];
    for (const [cx, cy, start] of corners) {
      for (let i = 0; i <= seg; i++) {
        const a = start + (i / seg) * (Math.PI / 2);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0));
      }
    }
    pts.push(pts[0].clone());
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  /** Soft round shadow texture. */
  function shadowTexture(THREE) {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(11, 11, 12, 0.85)');
    g.addColorStop(0.55, 'rgba(11, 11, 12, 0.25)');
    g.addColorStop(1, 'rgba(11, 11, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }


  window.FloatingPanels = { floatingPanels };
})();
