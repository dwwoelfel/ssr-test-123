"use client";

import { db } from "@/lib/db";
import { type AppSchema } from "@/instant.schema";
import { id, InstaQLEntity } from "@instantdb/react";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { InstantSuspenseProvider } from "@instantdb/react/nextjs";
import Link from "next/link";

type Issue = InstaQLEntity<
  AppSchema,
  "issues",
  {
    project: {};
    assignee: {};
    creator: {};
    labels: {};
  }
>;

type Project = InstaQLEntity<AppSchema, "projects">;

const STATUS_OPTIONS = [
  { value: "backlog", label: "Backlog", color: "text-gray-400" },
  { value: "todo", label: "Todo", color: "text-blue-400" },
  { value: "in_progress", label: "In Progress", color: "text-yellow-400" },
  { value: "done", label: "Done", color: "text-green-400" },
  { value: "cancelled", label: "Cancelled", color: "text-red-400" },
];

const PRIORITY_OPTIONS = [
  { value: 0, label: "No priority", icon: "—" },
  { value: 1, label: "Low", icon: "↓" },
  { value: 2, label: "Medium", icon: "=" },
  { value: 3, label: "High", icon: "↑" },
  { value: 4, label: "Urgent", icon: "‼" },
];

function App() {
  const [selectedView, setSelectedView] = useState<
    "all" | "my-issues" | "inbox"
  >("all");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [showNewIssueModal, setShowNewIssueModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const user = db.useUser();

  // Query issues with related data
  const { data } = db.useSuspenseQuery({
    issues: {
      $: { order: { createdAt: "desc" } },
      project: {},
      assignee: {},
      creator: {},
      labels: {},
    },
    projects: {
      $: { order: { createdAt: "desc" } },
    },
  });

  const { issues = [], projects = [] } = data;

  // Filter issues based on selected view and filters
  let filteredIssues = issues;

  if (selectedView === "my-issues" && user) {
    filteredIssues = filteredIssues.filter(
      (issue) => issue.assignee?.id === user.id
    );
  }

  if (selectedProject) {
    filteredIssues = filteredIssues.filter(
      (issue) => issue.project?.id === selectedProject
    );
  }

  if (filterStatus) {
    filteredIssues = filteredIssues.filter(
      (issue) => issue.status === filterStatus
    );
  }

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-gray-200">
      {/* Main Layout */}
      <div className="flex h-screen">
        {/* Sidebar */}
        <Sidebar
          selectedView={selectedView}
          onViewChange={setSelectedView}
          projects={projects}
          selectedProject={selectedProject}
          onProjectSelect={setSelectedProject}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <Header
            onNewIssue={() => setShowNewIssueModal(true)}
            filterStatus={filterStatus}
            onFilterStatusChange={setFilterStatus}
          />

          {/* Issues List */}
          <div className="flex-1 overflow-auto">
            <IssuesList issues={filteredIssues} />
          </div>
        </div>
      </div>

      {/* New Issue Modal */}
      {showNewIssueModal && (
        <NewIssueModal
          projects={projects}
          onClose={() => setShowNewIssueModal(false)}
          defaultProjectId={selectedProject}
        />
      )}
    </div>
  );
}

