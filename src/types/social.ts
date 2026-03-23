/**
 * BT.xyz canonical social types.
 * Aligned to DB schema (Drizzle/SQLite) — contentMode, visibility, interactions.
 * Replaced: PostType, engagementScore, isFollowed (old pre-spec types).
 */

// How a post was created
export enum ContentMode {
  HUMAN = "HUMAN",
  CO_CREATION = "CO_CREATION",
  AI = "AI",
}

// Who can see a post
export enum PostVisibility {
  PUBLIC = "PUBLIC",
  INTIMATE = "INTIMATE",
  RITUAL = "RITUAL",
}

// The three post-level interactions (Attune is creator-level — see Attunement)
export enum InteractionType {
  RESONATE = "RESONATE",
  AMPLIFY = "AMPLIFY",
  ANCHOR = "ANCHOR",
}

// How often an attuned viewer wants to see a creator's signals
export enum AttunementFrequency {
  ALL = "all",
  HIGHLIGHTS = "highlights",
  OCCASIONAL = "occasional",
}

export interface Post {
  id: string;
  authorId: string;
  content: string;                  // Tiptap HTML output — sanitize before render
  contentMode: ContentMode;
  visibility: PostVisibility;
  resonanceCount: number;
  amplifyCount: number;
  anchorCount: number;
  publishedAt: string;
  createdAt: string;
}

export interface CreatorProfile {
  id: string;
  username: string;                 // @handle — immutable after creation
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  attunedCount: number;             // number of people attuned to this creator
  attuningCount: number;            // number of creators this person is attuned to
  createdAt: string;
}

// A post as it appears in the feed — with author and viewer state
export interface FeedPost {
  post: Post;
  author: CreatorProfile;
  isAttuned: boolean;               // is the current viewer attuned to this creator?
  isResonated: boolean;
  isAmplified: boolean;
  isAnchored: boolean;
}

// An attunement relationship between viewer and creator
export interface Attunement {
  followerId: string;
  creatorId: string;
  frequencyPreference: AttunementFrequency;
  createdAt: string;
}
