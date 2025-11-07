"use client";

import { db } from "@/lib/db";
import { type AppSchema } from "@/instant.schema";
import { InstaQLEntity, id } from "@instantdb/react";
import { useRouter } from "next/navigation";
import { use, useState } from "react";

type Issue = InstaQLEntity<
  AppSchema,
  "issues",
  {
    project: {};
    assignee: {};
    creator: {};
    labels: {};
    comments: {
      author: {};
    };
  }
>;

const STATUS_OPTIONS = [
  { value: "backlog", label: "Backlog", color: "text-gray-600" },
  { value: "todo", label: "Todo", color: "text-blue-600" },
  { value: "in_progress", label: "In Progress", color: "text-yellow-600" },
  { value: "done", label: "Done", color: "text-green-600" },
  { value: "cancelled", label: "Cancelled", color: "text-red-600" },
];

const PRIORITY_OPTIONS = [
  { value: 0, label: "No priority", icon: "—" },
  { value: 1, label: "Low", icon: "↓" },
  { value: 2, label: "Medium", icon: "=" },
  { value: 3, label: "High", icon: "↑" },
  { value: 4, label: "Urgent", icon: "‼" },
];

function IssuePageContent({ id }: { id: string }) {
  const router = useRouter();
  const user = db.useUser();

  const { data } = db.useSuspenseQuery({
    issues: {
      $: { where: { id } },
      project: {},
      assignee: {},
      creator: {},
      labels: {},
      comments: {
        $: { order: { createdAt: "asc" } },
        author: {},
      },
    },
  });

  const issue = data?.issues?.[0];

  if (!issue) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-600">Issue not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header issue={issue} onBack={() => router.push("/")} />
      <div className="max-w-5xl mx-auto p-6">
        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <IssueContent issue={issue} />
            <Comments issue={issue} user={user} />
          </div>
          <div className="col-span-1">
            <IssueSidebar issue={issue} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function IssuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  return (
    <>
      <db.SignedIn>
        <IssuePageContent id={id} />
      </db.SignedIn>
      <db.SignedOut>
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600 mb-4">Please sign in to view this issue</p>
            <button
              onClick={() => router.push("/")}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
            >
              Go to Home
            </button>
          </div>
        </div>
      </db.SignedOut>
    </>
  );
}

function Header({ issue, onBack }: { issue: Issue; onBack: () => void }) {
  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-5xl mx-auto flex items-center gap-4">
        <button onClick={onBack} className="text-gray-600 hover:text-gray-900">
          ← Back
        </button>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">{issue.identifier}</span>
          <h1 className="text-xl font-semibold text-gray-900">{issue.title}</h1>
        </div>
      </div>
    </div>
  );
}

function IssueContent({ issue }: { issue: Issue }) {
  const [isEditing, setIsEditing] = useState(false);
  const [description, setDescription] = useState(issue.description || "");

  const handleSave = () => {
    db.transact(
      db.tx.issues[issue.id].update({
        description,
        updatedAt: Date.now(),
      })
    );
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Description</h2>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Edit
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-3">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded p-3 text-sm text-gray-900 focus:outline-none focus:border-blue-500 min-h-40"
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
            >
              Save
            </button>
            <button
              onClick={() => {
                setDescription(issue.description || "");
                setIsEditing(false);
              }}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="text-gray-700 whitespace-pre-wrap">
          {issue.description || (
            <span className="text-gray-400 italic">No description</span>
          )}
        </div>
      )}
    </div>
  );
}

function IssueSidebar({ issue }: { issue: Issue }) {
  const priority =
    PRIORITY_OPTIONS.find((p) => p.value === issue.priority) ||
    PRIORITY_OPTIONS[0];
  const status =
    STATUS_OPTIONS.find((s) => s.value === issue.status) || STATUS_OPTIONS[0];

  const updateIssue = (updates: any) => {
    db.transact(
      db.tx.issues[issue.id].update({
        ...updates,
        updatedAt: Date.now(),
      })
    );
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
      <div>
        <label className="text-xs font-semibold text-gray-600 uppercase block mb-2">
          Status
        </label>
        <select
          value={issue.status}
          onChange={(e) => updateIssue({ status: e.target.value })}
          className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-600 uppercase block mb-2">
          Priority
        </label>
        <select
          value={issue.priority}
          onChange={(e) => updateIssue({ priority: Number(e.target.value) })}
          className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-blue-500"
        >
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.icon} {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-600 uppercase block mb-2">
          Assignee
        </label>
        <div className="text-sm text-gray-700">
          {issue.assignee ? (
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-700">
                {issue.assignee.email?.[0].toUpperCase()}
              </div>
              <span>{issue.assignee.email?.split("@")[0]}</span>
            </div>
          ) : (
            <span className="text-gray-400">Unassigned</span>
          )}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-600 uppercase block mb-2">
          Project
        </label>
        <div className="text-sm text-gray-700">
          {issue.project ? (
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: issue.project.color }}
              />
              <span>{issue.project.name}</span>
            </div>
          ) : (
            <span className="text-gray-400">No project</span>
          )}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-600 uppercase block mb-2">
          Created
        </label>
        <div className="text-sm text-gray-700">
          {new Date(issue.createdAt).toLocaleDateString()}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-gray-600 uppercase block mb-2">
          Updated
        </label>
        <div className="text-sm text-gray-700">
          {new Date(issue.updatedAt).toLocaleDateString()}
        </div>
      </div>
    </div>
  );
}

function Comments({ issue, user }: { issue: Issue; user: any }) {
  const [commentText, setCommentText] = useState("");

  const addComment = () => {
    if (!commentText.trim()) return;

    db.transact(
      db.tx.comments[id()]
        .update({
          text: commentText,
          createdAt: Date.now(),
        })
        .link({ issue: issue.id, author: user?.id })
    );

    setCommentText("");
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Comments</h2>

      <div className="space-y-4 mb-6">
        {issue.comments && issue.comments.length > 0 ? (
          issue.comments.map((comment) => (
            <div
              key={comment.id}
              className="border-b border-gray-200 pb-4 last:border-0"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-700 flex-shrink-0">
                  {comment.author?.email?.[0].toUpperCase() || "?"}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">
                      {comment.author?.email?.split("@")[0] || "Unknown"}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">
                    {comment.text}
                  </p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-400 italic">No comments yet</p>
        )}
      </div>

      <div className="space-y-3">
        <textarea
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          className="w-full bg-gray-50 border border-gray-200 rounded p-3 text-sm text-gray-900 focus:outline-none focus:border-blue-500 min-h-24"
        />
        <button
          onClick={addComment}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
        >
          Add Comment
        </button>
      </div>
    </div>
  );
}
