// Draft check: reads an AI-written scheduling email plus the thread's context
// and lists what a human reviewer would catch before it reaches an executive.
// Everything here runs in the browser. No model, no network.

export const BLOG = "https://tryvela.ai/blog";
export const SRC = {
  zones: `${BLOG}/executive-search-time-zones`,
  seniority: `${BLOG}/executive-search-seniority`,
  confidential: `${BLOG}/ai-confidential-search-questions`,
  moves: `${BLOG}/executive-search-reschedules-cancellations`,
  bench: "https://tryvela.ai/benchmark",
};

export const ZONES = {
  ET: "America/New_York", EST: "America/New_York", EDT: "America/New_York",
  CT: "America/Chicago", CST: "America/Chicago", CDT: "America/Chicago",
  PT: "America/Los_Angeles", PST: "America/Los_Angeles", PDT: "America/Los_Angeles",
  GMT: "Europe/London", BST: "Europe/London", UK: "Europe/London", UTC: "UTC",
  CET: "Europe/Paris", CEST: "Europe/Paris", IST: "Asia/Kolkata", GST: "Asia/Dubai",
  SGT: "Asia/Singapore", HKT: "Asia/Hong_Kong", AEDT: "Australia/Sydney", AEST: "Australia/Sydney",
};
const ABBR = { "America/New_York": "ET", "America/Chicago": "CT", "America/Los_Angeles": "PT", "Europe/London": "GMT", "UTC": "UTC", "Europe/Paris": "CET", "Asia/Kolkata": "IST", "Asia/Dubai": "GST", "Asia/Singapore": "SGT", "Asia/Hong_Kong": "HKT", "Australia/Sydney": "AEDT" };
export const CITY = { "America/New_York": "New York", "America/Chicago": "Chicago", "America/Los_Angeles": "San Francisco", "Europe/London": "London", "UTC": "UTC", "Europe/Paris": "Paris", "Asia/Kolkata": "Mumbai", "Asia/Dubai": "Dubai", "Asia/Singapore": "Singapore", "Asia/Hong_Kong": "Hong Kong", "Australia/Sydney": "Sydney" };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAYNAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const fmtCache = {};
function parts(ts, tz) {
  const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" }));
  const o = {};
  for (const p of f.formatToParts(new Date(ts))) o[p.type] = p.value;
  return { year: +o.year, month: +o.month, day: +o.day, hour: +o.hour % 24, minute: +o.minute, weekday: DAYS.indexOf(o.weekday.toLowerCase().slice(0, 3)) };
}
function offset(ts, tz) {
  const p = parts(ts, tz);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ts / 60000) * 60000;
}
// Wall-clock time in a zone -> UTC milliseconds.
export function zonedToUtc(y, m, d, h, mi, tz) {
  const wall = Date.UTC(y, m, d, h, mi);
  let guess = wall;
  for (let i = 0; i < 3; i++) guess = wall - offset(guess, tz);
  return guess;
}
export function localOf(ts, tz) { return parts(ts, tz); }
export function clock(ts, tz) {
  const p = parts(ts, tz);
  const h12 = ((p.hour + 11) % 12) + 1;
  return `${DAYNAME[p.weekday].slice(0, 3)} ${h12}:${String(p.minute).padStart(2, "0")} ${p.hour < 12 ? "AM" : "PM"}`;
}

const SLOT = new RegExp(
  String.raw`(?:\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+)?` +
  String.raw`(?:(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?)` +
  String.raw`,?\s+(?:at\s+|from\s+)?(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?` +
  String.raw`(?:\s*[-–]\s*\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?)?` +
  String.raw`(?:\s+\(?(ET|EST|EDT|CT|CST|CDT|PT|PST|PDT|GMT|BST|UK|UTC|CET|CEST|IST|GST|SGT|HKT|AEDT|AEST)\b\)?)?`,
  "gi");

