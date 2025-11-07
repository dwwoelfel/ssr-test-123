// Docs: https://www.instantdb.com/docs/modeling-data

import { i } from "@instantdb/react";

const _schema = i.schema({
  entities: {
    $files: i.entity({
      path: i.string().unique().indexed(),
      url: i.string(),
    }),
    $users: i.entity({
      email: i.string().unique().indexed().optional(),
      imageURL: i.string().optional(),
      name: i.string().optional(),
    }),
    issues: i.entity({
      title: i.string().indexed(),
      description: i.string().optional(),
      status: i.string().indexed(), // backlog, todo, in_progress, done, cancelled
      priority: i.number().indexed(), // 0=none, 1=low, 2=medium, 3=high, 4=urgent
      identifier: i.string().unique().indexed(), // e.g., "ENG-123"
      createdAt: i.number().indexed(),
      updatedAt: i.number().indexed(),
      dueDate: i.number().indexed().optional(),
    }),
    projects: i.entity({
      name: i.string().indexed(),
      key: i.string().unique().indexed(), // e.g., "ENG"
      description: i.string().optional(),
      color: i.string(),
      createdAt: i.number().indexed(),
    }),
    teams: i.entity({
      name: i.string().indexed(),
      key: i.string().unique().indexed(),
      description: i.string().optional(),
      createdAt: i.number().indexed(),
    }),
    labels: i.entity({
      name: i.string().indexed(),
      color: i.string(),
      createdAt: i.number().indexed(),
    }),
    comments: i.entity({
      text: i.string(),
      createdAt: i.number().indexed(),
    }),
    cycles: i.entity({
      name: i.string().indexed(),
      startDate: i.number().indexed(),
      endDate: i.number().indexed(),
      createdAt: i.number().indexed(),
    }),
  },
  links: {
    issueProject: {
      forward: { on: "issues", has: "one", label: "project" },
      reverse: { on: "projects", has: "many", label: "issues" },
    },
    issueAssignee: {
      forward: { on: "issues", has: "one", label: "assignee" },
      reverse: { on: "$users", has: "many", label: "assignedIssues" },
    },
    issueCreator: {
      forward: { on: "issues", has: "one", label: "creator" },
      reverse: { on: "$users", has: "many", label: "createdIssues" },
    },
    issueLabels: {
      forward: { on: "issues", has: "many", label: "labels" },
      reverse: { on: "labels", has: "many", label: "issues" },
    },
    issueComments: {
      forward: { on: "comments", has: "one", label: "issue" },
      reverse: { on: "issues", has: "many", label: "comments" },
    },
    commentAuthor: {
      forward: { on: "comments", has: "one", label: "author" },
      reverse: { on: "$users", has: "many", label: "comments" },
    },
    issueCycle: {
      forward: { on: "issues", has: "one", label: "cycle" },
      reverse: { on: "cycles", has: "many", label: "issues" },
    },
    projectTeam: {
      forward: { on: "projects", has: "one", label: "team" },
      reverse: { on: "teams", has: "many", label: "projects" },
    },
    teamMembers: {
      forward: { on: "teams", has: "many", label: "members" },
      reverse: { on: "$users", has: "many", label: "teams" },
    },
  },
  rooms: {
    main: {
      presence: i.entity({}),
    },
  },
});

// This helps Typescript display nicer intellisense
type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
