/**
 * HELIX Origin release announcer (standard: hub discussion routing).
 *
 * For every active org repo that is not excluded in assets/js/config.js,
 * fetch its latest stable (non-draft, non-prerelease) GitHub release and
 * create its OWN discussion thread in the Releases announcement
 * subcategory (real GitHub category; falls back to Announcements
 * until Releases exists — HELIX-Origin-Dev/.github; title = release
 * name), unless that release
 * was already announced. The portal links the thread from the release
 * card; comments on the thread are the release discussion.
 *
 * Dedupe is title/marker/URL based, so re-runs are idempotent: a release
 * is skipped when an Announcement thread with its exact release-name
 * title (or containing its URL) already exists, or when any legacy
 * Guestbook comment contains the announcement marker
 * (`<!-- helix-release-announce:owner/repo@tag -->`) or the release URL.
 * Drafts and prereleases are never announced. On the first run each
 * project's current latest stable release gets a thread once, except
 * releases previously announced in the legacy guestbook (deduped).
 *
 * Usage:
 *   node scripts/announce-releases.mjs            # announce missing releases
 *   node scripts/announce-releases.mjs --dry-run  # report only, post nothing
 *
 * Requires a token (GH_TOKEN / PAT_TOKEN / GITHUB_TOKEN) that can write
 * Discussions comments in HELIX-Origin-Dev/.github. In CI the hub repo's
 * PAT_TOKEN secret provides this; never commit tokens.
 */
import { PORTAL_CONFIG } from '../assets/js/config.js';

const DRY_RUN = process.argv.includes('--dry-run');
// Modes (env ANNOUNCE_MODE):
//  - release (default): latest stable release per org repo -> Releases
//    subcategory. Targeted via ANNOUNCE_REPO (+ optional ANNOUNCE_TAG)
//    for per-repo release workflows; scheduled runs announce all repos.
//  - docs: one Documentation-subcategory thread per docs push
//    (ANNOUNCE_REPO / ANNOUNCE_SHA / ANNOUNCE_MESSAGE / ANNOUNCE_URL).
//  - news: manual eligible-update announcement (ANNOUNCE_TITLE /
//    ANNOUNCE_BODY / ANNOUNCE_ID) -> News subcategory.
// All modes fall back to the Announcements category until the
// preferred GitHub subcategory exists, and dedupe across every
// announcement subcategory.
const MODE = String(process.env.ANNOUNCE_MODE || 'release').toLowerCase();
const ONLY_REPO = String(process.env.ANNOUNCE_REPO || '').trim();
const ONLY_TAG = String(process.env.ANNOUNCE_TAG || '').trim();
const TOKEN = process.env.GH_TOKEN || process.env.PAT_TOKEN || process.env.GITHUB_TOKEN || '';
const API_BASE = 'https://api.github.com';
const ORG = PORTAL_CONFIG.orgLogin;
const EXCLUDED = new Set(PORTAL_CONFIG.excludedRepos.map((r) => r.toLowerCase()));
const SUMMARY_MAX = 220;

if (PORTAL_CONFIG.releaseAnnouncements && PORTAL_CONFIG.releaseAnnouncements.enabled === false) {
  console.log('Release announcements disabled in config (releaseAnnouncements.enabled=false). Nothing to do.');
  process.exit(0);
}
if (!TOKEN) {
  console.error('No token available. Set GH_TOKEN / PAT_TOKEN / GITHUB_TOKEN.');
  process.exit(1);
}

async function ghRest(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'HELIX-Origin-Portal-Announcer/1.0',
    Authorization: `Bearer ${TOKEN}`,
  };
  const res = await fetch(url, { headers });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub API HTTP ${res.status} for ${url}`);
  return res.json();
}

async function ghGraphQL(query, variables = {}) {
  const res = await fetch(`${API_BASE}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'HELIX-Origin-Portal-Announcer/1.0',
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

