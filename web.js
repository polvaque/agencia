// Camp de píxels de la portada i del final, fons de píxels, escenes i interaccions. Sense llibreries.
(() => {
const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)]
const quiet = matchMedia("(prefers-reduced-motion: reduce)"), tactil = matchMedia("(hover: none)").matches
const aturat = quiet.matches; let temps = 0
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16) // trama de Bayer 4×4
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const color = (n) => rgb(getComputedStyle(document.documentElement).getPropertyValue(n).trim()), ACCENT = color("--accent"), gl3 = (n) => `vec3(${color(n).map((v) => (v / 255).toFixed(3))})` // surten de web.css
const { sin, cos, floor, min, max, round, abs, PI } = Math
const suau = (x) => { x = max(0, min(1, x)); return x * x * (3 - 2 * x) }
const atzar = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x) }

class Tela {
  constructor(c, cel) { this.c = c; this.x = c.getContext("2d"); this.cel = cel; this.mida() }
  mida() {
    const p = this.c.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return
    this.w = Math.ceil(w / this.cel); this.h = Math.ceil(h / this.cel)
    this.c.width = this.w; this.c.height = this.h; this.c.style.width = this.w * this.cel + "px"; this.c.style.height = this.h * this.cel + "px"
    this.img = this.x.createImageData(this.w, this.h); this.px = new Uint32Array(this.img.data.buffer); this.v = new Float32Array(this.w * this.h)
  }
  pinta() { this.x.putImageData(this.img, 0, 0) }
}

const actors = []
/* ---------- fons de píxels de «On es perd temps»: punts fixos i, en passar-hi, un corrent que s'encén ---------- */
$$("canvas[data-fons]").forEach((c) => {
  const g = new Tela(c, 4), bloc = c.closest(".cella"), llavor = atzar(actors.length + 1) * 40; let e = 0, sobre = false, fet = 0
  bloc.addEventListener("pointerenter", (v) => { if (v.pointerType === "mouse") sobre = true }); bloc.addEventListener("pointerleave", () => (sobre = false))
  const mida = g.mida.bind(g); g.mida = () => { mida(); fet = 0 }
  actors.push({ c, g, fig(t) {
    if (!g.w) return
    if (tactil) { const q = bloc.getBoundingClientRect(), m = q.top + min(q.height, 400) / 2; sobre = m > innerHeight * .15 && m < innerHeight * .7 }
    e += ((sobre ? 1 : 0) - e) * .2; if (e < .004) { e = 0; if (fet) return; fet = 1 } else fet = 0
    const { w, h, px } = g, col = (a, [r, G, b]) => (round(a * 255) << 24) | (b << 16) | (G << 8) | r
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const f = sin(x * .055 + y * .034 + llavor + t * .5 + 1.6 * sin(y * .08 - t * .3 + llavor)), n = max(0, f - .1) * 1.05 * e
      px[i] = n > B[(y & 3) * 4 + (x & 3)] ? col(.14 + .42 * n, ACCENT) : x % 6 === 3 && y % 6 === 3 ? col(.11, [240, 240, 240]) : 0
    }
    g.pinta()
  } })
})

/* ---------- camp de píxels: corrents que es mouen sols; el cursor hi deixa rastre i onades, com a l'aigua ---------- */
const VS = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"
const FS = `#version 300 es
precision highp float;uniform sampler2D H;uniform vec2 r;uniform float t,cel,mig;out vec4 o;
float z(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float B(ivec2 p){int x=p.x&3,y=p.y&3,m=((x^y)&1)*8+(y&1)*4+(((x^y)>>1)&1)*2+((y>>1)&1);return (float(m)+.5)/16.;}
void main(){
  vec2 f=gl_FragCoord.xy/cel,i=floor(f),n=r/cel;float h=texelFetch(H,ivec2(i),0).r;
  vec2 p=(i+.5-.5*n)/n.y,w=p*vec2(2.1,2.6)+h*.5;
  float c=.5+.5*sin(w.x*2.2+1.7*sin(w.y*1.9+t*.21)+t*.16);c*=.5+.5*sin(w.y*2.7-w.x*1.5+1.3*sin(w.x*1.7-t*.17)+t*.12+1.2);
  float A=n.x/n.y,d=length((p-vec2(0.,mig))/(mig>0.?vec2(min(.4,A*.46),.27):vec2(max(A*.42,min(.62,A*.52)),.36))),lliure=smoothstep(.72,1.45,d);   // el mig queda net per al text
  float v=min(pow(c,1.05)*(mig>0.?1.75:1.4),.84)*lliure+h*mix(.5,1.15,lliure);
  v+=(z(i+floor(t*1.6+z(i)*7.))-.5)*.10*lliure;
  float q=floor(clamp(v,0.,1.)*4.+B(ivec2(i)))/4.,m=q*.44+.03;             // cada píxel creix per passos
  vec2 u=abs(fract(f)-.5);float dins=step(max(u.x,u.y),max(m,.07));
  vec3 k=mix(${gl3("--accent-fosc")},${gl3("--accent")},smoothstep(.1,.6,v));k=mix(k,${gl3("--clar")},smoothstep(.62,.95,v));k=mix(k,vec3(1.),smoothstep(.95,1.35,v));
  if(q<=0.)k=vec3(.13)*mix(.45,1.,lliure);
  o=vec4(mix(${gl3("--pla")},k,dins),1.);}`
