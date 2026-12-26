import assert from "node:assert/strict";
import test from "node:test";
import { getOctokit } from "@actions/github";
import { script } from "../dist/increment_version.js";

const repo = { owner: "org", repo: "example" };
process.env.SHA = "commit";

async function increment(latestStatus, ...labelNames) {
  const github = getOctokit("test", {
    baseUrl: "https://api.example.test",
    request: {
      async fetch(url, { method }) {
        assert.equal(method, "GET");
        const { pathname } = new URL(url);
        if (pathname === "/repos/org/example/releases/latest") {
          const body = latestStatus === 200 ? { tag_name: "v1.2.9" } : {};
          return Response.json(body, { status: latestStatus });
        }
        assert.equal(pathname, "/repos/org/example/commits/commit/pulls");
        return Response.json(
          labelNames.map((name) => ({ labels: [{ name }] })),
        );
      },
    },
  });
  return script(github, { repo });
}

test("major takes precedence across all associated PRs", async () => {
  assert.equal(
    await increment(200, "minor release", "major release"),
    "v2.0.0",
  );
});

test("minor resets the patch component", async () => {
  assert.equal(await increment(200, "minor release"), "v1.3.0");
});

test("unrelated labels and commits without PRs increment the patch", async () => {
  assert.equal(await increment(200, "dependencies"), "v1.2.10");
  assert.equal(await increment(200), "v1.2.10");
});

test("a missing latest release uses v0.0.0 before applying labels", async () => {
  assert.equal(await increment(404), "v0.0.1");
  assert.equal(await increment(404, "minor release"), "v0.1.0");
});

test("a forbidden latest release lookup fails", async () => {
  await assert.rejects(increment(403), { status: 403 });
});
