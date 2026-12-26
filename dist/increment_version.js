"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/increment_version.ts
var increment_version_exports = {};
__export(increment_version_exports, {
  script: () => script
});
module.exports = __toCommonJS(increment_version_exports);
function nextTag(latestTag, labels) {
  const [major, minor, patch] = latestTag.split(".");
  if (labels.includes("major release")) {
    return `v${Number(major.replace("v", "")) + 1}.0.0`;
  }
  if (labels.includes("minor release")) {
    return `${major}.${Number(minor) + 1}.0`;
  }
  return [major, minor, Number(patch) + 1].join(".");
}
function isNotFound(error) {
  return typeof error === "object" && error !== null && "status" in error && error.status === 404;
}
async function latestReleaseTag(github, repo) {
  console.log("call repos.getLatestRelease:", repo);
  try {
    const { data } = await github.rest.repos.getLatestRelease(repo);
    return data.tag_name;
  } catch (error) {
    if (isNotFound(error)) {
      return "v0.0.0";
    }
    throw error;
  }
}
async function assertTagAvailable(github, repo, tag) {
  try {
    await github.rest.git.getRef({ ...repo, ref: `tags/${tag}` });
  } catch (error) {
    if (isNotFound(error)) {
      return;
    }
    throw error;
  }
  throw new Error(
    `Tag ${tag} already exists. Refusing to reuse it for a release.`
  );
}
async function script(github, ctx) {
  const commit_sha = process.env.SHA;
  if (commit_sha === void 0) {
    throw new Error("SHA must set.");
  }
  const { owner, repo } = ctx.repo;
  const latest = await latestReleaseTag(github, { owner, repo });
  const params = { owner, repo, commit_sha };
  console.log("call repos.listPullRequestsAssociatedWithCommit:", params);
  const pulls = await github.paginate(
    github.rest.repos.listPullRequestsAssociatedWithCommit,
    params
  );
  const labels = pulls.flatMap(
    (pull) => pull.labels.map((label) => label.name)
  );
  const tag = nextTag(latest, labels);
  await assertTagAvailable(github, { owner, repo }, tag);
  return tag;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  script
});
