const instances = new Map();
let threeModulePromise;
let webgl2Unavailable = false;

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let THREERef;

function motionIsReduced() {
  return reducedMotionQuery.matches || document.documentElement.classList.contains("reduce-motion");
}

function qualitySettings() {
  const memory = Number(navigator.deviceMemory || 8);
  const cores = Number(navigator.hardwareConcurrency || 8);
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const smallScreen = window.matchMedia("(max-width: 680px)").matches;
  const low = saveData || memory <= 4 || cores <= 4 || smallScreen;
  return { low, pixelRatio: Math.min(window.devicePixelRatio || 1, low ? 1 : 1.35) };
}

function loadThree() {
  if (!threeModulePromise) {
    threeModulePromise = import("../../assets/vendor/three.module.js");
  }
  return threeModulePromise;
}

function readSkillNodes() {
  return [...document.querySelectorAll("[data-skill-index]")].map((element) => ({
    index: Number(element.dataset.skillIndex),
    element,
    state: element.dataset.skillState || "",
    name: element.querySelector(".sp-map-copy strong")?.textContent.trim() || element.textContent.trim(),
    stage: (element.querySelector(".sp-map-copy small")?.textContent.trim() || "").split(" · ")[0],
  }));
}

function readPalette(host) {
  const styles = getComputedStyle(host);
  const token = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  const rootStyles = getComputedStyle(document.documentElement);
  return {
    brand: rootStyles.getPropertyValue("--brand").trim() || "#3846d6",
    accent: rootStyles.getPropertyValue("--accent").trim() || "#0FA595",
    success: rootStyles.getPropertyValue("--success").trim() || "#39756b",
    node: document.documentElement.dataset.theme === "dark" ? "#8293a1" : token("--line", "#b8c4ce"),
  };
}

