import { DrizzlePostgreSQLAdapter } from "@lucia-auth/adapter-drizzle";
import { Lucia } from "lucia";
import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";

const adapter = new DrizzlePostgreSQLAdapter(db, sessions, users);

export const lucia = new Lucia(adapter, {
  sessionCookie: {
    attributes: {
      secure: process.env.NODE_ENV === "production",
    },
  },
  getUserAttributes: (attributes) => ({
    username: attributes.username,
    displayName: attributes.displayName,
    email: attributes.email,
    avatarUrl: attributes.avatarUrl,
    bio: attributes.bio,
    workspaceMode: attributes.workspaceMode,
  }),
});

declare module "lucia" {
  interface Register {
    Lucia: typeof lucia;
    DatabaseUserAttributes: {
      username: string;
      displayName: string;
      email: string;
      avatarUrl: string | null;
      bio: string | null;
      hashedPassword: string;
      workspaceMode: "signal" | "studio";
    };
  }
}
