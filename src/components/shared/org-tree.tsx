"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";
import { LuChevronRight, LuSearchX } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AvatarWithName } from "./avatar-with-name";
import { EmptyState } from "./empty-state";
import { IconButton } from "./icon-button";
import { SearchInput } from "./search-input";

export interface OrgTreeNode {
  id: string;
  /** Null, or somebody who is not in the list, puts it at the top. */
  parentId: string | null;
  name: string;
  detail?: string;
  imageUrl?: string | null;
  /** Found by the search as well, without being shown. */
  keywords?: string;
}

interface OrgTreeProps<TNode extends OrgTreeNode> {
  /** Names the tree for screen readers. */
  label: string;
  nodes: TNode[];
  searchLabel?: string;
  /** What a node looks like. Without it: picture, name and detail. */
  renderNode?: (node: TNode) => ReactNode;
  /** At the end of a row, such as a RowMenu. */
  renderActions?: (node: TNode) => ReactNode;
  /** Next to the search. */
  toolbar?: ReactNode;
  className?: string;
}

const ROOT = "";

/** The nodes below each one. A node in a loop has no top, so it becomes one. */
function childrenOf<TNode extends OrgTreeNode>(nodes: TNode[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const children = new Map<string, TNode[]>();
  for (const node of nodes) {
    let above = node.parentId ? byId.get(node.parentId) : undefined;
    const seen = new Set([node.id]);
    while (above && !seen.has(above.id)) {
      seen.add(above.id);
      above = above.parentId ? byId.get(above.parentId) : undefined;
    }
    const isLoop = above !== undefined;
    const parent =
      !isLoop && node.parentId && byId.has(node.parentId)
        ? node.parentId
        : ROOT;
    children.set(parent, [...(children.get(parent) ?? []), node]);
  }
  return children;
}

/** The matches, and everybody above them. Null when there is no search. */
function found(nodes: OrgTreeNode[], search: string): Set<string> | null {
  const text = search.trim().toLowerCase();
  if (!text) return null;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const shown = new Set<string>();
  for (const node of nodes) {
    const words = `${node.name} ${node.detail ?? ""} ${node.keywords ?? ""}`;
    if (!words.toLowerCase().includes(text)) continue;
    let next: OrgTreeNode | undefined = node;
    while (next && !shown.has(next.id)) {
      shown.add(next.id);
      next = next.parentId ? byId.get(next.parentId) : undefined;
    }
  }
  return shown;
}

/** Who or what is below whom. Read-only: there is no dragging. */
export function OrgTree<TNode extends OrgTreeNode>({
  label,
  nodes,
  searchLabel,
  renderNode,
  renderActions,
  toolbar,
  className,
}: OrgTreeProps<TNode>) {
  const t = useTranslations("tree");
  const [search, setSearch] = useState("");
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const children = useMemo(() => childrenOf(nodes), [nodes]);
  const shown = useMemo(() => found(nodes, search), [nodes, search]);
  const parents = nodes.filter((node) => children.has(node.id));

  const toggle = (id: string) =>
    setClosed((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const branch = (parent: string, depth: number): ReactNode => {
    const rows = (children.get(parent) ?? []).filter(
      (node) => !shown || shown.has(node.id)
    );
    if (rows.length === 0) return null;
    return (
      <ul
        aria-label={depth === 0 ? label : undefined}
        className={cn(depth > 0 && "ms-4 border-s ps-2 sm:ps-4")}
      >
        {rows.map((node) => {
          const hasChildren = (children.get(node.id) ?? []).some(
            (child) => !shown || shown.has(child.id)
          );
          // A search opens everything that leads to a match.
          const isOpen = shown !== null || !closed.has(node.id);
          return (
            <li key={node.id}>
              <div className="flex min-h-13 items-center gap-1 rounded-md px-1 hover:bg-accent">
                {hasChildren ? (
                  <IconButton
                    label={t(isOpen ? "close" : "open", { name: node.name })}
                    size="icon-sm"
                    aria-expanded={isOpen}
                    disabled={shown !== null}
                    onClick={() => toggle(node.id)}
                  >
                    <LuChevronRight
                      className={cn(
                        "transition-transform",
                        isOpen && "rotate-90"
                      )}
                    />
                  </IconButton>
                ) : (
                  <span className="size-8 shrink-0" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  {renderNode?.(node) ?? (
                    <AvatarWithName
                      name={node.name}
                      detail={node.detail}
                      imageUrl={node.imageUrl ?? undefined}
                    />
                  )}
                </div>
                {renderActions?.(node)}
              </div>
              {hasChildren && isOpen ? branch(node.id, depth + 1) : null}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onSearch={setSearch}
          label={searchLabel}
          className="w-full sm:w-64"
        />
        {toolbar}
        <div className="ms-auto flex gap-1">
          <Button variant="ghost" onClick={() => setClosed(new Set())}>
            {t("openAll")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setClosed(new Set(parents.map(({ id }) => id)))}
          >
            {t("closeAll")}
          </Button>
        </div>
      </div>
      <div className="rounded-xl border bg-card p-3 shadow-card">
        {branch(ROOT, 0) ?? (
          <EmptyState
            className="border-none"
            icon={shown ? LuSearchX : undefined}
            title={t(shown ? "noMatches" : "empty")}
          />
        )}
      </div>
    </div>
  );
}
