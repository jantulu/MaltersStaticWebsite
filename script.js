// Replace this with the public embed URL copied from Google Calendar settings.
const CALENDAR_EMBED_URL = "https://calendar.google.com/calendar/embed?src=cf2695e73cef0f86abaf95f12e1200bc1698a4acededa121601e6ba62f74203c%40group.calendar.google.com&ctz=America%2FChicago&mode=AGENDA&showTitle=0&showNav=0&showDate=0&showPrint=0&showTabs=0&showCalendars=0&showTz=0";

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

const yearLabel = document.querySelector("#year");
if (yearLabel) yearLabel.textContent = String(new Date().getFullYear());

if (CALENDAR_EMBED_URL) {
  const container = document.querySelector("#calendar-container");
  if (container) {
    const frame = document.createElement("iframe");
    frame.src = CALENDAR_EMBED_URL;
    frame.title = "Manty Malters public events calendar";
    frame.loading = "lazy";
    frame.referrerPolicy = "no-referrer-when-downgrade";
    container.replaceChildren(frame);
    const calendarLink = document.querySelector("#calendar-link");
    if (calendarLink) calendarLink.href = CALENDAR_EMBED_URL;
  }
} else {
  document.querySelector("#calendar-link")?.setAttribute("hidden", "");
}


// Filter the local recipe archive without a server or external dependency.
const recipeSearch = document.querySelector("[data-recipe-search]");
recipeSearch?.addEventListener("input", () => {
  const query = recipeSearch.value.trim().toLowerCase();
  const entries = [...document.querySelectorAll(".recipe-entry")];
  let visible = 0;
  entries.forEach((entry) => {
    const matches = entry.dataset.search.includes(query);
    entry.hidden = !matches;
    if (matches) visible += 1;
  });
  const empty = document.querySelector(".empty-results");
  if (empty) empty.hidden = visible > 0;
});


// Render BeerXML recipe details in-page; keep XML available as a download.
const recipeDialog = document.querySelector("#recipe-dialog");
const recipeDialogBody = recipeDialog?.querySelector("[data-recipe-dialog-body]");
const dialogTitle = recipeDialog?.querySelector("#recipe-dialog-title");

const xmlText = (element, tag) => element.getElementsByTagName(tag)[0]?.textContent?.trim() || "";
const xmlDisplay = (element, displayTag, valueTag) => xmlText(element, displayTag) || xmlText(element, valueTag);

function addRecipeSection(title, lines) {
  if (!lines.length || !recipeDialogBody) return;
  const section = document.createElement("section");
  section.className = "recipe-detail-section";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const list = document.createElement("ul");
  lines.forEach((line) => {
    const item = document.createElement("li");
    item.textContent = line;
    list.append(item);
  });
  section.append(heading, list);
  recipeDialogBody.append(section);
}

function recipeRows(recipe, groupTag, itemTag, formatter) {
  const group = recipe.getElementsByTagName(groupTag)[0];
  if (!group) return [];
  return [...group.getElementsByTagName(itemTag)].map(formatter).filter(Boolean);
}

