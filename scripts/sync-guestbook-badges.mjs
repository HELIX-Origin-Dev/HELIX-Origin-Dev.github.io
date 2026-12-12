/**
 * HELIX Origin Guestbook role-badge sync (hybrid badge standard).
 *
 * GitHub Discussions has an Admin-alias posting mode ("Post as Admin"),
 * but the GraphQL API does not expose that choice: authorAssociation is
 * still MEMBER and there is no alias field (verified by schema
 * introspection). The hosted giscus widget therefore shows its plain
 * association pill ("Member") for every comment, including official
 * admin ones.
 *
 * Hybrid fix: resolve each comment author's *highest actual role/group*
 * with the elevated PAT_TOKEN from authoritative GitHub data — org
 * membership role, org team memberships, repo permission on the
 * discussions repo, and authorAssociation as fallback — then sync a
 * badge line naming that exact role into the comment body:
 *
 *   <!-- helix-role-badge:admin -->
 *   > 🛡️ **HELIX Origin Admin**
 *
 * No logins are hardcoded and no role is invented: a commenter with no
 * org/repo role gets no badge (and a stale badge is removed if their
 * resolved role changes). The announcer (scripts/announce-releases.mjs)
 * posts without a badge; this job adds the actual one in the same
 * scheduled workflow. Site-side, the custom giscus themes hide the
 * default association pill entirely, so the synced line is the only
 * badge shown. A commenter can opt out per comment with
 * <!-- helix-role-badge:off --> anywhere in the body.
 *
 * Role precedence (highest wins):
 *   org admin / repo admin / OWNER        -> Admin (OWNER association: Owner)
 *   HELIX Administrators team             -> HELIX Administrators
 *   repo permission maintain              -> Maintainer
 *   HELIX Maintainers team                -> HELIX Maintainers
 *   HELIX Moderators team                 -> HELIX Moderators
 *   org member                            -> Member
 *   repo permission write/triage/read     -> Write / Triage / Read
 *   HELIX Contributors team               -> HELIX Contributors
 *   COLLABORATOR association (fallback)   -> Collaborator
 * Other teams rank between Moderators and Contributors.
 *
 * Usage:
 *   node scripts/sync-guestbook-badges.mjs            # sync badges
 *   node scripts/sync-guestbook-badges.mjs --dry-run  # report only
 *
 * Requires GH_TOKEN / PAT_TOKEN / GITHUB_TOKEN with org read + discussion
 * comment edit rights on HELIX-Origin-Dev/.github (org PAT in CI).
 */
import { PORTAL_CONFIG } from '../assets/js/config.js';

const DRY_RUN = process.argv.includes('--dry-run');
const TOKEN = process.env.GH_TOKEN || process.env.PAT_TOKEN || process.env.GITHUB_TOKEN || '';
const API_BASE = 'https://api.github.com';
const ORG = PORTAL_CONFIG.orgLogin;
const [DISCUSSIONS_OWNER, DISCUSSIONS_REPO] = String(PORTAL_CONFIG.giscus.repo).split('/');