$$("canvas[data-camp]").forEach((c) => {
  const gl = c.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true }); if (!gl) return
  const pr = gl.createProgram(); for (const [k, x] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const f = gl.createShader(k); gl.shaderSource(f, x); gl.compileShader(f); gl.attachShader(pr, f) }
  gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); for (const k of ["MIN_FILTER", "MAG_FILTER"]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl.NEAREST); for (const k of ["WRAP_S", "WRAP_T"]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl.CLAMP_TO_EDGE)
  const U = (n) => gl.getUniformLocation(pr, n), ur = U("r"), ut = U("t"), uc = U("cel"), um = U("mig"), marc = c.parentElement; let w, h, cel, a, b, calor, bytes, ultim = null, gota = 2
  const g = { mida() { if (!c.clientWidth) return; const k = min(devicePixelRatio || 1, 2); c.width = round(c.clientWidth * k); c.height = round(c.clientHeight * k); cel = round((c.clientWidth < 700 ? 8 : 9) * k); w = Math.ceil(c.width / cel); h = Math.ceil(c.height / cel); a = new Float32Array(w * h); b = new Float32Array(w * h); calor = new Float32Array(w * h); bytes = new Uint8Array(w * h); g.k = k; gl.viewport(0, 0, c.width, c.height) } }; g.mida()
  const toca = (x, y, radi, for_, ona) => { for (let j = max(1, floor(y - radi)); j <= min(h - 2, y + radi); j++) for (let i = max(1, floor(x - radi)); i <= min(w - 2, x + radi); i++) { const d = Math.hypot(i - x, j - y) / radi; if (d < 1) { const q = j * w + i, f = (1 - d) * (1 - d); calor[q] = min(1.3, calor[q] + for_ * f); a[q] += ona * f } } }
  const lloc = (v) => { const q = c.getBoundingClientRect(); return [(v.clientX - q.left) * g.k / cel, (q.bottom - v.clientY) * g.k / cel] }
  marc.addEventListener("pointermove", (v) => { if (aturat) return; const [x, y] = lloc(v); if (ultim) { const [u, z] = ultim, n = max(1, Math.ceil(Math.hypot(x - u, y - z) / 1.5)); for (let i = 1; i <= n; i++) toca(u + (x - u) * i / n, z + (y - z) * i / n, 4.6, .34, .2) } ultim = [x, y] }, { passive: true })
  marc.addEventListener("pointerleave", () => (ultim = null)); marc.addEventListener("pointerdown", (v) => { if (!aturat) toca(...lloc(v), 6, .9, 2.6) }, { passive: true })
  actors.push({ c, g, rapid: true, fig(t, pas) {
    if (!w) return
    if (pas) { if (t > gota) { gota = t + 2.4 + Math.random() * 2; toca(Math.random() < .5 ? w * .12 * Math.random() + 3 : w - 3 - w * .12 * Math.random(), 3 + Math.random() * (h - 6), 4, .3, 1.5) } // de tant en tant, una gota sola a les vores
      for (let j = 1; j < h - 1; j++) for (let i = 1, q = j * w + 1; i < w - 1; i++, q++) b[q] = ((a[q - 1] + a[q + 1] + a[q - w] + a[q + w]) * .5 - b[q]) * .965; [a, b] = [b, a]
      for (let q = 0; q < calor.length; q++) { calor[q] *= .968; bytes[q] = min(255, max(0, calor[q] * .8 + abs(a[q]) * 1.1) * 200) } }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, bytes); gl.uniform2f(ur, c.width, c.height); gl.uniform1f(ut, t + 9); gl.uniform1f(uc, cel); gl.uniform1f(um, +c.dataset.mig || 0); gl.drawArrays(gl.TRIANGLES, 0, 3) } })
})