function extractSummary(body) {
  if (!body) return '';
  const lines = String(body).split(/\r?\n/).map((l) => l.trim());
  // Prefer the release body's blockquote summary (Electron release notes format).
  const quote = lines.find((l) => l.startsWith('>') && l.replace(/^>\s*/, '').length > 10);
  let text = quote ? quote.replace(/^>\s*/, '') : '';
  if (!text) {
    // Fallback: first prose line that is not a heading, table, hr, or changelog-only line.
    text =
      lines.find(
        (l) =>
          l.length > 20 &&
          !l.startsWith('#') &&
          !l.startsWith('|') &&
          !l.startsWith('---') &&
          !l.startsWith('**Full Changelog**') &&
          !l.startsWith('<!--')
      ) || '';
  }
  text = text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  if (text.length > SUMMARY_MAX) text = `${text.slice(0, SUMMARY_MAX - 1).trimEnd()}…`;
  return text;
}

async function findGuestbookDiscussion(owner, name, title) {
  const query = `
    query($owner: String!, $name: String!, $cursor: String) {
      repository(owner: $owner, name: $name) {
        discussions(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {
          pageInfo { hasNextPage endCursor }
          nodes { id number title url }
        }
      }
    }`;
  let cursor = null;
  for (;;) {
    const data = await ghGraphQL(query, { owner, name, cursor });
    const conn = data?.repository?.discussions;
    const hit = (conn?.nodes || []).find((d) => d.title === title);
    if (hit) return hit;
    if (!conn?.pageInfo?.hasNextPage) return null;
    cursor = conn.pageInfo.endCursor;
  }
}

async function fetchAllDiscussions(owner, name) {
  const query = `
    query($owner: String!, $name: String!, $cursor: String) {
      repository(owner: $owner, name: $name) {
        discussions(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {
          pageInfo { hasNextPage endCursor }
          nodes { id number title url body category { name } }
        }
      }
    }`;
  const all = [];
  let cursor = null;
  for (;;) {
    const data = await ghGraphQL(query, { owner, name, cursor });
    const conn = data?.repository?.discussions;
    for (const d of conn?.nodes || []) all.push(d);
    if (!conn?.pageInfo?.hasNextPage) return all;
    cursor = conn.pageInfo.endCursor;
  }
}

async function fetchDiscussionCommentBodies(discussionId) {
  const query = `
    query($id: ID!, $cursor: String) {
      node(id: $id) {
        ... on Discussion {
          comments(first: 100, after: $cursor) {
            pageInfo { hasNextPage endCursor }
            nodes { body }
          }
        }
      }
    }`;
  const bodies = [];
  let cursor = null;
  for (;;) {
    const data = await ghGraphQL(query, { id: discussionId, cursor });
    const conn = data?.node?.comments;
    for (const c of conn?.nodes || []) bodies.push(String(c.body || ''));
    if (!conn?.pageInfo?.hasNextPage) return bodies;
    cursor = conn.pageInfo.endCursor;
  }
}

function buildAnnouncementBody({ repoName, displayName, release }) {
  const marker = `<!-- helix-release-announce:${ORG}/${repoName}@${release.tagName} -->`;
  const summary = extractSummary(release.body) || `${displayName} ${release.tagName} is now available.`;
  const assets = (release.assets || []).filter(
    (a) => !/builder-debug\.yml$|\.blockmap$|^latest.*\.yml$/i.test(a.name || '')
  );
  const totalDownloads = (release.assets || []).reduce((sum, a) => sum + (a.download_count || 0), 0);
  const releasedDate = (release.publishedAt || '').slice(0, 10);
  // No role badge in the body: the portal renders the author's highest
  // actual role/group as a header pill from generated discussion data
  // (scripts/generate-guestbook.mjs).
  return [
    marker,
    `## 🚀 ${release.name} is out!`,
    '',
    summary,
    '',
    `**Released:** ${releasedDate} · **Assets:** ${assets.length} · **Downloads:** ${totalDownloads}`,
    '',
    `👉 [View the release](${release.htmlUrl}) and grab the latest build.`,
  ].join('\n');
}

