import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { SmoothScroll, Reveal, Arrow, easeOut } from "./motion";
import Reviewer, { VERDICT, marked } from "./Reviewer";
import { review, clock, CHECKS, SRC } from "../review/check.js";
import { CASES } from "../review/cases.js";

const REPO = "https://github.com/dhruvpaleja/vela-draft-check";

const word = (w, i, cls = "") => (
  <motion.span key={i} className={`inline-block mr-[0.22em] ${cls}`} initial={{ opacity: 0, y: "0.45em", filter: "blur(10px)" }}
    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: 0.15 + i * 0.07, ease: easeOut }}>{w}</motion.span>
);

/* live: the clocks of a typical cross-border search, and whether the IST night desk is on */
const ZONES = [["New York", "America/New_York"], ["London", "Europe/London"], ["Dubai", "Asia/Dubai"], ["Mumbai", "Asia/Kolkata"], ["Singapore", "Asia/Singapore"]];
function useNow() {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(i); }, []);
  return t;
}
function Clocks() {
  const t = useNow();
  const ist = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(t));
  const m = +ist.find((p) => p.type === "hour").value * 60 + +ist.find((p) => p.type === "minute").value;
  const onShift = m >= 18 * 60 + 30 || m < 6 * 60 + 30;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mono text-[12px]">
      {ZONES.map(([c, z]) => {
        const h = +new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", hour: "2-digit" }).format(new Date(t));
        const day = h >= 8 && h < 19;
        return <span key={c} className="flex items-center gap-1.5"><span className={`w-1.5 h-1.5 rounded-full ${day ? "bg-ok" : "bg-mute/40"}`} />{c} <span className="text-mute">{clock(t, z).split(" ").slice(1).join(" ")}</span></span>;
      })}
      <span className={`px-2 py-0.5 rounded-[6px] ${onShift ? "bg-navy text-white" : "bg-lav text-ink"}`}>IST night desk: {onShift ? "on" : "opens 6:30 PM"}</span>
    </div>
  );
}

/* live: a draft comes in, the check marks it, the verdict lands */
function Live() {
  const order = ["chair", "board", "cfo", "cpo"];
  const [i, setI] = useState(0);
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStage((s) => { if (s === 2) { setI((n) => (n + 1) % order.length); return 0; } return s + 1; }), 1600);
    return () => clearInterval(t);
  }, []);
  const c = CASES.find((x) => x.id === order[i]);
  const r = review(c);
  const lines = c.draft.split("\n").filter(Boolean).slice(0, 3).join("\n");
  const rl = review(c, lines);
  const v = VERDICT[r.verdict];
  return (
    <div className="frame w-full max-w-[460px] shadow-[0_40px_80px_-40px_rgba(42,0,102,.45)]">
      <div className="flex justify-between items-center px-4 py-2.5 border-b border-line mono text-[11px] uppercase text-mute">
        <span>to {c.to.name} · {c.to.title}</span><span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-violet" />checking</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: .3 }} className="p-4">
          <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap h-[112px] overflow-hidden">{stage >= 1 ? marked(lines, rl.flags) : lines}</p>
          <div className="mt-3 flex items-center justify-between gap-3 h-[34px]">
            <span className="mono text-[11.5px] text-mute truncate">{stage >= 1 ? (r.flags[0]?.title || "every check passed") : <>reading<span className="caret">_</span></>}</span>
            <AnimatePresence>{stage >= 2 && <motion.span initial={{ scale: .6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ type: "spring", stiffness: 400, damping: 18 }} className={`shrink-0 px-3 py-1 rounded-[8px] text-[13px] font-bold ${v.cls}`}>{v.label}</motion.span>}</AnimatePresence>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Orbs({ y1, y2 }) {
  return (
    <>
      <motion.div style={{ y: y1 }} aria-hidden className="absolute -top-24 -left-24 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,#dcd8fb_0%,rgba(255,255,255,0)_65%)] pointer-events-none" />
      <motion.div style={{ y: y2 }} aria-hidden className="absolute top-40 -right-32 w-[620px] h-[620px] rounded-full bg-[radial-gradient(circle,#dfe5fd_0%,rgba(255,255,255,0)_65%)] pointer-events-none" />
    </>
  );
}

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 220]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const fy = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const a = "Every draft, read".split(" ");
  const b = "before a CEO does.".split(" ");
  return (
    <section ref={ref} className="relative overflow-hidden wash border-b border-line">
      <Orbs y1={y1} y2={y2} />
      <div className="relative max-w-[1320px] mx-auto px-5 md:px-8 pt-14 md:pt-24 pb-20 md:pb-28">
        <p className="mono text-[12px] uppercase text-violet2">For the AI Operations Associate role · remote India, night shift</p>
        <h1 className="kin mt-5 text-[clamp(44px,9.2vw,138px)]">
          <span className="block">{a.map((w, i) => word(w, i))}</span>
          <span className="block text-violet">{b.map((w, i) => word(w, i + a.length))}</span>
        </h1>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-10 md:gap-16 items-end">
          <motion.div initial={{ opacity: 0, y: 14, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: .9, ease: easeOut }}>
            <p className="text-[19px] md:text-[22px] leading-snug max-w-[40ch]">
              Your job post calls this role the judgment layer. So I wrote my judgment down as a check that reads each scheduling draft before it goes out.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#check" className="btn btn-v">Try the check <Arrow className="w-4 h-4" /></a>
              <a href={REPO} className="btn btn-ghost">Read the code</a>
            </div>
            <div className="mt-9"><Clocks /></div>
          </motion.div>
          <motion.div style={{ y: fy }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 1.1 }}><Live /></motion.div>
        </div>
      </div>
    </section>
  );
}

