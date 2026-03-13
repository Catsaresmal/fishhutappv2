const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const app = express();
const port = process.env.PORT || 3000;
const host = "0.0.0.0";
const rootDir = __dirname;
const dbPath = path.join(rootDir, "data", "db.json");
const generatedMentorNames = [
  "Tangut Alemay",
  "Amanda Kriesel-Olsen",
  "Richard Newman Jr.",
  "Brian Lunde",
  "Chris Stapleton",
  "Rory Durkens",
  "Danielle Navaro",
  "Mark Goudreau",
  "Shannen Borns",
  "Jennifer Arnes",
  "Lindsey Tayler",
  "Naomi Gonzales",
  "Sara Edwards",
  "Digna Roblez",
  "Amanda Linden K.",
  "Kathryn McClellan",
  "Kari Jo Rodd",
  "Ole Thomsen",
  "Lindsey Eccleson",
  "Mitchell Starkey",
  "Kerrissa Keymer-Lane",
  "Briana Watson Jones",
  "Rimante Johnsen",
  "Charles Whitefield",
  "Guled Kassam",
  "Tony Alvarez",
  "EJ Willitts",
  "Angie Espirito",
  "Jackie Hanson Lee",
  "Rachel Youngs",
  "Jessica Toleda",
  "Siva Sankar R.",
  "Marc Luecken",
  "Nathan Bryant Cole",
  "Crissy Espirito",
  "Kerry Halle",
  "Mechelle Denly",
  "Naomi Mahto P.",
  "Shailly Nandar",
  "Renee Higgins Shaw",
  "Deepak Vishwakar",
  "Michael Nelson Reed",
  "Tricia Adkin",
  "Rebecca Huang Kim",
  "Joseph Sweeton",
  "Trey Lane Cooper",
  "Brianna Hanssen",
  "Erin Waller Dunn",
  "Mahtab Farde",
  "Collin Gerdman"
];
const mentorLocationPresets = {
  "Bronx, NY": {
    "Bronx, NY": 12,
    "White Plains, NY": 28,
    "Yonkers, NY": 17,
    "New Rochelle, NY": 23,
    "Danbury, CT": 43
  },
  "White Plains, NY": {
    "Bronx, NY": 29,
    "White Plains, NY": 11,
    "Yonkers, NY": 18,
    "New Rochelle, NY": 20,
    "Danbury, CT": 28
  },
  "Yonkers, NY": {
    "Bronx, NY": 18,
    "White Plains, NY": 22,
    "Yonkers, NY": 9,
    "New Rochelle, NY": 24,
    "Danbury, CT": 37
  },
  "New Rochelle, NY": {
    "Bronx, NY": 24,
    "White Plains, NY": 20,
    "Yonkers, NY": 25,
    "New Rochelle, NY": 12,
    "Danbury, CT": 35
  },
  "Danbury, CT": {
    "Bronx, NY": 44,
    "White Plains, NY": 27,
    "Yonkers, NY": 39,
    "New Rochelle, NY": 34,
    "Danbury, CT": 13
  }
};
const mentorAgeSets = [["6-9", "10-12"], ["10-12", "13-15"], ["13-15", "16-18"], ["6-9", "10-12", "13-15"]];
const mentorSpecialties = [
  ["Beginner fishing", "Parent communication", "Weekend meetups"],
  ["Waterfront safety", "Confidence building", "Family outings"],
  ["Ice fishing", "Leadership", "Goal setting"],
  ["Nature walks", "Casting basics", "Community mentoring"],
  ["Girls outdoor groups", "STEM activities", "Harbor safety"],
  ["Lake days", "Shoreline cleanup", "Gear setup"]
];
const mentorDescriptions = [
  "Supports families with calm, structured introductions to fishing and outdoor routines that feel safe and welcoming.",
  "Focuses on youth confidence, outdoor belonging, and family communication through patient mentor-led activities.",
  "Blends skill-building, encouragement, and practical safety habits for children new to outdoor programs.",
  "Known for warm parent check-ins, steady coaching, and age-appropriate trips near parks, waterfronts, and lakes."
];
const mentorAvailability = [
  "Weekday afternoons and Sunday afternoons",
  "Tue/Thu evenings, Saturday mornings",
  "Friday evenings and weekends",
  "Wednesday evenings and Saturday afternoons",
  "Flexible weekends with advance notice",
  "After school hours and family event days"
];

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(rootDir));

