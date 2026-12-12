/**
 * Encoders/decoders for the three model files, generated ahead of time from proto/*.proto
 * (scripts/gen-schema.mjs). Static code: no run-time code generation, so the same codec runs in Node,
 * the browser and Cloudflare Workers.
 */
import protobuf from 'protobufjs/minimal.js';
import Long from 'long';
import { AMR_MODEL_NSP } from './generated/comp.js';
import { MODEL_DES } from './generated/func.js';
import { MODEL_ABI } from './generated/abi.js';
import type { ModuleInfo, RobotDescription } from './types';

// 64-bit fields must survive a round trip exactly, in the browser as well as in Node.
protobuf.util.Long = Long as never;
protobuf.configure();

/** The part of a generated message class the core uses. */
export interface MessageType {
  decode(bytes: Uint8Array): unknown;
  encode(message: unknown): { finish(): Uint8Array };
  create(properties?: unknown): unknown;
  fromObject(object: unknown): unknown;
  toObject(message: unknown, options?: Record<string, unknown>): Record<string, unknown>;
}
export const CompType: MessageType = AMR_MODEL_NSP.Message_Module_Info;
export const ComponentType: MessageType = AMR_MODEL_NSP.Message_Module_Componets;
export const FuncType: MessageType = MODEL_DES.Robot_Description;
export const FuncFunctionType: MessageType = MODEL_DES.Robot_Function;
export const FuncChildType: MessageType = MODEL_DES.Robot_Child_Function;
export const FuncCommonAttrType: MessageType = MODEL_DES.Message_CommonAttr;
export const AbiType: MessageType = MODEL_ABI.Controller_Ability;
/**
 * FuncDesc's own attribute-type enum (MESSAGE_ATTRIBUTE_TYPE). It numbers differently from CompDesc's
 * DataType: here FIXED_E is 11 and 12 is DATA_COMBOX_E, so function parameters must never be compared with DataType.
 */
export const FuncAttrType = MODEL_DES.MESSAGE_ATTRIBUTE_TYPE as unknown as Readonly<Record<'FIXED_E' | 'DATA_COMBOX_E', number>>;

export type FileKind = 'comp' | 'func' | 'abi';
const TYPES: Record<FileKind, MessageType> = { comp: CompType, func: FuncType, abi: AbiType };

export function decode(kind: 'comp', bytes: Uint8Array): ModuleInfo;
export function decode(kind: 'func', bytes: Uint8Array): RobotDescription;
export function decode(kind: 'abi', bytes: Uint8Array): Record<string, unknown>;
export function decode(kind: FileKind, bytes: Uint8Array): unknown;
export function decode(kind: FileKind, bytes: Uint8Array): unknown {
  return TYPES[kind].decode(bytes);
}
export function encode(kind: FileKind, message: unknown): Uint8Array {
  return TYPES[kind].encode(message).finish();
}
/** Plain-object form (enums as names, 64-bit as strings) for display, diff and JSON export. */
export function toPlain(kind: FileKind, message: unknown): Record<string, unknown> {
  return TYPES[kind].toObject(message, { enums: String, longs: String, bytes: String, defaults: false, oneofs: false });
}
export * from './types';
