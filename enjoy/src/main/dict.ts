import path from "path";
import fs from "fs-extra";
import { ipcMain } from "electron";
import { LRUCache } from "lru-cache";
import log from "@main/logger";
import { DICTS } from "@/constants/dicts";
import { DatabaseSync } from "node:sqlite";
import settings from "./settings";
import { hashFile } from "@/main/utils";
import decompresser from "./decompresser";

const logger = log.scope("dict");


export class DictHandler {
  private cache = new LRUCache({ max: 20 });
  private db: DatabaseSync;
  private currentDict: string;

  get dictsPath() {
    const _path = path.join(settings.libraryPath(), "dictionaries");
    fs.ensureDirSync(_path);

    return _path;
  }

  async import(_path: string) {
    const hash = await hashFile(_path, { algo: "md5" });
    const dict = DICTS.find((dict) => dict.hash === hash);

    if (!dict) {
      throw new Error("SQLite file not match with any perset dictionary");
    }

    if (this.isInstalled(dict)) {
      throw new Error("Current dict is already installed");
    }

    decompresser.depress({
      id: `dict-${dict.name}`,
      type: "dict",
      title: dict.title,
      filePath: _path,
      destPath: path.join(this.dictsPath, dict.name),
    });
  }

  async remove(dict: Dict) {
    await fs.remove(path.join(this.dictsPath, dict.name));
  }

  async lookup(word: string, dict: Dict) {
    if (this.currentDict !== dict.name) {
      this.db?.close();
      this.db = new DatabaseSync(
        path.join(this.dictsPath, dict.name, `${dict.name}.sqlite`), { readOnly: true }
      );

      this.currentDict = dict.name;
    }

    const result = await this.query(word);

    return result ? `${dict.addition}${result}` : null;
  }

  query(word: string) {
    const row = this.db.prepare("SELECT definition FROM definitions WHERE id=(SELECT definition_id FROM words WHERE word=?)").get(word);
    return row?.definition ?? "";

  }

  isInstalled(dict: Dict) {
    const files = fs.readdirSync(this.dictsPath);
    return files.find((file) => file === dict.name);
  }

  async getDicts() {
    const dicts = DICTS.map((dict: Dict) => {
      return {
        ...dict,
        state: this.isInstalled(dict) ? "installed" : "uninstall",
      };
    });

    return dicts;
  }

  getResource(key: string, dict: Dict) {
    const filePath = path.join(this.dictsPath, dict.name, key);
    const cachedValue = this.cache.get(filePath);
    if (cachedValue) return cachedValue;

    try {
      const data = fs.readFileSync(filePath, { encoding: "base64" });
      this.cache.set(filePath, data);

      return data;
    } catch (err) {
      logger.error(`Failed to read file ${filePath}`, err);
      return "";
    }
  }

  registerIpcHandlers() {
    ipcMain.handle("dict-import", async (_event, dir: string) =>
      this.import(dir)
    );

    ipcMain.handle("dict-remove", async (_event, dict: Dict) =>
      this.remove(dict)
    );

    ipcMain.handle("dict-list", async (_event) => this.getDicts());

    ipcMain.handle("dict-read-file", async (_event, path: string, dict: Dict) =>
      this.getResource(path, dict)
    );

    ipcMain.handle("dict-lookup", async (_event, word: string, dict: Dict) =>
      this.lookup(word, dict)
    );
  }
}

export default new DictHandler();
