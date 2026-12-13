/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import $protobuf from "protobufjs/minimal.js";

const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

/** copies kept unknown-field bytes into the output as they are */
const $writeRaw = (val, buf, pos) => { for (let i = 0; i < val.length; ++i) buf[pos + i] = val[i]; };

const $root = $protobuf.roots["amr_func"] || ($protobuf.roots["amr_func"] = {});

export const MODEL_DES = $root.MODEL_DES = (() => {

    const MODEL_DES = {};

    MODEL_DES.MESSAGE_ATTRIBUTE_TYPE = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "BYTES_E"] = 0;
        values[valuesById[1] = "STRING_E"] = 1;
        values[valuesById[3] = "IP_E"] = 3;
        values[valuesById[4] = "BOOL_E"] = 4;
        values[valuesById[5] = "INT32_E"] = 5;
        values[valuesById[6] = "UINT32_E"] = 6;
        values[valuesById[7] = "INT64_E"] = 7;
        values[valuesById[8] = "UINT64_E"] = 8;
        values[valuesById[9] = "FLOAT_E"] = 9;
        values[valuesById[10] = "DOUBLE_E"] = 10;
        values[valuesById[11] = "FIXED_E"] = 11;
        values[valuesById[12] = "DATA_COMBOX_E"] = 12;
        return values;
    })();

    MODEL_DES.MESSAGE_ATTRIBUTE_OPTION = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "REQUIRED_E"] = 0;
        values[valuesById[1] = "OPTIONAL_E"] = 1;
        return values;
    })();

    MODEL_DES.Message_Combox_Item = (function() {

        function Message_Combox_Item(properties) {
            this.array_cmob_ele = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Combox_Item.prototype.key = "";
        Message_Combox_Item.prototype.desc = "";
        Message_Combox_Item.prototype.array_cmob_ele = $util.emptyArray;

        Message_Combox_Item.create = function create(properties) {
            return new Message_Combox_Item(properties);
        };

        Message_Combox_Item.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(10).string(message.key);
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(18).string(message.desc);
            if (message.array_cmob_ele != null && message.array_cmob_ele.length)
                for (let i = 0; i < message.array_cmob_ele.length; ++i)
                    $root.MODEL_DES.Message_Attribute.encode(message.array_cmob_ele[i], writer.uint32(26).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Combox_Item.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Message_Combox_Item();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.key = reader.string();
                        break;
                    }
                case 2: {
                        message.desc = reader.string();
                        break;
                    }
                case 3: {
                        if (!(message.array_cmob_ele && message.array_cmob_ele.length))
                            message.array_cmob_ele = [];
                        message.array_cmob_ele.push($root.MODEL_DES.Message_Attribute.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Message_Combox_Item.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Message_Combox_Item)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Message_Combox_Item: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Message_Combox_Item();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.array_cmob_ele) {
                if (!Array.isArray(object.array_cmob_ele))
                    throw TypeError(".MODEL_DES.Message_Combox_Item.array_cmob_ele: array expected");
                message.array_cmob_ele = [];
                for (let i = 0; i < object.array_cmob_ele.length; ++i) {
                    if (!$util.isObject(object.array_cmob_ele[i]))
                        throw TypeError(".MODEL_DES.Message_Combox_Item.array_cmob_ele: object expected");
                    message.array_cmob_ele[i] = $root.MODEL_DES.Message_Attribute.fromObject(object.array_cmob_ele[i], long + 1);
                }
            }
            return message;
        };

        Message_Combox_Item.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.array_cmob_ele = [];
            if (options.defaults) {
                object.key = "";
                object.desc = "";
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.array_cmob_ele && message.array_cmob_ele.length) {
                object.array_cmob_ele = [];
                for (let j = 0; j < message.array_cmob_ele.length; ++j)
                    object.array_cmob_ele[j] = $root.MODEL_DES.Message_Attribute.toObject(message.array_cmob_ele[j], options, q + 1);
            }
            return object;
        };

        Message_Combox_Item.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Combox_Item.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Message_Combox_Item";
        };

        return Message_Combox_Item;
    })();

    MODEL_DES.Message_Combox_Type = (function() {

        function Message_Combox_Type(properties) {
            this.type_groups = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Combox_Type.prototype.type_key = "";
        Message_Combox_Type.prototype.type_desc = "";
        Message_Combox_Type.prototype.type_groups = $util.emptyArray;

        Message_Combox_Type.create = function create(properties) {
            return new Message_Combox_Type(properties);
        };

        Message_Combox_Type.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.type_key != null && Object.hasOwnProperty.call(message, "type_key"))
                writer.uint32(10).string(message.type_key);
            if (message.type_desc != null && Object.hasOwnProperty.call(message, "type_desc"))
                writer.uint32(18).string(message.type_desc);
            if (message.type_groups != null && message.type_groups.length)
                for (let i = 0; i < message.type_groups.length; ++i)
                    $root.MODEL_DES.Message_Combox_Item.encode(message.type_groups[i], writer.uint32(26).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Combox_Type.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Message_Combox_Type();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.type_key = reader.string();
                        break;
                    }
                case 2: {
                        message.type_desc = reader.string();
                        break;
                    }
                case 3: {
                        if (!(message.type_groups && message.type_groups.length))
                            message.type_groups = [];
                        message.type_groups.push($root.MODEL_DES.Message_Combox_Item.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Message_Combox_Type.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Message_Combox_Type)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Message_Combox_Type: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Message_Combox_Type();
            if (object.type_key != null)
                message.type_key = String(object.type_key);
            if (object.type_desc != null)
                message.type_desc = String(object.type_desc);
            if (object.type_groups) {
                if (!Array.isArray(object.type_groups))
                    throw TypeError(".MODEL_DES.Message_Combox_Type.type_groups: array expected");
                message.type_groups = [];
                for (let i = 0; i < object.type_groups.length; ++i) {
                    if (!$util.isObject(object.type_groups[i]))
                        throw TypeError(".MODEL_DES.Message_Combox_Type.type_groups: object expected");
                    message.type_groups[i] = $root.MODEL_DES.Message_Combox_Item.fromObject(object.type_groups[i], long + 1);
                }
            }
            return message;
        };

        Message_Combox_Type.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.type_groups = [];
            if (options.defaults) {
                object.type_key = "";
                object.type_desc = "";
            }
            if (message.type_key != null && Object.hasOwnProperty.call(message, "type_key"))
                object.type_key = message.type_key;
            if (message.type_desc != null && Object.hasOwnProperty.call(message, "type_desc"))
                object.type_desc = message.type_desc;
            if (message.type_groups && message.type_groups.length) {
                object.type_groups = [];
                for (let j = 0; j < message.type_groups.length; ++j)
                    object.type_groups[j] = $root.MODEL_DES.Message_Combox_Item.toObject(message.type_groups[j], options, q + 1);
            }
            return object;
        };

        Message_Combox_Type.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Combox_Type.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Message_Combox_Type";
        };

        return Message_Combox_Type;
    })();

    MODEL_DES.Message_Attribute = (function() {

        function Message_Attribute(properties) {
            this.fixedSource = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Attribute.prototype.key = "";
        Message_Attribute.prototype.type = 0;
        Message_Attribute.prototype.string_value = null;
        Message_Attribute.prototype.bool_value = null;
        Message_Attribute.prototype.int32_value = null;
        Message_Attribute.prototype.uint32_value = null;
        Message_Attribute.prototype.int64_value = null;
        Message_Attribute.prototype.uint64_value = null;
        Message_Attribute.prototype.float_value = null;
        Message_Attribute.prototype.double_value = null;
        Message_Attribute.prototype.bytes_value = null;
        Message_Attribute.prototype.string_fix = null;
        Message_Attribute.prototype.combo_type = null;
        Message_Attribute.prototype.fixedSource = $util.emptyArray;
        Message_Attribute.prototype.unit = "";

        let $oneOfFields;

        Object.defineProperty(Message_Attribute.prototype, "oneof_value", {
            get: $util.oneOfGetter($oneOfFields = ["string_value", "bool_value", "int32_value", "uint32_value", "int64_value", "uint64_value", "float_value", "double_value", "bytes_value", "string_fix", "combo_type"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Message_Attribute.create = function create(properties) {
            return new Message_Attribute(properties);
        };

        Message_Attribute.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(10).string(message.key);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(80).int32(message.type);
            if (message.string_value != null && Object.hasOwnProperty.call(message, "string_value"))
                writer.uint32(90).string(message.string_value);
            if (message.bool_value != null && Object.hasOwnProperty.call(message, "bool_value"))
                writer.uint32(96).bool(message.bool_value);
            if (message.int32_value != null && Object.hasOwnProperty.call(message, "int32_value"))
                writer.uint32(104).int32(message.int32_value);
            if (message.uint32_value != null && Object.hasOwnProperty.call(message, "uint32_value"))
                writer.uint32(112).uint32(message.uint32_value);
            if (message.int64_value != null && Object.hasOwnProperty.call(message, "int64_value"))
                writer.uint32(120).int64(message.int64_value);
            if (message.uint64_value != null && Object.hasOwnProperty.call(message, "uint64_value"))
                writer.uint32(128).uint64(message.uint64_value);
            if (message.float_value != null && Object.hasOwnProperty.call(message, "float_value"))
                writer.uint32(141).float(message.float_value);
            if (message.double_value != null && Object.hasOwnProperty.call(message, "double_value"))
                writer.uint32(145).double(message.double_value);
            if (message.bytes_value != null && Object.hasOwnProperty.call(message, "bytes_value"))
                writer.uint32(154).bytes(message.bytes_value);
            if (message.string_fix != null && Object.hasOwnProperty.call(message, "string_fix"))
                writer.uint32(162).string(message.string_fix);
            if (message.fixedSource != null && message.fixedSource.length)
                for (let i = 0; i < message.fixedSource.length; ++i)
                    writer.uint32(170).string(message.fixedSource[i]);
            if (message.combo_type != null && Object.hasOwnProperty.call(message, "combo_type"))
                $root.MODEL_DES.Message_Combox_Type.encode(message.combo_type, writer.uint32(186).fork(), q + 1).ldelim();
            if (message.unit != null && Object.hasOwnProperty.call(message, "unit"))
                writer.uint32(402).string(message.unit);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Attribute.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Message_Attribute();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.key = reader.string();
                        break;
                    }
                case 10: {
                        message.type = reader.int32();
                        break;
                    }
                case 11: {
                        message.string_value = reader.string();
                        break;
                    }
                case 12: {
                        message.bool_value = reader.bool();
                        break;
                    }
                case 13: {
                        message.int32_value = reader.int32();
                        break;
                    }
                case 14: {
                        message.uint32_value = reader.uint32();
                        break;
                    }
                case 15: {
                        message.int64_value = reader.int64();
                        break;
                    }
                case 16: {
                        message.uint64_value = reader.uint64();
                        break;
                    }
                case 17: {
                        message.float_value = reader.float();
                        break;
                    }
                case 18: {
                        message.double_value = reader.double();
                        break;
                    }
                case 19: {
                        message.bytes_value = reader.bytes();
                        break;
                    }
                case 20: {
                        message.string_fix = reader.string();
                        break;
                    }
                case 23: {
                        message.combo_type = $root.MODEL_DES.Message_Combox_Type.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 21: {
                        if (!(message.fixedSource && message.fixedSource.length))
                            message.fixedSource = [];
                        message.fixedSource.push(reader.string());
                        break;
                    }
                case 50: {
                        message.unit = reader.string();
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Message_Attribute.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Message_Attribute)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Message_Attribute: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Message_Attribute();
            if (object.key != null)
                message.key = String(object.key);
            switch (object.type) {
            default:
                if (typeof object.type === "number") {
                    message.type = object.type;
                    break;
                }
                break;
            case "BYTES_E":
            case 0:
                message.type = 0;
                break;
            case "STRING_E":
            case 1:
                message.type = 1;
                break;
            case "IP_E":
            case 3:
                message.type = 3;
                break;
            case "BOOL_E":
            case 4:
                message.type = 4;
                break;
            case "INT32_E":
            case 5:
                message.type = 5;
                break;
            case "UINT32_E":
            case 6:
                message.type = 6;
                break;
            case "INT64_E":
            case 7:
                message.type = 7;
                break;
            case "UINT64_E":
            case 8:
                message.type = 8;
                break;
            case "FLOAT_E":
            case 9:
                message.type = 9;
                break;
            case "DOUBLE_E":
            case 10:
                message.type = 10;
                break;
            case "FIXED_E":
            case 11:
                message.type = 11;
                break;
            case "DATA_COMBOX_E":
            case 12:
                message.type = 12;
                break;
            }
            if (object.string_value != null)
                message.string_value = String(object.string_value);
            if (object.bool_value != null)
                message.bool_value = Boolean(object.bool_value);
            if (object.int32_value != null)
                message.int32_value = object.int32_value | 0;
            if (object.uint32_value != null)
                message.uint32_value = object.uint32_value >>> 0;
            if (object.int64_value != null)
                if ($util.Long)
                    message.int64_value = $util.Long.fromValue(object.int64_value, false);
                else if (typeof object.int64_value === "string")
                    message.int64_value = parseInt(object.int64_value, 10);
                else if (typeof object.int64_value === "number")
                    message.int64_value = object.int64_value;
                else if (typeof object.int64_value === "object")
                    message.int64_value = new $util.LongBits(object.int64_value.low >>> 0, object.int64_value.high >>> 0).toNumber();
            if (object.uint64_value != null)
                if ($util.Long)
                    message.uint64_value = $util.Long.fromValue(object.uint64_value, true);
                else if (typeof object.uint64_value === "string")
                    message.uint64_value = parseInt(object.uint64_value, 10);
                else if (typeof object.uint64_value === "number")
                    message.uint64_value = object.uint64_value;
                else if (typeof object.uint64_value === "object")
                    message.uint64_value = new $util.LongBits(object.uint64_value.low >>> 0, object.uint64_value.high >>> 0).toNumber(true);
            if (object.float_value != null)
                message.float_value = Number(object.float_value);
            if (object.double_value != null)
                message.double_value = Number(object.double_value);
            if (object.bytes_value != null)
                if (typeof object.bytes_value === "string")
                    $util.base64.decode(object.bytes_value, message.bytes_value = $util.newBuffer($util.base64.length(object.bytes_value)), 0);
                else if (object.bytes_value.length >= 0)
                    message.bytes_value = object.bytes_value;
            if (object.string_fix != null)
                message.string_fix = String(object.string_fix);
            if (object.combo_type != null) {
                if (!$util.isObject(object.combo_type))
                    throw TypeError(".MODEL_DES.Message_Attribute.combo_type: object expected");
                message.combo_type = $root.MODEL_DES.Message_Combox_Type.fromObject(object.combo_type, long + 1);
            }
            if (object.fixedSource) {
                if (!Array.isArray(object.fixedSource))
                    throw TypeError(".MODEL_DES.Message_Attribute.fixedSource: array expected");
                message.fixedSource = [];
                for (let i = 0; i < object.fixedSource.length; ++i)
                    message.fixedSource[i] = String(object.fixedSource[i]);
            }
            if (object.unit != null)
                message.unit = String(object.unit);
            return message;
        };

        Message_Attribute.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.fixedSource = [];
            if (options.defaults) {
                object.key = "";
                object.type = options.enums === String ? "BYTES_E" : 0;
                object.unit = "";
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = options.enums === String ? $root.MODEL_DES.MESSAGE_ATTRIBUTE_TYPE[message.type] === undefined ? message.type : $root.MODEL_DES.MESSAGE_ATTRIBUTE_TYPE[message.type] : message.type;
            if (message.string_value != null && Object.hasOwnProperty.call(message, "string_value")) {
                object.string_value = message.string_value;
                if (options.oneofs)
                    object.oneof_value = "string_value";
            }
            if (message.bool_value != null && Object.hasOwnProperty.call(message, "bool_value")) {
                object.bool_value = message.bool_value;
                if (options.oneofs)
                    object.oneof_value = "bool_value";
            }
            if (message.int32_value != null && Object.hasOwnProperty.call(message, "int32_value")) {
                object.int32_value = message.int32_value;
                if (options.oneofs)
                    object.oneof_value = "int32_value";
            }
            if (message.uint32_value != null && Object.hasOwnProperty.call(message, "uint32_value")) {
                object.uint32_value = message.uint32_value;
                if (options.oneofs)
                    object.oneof_value = "uint32_value";
            }
            if (message.int64_value != null && Object.hasOwnProperty.call(message, "int64_value")) {
                if (typeof BigInt !== "undefined" && options.longs === BigInt)
                    object.int64_value = typeof message.int64_value === "number" ? BigInt(message.int64_value) : $util.Long.fromBits(message.int64_value.low >>> 0, message.int64_value.high >>> 0, false).toBigInt();
                else if (typeof message.int64_value === "number")
                    object.int64_value = options.longs === String ? String(message.int64_value) : message.int64_value;
                else
                    object.int64_value = options.longs === String ? $util.Long.prototype.toString.call(message.int64_value) : options.longs === Number ? new $util.LongBits(message.int64_value.low >>> 0, message.int64_value.high >>> 0).toNumber() : message.int64_value;
                if (options.oneofs)
                    object.oneof_value = "int64_value";
            }
            if (message.uint64_value != null && Object.hasOwnProperty.call(message, "uint64_value")) {
                if (typeof BigInt !== "undefined" && options.longs === BigInt)
                    object.uint64_value = typeof message.uint64_value === "number" ? BigInt(message.uint64_value) : $util.Long.fromBits(message.uint64_value.low >>> 0, message.uint64_value.high >>> 0, true).toBigInt();
                else if (typeof message.uint64_value === "number")
                    object.uint64_value = options.longs === String ? String(message.uint64_value) : message.uint64_value;
                else
                    object.uint64_value = options.longs === String ? $util.Long.prototype.toString.call(message.uint64_value) : options.longs === Number ? new $util.LongBits(message.uint64_value.low >>> 0, message.uint64_value.high >>> 0).toNumber(true) : message.uint64_value;
                if (options.oneofs)
                    object.oneof_value = "uint64_value";
            }
            if (message.float_value != null && Object.hasOwnProperty.call(message, "float_value")) {
                object.float_value = options.json && !isFinite(message.float_value) ? String(message.float_value) : message.float_value;
                if (options.oneofs)
                    object.oneof_value = "float_value";
            }
            if (message.double_value != null && Object.hasOwnProperty.call(message, "double_value")) {
                object.double_value = options.json && !isFinite(message.double_value) ? String(message.double_value) : message.double_value;
                if (options.oneofs)
                    object.oneof_value = "double_value";
            }
            if (message.bytes_value != null && Object.hasOwnProperty.call(message, "bytes_value")) {
                object.bytes_value = options.bytes === String ? $util.base64.encode(message.bytes_value, 0, message.bytes_value.length) : options.bytes === Array ? Array.prototype.slice.call(message.bytes_value) : message.bytes_value;
                if (options.oneofs)
                    object.oneof_value = "bytes_value";
            }
            if (message.string_fix != null && Object.hasOwnProperty.call(message, "string_fix")) {
                object.string_fix = message.string_fix;
                if (options.oneofs)
                    object.oneof_value = "string_fix";
            }
            if (message.fixedSource && message.fixedSource.length) {
                object.fixedSource = [];
                for (let j = 0; j < message.fixedSource.length; ++j)
                    object.fixedSource[j] = message.fixedSource[j];
            }
            if (message.combo_type != null && Object.hasOwnProperty.call(message, "combo_type")) {
                object.combo_type = $root.MODEL_DES.Message_Combox_Type.toObject(message.combo_type, options, q + 1);
                if (options.oneofs)
                    object.oneof_value = "combo_type";
            }
            if (message.unit != null && Object.hasOwnProperty.call(message, "unit"))
                object.unit = message.unit;
            return object;
        };

        Message_Attribute.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Attribute.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Message_Attribute";
        };

        return Message_Attribute;
    })();

    MODEL_DES.Message_ComboAttr = (function() {

        function Message_ComboAttr(properties) {
            this.array_attr = [];
            this.combox_attr = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_ComboAttr.prototype.comb_name = "";
        Message_ComboAttr.prototype.key = "";
        Message_ComboAttr.prototype.desc = "";
        Message_ComboAttr.prototype.array_attr = $util.emptyArray;
        Message_ComboAttr.prototype.combox_attr = $util.emptyArray;

        Message_ComboAttr.create = function create(properties) {
            return new Message_ComboAttr(properties);
        };

        Message_ComboAttr.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.comb_name != null && Object.hasOwnProperty.call(message, "comb_name"))
                writer.uint32(10).string(message.comb_name);
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(18).string(message.key);
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(26).string(message.desc);
            if (message.array_attr != null && message.array_attr.length)
                for (let i = 0; i < message.array_attr.length; ++i)
                    $root.MODEL_DES.Message_ArrayAttr.encode(message.array_attr[i], writer.uint32(82).fork(), q + 1).ldelim();
            if (message.combox_attr != null && message.combox_attr.length)
                for (let i = 0; i < message.combox_attr.length; ++i)
                    $root.MODEL_DES.Message_ComboAttr.encode(message.combox_attr[i], writer.uint32(90).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_ComboAttr.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Message_ComboAttr();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.comb_name = reader.string();
                        break;
                    }
                case 2: {
                        message.key = reader.string();
                        break;
                    }
                case 3: {
                        message.desc = reader.string();
                        break;
                    }
                case 10: {
                        if (!(message.array_attr && message.array_attr.length))
                            message.array_attr = [];
                        message.array_attr.push($root.MODEL_DES.Message_ArrayAttr.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 11: {
                        if (!(message.combox_attr && message.combox_attr.length))
                            message.combox_attr = [];
                        message.combox_attr.push($root.MODEL_DES.Message_ComboAttr.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Message_ComboAttr.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Message_ComboAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Message_ComboAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Message_ComboAttr();
            if (object.comb_name != null)
                message.comb_name = String(object.comb_name);
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.array_attr) {
                if (!Array.isArray(object.array_attr))
                    throw TypeError(".MODEL_DES.Message_ComboAttr.array_attr: array expected");
                message.array_attr = [];
                for (let i = 0; i < object.array_attr.length; ++i) {
                    if (!$util.isObject(object.array_attr[i]))
                        throw TypeError(".MODEL_DES.Message_ComboAttr.array_attr: object expected");
                    message.array_attr[i] = $root.MODEL_DES.Message_ArrayAttr.fromObject(object.array_attr[i], long + 1);
                }
            }
            if (object.combox_attr) {
                if (!Array.isArray(object.combox_attr))
                    throw TypeError(".MODEL_DES.Message_ComboAttr.combox_attr: array expected");
                message.combox_attr = [];
                for (let i = 0; i < object.combox_attr.length; ++i) {
                    if (!$util.isObject(object.combox_attr[i]))
                        throw TypeError(".MODEL_DES.Message_ComboAttr.combox_attr: object expected");
                    message.combox_attr[i] = $root.MODEL_DES.Message_ComboAttr.fromObject(object.combox_attr[i], long + 1);
                }
            }
            return message;
        };

        Message_ComboAttr.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults) {
                object.array_attr = [];
                object.combox_attr = [];
            }
            if (options.defaults) {
                object.comb_name = "";
                object.key = "";
                object.desc = "";
            }
            if (message.comb_name != null && Object.hasOwnProperty.call(message, "comb_name"))
                object.comb_name = message.comb_name;
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.array_attr && message.array_attr.length) {
                object.array_attr = [];
                for (let j = 0; j < message.array_attr.length; ++j)
                    object.array_attr[j] = $root.MODEL_DES.Message_ArrayAttr.toObject(message.array_attr[j], options, q + 1);
            }
            if (message.combox_attr && message.combox_attr.length) {
                object.combox_attr = [];
                for (let j = 0; j < message.combox_attr.length; ++j)
                    object.combox_attr[j] = $root.MODEL_DES.Message_ComboAttr.toObject(message.combox_attr[j], options, q + 1);
            }
            return object;
        };

        Message_ComboAttr.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_ComboAttr.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Message_ComboAttr";
        };

        return Message_ComboAttr;
    })();

    MODEL_DES.Message_ArrayAttr = (function() {

        function Message_ArrayAttr(properties) {
            this.attr_params = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_ArrayAttr.prototype.group_key = "";
        Message_ArrayAttr.prototype.group_name = "";
        Message_ArrayAttr.prototype.option = 0;
        Message_ArrayAttr.prototype.attr_params = $util.emptyArray;

        Message_ArrayAttr.create = function create(properties) {
            return new Message_ArrayAttr(properties);
        };

        Message_ArrayAttr.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.group_name != null && Object.hasOwnProperty.call(message, "group_name"))
                writer.uint32(10).string(message.group_name);
            if (message.option != null && Object.hasOwnProperty.call(message, "option"))
                writer.uint32(16).int32(message.option);
            if (message.group_key != null && Object.hasOwnProperty.call(message, "group_key"))
                writer.uint32(26).string(message.group_key);
            if (message.attr_params != null && message.attr_params.length)
                for (let i = 0; i < message.attr_params.length; ++i)
                    $root.MODEL_DES.Message_Attribute.encode(message.attr_params[i], writer.uint32(90).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_ArrayAttr.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Message_ArrayAttr();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 3: {
                        message.group_key = reader.string();
                        break;
                    }
                case 1: {
                        message.group_name = reader.string();
                        break;
                    }
                case 2: {
                        message.option = reader.int32();
                        break;
                    }
                case 11: {
                        if (!(message.attr_params && message.attr_params.length))
                            message.attr_params = [];
                        message.attr_params.push($root.MODEL_DES.Message_Attribute.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Message_ArrayAttr.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Message_ArrayAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Message_ArrayAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Message_ArrayAttr();
            if (object.group_key != null)
                message.group_key = String(object.group_key);
            if (object.group_name != null)
                message.group_name = String(object.group_name);
            switch (object.option) {
            default:
                if (typeof object.option === "number") {
                    message.option = object.option;
                    break;
                }
                break;
            case "REQUIRED_E":
            case 0:
                message.option = 0;
                break;
            case "OPTIONAL_E":
            case 1:
                message.option = 1;
                break;
            }
            if (object.attr_params) {
                if (!Array.isArray(object.attr_params))
                    throw TypeError(".MODEL_DES.Message_ArrayAttr.attr_params: array expected");
                message.attr_params = [];
                for (let i = 0; i < object.attr_params.length; ++i) {
                    if (!$util.isObject(object.attr_params[i]))
                        throw TypeError(".MODEL_DES.Message_ArrayAttr.attr_params: object expected");
                    message.attr_params[i] = $root.MODEL_DES.Message_Attribute.fromObject(object.attr_params[i], long + 1);
                }
            }
            return message;
        };

        Message_ArrayAttr.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.attr_params = [];
            if (options.defaults) {
                object.group_name = "";
                object.option = options.enums === String ? "REQUIRED_E" : 0;
                object.group_key = "";
            }
            if (message.group_name != null && Object.hasOwnProperty.call(message, "group_name"))
                object.group_name = message.group_name;
            if (message.option != null && Object.hasOwnProperty.call(message, "option"))
                object.option = options.enums === String ? $root.MODEL_DES.MESSAGE_ATTRIBUTE_OPTION[message.option] === undefined ? message.option : $root.MODEL_DES.MESSAGE_ATTRIBUTE_OPTION[message.option] : message.option;
            if (message.group_key != null && Object.hasOwnProperty.call(message, "group_key"))
                object.group_key = message.group_key;
            if (message.attr_params && message.attr_params.length) {
                object.attr_params = [];
                for (let j = 0; j < message.attr_params.length; ++j)
                    object.attr_params[j] = $root.MODEL_DES.Message_Attribute.toObject(message.attr_params[j], options, q + 1);
            }
            return object;
        };

        Message_ArrayAttr.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_ArrayAttr.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Message_ArrayAttr";
        };

        return Message_ArrayAttr;
    })();

    MODEL_DES.COMMON_ATTR_TYPE = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "COMBOX_E"] = 0;
        values[valuesById[1] = "ARRAY_E"] = 1;
        return values;
    })();

    MODEL_DES.Message_CommonAttr = (function() {

        function Message_CommonAttr(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_CommonAttr.prototype.key = "";
        Message_CommonAttr.prototype.type = 0;
        Message_CommonAttr.prototype.combox_param = null;
        Message_CommonAttr.prototype.array_param = null;
        Message_CommonAttr.prototype.clone_enable = false;

        let $oneOfFields;

        Object.defineProperty(Message_CommonAttr.prototype, "oneof_componentValue", {
            get: $util.oneOfGetter($oneOfFields = ["combox_param", "array_param"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Message_CommonAttr.create = function create(properties) {
            return new Message_CommonAttr(properties);
        };

        Message_CommonAttr.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(10).string(message.key);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(80).int32(message.type);
            if (message.combox_param != null && Object.hasOwnProperty.call(message, "combox_param"))
                $root.MODEL_DES.Message_ComboAttr.encode(message.combox_param, writer.uint32(90).fork(), q + 1).ldelim();
            if (message.array_param != null && Object.hasOwnProperty.call(message, "array_param"))
                $root.MODEL_DES.Message_ArrayAttr.encode(message.array_param, writer.uint32(98).fork(), q + 1).ldelim();
            if (message.clone_enable != null && Object.hasOwnProperty.call(message, "clone_enable"))
                writer.uint32(256).bool(message.clone_enable);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_CommonAttr.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Message_CommonAttr();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.key = reader.string();
                        break;
                    }
                case 10: {
                        message.type = reader.int32();
                        break;
                    }
                case 11: {
                        message.combox_param = $root.MODEL_DES.Message_ComboAttr.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 12: {
                        message.array_param = $root.MODEL_DES.Message_ArrayAttr.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 32: {
                        message.clone_enable = reader.bool();
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Message_CommonAttr.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Message_CommonAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Message_CommonAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Message_CommonAttr();
            if (object.key != null)
                message.key = String(object.key);
            switch (object.type) {
            default:
                if (typeof object.type === "number") {
                    message.type = object.type;
                    break;
                }
                break;
            case "COMBOX_E":
            case 0:
                message.type = 0;
                break;
            case "ARRAY_E":
            case 1:
                message.type = 1;
                break;
            }
            if (object.combox_param != null) {
                if (!$util.isObject(object.combox_param))
                    throw TypeError(".MODEL_DES.Message_CommonAttr.combox_param: object expected");
                message.combox_param = $root.MODEL_DES.Message_ComboAttr.fromObject(object.combox_param, long + 1);
            }
            if (object.array_param != null) {
                if (!$util.isObject(object.array_param))
                    throw TypeError(".MODEL_DES.Message_CommonAttr.array_param: object expected");
                message.array_param = $root.MODEL_DES.Message_ArrayAttr.fromObject(object.array_param, long + 1);
            }
            if (object.clone_enable != null)
                message.clone_enable = Boolean(object.clone_enable);
            return message;
        };

        Message_CommonAttr.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.key = "";
                object.type = options.enums === String ? "COMBOX_E" : 0;
                object.clone_enable = false;
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = options.enums === String ? $root.MODEL_DES.COMMON_ATTR_TYPE[message.type] === undefined ? message.type : $root.MODEL_DES.COMMON_ATTR_TYPE[message.type] : message.type;
            if (message.combox_param != null && Object.hasOwnProperty.call(message, "combox_param")) {
                object.combox_param = $root.MODEL_DES.Message_ComboAttr.toObject(message.combox_param, options, q + 1);
                if (options.oneofs)
                    object.oneof_componentValue = "combox_param";
            }
            if (message.array_param != null && Object.hasOwnProperty.call(message, "array_param")) {
                object.array_param = $root.MODEL_DES.Message_ArrayAttr.toObject(message.array_param, options, q + 1);
                if (options.oneofs)
                    object.oneof_componentValue = "array_param";
            }
            if (message.clone_enable != null && Object.hasOwnProperty.call(message, "clone_enable"))
                object.clone_enable = message.clone_enable;
            return object;
        };

        Message_CommonAttr.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_CommonAttr.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Message_CommonAttr";
        };

        return Message_CommonAttr;
    })();

    MODEL_DES.Robot_Child_Function = (function() {

        function Robot_Child_Function(properties) {
            this.attr = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Robot_Child_Function.prototype.type = "";
        Robot_Child_Function.prototype.desc = "";
        Robot_Child_Function.prototype.key = "";
        Robot_Child_Function.prototype.attr = $util.emptyArray;

        Robot_Child_Function.create = function create(properties) {
            return new Robot_Child_Function(properties);
        };

        Robot_Child_Function.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(10).string(message.type);
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(18).string(message.desc);
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(26).string(message.key);
            if (message.attr != null && message.attr.length)
                for (let i = 0; i < message.attr.length; ++i)
                    $root.MODEL_DES.Message_CommonAttr.encode(message.attr[i], writer.uint32(82).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Robot_Child_Function.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Robot_Child_Function();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.type = reader.string();
                        break;
                    }
                case 2: {
                        message.desc = reader.string();
                        break;
                    }
                case 3: {
                        message.key = reader.string();
                        break;
                    }
                case 10: {
                        if (!(message.attr && message.attr.length))
                            message.attr = [];
                        message.attr.push($root.MODEL_DES.Message_CommonAttr.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Robot_Child_Function.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Robot_Child_Function)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Robot_Child_Function: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Robot_Child_Function();
            if (object.type != null)
                message.type = String(object.type);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.key != null)
                message.key = String(object.key);
            if (object.attr) {
                if (!Array.isArray(object.attr))
                    throw TypeError(".MODEL_DES.Robot_Child_Function.attr: array expected");
                message.attr = [];
                for (let i = 0; i < object.attr.length; ++i) {
                    if (!$util.isObject(object.attr[i]))
                        throw TypeError(".MODEL_DES.Robot_Child_Function.attr: object expected");
                    message.attr[i] = $root.MODEL_DES.Message_CommonAttr.fromObject(object.attr[i], long + 1);
                }
            }
            return message;
        };

        Robot_Child_Function.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.attr = [];
            if (options.defaults) {
                object.type = "";
                object.desc = "";
                object.key = "";
            }
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = message.type;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.attr && message.attr.length) {
                object.attr = [];
                for (let j = 0; j < message.attr.length; ++j)
                    object.attr[j] = $root.MODEL_DES.Message_CommonAttr.toObject(message.attr[j], options, q + 1);
            }
            return object;
        };

        Robot_Child_Function.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Robot_Child_Function.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Robot_Child_Function";
        };

        return Robot_Child_Function;
    })();

    MODEL_DES.Robot_Function = (function() {

        function Robot_Function(properties) {
            this.child_function = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Robot_Function.prototype.type = "";
        Robot_Function.prototype.desc = "";
        Robot_Function.prototype.child_function = $util.emptyArray;

        Robot_Function.create = function create(properties) {
            return new Robot_Function(properties);
        };

        Robot_Function.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(10).string(message.type);
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(18).string(message.desc);
            if (message.child_function != null && message.child_function.length)
                for (let i = 0; i < message.child_function.length; ++i)
                    $root.MODEL_DES.Robot_Child_Function.encode(message.child_function[i], writer.uint32(90).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Robot_Function.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Robot_Function();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.type = reader.string();
                        break;
                    }
                case 2: {
                        message.desc = reader.string();
                        break;
                    }
                case 11: {
                        if (!(message.child_function && message.child_function.length))
                            message.child_function = [];
                        message.child_function.push($root.MODEL_DES.Robot_Child_Function.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Robot_Function.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Robot_Function)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Robot_Function: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Robot_Function();
            if (object.type != null)
                message.type = String(object.type);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.child_function) {
                if (!Array.isArray(object.child_function))
                    throw TypeError(".MODEL_DES.Robot_Function.child_function: array expected");
                message.child_function = [];
                for (let i = 0; i < object.child_function.length; ++i) {
                    if (!$util.isObject(object.child_function[i]))
                        throw TypeError(".MODEL_DES.Robot_Function.child_function: object expected");
                    message.child_function[i] = $root.MODEL_DES.Robot_Child_Function.fromObject(object.child_function[i], long + 1);
                }
            }
            return message;
        };

        Robot_Function.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.child_function = [];
            if (options.defaults) {
                object.type = "";
                object.desc = "";
            }
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = message.type;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.child_function && message.child_function.length) {
                object.child_function = [];
                for (let j = 0; j < message.child_function.length; ++j)
                    object.child_function[j] = $root.MODEL_DES.Robot_Child_Function.toObject(message.child_function[j], options, q + 1);
            }
            return object;
        };

        Robot_Function.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Robot_Function.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Robot_Function";
        };

        return Robot_Function;
    })();

    MODEL_DES.Robot_Description = (function() {

        function Robot_Description(properties) {
            this["function"] = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Robot_Description.prototype.version = "";
        Robot_Description.prototype["function"] = $util.emptyArray;

        Robot_Description.create = function create(properties) {
            return new Robot_Description(properties);
        };

        Robot_Description.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.version != null && Object.hasOwnProperty.call(message, "version"))
                writer.uint32(10).string(message.version);
            if (message["function"] != null && message["function"].length)
                for (let i = 0; i < message["function"].length; ++i)
                    $root.MODEL_DES.Robot_Function.encode(message["function"][i], writer.uint32(98).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Robot_Description.decode = function decode(reader, length, error, long) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            if (long === undefined)
                long = 0;
            if (long > $Reader.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let end, message;
            if (length === undefined)
                end = reader.len;
            else {
                end = reader.pos + length;
                if (end > reader.len)
                    throw RangeError("index out of range");
                length = reader.len;
                reader.len = end;
            }
            message = new $root.MODEL_DES.Robot_Description();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.version = reader.string();
                        break;
                    }
                case 12: {
                        if (!(message["function"] && message["function"].length))
                            message["function"] = [];
                        message["function"].push($root.MODEL_DES.Robot_Function.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                default:
                    reader.skipType(tag & 7, long);
                    (message.$unknown || (message.$unknown = [])).push(Uint8Array.prototype.slice.call(reader.buf, $at, reader.pos));
                    break;
                }
            }
            if (length !== undefined) {
                if (reader.pos !== end)
                    throw RangeError("index out of range");
                reader.len = length;
            }
            return message;
        };

        Robot_Description.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_DES.Robot_Description)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_DES.Robot_Description: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_DES.Robot_Description();
            if (object.version != null)
                message.version = String(object.version);
            if (object["function"]) {
                if (!Array.isArray(object["function"]))
                    throw TypeError(".MODEL_DES.Robot_Description.function: array expected");
                message["function"] = [];
                for (let i = 0; i < object["function"].length; ++i) {
                    if (!$util.isObject(object["function"][i]))
                        throw TypeError(".MODEL_DES.Robot_Description.function: object expected");
                    message["function"][i] = $root.MODEL_DES.Robot_Function.fromObject(object["function"][i], long + 1);
                }
            }
            return message;
        };

        Robot_Description.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object["function"] = [];
            if (options.defaults)
                object.version = "";
            if (message.version != null && Object.hasOwnProperty.call(message, "version"))
                object.version = message.version;
            if (message["function"] && message["function"].length) {
                object["function"] = [];
                for (let j = 0; j < message["function"].length; ++j)
                    object["function"][j] = $root.MODEL_DES.Robot_Function.toObject(message["function"][j], options, q + 1);
            }
            return object;
        };

        Robot_Description.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Robot_Description.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_DES.Robot_Description";
        };

        return Robot_Description;
    })();

    return MODEL_DES;
})();

export { $root as default };
