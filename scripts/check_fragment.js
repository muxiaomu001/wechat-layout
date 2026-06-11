#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/check_fragment.js <wechat-copy-fragment.html>");
  process.exit(1);
}

const html = fs.readFileSync(path.resolve(file), "utf8");
const forbiddenTags = ["script", "style", "link", "iframe", "svg", "canvas", "video", "html", "head", "body", "main"];
const riskyStyles = ["display:flex", "display: flex", "display:grid", "display: grid", "position:fixed", "position: fixed", "position:sticky", "position: sticky"];
const findings = [];

for (const tag of forbiddenTags) {
  const pattern = new RegExp(`<\\/?${tag}\\b`, "i");
  if (pattern.test(html)) findings.push(`Forbidden tag: <${tag}>`);
}

for (const style of riskyStyles) {
  if (html.includes(style)) findings.push(`Risky style: ${style}`);
}

const idCount = (html.match(/\sid=/g) || []).length;
const classCount = (html.match(/\sclass=/g) || []).length;
if (idCount) findings.push(`Avoid id attributes in fragment: ${idCount}`);
if (classCount) findings.push(`Avoid class attributes in fragment: ${classCount}`);

if (findings.length) {
  console.log("Compatibility check failed:");
  for (const item of findings) console.log(`- ${item}`);
  process.exit(1);
}

console.log("Compatibility check passed.");