/* ---------- rellotge comú: només es dibuixa el que es veu ---------- */
const vistos = new Set(), ull = new IntersectionObserver((l) => l.forEach((v) => (v.isIntersecting ? vistos.add(v.target) : vistos.delete(v.target))), { rootMargin: "80px" })
actors.forEach((a) => { ull.observe(a.c); a.fig(0) })
let abans = 0
let anterior = 0
const roda = (ara) => { requestAnimationFrame(roda); const d = ara - abans
  if (!aturat && ara - anterior > 14) { anterior = ara; for (const a of actors) if (a.rapid && vistos.has(a.c)) a.fig(temps + min(d, 100) / 1000, true) } // el que segueix el cursor va a tota velocitat
  if (d < 40) return; abans = ara; if (!aturat) temps += min(d, 100) / 1000; if (!aturat || !quiet.matches) for (const a of actors) if (!a.rapid && vistos.has(a.c)) a.fig(temps) }
requestAnimationFrame(roda)
const mides = new ResizeObserver((l) => l.forEach(({ target }) => actors.forEach((a) => { if (a.c.parentElement === target) { a.g.mida(); a.remida?.(); a.fig(temps) } })))
actors.forEach((a) => mides.observe(a.c.parentElement))

/* ---------- retrat: la foto feta de píxels fins, en blanc i negre; en passar-hi, els mateixos píxels agafen color ---------- */
const retrat = $(".retrat canvas"), B8 = Array.from({ length: 64 }, (_, i) => { const x = i & 7, y = i >> 3; let v = 0; for (let b = 0; b < 3; b++) v = v * 4 + ((((x ^ y) >> b) & 1) * 2 + ((y >> b) & 1)); return (v + .5) / 64 }) // trama de Bayer 8×8
if (retrat) { const im = new Image(); im.onload = () => {
  const x = retrat.getContext("2d", { willReadFrequently: true }), box = retrat.parentElement, n = 240, N = n * n; retrat.width = retrat.height = n
  x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, n, n); let d; try { d = x.getImageData(0, 0, n, n) } catch { retrat.replaceWith(im); im.alt = retrat.getAttribute("aria-label"); return }
  const p = d.data, o = new Float32Array(N), gris = new Uint8Array(N), col = new Uint8Array(N * 3); let e = 0, sobre = false, fet = false
  for (let i = 0; i < N; i++) o[i] = (p[i * 4] * .32 + p[i * 4 + 1] * .57 + p[i * 4 + 2] * .11) / 255
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) { const t = B8[(j & 7) * 8 + (k & 7)]
    const prop = (o[i - 1] ?? o[i]) + (o[i + 1] ?? o[i]) + (o[i - n] ?? o[i]) + (o[i + n] ?? o[i]), l = max(0, min(1, o[i] + (o[i] - prop / 4) * 1.4 - .05)) ** .82 * 1.06 // una mica més de nitidesa
    gris[i] = min(3, floor(l * 3 + t)) / 3 * 238
    for (let c = 0; c < 3; c++) col[i * 3 + c] = min(5, floor(min(1, (p[i * 4 + c] / 255 + (o[i] - prop / 4) * .9) ** .86) * 5 + t)) / 5 * 250 }
  box.addEventListener("pointerenter", (v) => { if (v.pointerType === "mouse") sobre = true }); box.addEventListener("pointerleave", () => (sobre = false))
  const ordre = Float32Array.from({ length: N }, (_, i) => .75 * atzar(i) + .25 * (1 - floor(i / n) / n)) // el color entra píxel a píxel
  const pinta = () => {
    if (tactil) { const q = box.getBoundingClientRect(), m = q.top + q.height / 2; sobre = m > innerHeight * .2 && m < innerHeight * .6 }
    const abansE = e; e = max(0, min(1, e + (sobre ? .07 : -.07))); if (e === abansE && fet) return; fet = true
    for (let i = 0; i < N; i++) { const s = ordre[i] < e; p[i * 4] = s ? col[i * 3] : gris[i]; p[i * 4 + 1] = s ? col[i * 3 + 1] : gris[i]; p[i * 4 + 2] = s ? col[i * 3 + 2] : gris[i] }
    x.putImageData(d, 0, 0) }
  actors.push({ c: retrat, g: { mida() {} }, fig: pinta }); ull.observe(retrat); mides.observe(box); pinta() }
  im.src = retrat.dataset.src }

/* ---------- projectes: al mòbil s'encén el símbol que queda al mig de la pantalla ---------- */
if (tactil) { const o = new IntersectionObserver((l) => l.forEach((v) => v.target.classList.toggle("on", v.isIntersecting)), { rootMargin: "-38% 0px -38% 0px" }); $$(".casos a").forEach((a) => o.observe(a)) }

