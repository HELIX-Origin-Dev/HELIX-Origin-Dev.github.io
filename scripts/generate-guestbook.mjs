/**
 * HELIX Origin discussions generator (site-side).
 *
 * Fetches the org's discussion threads via GraphQL with the elevated
 * PAT_TOKEN and writes data/discussions.json for the portal to render:
 *   - announcements: the standing purpose threads (Releases / Docs /
 *                    General) in the Announcements GitHub category;
 *                    the site displays only the newest comment
 *                    across them, read-only
 *   - qa / general:  every thread in the Q&A / General primary
 *                    categories, each classified into a topic
 *                    subcategory (Primary > Sub > Thread model)
 * There is no single catch-all guestbook thread anymore: comments go
 * to the correct discussion by construction. (The legacy Guestbook
 * thread remains on GitHub with its comments; it is only consulted by
 * the announcer for dedupe of pre-routing announcements.)
 * Thread routing is config-driven (PORTAL_CONFIG.discussionThreads) so
 * comments land in the correct discussion by construction.
 * Each comment's author role is resolved server-side to their highest
 * ACTUAL role/group (org membership role -> org teams -> repo
 * permission -> association) and rendered by the portal as a header
 * pill. Nothing hardcoded; no role = no pill. Legacy synced badge
 * blockquotes are stripped from displayed bodies, and --clean-bodies
 * also removes them from the live comments on GitHub.
 *
 * Usage:
 *   node scripts/generate-guestbook.mjs                  # write data/discussions.json
 *   node scripts/generate-guestbook.mjs --clean-bodies   # also strip badge lines on GitHub
 *   node scripts/generate-guestbook.mjs --dry-run        # report only, write nothing
 *
 * data/discussions.json is generated at deploy time and gitignored,
 * exactly like data/status.json. Thread routing is deterministic:
 * every thread in the Q&A/General primaries is collected and
 * topic-classified; announcement purpose threads are found by
 * exact title (Releases/Docs/General) in Announcements.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORTAL_CONFIG } from '../assets/js/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'data', 'discussions.json');
const DRY_RUN = process.argv.includes('--dry-run');
const CLEAN_BODIES = process.argv.includes('--clean-bodies') && !DRY_RUN;

const TOKEN = process.env.GH_TOKEN || process.env.PAT_TOKEN || process.env.GITHUB_TOKEN || '';
const API_BASE = 'https://api.github.com';
const ORG = PORTAL_CONFIG.orgLogin;
const [DISCUSSIONS_OWNER, DISCUSSIONS_REPO] = String(PORTAL_CONFIG.giscus.repo).split('/');
const ANNOUNCEMENTS_CATEGORY =
  (PORTAL_CONFIG.releaseAnnouncements && PORTAL_CONFIG.releaseAnnouncements.category) || 'Announcements';
const ANNOUNCEMENTS_LIMIT =
  (PORTAL_CONFIG.releaseAnnouncements && PORTAL_CONFIG.releaseAnnouncements.limit) || 20;

if (PORTAL_CONFIG.commentBadges && PORTAL_CONFIG.commentBadges.enabled === false) {
  console.log('Discussion generation disabled in config (commentBadges.enabled=false).');
  process.exit(0);
}
if (!TOKEN) {
  console.error('No token available. Set GH_TOKEN / PAT_TOKEN / GITHUB_TOKEN.');
  process.exit(1);
}

async function ghRest(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'HELIX-Origin-Portal-Discussions/1.0',
      Authorization: `Bearer ${TOKEN}`,
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub API HTTP ${res.status} for ${url}`);
  return res.json();
}

async function ghGraphQL(query, variables = {}) {
  const res = await fetch(`${API_BASE}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'HELIX-Origin-Portal-Discussions/1.0',
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.errors) {
    const detail = (payload.errors || []).map((e) => e.message).join('; ') || `HTTP ${res.status}`;
    throw new Error(`GitHub GraphQL error: ${detail}`);
  }
  return payload.data;
}

function teamRank(name) {
  if (/administrator/i.test(name)) return 95;
  if (/maintainer/i.test(name)) return 78;
  if (/moderator/i.test(name)) return 65;
  if (/contributor/i.test(name)) return 35;
  return 55;
}

let teamsCache = null;
async function listOrgTeams() {
  if (teamsCache) return teamsCache;
  try {
    teamsCache = (await ghRest(`${API_BASE}/orgs/${encodeURIComponent(ORG)}/teams?per_page=100`)) || [];
  } catch (err) {
    console.error(`WARN: could not list org teams (${err.message}); continuing without team roles.`);
    teamsCache = [];
  }
  return teamsCache;
}

/** Highest actual role/group label for a login, or null when they hold none. */
async function resolveHighestRole(login, authorAssociation) {
  const candidates = [];
  const add = (rank, label) => candidates.push({ rank, label });

  const membership = await ghRest(
    `${API_BASE}/orgs/${encodeURIComponent(ORG)}/memberships/${encodeURIComponent(login)}`
  ).catch(() => null);
  if (membership?.role === 'admin') add(100, 'Admin');
  else if (membership?.role === 'member') add(60, 'Member');

  for (const team of await listOrgTeams()) {
    const tm = await ghRest(
      `${API_BASE}/orgs/${encodeURIComponent(ORG)}/teams/${encodeURIComponent(team.slug)}/memberships/${encodeURIComponent(login)}`
    ).catch(() => null);
    if (tm?.state === 'active') add(teamRank(team.name), team.name);
  }

  const perm = await ghRest(
    `${API_BASE}/repos/${encodeURIComponent(DISCUSSIONS_OWNER)}/${encodeURIComponent(DISCUSSIONS_REPO)}/collaborators/${encodeURIComponent(login)}/permission`
  ).catch(() => null);
  const permMap = {
    admin: [100, 'Admin'],
    maintain: [80, 'Maintainer'],
    write: [50, 'Write'],
    triage: [45, 'Triage'],
    read: [40, 'Read'],
  };
  if (perm?.permission && permMap[perm.permission]) add(...permMap[perm.permission]);

  if (authorAssociation === 'OWNER') add(100, 'Owner');
  else if (authorAssociation === 'COLLABORATOR') add(45, 'Collaborator');
  else if (authorAssociation === 'MEMBER' && !membership) add(60, 'Member');

  if (!candidates.length) return null;
  candidates.sort((a, b) => b.rank - a.rank);
  return candidates[0].label;
}

