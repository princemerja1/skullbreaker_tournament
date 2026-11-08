import { describe, it, expect } from "vitest";
import React from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Trophy } from "lucide-react";

describe("EmptyState Component", () => {
  it("exports a valid React functional component", () => {
    expect(typeof EmptyState).toBe("function");
  });

  it("can be constructed with standard props", () => {
    const element = React.createElement(EmptyState, {
      icon: Trophy,
      title: "No Tournaments",
      description: "No tournaments are currently active.",
      actionLabel: "Create Event",
      actionHref: "/org",
    });
    expect(element.props.title).toBe("No Tournaments");
    expect(element.props.actionLabel).toBe("Create Event");
    expect(element.props.actionHref).toBe("/org");
  });
});

