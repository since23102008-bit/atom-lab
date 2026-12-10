/**
 * Validates data/questions.json before anything ships.
 * Usage: node scripts/validate-questions.mjs [path]
 * Exit code 1 on any problem, with a list of them.
 */

import { readFile } from 'node:fs/promises';

const file = process.argv[2] || 'data/questions.json';
const raw = JSON.parse(await readFile(file, 'utf8'));
const problems = [];
const ids = new Set();

const isText = (value) => value && typeof value.ar === 'string' && value.ar.trim() && typeof value.en === 'string' && value.en.trim();

if (!Array.isArray(raw)) problems.push('questions.json must be an array');

for (const [index, question] of raw.entries()) {
  const where = `#${index} (${question.id || 'no id'})`;

  if (!question.id) problems.push(`${where}: missing id`);
  else if (ids.has(question.id)) problems.push(`${where}: duplicate id`);
  else ids.add(question.id);

  if (!isText(question.prompt)) problems.push(`${where}: prompt needs non-empty ar and en`);
  if (!isText(question.explanation)) problems.push(`${where}: explanation needs non-empty ar and en`);
  if (![1, 2, 3].includes(question.difficulty)) problems.push(`${where}: difficulty must be 1, 2 or 3`);
  if (!['mcq', 'tf', 'find-error', 'guess'].includes(question.type)) problems.push(`${where}: unknown type ${question.type}`);
  if (!Array.isArray(question.options) || question.options.length < 2) {
    problems.push(`${where}: needs at least two options`);
    continue;
  }
  question.options.forEach((option, optionIndex) => {
    if (!isText(option)) problems.push(`${where}: option ${optionIndex} needs ar and en`);
  });
  if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= question.options.length) {
    problems.push(`${where}: correctIndex out of range`);
  }
  const seen = new Set(question.options.map((option) => `${option.ar?.trim()}|${option.en?.trim()}`));
  if (seen.size !== question.options.length) problems.push(`${where}: duplicate options`);
  if (typeof question.reviewed !== 'boolean') problems.push(`${where}: reviewed must be true or false`);
  if (!Array.isArray(question.tags)) problems.push(`${where}: tags must be an array`);
}

if (problems.length) {
  console.error(`validate-questions: ${problems.length} problem(s) in ${file}`);
  problems.forEach((problem) => console.error(` - ${problem}`));
  process.exit(1);
}

console.log(`validate-questions: OK — ${raw.length} questions, ${ids.size} unique ids`);
