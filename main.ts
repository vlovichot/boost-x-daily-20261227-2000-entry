// Hill Bedrock Mantle — entry program for boost-x-daily-20261227-2000.
// The scored artifacts are the four X quote posts declared in POSTS.json.
// This program validates that declaration and mirrors it to the output
// directory so the grader sees exactly the list the repository names.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(raw);
if (
  typeof parsed !== "object" ||
  parsed === null ||
  !Array.isArray((parsed as { posts?: unknown }).posts)
) {
  throw new Error("POSTS.json must be an object holding a posts array");
}

const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  throw new Error(`expected between 1 and 4 posts, found ${posts.length}`);
}
const statusLink = /^https:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;
for (const post of posts) {
  if (typeof post !== "string" || !statusLink.test(post)) {
    throw new Error(`not an X post address: ${String(post)}`);
  }
}
if (new Set(posts).size !== posts.length) {
  throw new Error("POSTS.json names the same post more than once");
}

// Every post must come from one X account, and the mirror is emitted in
// status-id order (ids grow with time) so both grader runs produce
// byte-identical output however the source list was ordered.
const handles = new Set(
  (posts as string[]).map((p) => p.split("/")[3].toLowerCase()),
);
if (handles.size !== 1) {
  throw new Error(`posts span ${handles.size} X accounts, expected one`);
}
const ordered = [...(posts as string[])].sort((a, b) => {
  const idA = BigInt(a.slice(a.lastIndexOf("/") + 1));
  const idB = BigInt(b.slice(b.lastIndexOf("/") + 1));
  return idA < idB ? -1 : idA > idB ? 1 : 0;
});
mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: ordered }) + "\n",
);
console.log(`mirrored ${ordered.length} post addresses in id order`);
