import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test/render";

import { AvatarWithName, initialsOf } from "../avatar-with-name";
import { Code } from "../code";
import { CopyButton } from "../copy-button";
import { DateTime, ViewerTimezoneProvider } from "../date-time";
import { EmptyState } from "../empty-state";
import { ErrorBoundary } from "../error-boundary";
import { ErrorState } from "../error-state";
import { IconButton } from "../icon-button";
import { LoadingButton } from "../loading-button";
import { LoadingSkeleton } from "../loading-skeleton";
import { Money } from "../money";
import { FadeIn } from "../motion/fade-in";
import { PageHeader } from "../page-header";
import { SectionHeader } from "../section-header";
import { StatusBadge } from "../status-badge";
import { TableFrame } from "../table-frame";

describe("headers", () => {
  it("PageHeader has the only h1, a description and actions", () => {
    renderWithProviders(
      <PageHeader title="Users" description="People" actions={<i>act</i>} />
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Users"
    );
    expect(screen.getByText("People")).toBeInTheDocument();
    expect(screen.getByText("act")).toBeInTheDocument();
  });

  it("PageHeader shows the state of what the page is about", () => {
    renderWithProviders(
      <PageHeader
        title="December"
        status={<StatusBadge tone="warning">In review</StatusBadge>}
        meta="Run 12"
      />
    );
    expect(screen.getByText("In review")).toBeInTheDocument();
    expect(screen.getByText("Run 12")).toBeInTheDocument();
  });

  it("SectionHeader is an h2", () => {
    renderWithProviders(<SectionHeader title="Roles" description="Rights" />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Roles"
    );
  });
});

