import type { FeedPostMock } from "@/types/feed";
import { ContentMode } from "@/types/social";

export const MOCK_FEED_POSTS: FeedPostMock[] = [
  {
    id: "1",
    authorId: "mock-author-jordan",
    authorName: "Jordan Rivers",
    handle: "jordan_rivers",
    avatarUrl: null,
    contentMode: ContentMode.HUMAN,
    integrityBand: "resonant",
    body: "Signal integrity isn’t moderation theatre — it’s structural design. We built this feed so you choose who you attune to, not an opaque ranker.",
    postType: "SHORT_FORM",
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    resonateCount: 42,
    amplifyCount: 3,
    anchorCount: 12,
  },
  {
    id: "2",
    authorId: "mock-author-studio-north",
    authorName: "Studio North",
    handle: "studio_north",
    avatarUrl: null,
    contentMode: ContentMode.CO_CREATION,
    integrityBand: "coherent",
    body: "Long-form draft: we’re documenting how Co-Creation mode stamps collaboration without pretending a human wrote every word. ".repeat(
      4
    ),
    postType: "LONG_FORM",
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
    resonateCount: 0,
    amplifyCount: 0,
    anchorCount: 4,
  },
  {
    id: "3",
    authorId: "mock-author-mira",
    authorName: "Mira Chen",
    handle: "mira_chen",
    avatarUrl: null,
    contentMode: ContentMode.AI,
    integrityBand: "sovereign",
    body: "AI-assisted breakdown of today’s integrity signals — full transparency on the stack in the expanded view.",
    postType: "SHORT_FORM",
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    resonateCount: 128,
    amplifyCount: 15,
    anchorCount: 56,
  },
];
