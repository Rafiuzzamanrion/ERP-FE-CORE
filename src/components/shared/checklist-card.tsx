"use client";

import { cva } from "class-variance-authority";
import { useTranslations } from "next-intl";
import type { IconType } from "react-icons";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import type { StatusTone } from "./status-badge";

const tile = cva(
  "flex size-8 shrink-0 items-center justify-center rounded-md",
  {
    variants: {
      tone: {
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        info: "bg-info-soft text-info",
        destructive: "bg-destructive-soft text-destructive",
        neutral: "bg-muted text-muted-foreground",
      } satisfies Record<StatusTone, string>,
    },
  }
);

export interface ChecklistItem {
  id: string;
  title: string;
  detail?: string;
  icon: IconType;
  tone: StatusTone;
  isDone: boolean;
}

interface ChecklistCardProps {
  title: string;
  description?: string;
  items: ChecklistItem[];
  onToggle: (id: string, isDone: boolean) => void;
  /** Opens what the row is about. Without it the rows have no link. */
  onOpen?: (id: string) => void;
  className?: string;
}

/** Things that somebody has to sign off, one by one. */
export function ChecklistCard({
  title,
  description,
  items,
  onToggle,
  onOpen,
  className,
}: ChecklistCardProps) {
  const t = useTranslations("checklist");
  const done = items.filter((item) => item.isDone).length;
  const progress = t("progress", { done, total: items.length });
  return (
    <Card className={cn("gap-3 pb-0", className)}>
      <CardHeader>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description ? (
          <CardDescription className="text-[13px]">
            {description}
          </CardDescription>
        ) : null}
        <CardAction className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <span role="status">{progress}</span>
          <Progress
            className="w-16"
            value={items.length ? (done / items.length) * 100 : 0}
            aria-label={title}
          />
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        <ul>
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 border-t px-5 py-3"
            >
              <Checkbox
                aria-label={item.title}
                checked={item.isDone}
                onCheckedChange={(checked) =>
                  onToggle(item.id, checked === true)
                }
              />
              <span className={tile({ tone: item.tone })} aria-hidden>
                <item.icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block font-semibold",
                    item.isDone && "text-muted-foreground line-through"
                  )}
                >
                  {item.title}
                </span>
                {item.detail ? (
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {item.detail}
                  </span>
                ) : null}
              </span>
              {onOpen ? (
                <Button
                  variant="link"
                  className="h-6 px-0 text-xs font-semibold"
                  aria-label={`${t(item.isDone ? "done" : "review")}: ${item.title}`}
                  onClick={() => onOpen(item.id)}
                >
                  {t(item.isDone ? "done" : "review")}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
