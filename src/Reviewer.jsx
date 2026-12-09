import { motion, AnimatePresence } from "framer-motion";
import { useMemo, useState } from "react";
import { review, autofix, clock, CITY } from "../review/check.js";
import { CASES } from "../review/cases.js";
import { Reveal, Arrow } from "./motion";

export const VERDICT = {
  hold: { label: "Hold", line: "Don't send. A person needs to fix this first.", cls: "bg-hold text-white", dot: "bg-hold" },
  fix: { label: "Fix, then send", line: "Safe once the items below are fixed.", cls: "bg-fix text-white", dot: "bg-fix" },
  send: { label: "Send", line: "Every check passed.", cls: "bg-ok text-white", dot: "bg-ok" },
};
const SEV = { high: "bg-hold", medium: "bg-fix", low: "bg-violet" };

// Split the draft into plain text and highlighted pieces for every flagged span.
export function marked(text, flags) {
  const spans = [];
  for (const f of flags) for (const s of f.spans || (f.at ? [f.at] : [])) spans.push({ a: s[0], b: s[1], sev: f.sev, title: f.title });
  spans.sort((x, y) => x.a - y.a || ({ high: 0, medium: 1, low: 2 }[x.sev] - { high: 0, medium: 1, low: 2 }[y.sev]));
  const out = [];
  let i = 0;
  for (const s of spans) {
    if (s.a < i) continue;
    if (s.a > i) out.push(text.slice(i, s.a));
    out.push(<mark key={s.a} className={`f-${s.sev} px-0.5`} title={s.title}>{text.slice(s.a, s.b)}</mark>);
    i = s.b;
  }
  out.push(text.slice(i));
  return out;
}

function Person({ p, onTitle, editable }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 border-b border-line last:border-0">
      <div className="min-w-0">
        <div className="text-[15px] font-semibold truncate">{p.name}</div>
        {editable ? (
          <label className="mt-0.5 flex items-center gap-1.5 text-[13px] text-mute">
            <input value={p.title} onChange={(e) => onTitle(e.target.value)} aria-label={`${p.name}'s title`} className="w-full max-w-[220px] px-1.5 py-0.5 rounded-[6px] border border-dashed border-violet/60 bg-mist text-ink focus:outline-violet" />
          </label>
        ) : <div className="text-[13px] text-mute truncate">{p.title}</div>}
      </div>
      <div className="mono text-[11.5px] text-right text-mute shrink-0">{CITY[p.tz]}<br /><span className="text-ink">{p.when}</span></div>
    </div>
  );
}

