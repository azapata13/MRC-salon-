(() => {
  const root = document.querySelector("[data-curved-lens-carousel]");
  if (!root) return;

  const canvas = root.querySelector(".clc-canvas");
  const fallback = root.querySelector(".clc-fallback");
  const copy = root.querySelector("[data-clc-copy]");
  const count = root.querySelector("[data-clc-count]");
  const progress = root.querySelector("[data-clc-progress]");
  const heading = root.querySelector("[data-clc-heading]");
  const explore = root.querySelector("[data-clc-explore]");

  const slides = [
    { title: "Coupe mi-longue", titleEn: "Medium-length cut", kicker: "HOMME", kickerEn: "MEN", image: "/assets/img/coupes/coupe-homme-01.webp?v=20261208-gallery3", alt: "Coiffure homme, coupe mi-longue de profil", altEn: "Men’s medium-length haircut, side view" },
    { title: "Ondulations longues", titleEn: "Long waves", kicker: "FEMME", kickerEn: "WOMEN", image: "/assets/img/coupes/coupe-femme-01.webp?v=20261208-gallery3", alt: "Cheveux longs ondulés, vue de dos", altEn: "Long wavy hair, rear view" },
    { title: "Dégradé texturé", titleEn: "Textured fade", kicker: "HOMME", kickerEn: "MEN", image: "/assets/img/coupes/coupe-homme-02.webp?v=20261208-gallery3", alt: "Coupe homme dégradée, vue de dos", altEn: "Men’s fade haircut, rear view" },
    { title: "Mèches lumineuses", titleEn: "Luminous highlights", kicker: "FEMME", kickerEn: "WOMEN", image: "/assets/img/coupes/coupe-femme-02.webp?v=20261208-gallery3", alt: "Cheveux longs avec mèches blondes, vue de dos", altEn: "Long hair with blonde highlights, rear view" },
    { title: "Coupe courte texturée", titleEn: "Short textured cut", kicker: "HOMME", kickerEn: "MEN", image: "/assets/img/coupes/coupe-homme-03.webp?v=20261208-gallery3", alt: "Coupe homme courte avec volume sur le dessus", altEn: "Short men’s haircut with volume on top" },
    { title: "Dégradé long", titleEn: "Long layers", kicker: "FEMME", kickerEn: "WOMEN", image: "/assets/img/coupes/coupe-femme-03.webp?v=20261208-gallery3", alt: "Cheveux longs dégradés, vue de dos", altEn: "Long layered hair, rear view" }
  ];
  const total = slides.length;
  const VERT =
    "attribute vec2 aPos;" +
    "uniform vec2 uRes;uniform vec2 uSize;uniform float uX;uniform float uBend;uniform float uVel;uniform float uIntro;uniform float uLift;" +
    "varying vec2 vUv;varying float vX;" +
    "void main(){" +
    "vec2 p=vec2(uX+(aPos.x-.5)*uSize.x,(aPos.y-.5)*uSize.y);" +
    "p.y-=(1.-uIntro)*uSize.y*.9;" +
    "vec2 n=p/(uRes*.5);" +
    "float x=clamp(n.x,-1.4,1.4);" +
    "n.y*=1.+uBend*x*x;" +
    "n.y+=uVel*.05*sin(aPos.x*3.14159)*(aPos.y-.5);" +
    "n.x*=1.-.06*uBend*x*x;n.y+=uLift;" +
    "vUv=aPos;vX=x;" +
    "gl_Position=vec4(n,0.,1.);}";
  const FRAG =
    "precision highp float;" +
    "uniform sampler2D uTex;uniform vec2 uSize;uniform float uAspect;uniform float uVel;uniform float uIntro;uniform float uShift;uniform float uReady;" +
    "varying vec2 vUv;varying float vX;" +
    "float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
    "void main(){" +
    "float a=uSize.x/uSize.y;vec2 uv=vUv-.5;" +
    "if(uAspect>a)uv.x*=a/uAspect;else uv.y*=uAspect/a;" +
    "uv=uv/1.12+.5;uv.x+=uShift;" +
    "float ca=(.0012+.0045*vX*vX)*(1.+abs(uVel)*1.2);" +
    "vec3 c=vec3(texture2D(uTex,uv+vec2(ca,0.)).r,texture2D(uTex,uv).g,texture2D(uTex,uv-vec2(ca,0.)).b);" +
    "c=mix(vec3(.11,.11,.12),c,uReady);" +
    "c*=1.-.42*min(1.,vX*vX);" +
    "float d=box((vUv-.5)*uSize,uSize*.5,14.);" +
    "float rim=smoothstep(-5.,0.,d);" +
    "c+=rim*.10;" +
    "c+=.07*smoothstep(.55,1.,vUv.y)*(1.-abs(vX));" +
    "float al=smoothstep(.75,-.75,d)*uIntro;" +
    "gl_FragColor=vec4(c*al,al);}";

  const wrap = (i, n) => n > 0 ? ((i % n) + n) % n : 0;
  const offsetOf = (i, pos, n) => n <= 0 ? 0 : wrap(i - pos + n / 2, n) - n / 2;
  const restFor = (pos, velocity, max = 3) => Math.round(pos + Math.max(-max, Math.min(max, velocity * 0.18)));
  const springStep = (pos, vel, target, dt, omega = 11) => {
    const a = (target - pos) * omega * omega - vel * 2 * omega;
    const v = vel + a * dt;
    return [pos + v * dt, v];
  };
  const cardSize = (w, h) => {
    const cw = Math.min(w < 640 ? w * 0.56 : w * 0.22, h * 0.34);
    return [Math.round(cw), Math.round(cw * 1.25)];
  };
  const pad2 = n => n < 10 ? "0" + n : String(n);
  const escapeHTML = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  let index = 0;
  let shown = false;
  let noGL = false;
  let gl = null;
  let program = null;
  let buffer = null;
  let uniform = {};
  let mesh = null;
  let textures = [];
  let width = 1, height = 1, dpr = 1, cardW = 1, cardH = 1, gap = 1;
  let pos = 0, vel = 0, target = 0;
  let intro = 0, introStart = -1;
  let dragging = false, dragX = 0, dragPos = 0, lastX = 0, lastT = 0, flick = 0;
  let raf = 0, last = 0, visible = true;

  function languageIsEnglish() {
    return document.documentElement.lang === "en";
  }

  function updateLanguage() {
    const en = languageIsEnglish();
    heading.textContent = en ? "Our work" : "Nos réalisations";
    explore.textContent = en ? "Drag to explore" : "Glissez pour explorer";
    root.setAttribute("aria-label", en ? "Our work carousel" : "Carrousel des réalisations");
    renderCopy(index, shown);
  }

  function renderCopy(i, animate) {
    const slide = slides[i];
    if (!slide) return;
    const en = languageIsEnglish();
    const title = en ? slide.titleEn : slide.title;
    const kicker = en ? slide.kickerEn : slide.kicker;
    let characterPosition = 0;
    const words = title.split(" ").map((word, wordIndex) => {
      const letters = Array.from(word).map(character => {
        const delay = 60 + characterPosition * 24;
        characterPosition += 1;
        return '<span class="clc-ch" style="transition-delay:' + delay + 'ms">' + escapeHTML(character) + "</span>";
      }).join("");
      const result = '<span style="display:inline-block;white-space:nowrap">' + letters + "</span>";
      if (wordIndex < title.split(" ").length - 1) characterPosition += 1;
      return result;
    }).join(" ");
    copy.classList.remove("clc-in");
    copy.innerHTML = '<span class="clc-kicker">' + escapeHTML(kicker) + '</span><h2 class="clc-title"><span class="clc-line">' + words + "</span></h2>";
    if (animate && shown) {
      requestAnimationFrame(() => requestAnimationFrame(() => copy.classList.add("clc-in")));
    } else if (shown) {
      copy.classList.add("clc-in");
    }
  }

  function updateControls(i) {
    count.innerHTML = pad2(i + 1) + " <i>/ " + pad2(total) + "</i>";
    progress.style.transform = "scaleX(" + (i + 1) / total + ")";
  }

  function setFallbackSlide(i) {
    index = wrap(i, total);
    const slide = slides[index];
    fallback.src = slide.image;
    fallback.alt = languageIsEnglish() ? slide.altEn : slide.alt;
    updateControls(index);
    renderCopy(index, true);
  }

  function grid(segX, segY) {
    const out = [];
    for (let y = 0; y < segY; y++) {
      for (let x = 0; x < segX; x++) {
        const x0 = x / segX, x1 = (x + 1) / segX, y0 = y / segY, y1 = (y + 1) / segY;
        out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
      }
    }
    return new Float32Array(out);
  }

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Unable to create WebGL shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "WebGL shader compilation failed";
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function draw() {
    if (!gl || noGL) return;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniform.uRes, width, height);
    gl.uniform2f(uniform.uSize, cardW, cardH);
    gl.uniform1f(uniform.uBend, 0.55);
    gl.uniform1f(uniform.uVel, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Math.max(-1, Math.min(1, vel * 0.12)));
    gl.uniform1f(uniform.uLift, width < 640 ? 0.3 : 0.15);
    const step = cardW + gap;
    for (let i = 0; i < total; i++) {
      const distance = offsetOf(i, pos, total);
      const x = distance * step;
      if (Math.abs(x) > width * 0.5 + step * 1.5) continue;
      const order = Math.abs(distance);
      const t = Math.max(0, Math.min(1, (intro - order * 0.12) / 0.6));
      const eased = 1 - Math.pow(1 - t, 3);
      gl.bindTexture(gl.TEXTURE_2D, textures[i].texture);
      gl.uniform1f(uniform.uX, x);
      gl.uniform1f(uniform.uIntro, eased);
      gl.uniform1f(uniform.uAspect, textures[i].aspect);
      gl.uniform1f(uniform.uReady, textures[i].ready ? 1 : 0);
      gl.uniform1f(uniform.uShift, Math.max(-0.05, Math.min(0.05, -distance * 0.035)));
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 2);
    }
  }

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (intro < 1) {
      if (introStart < 0) introStart = now;
      intro = Math.min(1.5, (now - introStart) / 1100);
      if (intro >= 1.5) intro = 1;
    }
    if (!dragging) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pos = target;
        vel = 0;
      } else {
        const next = springStep(pos, vel, target, dt);
        pos = next[0];
        vel = next[1];
      }
    }
    const nextIndex = wrap(Math.round(pos), total);
    if (nextIndex !== index) {
      index = nextIndex;
      updateControls(index);
      renderCopy(index, true);
    }
    draw();
    const settled = !dragging && Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.001 && (intro >= 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (settled) {
      pos = target;
      draw();
      last = 0;
    } else if (visible) {
      raf = requestAnimationFrame(frame);
    }
  }

  function kick() {
    if (!raf && visible && !noGL) raf = requestAnimationFrame(frame);
  }

  function go(direction) {
    if (noGL) {
      setFallbackSlide(index + direction);
      return;
    }
    target = Math.round(target) + direction;
    kick();
  }

  function resize(w, h) {
    width = Math.max(1, w);
    height = Math.max(1, h);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (gl) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      [cardW, cardH] = cardSize(width, height);
      gap = cardW * 0.14;
      kick();
    }
  }

  function useFallback(reason) {
    noGL = true;
    root.classList.add("clc-no-gl");
    fallback.hidden = false;
    fallback.alt = languageIsEnglish() ? slides[index].altEn : slides[index].alt;
    fallback.src = slides[index].image;
    if (reason) console.warn("Curved Lens Carousel fallback:", reason);
    root.classList.add("clc-visible");
    shown = true;
    renderCopy(index, false);
  }

  try {
    gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!gl) throw new Error("WebGL is unavailable");
    const vertex = compileShader(gl.VERTEX_SHADER, VERT);
    const fragment = compileShader(gl.FRAGMENT_SHADER, FRAG);
    program = gl.createProgram();
    if (!program) throw new Error("Unable to create WebGL program");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL program linking failed");
    gl.useProgram(program);
    mesh = grid(36, 12);
    buffer = gl.createBuffer();
    if (!buffer) throw new Error("Unable to create WebGL buffer");
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
    const location = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
    ["uRes", "uSize", "uX", "uBend", "uVel", "uIntro", "uTex", "uAspect", "uShift", "uReady", "uLift"].forEach(name => {
      uniform[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(uniform.uTex, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    textures = slides.map(slide => {
      const texture = gl.createTexture();
      if (!texture) throw new Error("Unable to create WebGL texture");
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([28, 28, 30, 255]));
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(pair => {
        gl.texParameteri(gl.TEXTURE_2D, pair[0], pair[1]);
      });
      const entry = { texture, aspect: 0.8, ready: false };
      const image = new Image();
      image.decoding = "async";
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (noGL) return;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        entry.aspect = image.naturalWidth / image.naturalHeight;
        entry.ready = true;
        kick();
      };
      image.onerror = () => console.warn("Unable to load carousel photo:", slide.image);
      image.src = slide.image;
      return entry;
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) intro = 1;
  } catch (error) {
    useFallback(error && error.message ? error.message : String(error));
  }

  function onDown(event) {
    if (event.button !== 0 || (event.target.closest && event.target.closest(".clc-btn"))) return;
    dragging = true;
    dragX = lastX = event.clientX;
    lastT = event.timeStamp;
    dragPos = pos;
    flick = 0;
    if (root.setPointerCapture) {
      try { root.setPointerCapture(event.pointerId); } catch (_) {}
    }
    kick();
  }
  function onMove(event) {
    if (!dragging || noGL) return;
    const step = cardW + gap;
    const nextPos = dragPos - (event.clientX - dragX) / step;
    const dts = Math.max(1, event.timeStamp - lastT) / 1000;
    flick = flick * 0.6 + (-(event.clientX - lastX) / step / dts) * 0.4;
    vel = flick;
    lastX = event.clientX;
    lastT = event.timeStamp;
    pos = nextPos;
    kick();
  }
  function onUp(event) {
    if (!dragging) return;
    dragging = false;
    if (noGL) {
      if (Math.abs(event.clientX - dragX) > 32) setFallbackSlide(index + (event.clientX < dragX ? 1 : -1));
      return;
    }
    target = restFor(pos, flick);
    vel = flick;
    kick();
  }
  function onKey(event) {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else return;
    event.preventDefault();
  }

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onUp);
  root.addEventListener("keydown", onKey);
  root.querySelector("[data-clc-prev]").addEventListener("click", () => go(-1));
  root.querySelector("[data-clc-next]").addEventListener("click", () => go(1));

  if (!noGL && "ResizeObserver" in window) {
    const observer = new ResizeObserver(entries => {
      const rect = entries[0].contentRect;
      resize(rect.width, rect.height);
    });
    observer.observe(root);
  } else {
    const rect = root.getBoundingClientRect();
    resize(rect.width, rect.height);
    window.addEventListener("resize", () => {
      const nextRect = root.getBoundingClientRect();
      resize(nextRect.width, nextRect.height);
    });
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) {
        shown = true;
        root.classList.add("clc-visible");
        renderCopy(index, true);
        kick();
      }
    });
    observer.observe(root);
  } else {
    shown = true;
    root.classList.add("clc-visible");
    renderCopy(index, true);
  }

  const languageObserver = new MutationObserver(updateLanguage);
  languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  updateLanguage();
  updateControls(index);
  if (noGL) setFallbackSlide(index);
  else kick();
})();