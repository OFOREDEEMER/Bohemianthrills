import { createId } from "@paralleldrive/cuid2";
import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const contentModeEnum = pgEnum("content_mode", [
  "HUMAN",
  "CO_CREATION",
  "AI",
]);
export const visibilityEnum = pgEnum("visibility", [
  "PUBLIC",
  "INTIMATE",
  "RITUAL",
]);
export const interactionTypeEnum = pgEnum("interaction_type", [
  "RESONATE",
  "AMPLIFY",
  "ANCHOR",
]);
export const frequencyPreferenceEnum = pgEnum("frequency_preference", [
  "all",
  "highlights",
  "occasional",
]);
export const postStatusEnum = pgEnum("post_status", [
  "published",
  "draft",
  "scheduled",
  "deleted",
  "archived",
]);
export const attunementModeEnum = pgEnum("attunement_mode", [
  "open",
  "approval",
  "closed",
]);
export const ledgerVisibilityEnum = pgEnum("ledger_visibility", [
  "public",
  "attunement_only",
  "private",
]);
export const mediaTypeEnum = pgEnum("media_type", [
  "none",
  "image",
  "video",
  "audio",
]);
export const coherenceBandEnum = pgEnum("coherence_band", [
  "unscored",
  "latent",
  "current",
  "kindled",
  "beacon",
  "luminant",
]);

// ─── Monetization (Phase 11) — subscription_plans referenced by users.plan_id ─

export const subscriptionPlans = pgTable("subscription_plans", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  priceMonthlyCents: integer("price_monthly_cents"),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  /** Null = unlimited */
  dailyPostLimit: integer("daily_post_limit"),
  dailyAiUnitsLimit: integer("daily_ai_units_limit"),
  monthlyCreditGrant: integer("monthly_credit_grant").default(0).notNull(),
  features: jsonb("features").$type<Record<string, boolean>>().default({}),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  stripeProductId: text("stripe_product_id"),
  /** Recurring Stripe Price ID (Checkout subscription) */
  stripePriceId: text("stripe_price_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  username: varchar("username", { length: 30 }).notNull().unique(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  bannerUrl: text("banner_url"),
  email: text("email").notNull().unique(),
  hashedPassword: text("hashed_password").notNull(),

  // Creator identity
  creatorType: varchar("creator_type", { length: 60 }),
  creatorTypes: jsonb("creator_types").$type<string[]>().default([]),
  socialLinks: jsonb("social_links").$type<SocialLink[]>().default([]),
  /** Default / fallback plan when no active user_subscriptions row */
  planId: text("plan_id").references(() => subscriptionPlans.id, {
    onDelete: "set null",
  }),
  stripeCustomerId: text("stripe_customer_id").unique(),

  // Content protection
  contentProtectionEnabled: boolean("content_protection_enabled")
    .default(true)
    .notNull(),
  fospaAttributionName: text("fospa_attribution_name"),

  // Privacy controls
  attunementMode: attunementModeEnum("attunement_mode").default("open").notNull(),
  isPublic: boolean("is_public").default(true).notNull(),
  scoreVisible: boolean("score_visible").default(true).notNull(),
  ledgerVisible: ledgerVisibilityEnum("ledger_visible").default("public").notNull(),
  followingListVisible: boolean("following_list_visible").default(false).notNull(),
  followerListVisible: boolean("follower_list_visible").default(false).notNull(),

  // Denormalized counts
  followerCount: integer("follower_count").default(0).notNull(),
  followingCount: integer("following_count").default(0).notNull(),
  postCount: integer("post_count").default(0).notNull(),

  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  lastActiveAt: timestamp("last_active_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export type SocialLink = {
  platform:
    | "instagram"
    | "tiktok"
    | "youtube"
    | "x"
    | "twitch"
    | "patreon"
    | "substack"
    | "linkedin"
    | "website"
    | "other";
  url: string;
  displayLabel?: string;
  verified: boolean;
};

// ─── Sessions ─────────────────────────────────────────────────────────────────

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
});

// ─── Posts ────────────────────────────────────────────────────────────────────

export const posts = pgTable("posts", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  contentMode: contentModeEnum("content_mode").notNull().default("HUMAN"),
  visibility: visibilityEnum("visibility").notNull().default("PUBLIC"),
  status: postStatusEnum("status").notNull().default("published"),
  mediaKeys: jsonb("media_keys").$type<string[]>().default([]),
  mediaType: mediaTypeEnum("media_type").default("none").notNull(),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true, mode: "date" }),
  deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),

  // IP protection
  contentHash: varchar("content_hash", { length: 64 }),
  isIpProtected: boolean("is_ip_protected").default(false).notNull(),
  fospaAttributionName: text("fospa_attribution_name"),

  // Version tracking
  currentVersionId: text("current_version_id"),

  // Light integration
  lightSessionId: text("light_session_id"),

  // Interaction counts (denormalized)
  resonanceCount: integer("resonance_count").notNull().default(0),
  amplifyCount: integer("amplify_count").notNull().default(0),
  anchorCount: integer("anchor_count").notNull().default(0),
  reach: integer("reach").default(0).notNull(),

  publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Interactions ─────────────────────────────────────────────────────────────

