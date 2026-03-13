const state = {
  fishHuts: [],
  events: [],
  prizes: [],
  locationOptions: [],
  ageOptions: [],
  mentors: []
};

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

function showResult(id, text, isError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.classList.add("visible");
  el.classList.toggle("error", isError);
}

function formatMapsUrl(query) {
  return `https://www.google.com/maps/search/${encodeURIComponent(query)}`;
}

function renderFishHuts() {
  const container = document.getElementById("fishHutList");
  if (!container) return;

  container.innerHTML = state.fishHuts
    .map(
      (hut) => `
        <article class="hut-item">
          <h4>${hut.name}</h4>
          <div class="hut-meta">
            <span class="pill">${hut.location}</span>
          </div>
          <p>${hut.note}</p>
          <p><strong>Coming soon:</strong> ${hut.nextEvent}</p>
          <a class="button tertiary" target="_blank" rel="noreferrer" href="${formatMapsUrl(hut.location)}">Open in Google Maps</a>
        </article>
      `
    )
    .join("");
}

function bindEventSignupButtons(container) {
  container.querySelectorAll("[data-event-id]").forEach((button) => {
    button.addEventListener("click", async () => {
      const attendeeName = window.prompt("Enter the parent or child name for signup:");
      if (!attendeeName) return;

      try {
        const payload = await requestJson(`/api/events/${button.dataset.eventId}/signup`, {
          method: "POST",
          body: JSON.stringify({ attendeeName })
        });
        window.alert(payload.message);
      } catch (error) {
        window.alert(error.message);
      }
    });
  });
}

function renderEvents(targetId, limit) {
  const container = document.getElementById(targetId);
  if (!container) return;
  const subset = typeof limit === "number" ? state.events.slice(0, limit) : state.events;
  container.innerHTML = subset
    .map(
      (event) => `
        <article class="event-card">
          <h4>${event.title}</h4>
          <div class="event-meta">
            <span class="pill">${event.date}</span>
            <span class="pill">${event.location}</span>
            <span class="pill">${event.ages}</span>
          </div>
          <p><strong>Hosted by:</strong> ${event.host}</p>
          <p>${event.description}</p>
          <button class="button secondary" data-event-id="${event.id}">Sign Up</button>
        </article>
      `
    )
    .join("");

  bindEventSignupButtons(container);
}

function renderMentors(location = "Bronx, NY", ageRange = "10-12") {
  const list = document.getElementById("mentorList");
  const select = document.getElementById("mentorContact");
  if (!list) return;

  if (state.mentors.length === 0) {
    list.innerHTML = `
      <article class="mentor-card">
        <h4>No mentors in the current 30-minute radius</h4>
        <p>Try another nearby location or age range to see more verified mentors.</p>
      </article>
    `;
    if (select) {
      select.innerHTML = `<option value="">No mentors available</option>`;
    }
    return;
  }

  list.innerHTML = state.mentors
    .map(
      (mentor) => `
        <article class="mentor-card">
          <div class="section-heading">
            <div>
              <h4>${mentor.name}</h4>
              <p>${mentor.description}</p>
            </div>
            <span class="badge verified">Verified Badge</span>
          </div>
          <div class="mentor-meta">
            <span class="pill">${mentor.location}</span>
            <span class="badge distance">${mentor.travelMinutes} min from ${location}</span>
            <span class="pill">Best for ${mentor.ages.join(", ")}</span>
          </div>
          <p><strong>Specialties:</strong> ${mentor.specialties.join(", ")}</p>
          <p><strong>Availability:</strong> ${mentor.availability}</p>
          <div class="button-row">
            <button class="button primary schedule-call" data-mentor="${mentor.name}">Schedule Call / Zoom</button>
            <button class="button tertiary message-shortcut" data-mentor-id="${mentor.id}">Message Mentor</button>
          </div>
        </article>
      `
    )
    .join("");

  if (select) {
    select.innerHTML = state.mentors.map((mentor) => `<option value="${mentor.id}">${mentor.name}</option>`).join("");
  }

  list.querySelectorAll(".schedule-call").forEach((button) => {
    button.addEventListener("click", () => {
      window.alert(
        `Scheduling request sent for ${button.dataset.mentor}. Connect calendar and Zoom APIs later for production.`
      );
    });
  });

  list.querySelectorAll(".message-shortcut").forEach((button) => {
    button.addEventListener("click", () => {
      if (select) {
        select.value = button.dataset.mentorId;
        select.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  });
}

function renderPrizes() {
  const list = document.getElementById("prizeList");
  if (!list) return;
  list.innerHTML = state.prizes
    .map(
      (prize, index) => `
        <article class="prize-card">
          <h4>Prize ${index + 1}</h4>
          <p>${prize}</p>
        </article>
      `
    )
    .join("");
}

async function loadBootstrap() {
  if (state.events.length > 0) return;
  const payload = await requestJson("/api/bootstrap");
  state.fishHuts = payload.fishHuts;
  state.events = payload.events;
  state.prizes = payload.prizes;
  state.locationOptions = payload.locationOptions;
  state.ageOptions = payload.ageOptions;
}

async function loadMentors(location, ageRange) {
  const payload = await requestJson(
    `/api/mentors?location=${encodeURIComponent(location)}&ageRange=${encodeURIComponent(ageRange)}`
  );
  state.mentors = payload.mentors;
  renderMentors(location, ageRange);
}

async function initHome() {
  await loadBootstrap();
  renderFishHuts();
  renderEvents("homeEventList", 3);

  const locationInput = document.getElementById("locationInput");
  const mapFrame = document.getElementById("mapFrame");
  if (locationInput && mapFrame) {
    locationInput.addEventListener("input", () => {
      const value = encodeURIComponent(`${locationInput.value} lakes and parks`);
      mapFrame.src = `https://maps.google.com/maps?q=${value}&z=9&output=embed`;
    });
  }
}

async function initMentorship() {
  await loadBootstrap();
  const locationSelect = document.getElementById("parentLocation");
  const ageSelect = document.getElementById("ageRange");
  const matchForm = document.getElementById("matchForm");
  const verificationForm = document.getElementById("verificationForm");
  const messageForm = document.getElementById("messageForm");

  if (locationSelect) {
    locationSelect.innerHTML = state.locationOptions.map((location) => `<option>${location}</option>`).join("");
  }
  if (ageSelect) {
    ageSelect.innerHTML = state.ageOptions
      .map((age) => `<option value="${age}">Ages ${age}</option>`)
      .join("");
    ageSelect.value = "10-12";
  }

  await loadMentors(locationSelect.value, ageSelect.value);

  if (matchForm) {
    matchForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await loadMentors(locationSelect.value, ageSelect.value);
      } catch (error) {
        showResult("messageResult", error.message, true);
      }
    });
  }

  if (verificationForm) {
    verificationForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(verificationForm);
      try {
        const payload = await requestJson("/api/mentor-verifications", {
          method: "POST",
          body: JSON.stringify({
            fullName: form.get("fullName"),
            email: form.get("email"),
            idType: form.get("idType"),
            legalSignature: form.get("legalSignature"),
            consent: form.get("consent") === "on"
          })
        });
        showResult("verificationResult", payload.message);
        verificationForm.reset();
      } catch (error) {
        showResult("verificationResult", error.message, true);
      }
    });
  }

  if (messageForm) {
    messageForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(messageForm);
      try {
        const payload = await requestJson("/api/messages", {
          method: "POST",
          body: JSON.stringify({
            mentorId: form.get("mentorId"),
            contactMethod: form.get("contactMethod"),
            message: form.get("message"),
            parentLocation: locationSelect.value,
            childAgeRange: ageSelect.value
          })
        });
        showResult("messageResult", payload.message);
        messageForm.reset();
        if (document.getElementById("mentorContact")) {
          document.getElementById("mentorContact").innerHTML = state.mentors
            .map((mentor) => `<option value="${mentor.id}">${mentor.name}</option>`)
            .join("");
        }
      } catch (error) {
        showResult("messageResult", error.message, true);
      }
    });
  }
}

