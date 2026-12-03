import { mockEmails } from "../data/mockEmails.js";
import { mockCategories } from "../data/mockCategories.js";
import { mockEmployees } from "../data/mockEmployees.js";
import { mockRules } from "../data/mockRules.js";
import { trustCopy } from "../i18n/trustCopy.js";

const STORAGE_KEY = "courio.mockState.v1";
const CHAT_STORAGE_KEY = "courio.assistantHistory.v1";
const SESSION_STORAGE_KEY = "courio.demoSession.v1";
const STATE_SCHEMA_VERSION = 2;
const DEMO_ACCOUNTS = [
  {
    id: "admin-owner",
    role: "Admin",
    employeeId: "emp-1",
    name: "Nadia Patel",
    title: "Owner",
    email: "nadia@courio-demo.ca"
  },
  {
    id: "employee-marcus",
    role: "Employee",
    employeeId: "emp-2",
    name: "Marcus Roy",
    title: "Bookkeeper",
    email: "marcus@courio-demo.ca"
  }
];

const WORKFLOW_STATE = Object.freeze({
  NEEDS_REVIEW: "needs_review",
  READY_FOR_DRAFT: "ready_for_draft",
  DRAFT_GENERATED: "draft_generated",
  DRAFT_REVIEWED: "draft_reviewed",
  DRAFT_SAVED: "draft_saved",
  COMPLETED: "completed",
  NO_REPLY_NEEDED: "no_reply_needed"
});

const WORKFLOW_STATES = new Set(Object.values(WORKFLOW_STATE));

const setupImportPreview = {
  status: "Simulated setup preview",
  safetyNote: "No account is connected. This demo does not access real email, folders, files, or contacts.",
  futureNote: "In a future version, this step could connect to Gmail or Microsoft 365 after explicit approval.",
  mailboxes: [
    {
      id: "mailbox-main",
      name: "Main inbox",
      address: "hello@demo-company.ca",
      type: "Primary mailbox",
      volume: "142 recent threads",
      risk: "Mixed priority",
      folders: ["Inbox", "Needs reply", "Clients", "Vendors", "Archive"],
      categories: ["Client complaint", "Accounting", "Sales", "Scheduling"],
      frequentSenders: ["Northstar Retail", "Brightline Supplies", "Lakeside Catering"],
      sharedInboxes: ["info@demo-company.ca"],
      recentThreads: ["Very unhappy about no response", "Invoice #1844 payment status", "Quote request for monthly bookkeeping"]
    },
    {
      id: "mailbox-accounting",
      name: "Accounting",
      address: "accounting@demo-company.ca",
      type: "Shared mailbox",
      volume: "88 recent threads",
      risk: "Document-heavy",
      folders: ["Invoices", "Receipts", "Payroll", "Tax documents", "Vendors"],
      categories: ["Accounting", "Documents", "Missing documents"],
      frequentSenders: ["Brightline Supplies", "Harbour Grill", "Maple Therapy"],
      sharedInboxes: ["payroll@demo-company.ca"],
      recentThreads: ["Invoice #1844 payment status", "Payroll documents attached", "Missing March receipts"]
    },
    {
      id: "mailbox-sales",
      name: "Sales",
      address: "sales@demo-company.ca",
      type: "Shared mailbox",
      volume: "53 recent threads",
      risk: "Revenue-sensitive",
      folders: ["Leads", "Quotes", "Follow up", "Won", "Lost"],
      categories: ["Sales", "Scheduling"],
      frequentSenders: ["Lakeside Catering", "Greenway Landscaping", "New prospects"],
      sharedInboxes: ["quotes@demo-company.ca"],
      recentThreads: ["Quote request for monthly bookkeeping", "Can we move tomorrow's appointment?"]
    },
    {
      id: "mailbox-operations",
      name: "Operations",
      address: "ops@demo-company.ca",
      type: "Team mailbox",
      volume: "61 recent threads",
      risk: "Coordination-heavy",
      folders: ["Scheduling", "Client updates", "Internal", "Completed"],
      categories: ["Scheduling", "Documents", "General"],
      frequentSenders: ["Greenway Landscaping", "Client coordinators", "Office team"],
      sharedInboxes: ["support@demo-company.ca"],
      recentThreads: ["Can we move tomorrow's appointment?", "Payroll documents attached"]
    },
    {
      id: "mailbox-shared",
      name: "Shared inbox",
      address: "info@demo-company.ca",
      type: "Shared intake",
      volume: "119 recent threads",
      risk: "Needs routing",
      folders: ["Inbox", "Unsorted", "Clients", "Prospects", "Vendors"],
      categories: ["Client complaint", "Sales", "Accounting", "Missing documents"],
      frequentSenders: ["Clients", "Suppliers", "Prospects"],
      sharedInboxes: ["hello@demo-company.ca", "support@demo-company.ca"],
      recentThreads: ["Very unhappy about no response", "Quote request for monthly bookkeeping", "Missing March receipts"]
    }
  ],
  scanItems: [
    { label: "Folders", detail: "Inbox structure, archive folders, and team-specific folders.", count: 14 },
    { label: "Labels/categories", detail: "Existing categories that could map to Courio triage buckets.", count: 9 },
    { label: "Frequent senders", detail: "Recurring clients, vendors, prospects, and internal senders.", count: 26 },
    { label: "Shared inboxes", detail: "Mailboxes that several employees may monitor.", count: 4 },
    { label: "Recent threads", detail: "Recent local demo examples used to preview workflow suggestions.", count: 142 },
    { label: "Suggested workflow rules", detail: "Draft local rules for routing, escalation, and follow-up.", count: 5 }
  ],
  setupSteps: [
    { title: "Choose mailbox", detail: "Select the mailbox Courio should preview.", state: "Available in demo" },
    { title: "Scan folders and labels", detail: "Preview folders, categories, and common sender patterns.", state: "Simulated" },
    { title: "Detect common email types", detail: "Identify invoices, quote requests, complaints, missing documents, and scheduling.", state: "Simulated" },
    { title: "Suggest workflows", detail: "Create local suggested rules for review before anything is used.", state: "Simulated" },
    { title: "Ready for review", detail: "Move to Triage and Rules to inspect the fake suggestions.", state: "Demo only" }
  ],
  workflowSuggestions: [
    { match: "Invoices", outcome: "Accounting review", reason: "Invoice numbers, due dates, supplier language." },
    { match: "Quote requests", outcome: "Sales intake", reason: "Pricing requests, service-fit details, new prospect wording." },
    { match: "Complaints", outcome: "Owner escalation", reason: "Repeated follow-ups, negative sentiment, senior attention requests." },
    { match: "Missing documents", outcome: "Follow-up draft", reason: "Receipts, attachments, payroll, or document gaps." },
    { match: "Scheduling", outcome: "Offer available times", reason: "Appointment changes, time windows, reschedule language." }
  ]
};

const defaultState = {
  schemaVersion: STATE_SCHEMA_VERSION,
  emails: mockEmails.map(createDefaultEmail),
  categories: structuredClone(mockCategories),
  employees: structuredClone(mockEmployees),
  rules: structuredClone(mockRules),
  drafts: [],
  tasks: [],
  composeDrafts: [],
  preferencesByAccount: {},
  settings: {
    productName: "Courio",
    mode: "Simple",
    language: "en",
    companyName: "Demo PME Inc.",
    defaultMode: "Observation only",
    escalationRecipient: "owner@company.ca",
    confidenceThreshold: "80",
    observationDays: "7",
    allowLowRiskBulkApproval: "Yes",
    approvalRequired: true,
    autoSend: false
  },
  completedActions: [],
  deletedEmployeeIds: [],
  deletedRuleIds: []
};

const state = loadState();
let demoSession = loadDemoSession();
let assistantHistory = loadAssistantHistory();
const delay = (ms = 550) => new Promise((resolve) => setTimeout(resolve, ms));

function clone(value) {
  return structuredClone(value);
}

function createDefaultEmail(email) {
  const {
    status: _status,
    workflowStatus: _workflowStatus,
    reviewed: _reviewed,
    ...emailData
  } = clone(email);

  return {
    ...emailData,
    archivedAt: emailData.archivedAt || null,
    archiveReason: emailData.archiveReason || "",
    workflowState: WORKFLOW_STATE.NEEDS_REVIEW
  };
}

function loadState() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return clone(defaultState);

    const parsed = JSON.parse(saved);
    const migrated = migrateState(parsed);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return clone(defaultState);
  }
}

