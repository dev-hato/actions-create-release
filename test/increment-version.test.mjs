import assert from "node:assert/strict";
import test from "node:test";
import { getOctokit } from "@actions/github";
import { script } from "../dist/increment_version.js";

const repo = { owner: "org", repo: "example" };
process.env.SHA = "commit";

async function increment({
  latestStatus = 200,
  latestTag = "v1.2.9",
  labelNames = [],
  existingTag,
  tagStatus = 404,
} = {}) {
  const github = getOctokit("test", {
    baseUrl: "https://api.example.test",
    request: {
      async fetch(url, { method }) {
        assert.equal(method, "GET");
        const pathname = decodeURIComponent(new URL(url).pathname);
        if (pathname === "/repos/org/example/releases/latest") {
          const body = latestStatus === 200 ? { tag_name: latestTag } : {};
          return Response.json(body, { status: latestStatus });
        }
        if (pathname === "/repos/org/example/commits/commit/pulls") {
          return Response.json(
            labelNames.map((name) => ({ labels: [{ name }] })),
          );
        }
        const tagPath = "/repos/org/example/git/ref/tags/";
        assert.ok(pathname.startsWith(tagPath));
        if (existingTag && pathname === tagPath + existingTag) {
          return Response.json({
            ref: `refs/tags/${existingTag}`,
            object: { type: "commit", sha: "older-commit" },
          });
        }
        return Response.json({}, { status: tagStatus });
      },
    },
  });
  return script(github, { repo });
}

test("major takes precedence across all associated PRs", async () => {
  assert.equal(
    await increment({ labelNames: ["minor release", "major release"] }),
    "v2.0.0",
  );
});

test("minor resets the patch component", async () => {
  assert.equal(await increment({ labelNames: ["minor release"] }), "v1.3.0");
});

test("unrelated labels and commits without PRs increment the patch", async () => {
  assert.equal(await increment({ labelNames: ["dependencies"] }), "v1.2.10");
  assert.equal(await increment(), "v1.2.10");
});

test("a missing latest release uses v0.0.0 before applying labels", async () => {
  assert.equal(await increment({ latestStatus: 404 }), "v0.0.1");
  assert.equal(
    await increment({ latestStatus: 404, labelNames: ["minor release"] }),
    "v0.1.0",
  );
});

test("a forbidden latest release lookup fails", async () => {
  await assert.rejects(increment({ latestStatus: 403 }), { status: 403 });
});

test("a first release cannot reuse a tag on an older commit", async () => {
  await assert.rejects(
    increment({ latestStatus: 404, existingTag: "v0.0.1" }),
    /Tag v0\.0\.1 already exists/,
  );
});

test("the tag check uses the version selected by the PR labels", async () => {
  await assert.rejects(
    increment({ labelNames: ["minor release"], existingTag: "v1.3.0" }),
    /Tag v1\.3\.0 already exists/,
  );
});

test("a forbidden tag lookup fails", async () => {
  await assert.rejects(increment({ tagStatus: 403 }), { status: 403 });
});

test("unprefixed tags stay unprefixed for every release type", async () => {
  const latestTag = "1.2.9";
  assert.equal(
    await increment({ latestTag, labelNames: ["major release"] }),
    "2.0.0",
  );
  assert.equal(
    await increment({ latestTag, labelNames: ["minor release"] }),
    "1.3.0",
  );
  assert.equal(await increment({ latestTag }), "1.2.10");
});
