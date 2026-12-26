import assert from "node:assert/strict";
import test from "node:test";
import { script } from "../dist/increment_version.js";

const repo = { owner: "org", repo: "example" };
process.env.SHA = "commit";

async function increment(...labelNames) {
  const repos = {
    async getLatestRelease(params) {
      assert.deepEqual(params, repo);
      return { data: { tag_name: "v1.2.9" } };
    },
    listPullRequestsAssociatedWithCommit() {},
  };
  const github = {
    rest: { repos },
    async paginate(endpoint, params) {
      assert.equal(endpoint, repos.listPullRequestsAssociatedWithCommit);
      assert.deepEqual(params, { ...repo, commit_sha: "commit" });
      return labelNames.map((name) => ({ labels: [{ name }] }));
    },
  };
  return script(github, { repo });
}

test("major takes precedence across all associated PRs", async () => {
  assert.equal(await increment("minor release", "major release"), "v2.0.0");
});

test("minor resets the patch component", async () => {
  assert.equal(await increment("minor release"), "v1.3.0");
});

test("unrelated labels and commits without PRs increment the patch", async () => {
  assert.equal(await increment("dependencies"), "v1.2.10");
  assert.equal(await increment(), "v1.2.10");
});