async function fetchRepositoryCategories(owner, name) {
  const data = await ghGraphQL(
    `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        id
        discussionCategories(first: 50) { nodes { id name } }
      }
    }`,
    { owner, name }
  );
  return {
    repositoryId: data?.repository?.id || null,
    categories: data?.repository?.discussionCategories?.nodes || [],
  };
}

/** Docs/news standalone announcements (event-driven from sender
 *  workflows in each project repo via workflow_dispatch inputs). */
async function announceStandalone() {
  const [discussionsOwner, discussionsRepo] = String(PORTAL_CONFIG.giscus.repo).split('/');
  const raConfig = PORTAL_CONFIG.releaseAnnouncements || {};
  const fallbackCategory = raConfig.category || 'Announcements';
  const announcementCategoryNames = new Set(
    [...(raConfig.categories || []), fallbackCategory].filter(Boolean).map((c) => String(c).toLowerCase())
  );

  let preferredCategory;
  let title;
  let body;
  let marker;
  let dedupeByTitleInCategory = null;

  if (MODE === 'docs') {
    const repoName = ONLY_REPO;
    if (!repoName) throw new Error('docs mode requires ANNOUNCE_REPO.');
    const sha = String(process.env.ANNOUNCE_SHA || '').trim();
    const meta = PORTAL_CONFIG.repoMeta[repoName] || {};
    const displayName = meta.displayName || repoName;
    const message =
      String(process.env.ANNOUNCE_MESSAGE || 'Documentation updated').split(/\r?\n/)[0].trim() ||
      'Documentation updated';
    const commitUrl =
      String(process.env.ANNOUNCE_URL || '').trim() ||
      (sha ? `https://github.com/${ORG}/${repoName}/commit/${sha}` : '');
    marker = `helix-docs-announce:${ORG}/${repoName}@${sha || 'unknown'}`;
    title = `Documentation: ${displayName} docs updated${sha ? ` (${sha.slice(0, 7)})` : ''}`;
    preferredCategory = 'Documentation';
    dedupeByTitleInCategory = 'documentation';
    body = [
      `<!-- ${marker} -->`,
      `## 📚 ${displayName} documentation updated`,
      '',
      message,
      '',
      commitUrl ? `**Commit:** ${commitUrl}` : '',
      meta.docsUrl ? `**Docs:** ${meta.docsUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  } else {
    // news
    title = String(process.env.ANNOUNCE_TITLE || '').trim();
    const text = String(process.env.ANNOUNCE_BODY || '').trim();
    const announcementId = String(process.env.ANNOUNCE_ID || '').trim();
    if (!title || !text || !announcementId) {
      throw new Error('news mode requires ANNOUNCE_TITLE, ANNOUNCE_BODY and ANNOUNCE_ID.');
    }
    marker = `helix-news-announce:${announcementId}`;
    preferredCategory = 'News';
    dedupeByTitleInCategory = 'news';
    body = [`<!-- ${marker} -->`, `## ${title}`, '', text].join('\n');
  }

  const { repositoryId, categories } = await fetchRepositoryCategories(discussionsOwner, discussionsRepo);
  const category =
    categories.find((x) => String(x.name).toLowerCase() === preferredCategory.toLowerCase()) ||
    categories.find((x) => String(x.name).toLowerCase() === fallbackCategory.toLowerCase());
  if (!repositoryId || !category) {
    throw new Error(
      `Neither preferred subcategory "${preferredCategory}" nor fallback "${fallbackCategory}" (or repository id) found on ${PORTAL_CONFIG.giscus.repo}.`
    );
  }

  const allDiscussions = await fetchAllDiscussions(discussionsOwner, discussionsRepo);
  const pool = allDiscussions.filter((d) =>
    announcementCategoryNames.has(String(d.category?.name || '').toLowerCase())
  );
  const already = pool.some(
    (d) =>
      String(d.body || '').includes(marker) ||
      (String(d.title || '') === title &&
        String(d.category?.name || '').toLowerCase() === dedupeByTitleInCategory)
  );
  if (already) {
    console.log(`SKIP (already announced): ${title}`);
    return;
  }

  if (DRY_RUN) {
    console.log(`WOULD CREATE DISCUSSION [${category.name}]: ${title}\n---\n${body}\n---`);
    return;
  }
  const mutation = `
    mutation($repositoryId: ID!, $categoryId: ID!, $title: String!, $body: String!) {
      createDiscussion(input: {
        repositoryId: $repositoryId,
        categoryId: $categoryId,
        title: $title,
        body: $body
      }) {
        discussion { id number title url }
      }
    }`;
  const data = await ghGraphQL(mutation, {
    repositoryId,
    categoryId: category.id,
    title,
    body,
  });
  console.log(`CREATED [${category.name}]: ${title} -> ${data.createDiscussion.discussion.url}`);
}

async function main() {
  if (MODE === 'docs' || MODE === 'news') {
    await announceStandalone();
    return;
  }
  if (MODE !== 'release') {
    throw new Error(`Unknown ANNOUNCE_MODE "${MODE}" (expected release|docs|news).`);
  }
  const [discussionsOwner, discussionsRepo] = String(PORTAL_CONFIG.giscus.repo).split('/');
  const guestbookTitle = PORTAL_CONFIG.giscus.term;
  const guestbook = await findGuestbookDiscussion(discussionsOwner, discussionsRepo, guestbookTitle);
  if (!guestbook) {
    throw new Error(
      `Guestbook discussion "${guestbookTitle}" not found in ${PORTAL_CONFIG.giscus.repo}. ` +
        'Open the portal Guestbook & Comments section once so giscus creates the thread, then re-run.'
    );
  }
  console.log(
    `Guestbook thread: #${guestbook.number} "${guestbook.title}" (${guestbook.url})${DRY_RUN ? ' [dry-run]' : ''}`
  );

  const existingBodies = await fetchDiscussionCommentBodies(guestbook.id);

  const rawRepos = await ghRest(
    `${API_BASE}/orgs/${encodeURIComponent(ORG)}/repos?type=public&sort=updated&per_page=100`
  );
  const active = (rawRepos || []).filter(
    (r) => !EXCLUDED.has(String(r.name).toLowerCase()) && !r.archived && !r.disabled
  );

  const candidates = [];
  const repoPool = ONLY_REPO
    ? active.filter((r) => String(r.name).toLowerCase() === ONLY_REPO.toLowerCase())
    : active;
  if (ONLY_REPO && !repoPool.length) {
    throw new Error(`Targeted repo "${ONLY_REPO}" not found among active org repos.`);
  }
  for (const repo of repoPool) {
    const rel =
      ONLY_REPO && ONLY_TAG
        ? await ghRest(
            `${API_BASE}/repos/${encodeURIComponent(ORG)}/${encodeURIComponent(repo.name)}/releases/tags/${encodeURIComponent(ONLY_TAG)}`
          )
        : await ghRest(
            `${API_BASE}/repos/${encodeURIComponent(ORG)}/${encodeURIComponent(repo.name)}/releases/latest`
          );
    if (!rel || rel.draft || rel.prerelease) continue; // stable releases only
    const meta = PORTAL_CONFIG.repoMeta[repo.name] || {};
    candidates.push({
      repoName: repo.name,
      displayName: meta.displayName || repo.name,
      release: {
        name: rel.name || rel.tag_name,
        tagName: rel.tag_name,
        publishedAt: rel.published_at || rel.created_at,
        htmlUrl: rel.html_url,
        body: rel.body || '',
        assets: rel.assets || [],
      },
    });
  }
  // Chronological order so a first-run backfill reads oldest → newest.
  candidates.sort((a, b) => Date.parse(a.release.publishedAt || 0) - Date.parse(b.release.publishedAt || 0));

  // One discussion thread per release in the Releases announcement
  // subcategory (a real GitHub Discussions category), falling back to
  // the Announcements category until that subcategory exists. Routed
  // deterministically by exact release-name title. Dedupe covers
  // threads in ALL announcement subcategories plus legacy guestbook
  // comments.
  const raConfig = PORTAL_CONFIG.releaseAnnouncements || {};
  const preferredCategory = raConfig.preferredCategory || 'Releases';
  const fallbackCategory = raConfig.category || 'Announcements';
  const announcementCategories = new Set(
    [...(raConfig.categories || []), preferredCategory, fallbackCategory]
      .filter(Boolean)
      .map((c) => String(c).toLowerCase())
  );
  const repoMetaGraphQL = await ghGraphQL(
    `query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        id
        discussionCategories(first: 50) { nodes { id name } }
      }
    }`,
    { owner: discussionsOwner, name: discussionsRepo }
  );
  const repositoryId = repoMetaGraphQL?.repository?.id;
  const allCategories = repoMetaGraphQL?.repository?.discussionCategories?.nodes || [];
  const announcementsCat =
    allCategories.find((x) => String(x.name).toLowerCase() === preferredCategory.toLowerCase()) ||
    allCategories.find((x) => String(x.name).toLowerCase() === fallbackCategory.toLowerCase());
  if (!repositoryId || !announcementsCat) {
    throw new Error(
      `Neither preferred announcement subcategory "${preferredCategory}" nor fallback "${fallbackCategory}" (or repository id) found on ${PORTAL_CONFIG.giscus.repo}.`
    );
  }
  const allDiscussions = await fetchAllDiscussions(discussionsOwner, discussionsRepo);
  const announcementThreads = allDiscussions.filter((d) =>
    announcementCategories.has(String(d.category?.name || '').toLowerCase())
  );
  console.log(
    `Announcements category: ${announcementsCat.name} (${announcementThreads.length} existing thread(s) across subcategories)`
  );

  const mutation = `
    mutation($repositoryId: ID!, $categoryId: ID!, $title: String!, $body: String!) {
      createDiscussion(input: {
        repositoryId: $repositoryId,
        categoryId: $categoryId,
        title: $title,
        body: $body
      }) {
        discussion { id number title url }
      }
    }`;

  let posted = 0;
  let skipped = 0;
  let failed = 0;
  for (const c of candidates) {
    const marker = `helix-release-announce:${ORG}/${c.repoName}@${c.release.tagName}`;
    const alreadyLegacy = existingBodies.some((b) => b.includes(marker) || b.includes(c.release.htmlUrl));
    const alreadyThread =
      announcementThreads.some((d) => d.title === c.release.name) ||
      announcementThreads.some((d) => String(d.body || '').includes(c.release.htmlUrl));
    if (alreadyLegacy || alreadyThread) {
      skipped += 1;
      console.log(`SKIP (already announced): ${c.repoName} ${c.release.tagName}`);
      continue;
    }
    const body = buildAnnouncementBody(c);
    if (DRY_RUN) {
      announcementThreads.push({ title: c.release.name, body }); // keep dedupe accurate within this run
      posted += 1;
      console.log(`WOULD CREATE DISCUSSION: ${c.release.name}\n---\n${body}\n---`);
      continue;
    }
    try {
      const data = await ghGraphQL(mutation, {
        repositoryId,
        categoryId: announcementsCat.id,
        title: c.release.name,
        body,
      });
      announcementThreads.push({ title: c.release.name, body }); // keep dedupe accurate within this run
      posted += 1;
      console.log(`CREATED: ${c.repoName} ${c.release.tagName} -> ${data.createDiscussion.discussion.url}`);
    } catch (err) {
      failed += 1;
      console.error(`FAILED: ${c.repoName} ${c.release.tagName}: ${err.message}`);
    }
  }

  console.log(
    `${DRY_RUN ? 'Dry-run complete' : 'Announcement pass complete'}: ${posted} ${DRY_RUN ? 'to post' : 'posted'}, ${skipped} already announced, ${failed} failed.`
  );
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