async function initEvents() {
  await loadBootstrap();
  renderEvents("eventPageList");
  const form = document.getElementById("eventCreateForm");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      try {
        const payload = await requestJson("/api/events", {
          method: "POST",
          body: JSON.stringify({
            title: data.get("title"),
            location: data.get("location"),
            dateTime: data.get("dateTime"),
            description: data.get("description")
          })
        });
        state.events.unshift(payload.event);
        renderEvents("eventPageList");
        showResult("eventCreateResult", "Event published and added to the upcoming events list.");
        form.reset();
      } catch (error) {
        showResult("eventCreateResult", error.message, true);
      }
    });
  }
}

async function initGiveaways() {
  await loadBootstrap();
  renderPrizes();
  const form = document.getElementById("giveawayForm");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const imageFile = document.getElementById("giveawayImage").files[0];
      try {
        const payload = await requestJson("/api/giveaways", {
          method: "POST",
          body: JSON.stringify({
            participantName: data.get("participantName"),
            story: data.get("story"),
            imageName: imageFile ? imageFile.name : "",
            fishCatchBonus: data.get("fishCatchBonus") === "on"
          })
        });
        showResult("giveawayResult", payload.message);
        form.reset();
      } catch (error) {
        showResult("giveawayResult", error.message, true);
      }
    });
  }
}

async function initSurvey() {
  const form = document.getElementById("surveyForm");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const answers = [
        data.get("q1"),
        data.get("q2"),
        data.get("q3"),
        data.get("q4"),
        data.get("q5")
      ];

      try {
        const payload = await requestJson("/api/surveys", {
          method: "POST",
          body: JSON.stringify({ answers })
        });
        showResult("surveyResult", payload.message);
        form.reset();
      } catch (error) {
        showResult("surveyResult", error.message, true);
      }
    });
  }
}

async function initLogin() {
  const parentForm = document.getElementById("parentLoginForm");
  const mentorForm = document.getElementById("mentorLoginForm");

  if (parentForm) {
    parentForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(parentForm);
      try {
        const payload = await requestJson("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            role: "parent",
            email: data.get("email"),
            password: data.get("password")
          })
        });
        showResult("loginResult", `${payload.message} Welcome, ${payload.user.name}.`);
      } catch (error) {
        showResult("loginResult", error.message, true);
      }
    });
  }

  if (mentorForm) {
    mentorForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = new FormData(mentorForm);
      try {
        const payload = await requestJson("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            role: "mentor",
            email: data.get("email"),
            password: data.get("password")
          })
        });
        showResult("loginResult", `${payload.message} Welcome, ${payload.user.name}.`);
      } catch (error) {
        showResult("loginResult", error.message, true);
      }
    });
  }
}

async function initPage() {
  const page = document.body.dataset.page;

  try {
    if (page === "home") await initHome();
    if (page === "mentorship") await initMentorship();
    if (page === "events") await initEvents();
    if (page === "giveaways") await initGiveaways();
    if (page === "survey") await initSurvey();
    if (page === "login") await initLogin();
  } catch (error) {
    const fallbackId =
      page === "login"
        ? "loginResult"
        : page === "survey"
          ? "surveyResult"
          : page === "giveaways"
            ? "giveawayResult"
            : page === "events"
              ? "eventCreateResult"
              : "messageResult";
    showResult(fallbackId, error.message, true);
  }
}

initPage();