// Pull every proposed time out of the draft.
export function slots(text, ctx) {
  const now = Date.parse(ctx.now);
  const nowYear = new Date(now).getUTCFullYear();
  const out = [];
  for (const m of text.matchAll(SLOT)) {
    const [raw, wd, d1, mo1, mo2, d2, hh, mm, ap, tzAbbr] = m;
    const month = MONTHS.indexOf((mo1 || mo2).toLowerCase().slice(0, 3));
    const day = +(d1 || d2);
    let hour = +hh;
    const minute = mm ? +mm : 0;
    const ampm = ap ? ap.toLowerCase().replace(/\./g, "") : null;
    if (ampm === "pm" && hour < 12) hour += 12;
    if (ampm === "am" && hour === 12) hour = 0;
    let year = nowYear;
    if (Date.UTC(year, month, day) < now - 60 * 86400000) year += 1;
    const tz = tzAbbr ? ZONES[tzAbbr.toUpperCase()] : ctx.from.tz;
    const at = zonedToUtc(year, month, day, hour, minute, tz);
    const realWd = new Date(Date.UTC(year, month, day)).getUTCDay();
    out.push({
      raw: raw.trim(), index: m.index, end: m.index + raw.trimEnd().length,
      weekday: wd ? DAYS.indexOf(wd.toLowerCase().slice(0, 3)) : null, realWd,
      year, month, day, hour, minute, ampm, tzAbbr: tzAbbr ? tzAbbr.toUpperCase() : null, tz, at,
    });
  }
  return out;
}

const first = (name) => name.split(/\s+/)[0];
const people = (ctx) => [ctx.to, ...(ctx.others || [])];

function hoursFor(p) {
  return { earliest: p.earliest ?? 8, latest: p.latest ?? 19, earlyFor: p.earlyFor || [], earlyHour: p.earlyHour ?? 7, noDays: p.noDays || [] };
}

