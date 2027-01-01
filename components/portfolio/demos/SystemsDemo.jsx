"use client";

import { systemsTitle } from "@/lib/demos/systems";
import { brightGround } from "@/components/portfolio/brightGrounds";
import { Note, RoleDemo } from "@/components/portfolio/demos/kit";

/**
 * @param {{ projects: object[], onOpen: (active: { project: object, opener: HTMLElement }) => void }} props
 */
export default function SystemsDemo({ projects, onOpen }) {
  return (
    <RoleDemo id="systems" title={systemsTitle(projects.length)}>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {projects.map((project, i) => (
          <button
            key={project.name}
            type="button"
            aria-haspopup="dialog"
            onClick={(e) => onOpen({ project, opener: e.currentTarget })}
            className={`system ground-${brightGround(i)}`}
          >
            {project.name}
          </button>
        ))}
      </div>
      <Note>Each one opens its project.</Note>
    </RoleDemo>
  );
}
