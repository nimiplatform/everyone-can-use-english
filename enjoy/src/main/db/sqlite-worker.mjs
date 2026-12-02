import { DatabaseSync } from "node:sqlite";
import { parentPort, workerData } from "node:worker_threads";

const db = new DatabaseSync(workerData.filename, { readOnly: workerData.readOnly, timeout: 1000 });
parentPort.postMessage({ opened: true });
parentPort.on("message", ({ id, method, sql, parameters }) => {
  try {
    if (method === "close") {
      db.close();
      parentPort.postMessage({ id });
      parentPort.close();
      return;
    }
    const statement = db.prepare(sql);
    const args = Array.isArray(parameters) ? parameters : [parameters];
    const result = method === "run" ? statement.run(...args) : statement.all(...args);
    parentPort.postMessage({ id, result });
  } catch (error) {
    parentPort.postMessage({ id, error: { message: error.message, code: error.errstr, errno: error.errcode } });
  }
});