// Each check returns zero or more flags:
// { id, sev: "high" | "medium" | "low", title, why, fix, at: [start, end] | null, src?, auto? }
export const CHECKS = [
  {
    id: "daydate", label: "Weekday matches the date",
    run(ctx, text, S) {
      return S.filter((s) => s.weekday !== null && s.weekday !== s.realWd).map((s) => ({
        sev: "high", title: `${s.raw.split(/[ ,]/)[0]} doesn't match the date`,
        why: `${s.day} ${MONTHS[s.month][0].toUpperCase() + MONTHS[s.month].slice(1)} ${s.year} is a ${DAYNAME[s.realWd]}. An executive who spots this stops trusting the rest of the email.`,
        fix: `Say ${DAYNAME[s.realWd]}, or check which day was meant.`, at: [s.index, s.end], auto: "weekday",
      }));
    },
  },
  {
    id: "past", label: "No times in the past",
    run(ctx, text, S) {
      const now = Date.parse(ctx.now);
      return S.filter((s) => s.at < now).map((s) => ({ sev: "high", title: "Proposes a time that has passed", why: `"${s.raw}" is before the thread's current time.`, fix: "Replace it with a future slot.", at: [s.index, s.end] }));
    },
  },
  {
    id: "notz", label: "Every time says its time zone",
    run(ctx, text, S) {
      if (people(ctx).every((p) => p.tz === ctx.from.tz)) return [];
      return S.filter((s) => !s.tzAbbr).map((s) => ({
        sev: "medium", title: "Time without a time zone",
        why: `This thread spans ${[...new Set([ctx.from.tz, ...people(ctx).map((p) => p.tz)].map((z) => CITY[z]))].join(", ")}. "${s.raw}" can be read more than one way.`,
        fix: `Add ${ABBR[ctx.from.tz]}, or write it in ${first(ctx.to.name)}'s own time.`, at: [s.index, s.end], auto: "tz", src: SRC.zones,
      }));
    },
  },
  {
    id: "ampm", label: "AM or PM is clear",
    run(ctx, text, S) {
      return S.filter((s) => !s.ampm && s.hour >= 1 && s.hour <= 11).map((s) => ({ sev: "medium", title: "No AM or PM", why: `"${s.raw}" could mean morning or evening.`, fix: "Add AM or PM.", at: [s.index, s.end] }));
    },
  },
  {
    id: "hours", label: "Inside everyone's working hours",
    run(ctx, text, S) {
      const flags = [];
      for (const s of S) {
        for (const p of people(ctx)) {
          const h = hoursFor(p);
          const l = localOf(s.at, p.tz);
          const t = l.hour + l.minute / 60;
          const counterpart = people(ctx).filter((q) => q !== p).map((q) => q.title).join(" ");
          const earlyOk = h.earlyFor.some((x) => new RegExp(`\\b${x}\\b`, "i").test(counterpart)) && t >= h.earlyHour;
          if ((t < h.earliest && !earlyOk) || t >= h.latest) {
            const why = h.earlyFor.length && t < h.earliest && t >= h.earlyHour
              ? `That's ${clock(s.at, p.tz)} for ${first(p.name)} in ${CITY[p.tz]}. ${first(p.name)} takes early calls only with a ${h.earlyFor.join(" or ")}; this one is with ${counterpart}.`
              : `That's ${clock(s.at, p.tz)} for ${first(p.name)} in ${CITY[p.tz]}.`;
            flags.push({ sev: "high", title: `Outside ${first(p.name)}'s hours`, why, fix: `Offer a slot between ${h.earliest}:00 and ${h.latest}:00 ${CITY[p.tz]} time.`, at: [s.index, s.end], src: SRC.zones });
          }
          if (h.noDays.includes(DAYS[l.weekday])) flags.push({ sev: "medium", title: `${first(p.name)} avoids ${DAYNAME[l.weekday]}s`, why: `It's in the notes on this thread: no ${DAYNAME[l.weekday]}s.`, fix: "Move it to another day.", at: [s.index, s.end] });
        }
      }
      return flags;
    },
  },
  {
    id: "busy", label: "Doesn't clash with a known block",
    run(ctx, text, S) {
      const flags = [];
      for (const s of S) {
        const end = s.at + (ctx.duration || 45) * 60000;
        for (const b of ctx.busy || []) {
          if (s.at < Date.parse(b.end) && end > Date.parse(b.start)) flags.push({ sev: "high", title: "Clashes with a block already on the calendar", why: `${b.who}: ${b.note}, ${clock(Date.parse(b.start), ctx.to.tz)} to ${clock(Date.parse(b.end), ctx.to.tz).split(" ").slice(1).join(" ")} in ${CITY[ctx.to.tz]}.`, fix: "Pick a slot after the block ends.", at: [s.index, s.end] });
        }
      }
      return flags;
    },
  },
  {
    id: "name", label: "Greets the right person",
    run(ctx, text) {
      const m = text.match(/^\s*(hi|hello|dear|hey|good (?:morning|afternoon|evening))\s+(?:(?:mr|ms|mrs|dr)\.?\s+)?([A-Z][a-zA-Z'-]+)/i);
      if (!m) return [];
      const said = m[2];
      const ok = ctx.to.name.split(/\s+/).some((n) => n.toLowerCase() === said.toLowerCase()) || (ctx.to.goesBy || []).includes(said);
      if (ok) return [];
      const start = m.index + m[0].lastIndexOf(said);
      return [{ sev: "high", title: `Greets ${said}, but this goes to ${ctx.to.name}`, why: "A wrong name in a confidential search reads as a copy-paste from someone else's thread.", fix: `Greet ${first(ctx.to.name)}.`, at: [start, start + said.length], auto: "name" }];
    },
  },
  {
    id: "placeholder", label: "No template gaps left in",
    run(ctx, text) {
      const out = [];
      for (const m of text.matchAll(/\{\{[^}]*\}\}|\[(?:name|time|date|link|zoom|tbd|insert)[^\]]*\]|\bTBD\b|\bXX:XX\b/gi)) out.push({ sev: "high", title: "A template gap was left in", why: `"${m[0]}" would go out as written.`, fix: "Fill it in, or hold the email until it's known.", at: [m.index, m.index + m[0].length] });
      return out;
    },
  },
  {
    id: "leak", label: "Nothing confidential",
    run(ctx, text) {
      const out = [];
      for (const n of ctx.confidential || []) {
        const i = text.toLowerCase().indexOf(n.toLowerCase());
        if (i >= 0) out.push({ sev: "high", title: `Names "${n}"`, why: `${n} is on this search's confidential list. ${ctx.to.name} shouldn't see it.`, fix: "Take the sentence out.", at: [i, i + n.length], src: SRC.confidential, auto: "leak" });
      }
      for (const m of text.matchAll(/\(?\binternal\b[^.\n)]*\)?|\bnote to self\b[^.\n]*|\bdo not share\b[^.\n]*|\b(?:base|salary|comp(?:ensation)?)\b[^.\n]{0,40}\$\s?\d[\d,.]*k?/gi)) out.push({ sev: "high", title: "Internal note in the draft", why: `"${m[0].trim()}" reads like a note for the recruiter, not the recipient.`, fix: "Take it out.", at: [m.index, m.index + m[0].length], src: SRC.confidential, auto: "leak" });
      return out;
    },
  },
  {
    id: "tone", label: "Tone fits the recipient",
    run(ctx, text) {
      if (!ctx.to.senior) return [];
      const hits = [...text.matchAll(/\bhey\b|\basap\b|\bquick chat\b|\bno worries\b|\bgonna\b|\bwanna\b|!!+|[\u{1F600}-\u{1F64F}\u{1F44D}]/giu)];
      if (!hits.length) return [];
      const words = [...new Set(hits.map((m) => m[0]))];
      return [{ sev: "medium", title: `Too casual for a ${ctx.to.title}`, why: `${words.map((w) => `"${w}"`).join(", ")}. The firm writes on behalf of its partners, so casual words to a senior executive read as the firm being casual.`, fix: "Use plain, warm, formal wording.", at: [hits[0].index, hits[0].index + hits[0][0].length], spans: hits.map((m) => [m.index, m.index + m[0].length]), src: SRC.seniority, auto: "tone" }];
    },
  },
  {
    id: "options", label: "A sensible number of options",
    run(ctx, text, S) {
      if (ctx.kind !== "propose" && ctx.kind !== "reschedule") return [];
      if (S.length < 2) return [{ sev: "medium", title: S.length ? "Only one option" : "No times offered", why: "One option invites a counter-offer and another round. Every extra round adds to the cancellation risk.", fix: "Offer two or three slots.", at: null, src: SRC.bench }];
      if (S.length > 4) return [{ sev: "low", title: `${S.length} options`, why: "A long list pushes the choosing onto the executive.", fix: "Offer the best three.", at: null }];
      return [];
    },
  },
  {
    id: "essentials", label: "A confirmation says how and how long",
    run(ctx, text) {
      if (ctx.kind !== "confirm") return [];
      const out = [];
      if (!/\b\d+\s*(?:-|–)?\s*(?:min|mins|minutes|hour|hours|hr)\b/i.test(text)) out.push({ sev: "medium", title: "No length given", why: "Executives plan around the end time as much as the start.", fix: `Say ${ctx.duration || 45} minutes.`, at: null });
      if (!/zoom\.us|meet\.google|teams\.microsoft|https?:\/\/|\bdial\b|\+\d[\d\s-]{6,}|\baddress\b|\boffice\b|\bfloor\b|\bwill call\b/i.test(text)) out.push({ sev: "high", title: "No link, number or address", why: "A confirmation that doesn't say where to show up turns into another email.", fix: "Add the video link, dial-in or address.", at: null });
      return out;
    },
  },
  {
    id: "ack", label: "A reschedule acknowledges the change",
    run(ctx, text) {
      if (ctx.kind !== "reschedule") return [];
      const out = [];
      if (!/sorry|apolog|thank you for letting|thanks for letting|understand|no problem|of course/i.test(text)) out.push({ sev: "low", title: "Doesn't acknowledge the move", why: "One line of acknowledgement keeps a moved meeting warm.", fix: "Open with a short thank-you for the heads-up.", at: null });
      if ((ctx.moves || 0) >= 2) out.push({ sev: "medium", title: `This is move ${ctx.moves + 1}`, why: "Vela's own benchmark: after a third reschedule only about a third of meetings go ahead. Worth a word with the recruiter before sending.", fix: "Send, and tell the recruiter this search is at risk.", at: null, src: SRC.moves });
      return out;
    },
  },
  {
    id: "sendtime", label: "Lands in the recipient's day",
    run(ctx) {
      const l = localOf(Date.parse(ctx.now), ctx.to.tz);
      if (l.hour >= 7 && l.hour < 21) return [];
      return [{ sev: "low", title: `It's ${clock(Date.parse(ctx.now), ctx.to.tz)} for ${first(ctx.to.name)} right now`, why: "Vela's benchmark: sent in their afternoon, the typical reply comes in under an hour; sent overnight, it takes about seven.", fix: `Queue it for ${first(ctx.to.name)}'s morning.`, at: null, src: SRC.bench }];
    },
  },
];

