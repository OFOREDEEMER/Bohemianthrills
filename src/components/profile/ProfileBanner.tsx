type Props = { bannerUrl: string | null };

export function ProfileBanner({ bannerUrl }: Props) {
  return (
    <div className="aspect-[2.5/1] w-full max-h-[280px] bg-[var(--color-surface-raised)] md:aspect-[3/1]">
      {bannerUrl ? (
        <img
          src={bannerUrl}
          alt="Profile banner"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-[var(--color-surface-raised)] to-[var(--color-surface-overlay)]" />
      )}
    </div>
  );
}
