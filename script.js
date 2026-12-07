// Replace this with the public embed URL copied from Google Calendar settings.
const CALENDAR_EMBED_URL = "";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-nav");

menuButton?.addEventListener("click", () => {
  const expanded = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!expanded));
  navigation?.classList.toggle("is-open", !expanded);
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuButton?.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  });
});

document.querySelector("#year").textContent = String(new Date().getFullYear());

if (CALENDAR_EMBED_URL) {
  const container = document.querySelector("#calendar-container");
  const frame = document.createElement("iframe");
  frame.src = CALENDAR_EMBED_URL;
  frame.title = "Manty Malters public events calendar";
  frame.loading = "lazy";
  frame.referrerPolicy = "no-referrer-when-downgrade";
  container.replaceChildren(frame);

  const calendarLink = document.querySelector("#calendar-link");
  calendarLink.href = CALENDAR_EMBED_URL;
  calendarLink.classList.remove("is-hidden");
} else {
  document.querySelector("#calendar-link").hidden = true;
}