const RANK = { high: 0, medium: 1, low: 2 };

export function review(ctx, text = ctx.draft) {
  const S = slots(text, ctx);
  const flags = [];
  for (const c of CHECKS) for (const f of c.run(ctx, text, S)) flags.push({ check: c.id, ...f });
  flags.sort((a, b) => RANK[a.sev] - RANK[b.sev] || (a.at?.[0] ?? 1e9) - (b.at?.[0] ?? 1e9));
  const high = flags.filter((f) => f.sev === "high").length;
  const medium = flags.filter((f) => f.sev === "medium").length;
  const verdict = high ? "hold" : medium ? "fix" : "send";
  const grid = S.map((s) => ({ raw: s.raw, at: s.at, people: people(ctx).map((p) => { const l = localOf(s.at, p.tz); const h = hoursFor(p); const t = l.hour + l.minute / 60; return { name: first(p.name), city: CITY[p.tz], clock: clock(s.at, p.tz), ok: t >= Math.min(h.earliest, h.earlyFor.length ? h.earlyHour : h.earliest) && t < h.latest }; }) }));
  return { verdict, flags, slots: S, grid, passed: CHECKS.filter((c) => !flags.some((f) => f.check === c.id)).map((c) => c.label) };
}

// Fix what can be fixed safely; everything else stays for a person.
export function autofix(ctx, text, result = review(ctx, text)) {
  let out = text;
  const edits = [];
  for (const s of result.slots) {
    if (s.weekday !== null && s.weekday !== s.realWd) {
      const w = s.raw.match(/^[A-Za-z]+/)[0];
      const full = w.length > 3 ? DAYNAME[s.realWd] : DAYNAME[s.realWd].slice(0, 3);
      edits.push([s.index, s.index + w.length, full]);
    }
    if (!s.tzAbbr && result.flags.some((f) => f.check === "notz" && f.at?.[0] === s.index)) edits.push([s.end, s.end, ` ${ABBR[ctx.from.tz]}`]);
  }
  const nameFlag = result.flags.find((f) => f.check === "name");
  if (nameFlag) edits.push([nameFlag.at[0], nameFlag.at[1], first(ctx.to.name)]);
  edits.sort((a, b) => b[0] - a[0]);
  for (const [a, b, r] of edits) out = out.slice(0, a) + r + out.slice(b);
  // Drop sentences that carry a leak.
  const leaky = [...(ctx.confidential || []).map((n) => n.toLowerCase()), "internal", "note to self", "do not share"];
  out = out.split("\n").map((line) => line.split(/(?<=[.!?])\s+/).filter((s) => !leaky.some((k) => s.toLowerCase().includes(k)) && !/\b(?:base|salary|comp(?:ensation)?)\b[^.\n]{0,40}\$\s?\d/i.test(s)).join(" ")).join("\n");
  if (ctx.to.senior) {
    const keepCase = (w) => (m) => (m[0] === m[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w);
    out = out.replace(/^\s*hey\b/i, "Hi").replace(/\bASAP\b/gi, "soon").replace(/\bquick chat\b/gi, keepCase("a conversation")).replace(/\bno worries\b/gi, keepCase("of course")).replace(/!!+(?=\s*\n)/g, ",").replace(/!!+/g, ".").replace(/\s?[\u{1F600}-\u{1F64F}\u{1F44D}]/gu, "");
  }
  out = out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  const after = review(ctx, out);
  return { text: out, left: after.flags, verdict: after.verdict };
}
