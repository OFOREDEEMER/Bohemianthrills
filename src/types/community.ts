export enum MemberRole {
  MEMBER = "MEMBER",
  MODERATOR = "MODERATOR",
  ADMIN = "ADMIN",
}

export interface Community {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  memberCount: number;
  isPrivate: boolean;
  createdAt: string;
}

export interface CommunityMember {
  userId: string;
  communityId: string;
  role: MemberRole;
  joinedAt: string;
}

export interface Room {
  id: string;
  communityId: string;
  name: string;
  isLive: boolean;
  participantCount: number;
}

export interface Resource {
  id: string;
  communityId: string;
  title: string;
  url: string;
  description: string | null;
  addedBy: string;
}
