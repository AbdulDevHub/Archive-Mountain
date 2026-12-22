import { describe, expect, it } from "vitest";
import { compareSkills, findSkills } from "./skills";

describe("findSkills", () => {
  it("finds whole words only", () => {
    expect(findSkills("JavaScript and reactive programming")).toEqual(["JavaScript"]);
    expect(findSkills("C++, C# and .NET")).toEqual(["C++", "C#", ".NET"]);
  });

  it("knows other spellings, and names at the end of a sentence", () => {
    expect(findSkills("We run Postgres and Node. You know React.")).toEqual(["React", "Node.js", "PostgreSQL"]);
  });
});

describe("compareSkills", () => {
  it("splits a posting's skills into have and missing", () => {
    expect(compareSkills("React, TypeScript", "TypeScript, React, Redis, Docker")).toEqual({
      have: ["TypeScript", "React"],
      missing: ["Redis", "Docker"],
      percent: 50,
    });
  });

  it("returns null when the posting names no known skill", () => {
    expect(compareSkills("React", "Join our friendly team")).toBeNull();
  });
});
