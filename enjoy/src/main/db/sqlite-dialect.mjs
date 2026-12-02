import { Worker } from "node:worker_threads";

const errorCodes = new Map([[1,"SQLITE_ERROR"],[5,"SQLITE_BUSY"],[6,"SQLITE_LOCKED"],[8,"SQLITE_READONLY"],[19,"SQLITE_CONSTRAINT"]]);

// Sequelize 6 reads lastID and changes from the callback's Statement receiver.
class Statement {
  constructor(result) {
    this.lastID = result.lastInsertRowid;
    this.changes = result.changes;
  }
}

class Database {
  #worker;
  #next = 0;
  #pending = new Map();
  #failure;

  constructor(filename, mode, opened) {
    this.#worker = new Worker(new URL("./sqlite-worker.mjs", import.meta.url), {
      workerData: { filename, readOnly: mode === 1 }, env: {},
    });
    this.#worker.on("message", response => {
      if (response.opened) { opened(null); opened = undefined; return; }
      const { complete, method } = this.#pending.get(response.id);
      this.#pending.delete(response.id);
      if (response.error) {
        const { message, errno } = response.error;
        complete(Object.assign(new Error(message), { errno, code: errorCodes.get(errno & 255) || "SQLITE_ERROR" }));
      } else if (method === "run") {
        complete.call(new Statement(response.result), null);
      } else {
        for (const row of response.result ?? []) {
          for (const key of Object.keys(row)) if (row[key] instanceof Uint8Array) row[key] = Buffer.from(row[key]);
        }
        complete(null, response.result);
      }
    });
    const fail = error => {
      this.#failure = error;
      opened?.(error);
      opened = undefined;
      for (const { complete } of this.#pending.values()) complete(error);
      this.#pending.clear();
    };
    this.#worker.on("error", fail);
    this.#worker.on("exit", code => { if (code || this.#pending.size) fail(new Error("SQLite worker exited (" + code + ")")); });
  }

  serialize(start) { start(); }

  #request(method, sql, parameters, complete) {
    if (typeof parameters === "function") { complete = parameters; parameters = []; }
    complete ??= error => { if (error) throw error; };
    if (this.#failure) { complete(this.#failure); return; }
    const id = ++this.#next;
    this.#pending.set(id, { complete, method });
    this.#worker.postMessage({ id, method, sql, parameters: parameters ?? [] });
  }
  all(sql, parameters, callback) { this.#request("all", sql, parameters, callback); }
  run(sql, parameters, callback) { this.#request("run", sql, parameters, callback); }
  close(callback) { this.#request("close", undefined, [], callback); }
}
export const sqliteDialect = { Database, OPEN_READONLY: 1, OPEN_READWRITE: 2, OPEN_CREATE: 4 };
