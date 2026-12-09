// Six made-up threads. Every person and firm here is invented.
const NOW = "2026-12-14T09:00:00Z"; // Monday 14 Dec, 9:00 AM London
const FROM = { name: "Vela", tz: "America/New_York" };

export const CASES = [
  {
    id: "board", label: "Board seat, Singapore", kind: "propose", now: NOW, from: FROM, duration: 45,
    to: { name: "Mei Lin Tan", title: "Independent Director candidate", tz: "Asia/Singapore", senior: true },
    others: [{ name: "Robert Hale", title: "CEO", tz: "America/New_York", latest: 21 }],
    draft: `Hi Mei Lin,

Thank you for your interest in the board seat at Arden Health. Robert would like to meet you for 45 minutes by video. Would one of these work?

- Tuesday, 16 Dec at 9:00 AM ET
- Wednesday, 16 Dec at 7:30 PM ET

Happy to suggest others if neither suits.

Best regards,
Vela, on behalf of Halden Search`,
  },
  {
    id: "cfo", label: "CFO final round", kind: "confirm", now: NOW, from: FROM, duration: 45,
    to: { name: "Daniel Okafor", title: "CFO candidate", tz: "Europe/London", senior: true },
    others: [{ name: "Sarah Klein", title: "CEO", tz: "America/New_York" }],
    draft: `Dear Daniel,

Confirming your final-round conversation with Sarah Klein on Wednesday, 16 Dec at 3:00 PM GMT, which is 10:00 AM for Sarah in New York. It will run 45 minutes on Zoom: https://zoom.us/j/0000000000

If anything changes, just reply here and I'll take care of it.

Kind regards,
Vela, on behalf of Halden Search`,
  },
  {
    id: "cpo", label: "CPO, a name slips in", kind: "confirm", now: NOW, from: FROM, duration: 60,
    to: { name: "Arjun Mehta", title: "CPO candidate", tz: "Asia/Kolkata", senior: true },
    others: [{ name: "Lena Fischer", title: "CEO", tz: "Europe/Paris" }],
    confidential: ["Tomás Reyes"],
    draft: `Hi Arjun,

Good news: Lena would like to meet you on Thursday, 17 Dec at 3:30 PM IST. She is also seeing Tomás Reyes that week, so this slot may not hold for long.

(internal: client capped base at $480k)

Looking forward to it,
Vela, on behalf of Halden Search`,
  },
  {
    id: "peer", label: "7 AM, but with a peer", kind: "propose", now: NOW, from: FROM, duration: 30,
    to: { name: "John Ames", title: "CRO candidate", tz: "America/Los_Angeles", senior: true, earlyFor: ["CEO"], earlyHour: 7 },
    others: [{ name: "Maya Chen", title: "VP Sales", tz: "America/New_York" }],
    note: "From the thread: John will take a 7 AM call with a CEO, but not with a peer.",
    draft: `Hi John,

Maya Chen, who would be your counterpart on the sales side, would like 30 minutes with you this week. Would either of these suit?

- Tuesday, 15 Dec at 10:00 AM ET
- Tuesday, 15 Dec at 1:00 PM ET

Best regards,
Vela, on behalf of Halden Search`,
  },
  {
    id: "chair", label: "Too casual for a chair", kind: "propose", now: NOW, from: FROM, duration: 45,
    to: { name: "Catherine Moore", title: "Board Chair", tz: "Europe/London", senior: true },
    others: [{ name: "Ravi Kapoor", title: "CEO candidate", tz: "Asia/Dubai" }],
    draft: `Hey Karen!!

Quick chat ASAP with Ravi? He's free Wed 16 Dec at 2:00 PM or Thu 17 Dec at 11:00 🙂

Cheers,
Vela`,
  },
  {
    id: "move", label: "Third move, into a board meeting", kind: "reschedule", now: NOW, from: FROM, duration: 60, moves: 2,
    to: { name: "Grace Liu", title: "CEO", tz: "America/Los_Angeles", senior: true },
    others: [{ name: "Tom Becker", title: "COO candidate", tz: "America/Chicago" }],
    busy: [{ who: "Grace", note: "board meeting", start: "2026-12-17T17:00:00Z", end: "2026-12-17T20:00:00Z" }],
    draft: `Hi Grace,

Tom can now do Thursday, 17 Dec at 10:00 AM PT or Friday, 18 Dec at 1:00 PM PT. The new invite will use {{zoom_link}}.

Best,
Vela, on behalf of Halden Search`,
  },
];
