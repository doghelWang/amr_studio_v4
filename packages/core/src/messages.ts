/**
 * Every message the core shows to a person, by code. Findings and errors carry { code, vars } next to the English text
 * rendered from these templates, so a UI can render them in another language (the web UI's Chinese templates are typed
 * against MessageCode, so a new code cannot ship untranslated). {name} placeholders take values from vars.
 */
export const MESSAGES = {
  // a message that came from outside the core (kept as it is)
  raw: '{text}',

  // ── checks ──
  'file.empty': 'The component description is empty (template file)',
  'field.range': '{where}{label} = {value} is outside {min} … {max}',
  'field.required': '{label} is required but empty',
  'field.option': '{label} = "{value}" is not among its options',
  'field.identity': 'Vendor and model are both empty',
  'module.uniqueName': '{n} modules share the name "{value}"',
  'module.uniqueUuid': '{n} modules share the UUID "{value}"',
  'tree.flat': 'Module group "{group}" contains {n} nested group(s); the vendor client expects a flat list',
  'struct.parentType': 'parentNodeUuid must be a COMBOX holding the parent UUID in type_key',
  'module.reference.missing': '{param} refers to "{target}", which is not a module of this model',
  'module.reference.type': '{param} refers to "{target}" ({kind}); it accepts {accepts}',
  'module.reference.disabled': '{param} refers to "{target}", which is disabled, while this module is enabled',
  'module.parent': 'The parent module no longer exists',
  'link.self': '{port} is linked to itself',
  'link.own': "{port} is linked to the module's own {ports}",
  'link.dangling': '{port} links to {n} port(s) that do not exist',
  'link.duplicate': '{port} lists the same link more than once',
  'link.reciprocal': '{a} ↔ {b} is recorded on one end only',
  'link.type': '{a} ({typeA}) is linked to {b} ({typeB})',
  'can.nodeId': 'Node ID {id} is used by {ports} on the same CANopen bus',
  'can.controllerNodeId': '{port} has node ID {id}, the same as {ports}. The firmware configures only the devices\' node IDs, so this works; a distinct ID (the vendor\'s modelset uses 127) avoids confusion',
  'can.terminator': '{n} of {total} nodes have a terminator ({ports}); only the two bus ends should',
  'bus.settings': '{key} differs: {a} = {va}, {b} = {vb}',
  'net.ip': 'IP {ip} is used by {ports}',
  'net.controllerIp': '{port} has devices attached but no IP address',
  'vehicle.controller': 'No main controller in the model',
  'vehicle.battery': 'No battery in the model',
  'func.switchedOff': '{child} instance {key} names {module} but is switched off: the firmware ignores it',
  'file.unknownFields': '{file} holds fields this version does not know ({fields}); they are kept unchanged',
  'vehicle.estop': 'No emergency-stop button is bound in the safety function',
  'func.binding': '{child}: "{key}" refers to "{module}", which is not in the model',
  'func.slotType': '{child}: {detail}',
  'drive.reachable': 'Not connected to the main controller over {types}',
  'motor.linked': '{ports} not connected to a driver',
  'func.configured': '{func} has no configured instance',
  'sensor.pose': 'Mounting position is not set (0, 0, 0)',
  'chassis.rotateDiameter': 'Rotation diameter {value} mm is smaller than the footprint diagonal {diag} mm',
  'chassis.speed': 'Max speed {vmax} mm/s is not reachable: {motor} at {rpm} rpm through {gear}:1 on a {radius} mm wheel gives {v} mm/s',
  'lidar.heading': 'Mounted at ({x}, {y}) but yaw {yaw}° points across the vehicle body',
  'lidar.forward': 'No obstacle-avoidance laser sees straight ahead (bound: {lasers})',
  'motor.rating': 'Rated torque or current is 0',
  'battery.rating': 'Rated voltage and capacity are 0',
  'rule.failed': 'Rule could not be evaluated: {detail}',

  // ── reading files ──
  'file.notZip': 'Not a .cmodel file (a zip archive is expected)',
  'file.tooBig': 'The archive unpacks to more than a model can hold (at most {files} files and {mb} MB)',
  'file.noDesc': '{file} is missing from the archive',
  'file.descJson': '{file} is not valid JSON',
  'file.descList': '{file} has no ModelFileDesc list',
  'file.decode': '{file} could not be decoded: {detail}',
  'file.listedMissing': '{file} is listed in {desc} but missing from the archive',
  'file.md5': '{file}: MD5 does not match {desc}',

  // ── library ──
  'catalog.noBlank': 'The catalog has no blank model; run npm run gen',
  'catalog.unknownRef': 'Unknown reference module "{id}" (references: {refs})',
  'catalog.unknown': 'Unknown catalog entry "{id}"',

  // ── edits ──
  'edit.noModule': 'No module "{name}"',
  'edit.notPort': '"{ref}" is not module.port',
  'edit.noPort': '{module} has no port "{port}" (ports: {ports})',
  'edit.noCatalog': 'No catalog available',
  'edit.templateRename': 'Template {template} has no module "{from}" to rename (it has {names})',
  'edit.unknownOp': 'Unknown operation {op}',
  'edit.batch': 'operation {n} ({op}): {detail}',
  'edit.notEditable': '"{key}" cannot be edited (type {type})',
  'edit.notOption': '"{value}" is not an option of "{key}" ({options})',
  'edit.expectsBool': '"{key}" expects true or false',
  'edit.expectsNumber': '"{key}" expects a number',
  'edit.expectsInteger': '"{key}" expects a whole number',
  'edit.notNegative': '"{key}" cannot be negative',
  'edit.outOfRange': '{key}: {value} is outside {min}…{max}',
  'edit.uuid': 'The module UUID cannot be edited',
  'edit.noParam': '{module} has no parameter "{path}"',
  'edit.parentMissing': 'The parent must be an existing module',
  'edit.parentSelf': 'A module cannot be its own parent',
  'edit.noShape': '{module} has no shape to change',
  'edit.shapeSize': '{what} must be a number of mm, 0 or more',
  'edit.cylinder': 'A cylinder has one diameter: length and width must match',
  'edit.sphere': 'A sphere has one diameter',
  'edit.emptyName': 'A module name cannot be empty',
  'edit.nameTaken': 'A module named "{name}" already exists',
  'edit.noInterface': 'Interface {uuid} does not exist',
  'edit.linkSelf': 'An interface cannot be connected to itself',
  'edit.linkOwn': 'Two interfaces of the same module cannot be connected',
  'edit.linkType': '{a} cannot be connected to {b}',
  'edit.emptyTemplate': 'The template holds no module',
  'edit.templateName': 'A template module has no name',
  'edit.notInProject': '{module} is not part of this project',
  'shape.length': 'Length',
  'shape.width': 'Width',
  'shape.height': 'Height',

  // ── functions ──
  'fn.noOption': 'No option available for "{key}"',
  'fn.unknownSlot': 'Unknown function slot "{slot}". See list_function_slots.',
  'fn.ambiguous': '"{slot}" has several definitions ({defs}); name one',
  'fn.notVariant': '"{variant}" is not a variant of {slot}. Variants: {variants}',
  'fn.noVariants': '{slot} has no variants; leave variant empty',
  'fn.single': '{slot} allows only one instance',
  'fn.keyTaken': 'An instance "{key}" already exists',
  'fn.noInstance': 'No function instance "{id}"',
  'fn.noParam': 'Instance "{key}" has no parameter "{param}"',
  'fn.notLibrary': 'variant {variant} not in library',
  'fn.refMissing': '"{name}" is not a module of this model',
  'fn.refType': '"{name}" is {kind}; this parameter accepts {accepts}',
  'fn.noSwitch': 'Instance "{id}" has no on/off switch and is always used (only some choices in files from the V2.0 vendor tool have one)',

  // ── specs ──
  'spec.at': '{at}: {detail}',
  'spec.needName': 'give the module a name to set its parameters (assemblies: name each module through names)',
  'spec.poseField': 'unknown pose field (use {fields}, parent)',
  'spec.notConnected': '{ref} is not connected to anything',
  'spec.ipsExhausted': 'No free address left in {prefix}.{start}…254',
  'spec.base': '"{base}" is neither blank nor a known reference model ({refs})',
} as const;

