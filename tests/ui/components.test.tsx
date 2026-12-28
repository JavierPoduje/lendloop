// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "./setup";
import { dayCount, formatDate } from "@/lib/formatDate";
import Avatar, { tintFor } from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button, { buttonClass } from "@/components/ui/Button";
import DateRange from "@/components/ui/DateRange";
import EmptyState from "@/components/ui/EmptyState";
import Field, { controlClass } from "@/components/ui/Field";
import Notice from "@/components/ui/Notice";
import PageHeader from "@/components/ui/PageHeader";
import Section from "@/components/ui/Section";
import Sheet from "@/components/ui/Sheet";
import SkeletonList from "@/components/ui/SkeletonList";

describe("formatDate", () => {
  it("writes weekday, day and month, and the year only when the date is more than six months away", () => {
    expect(formatDate("2027-01-04", "2026-12-28")).toBe("Mon 4 Jan");
    expect(formatDate("2027-09-04", "2026-12-28")).toBe("Sat 4 Sep 2027");
    expect(formatDate("2025-12-26", "2026-12-28")).toBe("Fri 26 Dec 2025");
  });

  it("drops the weekday for badges", () => {
    expect(formatDate("2026-12-26", "2026-12-28", { weekday: false })).toBe("26 Dec");
  });

  it("counts loan days inclusively, across month and year ends", () => {
    expect(dayCount("2027-01-04", "2027-01-08")).toBe(5);
    expect(dayCount("2027-01-04", "2027-01-04")).toBe(1);
    expect(dayCount("2026-12-30", "2027-01-02")).toBe(4);
  });
});

describe("Button", () => {
  it("is a non-submitting button by default and passes clicks and props through", () => {
    const onClick = vi.fn();
    render(<Button variant="primary" onClick={onClick} aria-pressed="true">Approve</Button>);
    const button = screen.getByRole("button", { name: "Approve", pressed: true });
    expect(button).toHaveProperty("type", "button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire while disabled", () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Decline</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps submit when asked, and the same classes as buttonClass for links", () => {
    render(<Button type="submit" variant="danger" size="sm">Delete</Button>);
    const button = screen.getByRole("button", { name: "Delete" });
    expect(button).toHaveProperty("type", "submit");
    expect(button.className).toBe(buttonClass({ variant: "danger", size: "sm" }));
    expect(buttonClass({ block: true })).toContain("w-full");
  });
});

describe("Field", () => {
  it("ties its label to the control and shows the aside", () => {
    render(<Field label="Description" aside="3/500">{(id) => <textarea id={id} />}</Field>);
    expect(screen.getByLabelText("Description").tagName).toBe("TEXTAREA");
    expect(screen.getByText("3/500")).toBeTruthy();
  });

  it("gives each field its own id", () => {
    render(
      <>
        <Field label="From">{(id) => <input id={id} className={controlClass} />}</Field>
        <Field label="To">{(id) => <input id={id} className={controlClass} />}</Field>
      </>,
    );
    expect(screen.getByLabelText("From").id).not.toBe(screen.getByLabelText("To").id);
  });
});

describe("status and feedback", () => {
  it("Badge shows its words with the tone's colours", () => {
    render(<Badge tone="brick">Overdue</Badge>);
    expect(screen.getByText("Overdue").className).toContain("bg-brick-tint");
  });

  it("Notice is announced as a status with its message", () => {
    render(<Notice tone="error">Those dates overlap a loan.</Notice>);
    expect(screen.getByRole("status").textContent).toBe("Those dates overlap a loan.");
  });
});

describe("people and dates", () => {
  it("Avatar shows the initial, is hidden from screen readers, and keeps one tint per seed", () => {
    const { container } = render(<Avatar name="bruno" seed="user_1" />);
    const avatar = container.firstElementChild!;
    expect(avatar.textContent).toBe("B");
    expect(avatar.getAttribute("aria-hidden")).toBe("true");
    expect(tintFor("user_1")).toBe(tintFor("user_1"));
    expect(new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map(tintFor)).size).toBeGreaterThan(1);
  });

  it("DateRange reads as a sentence and carries machine dates", () => {
    const { container } = render(<DateRange start="2027-01-04" end="2027-01-08" today="2026-12-28" showDays />);
    expect(container.textContent).toBe("Mon 4 Jan to Fri 8 Jan · 5 days");
    expect([...container.querySelectorAll("time")].map((t) => t.getAttribute("datetime"))).toEqual(["2027-01-04", "2027-01-08"]);
  });

  it("DateRange says 1 day, and leaves the count out unless asked", () => {
    const { container, rerender } = render(<DateRange start="2027-01-04" end="2027-01-04" today="2026-12-28" showDays />);
    expect(container.textContent).toContain("· 1 day");
    rerender(<DateRange start="2027-01-04" end="2027-01-04" today="2026-12-28" />);
    expect(container.textContent).not.toContain("day");
  });
});

describe("layout", () => {
  it("PageHeader renders the page's h1, lead and action", () => {
    render(<PageHeader title="My listings" lead="The tools you're lending." action={<Button>Add a tool</Button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "My listings" })).toBeTruthy();
    expect(screen.getByText("The tools you're lending.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add a tool" })).toBeTruthy();
  });

  it("Section renders an h2 with its count, and no count when none is given", () => {
    const { rerender } = render(<Section title="Waiting for you" count={0}><p>rows</p></Section>);
    expect(screen.getByRole("heading", { level: 2, name: "Waiting for you" })).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
    rerender(<Section title="Earlier"><p>rows</p></Section>);
    expect(screen.queryByText("0")).toBeNull();
  });

  it("Sheet is a labelled list of its rows", () => {
    render(<Sheet label="Your tools"><li>Drill</li><li>Ladder</li></Sheet>);
    expect(screen.getByRole("list", { name: "Your tools" }).children).toHaveLength(2);
  });

  it("EmptyState shows the title, text and action", () => {
    render(<EmptyState title="No requests yet" action={<a href="/my-listings">List a tool</a>}>When a neighbour asks, it shows up here.</EmptyState>);
    expect(screen.getByText("No requests yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "List a tool" }).getAttribute("href")).toBe("/my-listings");
  });

  it("SkeletonList is a busy, labelled list with the requested number of blocks", () => {
    render(<SkeletonList label="Loading tools" count={3} layout="grid" />);
    const list = screen.getByRole("list", { name: "Loading tools" });
    expect(list.getAttribute("aria-busy")).toBe("true");
    expect(list.children).toHaveLength(3);
  });

  it("SkeletonList's list layout is one sheet of rows, like the loaded list", () => {
    render(<SkeletonList label="Loading requests" />);
    const list = screen.getByRole("list", { name: "Loading requests" });
    expect(list.className).toContain("divide-y");
    expect(list.className).not.toContain("gap-");
    expect(list.children).toHaveLength(2);
  });
});