function mount(host) {
  if (instances.has(host)) return;
  const canvas = host.querySelector("canvas");
  if (!canvas) return;
  if (webgl2Unavailable || typeof window.WebGL2RenderingContext === "undefined") {
    webgl2Unavailable = true;
    host.classList.add("is-fallback");
    return;
  }

  const mode = host.dataset.spThree;
  const isPath = mode === "path";
  let renderer;
  let observer;
  let loadObserver;
  let resizeObserver;
  let animationRunning = false;
  let visible = false;
  let disposed = false;
  let frameTime = 0;
  let slowFrames = 0;
  let dragging = null;
  let activeIndex = -1;
  let camera;
  let scene;
  let root;
  let nodeMeshes = [];
  let stageMeshes = [];
  let currentRings = [];
  let restoreSelection;
  let resize;
  let render;
  let tick;

  const instance = { dispose: () => cleanup() };
  instance.refresh = refreshScene;
  instances.set(host, instance);
  let webglContext = null;

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (renderer) renderer.setAnimationLoop(null);
    if (observer) observer.disconnect();
    if (loadObserver) loadObserver.disconnect();
    if (resizeObserver) resizeObserver.disconnect();
    if (resize) window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    host.removeEventListener("click", onControlClick);
    if (scene) {
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
    }
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss?.();
      if (canvas.parentNode) canvas.replaceWith(canvas.cloneNode(false));
    } else if (webglContext) {
      webglContext.getExtension("WEBGL_lose_context")?.loseContext();
      webglContext = null;
    }
    instances.delete(host);
  }

  function onVisibilityChange() {
    updateLoopState();
  }

  function updateLoopState() {
    if (!renderer || disposed) return;
    const canAnimate = visible && !document.hidden && !motionIsReduced();
    if (canAnimate && !animationRunning) {
      animationRunning = true;
      renderer.setAnimationLoop(tick);
    } else if (!canAnimate && animationRunning) {
      animationRunning = false;
      renderer.setAnimationLoop(null);
      render();
    }
  }

  function refreshScene() {
    if (scene && renderer) {
      const palette = readPalette(host);
      scene.traverse((object) => {
        const material = object.material;
        const role = object.userData.skillPathRole;
        if (!material || !role || !material.color) return;
        if (role === "node") {
          const current = object.userData.skillIndex === activeIndex;
          const color = current ? palette.brand : palette.node;
          material.color.set(color);
          material.emissive?.set(color);
          if (material.emissive) material.emissiveIntensity = current ? 0.18 : 0.025;
        } else if (role === "accent") material.color.set(palette.accent);
        else if (role === "brand") {
          material.color.set(palette.brand);
          material.emissive?.set(palette.brand);
        } else if (role === "stage-done") material.color.set(palette.success);
        else if (role === "stage-current") material.color.set(object.userData.skillIndex === activeIndex ? palette.brand : palette.node);
        else if (role === "stage-upcoming" || role === "track") material.color.set(palette.node);
      });
      render();
    }
    updateLoopState();
  }

  function onControlClick(event) {
    const button = event.target.closest("[data-sp-scene-action]");
    if (!button || !camera) return;
    const action = button.dataset.spSceneAction;
    if (action === "zoom-in") camera.position.z = Math.max(2.6, camera.position.z - 0.45);
    if (action === "zoom-out") camera.position.z = Math.min(7, camera.position.z + 0.45);
    if (action === "reset") {
      camera.position.z = isPath ? 5.15 : 3.4;
      root.rotation.set(0, 0, 0);
    }
    render();
  }

  function getNodeAt(event) {
    if (!renderer || !camera || !isPath) return -1;
    const rect = canvas.getBoundingClientRect();
    const pointer = new THREERef.Vector2(0, 0);
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    const raycaster = renderer.__skillPathRaycaster;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(nodeMeshes, true);
    const mesh = hits[0]?.object;
    return mesh ? Number(mesh.userData.skillIndex) : -1;
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = { x: event.clientX, y: event.clientY, rx: root.rotation.x, ry: root.rotation.y, moved: false };
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) {
      if (isPath) canvas.style.cursor = getNodeAt(event) >= 0 ? "pointer" : "grab";
      return;
    }
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) dragging.moved = true;
    root.rotation.y = dragging.ry + dx * 0.006;
    if (isPath) root.rotation.x = Math.max(-0.45, Math.min(0.45, dragging.rx + dy * 0.004));
    render();
  }

  function onPointerUp(event) {
    if (!dragging) return;
    const moved = dragging.moved;
    dragging = null;
    if (!moved && isPath) {
      const index = getNodeAt(event);
      if (index >= 0) restoreSelection(index);
    }
  }

  function onPointerCancel() {
    dragging = null;
  }

  function buildScene(THREE) {
    if (disposed) return;
    THREERef = THREE;
    const quality = qualitySettings();
    if (!webglContext) {
      host.classList.add("is-fallback");
      instances.delete(host);
      return;
    }
    const palette = readPalette(host);
    const activeNode = readSkillNodes().find((node) => node.element.classList.contains("current"));
    const requestedActiveIndex = Number(host.dataset.spActiveIndex);
    activeIndex = Number.isInteger(requestedActiveIndex) && requestedActiveIndex >= 0 && requestedActiveIndex < 7 ? requestedActiveIndex : activeNode ? activeNode.index : 0;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(0, 0, isPath ? 5.15 : 3.4);
    root = new THREE.Group();
    scene.add(root);

    scene.add(new THREE.HemisphereLight(0xeef4ff, 0x172634, 2.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(-3, 4, 6);
    scene.add(keyLight);
    const fillLight = new THREE.PointLight(palette.accent, 1.2, 9);
    fillLight.position.set(3, -1, 3);
    scene.add(fillLight);

    const skills = readSkillNodes();
    const count = 7;
    const positions = Array.from({ length: count }, (_, index) => {
      if (!isPath) {
        const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
        const radius = index === activeIndex ? 1.04 : 1.14;
        return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.74, Math.sin(angle * 2) * 0.14);
      }
      const x = (index - (count - 1) / 2) * 0.66;
      return new THREE.Vector3(x, Math.sin(index * 0.92) * 0.48, Math.cos(index * 0.73) * 0.18);
    });

    const pathCurve = new THREE.CatmullRomCurve3(positions);
    const pathGeometry = new THREE.TubeGeometry(pathCurve, 80, isPath ? 0.012 : 0.008, 5, false);
    const pathMaterial = new THREE.MeshStandardMaterial({ color: palette.node, roughness: 0.42, metalness: 0.08 });
    const pathMesh = new THREE.Mesh(pathGeometry, pathMaterial);
    pathMesh.userData.skillPathRole = "track";
    root.add(pathMesh);

    if (!isPath) {
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.36, 2),
        new THREE.MeshStandardMaterial({ color: palette.brand, roughness: 0.28, metalness: 0.24, emissive: palette.brand, emissiveIntensity: 0.16 }),
      );
      core.userData.skillPathRole = "brand";
      root.add(core);
      const orbit = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.012, 6, 80),
        new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.3, metalness: 0.18 }),
      );
      orbit.userData.skillPathRole = "accent";
      orbit.rotation.set(0.75, 0.2, -0.24);
      root.add(orbit);
    }

    nodeMeshes = positions.map((position, index) => {
      const state = skills[index]?.element.classList.contains("done") ? "done" : index === activeIndex ? "current" : "upcoming";
      const color = state === "done" ? palette.success : state === "current" ? palette.brand : palette.node;
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: state === "current" ? 0.28 : 0.38,
        metalness: 0.16,
        emissive: state === "current" ? palette.brand : color,
        emissiveIntensity: state === "current" ? 0.18 : 0.025,
      });
      const radius = isPath ? (state === "current" ? 0.22 : 0.155) : (state === "current" ? 0.115 : 0.085);
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, quality.low ? 16 : 24, quality.low ? 12 : 18), material);
      mesh.position.copy(position);
      mesh.userData.skillIndex = index;
      mesh.userData.skillPathRole = "node";
      root.add(mesh);
      if (state === "current") {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 1.52, isPath ? 0.012 : 0.008, 5, 40),
          new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.34, metalness: 0.14 }),
        );
        ring.position.copy(position);
        ring.userData.skillPathRole = "accent";
        ring.rotation.set(0.55, 0.2, 0);
        root.add(ring);
        currentRings.push(ring);
      }
      return mesh;
    });

    if (isPath) {
      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem("sp-prog"));
      } catch (_) {}
      if (!saved || !Number.isInteger(saved.si) || !Number.isInteger(saved.start) || !saved.done || typeof saved.done !== "object") saved = null;
      const assessmentSkills = window.SkillPathAssessmentSkills || [];
      stageMeshes = [];
      positions.forEach((position, skillIndex) => {
        const levels = assessmentSkills[skillIndex]?.L || [];
        const currentStageIndex = saved?.si === skillIndex
          ? levels.findIndex((stage, index) => index >= saved.start && !stage[1].every((_, taskIndex) => saved.done[`${index}-${taskIndex}`] === true))
          : -1;
        levels.forEach((level, stageIndex) => {
          const doneCount = skillIndex === saved?.si
            ? level[1].filter((_, taskIndex) => saved.done?.[`${stageIndex}-${taskIndex}`] === true).length
            : 0;
          const complete = level[1].length > 0 && doneCount === level[1].length;
          const current = skillIndex === saved?.si && stageIndex === currentStageIndex;
          const positionOffset = new THREE.Vector3((stageIndex - 1) * 0.18, 0.31, (stageIndex - 1) * -0.025);
          const stagePosition = position.clone().add(positionOffset);
          const color = complete ? palette.success : current ? palette.brand : palette.node;
          const marker = new THREE.Mesh(
            new THREE.SphereGeometry(quality.low ? 0.032 : 0.04, quality.low ? 10 : 14, quality.low ? 8 : 10),
            new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.12, emissive: color, emissiveIntensity: current ? 0.14 : 0.02 }),
          );
          marker.position.copy(stagePosition);
          marker.userData.skillPathRole = complete ? "stage-done" : current ? "stage-current" : "stage-upcoming";
          marker.userData.skillIndex = skillIndex;
          marker.userData.stageIndex = stageIndex;
          root.add(marker);
          stageMeshes.push(marker);

          const connector = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([position, stagePosition]),
            new THREE.LineBasicMaterial({ color: palette.node, transparent: true, opacity: 0.48 }),
          );
          connector.userData.skillPathRole = "track";
          root.add(connector);
        });
      });
    }

    renderer = new THREE.WebGLRenderer({
      canvas,
      context: webglContext,
      alpha: true,
      antialias: !quality.low,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    webglContext = null;
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.__skillPathRaycaster = new THREE.Raycaster();
    resize = () => {
      if (!renderer || disposed) return;
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
      render();
    };
    render = () => {
      if (renderer && scene && camera && !disposed) renderer.render(scene, camera);
    };
    tick = (time) => {
      if (disposed || !renderer) return;
      const delta = Math.min(0.05, Math.max(0, (time - frameTime) / 1000));
      frameTime = time;
      slowFrames = delta > 0.04 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
      if (slowFrames >= 18 && renderer.getPixelRatio() > 0.82) {
        renderer.setPixelRatio(Math.max(0.82, renderer.getPixelRatio() * 0.88));
        slowFrames = 0;
        resize();
      }
      if (!isPath && !dragging) root.rotation.y += delta * 0.095;
      render();
    };
    restoreSelection = (index) => {
      activeIndex = index;
      const nodes = readSkillNodes();
      nodes.forEach(({ element, state }, itemIndex) => {
        const nodeState = state || (element.classList.contains("done") ? "completed" : element.classList.contains("locked") ? "locked" : element.classList.contains("current") ? "current" : "available");
        const label = window.SkillPathI18n.t(`skills.${nodeState === "current" ? "active" : nodeState}`);
        element.classList.toggle("is-selected", itemIndex === index);
        element.setAttribute("aria-label", `${nodes[itemIndex].name}: ${label}`);
        if (nodeState === "current" || nodeState === "paused") element.setAttribute("aria-current", "step");
        else element.removeAttribute("aria-current");
      });
      const selected = nodes[index];
      const name = host.querySelector("[data-sp-selected-name]");
      const stage = host.querySelector("[data-sp-selected-stage]");
      const link = host.querySelector("[data-sp-selected-link]");
      if (name && selected) name.textContent = selected.name;
      if (stage && selected) stage.textContent = `${selected.stage} · ${window.SkillPathI18n.t(`skills.${selected.state === "current" ? "active" : selected.state || "available"}`)}`;
      if (link && selected) {
        const selectedHref = selected.element.getAttribute("href");
        if (selectedHref) {
          link.setAttribute("href", selectedHref);
          link.removeAttribute("aria-disabled");
          link.removeAttribute("tabindex");
          link.textContent = selected.state === "current" || selected.state === "paused" ? window.SkillPathI18n.t("path.continue") : window.SkillPathI18n.t("path.openSkill");
          if (selected.state === "current" || selected.state === "paused") link.setAttribute("data-learning-resume", "true");
          else link.removeAttribute("data-learning-resume");
        } else {
          link.removeAttribute("href");
          link.setAttribute("aria-disabled", "true");
          link.setAttribute("tabindex", "-1");
          link.removeAttribute("data-learning-resume");
          link.textContent = window.SkillPathI18n.t(`skills.${selected.state === "completed" ? "completed" : "locked"}`);
        }
      }
      window.SkillPathRenderStages?.(index);
      nodeMeshes.forEach((mesh, itemIndex) => {
        const isCurrent = itemIndex === index;
        mesh.material.color.set(isCurrent ? palette.brand : palette.node);
        mesh.material.emissive.set(isCurrent ? palette.brand : palette.node);
        mesh.material.emissiveIntensity = isCurrent ? 0.18 : 0.025;
        mesh.scale.setScalar(isCurrent ? 1.24 : 1);
      });
      currentRings.forEach((ring) => {
        ring.position.copy(nodeMeshes[index].position);
        ring.visible = true;
      });
      render();
      if (isPath) {
        const live = host.querySelector(".sp-path-selected");
        if (live) live.setAttribute("data-selected-index", String(index));
      }
    };

    if (isPath) host.addEventListener("click", onControlClick);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      updateLoopState();
    }, { threshold: 0.08 });
    observer.observe(host);
    resize();
    host.classList.add("is-rendered");
    updateLoopState();
  }

  const startLoading = () => {
    if (disposed) return;
    const quality = qualitySettings();
    try {
      webglContext = canvas.getContext("webgl2", {
        alpha: true,
        depth: true,
        stencil: false,
        antialias: !quality.low,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: "low-power",
        failIfMajorPerformanceCaveat: false,
      });
    } catch (_) {
      webglContext = null;
    }
    if (!webglContext) {
      webgl2Unavailable = true;
      instances.delete(host);
      host.classList.add("is-fallback");
      return;
    }
    loadThree().then(buildScene).catch((error) => {
      console.warn("SkillPath 3D scene unavailable; using the accessible fallback.", error);
      cleanup();
      host.classList.add("is-fallback");
    });
  };
  if ("IntersectionObserver" in window) {
    loadObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      loadObserver.disconnect();
      startLoading();
    }, { rootMargin: "180px 0px", threshold: 0.01 });
    loadObserver.observe(host);
  } else startLoading();
}