/** Remove a legacy synced badge block (marker line + badge blockquote line) from raw markdown. */
function stripBadgeFromBody(body) {
  const lines = String(body).replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (/^<!-- helix-role-badge:(?!off)[a-z0-9-]+ -->$/.test(lines[i].trim())) {
      if (i + 1 < lines.length && /^>\s*.*HELIX/.test(lines[i + 1].trim())) i += 1;
      continue;
    }
    out.push(lines[i]);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Remove the badge blockquote element from GitHub-rendered HTML. */
function stripBadgeFromHtml(html) {
  const re = /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (/HELIX Origin/.test(m[1])) {
      return html.slice(0, m.index) + html.slice(m.index + m[0].length);
    }
  }
  return html;
}

async function fetchDiscussionList() {
  const query = `
    query($owner: String!, $name: String!, $cursor: String) {
      repository(owner: $owner, name: $name) {
        discussions(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {
          pageInfo { hasNextPage endCursor }
          nodes { id number title url body bodyHTML createdAt category { id name slug } }
        }
      }
    }`;
  const all = [];
  let cursor = null;
  for (;;) {
    const data = await ghGraphQL(query, { owner: DISCUSSIONS_OWNER, name: DISCUSSIONS_REPO, cursor });
    const conn = data?.repository?.discussions;
    all.push(...(conn?.nodes || []));
    if (!conn?.pageInfo?.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return all;
}

async function fetchComments(discussionId) {
  const query = `
    query($id: ID!, $cursor: String) {
      node(id: $id) {
        ... on Discussion {
          comments(first: 100, after: $cursor) {
            pageInfo { hasNextPage endCursor }
            nodes {
              id url body bodyHTML createdAt authorAssociation upvoteCount
              author { login url avatarUrl }
              replies(first: 100) {
                nodes {
                  id url body bodyHTML createdAt authorAssociation upvoteCount
                  author { login url avatarUrl }
                }
              }
            }
          }
        }
      }
    }`;
  const comments = [];
  let cursor = null;
  for (;;) {
    const data = await ghGraphQL(query, { id: discussionId, cursor });
    const conn = data?.node?.comments;
    comments.push(...(conn?.nodes || []));
    if (!conn?.pageInfo?.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return comments;
}

async function cleanCommentBody(comment) {
  const mutation = `
    mutation($id: ID!, $body: String!) {
      updateDiscussionComment(input: { commentId: $id, body: $body }) {
        comment { id url }
      }
    }`;
  await ghGraphQL(mutation, { id: comment.id, body: stripBadgeFromBody(comment.body) });
}

const roleCache = new Map();
async function resolveRole(login, assoc) {
  const key = `${login}|${assoc}`;
  if (!roleCache.has(key)) roleCache.set(key, login ? await resolveHighestRole(login, assoc) : null);
  return roleCache.get(key);
}

let cleanedCount = 0;
async function shapeComment(c) {
  const login = String(c.author?.login || '');
  const optedOut = String(c.body || '').includes('<!-- helix-role-badge:off -->');
  const role = optedOut ? null : await resolveRole(login, c.authorAssociation);
  if (CLEAN_BODIES && !optedOut && /helix-role-badge:(?!off)/.test(String(c.body || ''))) {
    await cleanCommentBody(c);
    cleanedCount += 1;
    console.log(`CLEANED badge lines: ${c.url}`);
  }
  return {
    id: c.id,
    author: { login, url: c.author?.url || '', avatarUrl: c.author?.avatarUrl || '' },
    role,
    association: c.authorAssociation || null,
    bodyHTML: stripBadgeFromHtml(String(c.bodyHTML || '')),
    createdAt: c.createdAt || null,
    url: c.url || '',
    upvotes: c.upvoteCount || 0,
    replies: [],
  };
}

function htmlToExcerpt(html, max = 160) {
  const text = String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const TOPIC_PREFIX_MAP = [
  [/^\s*\[.*(troubleshoot|bug|crash|error).*\]/i, 'Troubleshooting'],
  [/^\s*\[.*(feature|request|suggestion|idea).*\]/i, 'Feature Requests'],
  [/^\s*\[.*(help|support|question|how).*\]/i, 'Help & Support'],
];

/** Topic subcategory for Q&A/General threads (Primary > Sub > Thread
 *  model): explicit [prefix] in the title wins, then keyword match
 *  against the TITLE only (config discussionTopics), else the
 *  General fallback. Title-only keeps seeded boilerplate bodies
 *  from misclassifying threads (the single seeded Q&A thread
 *  land in the General topic). */
function classifyTopic(summary) {
  const title = String(summary.title || '');
  for (const [re, topic] of TOPIC_PREFIX_MAP) {
    if (re.test(title)) return topic;
  }
  const topics = (PORTAL_CONFIG.discussionTopics || []).filter((t) => t && t.name && t.name !== 'General');
  if (topics.length) {
    const haystack = title.toLowerCase();
    for (const t of topics) {
      const keywords = (t.keywords || []).map((k) => String(k).toLowerCase()).filter(Boolean);
      if (keywords.some((k) => haystack.includes(k))) return t.name;
    }
    return 'General';
  }
  return 'General';
}

/** Site-side announcement purpose (GitHub categories have no
 *  subcategories; the org categories are Announcements, General,
 *  Ideas, Polls, Q&A, Show and tell). Announcements are three
 *  standing purpose THREADS — Releases, Docs, General — that
 *  receive comments per eligible update, so purpose is keyed to
 *  the thread title first, then announcer markers for legacy
 *  per-release threads. */
function classifyAnnouncementPurpose(summary) {
  const body = String(summary.body || '');
  const title = String(summary.title || '');
  if (/^\s*releases?\s*$/i.test(title)) return 'Releases';
  if (/^\s*(docs|documentation)\b/i.test(title)) return 'Docs';
  if (/^\s*general\b/i.test(title)) return 'General';
  if (body.includes('helix-release-announce:')) return 'Releases';
  if (body.includes('helix-docs-announce:')) return 'Docs';
  if (body.includes('helix-news-announce:')) return 'General';
  return 'General';
}

async function shapeThread(summary) {
  const comments = await fetchComments(summary.id);
  const shaped = [];
  for (const c of comments) {
    const item = await shapeComment(c);
    for (const r of c.replies?.nodes || []) {
      item.replies.push(await shapeComment(r));
    }
    shaped.push(item);
  }
  const flat = shaped.flatMap((c) => [c, ...c.replies]);
  const last = flat[flat.length - 1] || null;
  return {
    number: summary.number,
    title: summary.title,
    url: summary.url,
    category: summary.category?.name || null,
    categoryId: summary.category?.id || null,
    categorySlug: summary.category?.slug || null,
    seeded: (PORTAL_CONFIG.seededThreads || []).some(
      (s) =>
        String(s.category || '').toLowerCase() === String(summary.category?.name || '').toLowerCase() &&
        s.title === summary.title
    ),
    bodyHTML: stripBadgeFromHtml(String(summary.bodyHTML || '')),
    // Site-side purpose subcategory for Announcements threads
    // (Releases/Documentation/News/General); for other primaries
    // purpose is the GitHub category name itself.
    purpose:
      String(summary.category?.name || '') === 'Announcements'
        ? classifyAnnouncementPurpose(summary)
        : summary.category?.name || null,
    topic: classifyTopic(summary),
    createdAt: summary.createdAt || null,
    commentCount: flat.length,
    latestComment: last
      ? {
          author: last.author.login,
          role: last.role,
          excerpt: htmlToExcerpt(last.bodyHTML),
          createdAt: last.createdAt,
          url: last.url,
        }
      : null,
    comments: shaped,
  };
}

async function main() {
  const all = await fetchDiscussionList();
  const threadDefs =
    PORTAL_CONFIG.discussionThreads && PORTAL_CONFIG.discussionThreads.length
      ? PORTAL_CONFIG.discussionThreads
      : [
          {
            key: 'announcements',
            category: ANNOUNCEMENTS_CATEGORY,
            listAll: true,
            limit: ANNOUNCEMENTS_LIMIT,
          },
          { key: 'qa', category: 'Q&A', listAll: true, limit: 50 },
          { key: 'general', category: 'General', listAll: true, limit: 50 },
        ];

  const threads = {};
  for (const def of threadDefs) {
    if (def.perProject) {
      const qaThreads = [];
      for (const [repoKey, meta] of Object.entries(PORTAL_CONFIG.repoMeta || {})) {
        const wantedTitle = `${meta.displayName} — Q&A`;
        const found = all.find(
          (d) =>
            d.title === wantedTitle &&
            String(d.category?.name || '').toLowerCase() === String(def.category).toLowerCase()
        );
        if (!found) {
          console.log(`WARN: Q&A thread "${wantedTitle}" not found yet (seed pending) — skipping ${repoKey}.`);
          continue;
        }
        qaThreads.push({ project: repoKey, projectName: meta.displayName, ...(await shapeThread(found)) });
      }
      threads[def.key] = qaThreads;
      console.log(`Thread group ${def.key} (${def.category}): ${qaThreads.length} thread(s)`);
      continue;
    }

    if (def.listAll) {
      // Announcement subcategories are real GitHub categories
      // (def.categories, e.g. Releases/Documentation/Announcements);
      // the site displays only the latest thread across all of them.
      const wantedCategories = new Set(
        (def.categories && def.categories.length ? def.categories : [def.category])
          .filter(Boolean)
          .map((c) => String(c).toLowerCase())
      );
      const summaries = all
        .filter((d) => wantedCategories.has(String(d.category?.name || '').toLowerCase()))
        .slice(-(def.limit || ANNOUNCEMENTS_LIMIT));
      const shaped = [];
      for (const s of summaries) {
        shaped.push(await shapeThread(s));
      }
      threads[def.key] = shaped;
      console.log(
        `Thread group ${def.key} (${[...wantedCategories].join(', ')}): ${shaped.length} thread(s)`
      );
      continue;
    }

    const summary = all.find(
      (d) =>
        d.title === def.title &&
        String(d.category?.name || '').toLowerCase() === String(def.category).toLowerCase()
    );
    if (!summary) {
      throw new Error(
        `Thread "${def.title}" (${def.category}) not found on ${PORTAL_CONFIG.giscus.repo}. Refusing to guess or create a duplicate.`
      );
    }
    threads[def.key] = await shapeThread(summary);
    console.log(`Thread ${def.key}: #${summary.number} "${summary.title}" (${summary.category?.name})`);
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    threads,
  };

  if (DRY_RUN) {
    console.log(`[dry-run] Would write ${OUT_FILE} (${Object.keys(threads).join(', ')}). Nothing written.`);
  } else {
    fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
    fs.writeFileSync(OUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(
      `Wrote data/discussions.json (${cleanedCount} bod${cleanedCount === 1 ? 'y' : 'ies'} cleaned).`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