function migrateState(parsed) {
  const deletedEmployeeIds = parsed.deletedEmployeeIds || [];
  const deletedRuleIds = parsed.deletedRuleIds || [];
  const categories = mergeCategories(parsed.categories);
  const mergedEmails = mergeById(defaultState.emails, parsed.emails);
  const savedDrafts = Array.isArray(parsed.drafts) ? parsed.drafts : [];
  const canonicalDrafts = selectCanonicalDrafts(savedDrafts);
  const emails = mergedEmails.map((email) => {
    const legacyDraft = canonicalDrafts.find((draft) => (draft.emailId || draft.id) === email.id);
    const workflowState = inferWorkflowState(email, legacyDraft, parsed.schemaVersion);
    const {
      status: _status,
      workflowStatus: _workflowStatus,
      reviewed: _reviewed,
      ...emailData
    } = email;

    return {
      ...emailData,
      archivedAt: emailData.archivedAt || null,
      archiveReason: emailData.archiveReason || "",
      workflowState
    };
  });
  const emailById = new Map(emails.map((email) => [email.id, email]));
  const drafts = canonicalDrafts
    .filter((draft) => shouldPreserveDraft(draft, emailById.get(draft.emailId || draft.id)))
    .map(normalizeDraft);

  return {
    ...clone(defaultState),
    ...parsed,
    schemaVersion: STATE_SCHEMA_VERSION,
    emails,
    categories,
    employees: mergeById(
      defaultState.employees.filter((employee) => !deletedEmployeeIds.includes(employee.id)),
      (parsed.employees || []).filter((employee) => !deletedEmployeeIds.includes(employee.id))
    ),
    rules: mergeById(
      defaultState.rules.filter((rule) => !deletedRuleIds.includes(rule.id)),
      (parsed.rules || []).filter((rule) => !deletedRuleIds.includes(rule.id))
    ),
    drafts,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks.map(normalizeTask) : [],
    composeDrafts: Array.isArray(parsed.composeDrafts) ? parsed.composeDrafts.map(normalizeComposeDraft) : [],
    preferencesByAccount: Object.fromEntries(DEMO_ACCOUNTS.map(account => [
      account.id, normalizePreferences(parsed.preferencesByAccount?.[account.id])
    ])),
    settings: {
      ...defaultState.settings,
      ...(parsed.settings || {})
    },
    completedActions: Array.isArray(parsed.completedActions) ? parsed.completedActions : [],
    deletedEmployeeIds,
    deletedRuleIds
  };
}

function mergeCategories(savedCategories = []) {
  const merged = mergeById(defaultState.categories, savedCategories);
  return merged.map((category) => ({
    description: "",
    color: "default",
    active: true,
    system: false,
    ...category
  }));
}

function inferWorkflowState(email, draft, schemaVersion) {
  if (schemaVersion >= STATE_SCHEMA_VERSION && WORKFLOW_STATES.has(email.workflowState)) {
    return email.workflowState;
  }

  if (
    email.status === "Done"
    || email.workflowStatus === "Completed"
    || draft?.status === "Ready for human send"
    || draft?.status === "Approved"
  ) {
    return WORKFLOW_STATE.COMPLETED;
  }
  if (draft?.status === "Saved") return WORKFLOW_STATE.DRAFT_SAVED;
  if (draft?.reviewed) return WORKFLOW_STATE.DRAFT_REVIEWED;
  if (draft?.generated || draft?.status === "Generated") return WORKFLOW_STATE.DRAFT_GENERATED;
  if (email.reviewed || email.reviewedAt) return WORKFLOW_STATE.READY_FOR_DRAFT;
  return WORKFLOW_STATE.NEEDS_REVIEW;
}

function selectCanonicalDrafts(drafts) {
  const draftByEmailId = new Map();

  for (const draft of drafts) {
    const emailId = draft?.emailId || draft?.id;
    if (!emailId) continue;
    const current = draftByEmailId.get(emailId);
    if (!current || legacyDraftRank(draft) > legacyDraftRank(current)) {
      draftByEmailId.set(emailId, draft);
    }
  }

  return [...draftByEmailId.values()];
}

function legacyDraftRank(draft) {
  const statusRanks = {
    "Needs approval": 0,
    Generated: 1,
    Saved: 3,
    "Ready for human send": 4,
    Approved: 4
  };
  return (statusRanks[draft.status] || 0) + (draft.generated ? 1 : 0) + (draft.reviewed ? 1 : 0);
}

function shouldPreserveDraft(draft, email) {
  if (!draft || !email) return false;
  return Boolean(
    draft.generated
    || draft.reviewed
    || ["Generated", "Saved", "Ready for human send", "Approved"].includes(draft.status)
    || [
      WORKFLOW_STATE.DRAFT_GENERATED,
      WORKFLOW_STATE.DRAFT_REVIEWED,
      WORKFLOW_STATE.DRAFT_SAVED,
      WORKFLOW_STATE.COMPLETED
    ].includes(email.workflowState)
  );
}

function normalizeDraft(draft) {
  const {
    generated: _generated,
    reviewed: _reviewed,
    status: _status,
    ...draftData
  } = clone(draft);

  return {
    ...draftData,
    emailId: draft.emailId || draft.id
  };
}

function normalizeTask(task) {
  const followUp = task.followUp && typeof task.followUp === "object"
    ? task.followUp
    : {};
  const followUpEnabled = Boolean(followUp.enabled && followUp.dueAt);

  return {
    id: task.id || `task-${task.emailId || Date.now()}`,
    emailId: task.emailId || "",
    origin: task.origin || null,
    title: task.title || "Review email",
    description: task.description || "",
    priority: task.priority || "Medium",
    category: task.category || "General",
    assignedTo: task.assignedTo || "",
    collaboratorIds: Array.isArray(task.collaboratorIds) ? [...new Set(task.collaboratorIds.filter(id => typeof id === "string" && id !== task.assignedTo))] : [],
    parentTaskId: task.parentTaskId || null,
    requestedByEmployeeId: task.requestedByEmployeeId || null,
    status: task.status === "Done" ? "Done" : "Open",
    notes: task.notes || "",
    workMode: task.workMode === "waiting" ? "waiting" : "action_required",
    waitingFor: task.workMode === "waiting" ? String(task.waitingFor || "") : "",
    dueAt: task.dueAt || null,
    followUp: {
      enabled: followUpEnabled,
      dueAt: followUpEnabled ? followUp.dueAt : null,
      createdAt: followUpEnabled ? followUp.createdAt || task.createdAt || new Date().toISOString() : null,
      updatedAt: followUpEnabled ? followUp.updatedAt || task.updatedAt || new Date().toISOString() : null
    },
    history: Array.isArray(task.history) ? task.history : [],
    createdAt: task.createdAt || new Date().toISOString(),
    updatedAt: task.updatedAt || task.createdAt || new Date().toISOString(),
    completedAt: task.completedAt || null
  };
}

function normalizeComposeDraft(draft) {
  return {
    ownerEmployeeId: draft.ownerEmployeeId || "emp-1",
    id: draft.id || `compose-${Date.now()}`,
    to: draft.to?.trim() || "",
    cc: draft.cc?.trim() || "",
    subject: draft.subject?.trim() || "",
    body: draft.body?.trim() || "",
    attachments: Array.isArray(draft.attachments)
      ? draft.attachments.map((attachment) => ({
        id: attachment.id || `attachment-${Date.now()}`,
        name: attachment.name || "Local attachment",
        type: attachment.type || "Unknown",
        size: Number(attachment.size) || 0
      }))
      : [],
    status: "Draft",
    createdAt: draft.createdAt || new Date().toISOString(),
    updatedAt: draft.updatedAt || draft.createdAt || new Date().toISOString()
  };
}

function validateComposeDraft(draft) {
  const normalized = normalizeComposeDraft(draft);
  if (!normalized.to) throw new Error("Recipient is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.to)) throw new Error("Enter a valid recipient email.");
  if (!normalized.subject) throw new Error("Subject is required.");
  if (!normalized.body) throw new Error("Message body is required.");
  return normalized;
}

function mergeById(defaultItems, savedItems = []) {
  const safeSavedItems = Array.isArray(savedItems) ? savedItems : [];
  const mergedDefaults = defaultItems.map((defaultItem) => {
    const savedItem = safeSavedItems.find((item) => item.id === defaultItem.id);
    return savedItem ? { ...defaultItem, ...savedItem } : clone(defaultItem);
  });
  const savedOnlyItems = safeSavedItems.filter((savedItem) => !defaultItems.some((defaultItem) => defaultItem.id === savedItem.id));
  return [...mergedDefaults, ...savedOnlyItems.map(clone)];
}

function persistState() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadDemoSession() {
  try {
    const saved = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return DEMO_ACCOUNTS.find((account) => account.id === parsed.id) || null;
  } catch {
    return null;
  }
}

function persistDemoSession() {
  if (!demoSession) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ id: demoSession.id }));
}

function isEmployeeSession() {
  return demoSession?.role === "Employee";
}

function sessionEmployeeId() {
  return demoSession?.employeeId || "";
}

function requireAdmin() {
  if (demoSession && demoSession.role !== "Admin") {
    throw new Error("This demo account cannot access admin-only actions.");
  }
}

/*
 * Existing v1 state used draft flags and display labels as workflow state.
 * loadState migrates those records once and keeps the original storage key.
 */

function loadAssistantHistory() {
  try {
    const saved = window.localStorage.getItem(`${CHAT_STORAGE_KEY}.${demoSession?.id || "signed-out"}`);
    if (!saved) {
      return [
        {
          id: "assistant-welcome",
          role: "assistant",
          text: "Hi, I can help with urgent emails, invoices, drafts, digest updates, rules, and explanations."
        }
      ];
    }
    return JSON.parse(saved);
  } catch {
    return [
      {
        id: "assistant-welcome",
        role: "assistant",
        text: "Hi, I can help with urgent emails, invoices, drafts, digest updates, rules, and explanations."
      }
    ];
  }
}

