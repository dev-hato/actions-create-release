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

// node_modules/@octokit/request-error/dist-src/index.js
var RequestError = class extends Error {
  name;
  /**
   * http status code
   */
  status;
  /**
   * Request options that lead to the error.
   */
  request;
  /**
   * Response object if a response was received
   */
  response;
  constructor(message, statusCode, options) {
    super(message, { cause: options.cause });
    this.name = "HttpError";
    this.status = Number.parseInt(statusCode);
    if (Number.isNaN(this.status)) {
      this.status = 0;
    }
    if ("response" in options) {
      this.response = options.response;
    }
    const requestCopy = Object.assign({}, options.request);
    if (options.request.headers.authorization) {
      requestCopy.headers = Object.assign({}, options.request.headers, {
        authorization: options.request.headers.authorization.replace(
          /(?<! ) .*$/,
          " [REDACTED]"
        )
      });
    }
    requestCopy.url = requestCopy.url.replace(/\bclient_secret=\w+/g, "client_secret=[REDACTED]").replace(/\baccess_token=\w+/g, "access_token=[REDACTED]");
    this.request = requestCopy;
  }
};

// src/increment_version.ts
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
async function latestReleaseTag(github, repo) {
  console.log("call repos.getLatestRelease:", repo);
  try {
    const { data } = await github.rest.repos.getLatestRelease(repo);
    return data.tag_name;
  } catch (error) {
    if (error instanceof RequestError && error.status === 404) {
      return "v0.0.0";
    }
    throw error;
  }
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
  return nextTag(latest, labels);
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  script
});
/*! Bundled license information:

@octokit/request-error/dist-src/index.js:
  (* v8 ignore else -- @preserve -- Bug with vitest coverage where it sees an else branch that doesn't exist *)
*/
