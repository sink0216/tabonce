import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeUrl,
  isHostnameWhitelisted,
  normalizeHostname,
} from "../src/shared/url-normalizer.js";

test("Feishu / Lark strips tracking params & anchors while excluding folders", () => {
  const a = analyzeUrl(
    "https://bytedance.feishu.cn/docx/AbCdEf12345?from=from_copylink&ccm_open_type=1#block12"
  );
  const b = analyzeUrl(
    "https://myteam.feishu.cn/docx/AbCdEf12345?utm_source=im"
  );
  assert.equal(a.eligible, true);
  assert.equal(a.isDocPlatform, true);
  assert.equal(a.canonicalKey, b.canonicalKey);

  const larkDrive = analyzeUrl(
    "https://company.larkoffice.com/drive/file/FileToken99?from=share"
  );
  assert.equal(larkDrive.eligible, true);
  assert.equal(larkDrive.canonicalKey, "feishu:larkoffice.com:file:FileToken99");

  const folder = analyzeUrl("https://myteam.feishu.cn/drive/folder/fld123");
  // Folder does not match doc rule, so in docs_only it is ineligible
  assert.equal(
    analyzeUrl("https://myteam.feishu.cn/drive/folder/fld123", {
      scope: "docs_only",
    }).eligible,
    false
  );
  assert.equal(folder.isDocPlatform, false);
});

test("Notion extracts 32-hex ID from slug and ?p= parameter", () => {
  const slugUrl = analyzeUrl(
    "https://www.notion.so/workspace/Product-Spec-0123456789abcdef0123456789abcdef?pvs=4#heading"
  );
  const sidePeekUrl = analyzeUrl(
    "https://team.notion.site/db?v=999&p=0123456789abcdef0123456789abcdef&pm=s"
  );
  assert.equal(slugUrl.eligible, true);
  assert.equal(slugUrl.canonicalKey, "notion:page:0123456789abcdef0123456789abcdef");
  assert.equal(slugUrl.canonicalKey, sidePeekUrl.canonicalKey);
});

test("Google Docs & Drive merge /edit /view and ignore /copy", () => {
  const editUrl = analyzeUrl(
    "https://docs.google.com/document/d/1UtvywExgBme4TzYpZ1Db1_DQwS0oukO-lq4jM6rZUY0/edit?usp=sharing#heading=h.123"
  );
  const viewUrl = analyzeUrl(
    "https://docs.google.com/document/u/1/d/1UtvywExgBme4TzYpZ1Db1_DQwS0oukO-lq4jM6rZUY0/view"
  );
  assert.equal(editUrl.eligible, true);
  assert.equal(editUrl.canonicalKey, viewUrl.canonicalKey);

  const copyUrl = analyzeUrl(
    "https://docs.google.com/document/d/1UtvywExgBme4TzYpZ1Db1_DQwS0oukO-lq4jM6rZUY0/copy",
    { scope: "docs_only" }
  );
  assert.equal(copyUrl.eligible, false);

  const driveFile = analyzeUrl(
    "https://drive.google.com/file/d/DriveId_01/view?usp=drive_link"
  );
  assert.equal(driveFile.canonicalKey, "gdrive:file:DriveId_01");
});

test("Figma unifies /file and /design while keeping /proto distinct", () => {
  const fileUrl = analyzeUrl("https://www.figma.com/file/abc123XYZ/Design-System?t=1");
  const designUrl = analyzeUrl("https://figma.com/design/abc123XYZ/Design-System?node-id=1-2");
  const protoUrl = analyzeUrl("https://www.figma.com/proto/abc123XYZ/Design-System");

  assert.equal(fileUrl.canonicalKey, designUrl.canonicalKey);
  assert.notEqual(designUrl.canonicalKey, protoUrl.canonicalKey);
});

