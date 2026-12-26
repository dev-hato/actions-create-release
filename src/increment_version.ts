import type { context } from "@actions/github";
import type { GitHub } from "@actions/github/lib/utils";
import { RequestError } from "@octokit/request-error";

function nextTag(latestTag: string, labels: string[]): string {
  const [major, minor, patch] = latestTag.split(".");
  if (labels.includes("major release")) {
    return `v${Number(major.replace("v", "")) + 1}.0.0`;
  }
  if (labels.includes("minor release")) {
    return `${major}.${Number(minor) + 1}.0`;
  }
  return [major, minor, Number(patch) + 1].join(".");
}

async function latestReleaseTag(
  github: InstanceType<typeof GitHub>,
  repo: typeof context.repo,
): Promise<string> {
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

export async function script(
  github: InstanceType<typeof GitHub>,
  ctx: typeof context,
): Promise<string> {
  const commit_sha = process.env.SHA;
  if (commit_sha === undefined) {
    throw new Error("SHA must set.");
  }

  const { owner, repo } = ctx.repo;
  const latest = await latestReleaseTag(github, { owner, repo });
  const params = { owner, repo, commit_sha };
  console.log("call repos.listPullRequestsAssociatedWithCommit:", params);
  const pulls = await github.paginate(
    github.rest.repos.listPullRequestsAssociatedWithCommit,
    params,
  );
  const labels = pulls.flatMap((pull) =>
    pull.labels.map((label) => label.name),
  );
  return nextTag(latest, labels);
}