if (PORTAL_CONFIG.commentBadges && PORTAL_CONFIG.commentBadges.enabled === false) {
  console.log('Guestbook role badges disabled in config (commentBadges.enabled=false). Nothing to do.');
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
      'User-Agent': 'HELIX-Origin-Portal-BadgeSync/1.0',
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
      'User-Agent': 'HELIX-Origin-Portal-BadgeSync/1.0',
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

const slugify = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const badgeMarker = (label) => `<!-- helix-role-badge:${slugify(label)} -->`;
const badgeLine = (label) =>
  `> 🛡️ **${label.startsWith('HELIX ') ? label : `HELIX Origin ${label}`}**`;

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

/** Resolve the highest actual role/group label for a login, or null when they hold none. */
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

/** Remove an existing synced badge block (marker + following HELIX blockquote line). */
function stripBadge(body) {
  const lines = String(body).replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (/^<!-- helix-role-badge:(?!off)[a-z0-9-]+ -->$/.test(lines[i].trim())) {
      if (i + 1 < lines.length && /^>\s*.*HELIX/.test(lines[i + 1].trim())) i += 1; // drop badge line too
      continue;
    }
    out.push(lines[i]);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Insert the badge block after any leading HTML comment lines (e.g. announcer marker). */
function withBadge(body, label) {
  const lines = String(body).split('\n');
  let idx = 0;
  while (idx < lines.length && lines[idx].trim().startsWith('<!--')) idx += 1;
  const head = lines.slice(0, idx);
  const tail = lines.slice(idx);
  while (tail.length && tail[0].trim() === '') tail.shift();
  return [...head, badgeMarker(label), badgeLine(label), '', ...tail].join('\n');
}

async function fetchGuestbookComments() {
  const findQuery = `
    query($owner: String!, $name: String!, $cursor: String) {
      repository(owner: $owner, name: $name) {
        discussions(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {
          pageInfo { hasNextPage endCursor }
          nodes { id number title }
        }
      }
    }`;
  let cursor = null;
  let discussion = null;
  for (;;) {
    const data = await ghGraphQL(findQuery, {
      owner: DISCUSSIONS_OWNER,
      name: DISCUSSIONS_REPO,
      cursor,
    });
    const conn = data?.repository?.discussions;
    discussion = (conn?.nodes || []).find((d) => d.title === PORTAL_CONFIG.giscus.term) || null;
    if (discussion || !conn?.pageInfo?.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  if (!discussion) {
    throw new Error(
      `Guestbook discussion "${PORTAL_CONFIG.giscus.term}" not found in ${PORTAL_CONFIG.giscus.repo}.`
    );
  }

  const commentsQuery = `
    query($id: ID!, $cursor: String) {
      node(id: $id) {
        ... on Discussion {
          comments(first: 100, after: $cursor) {
            pageInfo { hasNextPage endCursor }
            nodes {
              id url body authorAssociation
              author { login }
              replies(first: 100) {
                nodes { id url body authorAssociation author { login } }
              }
            }
          }
        }
      }
    }`;
  const all = [];
  cursor = null;
  for (;;) {
    const data = await ghGraphQL(commentsQuery, { id: discussion.id, cursor });
    const conn = data?.node?.comments;
    for (const c of conn?.nodes || []) {
      all.push(c);
      for (const r of c.replies?.nodes || []) all.push(r);
    }
    if (!conn?.pageInfo?.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return { discussion, comments: all };
}

async function main() {
  const { discussion, comments } = await fetchGuestbookComments();
  console.log(
    `Guestbook thread: #${discussion.number} "${discussion.title}" — ${comments.length} comment(s)/replies${DRY_RUN ? ' [dry-run]' : ''}`
  );

  const mutation = `
    mutation($id: ID!, $body: String!) {
      updateDiscussionComment(input: { commentId: $id, body: $body }) {
        comment { id url }
      }
    }`;

  const roleCache = new Map();
  const resolve = async (login, assoc) => {
    const key = `${login}|${assoc}`;
    if (!roleCache.has(key)) roleCache.set(key, await resolveHighestRole(login, assoc));
    return roleCache.get(key);
  };

  let synced = 0;
  let skipped = 0;
  let failed = 0;
  const seen = new Set();
  for (const comment of comments) {
    if (seen.has(comment.id)) continue;
    seen.add(comment.id);
    const login = String(comment.author?.login || '');
    const body = String(comment.body || '');
    if (!login || body.includes('<!-- helix-role-badge:off -->')) {
      skipped += 1;
      continue;
    }

    let label = null;
    try {
      label = await resolve(login, comment.authorAssociation);
    } catch (err) {
      failed += 1;
      console.error(`FAILED role lookup for @${login}: ${err.message}`);
      continue;
    }

    const hasBadge = /helix-role-badge:(?!off)[a-z0-9-]+/.test(body);
    if (!label && !hasBadge) {
      skipped += 1;
      continue;
    }
    if (label && body.includes(badgeMarker(label))) {
      skipped += 1; // already shows the highest actual role
      continue;
    }

    const newBody = label ? withBadge(stripBadge(body), label) : stripBadge(body);
    const action = label ? `BADGE (${label})` : 'REMOVE BADGE (no role)';
    if (DRY_RUN) {
      synced += 1;
      console.log(`WOULD ${action}: @${login} ${comment.url}`);
      continue;
    }
    try {
      const data = await ghGraphQL(mutation, { id: comment.id, body: newBody });
      synced += 1;
      console.log(`${action}: @${login} -> ${data.updateDiscussionComment.comment.url}`);
    } catch (err) {
      failed += 1;
      console.error(`FAILED: @${login} ${comment.url}: ${err.message}`);
    }
  }

  console.log(
    `Badge sync ${DRY_RUN ? 'dry-run complete' : 'complete'}: ${synced} ${DRY_RUN ? 'to update' : 'updated'}, ${skipped} already correct/no role, ${failed} failed.`
  );
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
