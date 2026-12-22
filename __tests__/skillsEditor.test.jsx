import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect } from "vitest";
import SkillsEditor from "@/components/dashboard/editors/SkillsEditor";

function Harness({ initial, onChange }) {
  const [data, setData] = useState(initial);
  return <SkillsEditor data={data} onChange={(next) => { setData(next); onChange(next); }} />;
}

function renderEditor() {
  const onChange = vi.fn();
  render(<Harness initial={initial} onChange={onChange} />);
  return { savedKeys: () => Object.keys(onChange.mock.lastCall[0].skills), onChange };
}

const initial = {
  skills: { Frontend: ["React"], Backend: ["Node"] },
  languages: [],
  stats: [],
};

const categoryInputs = () => screen.getAllByPlaceholderText("Category name");

describe("SkillsEditor category names", () => {
  it("renames a category on blur", () => {
    const { savedKeys } = renderEditor();
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "UI" } });
    fireEvent.blur(frontend);

    expect(savedKeys()).toEqual(["UI", "Backend"]);
    expect(categoryInputs().map((i) => i.value)).toEqual(["UI", "Backend"]);
  });

  it("keeps the key when renaming to an existing category", () => {
    const { onChange } = renderEditor();
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "Backend" } });
    fireEvent.blur(frontend);

    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows a re-added category under its own name after deleting it", () => {
    const { savedKeys } = renderEditor();
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "half-typed" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Hapus" })[0]);
    expect(categoryInputs().map((i) => i.value)).toEqual(["Backend"]);

    fireEvent.change(screen.getByPlaceholderText("Nama kategori baru..."), { target: { value: "Frontend" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Kategori" }));

    expect(savedKeys()).toEqual(["Backend", "Frontend"]);
    expect(categoryInputs().map((i) => i.value)).toEqual(["Backend", "Frontend"]);
  });

  it("drops a stale draft when its category leaves and returns from outside", () => {
    const withBoth = { ...initial, skills: { Frontend: [], Backend: [] } };
    const onChange = vi.fn();
    const { rerender } = render(<SkillsEditor data={withBoth} onChange={onChange} />);
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "Backend" } });
    fireEvent.blur(frontend); // rejected: the draft keeps "Backend"

    // e.g. "Load code defaults" replaces the data without remounting
    rerender(<SkillsEditor data={{ ...initial, skills: { Backend: [] } }} onChange={onChange} />);
    rerender(<SkillsEditor data={withBoth} onChange={onChange} />);

    expect(categoryInputs().map((i) => i.value)).toEqual(["Frontend", "Backend"]);
  });
});
