export enum FileNodeType {
  FILE = "FILE",
  DIRECTORY = "DIRECTORY",
}

export interface FileNode {
  name: string;
  path: string;
  type: FileNodeType;
  children?: FileNode[];
}

export interface IDESession {
  id: string;
  projectId: string;
  userId: string;
  startedAt: string;
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  duration: number;
}