/* ---------- pestanyes, amb ratolí i teclat ---------- */
function fesTabs(llista) { const b = $$("[role=tab]", llista), mostra = (j) => { b.forEach((x, n) => { x.setAttribute("aria-selected", n === j); x.tabIndex = n === j ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = n !== j }) }
  b.forEach((x, i) => { x.onclick = () => mostra(i); x.onkeydown = (v) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[v.key]; if (d) { const j = (i + d + b.length) % b.length; mostra(j); b[j].focus() } } }) }

/* ---------- escenes dels serveis ---------- */
const dorm = (ms) => new Promise((r) => setTimeout(r, ms)), a_punt = async () => { while (aturat || document.hidden) await dorm(300) }
const quanEsVegi = (el, f) => { if (quiet.matches) return; new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); f() } }, { threshold: .3 }).observe(el) }
if ($(".s-ia")) {
const pe = $(".e-peticions"), quantes = $(".quantes", pe), hores = $$("time", pe).map((h) => h.textContent) // en van entrant i ningú les respon
quanEsVegi(pe, async () => { const ul = $("ul", pe); for (let n = 4; ; ) { await dorm(2300); await a_punt(); const li = ul.lastElementChild; li.classList.remove("nou"); ul.prepend(li); void li.offsetWidth; li.classList.add("nou"); n = n > 11 ? 4 : n + 1; quantes.textContent = n; $$("time", ul).forEach((h, i) => (h.textContent = ["ara", ...hores][i])) } })
const ca = $(".e-calendari"), dies = $$(".mes i", ca), cita = dies.findIndex((d) => d.classList.contains("cita")), avis = $(".avis", ca), txt = $("b", avis), despres = txt.textContent // el dia passa i ningú se n'adona
quanEsVegi(ca, async () => { $(".mes", ca).classList.add("viu"); for (;;) for (let i = 4; i < 22; i++) { await a_punt(); dies.forEach((d, j) => { d.classList.toggle("passat", j < i); d.classList.toggle("avui", j === i) }); const tard = i > cita; avis.classList.toggle("encara", !tard); txt.textContent = tard ? despres : txt.dataset.abans; await dorm(i === 21 ? 3200 : 420) } })
const co = $(".e-copia"), camps = $$("dd", co), tx = camps.map((d) => d.textContent) // el mateix, escrit dues vegades
quanEsVegi(co, async () => { const m = tx.length / 2; for (;;) { await a_punt(); camps.forEach((d) => (d.textContent = "")); await dorm(600)
  for (let i = 0; i < tx.length; i++) { const d = camps[i]; d.classList.add("ara"); for (let n = 1; n <= tx[i].length; n++) { d.textContent = tx[i].slice(0, n); await dorm(38) } await dorm(260); d.classList.remove("ara"); if (i === m - 1) await dorm(500) } await dorm(3600) } })
const ia = $(".s-ia"), baf = $(".bafarada", ia), claus = ["preu", "canviar quatre finestres", "Vic"]
baf.innerHTML = claus.reduce((h, k) => h.replace(k, `<mark>${k}</mark>`), baf.innerHTML)
quanEsVegi(ia, async () => { const m = $$("mark", baf), dd = $$("dd", ia), tx = dd.map((d) => d.textContent), fi = $(".fi", ia)
  for (;;) { await a_punt(); m.forEach((x) => x.classList.remove("on")); dd.forEach((d) => (d.textContent = "")); fi.classList.add("no"); await dorm(1100)
    for (let i = 0; i < m.length; i++) { m[i].classList.add("on"); await dorm(380); for (let n = 1; n <= tx[i].length; n++) { dd[i].textContent = tx[i].slice(0, n); await dorm(24) } await dorm(420) }
    fi.classList.remove("no"); await dorm(5200) } })
const an = $(".s-analisi"), files = $$("li", an), compta = $(".compta", an), posaCompta = (n) => (compta.textContent = `${n}/${files.length}`)
files.forEach((f) => f.classList.add("fet")); posaCompta(files.length)
quanEsVegi(an, async () => { for (;;) { await a_punt(); files.forEach((f) => f.classList.remove("fet", "ara")); posaCompta(0); await dorm(700)
  for (let i = 0; i < files.length; i++) { files[i].classList.add("ara"); await dorm(850); files[i].classList.add("fet"); posaCompta(i + 1) } await dorm(4600) } })
fesTabs($(".pestanyes"))
// integracions: cúpula de línies; les dades baixen de cada eina al sistema
const cx = $(".s-connexio"), svg = $(".escena svg", cx), N = [[362, 100], [224, 180], [289, 270], [638, 100], [776, 180], [711, 270]]
let dom = ""; for (const k of [.25, .5, .75, 1]) dom += `<path d="M${500 - 460 * k} 420A${460 * k} 400 0 0 1 ${500 + 460 * k} 420"/>`
for (const y of [100, 180, 270, 345]) { const w = 460 * Math.sqrt(1 - ((420 - y) / 400) ** 2); dom += `<path d="M${500 - w} ${y}H${500 + w}"/>` }
svg.innerHTML = dom + '<path d="M500 20V420"/>' + N.map(([x, y], i) => `<path class="pols" data-i="${i}" pathLength="100" stroke-dasharray="14 200" stroke-dashoffset="14" d="M${x} ${y}H500V386"/>`).join("")
quanEsVegi(cx, async () => { for (let i = 0; ; i++) { await a_punt(); const va = (n, inv) => { const a = [{ strokeDashoffset: 14 }, { strokeDashoffset: -100 }]; return $(`.pols[data-i="${n}"]`, cx).animate(inv ? a.reverse() : a, { duration: 1300, easing: "ease-in-out" }).finished.catch(() => {}) }
  await Promise.all([va(i % 6), va((i + 3) % 6)]); await va((i * 2 + 1) % 6, true); await dorm(300) } })

/* ---------- aprovació d'exemple ---------- */
const ap = $(".aprova"), reg = JSON.parse(ap.dataset.registre), llista = $("ol", ap)
const fila = (nou) => ([h, q, x]) => { const li = document.createElement("li"); li.className = nou ? "nou" : ""; [h, q, x].forEach((s) => { const e = document.createElement("span"); e.textContent = s; li.append(e) }); llista.append(li) }
const va = (k) => { ap.classList.remove("si", "no"); if (k === "inici") llista.replaceChildren(); else ap.classList.add(k); reg[k].forEach(fila(k !== "inici")); $$("[data-va]", ap).forEach((b) => (b.hidden = (b.dataset.va === "inici") !== (k !== "inici"))) }
va("inici"); $$("[data-va]", ap).forEach((b) => (b.onclick = () => { va(b.dataset.va); $("[data-va]:not([hidden])", ap).focus({ focusVisible: false }) }))

}