function mountSplineSlots() {
  const slots = [...document.querySelectorAll("[data-spline-scene]")];
  const ready = slots.filter((slot) => slot.dataset.splineScene);
  if (!ready.length || window.customElements.get("spline-viewer")) return;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://unpkg.com/@splinetool/viewer/build/spline-viewer.js";
  script.onload = () => {
    ready.forEach((slot) => {
      const source = slot.dataset.splineScene;
      if (!source.startsWith("https://prod.spline.design/") || !source.endsWith(".splinecode")) return;
      const viewer = document.createElement("spline-viewer");
      viewer.setAttribute("url", source);
      viewer.setAttribute("aria-label", slot.dataset.splineLabel || "Interactive SkillPath 3D scene");
      slot.replaceChildren(viewer);
      slot.classList.add("is-spline-rendered");
    });
  };
  document.head.appendChild(script);
}

function refreshScenes() {
  for (const [host, instance] of instances) {
    if (!document.contains(host)) instance.dispose();
  }
  document.querySelectorAll("[data-sp-three]").forEach(mount);
  mountSplineSlots();
}

document.addEventListener("skillpath:contentrendered", refreshScenes);
document.addEventListener("skillpath:languagechange", refreshScenes);
document.addEventListener("skillpath:themechange", () => instances.forEach((instance) => instance.refresh?.()));
document.addEventListener("DOMContentLoaded", refreshScenes, { once: true });
setTimeout(refreshScenes, 0);

const sceneObserver = new MutationObserver(() => {
  for (const [host, instance] of instances) {
    if (!document.contains(host)) instance.dispose();
  }
});
sceneObserver.observe(document.documentElement, { childList: true, subtree: true });
const settingsObserver = new MutationObserver(() => {
  instances.forEach((instance) => instance.refresh?.());
});
settingsObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });

reducedMotionQuery.addEventListener?.("change", () => {
  instances.forEach((instance) => instance.refresh?.());
});
