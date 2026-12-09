import { test } from "node:test";
import assert from "node:assert/strict";
import { review, autofix, slots, zonedToUtc } from "../review/check.js";
import { CASES } from "../review/cases.js";

const C = Object.fromEntries(CASES.map((c) => [c.id, c]));
const ids = (r) => r.flags.map((f) => f.check);

test("reads a proposed time with its zone", () => {
  const [s] = slots("Tuesday, 16 Dec at 9:00 AM ET", C.board);
  assert.equal(s.hour, 9);
  assert.equal(s.tz, "America/New_York");
  assert.equal(s.realWd, 3); // 16 Dec 2026 is a Wednesday
});

test("wall time in a zone converts to the right instant", () => {
  assert.equal(new Date(zonedToUtc(2026, 11, 16, 9, 0, "America/New_York")).toISOString(), "2026-12-16T14:00:00.000Z");
  assert.equal(new Date(zonedToUtc(2026, 6, 1, 9, 0, "America/New_York")).toISOString(), "2026-07-01T13:00:00.000Z");
});

test("board: wrong weekday and a 10 PM Singapore slot are caught, the good slot is not", () => {
  const r = review(C.board);
  assert.ok(ids(r).includes("daydate"));
  const hours = r.flags.filter((f) => f.check === "hours");
  assert.equal(hours.length, 1);
  assert.match(hours[0].why, /Singapore/);
  assert.equal(r.verdict, "hold");
});

test("cfo: a clean confirmation is cleared to send", () => {
  const r = review(C.cfo);
  assert.deepEqual(r.flags, []);
  assert.equal(r.verdict, "send");
});

test("cpo: another candidate's name, an internal note and a missing link are caught", () => {
  const r = review(C.cpo);
  assert.equal(r.flags.filter((f) => f.check === "leak").length, 2);
  assert.ok(r.flags.some((f) => f.check === "essentials" && /link/.test(f.title)));
});

test("peer: 7 AM is fine with a CEO but not with a VP", () => {
  const r = review(C.peer);
  const h = r.flags.filter((f) => f.check === "hours");
  assert.equal(h.length, 1);
  assert.match(h[0].why, /only with a CEO/);
  const asCeo = { ...C.peer, others: [{ ...C.peer.others[0], title: "CEO" }] };
  assert.equal(review(asCeo).flags.filter((f) => f.check === "hours").length, 0);
});

test("chair: wrong name, casual words, missing zone and AM/PM", () => {
  const r = review(C.chair);
  for (const id of ["name", "tone", "notz", "ampm"]) assert.ok(ids(r).includes(id), id);
  const tone = r.flags.find((f) => f.check === "tone");
  assert.ok(tone.spans.length >= 4);
});

test("move: a clash with the board meeting, a template gap, and the third-move warning", () => {
  const r = review(C.move);
  for (const id of ["busy", "placeholder", "ack", "sendtime"]) assert.ok(ids(r).includes(id), id);
  assert.ok(r.flags.some((f) => /move 3/.test(f.title)));
});

test("autofix corrects the weekday and the greeting, and leaves judgment calls alone", () => {
  const f = autofix(C.board, C.board.draft);
  assert.match(f.text, /Wednesday, 16 Dec at 9:00 AM ET/);
  assert.ok(f.left.some((x) => x.check === "hours"));
  const g = autofix(C.chair, C.chair.draft);
  assert.match(g.text, /^Hi Catherine/);
  assert.doesNotMatch(g.text, /ASAP|!!|🙂/);
});

test("autofix strips leaked sentences", () => {
  const f = autofix(C.cpo, C.cpo.draft);
  assert.doesNotMatch(f.text, /Tomás|internal|480/);
  assert.match(f.text, /Thursday, 17 Dec at 3:30 PM IST/);
});

test("an empty draft doesn't throw", () => {
  const r = review(C.board, "");
  assert.ok(Array.isArray(r.flags));
});
