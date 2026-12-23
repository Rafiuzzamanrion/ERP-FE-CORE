import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** The first letters of the first and the last word. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words.at(-1)] : words;
  // Spreading keeps letters whole that take more than one code unit.
  return picked
    .map((word) => [...(word ?? "")][0] ?? "")
    .join("")
    .toUpperCase();
}

interface PictureAvatarProps {
  name: string;
  imageUrl: string | null;
  className?: string;
}

/** One large picture, or the initials while there is none. */
export function PictureAvatar({
  name,
  imageUrl,
  className,
}: PictureAvatarProps) {
  return (
    <Avatar className={cn("size-20", className)}>
      {imageUrl ? <AvatarImage src={imageUrl} alt="" /> : null}
      <AvatarFallback
        className="bg-accent text-2xl font-medium text-accent-foreground"
        aria-hidden
      >
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
}

interface AvatarWithNameProps {
  name: string;
  detail?: string;
  imageUrl?: string;
  className?: string;
}

export function AvatarWithName({
  name,
  detail,
  imageUrl,
  className,
}: AvatarWithNameProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <Avatar>
        {imageUrl ? <AvatarImage src={imageUrl} alt="" /> : null}
        <AvatarFallback
          className="bg-accent text-xs font-medium text-accent-foreground"
          aria-hidden
        >
          {initialsOf(name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 text-start leading-tight">
        <p className="truncate text-sm font-medium">{name}</p>
        {detail ? (
          <p className="truncate text-xs text-muted-foreground">{detail}</p>
        ) : null}
      </div>
    </div>
  );
}
