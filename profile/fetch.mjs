// Reads public GitHub data via the GraphQL API and saves profile/data/github.json.
import fs from 'node:fs/promises';
import { root } from './lib.mjs';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch. Cards will use sample data (labelled).');
  process.exit(0);
}
const cfg = JSON.parse(await fs.readFile(root + 'profile/config.json', 'utf8'));

const query = `query($login:String!){
  user(login:$login){
    login
    followers{totalCount}
    pullRequests{totalCount}
    issues{totalCount}
    contributionsCollection{
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
    }
    repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100, orderBy:{field:PUSHED_AT,direction:DESC}){
      totalCount
      nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } } }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
  body: JSON.stringify({ query, variables: { login: cfg.username } }),
});
if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
const json = await res.json();
if (json.errors || !json.data?.user) throw new Error('GraphQL error: ' + JSON.stringify(json.errors ?? 'user not found'));

const u = json.data.user;
const cc = u.contributionsCollection;
const langs = new Map();
let stars = 0;
for (const r of u.repositories.nodes) {
  stars += r.stargazerCount;
  for (const e of r.languages.edges) {
    const l = langs.get(e.node.name) ?? { name: e.node.name, color: e.node.color, size: 0 };
    l.size += e.size; langs.set(e.node.name, l);
  }
}
const out = {
  login: u.login,
  fetchedAt: new Date().toISOString(),
  totals: {
    commits: cc.totalCommitContributions, // last 12 months
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars,
    repos: u.repositories.totalCount,
    followers: u.followers.totalCount,
  },
  calendar: {
    total: cc.contributionCalendar.totalContributions,
    weeks: cc.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
  },
  languages: [...langs.values()].sort((a, b) => b.size - a.size),
};
await fs.mkdir(root + 'profile/data', { recursive: true });
await fs.writeFile(root + 'profile/data/github.json', JSON.stringify(out, null, 2));
console.log(`Saved profile/data/github.json (${out.calendar.total} contributions, ${out.totals.repos} repos).`);
