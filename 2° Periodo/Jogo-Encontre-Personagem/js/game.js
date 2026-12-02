(() => {
  const $ = (id) => document.getElementById(id);
  const tabuleiro = $("tabuleiro");
  const anel = $("hint-highlight");
  const escuro = $("escuro");
  const overlay = $("overlay");
  const modalTitulo = $("modal-titulo");
  const modalTexto = $("modal-texto");
  const modalRegras = $("modal-regras");
  const modalResumo = $("modal-resumo");
  const modalElenco = $("modal-elenco");
  const btnComecar = $("btn-comecar");
  const btnReiniciar = $("btn-reiniciar");
  const btnDica = $("btn-dica");
  const btnPausa = $("btn-pausa");
  const btnSom = $("btn-som");
  const btnMusica = $("btn-musica");
  const grupoDif = $("grupo-dificuldade");
  const elTargetImg = $("target-img");
  const elTargetName = $("target-name");
  const elCena = $("cenario-nome");
  const elFase = $("fase-atual");
  const elPontos = $("pontuacao");
  const elRecorde = $("recorde");
  const elCombo = $("combo");
  const boxCombo = $("box-combo");
  const elTempo = $("tempo");
  const boxTempo = $("box-tempo");
  const barra = $("barra-tempo-fill");
  const elVidas = $("vidas");
  const elDicas = $("dicas-restantes");
  const elFeedback = $("feedback-msg");
  const banner = $("fase-banner");
  const bannerFase = $("banner-fase");
  const bannerCena = $("banner-cena");
  const bannerTag = $("banner-tag");

  const MASK = 40;
  const CORES = ["#ff4f9a", "#ffd93d", "#2fe3a5", "#4cc9f0", "#ffffff", "#8b7bff"];
  const reduzMovimento = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; // só para o confete
  const TELA_TOQUE = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  const lanterna = { x: 0, y: 0 };
  const toque = { ativo: false, x0: 0, y0: 0, moveu: false, dentro: false };

  const sons = {
    click: new Audio("assets/sounds/click.wav"),
    error: new Audio("assets/sounds/error.wav"),
    success: new Audio("assets/sounds/success.wav"),
    levelStart: new Audio("assets/sounds/level_start.wav"),
    levelComplete: new Audio("assets/sounds/level_complete.wav")
  };
  const musicaFundo = new Audio("assets/music/ambient_relax.wav");
  musicaFundo.loop = true;
  musicaFundo.volume = 0.3;

  const estado = {
    dif: "medio",
    modo: "inicio", // inicio | jogando | pausa | fim
    fase: 1,
    pontos: 0,
    recorde: 0,
    vidas: 3,
    vidasMax: 3,
    combo: 0,
    dicas: 0,
    tempoMax: 30,
    tempoRest: 30,
    bloqueado: true,
    somAtivo: true,
    musicaAtiva: true,
    nivel: null,
    itens: [],
    alvo: null,
    dicaAtiva: null,
    inicioFase: 0
  };
  let W = 900, H = 520;
  let timeoutsFase = [];

  // ---------- utilidades ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chave = () => `encontre_personagem_recorde_v2_${estado.dif}`;
  const lerRecorde = () => { try { return Number(localStorage.getItem(chave()) || 0); } catch (_) { return 0; } };
  const gravarRecorde = () => { try { localStorage.setItem(chave(), String(estado.recorde)); } catch (_) {} };
  const cfg = () => DIFICULDADES[estado.dif];
  const depois = (fn, ms) => { const id = setTimeout(fn, ms); timeoutsFase.push(id); return id; };
  const limparTimeouts = () => { timeoutsFase.forEach(clearTimeout); timeoutsFase = []; };

  function tocarSom(nome) {
    if (!estado.somAtivo) return;
    const a = sons[nome];
    if (!a) return;
    try { a.currentTime = 0; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  }
  function atualizarMusica() {
    if (estado.musicaAtiva && estado.modo === "jogando") {
      const p = musicaFundo.play(); if (p && p.catch) p.catch(() => {});
    } else musicaFundo.pause();
  }

  // ---------- nível (cresce com a fase) ----------
  function calcularNivel(c, fase) {
    const f = fase - 1;
    const t = Math.min(1, f / 10);
    const apagao = fase >= c.apagaoACada && fase % c.apagaoACada === 0;
    const move = fase >= c.moveAPartirDe;
    return {
      itens: Math.min(c.itensMax, c.itensBase + f * c.itensPorFase),
      tamanho: Math.max(c.tamanhoMin, c.tamanho - f * 1.5),
      tempo: Math.max(c.tempoMin, c.tempoBase + f * c.tempoPorFase) + (apagao ? 8 : 0),
      impostores: c.impostorIni + (c.impostorFim - c.impostorIni) * t,
      variantes: Math.min(IMPOSTOR_ORDEM.length, c.varIni + Math.floor(f / 2)),
      move,
      fracMove: move ? Math.min(1, 0.45 + 0.1 * (fase - c.moveAPartirDe)) : 0,
      velocidade: (24 + Math.min(f, 12) * 5) * c.velocidade,
      apagao,
      raio: Math.max(72, 150 - f * 3),
      dicaTam: Math.max(120, 230 - f * 8),
      visivelMin: Math.max(0.3, 0.6 - 0.03 * fase)
    };
  }

  // ---------- HUD ----------
  const CORACAO = '<svg class="coracao" viewBox="0 0 32 29" aria-hidden="true"><path d="M16 27C6 19 2 14 2 9a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-4 10-14 18z"/></svg>';
  function desenharVidas(bateu) {
    elVidas.innerHTML = "";
    for (let i = 0; i < estado.vidasMax; i++) {
      const d = document.createElement("span");
      d.innerHTML = CORACAO;
      const svg = d.firstChild;
      if (i >= estado.vidas) svg.classList.add("perdido");
      if (bateu && i === estado.vidas) svg.classList.add("bate");
      elVidas.appendChild(svg);
    }
    elVidas.setAttribute("aria-label", `${estado.vidas} de ${estado.vidasMax} vidas`);
  }
  function atualizarHUD() {
    elFase.textContent = estado.fase;
    elPontos.textContent = estado.pontos;
    elRecorde.textContent = estado.recorde;
    const mult = 1 + Math.min(2, estado.combo * 0.25);
    elCombo.textContent = `x${mult.toFixed(mult % 1 ? 2 : 0).replace(/0$/, "")}`;
    boxCombo.classList.toggle("quente", estado.combo >= 2);
    elDicas.textContent = estado.dicas;
    btnDica.disabled = estado.modo !== "jogando" || estado.dicas <= 0 || estado.bloqueado || !!estado.dicaAtiva;
    btnPausa.disabled = estado.modo !== "jogando" && estado.modo !== "pausa";
    btnPausa.textContent = estado.modo === "pausa" ? "Continuar" : "Pausar";
  }
  function atualizarTempo() {
    const t = Math.max(0, estado.tempoRest);
    elTempo.textContent = t < 10 ? `${t.toFixed(1)}s` : `${Math.ceil(t)}s`;
    const p = estado.tempoMax ? t / estado.tempoMax : 0;
    barra.style.transform = `scaleX(${p})`;
    barra.className = p < 0.2 ? "pouco" : p < 0.45 ? "medio" : "";
    boxTempo.classList.toggle("baixo", t <= 8 && estado.modo === "jogando");
  }
  const msg = (t) => { elFeedback.textContent = t; };

  // ---------- cenário ----------
  function montarCenario(cena) {
    tabuleiro.style.background = cena.fundo;
    document.documentElement.style.setProperty("--cena", cena.cor);
    elCena.textContent = cena.nome;
    if (cena.estrelas) {
      for (let i = 0; i < 46; i++) {
        const e = document.createElement("span");
        e.className = "estrela";
        const s = rnd(1.5, 4);
        e.style.cssText = `left:${rnd(0, 100)}%;top:${rnd(0, 100)}%;width:${s}px;height:${s}px;animation-delay:${rnd(-3, 0)}s`;
        tabuleiro.appendChild(e);
      }
    }
    for (let i = 0; i < 20; i++) {
      const d = document.createElement("span");
      d.className = "decor";
      d.textContent = cena.decoracoes[i % cena.decoracoes.length];
      const longe = Math.random() < 0.5;
      d.style.left = `${rnd(0, 96)}%`;
      d.style.top = `${rnd(0, 92)}%`;
      d.style.fontSize = `${longe ? rnd(1.4, 2.2) : rnd(2.6, 4.2)}rem`;
      d.style.opacity = longe ? "0.3" : "0.42";
      if (longe) d.style.filter = "blur(1.2px)";
      d.style.transform = `rotate(${Math.floor(rnd(-25, 25))}deg)`;
      tabuleiro.appendChild(d);
    }
  }

  // ---------- geometria dos itens ----------
  function paraLocal(it, px, py) {
    const cx = it.x + it.size / 2, cy = it.y + it.size / 2;
    const dx = px - cx, dy = py - cy;
    const r = (it.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const lx = (dx * c + dy * s) * it.flip;
    const ly = -dx * s + dy * c;
    return [lx / it.size + 0.5, ly / it.size + 0.5];
  }
  function paraTabuleiro(it, u, v) {
    const r = (it.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const lx = (u - 0.5) * it.size * it.flip, ly = (v - 0.5) * it.size;
    return [it.x + it.size / 2 + lx * c - ly * s, it.y + it.size / 2 + lx * s + ly * c];
  }
  function solido(it, px, py, folga) {
    const [u, v] = paraLocal(it, px, py);
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
    const cx = Math.floor(u * MASK), cy = Math.floor(v * MASK);
    const m = it.mask;
    if (m[cy * MASK + cx] === "1") return true;
    if (!folga) return false;
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cx + ox, y = cy + oy;
      if (x >= 0 && y >= 0 && x < MASK && y < MASK && m[y * MASK + x] === "1") return true;
    }
    return false;
  }
  function itemNoPonto(px, py, folga) {
    const lista = estado.itens;
    for (let i = lista.length - 1; i >= 0; i--) {
      if (solido(lista[i], px, py, folga)) return lista[i];
    }
    return null;
  }
  function desenhar(it) {
    it.el.style.transform = `translate3d(${it.x.toFixed(1)}px,${it.y.toFixed(1)}px,0) rotate(${it.rot}deg) scaleX(${it.flip})`;
  }
  function visibilidadeAlvo(it) {
    let total = 0, vis = 0;
    for (let i = 0; i < it.mask.length; i += 23) {
      if (it.mask[i] !== "1") continue;
      const u = ((i % MASK) + 0.5) / MASK, v = (Math.floor(i / MASK) + 0.5) / MASK;
      const [bx, by] = paraTabuleiro(it, u, v);
      total++;
      if (itemNoPonto(bx, by, false) === it) vis++;
    }
    return total ? vis / total : 1;
  }

  // ---------- montagem da fase ----------
  function criarItem(personagem, variacao, nivel, alvo, impostor) {
    const size = nivel.tamanho * rnd(0.92, 1.12);
    const el = document.createElement("div");
    el.className = "item";
    el.style.width = el.style.height = `${size}px`;
    const img = document.createElement("img");
    img.src = `${personagem.pasta}${variacao}.png`;
    img.alt = "";
    img.draggable = false;
    el.appendChild(img);
    const it = {
      el, size, alvo, impostor, mask: personagem.mascara, char: personagem,
      x: rnd(8, Math.max(9, W - size - 8)), y: rnd(8, Math.max(9, H - size - 8)),
      rot: Math.round(rnd(-14, 14)), flip: Math.random() > 0.5 ? -1 : 1,
      z: 0, mov: false, vx: 0, vy: 0
    };
    if (nivel.move && Math.random() < nivel.fracMove) {
      it.mov = true;
      const ang = rnd(0, Math.PI * 2), v = nivel.velocidade * rnd(0.55, 1.35);
      it.vx = Math.cos(ang) * v; it.vy = Math.sin(ang) * v;
    }
    return it;
  }

  function montarFase(opcoes = {}) {
    limparTimeouts();
    const c = cfg();
    const nivel = calcularNivel(c, estado.fase);
    const cena = CENARIOS[(estado.fase - 1) % CENARIOS.length];
    estado.nivel = nivel;
    estado.bloqueado = true;
    estado.dicaAtiva = null;
    estado.itens = [];

    tabuleiro.innerHTML = "";
    tabuleiro.appendChild(anel);
    tabuleiro.appendChild(escuro);
    anel.classList.add("hidden");
    escuro.classList.toggle("hidden", !nivel.apagao);
    escuro.style.setProperty("--raio", `${nivel.raio}px`);
    escuro.style.setProperty("--x", "50%");
    escuro.style.setProperty("--y", "50%");
    W = tabuleiro.clientWidth || 900;
    H = tabuleiro.clientHeight || 520;
    lanterna.x = W / 2; lanterna.y = H / 2;
    toque.ativo = false;
    // no apagão o dedo arrasta a lanterna, então o navegador não pode rolar a página
    tabuleiro.style.touchAction = nivel.apagao ? "none" : "";
    montarCenario(cena);

    const alvoChar = pick(PERSONAGENS);
    elTargetImg.src = `${alvoChar.pasta}v0.png`;
    elTargetImg.alt = alvoChar.nome;
    elTargetName.textContent = alvoChar.nome;
    elTargetImg.classList.remove("troca");
    void elTargetImg.offsetWidth;
    elTargetImg.classList.add("troca");

    const outros = PERSONAGENS.filter((p) => p.id !== alvoChar.id);
    const total = nivel.itens;
    const nImp = Math.round((total - 1) * nivel.impostores);
    const variantesImp = IMPOSTOR_ORDEM.slice(0, nivel.variantes);
    const lista = [];

    for (let i = 0; i < nImp; i++) lista.push(criarItem(alvoChar, pick(variantesImp), nivel, false, true));
    for (let i = 0; i < total - 1 - nImp; i++) {
      const outro = pick(outros);
      const v = estado.fase >= 3 && Math.random() < 0.5 ? pick(VARIACOES) : "v0";
      lista.push(criarItem(outro, v, nivel, false, false));
    }
    const alvo = criarItem(alvoChar, "v0", nivel, true, false);
    lista.push(alvo);

    // ordem de empilhamento aleatória
    for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
    lista.forEach((it, i) => { it.z = i + 1; it.el.style.zIndex = String(it.z); });
    estado.itens = lista;
    estado.alvo = alvo;

    // o alvo não pode ficar quase todo escondido
    for (let t = 0; t < 40; t++) {
      if (visibilidadeAlvo(alvo) >= nivel.visivelMin) break;
      alvo.x = rnd(8, Math.max(9, W - alvo.size - 8));
      alvo.y = rnd(8, Math.max(9, H - alvo.size - 8));
    }

    lista.forEach((it) => { desenhar(it); tabuleiro.appendChild(it.el); });

    estado.tempoMax = nivel.tempo;
    estado.tempoRest = nivel.tempo;
    atualizarTempo();
    atualizarHUD();

    const tag = nivel.apagao ? (TELA_TOQUE ? "Apagão! Arraste a lanterna e toque dentro dela" : "Apagão! Só a lanterna ilumina") : nivel.move && estado.fase === cfg().moveAPartirDe ? "Agora eles se mexem" : opcoes.tag || "";
    mostrarBanner(`Fase ${estado.fase}`, cena.nome, tag, () => {
      estado.bloqueado = false;
      estado.inicioFase = performance.now();
      atualizarHUD();
    });
  }

  function mostrarBanner(titulo, sub, tag, fim) {
    bannerFase.textContent = titulo;
    bannerCena.textContent = sub;
    bannerTag.textContent = tag;
    banner.classList.remove("hidden");
    const card = banner.firstElementChild;
    card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
    tocarSom("levelStart");
    depois(() => { banner.classList.add("hidden"); fim(); }, tag ? 1700 : 1250);
  }

  // ---------- jogo ----------
  function iniciarJogo() {
    limparTimeouts();
    const c = cfg();
    estado.modo = "jogando";
    estado.fase = 1;
    estado.pontos = 0;
    estado.combo = 0;
    estado.vidasMax = estado.vidas = c.vidas;
    estado.dicas = c.dicas;
    estado.recorde = lerRecorde();
    estado.recordeInicial = estado.recorde;
    overlay.classList.add("hidden");
    modalResumo.classList.add("hidden");
    msg("Boa sorte! Impostores têm a cor trocada.");
    desenharVidas();
    atualizarMusica();
    montarFase();
  }

  function acertar(px, py) {
    estado.bloqueado = true;
    const c = cfg();
    const tempoGasto = (performance.now() - estado.inicioFase) / 1000;
    const mult = 1 + Math.min(2, estado.combo * 0.25);
    const base = 100 + estado.fase * 25 + Math.round(estado.tempoRest * 10);
    const ganho = Math.round(base * mult);
    estado.combo += 1;
    estado.pontos += ganho;
    if (estado.pontos > estado.recorde) { estado.recorde = estado.pontos; gravarRecorde(); }
    tocarSom(estado.fase % 5 === 0 ? "levelComplete" : "success");
    msg(`Achou em ${tempoGasto.toFixed(1)}s! +${ganho} pontos${mult > 1 ? ` (bônus x${mult.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")})` : ""}`);

    anel.classList.add("hidden");
    estado.dicaAtiva = null;
    estado.itens.forEach((it) => {
      if (it === estado.alvo) { it.el.classList.add("achado"); return; }
      it.el.classList.add("sai");
      const a = Math.random() * Math.PI * 2;
      it.el.style.transform = `translate3d(${(it.x + Math.cos(a) * 160).toFixed(0)}px,${(it.y + Math.sin(a) * 160 + 120).toFixed(0)}px,0) rotate(${it.rot + rnd(-60, 60)}deg) scaleX(${it.flip})`;
    });
    estado.itens = [estado.alvo];
    marcaClique(px, py, `+${ganho}`, true);
    confete(px, py);
    atualizarHUD();
    depois(() => {
      estado.fase += 1;
      montarFase();
    }, 1100);
  }

  function errar(px, py) {
    const c = cfg();
    tocarSom("error");
    estado.combo = 0;
    estado.tempoRest = Math.max(0, estado.tempoRest - c.penalidade);
    msg(`Esse não é o certo. -${c.penalidade}s e o combo zerou.`);
    tabuleiro.classList.remove("treme"); void tabuleiro.offsetWidth; tabuleiro.classList.add("treme");
    marcaClique(px, py, `-${c.penalidade}s`, false);
    atualizarTempo();
    atualizarHUD();
    if (estado.tempoRest <= 0) tempoEsgotado();
  }

  function tempoEsgotado() {
    if (estado.bloqueado) return;
    estado.bloqueado = true;
    estado.combo = 0;
    estado.vidas -= 1;
    tocarSom("error");
    desenharVidas(true);
    atualizarTempo();
    // mostra onde o personagem estava
    posicionarAnel(estado.alvo, 90);
    estado.dicaAtiva = null;
    if (estado.vidas <= 0) {
      msg("Acabaram as vidas.");
      depois(finalizarJogo, 1500);
    } else {
      msg(`Tempo esgotado. Você perdeu uma vida e restam ${estado.vidas}.`);
      depois(() => montarFase({ tag: "Mais uma chance" }), 1600);
    }
    atualizarHUD();
  }

  function posicionarAnel(alvo, diam, ox = 0, oy = 0) {
    const cx = alvo.x + alvo.size / 2 + ox, cy = alvo.y + alvo.size / 2 + oy;
    anel.style.width = anel.style.height = `${diam}px`;
    anel.style.left = `${cx - diam / 2}px`;
    anel.style.top = `${cy - diam / 2}px`;
    anel.classList.remove("hidden");
  }

  function usarDica() {
    if (estado.modo !== "jogando" || estado.bloqueado || estado.dicas <= 0 || estado.dicaAtiva) return;
    estado.dicas -= 1;
    estado.combo = 0;
    tocarSom("click");
    const diam = estado.nivel.dicaTam;
    const folga = Math.max(0, diam / 2 - estado.alvo.size / 2 - 10);
    const a = Math.random() * Math.PI * 2, d = Math.random() * folga;
    estado.dicaAtiva = { diam, ox: Math.cos(a) * d, oy: Math.sin(a) * d };
    posicionarAnel(estado.alvo, diam, estado.dicaAtiva.ox, estado.dicaAtiva.oy);
    msg("Dica ativada: ele está dentro do círculo, mas não no centro. O combo zerou.");
    atualizarHUD();
  }

  function finalizarJogo() {
    estado.modo = "fim";
    estado.bloqueado = true;
    atualizarMusica();
    const novo = estado.pontos > 0 && estado.pontos > estado.recordeInicial;
    modalElenco.classList.remove("hidden");
    modalTitulo.textContent = "Fim de jogo";
    modalTexto.textContent = `Você chegou até a fase ${estado.fase} no modo ${cfg().nome}.`;
    modalRegras.classList.add("hidden");
    modalResumo.innerHTML = `<div>Pontuação: <strong>${estado.pontos}</strong></div><div>Recorde (${cfg().nome}): <strong>${estado.recorde}</strong></div>${novo ? '<div class="novo">Novo recorde!</div>' : ""}`;
    modalResumo.classList.remove("hidden");
    btnComecar.textContent = "Jogar de novo";
    overlay.classList.remove("hidden");
    atualizarHUD();
  }

  function pausar() {
    if (estado.modo !== "jogando") return;
    estado.modo = "pausa";
    atualizarMusica();
    modalTitulo.textContent = "Jogo pausado";
    modalTexto.textContent = "O tempo está parado. Continue quando estiver pronto.";
    modalRegras.classList.add("hidden");
    modalResumo.classList.add("hidden");
    btnComecar.textContent = "Continuar";
    overlay.classList.remove("hidden");
    atualizarHUD();
  }
  function retomar() {
    estado.modo = "jogando";
    overlay.classList.add("hidden");
    atualizarMusica();
    atualizarHUD();
  }

  // ---------- efeitos ----------
  function marcaClique(px, py, texto, ok) {
    const s = document.createElement("span");
    s.className = "marca-clique" + (ok ? " ok" : "");
    s.textContent = texto;
    s.style.left = `${px}px`; s.style.top = `${py}px`;
    tabuleiro.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
  function confete(px, py) {
    if (reduzMovimento) return;
    for (let i = 0; i < 30; i++) {
      const p = document.createElement("span");
      p.className = "confete";
      p.style.left = `${px}px`; p.style.top = `${py}px`;
      p.style.background = pick(CORES);
      tabuleiro.appendChild(p);
      const a = rnd(0, Math.PI * 2), d = rnd(70, 230);
      p.animate([
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 90}px) rotate(${rnd(-540, 540)}deg)`, opacity: 0 }
      ], { duration: rnd(700, 1100), easing: "cubic-bezier(.1,.7,.4,1)" }).onfinish = () => p.remove();
    }
  }

  // ---------- laço principal ----------
  let ultimo = performance.now();
  function laco(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    if (estado.modo === "jogando" && !estado.bloqueado) {
      estado.tempoRest -= dt;
      atualizarTempo();
      if (estado.tempoRest <= 0) { estado.tempoRest = 0; atualizarTempo(); tempoEsgotado(); }
      else if (estado.nivel && estado.nivel.move) moverItens(dt);
      if (estado.dicaAtiva && estado.nivel.move && !estado.bloqueado) {
        posicionarAnel(estado.alvo, estado.dicaAtiva.diam, estado.dicaAtiva.ox, estado.dicaAtiva.oy);
      }
    }
    requestAnimationFrame(laco);
  }
  function moverItens(dt) {
    const m = 6;
    for (const it of estado.itens) {
      if (!it.mov) continue;
      it.x += it.vx * dt; it.y += it.vy * dt;
      const maxX = W - it.size - m, maxY = H - it.size - m;
      if (it.x < m) { it.x = m; it.vx = Math.abs(it.vx); }
      else if (it.x > maxX) { it.x = Math.max(m, maxX); it.vx = -Math.abs(it.vx); }
      if (it.y < m) { it.y = m; it.vy = Math.abs(it.vy); }
      else if (it.y > maxY) { it.y = Math.max(m, maxY); it.vy = -Math.abs(it.vy); }
      desenhar(it);
    }
  }

  // ---------- entrada ----------
  function pontoDoEvento(ev) {
    const r = tabuleiro.getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top];
  }
  function moverLanterna(x, y) {
    lanterna.x = x; lanterna.y = y;
    escuro.style.setProperty("--x", `${x}px`);
    escuro.style.setProperty("--y", `${y}px`);
  }
  function tentar(x, y) {
    const it = itemNoPonto(x, y, true);
    if (it && it.alvo) acertar(x, y);
    else errar(x, y);
  }
  const emApagao = () => !!(estado.nivel && estado.nivel.apagao);

  tabuleiro.addEventListener("pointermove", (ev) => {
    if (!emApagao()) return;
    const [x, y] = pontoDoEvento(ev);
    if (ev.pointerType === "mouse") { moverLanterna(x, y); return; }
    // toque/caneta: arrastar move a lanterna e nunca conta como tentativa
    if (!toque.ativo) return;
    if (Math.hypot(x - toque.x0, y - toque.y0) > 10) toque.moveu = true;
    if (toque.moveu) moverLanterna(x, y);
  });
  tabuleiro.addEventListener("pointerdown", (ev) => {
    const [x, y] = pontoDoEvento(ev);
    if (ev.pointerType === "mouse") {
      if (ev.button > 0) return;
      if (emApagao()) moverLanterna(x, y);
      if (estado.modo === "jogando" && !estado.bloqueado) tentar(x, y);
      return;
    }
    if (estado.modo !== "jogando" || estado.bloqueado) return;
    if (!emApagao()) { tentar(x, y); return; }
    // apagão no toque: encostar só prepara; a tentativa acontece ao soltar
    toque.ativo = true; toque.moveu = false; toque.x0 = x; toque.y0 = y;
    toque.dentro = Math.hypot(x - lanterna.x, y - lanterna.y) <= estado.nivel.raio * 0.8;
    try { tabuleiro.setPointerCapture(ev.pointerId); } catch (_) {}
  });
  const soltar = (ev) => {
    if (ev.pointerType === "mouse" || !toque.ativo) return;
    toque.ativo = false;
    if (ev.type === "pointercancel" || toque.moveu || estado.modo !== "jogando" || estado.bloqueado) return;
    const [x, y] = pontoDoEvento(ev);
    // toque dentro da lanterna = escolher; toque fora = só leva a lanterna até lá
    if (toque.dentro) tentar(x, y); else moverLanterna(x, y);
  };
  tabuleiro.addEventListener("pointerup", soltar);
  tabuleiro.addEventListener("pointercancel", soltar);

  btnComecar.addEventListener("click", () => {
    tocarSom("click");
    if (estado.modo === "pausa") retomar(); else iniciarJogo();
  });
  btnReiniciar.addEventListener("click", () => { tocarSom("click"); iniciarJogo(); });
  btnDica.addEventListener("click", usarDica);
  btnPausa.addEventListener("click", () => {
    tocarSom("click");
    if (estado.modo === "pausa") retomar(); else pausar();
  });
  btnSom.addEventListener("click", () => {
    estado.somAtivo = !estado.somAtivo;
    btnSom.textContent = estado.somAtivo ? "Efeitos: sim" : "Efeitos: não";
    if (estado.somAtivo) tocarSom("click");
  });
  btnMusica.addEventListener("click", () => {
    estado.musicaAtiva = !estado.musicaAtiva;
    btnMusica.textContent = estado.musicaAtiva ? "Música: sim" : "Música: não";
    tocarSom("click");
    atualizarMusica();
  });
  grupoDif.addEventListener("click", (ev) => {
    const b = ev.target.closest(".seg");
    if (!b) return;
    tocarSom("click");
    estado.dif = b.dataset.d;
    grupoDif.querySelectorAll(".seg").forEach((s) => s.setAttribute("aria-checked", String(s === b)));
    estado.recorde = lerRecorde();
    elRecorde.textContent = estado.recorde;
    if (estado.modo === "jogando" || estado.modo === "pausa") iniciarJogo();
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pausar(); });
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" || ev.key.toLowerCase() === "p") {
      if (estado.modo === "jogando") pausar(); else if (estado.modo === "pausa") retomar();
    }
  });
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      W = tabuleiro.clientWidth || W; H = tabuleiro.clientHeight || H;
      for (const it of estado.itens) {
        it.x = Math.min(it.x, Math.max(6, W - it.size - 6));
        it.y = Math.min(it.y, Math.max(6, H - it.size - 6));
        desenhar(it);
      }
    }).observe(tabuleiro);
  }

  // ---------- início ----------
  modalElenco.innerHTML = PERSONAGENS.map((p) => `<img src="${p.pasta}v0.png" alt="" />`).join("");
  estado.recorde = lerRecorde();
  montarCenario(CENARIOS[0]);
  desenharVidas();
  atualizarTempo();
  atualizarHUD();
  requestAnimationFrame(laco);

  if (location.hash === "#debug") window.__jogo = { estado, W: () => W, H: () => H, tabuleiro };
})();