function persistAssistantHistory() {
  window.localStorage.setItem(`${CHAT_STORAGE_KEY}.${demoSession?.id || "signed-out"}`, JSON.stringify(assistantHistory));
}

function lowRiskBulkApprovalEnabled() {
  return state.settings.allowLowRiskBulkApproval !== "No";
}

function isInformational(email) {
  return email.suggestedDisposition === "information_only" && email.urgency === "Low";
}

function canMarkNoReply(email) {
  return isInformational(email) && email.workflowState === WORKFLOW_STATE.READY_FOR_DRAFT
    && !email.archivedAt && !findDraftByEmailId(email.id);
}

function emailIsComplete(email) {
  return email.workflowState === WORKFLOW_STATE.COMPLETED || email.workflowState === WORKFLOW_STATE.NO_REPLY_NEEDED;
}

// Preparation completion is not delivery or resolution. Until a future backend
// supplies those facts, approved replies still need human attention.
function emailNeedsAttention(email) {
  return !email.archivedAt && email.workflowState !== WORKFLOW_STATE.NO_REPLY_NEEDED;
}

function emailNeedsUrgentAttention(email) {
  return emailNeedsAttention(email) && email.urgency === "High";
}

function draftReadyForApproval(draft) {
  const email = state.emails.find((item) => item.id === (draft.emailId || draft.id));
  return email?.workflowState === WORKFLOW_STATE.DRAFT_SAVED;
}

function workflowLabel(workflowState) {
  const labels = {
    [WORKFLOW_STATE.NEEDS_REVIEW]: "Review required",
    [WORKFLOW_STATE.READY_FOR_DRAFT]: "Draft needed",
    [WORKFLOW_STATE.DRAFT_GENERATED]: "Draft generated",
    [WORKFLOW_STATE.DRAFT_REVIEWED]: "Draft in review",
    [WORKFLOW_STATE.DRAFT_SAVED]: "Draft saved",
    [WORKFLOW_STATE.COMPLETED]: "Ready for human send",
    [WORKFLOW_STATE.NO_REPLY_NEEDED]: "Reviewed - no reply needed"
  };
  return labels[workflowState] || "Review required";
}

function draftStatusLabel(workflowState) {
  const labels = {
    [WORKFLOW_STATE.DRAFT_GENERATED]: "Generated",
    [WORKFLOW_STATE.DRAFT_REVIEWED]: "In review",
    [WORKFLOW_STATE.DRAFT_SAVED]: "Saved",
    [WORKFLOW_STATE.COMPLETED]: "Ready for human send"
  };
  return labels[workflowState] || "No draft";
}