const SHOTS = ["v1", "v2", "v4", "v5", "v3", "v6", "v7"];
function Marquee() {
  const row = [...SHOTS, ...SHOTS];
  return (
    <section className="py-14 md:py-20 overflow-hidden">
      <Reveal className="max-w-[1320px] mx-auto px-5 md:px-8">
        <p className="mono text-[12px] uppercase text-violet2">Built from</p>
        <p className="mt-3 text-[18px] md:text-[20px] max-w-[64ch]">Your site, your Scheduling Benchmark and your posts on time zones, seniority, reschedules and confidential search. Where a check leans on your numbers, it links to them.</p>
      </Reveal>
      <div className="mt-9 flex gap-5 w-max marq">
        {row.map((s, i) => <img key={i} src={`./img/${s}.jpg`} alt="A page from tryvela.ai" loading="lazy" className="h-[170px] md:h-[250px] w-auto rounded-[12px] border border-line shadow-sm" />)}
      </div>
    </section>
  );
}

const WHY = {
  daydate: "The cheapest mistake to make and the most visible.",
  past: "Happens when a draft is written, then sent a day late.",
  notz: "Your data: people 5+ hours away reply about three times slower. An unclear zone adds a round.",
  ampm: "11:00 is two different meetings.",
  hours: "A 10 PM slot for Singapore is a no before it's read.",
  busy: "The calendar already knows; the draft should too.",
  name: "In a confidential search, a wrong name looks like a leak.",
  placeholder: "{{zoom_link}} should never reach a board member.",
  leak: "Your own post: ask how you'd know if the AI got something wrong.",
  tone: "The firm's voice, at the level of the person reading.",
  options: "Two or three slots; fewer invites a counter, more pushes work back.",
  essentials: "A confirmation says how, where and how long.",
  ack: "After a third move, your data says only about a third go ahead.",
  sendtime: "Sent overnight, the typical reply takes about seven hours.",
};
function Why() {
  return (
    <section className="bg-navy text-white">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-12 lg:gap-20 items-start">
        <Reveal>
          <p className="mono text-[12px] uppercase text-violet">Why build this</p>
          <h2 className="kin mt-4 text-[clamp(34px,4.8vw,62px)]">One wrong line can cost a six-figure search.</h2>
          <div className="mt-8 space-y-5 text-[17px] md:text-[19px] leading-relaxed text-white/75 max-w-[52ch]">
            <p>That's your job post, not me. The associate's work is reading what the AI wrote and catching what it missed: the time that lands at 10 PM in Singapore, the 7 AM call that's fine with a CEO and not with a peer, the other candidate's name that slipped in.</p>
            <p>Your blog on confidential search ends on the right question: <a href={SRC.confidential} className="underline decoration-white/30 underline-offset-4 hover:decoration-white">how would you know if it got something wrong?</a> A written checklist is one answer. It makes the review the same at 3 AM as at 9 PM, and every miss becomes a new line in the list.</p>
            <p>It doesn't replace the person on the desk. It tells them where to look first.</p>
          </div>
        </Reveal>
        <Reveal delay={.1}>
          <div className="rounded-[16px] border border-white/15 overflow-hidden">
            <div className="mono text-[11px] uppercase px-4 py-3 border-b border-white/15 text-violet">The playbook · {CHECKS.length} checks</div>
            {CHECKS.map((c) => (
              <div key={c.id} className="grid grid-cols-1 sm:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] gap-1 sm:gap-4 px-4 py-3 border-b border-white/10 last:border-0">
                <span className="text-[15px] font-semibold">{c.label}</span><span className="text-[14px] text-white/60">{WHY[c.id]}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const TESTS = [
  "reads a proposed time with its zone",
  "wall time in a zone converts to the right instant, DST included",
  "wrong weekday and a 10 PM Singapore slot are caught",
  "a clean confirmation is cleared to send",
  "another candidate's name and an internal note are caught",
  "7 AM is fine with a CEO but not with a VP",
  "wrong name, casual words, missing zone and AM/PM",
  "a clash with a board meeting and the third-move warning",
  "safe fixes correct the weekday and the greeting only",
  "safe fixes strip leaked sentences",
  "an empty draft doesn't throw",
];
function Tests() {
  return (
    <section className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-12 items-start">
      <Reveal>
        <p className="mono text-[12px] uppercase text-violet2">How it works</p>
        <h2 className="kin mt-4 text-[clamp(32px,4.4vw,56px)]">Plain rules a person can read and argue with.</h2>
        <ul className="mt-8 space-y-4 text-[16px] md:text-[17px] max-w-[52ch]">
          <li><b>Reads the times.</b> It finds every date and time in the draft, works out the zone, and turns each one into the hour on every person's clock.</li>
          <li><b>Knows the thread.</b> Names, titles, time zones, notes like "early calls only with a CEO", calendar blocks and the search's confidential names.</li>
          <li><b>Fixes only what's safe.</b> A wrong weekday, a missing zone, a wrong name, a leaked line, a casual word. Anything that needs judgment stays with a person.</li>
          <li><b>No model, no network.</b> It runs in the browser, so nothing in a confidential thread leaves the page.</li>
        </ul>
      </Reveal>
      <Reveal delay={.1}>
        <div className="frame overflow-hidden">
          <div className="mono text-[11px] uppercase px-4 py-3 border-b border-line flex justify-between text-mute"><span>npm test</span><span className="text-ok">{TESTS.length} passing</span></div>
          <ul className="p-4 mono text-[12px] space-y-1.5">
            {TESTS.map((t) => <li key={t} className="flex gap-2"><span className="text-ok">✔</span><span>{t}</span></li>)}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}

const ROLE = [
  ["Your night shift is my normal", "6:30 PM to 6:30 AM IST, six days a week works for me. I'm in Mumbai, and late hours are how I already work."],
  ["I've been on the human side of this", "20,000+ one-to-one consultations, and 600+ hiring interviews at Go Shoonya. I know what a candidate feels when a call moves twice."],
  ["I work with AI every day", "I'm a B.Tech AI student and I build AI automations, WhatsApp API flows and MCP servers. At Soul Yatri I built the Jyotish app, now used by 5,000 astrologers."],
  ["Honest about the gap", "I haven't worked inside an executive search firm. I read your benchmark and blog posts end to end to build this, and I'd learn the firms' habits one thread at a time."],
];
function Role() {
  return (
    <section id="me" className="border-t border-line bg-mist">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <p className="mono text-[12px] uppercase text-violet2">Why me</p>
          <h2 className="kin mt-4 text-[clamp(34px,5vw,66px)] max-w-[17ch]">Careful with words, fast with tools.</h2>
        </Reveal>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROLE.map(([h, t], i) => (
            <Reveal key={h} delay={i * .05} className="frame p-6 md:p-8">
              <h3 className="text-[20px] font-bold tracking-[-0.02em]">{h}</h3>
              <p className="mt-2 text-[16px] text-mute leading-relaxed">{t}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Final() {
  return (
    <section className="bg-plum text-white">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-20 md:py-28">
        <Reveal>
          <h2 className="kin text-[clamp(44px,7.4vw,104px)] max-w-[13ch]">Put me on the night desk.</h2>
          <p className="mt-6 text-[18px] text-white/80 max-w-[54ch]">I'm Dhruv Paleja, 20, from Mumbai. I've sent my application for this role to your team, and I can join immediately.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="mailto:chindhru@gmail.com?subject=Vela%20AI%20Operations%20Associate" className="btn bg-white text-plum">chindhru@gmail.com <Arrow className="w-4 h-4" /></a>
            <a href={REPO} className="btn border border-white/40">The code</a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <SmoothScroll />
      <div className="bg-plum text-white text-[13px] text-center px-4 py-2.5 mono">Not Vela's website. A job sample by Dhruv Paleja for the AI Operations Associate role.</div>
      <div className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-line">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-14 flex items-center justify-between gap-3">
          <span className="text-[15px] font-semibold tracking-[-0.02em] whitespace-nowrap"><span className="font-serif text-[18px] font-bold">Draft check</span> <span className="hidden sm:inline text-mute font-normal">for Vela</span></span>
          <nav className="flex items-center gap-5 text-[14px]">
            <a href="#check" className="hidden sm:inline text-mute hover:text-ink">The check</a>
            <a href="#me" className="btn btn-v !py-2 whitespace-nowrap">About me</a>
          </nav>
        </div>
      </div>
      <main>
        <Hero />
        <Marquee />
        <Reviewer />
        <Why />
        <Tests />
        <Role />
        <Final />
      </main>
      <footer className="max-w-[1320px] mx-auto px-5 md:px-8 py-8 mono text-[12px] text-mute">Made by Dhruv Paleja as a job sample. Not affiliated with Vela. Screens are from tryvela.ai. Every person, firm and thread in the samples is made up.</footer>
    </>
  );
}
