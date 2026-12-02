import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { Sequelize, DataTypes } from "sequelize";
import { sqliteDialect } from "../enjoy/src/main/db/sqlite-dialect.mjs";

test("Enjoy learning data survives a failed transaction and a database reopen", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "enjoy-library-"));
  const open = () => new Sequelize({ dialect: "sqlite", dialectModule: sqliteDialect, storage: path.join(directory, "library.sqlite"), logging: false });
  let db = open();
  try {
    const Notes = db.define("Note", { content: DataTypes.TEXT, audio: DataTypes.BLOB });
    await db.sync();
    const note = await Notes.create({ content: "听写 ’你好’", audio: Buffer.from([0, 128, 255]) });
    assert.equal(note.id, 1);
    await assert.rejects(db.transaction(async transaction => {
      await Notes.update({ content: "discard" }, { where: { id: note.id }, transaction });
      throw new Error("rollback");
    }), /rollback/);
    await db.close();
    db = open();
    const [rows] = await db.query("SELECT content, audio FROM Notes WHERE id = $id", { bind: { id: 1 } });
    assert.equal(rows[0].content, note.content);
    assert.deepEqual(rows[0].audio, note.audio);
  } finally { await db.close(); await rm(directory, { recursive: true, force: true }); }
});

test("the upstream migrations create and reopen the Enjoy media library", async () => {
  const { Umzug, SequelizeStorage } = await import("umzug");
  const { readdir } = await import("node:fs/promises");
  const directory = await mkdtemp(path.join(os.tmpdir(), "enjoy-migration-"));
  const filename = path.join(directory, "enjoy_database_dev.sqlite");
  const open = () => new Sequelize({ dialect: "sqlite", dialectModule: sqliteDialect, storage: filename, logging: false });
  const migrationsDir = new URL("../enjoy/src/main/db/migrations/", import.meta.url);
  const names = (await readdir(migrationsDir)).filter(file => file.endsWith(".js")).sort();
  const migrations = await Promise.all(names.map(async name => ({ name, ...(await import(new URL(name, migrationsDir).href)) })));
  let db = open();
  try {
    const runner = () => new Umzug({ migrations, context: db.getQueryInterface(), storage: new SequelizeStorage({ sequelize: db }), logger: undefined });
    await runner().up();
    const tables = await db.getQueryInterface().showAllTables();
    for (const table of ["audios", "recordings", "notes", "transcriptions", "pronunciation_assessments"]) assert.ok(tables.includes(table), table);
    await db.close();
    db = open();
    assert.deepEqual(await runner().pending(), []);
    assert.equal((await runner().executed()).length, migrations.length);
  } finally { await db.close(); await rm(directory, { recursive: true, force: true }); }
});