export default function Reviewer() {
  const [id, setId] = useState(CASES[0].id);
  const [drafts, setDrafts] = useState({});
  const [titles, setTitles] = useState({});
  const [fixed, setFixed] = useState(false);
  const [copied, setCopied] = useState(false);

  const ctxOf = (c) => ({ ...c, others: c.others.map((o, k) => ({ ...o, title: titles[`${c.id}:${k}`] ?? o.title })) });
  const all = useMemo(() => CASES.map((c) => { const ctx = ctxOf(c); return { c, ctx, r: review(ctx, drafts[c.id] ?? c.draft) }; }), [drafts, titles]);
  const cur = all.find((x) => x.c.id === id);
  const { c, ctx, r } = cur;
  const text = drafts[id] ?? c.draft;
  const fix = useMemo(() => autofix(ctx, text, r), [ctx, text, r]);
  const v = VERDICT[r.verdict];
  const now = Date.parse(c.now);

  const pick = (k) => { setId(k); setFixed(false); setCopied(false); };
  const setText = (t) => { setDrafts((d) => ({ ...d, [id]: t })); setFixed(false); };
  const copy = async () => { try { await navigator.clipboard.writeText(fix.text); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {} };

  return (
    <section id="check" className="bg-mist border-y border-line">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-violet2">The draft check · try it</p>
          <h2 className="kin mt-4 text-[clamp(36px,5.4vw,72px)] max-w-[18ch]">Read it the way the executive will.</h2>
          <p className="mt-5 text-[17px] md:text-[19px] text-mute max-w-[60ch]">Six made-up threads. Pick one, edit the draft, or change who the meeting is with. The check reruns as you type.</p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,400px)] gap-5 items-start">
          {/* queue */}
          <div className="frame p-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1" role="tablist" aria-label="Threads">
            {all.map(({ c: k, r: rr }) => (
              <button key={k.id} role="tab" aria-selected={k.id === id} onClick={() => pick(k.id)}
                className={`text-left rounded-[10px] px-3 py-2.5 transition ${k.id === id ? "bg-navy text-white" : "hover:bg-mist"}`}>
                <span className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full shrink-0 ${VERDICT[rr.verdict].dot}`} /><span className="text-[14px] font-semibold leading-tight">{k.label}</span></span>
                <span className={`block mt-1 pl-4 mono text-[11px] ${k.id === id ? "text-white/60" : "text-mute"}`}>{k.kind} · {rr.flags.length} {rr.flags.length === 1 ? "flag" : "flags"}</span>
              </button>
            ))}
          </div>

          {/* thread + draft */}
          <div className="space-y-5 min-w-0">
            <div className="frame p-5">
              <div className="flex items-center justify-between mono text-[11px] uppercase text-mute"><span>The thread</span><span>now: {clock(now, "Europe/London")} London</span></div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6">
                <div><div className="mono text-[11px] text-violet2 uppercase mt-1">To</div><Person p={{ ...ctx.to, when: clock(now, ctx.to.tz) }} /></div>
                <div><div className="mono text-[11px] text-violet2 uppercase mt-1">Meeting with <span className="normal-case text-mute">· title is editable</span></div>
                  {ctx.others.map((o, k) => <Person key={k} p={{ ...o, when: clock(now, o.tz) }} editable onTitle={(t) => setTitles((x) => ({ ...x, [`${c.id}:${k}`]: t }))} />)}
                </div>
              </div>
              {(c.note || c.busy || c.confidential || c.moves) && (
                <ul className="mt-3 pt-3 border-t border-line text-[13.5px] text-mute space-y-1">
                  {c.note && <li>{c.note}</li>}
                  {c.busy?.map((b, k) => <li key={k}>{b.who} has a {b.note}: {clock(Date.parse(b.start), ctx.to.tz)} to {clock(Date.parse(b.end), ctx.to.tz).split(" ").slice(1).join(" ")}, {CITY[ctx.to.tz]} time.</li>)}
                  {c.confidential && <li>Confidential on this search: {c.confidential.join(", ")}.</li>}
                  {c.moves ? <li>This meeting has already moved {c.moves} times.</li> : null}
                </ul>
              )}
            </div>

            <div className="frame overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-line mono text-[11px] uppercase text-mute"><span>AI draft · editable</span><span>{c.kind}</span></div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Draft email"
                className="w-full min-h-[210px] px-5 py-4 text-[15px] leading-relaxed resize-y focus:outline-none" />
              <div className="px-5 py-4 border-t border-line bg-mist/60">
                <div className="mono text-[11px] uppercase text-mute">What the check marked</div>
                <p className="mt-2 text-[14.5px] leading-relaxed whitespace-pre-wrap break-words">{marked(text, r.flags)}</p>
              </div>
            </div>

            {r.grid.length > 0 && (
              <div className="frame p-5">
                <div className="mono text-[11px] uppercase text-mute">How each person reads these times</div>
                <div className="mt-3 space-y-3">
                  {r.grid.map((g, k) => (
                    <div key={k} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2 sm:items-center">
                      <div className="text-[14px] font-semibold">"{g.raw}"</div>
                      <div className="flex flex-wrap gap-2">
                        {g.people.map((p) => (
                          <span key={p.name} className={`mono text-[11.5px] px-2 py-1 rounded-[8px] border ${p.ok ? "border-line bg-white" : "border-hold/40 bg-[#fde2e3] text-[#8f1d22]"}`}>{p.name} · {p.clock}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* verdict */}
          <div className="lg:sticky lg:top-20 space-y-4 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={id + r.verdict} initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ type: "spring", stiffness: 320, damping: 26 }}
                className={`rounded-[16px] p-5 ${v.cls}`}>
                <div className="mono text-[11px] uppercase opacity-80">Verdict</div>
                <div className="kin text-[40px] mt-1">{v.label}</div>
                <div className="text-[14px] opacity-90 mt-1">{v.line}</div>
              </motion.div>
            </AnimatePresence>

            <div className="frame overflow-hidden">
              <div className="flex justify-between px-4 py-3 border-b border-line mono text-[11px] uppercase text-mute"><span>{r.flags.length} to look at</span><span className="text-ok">{r.passed.length} of {r.passed.length + new Set(r.flags.map((f) => f.check)).size} checks passed</span></div>
              <ul className="max-h-[440px] overflow-y-auto">
                <AnimatePresence initial={false}>
                  {r.flags.map((f, k) => (
                    <motion.li key={f.check + f.title + k} layout initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: .25, delay: k * .03 }} className="px-4 py-3.5 border-b border-line last:border-0">
                      <div className="flex items-start gap-2.5">
                        <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${SEV[f.sev]}`} aria-label={f.sev} />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-semibold leading-snug">{f.title}</div>
                          <p className="mt-1 text-[13.5px] text-mute leading-snug">{f.why}</p>
                          <p className="mt-1.5 text-[13.5px]"><span className="text-violet2 font-semibold">Fix:</span> {f.fix}{f.src && <> · <a href={f.src} target="_blank" rel="noreferrer" className="underline decoration-line underline-offset-2 hover:decoration-violet">Vela's data</a></>}</p>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {!r.flags.length && <li className="px-4 py-6 text-[14px] text-mute">Nothing to fix. This one can go.</li>}
              </ul>
            </div>

            {r.flags.some((f) => f.auto) && (
              <div className="frame overflow-hidden">
                <button onClick={() => setFixed((x) => !x)} className="w-full flex items-center justify-between px-4 py-3 text-[14.5px] font-semibold hover:bg-mist">
                  <span>{fixed ? "Hide the safe fixes" : "Apply the safe fixes"}</span><Arrow className={`w-4 h-4 transition ${fixed ? "rotate-90" : ""}`} />
                </button>
                <AnimatePresence>
                  {fixed && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line">
                      <p className="px-4 pt-3 text-[13px] text-mute">Weekday, time zone, name, leaked lines and casual words are fixed. Times and missing details are left for a person.</p>
                      <pre className="mx-4 mt-3 p-3 rounded-[10px] bg-mist text-[13px] whitespace-pre-wrap font-sans leading-relaxed">{fix.text}</pre>
                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <span className="text-[13px]">Still open: <b>{fix.left.length}</b> · now <b>{VERDICT[fix.verdict].label}</b></span>
                        <span className="flex gap-2">
                          <button onClick={() => { setText(fix.text); }} className="btn btn-ghost !py-1.5 !px-3 !text-[13px]">Use it</button>
                          <button onClick={copy} className="btn btn-v !py-1.5 !px-3 !text-[13px]">{copied ? "Copied" : "Copy"}</button>
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
