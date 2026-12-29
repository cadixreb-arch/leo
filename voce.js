/* Assistente a voce di "Come sta Leo": capisce frasi fisse, non è un'intelligenza artificiale e non usa internet per capire. */
(function (root) {
  const NUM = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19, venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90, cento: 100, centocinquanta: 150, duecento: 200, trecento: 300 };
  const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const pad = (n) => String(n).padStart(2, '0');
  const FILLERS = /(^|[\s,])(ehm+|ehh*|eh|uhm+|mmm+|mh+|cioè|cioe|tipo|allora|praticamente|diciamo|vabbè|vabbe|insomma|aspetta|boh|ecco|senti|dunque|comunque|quindi|ok|okay)(?=[\s,.!?]|$)[,]?/giu;

  function cleanSpeech(raw) {
    let t = String(raw || '').replace(FILLERS, '$1').replace(FILLERS, '$1').replace(/\.{2,}|…/g, ' ').replace(/\s+/g, ' ').trim();
    const ws = t.split(' '), out = [];
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i], n = ws[i + 1], lw = w.toLowerCase().replace(/[-,]/g, ''), ln = (n || '').toLowerCase().replace(/[-,]/g, '');
      if (!lw) continue;
      if (n && lw === ln && !/^\d+$/.test(lw)) continue;
      if (n && lw.length <= 4 && ln.length > lw.length && ln.startsWith(lw)) continue;
      out.push(w.replace(/-$/, ''));
    }
    return out.join(' ').replace(/^[,\s]+|[,\s]+$/g, '');
  }
  function wordsToNumbers(t) {
    t = t.replace(/\b(venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta)(uno|due|tre|tré|quattro|cinque|sei|sette|otto|nove)\b/g, (m, a, b) => String(NUM[a] + NUM[b === 'tré' ? 'tre' : b]));
    t = t.replace(/\b(cento|duecento|trecento)\s*(e\s+)?(\d+|venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta|dieci)\b/g, (m, a, e, b) => String(NUM[a] + (/^\d+$/.test(b) ? +b : NUM[b])));
    t = t.replace(/\bcento(venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta|dieci)\b/g, (m, b) => String(100 + NUM[b]));
    t = t.replace(/\b(\d+)\s+e\s+mezz[oa]\b/g, (m, a) => String(+a + 0.5));
    return t.replace(/\b(uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|tredici|quattordici|quindici|sedici|diciassette|diciotto|diciannove|venti|trenta|quaranta|cinquanta|sessanta|settanta|ottanta|novanta|cento|duecento|trecento)\b/g, (w) => String(NUM[w]));
  }
  function norm(t) {
    return wordsToNumbers(String(t || '').toLowerCase().replace(/[.!?;]/g, ',').replace(/\s+/g, ' ').trim())
      .replace(/\bun\b/g, '1').replace(/(\d+)\s*[°º]/g, '$1')
      .replace(/\b(dal|al|il|del|e)\s*(primo|prima)\b/g, '$1 1')
      .replace(/\b(primo|prima)\s+(?=(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b)/g, '1 ')
      .replace(/\b(\d+),(\d)\b/g, '$1.$2');
  }

  /* ora dell'evento: "alle 10", "alle 10 e mezza", "mezz'ora fa", "10 minuti fa", "1 ora fa" */
  function parseWhen(t, now) {
    let m = t.match(/\b(\d+)\s*minut[oi]\s*fa\b/); if (m) return now - +m[1] * 60000;
    if (/\bmezz'?\s?ora fa\b/.test(t)) return now - 30 * 60000;
    m = t.match(/\b(\d+(?:\.5)?)\s*or[ae]\s*fa\b/); if (m) return now - +m[1] * 3600000;
    if (/\b1 quarto d'?\s?ora fa\b|\bun quarto d'?\s?ora fa\b/.test(t)) return now - 15 * 60000;
    m = t.match(/\b(?:alle|all'|verso le|ore)\s*(\d{1,2})(?:[:.](\d{2}|5)|\s+e\s+(mezza|1 quarto|un quarto|\d{1,2}))?\b/);
    if (m && +m[1] < 24) {
      const mm = m[2] === '5' ? 30 : m[2] ? +m[2] : m[3] === 'mezza' ? 30 : /quarto/.test(m[3] || '') ? 15 : m[3] ? +m[3] : 0;
      const d = new Date(now); d.setHours(+m[1], mm, 0, 0);
      if (d.getTime() > now + 5 * 60000) d.setDate(d.getDate() - 1); // "alle 23" detto dopo mezzanotte
      return d.getTime();
    }
    return null;
  }
  function parseDay(t, todayStr) {
    const ty = +todayStr.slice(0, 4);
    let m = t.match(new RegExp(`\\b(\\d{1,2})\\s*(?:di\\s+)?(${MONTHS.join('|')})(?:\\s+(\\d{4}))?`));
    if (m) { let y = m[3] ? +m[3] : ty; let s = `${y}-${pad(MONTHS.indexOf(m[2]) + 1)}-${pad(+m[1])}`; if (!m[3] && s < todayStr && /appuntament|visita|vaccin|pediatra|osteopat|controllo/.test(t)) s = `${y + 1}${s.slice(4)}`; return s; }
    m = t.match(/\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?\b/); if (m) { let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : ty; return `${y}-${pad(+m[2])}-${pad(+m[1])}`; }
    const base = new Date(+todayStr.slice(0, 4), +todayStr.slice(5, 7) - 1, +todayStr.slice(8, 10));
    const add = (n) => { const d = new Date(base); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    if (/\bdopodomani\b/.test(t)) return add(2);
    if (/\bdomani\b/.test(t)) return add(1);
    if (/\bieri\b/.test(t)) return add(-1);
    if (/\boggi\b/.test(t)) return todayStr;
    return null;
  }
  function apptTime(t) { const m = t.match(/\b(?:alle|ore)\s*(\d{1,2})(?:[:.](\d{2}|5)|\s+e\s+(mezza|\d{2}))?\b/); return m ? `${pad(+m[1])}:${pad(m[2] === '5' ? 30 : m[2] ? +m[2] : m[3] === 'mezza' ? 30 : m[3] ? +m[3] : 0)}` : ''; }

  const NERV_REASON = [[/fame|mangiare|latte|pappa/, 'Voleva mangiare'], [/sonno|stanc|dormire|nanna/, 'Aveva sonno'], [/pannolin|cacca|bagnato/, 'Pannolino da cambiare'], [/coccol|braccio|in braccio|attenzion/, 'Voleva le coccole']];

  /* una frase può contenere più cose: "ha mangiato 120 ml e poi ha fatto la cacca" */
  function splitParts(t) {
    return t.split(/\s*(?:,|;|\be poi\b|\bpoi\b|\be dopo\b|\be anche\b|\be\s+(?=(?:ha|si|è|sta|adesso|ora|gli|le)\b))\s*/).map((x) => x.trim()).filter(Boolean);
  }
  function parseEvent(p, now) {
    const e = {};
    if (/\btummy\b|pancia (in giù|sotto)|a pancia/.test(p)) { e.tipo = 'tummy'; const m = p.match(/\b(\d+)\s*min/); if (m) e.durata = +m[1]; }
    else if (/medicin|febbre|tachipirina|paracetamolo|gocce|sciroppo|antibiotic|supposta|temperatura|vitamina/.test(p)) {
      e.tipo = 'medicina';
      const tm = p.match(/\b(3[5-9](?:\.\d)?|4[0-1](?:\.\d)?)\b(?:\s*(?:gradi|°))?/); if (tm && /febbre|temperatura|gradi|°|\b3\d\.\d\b/.test(p)) e.temp = +tm[1];
      const f = p.match(/\b(?:dato|data|preso|presa|dat[oa] la|gli ho dato|le ho dato)\s+(?:il |la |lo |le |i |l')?([a-zà-ù' ]+?)(?:\s+(?:alle|verso|ore|e|perché|per)\b|$)/);
      if (f && !/febbre|temperatura/.test(f[1])) e.farmaco = f[1].trim();
      else { const k = p.match(/\b(tachipirina|paracetamolo|vitamina d?|gocce [a-zà-ù]+|sciroppo|antibiotico|supposta)\b/); if (k) e.farmaco = k[1]; }
    }
    else if (/svegliat|\bsveglio\b|aperto gli occhi/.test(p)) e.tipo = 'sveglio';
    else if (/\bdorme\b|dormendo|addormentat|nanna|\ba letto\b|pisolino|riposino|messo a dormire/.test(p)) e.tipo = 'dorme';
    else if (/pannolin|cacc[ah]|pupù|popò|pipì|\bpipi\b|cambiat[oa]/.test(p)) {
      e.tipo = 'pannolino';
      const cacca = /cacc[ah]|pupù|popò/.test(p), pipi = /pipì|\bpipi\b/.test(p);
      if (cacca && pipi || /tutte e 2|tutti e 2|entramb/.test(p)) e.opt = 'Tutte e due'; else if (cacca) e.opt = 'Cacca'; else if (pipi) e.opt = 'Pipì';
    }
    else if (/seno (destro|sinistro)|(destro|sinistro)\b.*\b(allatt|seno|tetta)|allattat[oa] (a |al )?(destra|sinistra)/.test(p)) { e.tipo = 'seno'; e.lato = /destr/.test(p) ? 'destro' : 'sinistro'; }
    else if (/mangiat|\bpappa\b|\blatte\b|biberon|poppat|allatt|\bml\b|millilitri|ciucciat|merenda|pranzo|cena|omogeneizzat/.test(p)) {
      e.tipo = 'pappa';
      const ml = p.match(/\b(\d{2,3})\s*(?:ml|millilitri|ml\.)/) || p.match(/\b(\d{2,3})\b(?=.*\b(?:ml|millilitri)\b)/); if (ml) e.ml = +ml[1];
      if (/\bpoco\b|pochino|quasi niente|poca/.test(p)) e.opt = 'Poco'; else if (/\btanto\b|tantissimo|\btutto\b|molto|parecchio|abbondante/.test(p)) e.opt = 'Tanto'; else if (/normale|il solito|come sempre|giusto/.test(p)) e.opt = 'Normale';
    }
    else if (/nervos|piang|pianto|agitat|capricci|irrequiet|frignat|lamentat|arrabbiat|scontros/.test(p)) {
      e.tipo = 'nervoso'; const r = NERV_REASON.find(([re]) => re.test(p.replace(/^.*?(perché|forse|voleva|aveva)/, ''))); if (/perché|forse|voleva|aveva/.test(p) && r) e.opt = r[1];
    }
    else if (/coccol/.test(p)) e.tipo = 'coccole';
    else if (/divert|ride\b|ridendo|sorrid|sorride|gioca|giocando|felice|contento|sereno|tranquill|allegr/.test(p)) e.tipo = 'divertito';
    else return null;
    const n = p.match(/\b(?:nota|aggiungi|scrivi)\s*:?\s+(.+)$/); if (n) e.nota = n[1];
    const w = parseWhen(p, now); if (w) e.ts = w;
    return e;
  }

  function parse(raw, ctx) {
    const clean = cleanSpeech(raw), t = norm(clean), now = ctx.now || Date.now(), r = { clean, t, events: [] };
    const isQ = /\?\s*$/.test(String(raw).trim()) || /^(quando|quanto|quante|quanti|quale|qual è|cosa|che cosa|chi|come|ha (già )?(mangiato|dormito|preso|fatto)\b.*\?|sta dormendo|dorme\?|dimmi|fammi vedere|riassunto|è sveglio)/.test(t);
    if (isQ) {
      r.kind = 'ask';
      if (/appuntament|visita|pediatra|vaccin|osteopat/.test(t)) r.ask = 'appuntamento';
      else if (/pes[ao]|pesa|chili|kg|lungo|altezza|cresc/.test(t)) r.ask = 'peso';
      else if (/medicin|tachipirina|paracetamolo|gocce|febbre|sciroppo/.test(t)) r.ask = 'medicina';
      else if (/seno|lato|allatt/.test(t)) r.ask = 'seno';
      else if (/sta dormendo|dorme\b|è sveglio|sveglio/.test(t) && !/quanto/.test(t)) r.ask = 'ora';
      else if (/dormit|sonno|nanna|dormire/.test(t)) r.ask = 'sonno';
      else if (/cacc|pannolin|pipì|cambiat/.test(t)) r.ask = 'pannolini';
      else if (/tummy/.test(t)) r.ask = 'tummy';
      else if (/ultima (volta|pappa)|quando ha mangiato|da quanto (non )?mangia|ultimo (latte|biberon)/.test(t)) r.ask = 'ultimapappa';
      else if (/mangiat|pappa|latte|ml|biberon|poppat/.test(t)) r.ask = 'pappe';
      else if (/numer|telefon/.test(t)) r.ask = 'numeri';
      else if (/oggi|giornata|riassunto|com'è andata|come è andata|come sta|come va/.test(t)) r.ask = 'riassunto';
      else r.ask = null;
      r.day = parseDay(t, ctx.today) || ctx.today;
      return r;
    }
    // messaggio libero: "scrivi a Erica che…", "dì a tutti che…"
    let m = clean.match(/^(?:scrivi|manda(?:\s+un\s+messaggio)?|d[iì]|dille|digli|avvisa|fai sapere)\s+(?:a\s+|ad\s+)?(?:erica|erika|tutti|mamma|nonna|alla\s+\w+|al\s+\w+)?\s*(?:che\s+|:\s*)?(.+)$/i);
    if (m && m[1] && m[1].length > 2) { r.kind = 'msg'; r.testo = m[1].charAt(0).toUpperCase() + m[1].slice(1); return r; }
    // diario privato della mamma
    m = clean.match(/^(?:nota privata|diario privato|nel mio diario|scrivi nel (?:mio )?diario|segna (?:solo )?per me|nota solo per me)\s*:?\s*(?:che\s+)?(.+)$/i);
    if (m) { r.kind = 'privnota'; r.testo = m[1]; r.day = parseDay(t, ctx.today) || ctx.today; return r; }
    m = clean.match(/^(?:nota|scrivi una nota|nota per tutti)\s*:?\s*(?:che\s+)?(.+)$/i);
    if (m) { r.kind = 'nota'; r.testo = m[1]; return r; }
    // appuntamento
    if (/appuntament|\bvisita\b|\bvaccin|pediatra|osteopat|controllo/.test(t) && parseDay(t, ctx.today) && /\b(il|domani|dopodomani|\d{1,2}\s*(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre))\b/.test(t)) {
      r.kind = 'app'; r.day = parseDay(t, ctx.today); r.ora = apptTime(t);
      r.tipo = /vaccin/.test(t) ? 'Vaccino' : /osteopat/.test(t) ? 'Osteopata' : /pediatra/.test(t) ? 'Pediatra' : /specialist|ortoped|oculist|cardiolog|dermatolog/.test(t) ? 'Visita specialistica' : 'Altro';
      const nn = clean.match(/\b((?:porta(?:re)?|ricorda(?:mi|ti)?(?: di)?|nota:?)\s+.+)$/i); r.note = nn ? nn[1].replace(/^nota:?\s*/i, '') : '';
      return r;
    }
    // crescita
    const kg = t.match(/\b(\d+(?:\.\d+)?)\s*(?:kg|chili|kili|chilogrammi)\b/) || t.match(/\bpesa\s+(\d+(?:\.\d+)?)\b/);
    const cm = t.match(/\b(\d{2,3}(?:\.\d)?)\s*(?:cm|centimetri)\b/);
    if ((kg || cm) && /pes|kg|chili|kili|lung|cm|centimetri|misur|cresc/.test(t)) { r.kind = 'cre'; r.kg = kg ? +kg[1] : null; r.cm = cm ? +cm[1] : null; r.day = parseDay(t, ctx.today) || ctx.today; return r; }
    // stati di Leo (anche più di uno nella stessa frase)
    const parts = splitParts(t); let carryWhen = null;
    for (const p of parts) { const e = parseEvent(p, now); if (e) r.events.push(e); else { const w = parseWhen(p, now); if (w) carryWhen = w; } }
    if (carryWhen) r.events.forEach((e) => { if (!e.ts) e.ts = carryWhen; });
    // "tachipirina, febbre 38" = una sola medicina
    r.events = r.events.reduce((a, e) => { const l = a[a.length - 1]; if (l && l.tipo === e.tipo && ['medicina', 'pannolino', 'pappa'].includes(e.tipo)) { for (const k in e) if (l[k] == null) l[k] = e[k]; if (e.tipo === 'pannolino' && l.opt && e.opt && l.opt !== e.opt) l.opt = 'Tutte e due'; } else a.push(e); return a; }, []);
    if (r.events.length) { r.kind = 'eventi'; return r; }
    r.kind = 'unknown'; return r;
  }
  const LV = { parse, cleanSpeech, norm, parseWhen, parseDay, parseEvent, NERV_REASON };
  if (typeof module !== 'undefined' && module.exports) module.exports = LV; else root.LV = LV;
})(this);
