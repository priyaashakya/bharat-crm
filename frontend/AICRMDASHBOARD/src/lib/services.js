import api from "./api";

// Return the response body, whether or not api.js already unwraps it.
const body = (request) =>
  request.then((res) => (res?.data?.success !== undefined ? res.data : res));

const get = (url, params) => body(api.get(url, { params }));
const post = (url, data) => body(api.post(url, data));
const put = (url, data) => body(api.put(url, data));
const patch = (url, data) => body(api.patch(url, data));
const del = (url) => body(api.delete(url));

/* ── Auth ── */
export const authApi = {
  login: (data) => post("/auth/login", data),
  register: (data) => post("/auth/register", data),
  me: () => get("/auth/me"),
  updateProfile: (data) => put("/auth/profile", data),
};

/* ── Leads ── */
export const leadsApi = {
  list: (params) => get("/leads", params),
  get: (id) => get(`/leads/${id}`),
  create: (data) => post("/leads", data),
  update: (id, data) => put(`/leads/${id}`, data),
  remove: (id) => del(`/leads/${id}`),
  reorder: (updates) => patch("/leads/reorder", { updates }),
};

/* ── Contacts ── */
export const contactsApi = {
  list: (params) => get("/contacts", params),
  get: (id) => get(`/contacts/${id}`),
  create: (data) => post("/contacts", data),
  update: (id, data) => put(`/contacts/${id}`, data),
  remove: (id) => del(`/contacts/${id}`),
};

/* ── Notes ── */
export const notesApi = {
  list: (params) => get("/notes", params),
  create: (data) => post("/notes", data),
  update: (id, data) => put(`/notes/${id}`, data),
  remove: (id) => del(`/notes/${id}`),
};

/* ── Tasks ── */
export const tasksApi = {
  list: (params) => get("/tasks", params),
  create: (data) => post("/tasks", data),
  update: (id, data) => put(`/tasks/${id}`, data),
  remove: (id) => del(`/tasks/${id}`),
};

/* ── AI ── */
export const aiApi = {
  status: () => get("/ai/status"),
  leadSummary: (data) => post("/ai/lead-summary", data),
  generateEmail: (data) => post("/ai/generate-email", data),
  salesInsights: (data) => post("/ai/sales-insights", data),
};

/* ── Analytics (the backend has no analytics route, so compute it here) ── */
export const analyticsApi = {
  overview: async () => {
    const [l, c, t] = await Promise.all([
      leadsApi.list(),
      contactsApi.list(),
      tasksApi.list(),
    ]);
    return buildOverview(l.leads || [], c.contacts || [], t.tasks || []);
  },
};

function buildOverview(leads, contacts, tasks) {
  const stages = ["New", "Qualified", "Proposal", "Won", "Lost"];
  const pipeline = stages.map((stage) => {
    const inStage = leads.filter((l) => l.status === stage);
    return {
      stage,
      count: inStage.length,
      value: inStage.reduce((sum, l) => sum + (l.value || 0), 0),
    };
  });
  const byStage = Object.fromEntries(pipeline.map((p) => [p.stage, p]));
  const closed = byStage.Won.count + byStage.Lost.count;

  const now = new Date();
  const trend = [];
  for (let i = 5; i >= 0; i--) {
    const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const inMonth = leads.filter((l) => {
      const d = new Date(l.createdAt);
      return (
        d.getFullYear() === month.getFullYear() &&
        d.getMonth() === month.getMonth()
      );
    });
    trend.push({
      month: month.toLocaleString("en-US", { month: "short" }),
      leads: inMonth.length,
      won: inMonth
        .filter((l) => l.status === "Won")
        .reduce((sum, l) => sum + (l.value || 0), 0),
    });
  }

  const recentLeads = [...leads]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 6)
    .map((l) => ({
      id: l._id,
      name: l.name,
      company: l.company,
      status: l.status,
      value: l.value,
      updatedAt: l.updatedAt,
    }));

  return {
    success: true,
    stats: {
      revenueWon: byStage.Won.value,
      pipelineValue: leads.reduce((sum, l) => sum + (l.value || 0), 0),
      totalLeads: leads.length,
      totalContacts: contacts.length,
      openTasks: tasks.filter((t) => t.status !== "Completed").length,
      conversionRate: closed
        ? Math.round((byStage.Won.count / closed) * 100)
        : 0,
    },
    pipeline,
    trend,
    recentLeads,
  };
}
