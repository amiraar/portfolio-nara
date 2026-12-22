import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import SkillsEditor from "@/components/dashboard/editors/SkillsEditor";

let latest;
function Harness({ initial }) {
  const [data, setData] = useState(initial);
  latest = data;
  return <SkillsEditor data={data} onChange={setData} />;
}

const initial = {
  skills: { Frontend: ["React"], Backend: ["Node"] },
  languages: [],
  stats: [],
};

const categoryInputs = () => screen.getAllByPlaceholderText("Category name");

describe("SkillsEditor category names", () => {
  it("renames a category on blur", () => {
    render(<Harness initial={initial} />);
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "UI" } });
    fireEvent.blur(frontend);

    expect(Object.keys(latest.skills)).toEqual(["UI", "Backend"]);
    expect(categoryInputs().map((i) => i.value)).toEqual(["UI", "Backend"]);
  });

  it("keeps the key when renaming to an existing category", () => {
    render(<Harness initial={initial} />);
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "Backend" } });
    fireEvent.blur(frontend);

    expect(Object.keys(latest.skills)).toEqual(["Frontend", "Backend"]);
  });

  it("shows a re-added category under its own name after deleting it", () => {
    render(<Harness initial={initial} />);
    const [frontend] = categoryInputs();
    fireEvent.change(frontend, { target: { value: "half-typed" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Hapus" })[0]);
    expect(categoryInputs().map((i) => i.value)).toEqual(["Backend"]);

    fireEvent.change(screen.getByPlaceholderText("Nama kategori baru..."), { target: { value: "Frontend" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Kategori" }));

    expect(Object.keys(latest.skills)).toEqual(["Backend", "Frontend"]);
    expect(categoryInputs().map((i) => i.value)).toEqual(["Backend", "Frontend"]);
  });
});