test("GitHub normalizes issues, PRs, keeps PR /files distinct, and ignores blob line hashes", () => {
  const prMain = analyzeUrl("https://github.com/vercel/next.js/pull/12345");
  const prFiles = analyzeUrl("https://github.com/vercel/next.js/pull/12345/files");
  assert.equal(prMain.canonicalKey, "github:vercel/next.js/pull/12345");
  assert.equal(prFiles.canonicalKey, "github:vercel/next.js/pull/12345/files");

  const blobA = analyzeUrl("https://github.com/org/repo/blob/main/src/index.ts#L10-L20");
  const blobB = analyzeUrl("https://github.com/org/repo/blob/main/src/index.ts#L99");
  assert.equal(blobA.canonicalKey, blobB.canonicalKey);

  const settings = analyzeUrl("https://github.com/settings/profile", {
    scope: "docs_only",
  });
  assert.equal(settings.eligible, false);
});

test("Yuque, Tencent Docs, KDocs, Shimo, Atlassian, Linear, Miro, Coda rules work", () => {
  assert.equal(
    analyzeUrl("https://www.yuque.com/team/kb/doc-slug#anchor").canonicalKey,
    "yuque:team/kb/doc-slug"
  );
  assert.equal(
    analyzeUrl("https://docs.qq.com/sheet/DQW12345?tab=BB08J2").canonicalKey,
    "qqdocs:sheet:DQW12345"
  );
  assert.equal(
    analyzeUrl("https://www.kdocs.cn/l/ch123456?from=docs").canonicalKey,
    "kdocs:ch123456"
  );
  assert.equal(
    analyzeUrl("https://shimo.im/docs/ShimoKey99?anchor=1").canonicalKey,
    "shimo:docs:ShimoKey99"
  );
  assert.equal(
    analyzeUrl("https://acme.atlassian.net/wiki/spaces/ENG/pages/445566/Spec").canonicalKey,
    "confluence:acme.atlassian.net:445566"
  );
  assert.equal(
    analyzeUrl("https://acme.atlassian.net/browse/ENG-42").canonicalKey,
    "jira:acme.atlassian.net:ENG-42"
  );
  assert.equal(
    analyzeUrl("https://linear.app/acme/issue/LIN-108/title-slug").canonicalKey,
    "linear:acme:issue:LIN-108"
  );
  assert.equal(
    analyzeUrl("https://miro.com/app/board/uXjVN123==/?share_link_id=9").canonicalKey,
    "miro:board:uXjVN123"
  );
  assert.equal(
    analyzeUrl("https://coda.io/d/Roadmap_dAbC12345/Overview").canonicalKey,
    "coda:doc:AbC12345"
  );
});

test("Generic URL normalization strips tracking params, sorts query, and preserves #/ SPA routes", () => {
  const a = analyzeUrl("https://example.com/article/?b=2&utm_source=x&a=1#section");
  const b = analyzeUrl("https://example.com/article?a=1&b=2&fbclid=zzz");
  assert.equal(a.canonicalKey, b.canonicalKey);

  const spa1 = analyzeUrl("https://app.example.com/#/dashboard");
  const spa2 = analyzeUrl("https://app.example.com/#/settings");
  assert.notEqual(spa1.canonicalKey, spa2.canonicalKey);
});

test("Excludes OAuth, login, checkout, and chrome:// URLs", () => {
  assert.equal(analyzeUrl("chrome://extensions").eligible, false);
  assert.equal(analyzeUrl("https://accounts.google.com/o/oauth2/auth").eligible, false);
  assert.equal(analyzeUrl("https://shop.example.com/checkout/step-1").eligible, false);
  assert.equal(analyzeUrl("https://example.com/login?next=/doc").eligible, false);
});

test("Whitelist hostname normalization and subdomain matching", () => {
  assert.equal(normalizeHostname("https://www.Notion.so/page"), "notion.so");
  assert.equal(isHostnameWhitelisted("team.feishu.cn", ["feishu.cn"]), true);
  assert.equal(isHostnameWhitelisted("docs.google.com", ["feishu.cn"]), false);
});
