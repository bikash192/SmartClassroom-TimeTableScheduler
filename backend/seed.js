import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs/promises";

import dbConnect from "./utils/dbConnect.js";
import Course from "./models/course.js";
import Faculty from "./models/Faculty.js";
import Room from "./models/Room.js";

dotenv.config({ quiet: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const loadJson = async (relativePath) => {
  const filePath = path.join(__dirname, "..", "dataset", relativePath);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw);
};

const defaultAvailability = () => ({
  monday: [{ start: "09:00", end: "17:00" }],
  tuesday: [{ start: "09:00", end: "17:00" }],
  wednesday: [{ start: "09:00", end: "17:00" }],
  thursday: [{ start: "09:00", end: "17:00" }],
  friday: [{ start: "09:00", end: "17:00" }],
  saturday: [],
  sunday: [],
});

const normalizeFaculty = (items) => {
  if (!Array.isArray(items)) return items;

  return items.map((item) => {
    const normalized = { ...item };

    if (
      typeof normalized.availability === "string" &&
      normalized.availability.trim() === "defaultAvailability()"
    ) {
      normalized.availability = defaultAvailability();
    }

    return normalized;
  });
};

const clearAndInsert = async (Model, docs, name) => {
  if (!Array.isArray(docs)) {
    console.warn(`Skipping ${name}: expected an array, got ${typeof docs}`);
    return;
  }

  console.log(`Clearing existing ${name}...`);
  await Model.deleteMany({});

  if (docs.length === 0) {
    console.log(`No ${name} documents to insert.`);
    return;
  }

  console.log(`Inserting ${docs.length} ${name} documents...`);
  await Model.insertMany(docs, { ordered: false });
  console.log(`✅ Inserted ${docs.length} ${name} documents.`);
};

const seed = async () => {
  try {
    await dbConnect();

    const [courses, faculty, rooms] = await Promise.all([
      loadJson("Course.json"),
      loadJson("Faculty.json"),
      loadJson("Room.json"),
    ]);

    await clearAndInsert(Course, courses, "courses");
    await clearAndInsert(Faculty, normalizeFaculty(faculty), "faculty");
    await clearAndInsert(Room, rooms, "rooms");

    console.log("✅ Seed complete.");
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
