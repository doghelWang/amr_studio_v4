/**
 * The `.cmodel` container (zip + ModelFileDesc.json), without any protobuf decoding.
 * Kept separate so that the Cloudflare Worker can check uploads: the Workers runtime forbids
 * run-time code generation, which protobufjs needs for decoding.
 */
import { unzipSync } from 'fflate';
import SparkMD5 from 'spark-md5';
import { CodedError, type Message } from '../messages';

export const DESC_FILE = 'ModelFileDesc.json';
export interface FileDescEntry { md5: string; name: string; type: string; version?: string; [k: string]: unknown }
export class CmodelError extends CodedError {}

export function md5Hex(bytes: Uint8Array): string {
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return SparkMD5.ArrayBuffer.hash(buf);
}

/** The whole ModelFileDesc.json, so that keys other than ModelFileDesc survive a save. */
export type DescDoc = Record<string, unknown>;
export interface Container { zip: Record<string, Uint8Array>; desc: FileDescEntry[]; descDoc: DescDoc; issues: Message[] }

/**
 * What an archive may unpack to. Real models are a few hundred KB; the limits stop a small upload that inflates to
 * gigabytes (a "zip bomb") from exhausting memory, e.g. in a Cloudflare Worker (128 MB).
 */
export const UNZIP_LIMITS = { files: 256, fileBytes: 64 * 1024 * 1024, totalBytes: 96 * 1024 * 1024 };

/** Unzip and read the file description. Throws CmodelError when the bytes are not a cmodel. */
export function readContainer(bytes: Uint8Array): Container {
  let zip: Record<string, Uint8Array>;
  let files = 0, total = 0, tooBig = false;
  try {
    zip = unzipSync(bytes, {
      filter: (f) => {
        files++;
        total += f.originalSize;
        if (files > UNZIP_LIMITS.files || f.originalSize > UNZIP_LIMITS.fileBytes || total > UNZIP_LIMITS.totalBytes) tooBig = true;
        return !tooBig;
      },
    });
  } catch {
    throw new CmodelError(tooBig ? 'file.tooBig' : 'file.notZip', { files: UNZIP_LIMITS.files, mb: UNZIP_LIMITS.totalBytes / 1024 / 1024 });
  }
  if (tooBig) throw new CmodelError('file.tooBig', { files: UNZIP_LIMITS.files, mb: UNZIP_LIMITS.totalBytes / 1024 / 1024 });
  const descBytes = zip[DESC_FILE];
  if (!descBytes) throw new CmodelError('file.noDesc', { file: DESC_FILE });
  let descDoc: DescDoc;
  try {
    descDoc = JSON.parse(new TextDecoder().decode(descBytes));
  } catch {
    throw new CmodelError('file.descJson', { file: DESC_FILE });
  }
  const desc = (descDoc && typeof descDoc === 'object' ? descDoc.ModelFileDesc : undefined) as FileDescEntry[];
  if (!Array.isArray(desc)) throw new CmodelError('file.descList', { file: DESC_FILE });
  if (!desc.every((e) => e && typeof e === 'object' && typeof e.name === 'string' && (e.md5 === undefined || typeof e.md5 === 'string'))) {
    throw new CmodelError('file.descList', { file: DESC_FILE });
  }
  const issues: Message[] = [];
  for (const e of desc) {
    const data = zip[e.name];
    if (!data) issues.push({ code: 'file.listedMissing', vars: { file: e.name, desc: DESC_FILE } });
    else if (e.md5 && md5Hex(data) !== e.md5) issues.push({ code: 'file.md5', vars: { file: e.name, desc: DESC_FILE } });
  }
  return { zip, desc, descDoc, issues };
}