describe("EmptyState", () => {
  it("shows its text and its way out", () => {
    renderWithProviders(
      <EmptyState
        title="No invoices"
        description="Create one"
        action={<LoadingButton>Create</LoadingButton>}
        className="mt-4"
      />
    );
    const title = screen.getByRole("heading", { name: "No invoices" });
    expect(title.closest(".mt-4")).not.toBeNull();
    expect(screen.getByText("Create one")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create" })).toBeEnabled();
  });

  it("leaves out what it was not given", () => {
    const { container } = renderWithProviders(<EmptyState title="Empty" />);
    expect(container.querySelector("p")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("ErrorState and ErrorBoundary", () => {
  it("offers another try only when there is one", async () => {
    const onRetry = vi.fn();
    const { user, rerender } = renderWithProviders(
      <ErrorState onRetry={onRetry} />
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<ErrorState title="Broken" />);
    // Its own title says it all: nobody knows whose fault it is.
    expect(screen.queryByText(/on our side/)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("catches an error, and recovers when tried again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let isBroken = true;
    const Part = () => {
      if (isBroken) throw new Error("no");
      return <p>fine</p>;
    };
    const { user } = renderWithProviders(
      <ErrorBoundary>
        <Part />
      </ErrorBoundary>
    );
    isBroken = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("fine")).toBeInTheDocument();
  });
});

describe("LoadingSkeleton", () => {
  it.each(["page", "cards", "list", "form"] as const)(
    "announces that it is loading as %s",
    (variant) => {
      renderWithProviders(<LoadingSkeleton variant={variant} />);
      expect(screen.getByRole("status")).toHaveTextContent("Loading");
    }
  );

  it("is darker on the page than on a card, where it would not be seen", () => {
    const fills = () =>
      [...document.querySelectorAll("[data-slot=skeleton]")].map((bar) =>
        bar.classList.contains("bg-skeleton") ? "page" : "card"
      );
    const { rerender } = renderWithProviders(<LoadingSkeleton count={1} />);
    expect(fills()).toEqual(["card", "card"]);
    rerender(<LoadingSkeleton count={1} surface="page" />);
    expect(fills()).toEqual(["page", "page"]);
    // The title is on the page, the content is in a card.
    rerender(<LoadingSkeleton variant="page" />);
    expect(fills()).toEqual(["page", "page", "card", "card"]);
  });
});

describe("Code and TableFrame", () => {
  it("shows a code in the mono font, and a dash without one", () => {
    const { rerender } = renderWithProviders(<Code>EMP-1</Code>);
    expect(screen.getByText("EMP-1")).toHaveClass("font-mono");
    rerender(<Code>{null}</Code>);
    expect(screen.getByText("–")).toBeInTheDocument();
  });

  it("frames what it is given", () => {
    renderWithProviders(<TableFrame className="mt-2">rows</TableFrame>);
    expect(screen.getByText("rows")).toHaveClass("shadow-card", "mt-2");
  });
});

describe("StatusBadge", () => {
  it.each(["success", "warning", "destructive", "info", "neutral"] as const)(
    "shows a word and a dot for %s",
    (tone) => {
      renderWithProviders(<StatusBadge tone={tone}>Word</StatusBadge>);
      const badge = screen.getByText("Word");
      expect(badge.querySelector("[data-slot=status-dot]")).not.toBeNull();
    }
  );
});

describe("AvatarWithName", () => {
  it.each([
    ["Rahim Uddin", "RU"],
    ["Md. Abdur Rahman Khan", "MK"],
    ["rahim", "R"],
    ["  ", ""],
    ["রহিম উদ্দিন", "রউ"],
  ])("makes initials of %j", (name, initials) => {
    expect(initialsOf(name)).toBe(initials);
  });

  it("shows the name and the detail", () => {
    renderWithProviders(<AvatarWithName name="Rahim" detail="r@example.com" />);
    expect(screen.getByText("Rahim")).toBeInTheDocument();
    expect(screen.getByText("r@example.com")).toBeInTheDocument();
  });

  it("marks the person who is signed in", () => {
    renderWithProviders(<AvatarWithName variant="self" name="Rahim" />);
    expect(screen.getByText("R")).toHaveClass("bg-brand");
  });
});

describe("Money and DateTime", () => {
  it("shows poisha as taka", () => {
    renderWithProviders(<Money amount={12_345_678_90} />);
    expect(screen.getByText(/1,23,45,678\.90/)).toBeInTheDocument();
  });

  it("can leave the paisa out", () => {
    renderWithProviders(<Money isWhole amount={18_462_350_00} />);
    expect(screen.getByText(/1,84,62,350$/)).toBeInTheDocument();
  });

  it("shows the viewer's own time, with the zone", () => {
    const value = "2026-12-22T20:30:00Z";
    const { rerender } = renderWithProviders(<DateTime value={value} />);
    expect(screen.getByText("23 Dec 2026, 02:30 (GMT+6)")).toHaveAttribute(
      "datetime",
      value
    );
    rerender(
      <ViewerTimezoneProvider value="Europe/London">
        <DateTime value={value} format="date" />
      </ViewerTimezoneProvider>
    );
    expect(screen.getByText("22 Dec 2026")).toHaveAttribute(
      "title",
      "22 Dec 2026, 20:30 (GMT)"
    );
  });

  it("can say how long ago", () => {
    const value = new Date(Date.now() - 5 * 60_000).toISOString();
    renderWithProviders(<DateTime value={value} format="relative" />);
    expect(screen.getByText("5 minutes ago")).toBeInTheDocument();
  });
});

describe("buttons", () => {
  it("LoadingButton cannot be pressed twice", async () => {
    const onClick = vi.fn();
    const { user } = renderWithProviders(
      <LoadingButton isLoading onClick={onClick}>
        Save
      </LoadingButton>
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("IconButton has a name and a tooltip", async () => {
    const { user } = renderWithProviders(<IconButton label="Delete" />);
    await user.hover(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Delete");
  });

  it("CopyButton copies and says so", async () => {
    const { user } = renderWithProviders(<CopyButton value="INV-1" />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(
      await screen.findByRole("button", { name: "Copied" })
    ).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("INV-1");
  });
});

it("FadeIn shows its content", async () => {
  renderWithProviders(<FadeIn index={2}>hello</FadeIn>);
  await waitFor(() => expect(screen.getByText("hello")).toBeInTheDocument());
});
