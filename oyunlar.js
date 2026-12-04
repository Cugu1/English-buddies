// English Buddies – Duolingo tarzı oyunlar
// Kelime defterindeki (deck) kelimeler, phrasal verb'ler ve kalıplarla 10 soruluk dersler.
// index.html'deki store, today, PHRASAL, speak, speakAccent, $ ve updateDue'yu kullanır.
(() => {
  const GOAL = 50;             // günlük XP hedefi
  const HEARTS = 3;
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = a => [...new Set(a)];
  const norm = s => String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim();
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function lev(a, b) { // iki kelime arasındaki harf farkı
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  // Hazır Amerikan / İngiliz farkları (yapay zekanın ürettikleri de eklenir)
  const USUK = [
    ["I'll see you on the weekend.", "I'll see you at the weekend.", "Hafta sonu: 🇺🇸 on the weekend, 🇬🇧 at the weekend."],
    ["Have you gotten the tickets yet?", "Have you got the tickets yet?", "'get' fiilinin 3. hali 🇺🇸 gotten, 🇬🇧 got."],
    ["Do you have a pen?", "Have you got a pen?", "Sahip olmak sorusu: 🇬🇧 'Have you got' çok yaygın."],
    ["I live in an apartment downtown.", "I live in a flat in the city centre.", "Daire: 🇺🇸 apartment, 🇬🇧 flat. Şehir merkezi: downtown / city centre."],
    ["Let's take the subway.", "Let's take the tube.", "Metro: 🇺🇸 subway, 🇬🇧 tube / underground."],
    ["Can I get the check, please?", "Can I have the bill, please?", "Hesap: 🇺🇸 check, 🇬🇧 bill."],
    ["I guess you're right.", "I reckon you're right.", "Sanırım: 🇺🇸 I guess, 🇬🇧 I reckon (günlük konuşma)."],
    ["My favorite color is gray.", "My favourite colour is grey.", "Yazım: 🇺🇸 -or / gray, 🇬🇧 -our / grey."],
    ["We're standing in line.", "We're queuing.", "Sırada beklemek: 🇺🇸 stand in line, 🇬🇧 queue."],
    ["I need to take out the trash.", "I need to take out the rubbish.", "Çöp: 🇺🇸 trash / garbage, 🇬🇧 rubbish."],
    ["I'm on vacation next week.", "I'm on holiday next week.", "Tatil: 🇺🇸 vacation, 🇬🇧 holiday."],
    ["Did you eat yet?", "Have you eaten yet?", "🇺🇸 'yet' ile geçmiş zaman sık, 🇬🇧 present perfect tercih edilir."],
    ["I'll call you on my cell phone.", "I'll ring you on my mobile.", "Cep telefonu: 🇺🇸 cell phone, 🇬🇧 mobile. Aramak: call / ring."],
    ["Can you fill out this form?", "Can you fill in this form?", "Form doldurmak: 🇺🇸 fill out, 🇬🇧 fill in."],
    ["The movie theater is next to the parking lot.", "The cinema is next to the car park.", "Sinema: theater / cinema. Otopark: parking lot / car park."],
    ["She's in the hospital.", "She's in hospital.", "🇬🇧 'in hospital' artikelsiz kullanılır."],
    ["I'll write you soon.", "I'll write to you soon.", "🇺🇸 'write someone', 🇬🇧 'write to someone'."],
    ["It's a quarter after five.", "It's a quarter past five.", "Saat: 🇺🇸 after, 🇬🇧 past."],
  ].map(([us, uk, diff]) => ({ us, uk, diff }));

  // ---------- XP ve seri ----------
  function xpState() {
    const x = store.get("xp", { day: today(), today: 0, total: 0 });
    if (x.day !== today()) { x.day = today(); x.today = 0; }
    return x;
  }
  function streakCount() {
    const s = store.get("streak", { last: -1, count: 0 });
    return s.last >= today() - 1 ? s.count : 0;
  }
  function addXp(n) {
    const x = xpState(); x.today += n; x.total += n; store.set("xp", x);
    const s = store.get("streak", { last: -1, count: 0 });
    if (s.last !== today()) { s.count = s.last === today() - 1 ? s.count + 1 : 1; s.last = today(); store.set("streak", s); }
    updateStats();
  }
  function updateStats() {
    const x = xpState();
    $("stats").textContent = `🔥 ${streakCount()}  ⭐ ${x.today} XP`;
    $("goalText").textContent = `${Math.min(x.today, GOAL)} / ${GOAL} XP`;
    $("goalBar").style.width = Math.min(100, x.today / GOAL * 100) + "%";
  }

  // ---------- Sesler ----------
  let ac = null;
  function tone(ok) {
    try {
      ac = ac || new AudioContext();
      const notes = ok ? [660, 880] : [220, 170];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f; o.type = ok ? "sine" : "square";
        g.gain.setValueAtTime(0.08, ac.currentTime + i * 0.12); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.12 + 0.18);
        o.connect(g).connect(ac.destination); o.start(ac.currentTime + i * 0.12); o.stop(ac.currentTime + i * 0.12 + 0.2);
      });
    } catch {}
  }

  // ---------- Soru havuzu ----------
  function pool() {
    const deck = store.get("deck", []).filter(d => d.w && d.tr);
    if (deck.length >= 12) return deck;
    const extra = PHRASAL.map(p => ({ w: p[0], tr: p[1], ex: p[2], type: "phrasal", lvl: "B1", extra: true }))
      .filter(e => !deck.some(d => d.w.toLowerCase() === e.w.toLowerCase()));
    return [...deck, ...shuffle(extra).slice(0, 20)];
  }
  function pickItems(n, list) { // önce tekrar zamanı gelenler, sonra karışık
    const t = today();
    const due = list.filter(d => d.due != null && d.due <= t);
    return [...shuffle(due), ...shuffle(list.filter(d => !due.includes(d)))].slice(0, n);
  }
  function usukBank() { return [...store.get("usukBank", []), ...USUK]; }

  function makeQ(kind, item, all) {
    const others = shuffle(all.filter(d => d.w.toLowerCase() !== item.w.toLowerCase()));
    const enOpts = () => shuffle([item.w, ...uniq(others.map(o => o.w)).slice(0, 3)]);
    if (kind === "fill") {
      const re = new RegExp(`\\b${esc(item.w)}\\b`, "i");
      if (!item.ex || !re.test(item.ex)) kind = "reverse";
      else return { kind, item, label: "Boşluğu doldur", text: item.ex.replace(re, "_____"), options: enOpts(), answer: item.w };
    }
    if (kind === "build") {
      const words = (item.ex || "").split(/\s+/).filter(Boolean);
      if (words.length < 3 || words.length > 14) kind = "reverse";
      else return { kind, item, label: "Cümleyi doğru sıraya koy", text: `İpucu: ${item.w} = ${item.tr}`, words: shuffle(words), answer: item.ex };
    }
    if (kind === "listen") return { kind, item, label: "Dinle ve yaz", text: "Duyduğun kelimeyi/ifadeyi yaz", answer: item.w };
    if (kind === "meaning") return { kind, item, label: "Anlamını seç", text: `“${item.w}”`,
      options: shuffle([item.tr, ...uniq(others.map(o => o.tr)).filter(t => t !== item.tr).slice(0, 3)]), answer: item.tr };
    return { kind: "reverse", item, label: "İngilizcesini seç", text: `“${item.tr}”`, options: enOpts(), answer: item.w };
  }
  function makeUsuk(pair) {
    const v = Math.random() < 0.5 ? "us" : "uk";
    return { kind: "usuk", pair, v, label: "Bu cümle hangi İngilizce?", text: pair[v],
      options: ["🇺🇸 Amerikan", "🇬🇧 İngiliz"], answer: v === "us" ? "🇺🇸 Amerikan" : "🇬🇧 İngiliz" };
  }
  function buildSession(mode) {
    const all = pool();
    if (mode === "usuk") return shuffle(usukBank()).slice(0, 10).map(makeUsuk);
    if (mode === "build") return pickItems(8, all.filter(d => d.ex)).map(it => makeQ("build", it, all));
    if (mode === "listen") return pickItems(8, all).map(it => makeQ("listen", it, all));
    const kinds = ["meaning", "reverse", "fill", "build", "listen", "meaning", "fill", "reverse"];
    const qs = pickItems(8, all).map((it, i) => makeQ(kinds[i % kinds.length], it, all));
    shuffle(usukBank()).slice(0, 2).forEach(p => qs.push(makeUsuk(p)));
    return shuffle(qs);
  }

  // ---------- Oyun akışı ----------
  let S = null;
  function home() {
    S = null;
    $("gamePlay").classList.add("hidden"); $("gameHome").classList.remove("hidden");
    updateStats();
  }
  function start(mode) {
    const qs = buildSession(mode);
    if (!qs.length) { alert("Önce Mia veya Leo ile biraz konuş ya da günlük derse bak, kelimelerin oluşsun."); return; }
    S = { qs, i: 0, hearts: HEARTS, done: 0, total: qs.length, xp: 0, retried: new Set() };
    $("gameHome").classList.add("hidden"); $("gamePlay").classList.remove("hidden");
    show();
  }
  let selected = null, checked = false;
  function setReady(v) { $("gameCheck").disabled = !v; }
  function show() {
    const q = S.qs[S.i];
    selected = null; checked = false;
    $("hearts").textContent = "❤️".repeat(S.hearts) + "🤍".repeat(HEARTS - S.hearts);
    $("gameBar").style.width = (S.done / S.total * 100) + "%";
    $("qType").textContent = q.label;
    $("qText").textContent = q.text;
    $("feedback").className = "feedback hidden";
    $("gameCheck").textContent = "KONTROL ET"; setReady(false);
    const body = $("qBody"); body.innerHTML = "";

    if (q.options) {
      const box = document.createElement("div"); box.className = "opts";
      q.options.forEach(o => {
        const b = document.createElement("button"); b.className = "opt"; b.textContent = o;
        b.onclick = () => { if (checked) return; box.querySelectorAll(".opt").forEach(x => x.classList.remove("sel")); b.classList.add("sel"); selected = o; setReady(true); };
        box.appendChild(b);
      });
      body.appendChild(box);
      if (q.kind === "usuk") speakAccent(q.text, q.v === "us" ? "en-US" : "en-GB");
      if (q.kind === "meaning") speak(q.item.w, "mia");
    } else if (q.kind === "build") {
      const line = document.createElement("div"); line.className = "chips answer-line";
      const bank = document.createElement("div"); bank.className = "chips";
      const move = chip => { if (checked) return; (chip.parentElement === bank ? line : bank).appendChild(chip); selected = [...line.children].map(c => c.textContent).join(" "); setReady(line.children.length > 0); };
      q.words.forEach(w => { const c = document.createElement("button"); c.className = "chip"; c.textContent = w; c.onclick = () => move(c); bank.appendChild(c); });
      body.append(line, bank);
    } else if (q.kind === "listen") {
      const row = document.createElement("div"); row.className = "composer";
      row.innerHTML = `<button class="opt" title="Dinle">🔊</button><button class="opt" title="Yavaş">🐢</button><input type="text" placeholder="Yaz…" autocomplete="off">`;
      const [b1, b2] = row.querySelectorAll("button"), inp = row.querySelector("input");
      const say = rate => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(q.answer); u.lang = "en-US"; u.rate = rate; speechSynthesis.speak(u); };
      b1.onclick = () => say(0.9); b2.onclick = () => say(0.5);
      inp.oninput = () => { selected = inp.value; setReady(inp.value.trim().length > 0); };
      inp.onkeydown = e => { if (e.key === "Enter" && !$("gameCheck").disabled) $("gameCheck").click(); };
      body.appendChild(row); setTimeout(() => { say(0.9); inp.focus(); }, 200);
    }
  }
  function isCorrect(q) {
    if (q.kind === "build") return norm(selected) === norm(q.answer);
    if (q.kind === "listen") { const a = norm(selected), b = norm(q.answer); return a === b || (b.length > 5 && lev(a, b) <= 1); }
    return selected === q.answer;
  }
  function markWrong(item) { // yanlış bilinen kelime yarın tekrar sorulsun
    if (!item || item.extra) return;
    const deck = store.get("deck", []); const d = deck.find(x => x.w === item.w);
    if (d) { d.level = 0; d.due = today() + 1; store.set("deck", deck); window.updateDue?.(); }
  }
  function check() {
    const q = S.qs[S.i];
    if (checked) return next();
    checked = true;
    const ok = isCorrect(q);
    const fb = $("feedback"); fb.className = "feedback " + (ok ? "good" : "bad");
    let msg = ok ? "Harika! ✅" : "Doğru cevap: " + q.answer;
    if (q.kind === "usuk") msg += `\n🇺🇸 ${q.pair.us}\n🇬🇧 ${q.pair.uk}\n💡 ${q.pair.diff}`;
    else if (q.item) msg += `\n${q.item.w} = ${q.item.tr}${q.item.ex && q.kind !== "build" ? "\n“" + q.item.ex + "”" : ""}`;
    fb.style.whiteSpace = "pre-wrap"; fb.textContent = msg;
    tone(ok);
    if (ok) { S.done++; S.xp += 10; addXp(10); if (q.kind === "build") speak(q.answer, "mia"); }
    else {
      S.hearts--; markWrong(q.item);
      if (!S.retried.has(S.i)) { S.retried.add(S.qs.length); S.qs.push(q.kind === "usuk" ? makeUsuk(q.pair) : makeQ(q.kind, q.item, pool())); S.total++; }
    }
    $("hearts").textContent = "❤️".repeat(Math.max(0, S.hearts)) + "🤍".repeat(HEARTS - Math.max(0, S.hearts));
    $("gameBar").style.width = (S.done / S.total * 100) + "%";
    $("gameCheck").textContent = "DEVAM"; setReady(true);
  }
  function next() {
    if (S.hearts <= 0) return finish(false);
    S.i++;
    if (S.i >= S.qs.length) return finish(true);
    show();
  }
  function finish(win) {
    $("qType").textContent = "";
    $("qText").textContent = win ? "🎉 Ders bitti!" : "💔 Canların bitti";
    $("qBody").innerHTML = "";
    const p = document.createElement("p");
    p.textContent = `Bu derste +${S.xp} XP kazandın. Seri: 🔥 ${streakCount()} gün. Yanlış yaptığın kelimeler yarın tekrar sorulacak.`;
    $("qBody").appendChild(p);
    $("feedback").className = "feedback hidden";
    $("gameBar").style.width = "100%";
    $("gameCheck").textContent = "ANA MENÜ"; setReady(true);
    checked = true; S.hearts = 0; S.i = S.qs.length;
    $("gameCheck").onclick = () => { $("gameCheck").onclick = check; home(); };
  }

  $("gameCheck").onclick = check;
  $("gameQuit").onclick = () => { if (confirm("Dersten çıkılsın mı?")) home(); };
  document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => start(b.dataset.mode));
  window.Games = { home, get state() { return S; } }; // state: test için
  updateStats();
})();
