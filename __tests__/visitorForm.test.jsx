import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import VisitorForm from "@/components/chat/VisitorForm";

it("says in English that a one-letter name is too short", () => {
  render(<VisitorForm onSubmit={() => {}} />);
  const name = screen.getByLabelText("Name");
  fireEvent.change(name, { target: { value: "A" } });
  fireEvent.blur(name);
  expect(screen.getByText("Please enter at least 2 characters.")).toBeInTheDocument();
});
