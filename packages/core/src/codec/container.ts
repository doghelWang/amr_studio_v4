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

export interface Container { zip: Record<string, Uint8Array>; desc: FileDescEntry[]; issues: Message[] }

/** Unzip and read the file description. Throws CmodelError when the bytes are not a cmodel. */
export function readContainer(bytes: Uint8Array): Container {
  let zip: Record<string, Uint8Array>;
  try {
    zip = unzipSync(bytes);
  } catch {
    throw new CmodelError('file.notZip');
  }
  const descBytes = zip[DESC_FILE];
  if (!descBytes) throw new CmodelError('file.noDesc', { file: DESC_FILE });
  let desc: FileDescEntry[];
  try {
    desc = JSON.parse(new TextDecoder().decode(descBytes)).ModelFileDesc;
  } catch {
    throw new CmodelError('file.descJson', { file: DESC_FILE });
  }
  if (!Array.isArray(desc)) throw new CmodelError('file.descList', { file: DESC_FILE });
  const issues: Message[] = [];
  for (const e of desc) {
    const data = zip[e.name];
    if (!data) issues.push({ code: 'file.listedMissing', vars: { file: e.name, desc: DESC_FILE } });
    else if (e.md5 && md5Hex(data) !== e.md5) issues.push({ code: 'file.md5', vars: { file: e.name, desc: DESC_FILE } });
  }
  return { zip, desc, issues };
}