export type MessageCode = keyof typeof MESSAGES;
/** Values for a message; a nested message (e.g. the cause of a failed batch step) is rendered in the same language. */
export type MessageVars = Record<string, string | number | Message>;
export interface Message { code: MessageCode; vars: MessageVars }

/** Render a template; nested messages are rendered by `nested`. */
export function renderTemplate(template: string, vars: MessageVars, nested: (m: Message) => string): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k];
    if (v === undefined) return `{${k}}`;
    return typeof v === 'object' ? nested(v) : String(v);
  });
}

export function english(m: Message): string {
  return renderTemplate(MESSAGES[m.code], m.vars, english);
}

/** A finding's or error's message: the code, its values and the English text. */
export function say(code: MessageCode, vars: MessageVars = {}): { message: string; code: MessageCode; vars: MessageVars } {
  return { message: english({ code, vars }), code, vars };
}

/** An error that knows its message code (EditError, CmodelError, SpecError and the batch error extend it). */
export class CodedError extends Error {
  readonly code: MessageCode;
  readonly vars: MessageVars;
  constructor(code: MessageCode, vars: MessageVars = {}) {
    super(english({ code, vars }));
    this.code = code;
    this.vars = vars;
  }
}

/** The message of any thrown value (a foreign error becomes a raw message). */
export function messageOf(err: unknown): Message {
  if (err instanceof CodedError) return { code: err.code, vars: err.vars };
  return { code: 'raw', vars: { text: err instanceof Error ? err.message : String(err) } };
}
