import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const items = JSON.parse(
  readFileSync(new URL("../src/data/saja-60.json", import.meta.url), "utf8"),
);
assert.equal(items.length, 60);
assert.equal(new Set(items.map((item) => item.youtubeId)).size, 60);
for (const [index, item] of items.entries()) {
  const id = index + 1;
  assert.equal(item.id, id);
  assert.equal(item.code, String(id).padStart(2, "0"));
  assert.equal(item.pack, Math.floor(index / 12) + 1);
  assert.match(item.youtubeId, /^[A-Za-z0-9_-]{11}$/);
  assert.equal(
    item.youtubeUrl,
    `https://www.youtube.com/shorts/${item.youtubeId}`,
  );
  assert.equal(item.hanjaChars.map((part) => part.char).join(""), item.hanja);
  assert.equal(item.hanjaChars.length, id === 12 || id === 29 ? 6 : 4);
  assert.equal(item.meaningParts.length, 2);
  assert.equal(
    item.meaningParts.map((part) => part.hanja).join(""),
    item.hanja,
  );
  assert.ok(
    item.story.length >= 2 &&
      item.summary &&
      item.tableQuestion &&
      item.tableMission,
  );
  assert.equal(item.quiz.choices.length, 4);
  assert.equal(new Set(item.quiz.choices).size, 4);
  assert.ok(item.quiz.choices.includes(item.title));
  assert.equal(item.quiz.answer, item.title);
  assert.ok(item.quiz.hintInitial.length >= 4);
}
console.log("60편 데이터 구조·영상 ID·퀴즈 선택지 검증 완료");
