////this javascript writed with ai idont write


"use strict";
const $ = (id) => document.getElementById(id);
const PLATFORMS = {
  "YouTube Music": {
    hosts: ["music.youtube.com"],
    link: "https://takeout.google.com/",
    note: "YouTube Music is protected by Google. Use Premium offline mode or Takeout for your own data.",
  },
  YouTube: {
    hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
    link: "https://takeout.google.com/",
    note: "YouTube is protected by Google. Use Studio or Takeout for videos you own.",
  },
  Spotify: {
    hosts: ["open.spotify.com"],
    link: "https://open.spotify.com/",
    note: "Spotify content is protected. Use offline mode in the Spotify app.",
  },
  Instagram: {
    hosts: ["instagram.com", "www.instagram.com"],
    link: "https://accountscenter.instagram.com/info_and_permissions/",
    note: "Instagram content is protected. Request a data export for posts you own.",
  },
};

// Storage can be blocked (private mode), so every access is guarded.
const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
};
function parse(text) {
  try {
    const url = new URL(text.trim());
    return url.protocol === "https:" && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}
const detect = (url) =>
  Object.keys(PLATFORMS).find((n) =>
    PLATFORMS[n].hosts.includes(url.hostname),
  ) || "Direct link";

function notify(type, text, link) {
  const box = $("status");
  box.hidden = false;
  box.className = type;
  box.textContent = text + " ";
  if (link) {
    const a = Object.assign(document.createElement("a"), {
      href: link,
      textContent: "Open official page",
      target: "_blank",
      rel: "noopener noreferrer",
    });
    box.append(a);
  }
}
function select(name) {
  document
    .querySelectorAll("[data-platform]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.platform === name),
    );
}
function onInput() {
  const url = parse($("url").value);
  const name = url && detect(url);
  select(name);
  $("detected").textContent = name
    ? "Platform: " + name
    : "Direct media links download here. You can also drag a link onto this page.";
  $("status").hidden = true;
}

async function fetchMedia(url, filename) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The server answered ${res.status}.`);
  const type = (res.headers.get("content-type") || "").split(";")[0];
  if (!/^(audio|video|image)\//.test(type) &&
      type !== "application/octet-stream")
    throw new Error("This link is not a media file.");
  const total = Number(res.headers.get("content-length"));
  if (!res.body) throw new Error("The file host returned no downloadable data.");
  const reader = res.body.getReader();
  const parts = [];
  let done = 0;
  $("progress").hidden = false;
  $("progress").removeAttribute("value");
  for (let c = await reader.read(); !c.done; c = await reader.read()) {
    parts.push(c.value);
    done += c.value.length;
    if (total) $("progress").value = (done / total) * 100;
  }
  if (!done || (total && done < total))
    throw new Error("The file is incomplete.");
  const name =
    filename || url.pathname.split("/").pop() || "media." + type.split("/")[1];
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(new Blob(parts, { type })),
    download: name,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

function openDirectLink(url, filename) {
  const link = Object.assign(document.createElement("a"), {
    href: url.href,
    target: "_blank",
    rel: "noopener noreferrer",
  });
  if (filename) link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

async function start(event) {
  event.preventDefault();
  if ($("go").disabled) return;
  const url = parse($("url").value);
  if (!url) return notify("error", "Enter a full https:// link.");
  const name = detect(url);
  const platform = PLATFORMS[name];
  if (platform) return notify("info", platform.note, platform.link);
  $("go").disabled = true;
  $("go").textContent = "Working…";
  notify("info", "Checking the file…");
  try {
    await fetchMedia(url);
    notify("success", "File received and sent to your browser’s downloads.");
  } catch (e) {
    if (e instanceof TypeError) {
      openDirectLink(url);
      notify(
        "info",
        "Browser access was blocked by CORS. The direct file page was opened for download.",
      );
    } else {
      notify("error", e.message);
    }
  } finally {
    $("go").disabled = false;
    $("go").textContent = "→ Fetch";
    $("progress").hidden = true;
  }
}

function applyTheme(value) {
  const light =
    value === "light" ||
    (value === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
}
$("theme").value = store.get("ayhanx-theme", "dark");
applyTheme($("theme").value);
$("theme").onchange = (e) => {
  store.set("ayhanx-theme", e.target.value);
  applyTheme(e.target.value);
};
$("form").onsubmit = start;
$("url").oninput = onInput;
$("paste").onclick = async () => {
  try {
    $("url").value = await navigator.clipboard.readText();
    onInput();
  } catch {
    notify(
      "error",
      "Clipboard access was blocked. Paste with Ctrl+V or long-press.",
    );
  }
};
$("clear").onclick = () => {
  $("url").value = "";
  onInput();
  $("url").focus();
};
document.querySelectorAll("[data-platform]").forEach(
  (b) =>
    (b.onclick = () => {
      select(b.dataset.platform);
      $("url").placeholder = `Paste a ${b.dataset.platform} link`;
      $("url").focus();
    }),
);
document
  .querySelectorAll(".menu nav a")
  .forEach(
    (a) => (a.onclick = () => (document.querySelector(".menu").open = false)),
  );

// Keep icons available even when external CDNs are blocked.
function createLocalIcons() {
  const icons = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l2-2a5 5 0 0 0-7.07-7.07l-1.15 1.15"/><path d="M14 11a5 5 0 0 0-7.54-.54l-2 2a5 5 0 0 0 7.07 7.07l1.15-1.15"/>',
    github: '<path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.69c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94A3.87 3.87 0 0 1 6.08 8.2a3.6 3.6 0 0 1 .1-2.65s.84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.37.84.4 1.79.1 2.65a3.87 3.87 0 0 1 1.03 2.69c0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85V21c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
    instagram: '<rect width="20" height="20" x="2" y="2" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".5" fill="currentColor"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  };

  document.querySelectorAll("[data-lucide]").forEach((node) => {
    const name = node.dataset.lucide;
    if (!icons[name]) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "lucide lucide-" + name);
    svg.innerHTML = icons[name];
    node.replaceWith(svg);
  });
}
createLocalIcons();
// Ctrl+V and drag-and-drop anywhere on the page fill the link box
function fill(text) {
  $("url").value = text.trim();
  onInput();
  $("url").focus();
}
addEventListener("paste", (e) => {
  if (e.target.closest("input")) return;
  e.preventDefault();
  fill(e.clipboardData.getData("text"));
});
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => {
  e.preventDefault();
  fill(e.dataTransfer.getData("text"));
});