function Sidebar({
  selectedView,
  onViewChange,
  projects,
  selectedProject,
  onProjectSelect,
}: {
  selectedView: string;
  onViewChange: (view: "all" | "my-issues" | "inbox") => void;
  projects: Project[];
  selectedProject: string | null;
  onProjectSelect: (projectId: string | null) => void;
}) {
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);

  return (
    <div className="w-60 bg-[#0f0f0f] border-r border-gray-800 flex flex-col">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-xl font-bold">Linear</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {/* Views */}
        <button
          onClick={() => {
            onViewChange("all");
            onProjectSelect(null);
          }}
          className={`w-full text-left px-3 py-2 rounded text-sm ${
            selectedView === "all" && !selectedProject
              ? "bg-gray-800 text-white"
              : "text-gray-400 hover:bg-gray-800/50"
          }`}
        >
          All Issues
        </button>
        <button
          onClick={() => {
            onViewChange("my-issues");
            onProjectSelect(null);
          }}
          className={`w-full text-left px-3 py-2 rounded text-sm ${
            selectedView === "my-issues"
              ? "bg-gray-800 text-white"
              : "text-gray-400 hover:bg-gray-800/50"
          }`}
        >
          My Issues
        </button>

        {/* Projects */}
        <div className="pt-6 pb-2">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-semibold text-gray-500 uppercase">
              Projects
            </span>
            <button
              onClick={() => setShowNewProjectModal(true)}
              className="text-gray-500 hover:text-gray-300"
            >
              +
            </button>
          </div>
          {projects.map((project) => (
            <button
              key={project.id}
              onClick={() => {
                onViewChange("all");
                onProjectSelect(project.id);
              }}
              className={`w-full text-left px-3 py-2 rounded text-sm flex items-center gap-2 ${
                selectedProject === project.id
                  ? "bg-gray-800 text-white"
                  : "text-gray-400 hover:bg-gray-800/50"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: project.color }}
              />
              <span className="truncate">{project.name}</span>
            </button>
          ))}
        </div>
      </div>

      {showNewProjectModal && (
        <NewProjectModal onClose={() => setShowNewProjectModal(false)} />
      )}
    </div>
  );
}

function Header({
  onNewIssue,
  filterStatus,
  onFilterStatusChange,
}: {
  onNewIssue: () => void;
  filterStatus: string | null;
  onFilterStatusChange: (status: string | null) => void;
}) {
  return (
    <div className="border-b border-gray-800 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold">Issues</h2>
          <div className="flex items-center gap-2">
            <select
              value={filterStatus || ""}
              onChange={(e) => onFilterStatusChange(e.target.value || null)}
              className="bg-gray-800 text-sm text-gray-300 px-3 py-1.5 rounded border border-gray-700 focus:outline-none focus:border-gray-600"
            >
              <option value="">All Status</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={onNewIssue}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium"
        >
          New Issue
        </button>
      </div>
    </div>
  );
}

function IssuesList({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <p>No issues found</p>
        <p className="text-sm mt-2">Create a new issue to get started</p>
      </div>
    );
  }

  return (
    <div className="px-6 py-4">
      <table className="w-full">
        <thead>
          <tr className="text-left text-xs text-gray-500 border-b border-gray-800">
            <th className="pb-2 font-medium w-12">Priority</th>
            <th className="pb-2 font-medium">Issue</th>
            <th className="pb-2 font-medium w-32">Status</th>
            <th className="pb-2 font-medium w-32">Assignee</th>
            <th className="pb-2 font-medium w-32">Project</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((issue) => (
            <IssueRow key={issue.id} issue={issue} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IssueRow({ issue }: { issue: Issue }) {
  const priority =
    PRIORITY_OPTIONS.find((p) => p.value === issue.priority) ||
    PRIORITY_OPTIONS[0];
  const status =
    STATUS_OPTIONS.find((s) => s.value === issue.status) || STATUS_OPTIONS[0];

  return (
    <tr className="border-b border-gray-800 hover:bg-gray-800/30">
      <td className="py-3 text-gray-400">
        <Link href={`/issues/${issue.id}`} className="block">
          {priority.icon}
        </Link>
      </td>
      <td className="py-3">
        <Link href={`/issues/${issue.id}`} className="block">
          <div className="flex flex-col">
            <span className="text-sm font-medium text-gray-200">
              {issue.title}
            </span>
            <span className="text-xs text-gray-500">{issue.identifier}</span>
          </div>
        </Link>
      </td>
      <td className="py-3">
        <Link href={`/issues/${issue.id}`} className="block">
          <span className={`text-sm ${status.color}`}>{status.label}</span>
        </Link>
      </td>
      <td className="py-3 text-sm text-gray-400">
        <Link href={`/issues/${issue.id}`} className="block">
          {issue.assignee ? (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-xs">
                {issue.assignee.email?.[0].toUpperCase()}
              </div>
              <span>{issue.assignee.email?.split("@")[0]}</span>
            </div>
          ) : (
            <span className="text-gray-600">Unassigned</span>
          )}
        </Link>
      </td>
      <td className="py-3 text-sm text-gray-400">
        <Link href={`/issues/${issue.id}`} className="block">
          {issue.project ? (
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: issue.project.color }}
              />
              <span>{issue.project.name}</span>
            </div>
          ) : (
            <span className="text-gray-600">No project</span>
          )}
        </Link>
      </td>
    </tr>
  );
}

function NewIssueModal({
  projects,
  onClose,
  defaultProjectId,
}: {
  projects: Project[];
  onClose: () => void;
  defaultProjectId: string | null;
}) {
  const user = db.useUser();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState(0);
  const [projectId, setProjectId] = useState(
    defaultProjectId || projects[0]?.id || ""
  );

  // Query all issues with project to generate identifier
  const { data: issuesData } = db.useSuspenseQuery({
    issues: {
      project: {},
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const project = projects.find((p) => p.id === projectId);
    if (!project) return;

    // Count issues for this project to generate identifier
    const projectIssues = (issuesData?.issues || []).filter(
      (issue: any) => issue.project?.id === projectId
    );
    const issueNumber = projectIssues.length + 1;
    const identifier = `${project.key}-${issueNumber}`;

    db.transact(
      db.tx.issues[id()]
        .update({
          title,
          description,
          status,
          priority,
          identifier,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        })
        .link({ project: projectId, creator: user?.id })
    );

    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-[#1a1a1a] border border-gray-800 rounded-lg w-full max-w-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-semibold mb-4">New Issue</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Issue title"
              className="w-full bg-transparent border-b border-gray-800 pb-2 text-lg focus:outline-none focus:border-gray-600"
              autoFocus
            />
          </div>

          <div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description..."
              className="w-full bg-gray-900 border border-gray-800 rounded p-3 text-sm focus:outline-none focus:border-gray-600 min-h-32"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-gray-500 block mb-2">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-gray-600"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 block mb-2">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-gray-600"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.icon} {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 block mb-2">
                Project
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-gray-600"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
            >
              Create Issue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NewProjectModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3b82f6");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !key.trim()) return;

    db.transact(
      db.tx.projects[id()].update({
        name,
        key: key.toUpperCase(),
        description,
        color,
        createdAt: Date.now(),
      })
    );

    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-[#1a1a1a] border border-gray-800 rounded-lg w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-semibold mb-4">New Project</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-gray-500 block mb-2">
              Project Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Engineering"
              className="w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-gray-600"
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-2">
              Project Key
            </label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="e.g., ENG"
              className="w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-gray-600 uppercase"
              maxLength={5}
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              className="w-full bg-gray-900 border border-gray-800 rounded px-3 py-2 text-sm focus:outline-none focus:border-gray-600"
              rows={3}
            />
          </div>

          <div>
            <label className="text-xs text-gray-500 block mb-2">Color</label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full h-10 bg-gray-900 border border-gray-800 rounded cursor-pointer"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
            >
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Login() {
  const [sentEmail, setSentEmail] = useState("");

  return (
    <div className="min-h-screen bg-[#1a1a1a] flex items-center justify-center">
      <div className="max-w-sm w-full px-4">
        {!sentEmail ? (
          <EmailStep onSendEmail={setSentEmail} />
        ) : (
          <CodeStep sentEmail={sentEmail} />
        )}
      </div>
    </div>
  );
}

function EmailStep({ onSendEmail }: { onSendEmail: (email: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const inputEl = inputRef.current!;
    const email = inputEl.value;
    onSendEmail(email);
    db.auth.sendMagicCode({ email }).catch((err) => {
      alert("Uh oh: " + err.body?.message);
      onSendEmail("");
    });
  };
  return (
    <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
      <h2 className="text-2xl font-bold text-gray-200">
        Welcome to Linear Clone
      </h2>
      <p className="text-gray-400">
        Enter your email to sign in or create an account.
      </p>
      <input
        ref={inputRef}
        type="email"
        className="w-full bg-gray-900 border border-gray-800 px-4 py-3 rounded text-gray-200 focus:outline-none focus:border-gray-600"
        placeholder="Enter your email"
        required
        autoFocus
      />
      <button
        type="submit"
        className="w-full bg-blue-600 px-4 py-3 rounded font-medium text-white hover:bg-blue-700"
      >
        Send Code
      </button>
    </form>
  );
}

function CodeStep({ sentEmail }: { sentEmail: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const inputEl = inputRef.current!;
    const code = inputEl.value;
    db.auth.signInWithMagicCode({ email: sentEmail, code }).catch((err) => {
      inputEl.value = "";
      alert("Uh oh: " + err.body?.message);
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
      <h2 className="text-2xl font-bold text-gray-200">Enter your code</h2>
      <p className="text-gray-400">
        We sent an email to{" "}
        <strong className="text-gray-200">{sentEmail}</strong>. Check your
        email, and paste the code you see.
      </p>
      <input
        ref={inputRef}
        type="text"
        className="w-full bg-gray-900 border border-gray-800 px-4 py-3 rounded text-gray-200 focus:outline-none focus:border-gray-600"
        placeholder="123456..."
        required
        autoFocus
      />
      <button
        type="submit"
        className="w-full bg-blue-600 px-4 py-3 rounded font-medium text-white hover:bg-blue-700"
      >
        Verify Code
      </button>
    </form>
  );
}

function Root() {
  return (
    <>
      <db.SignedIn>
        {/* <InstantSuspenseProvider token={props.refreshToken} db={db}> */}
        <App />
        {/* </InstantSuspenseProvider> */}
      </db.SignedIn>
      <db.SignedOut>
        <Login />
      </db.SignedOut>
    </>
  );
}

export default Root;