export const interactions = pgTable(
  "interactions",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    type: interactionTypeEnum("type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.userId, t.postId, t.type] }),
  })
);

// ─── Attunements ──────────────────────────────────────────────────────────────

export const attunements = pgTable(
  "attunements",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    frequencyPreference: frequencyPreferenceEnum("frequency_preference")
      .notNull()
      .default("all"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.followerId, t.creatorId] }),
  })
);

// ─── Drafts ───────────────────────────────────────────────────────────────────

export const drafts = pgTable("drafts", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  content: text("content"),
  contentMode: contentModeEnum("content_mode").default("HUMAN"),
  visibility: visibilityEnum("visibility").default("PUBLIC"),
  title: varchar("title", { length: 200 }),
  isPinned: boolean("is_pinned").default(false),
  mediaKeys: jsonb("media_keys").$type<string[]>().default([]),
  scheduledFor: timestamp("scheduled_for", { withTimezone: true, mode: "date" }),
  lightSessionId: text("light_session_id"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Post Versions ────────────────────────────────────────────────────────────

export const postVersions = pgTable("post_versions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  postId: text("post_id")
    .notNull()
    .references(() => posts.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  versionNumber: integer("version_number").notNull(),
  editedAt: timestamp("edited_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Coherence Scores ─────────────────────────────────────────────────────────

export const coherenceScores = pgTable("coherence_scores", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  score: numeric("score", { precision: 5, scale: 2 }).notNull().default("30.00"),
  band: coherenceBandEnum("band").notNull().default("unscored"),
  dimContentCoherence: numeric("dim_content_coherence", { precision: 5, scale: 2 }),
  dimClarity: numeric("dim_clarity", { precision: 5, scale: 2 }),
  dimInnovation: numeric("dim_innovation", { precision: 5, scale: 2 }),
  dimCreativeConsistency: numeric("dim_creative_consistency", { precision: 5, scale: 2 }),
  dimCoCreativeBalance: numeric("dim_co_creative_balance", { precision: 5, scale: 2 }),
  dimCommunityConduct: numeric("dim_community_conduct", { precision: 5, scale: 2 }),
  dimCommerceIntegrity: numeric("dim_commerce_integrity", { precision: 5, scale: 2 }),
  dimDepthOfSignal: numeric("dim_depth_of_signal", { precision: 5, scale: 2 }),
  dimOriginality: numeric("dim_originality", { precision: 5, scale: 2 }),
  dimRepairIndex: numeric("dim_repair_index", { precision: 5, scale: 2 }),
  dimPresenceConsistency: numeric("dim_presence_consistency", { precision: 5, scale: 2 }),
  dimCrossPlatformAlignment: numeric("dim_cross_platform_alignment", { precision: 5, scale: 2 }),
  calculatedAt: timestamp("calculated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Coherence Events ─────────────────────────────────────────────────────────

export const coherenceEvents = pgTable("coherence_events", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  dimension: text("dimension"),
  scoreDelta: numeric("score_delta", { precision: 5, scale: 2 }),
  scoreAfter: numeric("score_after", { precision: 5, scale: 2 }).notNull(),
  bandBefore: text("band_before"),
  bandAfter: text("band_after"),
  referenceId: text("reference_id"),
  referenceType: text("reference_type"),
  metadata: jsonb("metadata"),
  occurredAt: timestamp("occurred_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Soul Ledger ──────────────────────────────────────────────────────────────

export const soulLedger = pgTable("soul_ledger", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  stampType: text("stamp_type", {
    enum: [
      "content_published",
      "integrity_milestone",
      "platform_milestone",
      "authorship_verified",
      "band_crossed",
      "repair_acknowledged",
      "account_created",
    ],
  }).notNull(),
  label: text("label").notNull(),
  description: text("description").notNull(),
  contentHash: varchar("content_hash", { length: 64 }),
  referenceId: text("reference_id"),
  referenceType: text("reference_type"),
  isMilestone: boolean("is_milestone").default(false).notNull(),
  milestoneLabel: text("milestone_label"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  // IMMUTABLE — no updates, no deletes, ever
});

// ─── Ritual Circles ───────────────────────────────────────────────────────────

export const ritualCircles = pgTable("ritual_circles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  creatorId: text("creator_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).default("Ritual Circle"),
  description: text("description"),
  memberCount: integer("member_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const ritualCircleMembers = pgTable(
  "ritual_circle_members",
  {
    circleId: text("circle_id")
      .notNull()
      .references(() => ritualCircles.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.circleId, t.memberId] }),
  })
);

// ─── Blocks ───────────────────────────────────────────────────────────────────

export const blocks = pgTable(
  "blocks",
  {
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.blockerId, t.blockedId] }),
  })
);

// ─── Notifications ────────────────────────────────────────────────────────────

export const notifications = pgTable("notifications", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  priority: text("priority", { enum: ["high", "standard"] })
    .notNull()
    .default("standard"),
  actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
  referenceId: text("reference_id"),
  referenceType: text("reference_type"),
  body: text("body").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  isBatched: boolean("is_batched").default(false).notNull(),
  batchCount: integer("batch_count").default(1).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }),
});

