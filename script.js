// Opening hours by weekday (0 = Sunday), in 24h Portland time.
const HOURS = { 0: [8, 14], 1: [7, 15], 2: [7, 15], 3: [7, 15], 4: [7, 15], 5: [7, 15], 6: [8, 14] };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const to12 = (h) => h % 12 || 12;

function portlandNow() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return { day: DAYS.indexOf(get("weekday")), hour: Number(get("hour")) };
}

function statusFor({ day, hour }) {
  const [opens, closes] = HOURS[day];
  if (hour >= opens && hour < closes) return { open: true, text: `Open now, until ${to12(closes)}` };
  if (hour < opens) return { open: false, text: `Closed. Open at ${to12(opens)} this morning` };
  return { open: false, text: `Closed. Back at ${to12(HOURS[(day + 1) % 7][0])} tomorrow` };
}

function showStatus() {
  const now = portlandNow();
  const { open, text } = statusFor(now);
  document.querySelectorAll("[data-status]").forEach((el) => {
    el.textContent = text;
    el.classList.toggle("open", open);
  });
  document.querySelectorAll("[data-day]").forEach((row) => {
    row.classList.toggle("today", Number(row.dataset.day) === now.day);
  });
}
showStatus();
setInterval(showStatus, 60_000);

// Concept only: Square and Instagram have no real pages, so explain instead.
// For a live site, put the real URLs in the links and delete this block and the <dialog>.
const demo = document.getElementById("demo");
document.querySelectorAll("[data-demo]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const square = link.dataset.demo === "square";
    document.getElementById("demo-title").textContent = square ? "This is where Square opens." : "This is where Instagram opens.";
    document.getElementById("demo-text").textContent = square
      ? "Pip & Pour is a concept project, so there’s no real order page to send you to. No coffee either. Sorry."
      : "Pip & Pour is a concept project, so there’s no real account to follow. The dog is also fictional. Sorry.";
    closeNav();
    demo.showModal();
  });
});

// The dog on the home page watches the pointer. There is one per hero layout; only one shows.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const dogs = [...document.querySelectorAll(".dog")];
  addEventListener("pointermove", (event) => {
    for (const dog of dogs) {
      const eyes = dog.querySelector(".eyes");
      const box = eyes.getBoundingClientRect();
      if (!box.width) continue;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(3, distance / 30);
      eyes.style.transform = `translate(${(dx / distance) * reach}px, ${(dy / distance) * reach}px)`;
    }
  }, { passive: true });
}

// Close the small-screen menu when the layout goes back to the desktop header,
// and before the concept notice opens on top of it.
const nav = document.getElementById("nav");
const closeNav = () => nav.matches(":popover-open") && nav.hidePopover();
matchMedia("(max-width: 860px), (max-width: 1100px) and (orientation: portrait)").addEventListener("change", closeNav);

// Catering: write the email as the form is filled in.
const form = document.getElementById("cater-form");
if (form) {
  const { people, when, company, notes } = form.elements;
  const subject = document.getElementById("subject");
  const body = document.getElementById("letter-body");
  const copyStatus = document.getElementById("copy-status");
  const NOTICE = 48 * 3600_000;

  const checkNotice = () => {
    const tooSoon = when.value && new Date(when.value) < Date.now() + NOTICE;
    when.setCustomValidity(tooSoon ? "We need 48 hours’ notice. Pick a later time?" : "");
  };

  const write = () => {
    const date = when.value && new Date(when.value).toLocaleString("en-US", {
      weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
    });
    const team = company.value.trim();
    const extra = notes.value.trim();
    document.getElementById("people-out").textContent = people.value;
    subject.textContent = `Catering for ${people.value}${team ? `, ${team}` : ""}`;
    body.textContent = [
      "Hi Pip & Pour,",
      `We’d like a catering box for ${people.value} people${date ? ` on ${date}` : ""}.`,
      team && `It’s for ${team}.`,
      extra && `Good to know: ${extra}`,
      "Thanks!",
    ].filter(Boolean).join("\n\n");
    copyStatus.textContent = "";
    checkNotice();
  };
  form.addEventListener("input", write);
  write();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    location.href = `mailto:catering@pipandpour.example?subject=${encodeURIComponent(subject.textContent)}&body=${encodeURIComponent(body.textContent)}`;
  });

  document.getElementById("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`${subject.textContent}\n\n${body.textContent}`);
      copyStatus.textContent = "Copied. Paste it into an email to us.";
    } catch {
      copyStatus.textContent = "Couldn’t copy. Select the text above instead.";
    }
  });
}

// iOS Safari only shows :active (the button press) when a touch listener exists.
document.addEventListener("touchstart", () => {}, { passive: true });
