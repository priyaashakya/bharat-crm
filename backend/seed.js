import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { Lead } from "./models/Lead.js";
import { Contact } from "./models/Contact.js";
import { Note } from "./models/Note.js";
import { Task } from "./models/Task.js";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

// The password is used only if this account doesn't exist yet
const ME = {
  name: "Shweta",
  email: "shweta@hcl.com",
  password: "shweta",
  company: "HCL",
};
const OLD_DEMO_EMAIL = "alex@timetoprogram.com";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);
const daysAhead = (n) => new Date(Date.now() + n * DAY);
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pickSome = (arr, n) =>
  [...arr].sort(() => Math.random() - 0.5).slice(0, n);
const weighted = (pairs) => {
  let r = Math.random() * pairs.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of pairs) if ((r -= w) <= 0) return v;
  return pairs[0][0];
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const phone = () => `+91 ${rand(70000, 99999)} ${rand(10000, 99999)}`;

// Made-up company names; .example domains never reach real inboxes
const COMPANIES = [
  "Sharma Traders",
  "Verma Textiles",
  "Gupta Steel Works",
  "Agarwal Sweets",
  "Patel Agro",
  "Mehta Infotech",
  "Iyer Foods",
  "Nair Wellness",
  "Reddy Interiors",
  "Rao Constructions",
  "Singh Logistics",
  "Jain Jewellers",
  "Kapoor Fashions",
  "Bose Electronics",
  "Joshi Pharma",
  "Ganga Softwares",
  "Narmada Solar",
  "Himalaya Herbals Hub",
  "Sahyadri Dairy",
  "Malwa Motors",
  "Konkan Exports",
  "Aravalli Marbles",
  "Deccan Cloudworks",
  "Kaveri Organics",
  "Vindhya Cements",
  "Sarthak Solutions",
  "Navrang Media",
  "Udaan Travels",
  "Pragati Engineering",
  "Shubh Realty",
  "Annapurna Caterers",
  "Lakshya Edutech",
  "Saffron Retail",
  "Neelkamal Plastics",
  "Trimurti Auto Parts",
  "Bhoomi Developers",
  "Jyoti Electricals",
  "Swastik Packaging",
  "Ujjwal Energy",
  "Kamal Furnishings",
  "Mitra Health Care",
  "Surya Appliances",
  "Chandan Cosmetics",
  "Vriksha Greens",
  "Ashoka Printers",
].map((name) => [name, `${slug(name)}.example`]);

const FIRST = [
  "Aarav",
  "Vivaan",
  "Aditya",
  "Arjun",
  "Ishaan",
  "Rohan",
  "Kabir",
  "Ananya",
  "Diya",
  "Saanvi",
  "Isha",
  "Kavya",
  "Riya",
  "Meera",
  "Neha",
  "Pooja",
  "Sneha",
  "Rahul",
  "Amit",
  "Karan",
  "Nikhil",
  "Varun",
  "Shreya",
  "Tanvi",
  "Aditi",
  "Divya",
  "Harsh",
  "Yash",
  "Manish",
];
const LAST = [
  "Sharma",
  "Verma",
  "Gupta",
  "Agarwal",
  "Patel",
  "Shah",
  "Mehta",
  "Iyer",
  "Nair",
  "Menon",
  "Reddy",
  "Rao",
  "Singh",
  "Chauhan",
  "Jain",
  "Malhotra",
  "Kapoor",
  "Bose",
  "Banerjee",
  "Das",
  "Joshi",
  "Kulkarni",
  "Pillai",
];
const TITLES = [
  "VP of Sales",
  "CTO",
  "CEO",
  "Founder",
  "Head of Operations",
  "Product Lead",
  "Procurement Manager",
  "Marketing Director",
  "Engineering Manager",
  "CFO",
];
const TAGS = [
  "decision-maker",
  "champion",
  "technical",
  "finance",
  "executive",
  "warm",
  "vip",
  "influencer",
];
const SOURCES = [
  "Website",
  "Referral",
  "Cold Outreach",
  "Social",
  "Event",
  "Other",
];
const PRIORITY = [
  ["High", 35],
  ["Medium", 45],
  ["Low", 20],
];