/* ---------- vídeos: només es carrega i es mou el que es veu ---------- */
function videos() { $$("video").forEach((v) => { if (v.offsetParent && v.aLaVista && !aturat && !document.hidden) { if (v.paused) v.play().catch(() => {}) } else v.pause() }) }
const ullV = new IntersectionObserver((l) => { l.forEach((x) => (x.target.aLaVista = x.isIntersecting)); videos() }, { threshold: .25 })
$$("video").forEach((v) => { ullV.observe(v); v.loop = true }); document.addEventListener("visibilitychange", videos)

/* ---------- lletres que es barregen en passar-hi, com un codi ---------- */
if (!tactil && !quiet.matches) $$("[data-codi]").forEach((el) => { const tx = el.textContent, S = "ABCDEFabcdef0123456789_/:<>[]{}=+"; el.setAttribute("aria-label", tx)
  el.innerHTML = `<span class="fix" aria-hidden="true"></span><span class="viu" aria-hidden="true"></span>`; const viu = el.lastChild; el.firstChild.textContent = viu.textContent = tx; let r = 0
  const corre = () => { clearInterval(r); let k = 0; r = setInterval(() => { k++; viu.textContent = [...tx].map((c, i) => c === " " || i < k * tx.length / 7 - 2 ? c : Math.random() < .55 ? S[floor(Math.random() * S.length)] : c).join(""); if (k > 8) { clearInterval(r); viu.textContent = tx } }, 38) }
  const zona = el.closest("button,a") || el; zona.addEventListener("pointerenter", corre) })

/* ---------- menú de mòbil ---------- */
const obre = $(".obre"), menu = $("#menu"), nomMenu = obre.textContent
const mou = (v) => { menu.classList.toggle("on", v); obre.setAttribute("aria-expanded", v); obre.textContent = v ? obre.dataset.tanca : nomMenu }
obre.onclick = () => mou(!menu.classList.contains("on")); menu.onclick = (v) => v.target.closest("a") && mou(false); addEventListener("keydown", (v) => { if (v.key === "Escape" && menu.classList.contains("on")) { mou(false); obre.focus() } })

/* ---------- capçalera: es recull en una barra flotant quan es baixa ---------- */
const cap = $(".cap"), recull = () => cap.classList.toggle("baixa", scrollY > 40); addEventListener("scroll", recull, { passive: true }); recull()
})()
