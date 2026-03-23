/**
 * VAULT — BT.xyz longitudinal creator workspace.
 *
 * VAULT is BT.xyz's name for the longitudinal workspace layer.
 * It's where creators build over time: projects, growth patterns,
 * the long view of their body of work. Protected. Sovereign. Theirs.
 *
 * Internal ecosystem name: CENTRA (ELL). BT.xyz owns VAULT as its IP.
 * Phase 2 feature — types preserved here for when the surface is built.
 */

export enum ProjectStatus {
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  COMPLETED = "COMPLETED",
  ARCHIVED = "ARCHIVED",
}

export enum TaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
}

export interface VaultProject {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VaultTask {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: number;
  dueDate: string | null;
}

export interface LearningTrack {
  id: string;
  userId: string;
  title: string;
  source: string;
  items: unknown[];
  generatedAt: string;
}
