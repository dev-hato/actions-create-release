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
    const prefix = major.startsWith("v") ? "v" : "";
    return `${prefix}${Number(major.slice(prefix.length)) + 1}.0.0`;
  }
  if (labels.includes("minor release")) {
    return `${major}.${Number(minor) + 1}.0`;
  }
  return [major, minor, Number(patch) + 1].join(".");
}
async function missingOn404(request) {
  try {
    return await request;
  } catch (error) {
    if (typeof error === "object" && error !== null && "status" in error && error.status === 404) {
      return void 0;
    }
    throw error;
  }
}
async function script(github, ctx) {
  const commit_sha = process.env.SHA;
  if (commit_sha === void 0) {
    throw new Error("SHA must set.");
  }
  const { repo } = ctx;
  console.log("call repos.getLatestRelease:", repo);
  const latest = await missingOn404(github.rest.repos.getLatestRelease(repo));
  const params = { ...repo, commit_sha };
  console.log("call repos.listPullRequestsAssociatedWithCommit:", params);
  const pulls = await github.paginate(
    github.rest.repos.listPullRequestsAssociatedWithCommit,
    params
  );
  const labels = pulls.flatMap(
    (pull) => pull.labels.map((label) => label.name)
  );
  const tag = nextTag(
    latest === void 0 ? "v0.0.0" : latest.data.tag_name,
    labels
  );
  const existing = await missingOn404(
    github.rest.git.getRef({ ...repo, ref: `tags/${tag}` })
  );
  if (existing !== void 0) {
    throw new Error(
      `Tag ${tag} already exists. Refusing to reuse it for a release.`
    );
  }
  return tag;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  script
});
