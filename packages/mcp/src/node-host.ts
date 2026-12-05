/** Local disk store and host for the Mac (Node). */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import type { Host, Store } from './workspace.js';

export const expandHome = (p: string): string => (p === '~' || p.startsWith('~/') ? join(homedir(), p.slice(1)) : p);

export function defaultRoot(arg?: string): string {
  return resolve(expandHome(arg || process.env.AMR_WORKSPACE || join(homedir(), 'AMRStudio')));
}

export class FsStore implements Store {
  constructor(readonly root: string) {
    mkdirSync(join(root, 'models'), { recursive: true });
    mkdirSync(join(root, 'references'), { recursive: true });
  }
  private abs(p: string): string {
    const a = resolve(this.root, p);
    if (a !== this.root && !a.startsWith(this.root + '/')) throw new Error(`${p} is outside the workspace`);
    return a;
  }
  async read(p: string) { const a = this.abs(p); return existsSync(a) && statSync(a).isFile() ? new Uint8Array(readFileSync(a)) : null; }
  async write(p: string, data: Uint8Array | string) { const a = this.abs(p); mkdirSync(dirname(a), { recursive: true }); writeFileSync(a, data); }
  async list(dir: string) { const a = this.abs(dir); return existsSync(a) ? readdirSync(a) : []; }
  async remove(p: string) { rmSync(this.abs(p), { force: true }); }
  where(p: string) { return this.abs(p); }
  async changed(p: string) { const a = this.abs(p); return existsSync(a) ? statSync(a).mtime.toISOString() : undefined; }
}

export function nodeHost(builtinReferenceFiles: string[] = []): Host {
  return {
    references: builtinReferenceFiles.map((f) => ({ name: basename(f).replace(/\.cmodel$/i, ''), bytes: new Uint8Array(readFileSync(f)) })),
    async readExternal(ref) {
      const path = resolve(expandHome(ref));
      if (!existsSync(path) || !statSync(path).isFile()) return null;
      return { name: basename(path).replace(/\.cmodel$/i, ''), bytes: new Uint8Array(readFileSync(path)), where: path };
    },
    async exportTo(name, bytes, target) {
      let path = resolve(expandHome(target));
      if (existsSync(path) && statSync(path).isDirectory()) path = join(path, `${name}.cmodel`);
      if (existsSync(path)) throw new Error(`${path} already exists; choose another name`);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, bytes);
      return path;
    },
  };
}

export { copyFileSync };