async function openRecipe(button) {
  if (!recipeDialog || !recipeDialogBody || !dialogTitle) return;
  recipeDialogBody.replaceChildren();
  const loading = document.createElement("p");
  loading.textContent = "Loading recipe…";
  recipeDialogBody.append(loading);
  recipeDialog.showModal();

  try {
    const response = await fetch(button.dataset.recipeView);
    if (!response.ok) throw new Error("Recipe file could not be loaded.");
    const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
    if (xml.querySelector("parsererror")) throw new Error("Recipe file is not valid XML.");
    const recipe = xml.getElementsByTagName("RECIPE")[0];
    if (!recipe) throw new Error("No recipe data found.");
    dialogTitle.textContent = xmlText(recipe, "NAME") || "Recipe details";
    recipeDialogBody.replaceChildren();

    const brewer = xmlText(recipe, "BREWER");
    const type = xmlText(recipe, "TYPE");
    const introduction = document.createElement("p");
    introduction.className = "recipe-brewer";
    introduction.textContent = [type, brewer && `Shared by ${brewer}`].filter(Boolean).join(" · ");
    recipeDialogBody.append(introduction);

    const stats = [
      ["Batch", xmlDisplay(recipe, "DISPLAY_BATCH_SIZE", "BATCH_SIZE")],
      ["Original gravity", xmlDisplay(recipe, "DISPLAY_OG", "OG")],
      ["Final gravity", xmlDisplay(recipe, "DISPLAY_FG", "FG")],
      ["Alcohol", xmlDisplay(recipe, "DISPLAY_ABV", "ABV")],
      ["Bitterness", xmlDisplay(recipe, "DISPLAY_IBU", "IBU")],
      ["Color", xmlDisplay(recipe, "DISPLAY_EST_COLOR", "EST_COLOR")]
    ].filter(([, value]) => value);
    if (stats.length) {
      const grid = document.createElement("dl");
      grid.className = "recipe-stats";
      stats.forEach(([label, value]) => {
        const stat = document.createElement("div");
        stat.className = "recipe-stat";
        const term = document.createElement("dt"); term.textContent = label;
        const data = document.createElement("dd"); data.textContent = value;
        stat.append(term, data);
        grid.append(stat);
      });
      recipeDialogBody.append(grid);
    }

    addRecipeSection("Fermentables", recipeRows(recipe, "FERMENTABLES", "FERMENTABLE", item => {
      const amount = xmlDisplay(item, "DISPLAY_AMOUNT", "AMOUNT");
      return [amount, xmlText(item, "NAME")].filter(Boolean).join(" · ");
    }));
    addRecipeSection("Hops", recipeRows(recipe, "HOPS", "HOP", item => {
      const amount = xmlDisplay(item, "DISPLAY_AMOUNT", "AMOUNT");
      const time = xmlDisplay(item, "DISPLAY_TIME", "TIME");
      return [amount, xmlText(item, "NAME"), xmlText(item, "USE"), time].filter(Boolean).join(" · ");
    }));
    addRecipeSection("Yeast", recipeRows(recipe, "YEASTS", "YEAST", item => {
      const amount = xmlDisplay(item, "DISPLAY_AMOUNT", "AMOUNT");
      const product = [xmlText(item, "LABORATORY"), xmlText(item, "PRODUCT_ID")].filter(Boolean).join(" ");
      return [amount, xmlText(item, "NAME"), product].filter(Boolean).join(" · ");
    }));
    addRecipeSection("Other ingredients", recipeRows(recipe, "MISCS", "MISC", item => {
      const amount = xmlDisplay(item, "DISPLAY_AMOUNT", "AMOUNT");
      return [amount, xmlText(item, "NAME"), xmlText(item, "USE"), xmlDisplay(item, "DISPLAY_TIME", "TIME")].filter(Boolean).join(" · ");
    }));

    const mash = recipe.getElementsByTagName("MASH_STEPS")[0];
    const steps = mash ? [...mash.getElementsByTagName("MASH_STEP")].map((step, i) => {
      const displayTemp = xmlText(step, "DISPLAY_STEP_TEMP");
      const rawTemp = xmlText(step, "STEP_TEMP");
      const temp = displayTemp || (rawTemp ? `${Number(rawTemp).toFixed(1)} °C` : "");
      const rawTime = xmlText(step, "DISPLAY_STEP_TIME") || xmlText(step, "STEP_TIME");
      const time = rawTime && Number.isFinite(Number.parseFloat(rawTime)) ? `${Math.round(Number.parseFloat(rawTime))} min` : rawTime;
      return [xmlText(step, "NAME") || `Step ${i + 1}`, temp, time].filter(Boolean).join(" · ");
    }) : [];
    addRecipeSection("Mash schedule", steps);

    const notes = xmlText(recipe, "NOTES");
    if (notes) {
      const section = document.createElement("section");
      section.className = "recipe-detail-section recipe-notes";
      const heading = document.createElement("h3");
      heading.textContent = "Brewer’s notes";
      const paragraph = document.createElement("p");
      paragraph.textContent = notes;
      section.append(heading, paragraph);
      recipeDialogBody.append(section);
    }

    const download = document.createElement("a");
    download.className = "under-link";
    download.href = button.dataset.recipeView;
    download.download = "";
    download.textContent = "Download the original BeerXML file";
    recipeDialogBody.append(download);
  } catch (error) {
    recipeDialogBody.replaceChildren();
    const message = document.createElement("p");
    message.textContent = error.message || "Recipe could not be displayed.";
    recipeDialogBody.append(message);
  }
}

document.querySelectorAll("[data-recipe-view]").forEach(button => {
  button.addEventListener("click", () => openRecipe(button));
});
recipeDialog?.querySelector("[data-close-recipe]")?.addEventListener("click", () => recipeDialog.close());
recipeDialog?.addEventListener("click", event => {
  if (event.target === recipeDialog) recipeDialog.close();
});
