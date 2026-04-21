/**
 * github.js — Fetches today's commits from GitHub API
 */

const axios = require('axios');

/**
 * Get all commits made by a user today across all their repos
 * @param {string} username  - GitHub username
 * @param {string} token     - GitHub personal access token
 * @param {string[]} filter  - Optional list of repo names to limit to
 * @returns {Promise<Array>} - Array of commit objects
 */
async function getTodaysCommits(username, token, filter = []) {
  const now = new Date();

  // Start of today (midnight) in local time, converted to ISO
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString();
  const until = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();

  const headers = {
    Authorization: `token ${token}`,
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'github-daily-summary-bot',
  };

  let repos = [];

  try {
    // Fetch all repos for this user (paginated)
    let page = 1;
    while (true) {
      const res = await axios.get(
        `https://api.github.com/user/repos`,
        {
          headers,
          params: {
            per_page: 100,
            page,
            sort: 'pushed',
            affiliation: 'owner,collaborator,organization_member',
          },
        }
      );

      if (res.data.length === 0) break;
      repos = repos.concat(res.data);
      if (res.data.length < 100) break;
      page++;
    }
  } catch (err) {
    console.error('❌ Failed to fetch repos:', err.response?.data?.message || err.message);
    throw err;
  }

  // Apply filter if specified
  if (filter.length > 0) {
    repos = repos.filter((r) => filter.includes(r.name));
  }

  console.log(`   Found ${repos.length} repos to scan...`);

  const allCommits = [];
  const errors = [];

  // Fetch commits from each repo in parallel (batched to avoid rate limits)
  const batchSize = 10;
  for (let i = 0; i < repos.length; i += batchSize) {
    const batch = repos.slice(i, i + batchSize);

    await Promise.all(
      batch.map(async (repo) => {
        try {
          const res = await axios.get(
            `https://api.github.com/repos/${repo.full_name}/commits`,
            {
              headers,
              params: {
                author: username,
                since,
                until,
                per_page: 100,
              },
            }
          );

          for (const c of res.data) {
            allCommits.push({
              repo: repo.name,
              repoFullName: repo.full_name,
              repoUrl: repo.html_url,
              message: c.commit.message.split('\n')[0], // First line only
              fullMessage: c.commit.message,
              sha: c.sha.slice(0, 7),
              url: c.html_url,
              time: c.commit.author.date,
              additions: null, // Filled in for important commits
              deletions: null,
            });
          }
        } catch (err) {
          // 409 = empty repo, 404 = no access — both are fine to skip
          if (err.response?.status !== 409 && err.response?.status !== 404) {
            errors.push(`${repo.name}: ${err.response?.data?.message || err.message}`);
          }
        }
      })
    );
  }

  if (errors.length > 0) {
    console.warn(`   ⚠️  Skipped ${errors.length} repos due to errors`);
  }

  // Sort by time descending (newest first)
  allCommits.sort((a, b) => new Date(b.time) - new Date(a.time));

  return allCommits;
}

/**
 * Get rate limit status — useful for debugging
 */
async function getRateLimit(token) {
  const res = await axios.get('https://api.github.com/rate_limit', {
    headers: {
      Authorization: `token ${token}`,
      'User-Agent': 'github-daily-summary-bot',
    },
  });
  return res.data.rate;
}

module.exports = { getTodaysCommits, getRateLimit };
