import { cva, type VariantProps } from "class-variance-authority";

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
        className="bg-brand-soft text-2xl font-semibold text-brand-soft-foreground"
        aria-hidden
      >
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
}

const initials = cva("text-[11px] font-semibold", {
  variants: {
    variant: {
      default: "bg-muted text-foreground",
      self: "bg-brand text-brand-foreground",
    },
  },
  defaultVariants: { variant: "default" },
});

interface AvatarWithNameProps extends VariantProps<typeof initials> {
  name: string;
  /** A second line, such as an email address or a team. */
  detail?: string;
  imageUrl?: string;
  className?: string;
}

/** The variant "self" is for the person who is signed in. */
export function AvatarWithName({
  name,
  detail,
  imageUrl,
  variant,
  className,
}: AvatarWithNameProps) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <Avatar>
        {imageUrl ? <AvatarImage src={imageUrl} alt="" /> : null}
        <AvatarFallback className={initials({ variant })} aria-hidden>
          {initialsOf(name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 text-start leading-tight group-data-[collapsible=icon]:sr-only">
        <span className="block truncate text-[13px] font-semibold">{name}</span>
        {detail ? (
          <span className="block truncate text-xs font-normal text-muted-foreground">
            {detail}
          </span>
        ) : null}
      </span>
    </span>
  );
}