function recordActivity(type, details = {}) {
  state.completedActions.unshift({
    id: `action-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    completedAt: new Date().toISOString(),
    ...details
  });
  state.completedActions = state.completedActions.slice(0, 50);
}

function completeEmailFromApprovedDraft(email, draft) {
  email.workflowState = WORKFLOW_STATE.COMPLETED;
  draft.approvedAt = new Date().toISOString();
  draft.updatedAt = draft.approvedAt;
  recordActivity("draft-approved", {
    emailId: email.id,
    draftId: draft.id,
    label: `Draft approved for human send; not sent: ${email.subject}`
  });
}

function buildDraftView(draft) {
  const email = state.emails.find((item) => item.id === (draft.emailId || draft.id));
  const sourceEmailStatus = emailIsComplete(email || {}) ? "Done" : "Open";
  const isReady = emailIsComplete(email || {});
  const awaitingApproval = email?.workflowState === WORKFLOW_STATE.DRAFT_SAVED;
  const canApprove = awaitingApproval && !isEmployeeSession();
  const statusLabel = draftStatusLabel(email?.workflowState);

  return {
    ...draft,
    sourceEmailStatus,
    sourceWorkflowStatus: workflowLabel(email?.workflowState),
    approvalState: isReady
      ? "ready_for_human_send"
      : email?.workflowState === WORKFLOW_STATE.DRAFT_SAVED
        ? "saved"
        : email?.workflowState === WORKFLOW_STATE.DRAFT_GENERATED
          ? "generated"
          : "needs_review",
    status: statusLabel,
    statusLabel,
    isReadyForHumanSend: isReady,
    canApprove,
    awaitingApproval,
    canSelectForBulkApproval: canApprove,
    approvalBlocker: canApprove ? "" : isEmployeeSession() && awaitingApproval ? "An admin must approve this draft." : isReady ? "Source email is completed." : "Review and save this draft before approving."
  };
}

function buildEmailView(email) {
  const draft = findDraftByEmailId(email.id);
  const noReplyNeeded = email.workflowState === WORKFLOW_STATE.NO_REPLY_NEEDED;
  const requiresDraft = !noReplyNeeded && (!isInformational(email) || Boolean(draft));
  const draftStarted = Boolean(draft);
  const draftReady = email.workflowState === WORKFLOW_STATE.COMPLETED;
  const isDone = emailIsComplete(email);
  const isReviewed = email.workflowState !== WORKFLOW_STATE.NEEDS_REVIEW;

  return {
    ...email,
    automationSuggestions: matchingRules(email).map(rule => ({ id: rule.id, title: rule.title, category: rule.category, explanation: rule.explanation, description: rule.desc })),
    archived: Boolean(email.archivedAt),
    reviewed: isReviewed,
    needsAttention: emailNeedsAttention(email),
    needsUrgentAttention: emailNeedsUrgentAttention(email),
    noReplyNeeded,
    noReplySuggested: isInformational(email) && !draftStarted && !isDone,
    canMarkNoReply: canMarkNoReply(email),
    canReopenNoReply: noReplyNeeded && !email.archivedAt,
    status: isDone ? "Done" : "Open",
    workflowStatus: workflowLabel(email.workflowState),
    requiresDraft,
    draftId: draftStarted ? draft?.id || null : null,
    draftStatus: draftStarted ? draftStatusLabel(email.workflowState) : null,
    draftStatusLabel: draftStarted ? buildDraftView(draft).statusLabel : "No draft",
    draftReadyForHumanSend: draftReady,
    workflowLabel: workflowLabel(email.workflowState),
    canComplete: false,
    completeActionLabel: "Completed",
    draftActionLabel: isDone ? "View approved draft" : draftStarted ? "Edit draft" : "Generate draft",
    canGenerateDraft: email.workflowState === WORKFLOW_STATE.READY_FOR_DRAFT && !draftStarted,
    canOpenDraft: draftStarted,
    canArchive: !draftStarted || isDone,
    archiveBlocker: draftStarted && !isDone ? "Finish the active draft before removing this email from the demo inbox." : "",
    completionBlocker: !isReviewed
      ? "Review this email before generating a draft."
      : isDone
        ? "This workflow is complete."
        : draftStarted
          ? "Open the existing draft to continue this workflow."
          : ""
  };
}

function taskPriorityForEmail(email) {
  if (email.urgency === "High") return "High";
  if (email.category === categoryName("cat-client-complaint", "Client complaint")) return "High";
  if (email.urgency === "Low") return "Low";
  return "Medium";
}

function taskRank(task) {
  const priorityRanks = { High: 0, Medium: 1, Low: 2 };
  return priorityRanks[task.priority] ?? 3;
}

function createTaskFromEmail(email) {
  const now = new Date().toISOString();
  return normalizeTask({
    id: `task-${email.id}`,
    origin: "automatic_email",
    emailId: email.id,
    title: email.suggestedAction || `Review ${email.subject}`,
    description: email.summary || email.explanation || email.subject,
    priority: taskPriorityForEmail(email),
    category: email.category,
    assignedTo: email.assignedTo || "",
    status: "Open",
    notes: "",
    history: [{
      at: now,
      label: "Task created from local inbox item"
    }],
    createdAt: now,
    updatedAt: now
  });
}

function syncTasksFromEmails() {
  // Remove only untouched auto-created informational tasks; preserve all user work.
  state.tasks = state.tasks.filter(task => {
    const email = state.emails.find(item => item.id === task.emailId);
    if (!email || !isInformational(email) || findDraftByEmailId(email.id)) return true;
    const untouched = task.id === `task-${email.id}` && task.origin !== "manual"
      && task.history.length === 1 && task.history[0].label === "Task created from local inbox item"
      && task.status === "Open" && !task.notes && !task.dueAt && !task.followUp?.enabled
      && !task.collaboratorIds.length && task.assignedTo === (email.assignedTo || "")
      && task.createdAt === task.updatedAt;
    return !untouched;
  });
  const existingIds = new Set(state.tasks.map((task) => task.emailId));
  visibleEmails()
    .filter((email) => !emailIsComplete(email) && !isInformational(email))
    .forEach((email) => {
      if (!existingIds.has(email.id)) {
        state.tasks.push(createTaskFromEmail(email));
      }
    });

  state.tasks = state.tasks.map((task) => {
    const email = state.emails.find((item) => item.id === task.emailId);
    if (!email) return normalizeTask(task);
    return normalizeTask({
      ...task,
      title: task.title || email.suggestedAction,
      description: task.description || email.summary || email.explanation,
      priority: task.priority || taskPriorityForEmail(email),
      assignedTo: task.assignedTo,
      category: email.category
    });
  });
}

function buildTaskView(task) {
  const email = state.emails.find((item) => item.id === task.emailId);
  const assignedEmployee = state.employees.find((employee) => employee.id === task.assignedTo) || null;
  const followUpDueAt = task.followUp?.enabled ? task.followUp.dueAt : null;
  const history = Array.isArray(task.history) ? task.history : [];
  const latestHistory = history.at(-1) || null;
  const followUpOverdue = Boolean(
    followUpDueAt
    && task.status !== "Done"
    && new Date(followUpDueAt).getTime() < Date.now()
  );
  return {
    ...task,
    assignedEmployees: state.employees.filter(employee => taskParticipants(task).includes(employee.id)).map(clone),
    canManageCollaborators: !isEmployeeSession() || task.assignedTo === sessionEmployeeId(),
    overdue: task.status !== "Done" && Boolean(task.dueAt) && task.dueAt < localDateKey(),
    dueToday: task.status !== "Done" && task.dueAt === localDateKey(),
    followUp: {
      ...task.followUp,
      active: Boolean(followUpDueAt && task.status !== "Done"),
      status: !followUpDueAt ? "not_scheduled" : task.status === "Done" ? "paused" : followUpOverdue ? "overdue" : "scheduled",
      overdue: followUpOverdue
    },
    historySummary: {
      count: history.length,
      latestLabel: latestHistory?.label || "",
      latestAction: latestHistory?.action || null,
      latestAt: latestHistory?.at || null
    },
    history: history.map(entry => ({ ...entry, canRestore: Boolean(entry.before)
      && (!isEmployeeSession() || (taskParticipants(task).includes(sessionEmployeeId()) && !Object.hasOwn(entry.before, "assignedTo") && (!Object.hasOwn(entry.before, "collaboratorIds") || task.assignedTo === sessionEmployeeId()))) })),
    assignedEmployee: assignedEmployee ? clone(assignedEmployee) : null,
    sourceEmail: email && canAccessEmail(email) ? buildEmailView(email) : null,
    hiddenFromInbox: Boolean(email?.archivedAt),
    sourceCompleted: email ? emailIsComplete(email) : false
  };
}

function getCompletionCheck(email) {
  const emailView = buildEmailView(email);
  if (!emailView.draftId) {
    return {
      allowed: false,
      type: "generate-draft",
      emailId: email.id,
      title: "Draft needed",
      message: "This workflow still needs a draft before it can be completed.",
      primaryLabel: "Generate draft"
    };
  }

  return {
    allowed: false,
    type: "review-draft",
    emailId: email.id,
    draftId: emailView.draftId,
    title: "Draft approval needed",
    message: emailView.draftReadyForHumanSend
      ? "This workflow is already complete."
      : "This workflow needs a reviewed, saved, and approved draft before it can be completed.",
    primaryLabel: "Review draft"
  };
}

function findEmail(id) {
  const email = state.emails.find((item) => item.id === id);
  if (!email) throw new Error("Email not found.");
  if (!canAccessEmail(email)) throw taskError("forbidden");
  return email;
}

function findDraft(id) {
  const draft = state.drafts.find((item) => item.id === id);
  if (!draft) throw new Error("Draft not found.");
  findEmail(draft.emailId || draft.id);
  return draft;
}

function findDraftByEmailId(emailId) {
  return state.drafts.find((item) => (item.emailId || item.id) === emailId);
}

function visibleEmails() {
  return state.emails.filter((email) => {
    if (email.archivedAt) return false;
    if (isEmployeeSession()) return email.assignedTo === sessionEmployeeId();
    return true;
  });
}

function canAccessEmail(email) {
  return Boolean(email) && (!isEmployeeSession() || email.assignedTo === sessionEmployeeId());
}

function accessibleDrafts() {
  return state.drafts.filter(draft => canAccessEmail(state.emails.find(email => email.id === (draft.emailId || draft.id))));
}

function taskParticipants(task) {
  return [task.assignedTo, ...(task.collaboratorIds || [])].filter(Boolean);
}

function localDateKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function matchingRules(email) {
  return state.rules.filter(rule => rule.on && ((rule.matches || []).includes(email.subject) || rule.category === email.category));
}

export async function applyRuleSuggestion(emailId, ruleId) {
  const email = findEmail(emailId);
  const rule = matchingRules(email).find(item => item.id === ruleId);
  if (!rule) throw taskError("forbidden");
  return updateEmailCategory(emailId, rule.category);
}

function findEmployee(id) {
  const employee = state.employees.find((item) => item.id === id);
  if (!employee) throw new Error("Employee not found.");
  return employee;
}

function findCategory(id) {
  const category = state.categories.find((item) => item.id === id);
  if (!category) throw new Error("Category not found.");
  return category;
}

function findCategoryByName(name) {
  return state.categories.find((category) => category.name.toLowerCase() === String(name || "").trim().toLowerCase());
}

function normalizeCategoryInput(category, existingId = null) {
  const normalized = {
    name: category.name?.trim() || "",
    description: category.description?.trim() || "",
    color: category.color || "default"
  };

  if (!normalized.name) throw new Error("Category name is required.");

  const duplicate = state.categories.find((item) => (
    item.id !== existingId
    && item.name.toLowerCase() === normalized.name.toLowerCase()
  ));
  if (duplicate) {
    throw new Error("A category with this name already exists.");
  }

  return normalized;
}

function replaceCategoryName(oldName, newName) {
  state.emails.forEach((email) => {
    if (email.category === oldName) email.category = newName;
  });
  state.rules.forEach((rule) => {
    if (rule.category === oldName) rule.category = newName;
  });
}

function categoryName(categoryId, fallbackName) {
  return state.categories.find((category) => category.id === categoryId)?.name || fallbackName;
}

function buildSetupImportPreview() {
  const categoryNames = {
    "Client complaint": categoryName("cat-client-complaint", "Client complaint"),
    Accounting: categoryName("cat-accounting", "Accounting"),
    Sales: categoryName("cat-sales", "Sales"),
    Documents: categoryName("cat-documents", "Documents"),
    "Missing documents": categoryName("cat-missing-documents", "Missing documents"),
    Scheduling: categoryName("cat-scheduling", "Scheduling"),
    General: categoryName("cat-general", "General")
  };
  const preview = clone(setupImportPreview);
  preview.mailboxes = preview.mailboxes.map((mailbox) => ({
    ...mailbox,
    categories: mailbox.categories.map((category) => categoryNames[category] || category)
  }));
  return preview;
}

function normalizeEmployeeInput(employee, existingId = null) {
  const normalized = {
    name: employee.name?.trim() || "",
    email: employee.email?.trim().toLowerCase() || "",
    title: employee.title?.trim() || "",
    department: employee.department?.trim() || ""
  };

  if (!normalized.name) throw new Error("Employee name is required.");
  if (!normalized.email) throw new Error("Employee email is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) {
    throw new Error("Enter a valid employee email address.");
  }
  if (!normalized.title) throw new Error("Employee title is required.");
  if (!normalized.department) throw new Error("Employee department is required.");

  const duplicate = state.employees.find((item) => (
    item.id !== existingId
    && item.email?.trim().toLowerCase() === normalized.email
  ));
  if (duplicate) {
    throw new Error("An employee with this email already exists.");
  }

  return normalized;
}

function buildDigest() {
  const openEmails = visibleEmails().filter(emailNeedsAttention);
  const draftViews = accessibleDrafts().map(buildDraftView);
  const readyDrafts = draftViews.filter((draft) => draft.isReadyForHumanSend).length;
  const waitingDrafts = draftViews.filter((draft) => draft.awaitingApproval).length;
  const byCategory = (category) => openEmails.filter((email) => email.category === category);
  const urgent = openEmails.filter(emailNeedsUrgentAttention);

  return {
    generatedAt: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    headline: `${openEmails.length} emails need attention. ${urgent.length} are urgent, ${waitingDrafts} drafts need approval and ${readyDrafts} approved drafts await human send.`,
    urgentItems: urgent.map((email) => email.subject),
    draftsAwaitingApproval: waitingDrafts,
    readyForHumanSend: readyDrafts,
    invoices: byCategory(categoryName("cat-accounting", "Accounting")).map((email) => email.subject),
    missingDocuments: byCategory(categoryName("cat-missing-documents", "Missing documents")).map((email) => email.subject),
    quoteRequests: byCategory(categoryName("cat-sales", "Sales")).map((email) => email.subject),
    clientComplaints: byCategory(categoryName("cat-client-complaint", "Client complaint")).map((email) => email.subject),
    recommendedActions: [
      urgent.length ? "Review urgent client items first." : "No urgent client escalations are open.",
      waitingDrafts ? "Review drafts before marking them ready for human send." : "No drafts are waiting for approval.",
      "Keep observation mode on while this remains a demo."
    ]
  };
}

function getOrCreateInvoiceRule() {
  requireAdmin();
  const existing = state.rules.find((rule) => /invoice/i.test(`${rule.title} ${rule.desc}`));
  if (existing) {
    existing.on = true;
    persistState();
    return existing;
  }

  const rule = {
    id: `rule-${Date.now()}`,
    title: "Invoice intake assistant",
    desc: "Flag invoice messages, payment questions, due dates, and supplier follow-ups for accounting review.",
    category: categoryName("cat-accounting", "Accounting"),
    confidence: 84,
    explanation: "Courio would look for invoice numbers, balance-due wording, supplier names, and payment timing.",
    impact: "Created locally from the assistant chat. It only previews matches in this prototype.",
    matches: state.emails.filter((email) => email.category === categoryName("cat-accounting", "Accounting")).map((email) => email.subject),
    on: true
  };
  state.rules.push(rule);
  persistState();
  return rule;
}

function normalizeAssistantMessage(message) {
  return message
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");
}

function editDistance(left, right) {
  const rows = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    let previous = rows[0];
    rows[0] = leftIndex;

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const current = rows[rightIndex];
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      rows[rightIndex] = Math.min(
        rows[rightIndex] + 1,
        rows[rightIndex - 1] + 1,
        previous + substitutionCost
      );
      previous = current;
    }
  }

  return rows[right.length];
}

function isAdjacentSwap(left, right) {
  if (left.length !== right.length) return false;

  const differences = [];
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) differences.push(index);
  }

  return differences.length === 2
    && differences[1] === differences[0] + 1
    && left[differences[0]] === right[differences[1]]
    && left[differences[1]] === right[differences[0]];
}

function assistantMessageMatches(message, aliases) {
  // Match bounded commands, never a keyword buried in an unrelated question.
  return aliases.some(alias => message === alias || (message.split(" ").length === alias.split(" ").length
    && (isAdjacentSwap(message, alias) || (alias.length >= 4 && editDistance(message, alias) <= 1))));
}

function answerAssistantCommand(rawMessage, context = {}) {
  const message = normalizeAssistantMessage(rawMessage)
    .replace(/^(please |s il te plait |svp )/, "")
    .replace(/^(show |open |go to |affiche |afficher |montre |montrer |ouvre |ouvrir )/, "")
    .replace(/^(the |les |la |le |l )/, "");
  const inboxEmails = visibleEmails();
  const urgentCount = inboxEmails.filter(emailNeedsUrgentAttention).length;
  const invoiceCategory = categoryName("cat-accounting", "Accounting");
  const invoiceCount = inboxEmails.filter((email) => !emailIsComplete(email) && email.category === invoiceCategory).length;
  const waitingDrafts = accessibleDrafts()
    .map(buildDraftView)
    .filter((draft) => draft.awaitingApproval)
    .length;
  const mentionsInvoice = assistantMessageMatches(message, ["invoice", "invoices", "invoice emails", "accounting", "factures", "courriels de facture"]);
  const mentionsRule = assistantMessageMatches(message, ["invoice rule", "create invoice rule", "regle de facture", "creer une regle de facture"]);

  if (assistantMessageMatches(message, ["urgent", "urgency", "urgent emails", "urgent messages", "courriels urgents", "urgents"])) {
    return {
      text: `${urgentCount} urgent emails are open. I switched Triage to urgent items.`,
      action: { type: "show_triage", filter: "urgent" }
    };
  }

  if (assistantMessageMatches(message, ["triage", "inbox", "boite de reception"])) {
    return {
      text: "I opened the full Triage inbox.",
      action: { type: "show_triage", filter: "all" }
    };
  }

  if (mentionsRule) {
    const rule = getOrCreateInvoiceRule();
    return {
      text: `Invoice rule is ready in observation mode. It is still fake/local and will not touch a mailbox.`,
      action: { type: "show_rule", ruleId: rule.id }
    };
  }

  if (mentionsInvoice) {
    return {
      text: `${invoiceCount} invoice-related emails are open. I switched Triage to ${invoiceCategory}.`,
      action: { type: "show_triage", filter: "invoices" }
    };
  }

  if (assistantMessageMatches(message, ["draft", "drafts", "approval", "draft approval", "draft needing approval", "drafts needing approval", "brouillons", "brouillons a approuver"])) {
    return {
      text: `${waitingDrafts} saved drafts need human approval. I opened the Drafts queue.`,
      action: { type: "show_drafts", filter: "needs_approval" }
    };
  }

  if (assistantMessageMatches(message, ["digest", "morning digest", "generate digest", "regenerate digest", "resume", "generer le resume"])) {
    return {
      text: "I regenerated the morning digest from local demo data.",
      action: { type: "generate_digest" }
    };
  }

  if (assistantMessageMatches(message, ["explain", "explanation", "why", "explain this email", "pourquoi", "explique ce courriel"])) {
    if (!context.selectedEmailId) {
      return {
        text: "Open an email in Triage first, then ask me to explain it. I will show the flagged reason."
      };
    }
    const email = buildEmailView(findEmail(context.selectedEmailId));
    return {
      text: `Courio flagged "${email.subject}" because: ${email.explanation}`,
      action: { type: "explain_email", emailId: email.id }
    };
  }

  if (assistantMessageMatches(message, ["reset", "restart", "reset demo", "reset demo data", "reinitialiser la demo"])) {
    return {
      text: "I can reset the fake demo data now. The page will reload so defaults come back clean.",
      action: { type: "reset_demo_data" }
    };
  }

  return {
    text: trustCopy[context.language === "fr" ? "fr" : "en"].unsupported
  };
}

export async function listEmails() {
  await delay();
  return clone(visibleEmails().map(buildEmailView));
}

export async function listDemoAccounts() {
  await delay(150);
  return clone(DEMO_ACCOUNTS);
}

export async function getDemoSession() {
  await delay(150);
  return clone(demoSession);
}

export async function setDemoSession(accountId) {
  await delay(250);
  const account = DEMO_ACCOUNTS.find((item) => item.id === accountId);
  if (!account) throw new Error("Demo account not found.");
  demoSession = account;
  assistantHistory = loadAssistantHistory();
  persistDemoSession();
  return clone(demoSession);
}

export async function logoutDemoSession() {
  await delay(150);
  demoSession = null;
  assistantHistory = loadAssistantHistory();
  persistDemoSession();
  return null;
}

export async function listTasks() {
  await delay(350);
  syncTasksFromEmails();
  persistState();
  return clone(
    state.tasks
      .map(buildTaskView)
      .filter((task) => !task.hiddenFromInbox || task.status !== "Done")
      .filter((task) => !isEmployeeSession() || taskParticipants(task).includes(sessionEmployeeId()))
      .sort((left, right) => (
        taskRank(left) - taskRank(right)
        || (left.status === "Done") - (right.status === "Done")
        || left.createdAt.localeCompare(right.createdAt)
      ))
  );
}

export async function listEmployees() {
  await delay(350);
  return clone(state.employees);
}

export async function listCategories() {
  await delay(300);
  return clone(state.categories);
}

export async function listRules() {
  await delay(400);
  if (isEmployeeSession()) return [];
  return clone(state.rules);
}

export async function getSetupImportPreview() {
  await delay(350);
  return buildSetupImportPreview();
}

export async function generateMorningDigest() {
  await delay(700);
  return clone(buildDigest());
}

export async function listDrafts() {
  await delay(400);
  return clone(accessibleDrafts().map(buildDraftView));
}

export async function listComposeDrafts() {
  await delay(350);
  return clone(state.composeDrafts.filter(draft => !isEmployeeSession() || draft.ownerEmployeeId === sessionEmployeeId()).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)));
}

export async function saveComposeDraft(draft) {
  await delay(500);
  const normalized = validateComposeDraft(draft);
  const existingIndex = state.composeDrafts.findIndex((item) => item.id === normalized.id);
  if (existingIndex !== -1 && isEmployeeSession() && state.composeDrafts[existingIndex].ownerEmployeeId !== sessionEmployeeId()) throw taskError("forbidden");
  const now = new Date().toISOString();
  const saved = {
    ...normalized,
    ownerEmployeeId: existingIndex === -1 ? sessionEmployeeId() || "emp-1" : state.composeDrafts[existingIndex].ownerEmployeeId,
    id: existingIndex === -1 ? `compose-${Date.now()}` : normalized.id,
    createdAt: existingIndex === -1 ? now : state.composeDrafts[existingIndex].createdAt,
    updatedAt: now
  };

  if (existingIndex === -1) {
    state.composeDrafts.unshift(saved);
  } else {
    state.composeDrafts[existingIndex] = saved;
  }

  recordActivity("compose-draft-saved", {
    draftId: saved.id,
    label: `Compose draft saved: ${saved.subject}`
  });
  persistState();
  return clone(saved);
}

export async function getDraftDetail(id) {
  await delay(450);
  const draft = findDraft(id);
  const email = findEmail(draft.emailId || draft.id);
  if (email.workflowState === WORKFLOW_STATE.DRAFT_GENERATED) {
    email.workflowState = WORKFLOW_STATE.DRAFT_REVIEWED;
    draft.reviewedAt = new Date().toISOString();
    draft.updatedAt = draft.reviewedAt;
    persistState();
  }
  return clone({
    ...buildDraftView(draft),
    sourceEmail: {
      id: email.id,
      subject: email.subject,
      sender: email.sender,
      senderEmail: email.senderEmail,
      body: email.body,
      suggestedAction: email.suggestedAction,
      confidence: email.confidence,
      urgency: email.urgency,
      status: emailIsComplete(email) ? "Done" : "Open",
      workflowStatus: workflowLabel(email.workflowState)
    }
  });
}

export async function getDraftForEmail(emailId) {
  await delay(350);
  findEmail(emailId);
  const draft = findDraftByEmailId(emailId);
  if (!draft) return null;
  return getDraftDetail(draft.id);
}

// Personal appearance is independent of shared settings and workflow contracts.
function preferenceError(key) {
  const error = new Error(key);
  error.translationKey = `preferences.${key}`;
  return error;
}

function validBackgroundImage(value) {
  if (value === null) return true;
  if (typeof value !== "string" || value.length > 700000) return false;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  try {
    const bytes = atob(match[2]);
    if (match[1] === "png") return bytes.startsWith("\x89PNG\r\n\x1a\n");
    if (match[1] === "jpeg") return bytes.startsWith("\xff\xd8\xff");
    return bytes.startsWith("RIFF") && bytes.slice(8, 12) === "WEBP";
  } catch { return false; }
}

function normalizePreferences(input = {}) {
  const value = input && typeof input === "object" ? input : {};
  return {
    theme: ["light", "dark", "system"].includes(value.theme) ? value.theme : "light",
    language: ["en", "fr"].includes(value.language) ? value.language : "workspace",
    backgroundImage: validBackgroundImage(value.backgroundImage) ? value.backgroundImage : null,
    backgroundDim: Number.isInteger(value.backgroundDim) && value.backgroundDim >= 50 && value.backgroundDim <= 95 ? value.backgroundDim : 80,
    labelColors: Object.fromEntries(Object.entries(value.labelColors || {}).filter(([id, color]) =>
      /^[a-zA-Z0-9_-]+$/.test(id) && typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color))),
    hiddenCategoryIds: Array.isArray(value.hiddenCategoryIds) ? [...new Set(value.hiddenCategoryIds.filter(id => typeof id === "string"))] : []
  };
}

export async function getPersonalPreferences() {
  return clone(normalizePreferences(state.preferencesByAccount?.[demoSession?.id]));
}

export async function savePersonalPreferences(input = {}) {
  const accountId = demoSession?.id;
  await delay(250);
  if (!accountId || demoSession?.id !== accountId) throw preferenceError("sessionRequired");
  const allowed = ["theme", "language", "backgroundImage", "backgroundDim", "labelColors", "hiddenCategoryIds"];
  if (!input || typeof input !== "object" || Object.keys(input).some(key => !allowed.includes(key))) throw preferenceError("invalid");
  const current = normalizePreferences(state.preferencesByAccount?.[accountId]);
  const candidate = { ...current, ...input };
  if (!["workspace", "en", "fr"].includes(candidate.language)) throw preferenceError("invalid");
  if (!["light", "dark", "system"].includes(candidate.theme)
      || !Number.isInteger(candidate.backgroundDim) || candidate.backgroundDim < 50 || candidate.backgroundDim > 95) throw preferenceError("invalid");
  if (!validBackgroundImage(candidate.backgroundImage)) throw preferenceError("invalidImage");
  const categoryIds = new Set(state.categories.map(category => category.id));
  if (!candidate.labelColors || typeof candidate.labelColors !== "object" || Array.isArray(candidate.labelColors)
      || Object.entries(candidate.labelColors).some(([id, color]) => !categoryIds.has(id) || typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color))
      || !Array.isArray(candidate.hiddenCategoryIds) || candidate.hiddenCategoryIds.some(id => !categoryIds.has(id))) throw preferenceError("invalid");
  const saved = normalizePreferences(candidate);
  const preferencesByAccount = { ...state.preferencesByAccount, [accountId]: saved };
  // Commit only after storage succeeds so a full browser store cannot fake a save.
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, preferencesByAccount }));
  } catch { throw preferenceError("storageFull"); }
  state.preferencesByAccount = preferencesByAccount;
  return clone(saved);
}

export async function resetPersonalPreferences() {
  return savePersonalPreferences(normalizePreferences());
}

export async function getSettings() {
  await delay(250);
  return clone(state.settings);
}

export async function saveSettings(settings) {
  await delay(450);
  requireAdmin();
  state.settings = {
    ...state.settings,
    ...settings,
    language: settings.language ? (settings.language === "fr" ? "fr" : "en") : state.settings.language,
    approvalRequired: true,
    autoSend: false
  };
  persistState();
  return clone(state.settings);
}

export async function resetDemoData() {
  await delay(350);
  requireAdmin();
  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(CHAT_STORAGE_KEY);
  DEMO_ACCOUNTS.forEach(account => window.localStorage.removeItem(`${CHAT_STORAGE_KEY}.${account.id}`));
  return clone(defaultState);
}

export async function getEmailThread(id) {
  await delay();
  const email = findEmail(id);
  if (email.workflowState === WORKFLOW_STATE.NEEDS_REVIEW) {
    email.workflowState = WORKFLOW_STATE.READY_FOR_DRAFT;
    email.reviewedAt = new Date().toISOString();
    persistState();
  }
  return clone({ ...buildEmailView(email), messages: email.thread });
}

export async function getWorkflowCompletionCheck(id) {
  await delay(250);
  return clone(getCompletionCheck(findEmail(id)));
}

export async function summarizeThread(id) {
  await delay(700);
  return findEmail(id).summary;
}

export async function generateDraftReply(id) {
  await delay(750);
  const email = findEmail(id);
  if (emailIsComplete(email)) {
    throw new Error("This email is done. Reopen it before creating or changing a draft.");
  }
  if (email.workflowState === WORKFLOW_STATE.NEEDS_REVIEW) {
    throw new Error("Review this email before generating a draft.");
  }

  const existingDraft = findDraftByEmailId(id);
  if (existingDraft) {
    return clone(buildDraftView(existingDraft));
  }

  if (email.workflowState !== WORKFLOW_STATE.READY_FOR_DRAFT) {
    throw new Error("This workflow is not ready to generate a new draft.");
  }

  const now = new Date().toISOString();
  const draft = {
    id: `draft-${id}`,
    emailId: id,
    title: email.suggestedAction,
    source: email.subject,
    // Current demo templates apply to new drafts, including older saved mailboxes.
    // Existing reviewed/edited drafts are returned above and are never overwritten.
    text: mockEmails.find(template => template.id === email.id)?.draft || email.draft,
    confidence: email.confidence,
    risk: email.urgency === "High" ? "High" : "Low",
    createdAt: now,
    updatedAt: now
  };
  state.drafts.push(draft);
  email.workflowState = WORKFLOW_STATE.DRAFT_GENERATED;
  persistState();
  return clone(buildDraftView(draft));
}

export async function saveDraft(id, draftText) {
  await delay();
  if (!draftText || draftText.trim().length < 10) {
    throw new Error("Draft is too short to save.");
  }

  const draft = findDraft(id);
  const email = findEmail(draft.emailId || draft.id);
  if (emailIsComplete(email)) {
    throw new Error("This email is done. Reopen it before editing the draft.");
  }
  if (![WORKFLOW_STATE.DRAFT_REVIEWED, WORKFLOW_STATE.DRAFT_SAVED].includes(email.workflowState)) {
    throw new Error("Review this draft before saving it.");
  }

  draft.text = draftText;
  draft.updatedAt = new Date().toISOString();
  email.workflowState = WORKFLOW_STATE.DRAFT_SAVED;
  persistState();
  return clone(buildDraftView(draft));
}

export async function approveDraft(id) {
  await delay();
  requireAdmin();
  const draft = findDraft(id);
  const email = findEmail(draft.emailId || draft.id);
  if (emailIsComplete(email)) {
    throw new Error("This email is done. Reopen it before changing draft approval.");
  }
  if (!draftReadyForApproval(draft)) {
    throw new Error("Review this draft before approving.");
  }
  completeEmailFromApprovedDraft(email, draft);
  persistState();
  return clone(buildDraftView(draft));
}

export async function approveDrafts(ids) {
  await delay(650);
  requireAdmin();
  if (!ids.length) throw new Error("Select at least one draft first.");

  const candidates = ids
    .map((id) => {
      const draft = findDraft(id);
      const email = findEmail(draft.emailId || draft.id);
      return { draft, email };
    })
    .filter(({ email }) => !emailIsComplete(email));

  if (!candidates.length) {
    throw new Error("No selected drafts could be approved.");
  }

  if (candidates.some(({ draft }) => !draftReadyForApproval(draft))) {
    throw new Error("Review this draft before approving.");
  }

  const approved = [];
  for (const { draft, email } of candidates) {
    completeEmailFromApprovedDraft(email, draft);
    approved.push(draft.id);
  }

  persistState();
  return clone({ approved });
}

export async function approveLowRiskDrafts() {
  await delay(700);
  requireAdmin();
  if (!lowRiskBulkApprovalEnabled()) {
    throw new Error("Low-risk bulk approval is disabled by workspace settings.");
  }

  const lowRiskIds = state.drafts
    .filter((draft) => draft.risk !== "High")
    .filter(draftReadyForApproval)
    .filter((draft) => !emailIsComplete(findEmail(draft.emailId || draft.id)))
    .map((draft) => draft.id);

  if (!lowRiskIds.length) {
    throw new Error("No low-risk drafts are awaiting approval.");
  }

  return approveDrafts(lowRiskIds);
}

export async function toggleRule(id) {
  await delay(450);
  requireAdmin();
  const rule = state.rules.find((item) => item.id === id);
  if (!rule) throw new Error("Rule not found.");
  rule.on = !rule.on;
  persistState();
  return clone(rule);
}

export async function updateRule(id, updates) {
  await delay(500);
  requireAdmin();
  const rule = state.rules.find((item) => item.id === id);
  if (!rule) throw new Error("Rule not found.");
  if (!updates.title?.trim()) throw new Error("Rule name is required.");
  if (!updates.desc?.trim()) throw new Error("Rule description is required.");
  if (updates.category && !findCategoryByName(updates.category)) {
    throw new Error("Choose an existing category before saving.");
  }

  rule.title = updates.title.trim();
  rule.desc = updates.desc.trim();
  rule.category = updates.category || rule.category;
  persistState();
  return clone(rule);
}

export async function deleteRule(id) {
  await delay(450);
  requireAdmin();
  const index = state.rules.findIndex((item) => item.id === id);
  if (index === -1) throw new Error("Rule not found.");
  const [deleted] = state.rules.splice(index, 1);
  state.deletedRuleIds = [...new Set([...(state.deletedRuleIds || []), id])];
  recordActivity("rule-deleted", {
    ruleId: deleted.id,
    label: `Rule deleted: ${deleted.title}`
  });
  persistState();
  return clone(deleted);
}

export async function markEmailDone(id) {
  await delay();
  const email = findEmail(id);
  if (!emailIsComplete(email)) {
    throw new Error("Approve the reviewed and saved draft to complete this workflow.");
  }
  return clone(buildEmailView(email));
}

export async function markEmailNoReplyNeeded(id) {
  await delay(300);
  const email = findEmail(id);
  if (!canMarkNoReply(email)) {
    const error = new Error("Review an eligible informational email with no draft first.");
    error.translationKey = "trust.noReplyBlocked";
    throw error;
  }
  email.workflowState = WORKFLOW_STATE.NO_REPLY_NEEDED;
  recordActivity("email-no-reply-needed", { emailId: id, label: `Reviewed; no reply needed: ${email.subject}` });
  syncTasksFromEmails();
  persistState();
  return clone(buildEmailView(email));
}

export async function reopenNoReplyEmail(id) {
  await delay(300);
  const email = findEmail(id);
  if (email.workflowState !== WORKFLOW_STATE.NO_REPLY_NEEDED || email.archivedAt) {
    const error = new Error("This no-reply decision cannot be reopened.");
    error.translationKey = "trust.noReplyBlocked";
    throw error;
  }
  email.workflowState = WORKFLOW_STATE.NEEDS_REVIEW;
  recordActivity("email-review-reopened", { emailId: id, label: `Reopened for review: ${email.subject}` });
  persistState();
  return clone(buildEmailView(email));
}

export async function updateEmailCategory(id, category) {
  await delay(400);
  if (!category) throw new Error("Choose a category before saving.");
  if (!findCategoryByName(category)) throw new Error("Choose an existing category before saving.");
  const email = findEmail(id);
  email.category = category;
  persistState();
  return clone(email);
}

export async function archiveEmails(ids, reason = "Removed from demo inbox") {
  await delay(500);
  const uniqueIds = [...new Set((ids || []).filter(Boolean))];
  if (!uniqueIds.length) throw new Error("Choose at least one email to remove from the demo inbox.");

  const archivedAt = new Date().toISOString();
  const archived = uniqueIds.map((id) => {
    const email = findEmail(id);
    const draft = findDraftByEmailId(email.id);
    const isDone = emailIsComplete(email);
    if (draft && !isDone) {
      throw new Error("Finish active drafts before removing those emails from the demo inbox.");
    }

    email.archivedAt = archivedAt;
    email.archiveReason = reason;
    return email;
  });

  recordActivity("emails-archived", {
    emailIds: archived.map((email) => email.id),
    label: `${archived.length} email${archived.length === 1 ? "" : "s"} removed from the demo inbox`
  });
  persistState();
  return clone(archived.map(buildEmailView));
}

function taskError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function validateTaskChanges(updates) {
  const changes = {};
  for (const field of ["title", "notes", "priority", "status", "assignedTo", "collaboratorIds", "dueAt", "workMode", "waitingFor"]) {
    if (Object.hasOwn(updates, field)) changes[field] = updates[field];
  }
  if ("title" in changes) {
    changes.title = String(changes.title || "").trim();
    if (!changes.title) throw taskError("titleRequired");
  }
  if ("notes" in changes) changes.notes = String(changes.notes || "").trim();
  if ("workMode" in changes && !["action_required", "waiting"].includes(changes.workMode)) throw taskError("invalidWorkMode");
  if ("waitingFor" in changes) changes.waitingFor = String(changes.waitingFor || "").trim();
  if ("priority" in changes && !["High", "Medium", "Low"].includes(changes.priority)) throw taskError("invalidPriority");
  if ("status" in changes && !["Open", "Done"].includes(changes.status)) throw taskError("invalidStatus");
  if ("assignedTo" in changes && changes.assignedTo && !state.employees.some(employee => employee.id === changes.assignedTo)) throw taskError("invalidAssignee");
  if ("collaboratorIds" in changes) {
    if (!Array.isArray(changes.collaboratorIds) || changes.collaboratorIds.some(id => !state.employees.some(employee => employee.id === id))) throw taskError("invalidAssignee");
    changes.collaboratorIds = [...new Set(changes.collaboratorIds)];
  }
  if ("dueAt" in changes) {
    changes.dueAt = changes.dueAt || null;
    if (changes.dueAt && (!/^\d{4}-\d{2}-\d{2}$/.test(changes.dueAt)
      || Number.isNaN(Date.parse(changes.dueAt))
      || new Date(changes.dueAt).toISOString().slice(0, 10) !== changes.dueAt)) throw taskError("invalidDate");
  }
  return changes;
}

function taskForUpdate(id) {
  const task = state.tasks.find(item => item.id === id);
  if (!task) throw taskError("notFound");
  if (isEmployeeSession() && !taskParticipants(task).includes(sessionEmployeeId())) throw taskError("forbidden");
  return task;
}

function validateWaitingContext(current, changes) {
  const candidate = { ...current, ...changes };
  if (candidate.workMode === "waiting" && !candidate.waitingFor?.trim()) throw taskError("waitingForRequired");
  if (candidate.workMode !== "waiting" && ("workMode" in changes || "waitingFor" in changes)) changes.waitingFor = "";
}

// Store only changed fields: recovery never rewinds unrelated email/workflow data.
function applyTaskChanges(task, changes, action = "updated", restoredEntryId = null) {
  validateWaitingContext(task, changes);
  if ("assignedTo" in changes || "collaboratorIds" in changes) {
    changes.collaboratorIds = (changes.collaboratorIds || task.collaboratorIds || []).filter(id => id !== (changes.assignedTo ?? task.assignedTo));
  }
  const before = {};
  for (const [field, value] of Object.entries(changes)) {
    if (JSON.stringify(task[field]) !== JSON.stringify(value)) before[field] = clone(task[field] ?? null);
  }
  if (!Object.keys(before).length) return;
  const now = new Date().toISOString();
  Object.assign(task, changes);
  task.completedAt = task.status === "Done" ? task.completedAt || now : null;
  task.updatedAt = now;
  task.history.push({
    id: crypto.randomUUID(), at: now, action, before,
    restoredEntryId, label: action === "restored" ? "Task change restored" : "Task updated"
  });
  recordActivity(action === "restored" ? "task-restored" : changes.status === "Done" ? "task-completed" : "task-updated", {
    taskId: task.id, emailId: task.emailId, label: `Task ${action}: ${task.title}`
  });
}

export async function createTask(input = {}) {
  await delay(400);
  const changes = validateTaskChanges({
    title: input.title, notes: input.notes || "", priority: input.priority || "Medium",
    workMode: input.workMode ?? "action_required", waitingFor: input.waitingFor ?? "",
    dueAt: input.dueAt, assignedTo: input.assignedTo ?? sessionEmployeeId(), collaboratorIds: input.collaboratorIds || []
  });
  if (isEmployeeSession() && changes.assignedTo !== sessionEmployeeId()) throw taskError("forbidden");
  validateWaitingContext({}, changes);
  const task = normalizeTask({ ...changes, id: `task-${crypto.randomUUID()}` });
  task.history.push({ id: crypto.randomUUID(), at: task.createdAt, action: "created", label: "Task created" });
  state.tasks.push(task);
  recordActivity("task-created", { taskId: task.id, label: `Task created: ${task.title}` });
  persistState();
  return clone(buildTaskView(task));
}

export async function getOrCreateEmailTask(emailId) {
  await delay(300);
  const email = findEmail(emailId);
  if (isEmployeeSession() && email.assignedTo !== sessionEmployeeId()) throw taskError("forbidden");
  let task = state.tasks.find(item => item.emailId === emailId);
  if (task && isEmployeeSession() && !taskParticipants(task).includes(sessionEmployeeId())) throw taskError("forbidden");
  if (!task) {
    task = createTaskFromEmail(email);
    task.origin = "manual";
    state.tasks.push(task);
    persistState();
  }
  return clone(buildTaskView(task));
}

export async function restoreTaskChange(id, historyId) {
  await delay(300);
  const task = taskForUpdate(id);
  const entry = task.history.find(item => item.id === historyId);
  if (!entry?.before) throw taskError("noSnapshot");
  if (isEmployeeSession() && Object.hasOwn(entry.before, "assignedTo")) throw taskError("forbidden");
  if (isEmployeeSession() && Object.hasOwn(entry.before, "collaboratorIds") && task.assignedTo !== sessionEmployeeId()) throw taskError("forbidden");
  const changes = validateTaskChanges(entry.before);
  applyTaskChanges(task, changes, "restored", historyId);
  persistState();
  return clone(buildTaskView(task));
}

export async function updateTask(id, updates = {}) {
  await delay(400);
  syncTasksFromEmails();
  const task = taskForUpdate(id);
  const changes = validateTaskChanges(updates);
  if (isEmployeeSession() && Object.hasOwn(changes, "assignedTo")) throw taskError("forbidden");
  if (isEmployeeSession() && Object.hasOwn(changes, "collaboratorIds") && task.assignedTo !== sessionEmployeeId()) throw taskError("forbidden");
  applyTaskChanges(task, changes);
  persistState();
  return clone(buildTaskView(task));
}

export async function updateTaskFollowUp(id, updates = {}) {
  await delay(400);
  syncTasksFromEmails();
  const task = state.tasks.find((item) => item.id === id);
  if (!task) throw new Error("Task not found.");
  if (isEmployeeSession() && !taskParticipants(task).includes(sessionEmployeeId())) {
    throw new Error("This demo employee can only update assigned tasks.");
  }

  const enabled = Boolean(updates.enabled);
  const now = new Date().toISOString();
  let dueAt = null;

  if (enabled) {
    const requestedDate = updates.dueAt
      ? new Date(`${updates.dueAt}T17:00:00`)
      : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    if (Number.isNaN(requestedDate.getTime())) {
      throw new Error("Choose a valid follow-up date.");
    }
    dueAt = requestedDate.toISOString();
  }

  task.followUp = {
    enabled,
    dueAt,
    createdAt: enabled ? task.followUp?.createdAt || now : null,
    updatedAt: enabled ? now : null
  };
  task.updatedAt = now;
  task.history = [
    ...(task.history || []),
    {
      at: now,
      label: enabled
        ? `Follow-up scheduled for ${dueAt.slice(0, 10)}`
        : "Follow-up reminder removed"
    }
  ];
  recordActivity(enabled ? "follow-up-scheduled" : "follow-up-removed", {
    taskId: task.id,
    emailId: task.emailId,
    dueAt,
    label: enabled
      ? `Follow-up scheduled: ${task.title}`
      : `Follow-up removed: ${task.title}`
  });
  persistState();
  return clone(buildTaskView(task));
}

export async function requestTaskFollowUp(id, input = {}) {
  await delay(400);
  const parent = taskForUpdate(id);
  const values = validateTaskChanges({ title: input.title, notes: input.notes || "", assignedTo: input.assignedTo, dueAt: input.dueAt, priority: parent.priority });
  if (!values.assignedTo) throw taskError("invalidAssignee");
  const task = normalizeTask({ ...values, id: `task-${crypto.randomUUID()}`, parentTaskId: parent.id, requestedByEmployeeId: sessionEmployeeId() });
  task.history.push({ id: crypto.randomUUID(), at: task.createdAt, action: "created", label: "Follow-up task created" });
  state.tasks.push(task);
  parent.history.push({ id: crypto.randomUUID(), at: task.createdAt, action: "followUpRequested", label: `Follow-up requested from ${findEmployee(values.assignedTo).name}` });
  recordActivity("task-follow-up-requested", { taskId: task.id, label: `Follow-up requested: ${task.title}` });
  persistState();
  return clone({ id: task.id });
}

export async function createCategory(category) {
  await delay(450);
  requireAdmin();
  const normalized = normalizeCategoryInput(category);
  const created = {
    id: `cat-${Date.now()}`,
    ...normalized,
    active: true,
    system: false
  };
  state.categories.push(created);
  recordActivity("category-added", {
    categoryId: created.id,
    label: `Category added: ${created.name}`
  });
  persistState();
  return clone(created);
}

export async function updateCategory(id, updates) {
  await delay(450);
  requireAdmin();
  const category = findCategory(id);
  const normalized = normalizeCategoryInput(updates, id);
  const oldName = category.name;
  Object.assign(category, normalized);
  if (oldName !== category.name) replaceCategoryName(oldName, category.name);
  recordActivity("category-updated", {
    categoryId: category.id,
    label: `Category updated: ${category.name}`
  });
  persistState();
  return clone(category);
}

export async function toggleCategoryActive(id) {
  await delay(400);
  requireAdmin();
  const category = findCategory(id);
  category.active = !category.active;
  recordActivity("category-toggled", {
    categoryId: category.id,
    label: `${category.active ? "Category restored" : "Category archived"}: ${category.name}`
  });
  persistState();
  return clone(category);
}

export async function assignEmail(id, employeeId) {
  await delay(400);
  requireAdmin();
  if (employeeId) findEmployee(employeeId);
  const email = findEmail(id);
  email.assignedTo = employeeId;
  const task = state.tasks.find((item) => item.emailId === id);
  if (task) {
    applyTaskChanges(task, { assignedTo: employeeId });
  }
  persistState();
  return clone(email);
}

export async function createEmployee(employee) {
  await delay(500);
  requireAdmin();
  const normalized = normalizeEmployeeInput(employee);

  const created = {
    id: `employee-${Date.now()}`,
    ...normalized
  };
  state.employees.push(created);
  recordActivity("employee-added", {
    employeeId: created.id,
    label: `Employee added: ${created.name}`
  });
  persistState();
  return clone(created);
}

export async function updateEmployee(id, updates) {
  await delay(500);
  requireAdmin();
  const employee = findEmployee(id);
  const normalized = normalizeEmployeeInput(updates, id);

  Object.assign(employee, normalized);
  recordActivity("employee-updated", {
    employeeId: employee.id,
    label: `Employee updated: ${employee.name}`
  });
  persistState();
  return clone(employee);
}

export async function deleteEmployee(id) {
  await delay(500);
  requireAdmin();
  const index = state.employees.findIndex((item) => item.id === id);
  if (index === -1) throw new Error("Employee not found.");
  const [deleted] = state.employees.splice(index, 1);
  state.deletedEmployeeIds = [...new Set([...(state.deletedEmployeeIds || []), id])];
  let reassignedCount = 0;
  state.emails.forEach((email) => {
    if (email.assignedTo === id) {
      email.assignedTo = "";
      reassignedCount += 1;
    }
  });
  state.tasks.forEach((task) => {
    task.collaboratorIds = (task.collaboratorIds || []).filter(employeeId => employeeId !== id);
    if (task.assignedTo === id) {
      task.assignedTo = "";
      task.updatedAt = new Date().toISOString();
      task.history = [
        ...(task.history || []),
        {
          at: task.updatedAt,
          label: "Assigned employee was removed; task returned to Unassigned"
        }
      ];
    }
  });
  recordActivity("employee-deleted", {
    employeeId: deleted.id,
    label: `Employee removed: ${deleted.name}. ${reassignedCount} assigned emails returned to Unassigned.`
  });
  persistState();
  return clone(deleted);
}

export async function listActivity() {
  await delay(250);
  if (isEmployeeSession()) return [];
  return clone(state.completedActions);
}

export async function listAssistantMessages() {
  await delay(150);
  return clone(assistantHistory);
}

export async function sendAssistantCommand(message, context = {}) {
  await delay(500);
  if (!message?.trim()) throw new Error("Type a command first.");

  const userMessage = {
    id: `user-${Date.now()}`,
    role: "user",
    text: message.trim()
  };
  const answer = answerAssistantCommand(message, context);
  const assistantMessage = {
    id: `assistant-${Date.now()}`,
    role: "assistant",
    text: answer.text
  };

  assistantHistory = [...assistantHistory, userMessage, assistantMessage].slice(-24);
  persistAssistantHistory();

  return clone({
    messages: assistantHistory,
    action: answer.action || null
  });
}