async function readDb() {
  const raw = await fs.readFile(dbPath, "utf8");
  const db = JSON.parse(raw);

  if (db.mentors.length < 50) {
    db.mentors = [
      ...db.mentors,
      ...generatedMentorNames.slice(0, 50 - db.mentors.length).map((name, index) => {
        const location = db.locationOptions[index % db.locationOptions.length];
        return {
          id: `mentor-seed-${index + 1}`,
          name,
          location,
          distanceByLocation: mentorLocationPresets[location],
          ages: mentorAgeSets[index % mentorAgeSets.length],
          specialties: mentorSpecialties[index % mentorSpecialties.length],
          description: mentorDescriptions[index % mentorDescriptions.length],
          availability: mentorAvailability[index % mentorAvailability.length],
          verified: true
        };
      })
    ];
  }

  return db;
}

async function writeDb(db) {
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2));
}

function sanitizeMentorForClient(mentor, location) {
  return {
    id: mentor.id,
    name: mentor.name,
    location: mentor.location,
    travelMinutes: mentor.distanceByLocation[location] ?? null,
    ages: mentor.ages,
    specialties: mentor.specialties,
    description: mentor.description,
    availability: mentor.availability,
    verified: mentor.verified
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, date: new Date().toISOString() });
});

app.get("/api/bootstrap", async (_req, res) => {
  try {
    const db = await readDb();
    res.json({
      fishHuts: db.fishHuts,
      events: db.events,
      prizes: db.prizes,
      locationOptions: db.locationOptions,
      ageOptions: db.ageOptions
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to load application data." });
  }
});

app.get("/api/mentors", async (req, res) => {
  try {
    const location = req.query.location || "Bronx, NY";
    const ageRange = req.query.ageRange || "10-12";
    const db = await readDb();

    const mentors = db.mentors
      .filter((mentor) => mentor.verified)
      .filter((mentor) => mentor.ages.includes(ageRange))
      .filter((mentor) => (mentor.distanceByLocation[location] ?? 999) <= 30)
      .map((mentor) => sanitizeMentorForClient(mentor, location));

    res.json({ mentors });
  } catch (error) {
    res.status(500).json({ error: "Unable to load mentors." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { role, email, password } = req.body;
  if (!role || !email || !password) {
    return res.status(400).json({ error: "Role, email, and password are required." });
  }

  try {
    const db = await readDb();
    const user = db.users.find((entry) => entry.role === role && entry.email === email && entry.password === password);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials." });
    }

    const session = {
      id: crypto.randomUUID(),
      userId: user.id,
      role: user.role,
      createdAt: new Date().toISOString()
    };
    db.sessions.push(session);
    await writeDb(db);

    return res.json({
      message: `${role === "parent" ? "Parent" : "Mentor"} login successful.`,
      user: {
        id: user.id,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    return res.status(500).json({ error: "Unable to process login." });
  }
});

app.post("/api/mentor-verifications", async (req, res) => {
  const { fullName, email, idType, legalSignature, consent } = req.body;
  if (!fullName || !email || !idType || !legalSignature || !consent) {
    return res.status(400).json({ error: "All mentor verification fields are required." });
  }

  try {
    const db = await readDb();
    db.mentorApplications.push({
      id: crypto.randomUUID(),
      fullName,
      email,
      idType,
      legalSignature,
      consent,
      status: "pending_review",
      createdAt: new Date().toISOString()
    });
    await writeDb(db);
    return res.json({ message: "Verification form submitted. Fish Hut can now review the mentor application." });
  } catch (error) {
    return res.status(500).json({ error: "Unable to save mentor verification." });
  }
});

app.post("/api/messages", async (req, res) => {
  const { mentorId, contactMethod, message, parentLocation, childAgeRange } = req.body;
  if (!mentorId || !contactMethod || !message) {
    return res.status(400).json({ error: "Mentor, intro method, and message are required." });
  }

  try {
    const db = await readDb();
    const mentor = db.mentors.find((entry) => entry.id === mentorId);
    if (!mentor) {
      return res.status(404).json({ error: "Mentor not found." });
    }

    db.messages.push({
      id: crypto.randomUUID(),
      mentorId,
      mentorName: mentor.name,
      contactMethod,
      message,
      parentLocation,
      childAgeRange,
      createdAt: new Date().toISOString()
    });
    await writeDb(db);

    return res.json({ message: `Intro request sent to ${mentor.name}.` });
  } catch (error) {
    return res.status(500).json({ error: "Unable to send message." });
  }
});

app.post("/api/events", async (req, res) => {
  const { title, location, dateTime, description } = req.body;
  if (!title || !location || !dateTime || !description) {
    return res.status(400).json({ error: "Title, location, date/time, and description are required." });
  }

  try {
    const db = await readDb();
    const event = {
      id: crypto.randomUUID(),
      title,
      host: "New Mentor Submission",
      date: new Date(dateTime).toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }),
      location,
      ages: "Parent-selected",
      description
    };
    db.events.unshift(event);
    await writeDb(db);
    return res.json({ message: "Event published.", event });
  } catch (error) {
    return res.status(500).json({ error: "Unable to create event." });
  }
});

app.post("/api/events/:id/signup", async (req, res) => {
  const { attendeeName } = req.body;
  if (!attendeeName) {
    return res.status(400).json({ error: "Attendee name is required." });
  }

  try {
    const db = await readDb();
    const event = db.events.find((entry) => entry.id === req.params.id);
    if (!event) {
      return res.status(404).json({ error: "Event not found." });
    }

    db.eventSignups.push({
      id: crypto.randomUUID(),
      eventId: event.id,
      eventTitle: event.title,
      attendeeName,
      createdAt: new Date().toISOString()
    });
    await writeDb(db);
    return res.json({ message: `Signup saved for ${event.title}.` });
  } catch (error) {
    return res.status(500).json({ error: "Unable to save event signup." });
  }
});

app.post("/api/giveaways", async (req, res) => {
  const { participantName, story, imageName, fishCatchBonus } = req.body;
  if (!participantName) {
    return res.status(400).json({ error: "Participant name is required." });
  }

  try {
    const db = await readDb();
    const entries = fishCatchBonus ? 2 : 1;
    db.giveawayEntries.push({
      id: crypto.randomUUID(),
      participantName,
      story,
      imageName,
      fishCatchBonus,
      entries,
      createdAt: new Date().toISOString()
    });
    await writeDb(db);
    return res.json({ message: `Giveaway entry submitted with ${entries} ${entries === 1 ? "entry" : "entries"}.` });
  } catch (error) {
    return res.status(500).json({ error: "Unable to save giveaway entry." });
  }
});

app.post("/api/surveys", async (req, res) => {
  const { answers } = req.body;
  if (!Array.isArray(answers) || answers.length !== 5 || answers.some((answer) => !answer)) {
    return res.status(400).json({ error: "All five survey answers are required." });
  }

  try {
    const db = await readDb();
    db.surveys.push({
      id: crypto.randomUUID(),
      answers,
      createdAt: new Date().toISOString()
    });
    await writeDb(db);
    return res.json({
      message: "Survey submitted. Thank you. Your confirmation note for a free Nothing Bundt Cake is ready."
    });
  } catch (error) {
    return res.status(500).json({ error: "Unable to save survey." });
  }
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(rootDir, "index.html"));
});

app.get("*", (req, res) => {
  const requestedPath = path.join(rootDir, req.path);
  res.sendFile(requestedPath, (error) => {
    if (error) {
      res.status(404).sendFile(path.join(rootDir, "index.html"));
    }
  });
});

app.listen(port, host, () => {
  console.log(`Fish Hut app running on http://${host}:${port}`);
});
