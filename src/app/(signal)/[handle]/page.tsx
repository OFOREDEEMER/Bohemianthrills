import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { isAttuned } from "@/lib/feed-queries";
import {
  getProfileData,
  getPublicPostsForAuthor,
} from "@/lib/profile-queries";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileTabs } from "@/components/profile/ProfileTabs";

interface Props {
  params: { handle: string };
}

export default async function ProfilePage({ params }: Props) {
  const { user: viewer, session } = await getSession();
  const viewerId = viewer && session ? viewer.id : null;

  const data = await getProfileData(params.handle, viewerId);
  if (!data) notFound();

  const { user, isOwner, scoreBand, ledgerEntries, canSeeLedger } = data;

  const attuned =
    viewerId && !isOwner ? await isAttuned(viewerId, user.id) : false;

  const publicPosts = await getPublicPostsForAuthor(user.id);

  return (
    <div className="min-w-0">
      <ProfileBanner bannerUrl={user.bannerUrl} />

      <div className="mx-auto max-w-3xl px-4">
        <ProfileHeader
          user={user}
          isOwner={isOwner}
          scoreBand={scoreBand}
          attuned={attuned}
          viewerId={viewerId}
        />

        <ProfileTabs
          userId={user.id}
          posts={publicPosts}
          ledgerEntries={ledgerEntries}
          canSeeLedger={canSeeLedger}
          isOwner={isOwner}
        />
      </div>
    </div>
  );
}