const NOTES = [
  (c) => `Discovery call with ${c} went well. They liked the analytics module.`,
  (c) =>
    `${c} has budget concerns. Prepare an ROI summary before the next call.`,
  (c) =>
    `Left a voicemail for ${c}. Email them if there is no reply in 48 hours.`,
  (c) => `Great demo with ${c}. Decision expected by end of quarter.`,
  (c) => `${c} is comparing prices. Highlight support and onboarding.`,
];
const TASKS = [
  (c) => `Send proposal follow-up to ${c}`,
  (c) => `Schedule technical call with ${c}`,
  (c) => `Share case study with ${c}`,
  (c) => `Negotiate pricing with ${c}`,
  (c) => `Book discovery call with ${c}`,
];

const personName = () => `${pick(FIRST)} ${pick(LAST)}`;
const emailFor = (name, domain) => `${slug(name.split(" ")[0])}@${domain}`;

const clearData = (owner) =>
  Promise.all([Lead, Contact, Note, Task].map((M) => M.deleteMany({ owner })));

const run = async () => {
  await connectDB();

  const oldUser = await User.findOne({ email: OLD_DEMO_EMAIL });
  if (oldUser) {
    await clearData(oldUser._id);
    await oldUser.deleteOne();
  }

  let user = await User.findOne({ email: ME.email });
  if (user) await clearData(user._id);
  else user = await User.create(ME);
  const owner = user._id;

  const stageOrder = { New: 0, Qualified: 0, Proposal: 0, Won: 0, Lost: 0 };
  const leadDocs = pickSome(COMPANIES, 40).map(([company, domain]) => {
    const name = personName();
    const status = weighted([
      ["New", 28],
      ["Qualified", 24],
      ["Proposal", 20],
      ["Won", 16],
      ["Lost", 12],
    ]);
    const age =
      status === "Won" || status === "Lost" ? rand(20, 175) : rand(0, 120);
    return {
      owner,
      name,
      company,
      status,
      email: emailFor(name, domain),
      phone: phone(),
      priority: weighted(PRIORITY),
      source: pick(SOURCES),
      value: rand(50, 2500) * 1000, // ₹50,000 to ₹25,00,000
      notes: pick([
        "Website demo request.",
        "Referred by a customer.",
        "Met at a conference.",
        "",
      ]),
      tags: pickSome(["saas", "enterprise", "smb", "priority"], rand(0, 2)),
      order: stageOrder[status]++,
      createdAt: daysAgo(age),
      updatedAt: daysAgo(rand(0, Math.min(age, 14))),
    };
  });
  const leads = await Lead.insertMany(leadDocs);

  const contacts = Array.from({ length: 26 }, () => {
    const [company, domain] = pick(COMPANIES);
    const name = personName();
    return {
      owner,
      name,
      company,
      title: pick(TITLES),
      email: emailFor(name, domain),
      phone: phone(),
      tags: pickSome(TAGS, rand(1, 3)),
      favorite: Math.random() < 0.22,
      notes: pick([
        "Primary point of contact.",
        "Prefers email over calls.",
        "",
      ]),
      createdAt: daysAgo(rand(0, 160)),
    };
  });
  await Contact.insertMany(contacts);

  const notes = Array.from({ length: 22 }, () => {
    const lead = pick(leads);
    return {
      owner,
      content: pick(NOTES)(lead.company),
      lead: lead._id,
      pinned: Math.random() < 0.25,
      createdAt: daysAgo(rand(0, 90)),
    };
  });
  await Note.insertMany(notes);

  const tasks = Array.from({ length: 28 }, () => {
    const lead = pick(leads);
    const bucket = weighted([
      ["overdue", 22],
      ["today", 12],
      ["upcoming", 46],
      ["completed", 20],
    ]);
    const done = bucket === "completed";
    const dueDate =
      bucket === "upcoming"
        ? daysAhead(rand(1, 30))
        : bucket === "today"
          ? new Date()
          : daysAgo(rand(1, 20));
    return {
      owner,
      title: pick(TASKS)(lead.company),
      description: pick(["Confirm next steps and timeline.", ""]),
      dueDate,
      status: done ? "Completed" : pick(["Pending", "In Progress"]),
      priority: weighted(PRIORITY),
      relatedLead: lead._id,
      completedAt: done ? daysAgo(rand(0, 10)) : null,
      createdAt: daysAgo(rand(0, 40)),
    };
  });
  await Task.insertMany(tasks);

  console.log(
    `✅ Seeded ${leads.length} leads, ${contacts.length} contacts, ${notes.length} notes, ${tasks.length} tasks for ${ME.email}`,
  );
  await mongoose.connection.close();
};

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
