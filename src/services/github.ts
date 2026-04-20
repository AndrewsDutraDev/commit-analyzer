const GITHUB_API_URL = "https://api.github.com"

export type GitHubRepository = {
  id: number
  name: string
  full_name: string
  private: boolean
  default_branch: string
  owner: {
    login: string
  }
}

export type GitHubCommitSummary = {
  sha: string
}

export type GitHubCommitFile = {
  filename: string
  status: string
  additions: number
  deletions: number
  changes: number
}

export type GitHubCommitDetail = {
  sha: string
  commit: {
    message: string
    author: {
      name: string
      email: string
      date: string
    }
  }
  stats?: {
    additions: number
    deletions: number
  }
  files?: GitHubCommitFile[]
}

async function githubFetch<T>(accessToken: string, path: string): Promise<T> {
  const response = await fetch(`${GITHUB_API_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github.v3+json",
    },
  })

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`)
  }

  return (await response.json()) as T
}

export async function fetchRepositories(accessToken: string) {
  return githubFetch<GitHubRepository[]>(
    accessToken,
    "/user/repos?sort=updated&per_page=100"
  )
}

export async function fetchCommits(
  accessToken: string,
  owner: string,
  repo: string,
  limit = 100
) {
  return githubFetch<GitHubCommitSummary[]>(
    accessToken,
    `/repos/${owner}/${repo}/commits?per_page=${limit}`
  )
}

export async function fetchCommitDetails(
  accessToken: string,
  owner: string,
  repo: string,
  ref: string
) {
  return githubFetch<GitHubCommitDetail>(
    accessToken,
    `/repos/${owner}/${repo}/commits/${ref}`
  )
}
