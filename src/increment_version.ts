import type { context } from "@actions/github";
import type { GitHub } from "@actions/github/lib/utils";

function nextTag(latestTag: string, labels: string[]): string {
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

async function missingOn404<T>(request: Promise<T>): Promise<T | undefined> {
  try {
    return await request;
  } catch (error) {
    // github-script bundles its own copy of Octokit's RequestError.
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 404
    ) {
      return undefined;
    }
    throw error;
  }
}

export async function script(
  github: InstanceType<typeof GitHub>,
  ctx: typeof context,
): Promise<string> {
  const commit_sha = process.env.SHA;
  if (commit_sha === undefined) {
    throw new Error("SHA must set.");
  }

  const { repo } = ctx;
  console.log("call repos.getLatestRelease:", repo);
  const latest = await missingOn404(github.rest.repos.getLatestRelease(repo));

  const params = { ...repo, commit_sha };
  console.log("call repos.listPullRequestsAssociatedWithCommit:", params);
  const pulls = await github.paginate(
    github.rest.repos.listPullRequestsAssociatedWithCommit,
    params,
  );
  const labels = pulls.flatMap((pull) =>
    pull.labels.map((label) => label.name),
  );
  const tag = nextTag(
    latest === undefined ? "v0.0.0" : latest.data.tag_name,
    labels,
  );

  // createRelease ignores target_commitish when the tag already exists.
  const existing = await missingOn404(
    github.rest.git.getRef({ ...repo, ref: `tags/${tag}` }),
  );
  if (existing !== undefined) {
    throw new Error(
      `Tag ${tag} already exists. Refusing to reuse it for a release.`,
    );
  }
  return tag;
}