// ─── Notification Preferences ─────────────────────────────────────────────────

export const notificationPreferences = pgTable("notification_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  emailEnabled: boolean("email_enabled").default(false).notNull(),
  emailFrequency: text("email_frequency", {
    enum: ["instant", "daily", "weekly"],
  }).default("weekly"),
  pushEnabled: boolean("push_enabled").default(false).notNull(),
  typeOverrides: jsonb("type_overrides").default({}),
  autoDigestThreshold: integer("auto_digest_threshold").default(50),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

// ─── Connected Platforms ──────────────────────────────────────────────────────

export const connectedPlatforms = pgTable(
  "connected_platforms",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform", {
      enum: [
        "instagram",
        "tiktok",
        "youtube",
        "x",
        "twitch",
        "patreon",
        "substack",
        "linkedin",
      ],
    }).notNull(),
    platformHandle: text("platform_handle"),
    isVerified: boolean("is_verified").default(false).notNull(),
    signalImported: boolean("signal_imported").default(false).notNull(),
    connectedAt: timestamp("connected_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    uniq: unique().on(t.userId, t.platform),
  })
);

// ─── Creator Workspaces ───────────────────────────────────────────────────────

export const creatorWorkspaces = pgTable("creator_workspaces", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  creatorType: text("creator_type").notNull(),
  isPrimary: boolean("is_primary").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const userSubscriptions = pgTable("user_subscriptions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  planId: text("plan_id")
    .notNull()
    .references(() => subscriptionPlans.id, { onDelete: "restrict" }),
  status: varchar("status", { length: 32 }).notNull().default("active"),
  currentPeriodStart: timestamp("current_period_start", {
    withTimezone: true,
    mode: "date",
  }),
  currentPeriodEnd: timestamp("current_period_end", {
    withTimezone: true,
    mode: "date",
  }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  stripePriceId: text("stripe_price_id"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const creditPacks = pgTable("credit_packs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  credits: integer("credits").notNull(),
  priceCents: integer("price_cents").notNull(),
  currency: varchar("currency", { length: 3 }).default("USD").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  /** One-time Stripe Price ID (Checkout payment) */
  stripePriceId: text("stripe_price_id").unique(),
});

export const stripeEvents = pgTable("stripe_events", {
  id: text("id").primaryKey(),
  type: varchar("type", { length: 120 }).notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const userCredits = pgTable("user_credits", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  balance: integer("balance").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
});

export const dailyUsage = pgTable(
  "daily_usage",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    usageDate: date("usage_date", { mode: "date" }).notNull(),
    metric: varchar("metric", { length: 64 }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => ({
    uniqUserDayMetric: unique().on(t.userId, t.usageDate, t.metric),
  })
);

// ─── Attunement Requests ──────────────────────────────────────────────────────

export const attunementRequests = pgTable(
  "attunement_requests",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    requesterId: text("requester_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "approved", "declined"] })
      .default("pending")
      .notNull(),
    message: text("message"),
    requestedAt: timestamp("requested_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
  },
  (t) => ({
    uniq: unique().on(t.requesterId, t.creatorId),
  })
);

// ─── TypeScript Exports ───────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Draft = typeof drafts.$inferSelect;
export type CoherenceScore = typeof coherenceScores.$inferSelect;
export type SoulLedgerStamp = typeof soulLedger.$inferSelect;
export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type CreditPack = typeof creditPacks.$inferSelect;
export type UserCredit = typeof userCredits.$inferSelect;
export type DailyUsage = typeof dailyUsage.$inferSelect;
export type StripeEventRow = typeof stripeEvents.$inferSelect;
