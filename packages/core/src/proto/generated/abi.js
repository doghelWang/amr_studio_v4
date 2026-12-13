/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import $protobuf from "protobufjs/minimal.js";

const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

/** copies kept unknown-field bytes into the output as they are */
const $writeRaw = (val, buf, pos) => { for (let i = 0; i < val.length; ++i) buf[pos + i] = val[i]; };

const $root = $protobuf.roots["amr_abi"] || ($protobuf.roots["amr_abi"] = {});

export const MODEL_ABI = $root.MODEL_ABI = (() => {

    const MODEL_ABI = {};

    MODEL_ABI.MESSAGE_ATTRIBUTE_TYPE = (function() {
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

    MODEL_ABI.MESSAGE_ATTRIBUTE_OPTION = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "REQUIRED_E"] = 0;
        values[valuesById[1] = "OPTIONAL_E"] = 1;
        return values;
    })();

    MODEL_ABI.Message_Combox_Item = (function() {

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
                    $root.MODEL_ABI.Message_Attribute.encode(message.array_cmob_ele[i], writer.uint32(26).fork(), q + 1).ldelim();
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
            message = new $root.MODEL_ABI.Message_Combox_Item();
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
                        message.array_cmob_ele.push($root.MODEL_ABI.Message_Attribute.decode(reader, reader.uint32(), undefined, long + 1));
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
            if (object instanceof $root.MODEL_ABI.Message_Combox_Item)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Combox_Item: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Combox_Item();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.array_cmob_ele) {
                if (!Array.isArray(object.array_cmob_ele))
                    throw TypeError(".MODEL_ABI.Message_Combox_Item.array_cmob_ele: array expected");
                message.array_cmob_ele = [];
                for (let i = 0; i < object.array_cmob_ele.length; ++i) {
                    if (!$util.isObject(object.array_cmob_ele[i]))
                        throw TypeError(".MODEL_ABI.Message_Combox_Item.array_cmob_ele: object expected");
                    message.array_cmob_ele[i] = $root.MODEL_ABI.Message_Attribute.fromObject(object.array_cmob_ele[i], long + 1);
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
                    object.array_cmob_ele[j] = $root.MODEL_ABI.Message_Attribute.toObject(message.array_cmob_ele[j], options, q + 1);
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
            return typeUrlPrefix + "/MODEL_ABI.Message_Combox_Item";
        };

        return Message_Combox_Item;
    })();

    MODEL_ABI.Message_Combox_Type = (function() {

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
                    $root.MODEL_ABI.Message_Combox_Item.encode(message.type_groups[i], writer.uint32(26).fork(), q + 1).ldelim();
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
            message = new $root.MODEL_ABI.Message_Combox_Type();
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
                        message.type_groups.push($root.MODEL_ABI.Message_Combox_Item.decode(reader, reader.uint32(), undefined, long + 1));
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
            if (object instanceof $root.MODEL_ABI.Message_Combox_Type)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Combox_Type: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Combox_Type();
            if (object.type_key != null)
                message.type_key = String(object.type_key);
            if (object.type_desc != null)
                message.type_desc = String(object.type_desc);
            if (object.type_groups) {
                if (!Array.isArray(object.type_groups))
                    throw TypeError(".MODEL_ABI.Message_Combox_Type.type_groups: array expected");
                message.type_groups = [];
                for (let i = 0; i < object.type_groups.length; ++i) {
                    if (!$util.isObject(object.type_groups[i]))
                        throw TypeError(".MODEL_ABI.Message_Combox_Type.type_groups: object expected");
                    message.type_groups[i] = $root.MODEL_ABI.Message_Combox_Item.fromObject(object.type_groups[i], long + 1);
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
                    object.type_groups[j] = $root.MODEL_ABI.Message_Combox_Item.toObject(message.type_groups[j], options, q + 1);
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
            return typeUrlPrefix + "/MODEL_ABI.Message_Combox_Type";
        };

        return Message_Combox_Type;
    })();

    MODEL_ABI.Message_Attribute = (function() {

        function Message_Attribute(properties) {
            this.fixed_source = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Attribute.prototype.key = "";
        Message_Attribute.prototype.desc = "";
        Message_Attribute.prototype.tips = "";
        Message_Attribute.prototype.maxCount = 0;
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
        Message_Attribute.prototype.int32_maxvalue = null;
        Message_Attribute.prototype.uint32_maxvalue = null;
        Message_Attribute.prototype.int64_maxvalue = null;
        Message_Attribute.prototype.uint64_maxvalue = null;
        Message_Attribute.prototype.float_maxvalue = null;
        Message_Attribute.prototype.double_maxvalue = null;
        Message_Attribute.prototype.int32_minvalue = null;
        Message_Attribute.prototype.uint32_minvalue = null;
        Message_Attribute.prototype.int64_minvalue = null;
        Message_Attribute.prototype.uint64_minvalue = null;
        Message_Attribute.prototype.float_minvalue = null;
        Message_Attribute.prototype.double_minvalue = null;
        Message_Attribute.prototype.unit = "";
        Message_Attribute.prototype.fixed_source = $util.emptyArray;
        Message_Attribute.prototype.copy_enable = false;
        Message_Attribute.prototype.option = 0;

        let $oneOfFields;

        Object.defineProperty(Message_Attribute.prototype, "oneof_value", {
            get: $util.oneOfGetter($oneOfFields = ["string_value", "bool_value", "int32_value", "uint32_value", "int64_value", "uint64_value", "float_value", "double_value", "bytes_value", "string_fix", "combo_type"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Object.defineProperty(Message_Attribute.prototype, "oneof_maxValue", {
            get: $util.oneOfGetter($oneOfFields = ["int32_maxvalue", "uint32_maxvalue", "int64_maxvalue", "uint64_maxvalue", "float_maxvalue", "double_maxvalue"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Object.defineProperty(Message_Attribute.prototype, "oneof_minValue", {
            get: $util.oneOfGetter($oneOfFields = ["int32_minvalue", "uint32_minvalue", "int64_minvalue", "uint64_minvalue", "float_minvalue", "double_minvalue"]),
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
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(18).string(message.desc);
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                writer.uint32(26).string(message.tips);
            if (message.maxCount != null && Object.hasOwnProperty.call(message, "maxCount"))
                writer.uint32(32).int32(message.maxCount);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(40).int32(message.type);
            if (message.string_value != null && Object.hasOwnProperty.call(message, "string_value"))
                writer.uint32(82).string(message.string_value);
            if (message.bool_value != null && Object.hasOwnProperty.call(message, "bool_value"))
                writer.uint32(88).bool(message.bool_value);
            if (message.int32_value != null && Object.hasOwnProperty.call(message, "int32_value"))
                writer.uint32(96).int32(message.int32_value);
            if (message.uint32_value != null && Object.hasOwnProperty.call(message, "uint32_value"))
                writer.uint32(104).uint32(message.uint32_value);
            if (message.int64_value != null && Object.hasOwnProperty.call(message, "int64_value"))
                writer.uint32(112).int64(message.int64_value);
            if (message.uint64_value != null && Object.hasOwnProperty.call(message, "uint64_value"))
                writer.uint32(120).uint64(message.uint64_value);
            if (message.float_value != null && Object.hasOwnProperty.call(message, "float_value"))
                writer.uint32(133).float(message.float_value);
            if (message.double_value != null && Object.hasOwnProperty.call(message, "double_value"))
                writer.uint32(137).double(message.double_value);
            if (message.bytes_value != null && Object.hasOwnProperty.call(message, "bytes_value"))
                writer.uint32(146).bytes(message.bytes_value);
            if (message.string_fix != null && Object.hasOwnProperty.call(message, "string_fix"))
                writer.uint32(154).string(message.string_fix);
            if (message.combo_type != null && Object.hasOwnProperty.call(message, "combo_type"))
                $root.MODEL_ABI.Message_Combox_Type.encode(message.combo_type, writer.uint32(162).fork(), q + 1).ldelim();
            if (message.int32_maxvalue != null && Object.hasOwnProperty.call(message, "int32_maxvalue"))
                writer.uint32(240).int32(message.int32_maxvalue);
            if (message.uint32_maxvalue != null && Object.hasOwnProperty.call(message, "uint32_maxvalue"))
                writer.uint32(248).uint32(message.uint32_maxvalue);
            if (message.int64_maxvalue != null && Object.hasOwnProperty.call(message, "int64_maxvalue"))
                writer.uint32(256).int64(message.int64_maxvalue);
            if (message.uint64_maxvalue != null && Object.hasOwnProperty.call(message, "uint64_maxvalue"))
                writer.uint32(264).uint64(message.uint64_maxvalue);
            if (message.float_maxvalue != null && Object.hasOwnProperty.call(message, "float_maxvalue"))
                writer.uint32(277).float(message.float_maxvalue);
            if (message.double_maxvalue != null && Object.hasOwnProperty.call(message, "double_maxvalue"))
                writer.uint32(281).double(message.double_maxvalue);
            if (message.int32_minvalue != null && Object.hasOwnProperty.call(message, "int32_minvalue"))
                writer.uint32(320).int32(message.int32_minvalue);
            if (message.uint32_minvalue != null && Object.hasOwnProperty.call(message, "uint32_minvalue"))
                writer.uint32(328).uint32(message.uint32_minvalue);
            if (message.int64_minvalue != null && Object.hasOwnProperty.call(message, "int64_minvalue"))
                writer.uint32(336).int64(message.int64_minvalue);
            if (message.uint64_minvalue != null && Object.hasOwnProperty.call(message, "uint64_minvalue"))
                writer.uint32(344).uint64(message.uint64_minvalue);
            if (message.float_minvalue != null && Object.hasOwnProperty.call(message, "float_minvalue"))
                writer.uint32(357).float(message.float_minvalue);
            if (message.double_minvalue != null && Object.hasOwnProperty.call(message, "double_minvalue"))
                writer.uint32(361).double(message.double_minvalue);
            if (message.unit != null && Object.hasOwnProperty.call(message, "unit"))
                writer.uint32(402).string(message.unit);
            if (message.fixed_source != null && message.fixed_source.length)
                for (let i = 0; i < message.fixed_source.length; ++i)
                    writer.uint32(410).string(message.fixed_source[i]);
            if (message.copy_enable != null && Object.hasOwnProperty.call(message, "copy_enable"))
                writer.uint32(416).bool(message.copy_enable);
            if (message.option != null && Object.hasOwnProperty.call(message, "option"))
                writer.uint32(424).int32(message.option);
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
            message = new $root.MODEL_ABI.Message_Attribute();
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
                        message.tips = reader.string();
                        break;
                    }
                case 4: {
                        message.maxCount = reader.int32();
                        break;
                    }
                case 5: {
                        message.type = reader.int32();
                        break;
                    }
                case 10: {
                        message.string_value = reader.string();
                        break;
                    }
                case 11: {
                        message.bool_value = reader.bool();
                        break;
                    }
                case 12: {
                        message.int32_value = reader.int32();
                        break;
                    }
                case 13: {
                        message.uint32_value = reader.uint32();
                        break;
                    }
                case 14: {
                        message.int64_value = reader.int64();
                        break;
                    }
                case 15: {
                        message.uint64_value = reader.uint64();
                        break;
                    }
                case 16: {
                        message.float_value = reader.float();
                        break;
                    }
                case 17: {
                        message.double_value = reader.double();
                        break;
                    }
                case 18: {
                        message.bytes_value = reader.bytes();
                        break;
                    }
                case 19: {
                        message.string_fix = reader.string();
                        break;
                    }
                case 20: {
                        message.combo_type = $root.MODEL_ABI.Message_Combox_Type.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 30: {
                        message.int32_maxvalue = reader.int32();
                        break;
                    }
                case 31: {
                        message.uint32_maxvalue = reader.uint32();
                        break;
                    }
                case 32: {
                        message.int64_maxvalue = reader.int64();
                        break;
                    }
                case 33: {
                        message.uint64_maxvalue = reader.uint64();
                        break;
                    }
                case 34: {
                        message.float_maxvalue = reader.float();
                        break;
                    }
                case 35: {
                        message.double_maxvalue = reader.double();
                        break;
                    }
                case 40: {
                        message.int32_minvalue = reader.int32();
                        break;
                    }
                case 41: {
                        message.uint32_minvalue = reader.uint32();
                        break;
                    }
                case 42: {
                        message.int64_minvalue = reader.int64();
                        break;
                    }
                case 43: {
                        message.uint64_minvalue = reader.uint64();
                        break;
                    }
                case 44: {
                        message.float_minvalue = reader.float();
                        break;
                    }
                case 45: {
                        message.double_minvalue = reader.double();
                        break;
                    }
                case 50: {
                        message.unit = reader.string();
                        break;
                    }
                case 51: {
                        if (!(message.fixed_source && message.fixed_source.length))
                            message.fixed_source = [];
                        message.fixed_source.push(reader.string());
                        break;
                    }
                case 52: {
                        message.copy_enable = reader.bool();
                        break;
                    }
                case 53: {
                        message.option = reader.int32();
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
            if (object instanceof $root.MODEL_ABI.Message_Attribute)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Attribute: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Attribute();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.tips != null)
                message.tips = String(object.tips);
            if (object.maxCount != null)
                message.maxCount = object.maxCount | 0;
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
                    throw TypeError(".MODEL_ABI.Message_Attribute.combo_type: object expected");
                message.combo_type = $root.MODEL_ABI.Message_Combox_Type.fromObject(object.combo_type, long + 1);
            }
            if (object.int32_maxvalue != null)
                message.int32_maxvalue = object.int32_maxvalue | 0;
            if (object.uint32_maxvalue != null)
                message.uint32_maxvalue = object.uint32_maxvalue >>> 0;
            if (object.int64_maxvalue != null)
                if ($util.Long)
                    message.int64_maxvalue = $util.Long.fromValue(object.int64_maxvalue, false);
                else if (typeof object.int64_maxvalue === "string")
                    message.int64_maxvalue = parseInt(object.int64_maxvalue, 10);
                else if (typeof object.int64_maxvalue === "number")
                    message.int64_maxvalue = object.int64_maxvalue;
                else if (typeof object.int64_maxvalue === "object")
                    message.int64_maxvalue = new $util.LongBits(object.int64_maxvalue.low >>> 0, object.int64_maxvalue.high >>> 0).toNumber();
            if (object.uint64_maxvalue != null)
                if ($util.Long)
                    message.uint64_maxvalue = $util.Long.fromValue(object.uint64_maxvalue, true);
                else if (typeof object.uint64_maxvalue === "string")
                    message.uint64_maxvalue = parseInt(object.uint64_maxvalue, 10);
                else if (typeof object.uint64_maxvalue === "number")
                    message.uint64_maxvalue = object.uint64_maxvalue;
                else if (typeof object.uint64_maxvalue === "object")
                    message.uint64_maxvalue = new $util.LongBits(object.uint64_maxvalue.low >>> 0, object.uint64_maxvalue.high >>> 0).toNumber(true);
            if (object.float_maxvalue != null)
                message.float_maxvalue = Number(object.float_maxvalue);
            if (object.double_maxvalue != null)
                message.double_maxvalue = Number(object.double_maxvalue);
            if (object.int32_minvalue != null)
                message.int32_minvalue = object.int32_minvalue | 0;
            if (object.uint32_minvalue != null)
                message.uint32_minvalue = object.uint32_minvalue >>> 0;
            if (object.int64_minvalue != null)
                if ($util.Long)
                    message.int64_minvalue = $util.Long.fromValue(object.int64_minvalue, false);
                else if (typeof object.int64_minvalue === "string")
                    message.int64_minvalue = parseInt(object.int64_minvalue, 10);
                else if (typeof object.int64_minvalue === "number")
                    message.int64_minvalue = object.int64_minvalue;
                else if (typeof object.int64_minvalue === "object")
                    message.int64_minvalue = new $util.LongBits(object.int64_minvalue.low >>> 0, object.int64_minvalue.high >>> 0).toNumber();
            if (object.uint64_minvalue != null)
                if ($util.Long)
                    message.uint64_minvalue = $util.Long.fromValue(object.uint64_minvalue, true);
                else if (typeof object.uint64_minvalue === "string")
                    message.uint64_minvalue = parseInt(object.uint64_minvalue, 10);
                else if (typeof object.uint64_minvalue === "number")
                    message.uint64_minvalue = object.uint64_minvalue;
                else if (typeof object.uint64_minvalue === "object")
                    message.uint64_minvalue = new $util.LongBits(object.uint64_minvalue.low >>> 0, object.uint64_minvalue.high >>> 0).toNumber(true);
            if (object.float_minvalue != null)
                message.float_minvalue = Number(object.float_minvalue);
            if (object.double_minvalue != null)
                message.double_minvalue = Number(object.double_minvalue);
            if (object.unit != null)
                message.unit = String(object.unit);
            if (object.fixed_source) {
                if (!Array.isArray(object.fixed_source))
                    throw TypeError(".MODEL_ABI.Message_Attribute.fixed_source: array expected");
                message.fixed_source = [];
                for (let i = 0; i < object.fixed_source.length; ++i)
                    message.fixed_source[i] = String(object.fixed_source[i]);
            }
            if (object.copy_enable != null)
                message.copy_enable = Boolean(object.copy_enable);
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
                object.fixed_source = [];
            if (options.defaults) {
                object.key = "";
                object.desc = "";
                object.tips = "";
                object.maxCount = 0;
                object.type = options.enums === String ? "BYTES_E" : 0;
                object.unit = "";
                object.copy_enable = false;
                object.option = options.enums === String ? "REQUIRED_E" : 0;
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                object.tips = message.tips;
            if (message.maxCount != null && Object.hasOwnProperty.call(message, "maxCount"))
                object.maxCount = message.maxCount;
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = options.enums === String ? $root.MODEL_ABI.MESSAGE_ATTRIBUTE_TYPE[message.type] === undefined ? message.type : $root.MODEL_ABI.MESSAGE_ATTRIBUTE_TYPE[message.type] : message.type;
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
            if (message.combo_type != null && Object.hasOwnProperty.call(message, "combo_type")) {
                object.combo_type = $root.MODEL_ABI.Message_Combox_Type.toObject(message.combo_type, options, q + 1);
                if (options.oneofs)
                    object.oneof_value = "combo_type";
            }
            if (message.int32_maxvalue != null && Object.hasOwnProperty.call(message, "int32_maxvalue")) {
                object.int32_maxvalue = message.int32_maxvalue;
                if (options.oneofs)
                    object.oneof_maxValue = "int32_maxvalue";
            }
            if (message.uint32_maxvalue != null && Object.hasOwnProperty.call(message, "uint32_maxvalue")) {
                object.uint32_maxvalue = message.uint32_maxvalue;
                if (options.oneofs)
                    object.oneof_maxValue = "uint32_maxvalue";
            }
            if (message.int64_maxvalue != null && Object.hasOwnProperty.call(message, "int64_maxvalue")) {
                if (typeof BigInt !== "undefined" && options.longs === BigInt)
                    object.int64_maxvalue = typeof message.int64_maxvalue === "number" ? BigInt(message.int64_maxvalue) : $util.Long.fromBits(message.int64_maxvalue.low >>> 0, message.int64_maxvalue.high >>> 0, false).toBigInt();
                else if (typeof message.int64_maxvalue === "number")
                    object.int64_maxvalue = options.longs === String ? String(message.int64_maxvalue) : message.int64_maxvalue;
                else
                    object.int64_maxvalue = options.longs === String ? $util.Long.prototype.toString.call(message.int64_maxvalue) : options.longs === Number ? new $util.LongBits(message.int64_maxvalue.low >>> 0, message.int64_maxvalue.high >>> 0).toNumber() : message.int64_maxvalue;
                if (options.oneofs)
                    object.oneof_maxValue = "int64_maxvalue";
            }
            if (message.uint64_maxvalue != null && Object.hasOwnProperty.call(message, "uint64_maxvalue")) {
                if (typeof BigInt !== "undefined" && options.longs === BigInt)
                    object.uint64_maxvalue = typeof message.uint64_maxvalue === "number" ? BigInt(message.uint64_maxvalue) : $util.Long.fromBits(message.uint64_maxvalue.low >>> 0, message.uint64_maxvalue.high >>> 0, true).toBigInt();
                else if (typeof message.uint64_maxvalue === "number")
                    object.uint64_maxvalue = options.longs === String ? String(message.uint64_maxvalue) : message.uint64_maxvalue;
                else
                    object.uint64_maxvalue = options.longs === String ? $util.Long.prototype.toString.call(message.uint64_maxvalue) : options.longs === Number ? new $util.LongBits(message.uint64_maxvalue.low >>> 0, message.uint64_maxvalue.high >>> 0).toNumber(true) : message.uint64_maxvalue;
                if (options.oneofs)
                    object.oneof_maxValue = "uint64_maxvalue";
            }
            if (message.float_maxvalue != null && Object.hasOwnProperty.call(message, "float_maxvalue")) {
                object.float_maxvalue = options.json && !isFinite(message.float_maxvalue) ? String(message.float_maxvalue) : message.float_maxvalue;
                if (options.oneofs)
                    object.oneof_maxValue = "float_maxvalue";
            }
            if (message.double_maxvalue != null && Object.hasOwnProperty.call(message, "double_maxvalue")) {
                object.double_maxvalue = options.json && !isFinite(message.double_maxvalue) ? String(message.double_maxvalue) : message.double_maxvalue;
                if (options.oneofs)
                    object.oneof_maxValue = "double_maxvalue";
            }
            if (message.int32_minvalue != null && Object.hasOwnProperty.call(message, "int32_minvalue")) {
                object.int32_minvalue = message.int32_minvalue;
                if (options.oneofs)
                    object.oneof_minValue = "int32_minvalue";
            }
            if (message.uint32_minvalue != null && Object.hasOwnProperty.call(message, "uint32_minvalue")) {
                object.uint32_minvalue = message.uint32_minvalue;
                if (options.oneofs)
                    object.oneof_minValue = "uint32_minvalue";
            }
            if (message.int64_minvalue != null && Object.hasOwnProperty.call(message, "int64_minvalue")) {
                if (typeof BigInt !== "undefined" && options.longs === BigInt)
                    object.int64_minvalue = typeof message.int64_minvalue === "number" ? BigInt(message.int64_minvalue) : $util.Long.fromBits(message.int64_minvalue.low >>> 0, message.int64_minvalue.high >>> 0, false).toBigInt();
                else if (typeof message.int64_minvalue === "number")
                    object.int64_minvalue = options.longs === String ? String(message.int64_minvalue) : message.int64_minvalue;
                else
                    object.int64_minvalue = options.longs === String ? $util.Long.prototype.toString.call(message.int64_minvalue) : options.longs === Number ? new $util.LongBits(message.int64_minvalue.low >>> 0, message.int64_minvalue.high >>> 0).toNumber() : message.int64_minvalue;
                if (options.oneofs)
                    object.oneof_minValue = "int64_minvalue";
            }
            if (message.uint64_minvalue != null && Object.hasOwnProperty.call(message, "uint64_minvalue")) {
                if (typeof BigInt !== "undefined" && options.longs === BigInt)
                    object.uint64_minvalue = typeof message.uint64_minvalue === "number" ? BigInt(message.uint64_minvalue) : $util.Long.fromBits(message.uint64_minvalue.low >>> 0, message.uint64_minvalue.high >>> 0, true).toBigInt();
                else if (typeof message.uint64_minvalue === "number")
                    object.uint64_minvalue = options.longs === String ? String(message.uint64_minvalue) : message.uint64_minvalue;
                else
                    object.uint64_minvalue = options.longs === String ? $util.Long.prototype.toString.call(message.uint64_minvalue) : options.longs === Number ? new $util.LongBits(message.uint64_minvalue.low >>> 0, message.uint64_minvalue.high >>> 0).toNumber(true) : message.uint64_minvalue;
                if (options.oneofs)
                    object.oneof_minValue = "uint64_minvalue";
            }
            if (message.float_minvalue != null && Object.hasOwnProperty.call(message, "float_minvalue")) {
                object.float_minvalue = options.json && !isFinite(message.float_minvalue) ? String(message.float_minvalue) : message.float_minvalue;
                if (options.oneofs)
                    object.oneof_minValue = "float_minvalue";
            }
            if (message.double_minvalue != null && Object.hasOwnProperty.call(message, "double_minvalue")) {
                object.double_minvalue = options.json && !isFinite(message.double_minvalue) ? String(message.double_minvalue) : message.double_minvalue;
                if (options.oneofs)
                    object.oneof_minValue = "double_minvalue";
            }
            if (message.unit != null && Object.hasOwnProperty.call(message, "unit"))
                object.unit = message.unit;
            if (message.fixed_source && message.fixed_source.length) {
                object.fixed_source = [];
                for (let j = 0; j < message.fixed_source.length; ++j)
                    object.fixed_source[j] = message.fixed_source[j];
            }
            if (message.copy_enable != null && Object.hasOwnProperty.call(message, "copy_enable"))
                object.copy_enable = message.copy_enable;
            if (message.option != null && Object.hasOwnProperty.call(message, "option"))
                object.option = options.enums === String ? $root.MODEL_ABI.MESSAGE_ATTRIBUTE_OPTION[message.option] === undefined ? message.option : $root.MODEL_ABI.MESSAGE_ATTRIBUTE_OPTION[message.option] : message.option;
            return object;
        };

        Message_Attribute.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Attribute.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Message_Attribute";
        };

        return Message_Attribute;
    })();

    MODEL_ABI.Message_Custom_Combox_Element = (function() {

        function Message_Custom_Combox_Element(properties) {
            this.array_attr = [];
            this.combox_attr = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Custom_Combox_Element.prototype.key = "";
        Message_Custom_Combox_Element.prototype.desc = "";
        Message_Custom_Combox_Element.prototype.array_attr = $util.emptyArray;
        Message_Custom_Combox_Element.prototype.combox_attr = $util.emptyArray;

        Message_Custom_Combox_Element.create = function create(properties) {
            return new Message_Custom_Combox_Element(properties);
        };

        Message_Custom_Combox_Element.encode = function encode(message, writer, q) {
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
            if (message.array_attr != null && message.array_attr.length)
                for (let i = 0; i < message.array_attr.length; ++i)
                    $root.MODEL_ABI.Message_ArrayAttr.encode(message.array_attr[i], writer.uint32(82).fork(), q + 1).ldelim();
            if (message.combox_attr != null && message.combox_attr.length)
                for (let i = 0; i < message.combox_attr.length; ++i)
                    $root.MODEL_ABI.Message_ComboAttr.encode(message.combox_attr[i], writer.uint32(90).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Custom_Combox_Element.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Message_Custom_Combox_Element();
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
                case 10: {
                        if (!(message.array_attr && message.array_attr.length))
                            message.array_attr = [];
                        message.array_attr.push($root.MODEL_ABI.Message_ArrayAttr.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 11: {
                        if (!(message.combox_attr && message.combox_attr.length))
                            message.combox_attr = [];
                        message.combox_attr.push($root.MODEL_ABI.Message_ComboAttr.decode(reader, reader.uint32(), undefined, long + 1));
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

        Message_Custom_Combox_Element.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Message_Custom_Combox_Element)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Custom_Combox_Element: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Custom_Combox_Element();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.array_attr) {
                if (!Array.isArray(object.array_attr))
                    throw TypeError(".MODEL_ABI.Message_Custom_Combox_Element.array_attr: array expected");
                message.array_attr = [];
                for (let i = 0; i < object.array_attr.length; ++i) {
                    if (!$util.isObject(object.array_attr[i]))
                        throw TypeError(".MODEL_ABI.Message_Custom_Combox_Element.array_attr: object expected");
                    message.array_attr[i] = $root.MODEL_ABI.Message_ArrayAttr.fromObject(object.array_attr[i], long + 1);
                }
            }
            if (object.combox_attr) {
                if (!Array.isArray(object.combox_attr))
                    throw TypeError(".MODEL_ABI.Message_Custom_Combox_Element.combox_attr: array expected");
                message.combox_attr = [];
                for (let i = 0; i < object.combox_attr.length; ++i) {
                    if (!$util.isObject(object.combox_attr[i]))
                        throw TypeError(".MODEL_ABI.Message_Custom_Combox_Element.combox_attr: object expected");
                    message.combox_attr[i] = $root.MODEL_ABI.Message_ComboAttr.fromObject(object.combox_attr[i], long + 1);
                }
            }
            return message;
        };

        Message_Custom_Combox_Element.toObject = function toObject(message, options, q) {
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
                object.key = "";
                object.desc = "";
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.array_attr && message.array_attr.length) {
                object.array_attr = [];
                for (let j = 0; j < message.array_attr.length; ++j)
                    object.array_attr[j] = $root.MODEL_ABI.Message_ArrayAttr.toObject(message.array_attr[j], options, q + 1);
            }
            if (message.combox_attr && message.combox_attr.length) {
                object.combox_attr = [];
                for (let j = 0; j < message.combox_attr.length; ++j)
                    object.combox_attr[j] = $root.MODEL_ABI.Message_ComboAttr.toObject(message.combox_attr[j], options, q + 1);
            }
            return object;
        };

        Message_Custom_Combox_Element.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Custom_Combox_Element.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Message_Custom_Combox_Element";
        };

        return Message_Custom_Combox_Element;
    })();

    MODEL_ABI.Message_Custom_ComboAttr = (function() {

        function Message_Custom_ComboAttr(properties) {
            this.element = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Custom_ComboAttr.prototype.element = $util.emptyArray;
        Message_Custom_ComboAttr.prototype.default_select = "";

        Message_Custom_ComboAttr.create = function create(properties) {
            return new Message_Custom_ComboAttr(properties);
        };

        Message_Custom_ComboAttr.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.element != null && message.element.length)
                for (let i = 0; i < message.element.length; ++i)
                    $root.MODEL_ABI.Message_Custom_Combox_Element.encode(message.element[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.default_select != null && Object.hasOwnProperty.call(message, "default_select"))
                writer.uint32(18).string(message.default_select);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Custom_ComboAttr.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Message_Custom_ComboAttr();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.element && message.element.length))
                            message.element = [];
                        message.element.push($root.MODEL_ABI.Message_Custom_Combox_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 2: {
                        message.default_select = reader.string();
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

        Message_Custom_ComboAttr.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Message_Custom_ComboAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Custom_ComboAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Custom_ComboAttr();
            if (object.element) {
                if (!Array.isArray(object.element))
                    throw TypeError(".MODEL_ABI.Message_Custom_ComboAttr.element: array expected");
                message.element = [];
                for (let i = 0; i < object.element.length; ++i) {
                    if (!$util.isObject(object.element[i]))
                        throw TypeError(".MODEL_ABI.Message_Custom_ComboAttr.element: object expected");
                    message.element[i] = $root.MODEL_ABI.Message_Custom_Combox_Element.fromObject(object.element[i], long + 1);
                }
            }
            if (object.default_select != null)
                message.default_select = String(object.default_select);
            return message;
        };

        Message_Custom_ComboAttr.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.element = [];
            if (options.defaults)
                object.default_select = "";
            if (message.element && message.element.length) {
                object.element = [];
                for (let j = 0; j < message.element.length; ++j)
                    object.element[j] = $root.MODEL_ABI.Message_Custom_Combox_Element.toObject(message.element[j], options, q + 1);
            }
            if (message.default_select != null && Object.hasOwnProperty.call(message, "default_select"))
                object.default_select = message.default_select;
            return object;
        };

        Message_Custom_ComboAttr.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Custom_ComboAttr.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Message_Custom_ComboAttr";
        };

        return Message_Custom_ComboAttr;
    })();

    MODEL_ABI.Message_Normal_Combox_Element = (function() {

        function Message_Normal_Combox_Element(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Normal_Combox_Element.prototype.source_path = "";

        Message_Normal_Combox_Element.create = function create(properties) {
            return new Message_Normal_Combox_Element(properties);
        };

        Message_Normal_Combox_Element.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.source_path != null && Object.hasOwnProperty.call(message, "source_path"))
                writer.uint32(10).string(message.source_path);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Normal_Combox_Element.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Message_Normal_Combox_Element();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.source_path = reader.string();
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

        Message_Normal_Combox_Element.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Message_Normal_Combox_Element)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Normal_Combox_Element: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Normal_Combox_Element();
            if (object.source_path != null)
                message.source_path = String(object.source_path);
            return message;
        };

        Message_Normal_Combox_Element.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults)
                object.source_path = "";
            if (message.source_path != null && Object.hasOwnProperty.call(message, "source_path"))
                object.source_path = message.source_path;
            return object;
        };

        Message_Normal_Combox_Element.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Normal_Combox_Element.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Message_Normal_Combox_Element";
        };

        return Message_Normal_Combox_Element;
    })();

    MODEL_ABI.Message_Normal_ComboAttr = (function() {

        function Message_Normal_ComboAttr(properties) {
            this.element = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Normal_ComboAttr.prototype.element = $util.emptyArray;

        Message_Normal_ComboAttr.create = function create(properties) {
            return new Message_Normal_ComboAttr(properties);
        };

        Message_Normal_ComboAttr.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.element != null && message.element.length)
                for (let i = 0; i < message.element.length; ++i)
                    $root.MODEL_ABI.Message_Normal_Combox_Element.encode(message.element[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Normal_ComboAttr.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Message_Normal_ComboAttr();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.element && message.element.length))
                            message.element = [];
                        message.element.push($root.MODEL_ABI.Message_Normal_Combox_Element.decode(reader, reader.uint32(), undefined, long + 1));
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

        Message_Normal_ComboAttr.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Message_Normal_ComboAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_Normal_ComboAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_Normal_ComboAttr();
            if (object.element) {
                if (!Array.isArray(object.element))
                    throw TypeError(".MODEL_ABI.Message_Normal_ComboAttr.element: array expected");
                message.element = [];
                for (let i = 0; i < object.element.length; ++i) {
                    if (!$util.isObject(object.element[i]))
                        throw TypeError(".MODEL_ABI.Message_Normal_ComboAttr.element: object expected");
                    message.element[i] = $root.MODEL_ABI.Message_Normal_Combox_Element.fromObject(object.element[i], long + 1);
                }
            }
            return message;
        };

        Message_Normal_ComboAttr.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.element = [];
            if (message.element && message.element.length) {
                object.element = [];
                for (let j = 0; j < message.element.length; ++j)
                    object.element[j] = $root.MODEL_ABI.Message_Normal_Combox_Element.toObject(message.element[j], options, q + 1);
            }
            return object;
        };

        Message_Normal_ComboAttr.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Normal_ComboAttr.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Message_Normal_ComboAttr";
        };

        return Message_Normal_ComboAttr;
    })();

    MODEL_ABI.COMBOX_SOURCE_TYPE = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "NORMAL_E"] = 0;
        values[valuesById[1] = "CUSTOM_E"] = 1;
        return values;
    })();

    MODEL_ABI.Message_ComboAttr = (function() {

        function Message_ComboAttr(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_ComboAttr.prototype.key = "";
        Message_ComboAttr.prototype.desc = "";
        Message_ComboAttr.prototype.tips = "";
        Message_ComboAttr.prototype.combox_source = 0;
        Message_ComboAttr.prototype.custom_combox = null;
        Message_ComboAttr.prototype.normal_combox = null;

        let $oneOfFields;

        Object.defineProperty(Message_ComboAttr.prototype, "combox_details", {
            get: $util.oneOfGetter($oneOfFields = ["custom_combox", "normal_combox"]),
            set: $util.oneOfSetter($oneOfFields)
        });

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
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(10).string(message.key);
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(18).string(message.desc);
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                writer.uint32(26).string(message.tips);
            if (message.combox_source != null && Object.hasOwnProperty.call(message, "combox_source"))
                writer.uint32(32).int32(message.combox_source);
            if (message.custom_combox != null && Object.hasOwnProperty.call(message, "custom_combox"))
                $root.MODEL_ABI.Message_Custom_ComboAttr.encode(message.custom_combox, writer.uint32(82).fork(), q + 1).ldelim();
            if (message.normal_combox != null && Object.hasOwnProperty.call(message, "normal_combox"))
                $root.MODEL_ABI.Message_Normal_ComboAttr.encode(message.normal_combox, writer.uint32(90).fork(), q + 1).ldelim();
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
            message = new $root.MODEL_ABI.Message_ComboAttr();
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
                        message.tips = reader.string();
                        break;
                    }
                case 4: {
                        message.combox_source = reader.int32();
                        break;
                    }
                case 10: {
                        message.custom_combox = $root.MODEL_ABI.Message_Custom_ComboAttr.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 11: {
                        message.normal_combox = $root.MODEL_ABI.Message_Normal_ComboAttr.decode(reader, reader.uint32(), undefined, long + 1);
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
            if (object instanceof $root.MODEL_ABI.Message_ComboAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_ComboAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_ComboAttr();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.tips != null)
                message.tips = String(object.tips);
            switch (object.combox_source) {
            default:
                if (typeof object.combox_source === "number") {
                    message.combox_source = object.combox_source;
                    break;
                }
                break;
            case "NORMAL_E":
            case 0:
                message.combox_source = 0;
                break;
            case "CUSTOM_E":
            case 1:
                message.combox_source = 1;
                break;
            }
            if (object.custom_combox != null) {
                if (!$util.isObject(object.custom_combox))
                    throw TypeError(".MODEL_ABI.Message_ComboAttr.custom_combox: object expected");
                message.custom_combox = $root.MODEL_ABI.Message_Custom_ComboAttr.fromObject(object.custom_combox, long + 1);
            }
            if (object.normal_combox != null) {
                if (!$util.isObject(object.normal_combox))
                    throw TypeError(".MODEL_ABI.Message_ComboAttr.normal_combox: object expected");
                message.normal_combox = $root.MODEL_ABI.Message_Normal_ComboAttr.fromObject(object.normal_combox, long + 1);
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
            if (options.defaults) {
                object.key = "";
                object.desc = "";
                object.tips = "";
                object.combox_source = options.enums === String ? "NORMAL_E" : 0;
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                object.tips = message.tips;
            if (message.combox_source != null && Object.hasOwnProperty.call(message, "combox_source"))
                object.combox_source = options.enums === String ? $root.MODEL_ABI.COMBOX_SOURCE_TYPE[message.combox_source] === undefined ? message.combox_source : $root.MODEL_ABI.COMBOX_SOURCE_TYPE[message.combox_source] : message.combox_source;
            if (message.custom_combox != null && Object.hasOwnProperty.call(message, "custom_combox")) {
                object.custom_combox = $root.MODEL_ABI.Message_Custom_ComboAttr.toObject(message.custom_combox, options, q + 1);
                if (options.oneofs)
                    object.combox_details = "custom_combox";
            }
            if (message.normal_combox != null && Object.hasOwnProperty.call(message, "normal_combox")) {
                object.normal_combox = $root.MODEL_ABI.Message_Normal_ComboAttr.toObject(message.normal_combox, options, q + 1);
                if (options.oneofs)
                    object.combox_details = "normal_combox";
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
            return typeUrlPrefix + "/MODEL_ABI.Message_ComboAttr";
        };

        return Message_ComboAttr;
    })();

    MODEL_ABI.Message_ArrayAttr = (function() {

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
                    $root.MODEL_ABI.Message_Attribute.encode(message.attr_params[i], writer.uint32(90).fork(), q + 1).ldelim();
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
            message = new $root.MODEL_ABI.Message_ArrayAttr();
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
                        message.attr_params.push($root.MODEL_ABI.Message_Attribute.decode(reader, reader.uint32(), undefined, long + 1));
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
            if (object instanceof $root.MODEL_ABI.Message_ArrayAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_ArrayAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_ArrayAttr();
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
                    throw TypeError(".MODEL_ABI.Message_ArrayAttr.attr_params: array expected");
                message.attr_params = [];
                for (let i = 0; i < object.attr_params.length; ++i) {
                    if (!$util.isObject(object.attr_params[i]))
                        throw TypeError(".MODEL_ABI.Message_ArrayAttr.attr_params: object expected");
                    message.attr_params[i] = $root.MODEL_ABI.Message_Attribute.fromObject(object.attr_params[i], long + 1);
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
                object.option = options.enums === String ? $root.MODEL_ABI.MESSAGE_ATTRIBUTE_OPTION[message.option] === undefined ? message.option : $root.MODEL_ABI.MESSAGE_ATTRIBUTE_OPTION[message.option] : message.option;
            if (message.group_key != null && Object.hasOwnProperty.call(message, "group_key"))
                object.group_key = message.group_key;
            if (message.attr_params && message.attr_params.length) {
                object.attr_params = [];
                for (let j = 0; j < message.attr_params.length; ++j)
                    object.attr_params[j] = $root.MODEL_ABI.Message_Attribute.toObject(message.attr_params[j], options, q + 1);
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
            return typeUrlPrefix + "/MODEL_ABI.Message_ArrayAttr";
        };

        return Message_ArrayAttr;
    })();

    MODEL_ABI.COMMON_ATTR_TYPE = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "COMBOX_E"] = 0;
        values[valuesById[1] = "ARRAY_E"] = 1;
        return values;
    })();

    MODEL_ABI.Message_CommonAttr = (function() {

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
                $root.MODEL_ABI.Message_ComboAttr.encode(message.combox_param, writer.uint32(90).fork(), q + 1).ldelim();
            if (message.array_param != null && Object.hasOwnProperty.call(message, "array_param"))
                $root.MODEL_ABI.Message_ArrayAttr.encode(message.array_param, writer.uint32(98).fork(), q + 1).ldelim();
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
            message = new $root.MODEL_ABI.Message_CommonAttr();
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
                        message.combox_param = $root.MODEL_ABI.Message_ComboAttr.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 12: {
                        message.array_param = $root.MODEL_ABI.Message_ArrayAttr.decode(reader, reader.uint32(), undefined, long + 1);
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
            if (object instanceof $root.MODEL_ABI.Message_CommonAttr)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Message_CommonAttr: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Message_CommonAttr();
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
                    throw TypeError(".MODEL_ABI.Message_CommonAttr.combox_param: object expected");
                message.combox_param = $root.MODEL_ABI.Message_ComboAttr.fromObject(object.combox_param, long + 1);
            }
            if (object.array_param != null) {
                if (!$util.isObject(object.array_param))
                    throw TypeError(".MODEL_ABI.Message_CommonAttr.array_param: object expected");
                message.array_param = $root.MODEL_ABI.Message_ArrayAttr.fromObject(object.array_param, long + 1);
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
                object.type = options.enums === String ? $root.MODEL_ABI.COMMON_ATTR_TYPE[message.type] === undefined ? message.type : $root.MODEL_ABI.COMMON_ATTR_TYPE[message.type] : message.type;
            if (message.combox_param != null && Object.hasOwnProperty.call(message, "combox_param")) {
                object.combox_param = $root.MODEL_ABI.Message_ComboAttr.toObject(message.combox_param, options, q + 1);
                if (options.oneofs)
                    object.oneof_componentValue = "combox_param";
            }
            if (message.array_param != null && Object.hasOwnProperty.call(message, "array_param")) {
                object.array_param = $root.MODEL_ABI.Message_ArrayAttr.toObject(message.array_param, options, q + 1);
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
            return typeUrlPrefix + "/MODEL_ABI.Message_CommonAttr";
        };

        return Message_CommonAttr;
    })();

    MODEL_ABI.Child_Function_Ability = (function() {

        function Child_Function_Ability(properties) {
            this.attr = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Child_Function_Ability.prototype.type = "";
        Child_Function_Ability.prototype.desc = "";
        Child_Function_Ability.prototype.tips = "";
        Child_Function_Ability.prototype.key = "";
        Child_Function_Ability.prototype.attr = $util.emptyArray;
        Child_Function_Ability.prototype.clone_enable = false;

        Child_Function_Ability.create = function create(properties) {
            return new Child_Function_Ability(properties);
        };

        Child_Function_Ability.encode = function encode(message, writer, q) {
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
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                writer.uint32(26).string(message.tips);
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(34).string(message.key);
            if (message.attr != null && message.attr.length)
                for (let i = 0; i < message.attr.length; ++i)
                    $root.MODEL_ABI.Message_CommonAttr.encode(message.attr[i], writer.uint32(82).fork(), q + 1).ldelim();
            if (message.clone_enable != null && Object.hasOwnProperty.call(message, "clone_enable"))
                writer.uint32(88).bool(message.clone_enable);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Child_Function_Ability.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Child_Function_Ability();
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
                        message.tips = reader.string();
                        break;
                    }
                case 4: {
                        message.key = reader.string();
                        break;
                    }
                case 10: {
                        if (!(message.attr && message.attr.length))
                            message.attr = [];
                        message.attr.push($root.MODEL_ABI.Message_CommonAttr.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 11: {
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

        Child_Function_Ability.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Child_Function_Ability)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Child_Function_Ability: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Child_Function_Ability();
            if (object.type != null)
                message.type = String(object.type);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.tips != null)
                message.tips = String(object.tips);
            if (object.key != null)
                message.key = String(object.key);
            if (object.attr) {
                if (!Array.isArray(object.attr))
                    throw TypeError(".MODEL_ABI.Child_Function_Ability.attr: array expected");
                message.attr = [];
                for (let i = 0; i < object.attr.length; ++i) {
                    if (!$util.isObject(object.attr[i]))
                        throw TypeError(".MODEL_ABI.Child_Function_Ability.attr: object expected");
                    message.attr[i] = $root.MODEL_ABI.Message_CommonAttr.fromObject(object.attr[i], long + 1);
                }
            }
            if (object.clone_enable != null)
                message.clone_enable = Boolean(object.clone_enable);
            return message;
        };

        Child_Function_Ability.toObject = function toObject(message, options, q) {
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
                object.tips = "";
                object.key = "";
                object.clone_enable = false;
            }
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = message.type;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                object.tips = message.tips;
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.attr && message.attr.length) {
                object.attr = [];
                for (let j = 0; j < message.attr.length; ++j)
                    object.attr[j] = $root.MODEL_ABI.Message_CommonAttr.toObject(message.attr[j], options, q + 1);
            }
            if (message.clone_enable != null && Object.hasOwnProperty.call(message, "clone_enable"))
                object.clone_enable = message.clone_enable;
            return object;
        };

        Child_Function_Ability.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Child_Function_Ability.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Child_Function_Ability";
        };

        return Child_Function_Ability;
    })();

    MODEL_ABI.Function_Ability = (function() {

        function Function_Ability(properties) {
            this.child_function = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Function_Ability.prototype.type = "";
        Function_Ability.prototype.desc = "";
        Function_Ability.prototype.tips = "";
        Function_Ability.prototype.child_function = $util.emptyArray;

        Function_Ability.create = function create(properties) {
            return new Function_Ability(properties);
        };

        Function_Ability.encode = function encode(message, writer, q) {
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
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                writer.uint32(26).string(message.tips);
            if (message.child_function != null && message.child_function.length)
                for (let i = 0; i < message.child_function.length; ++i)
                    $root.MODEL_ABI.Child_Function_Ability.encode(message.child_function[i], writer.uint32(82).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Function_Ability.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Function_Ability();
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
                        message.tips = reader.string();
                        break;
                    }
                case 10: {
                        if (!(message.child_function && message.child_function.length))
                            message.child_function = [];
                        message.child_function.push($root.MODEL_ABI.Child_Function_Ability.decode(reader, reader.uint32(), undefined, long + 1));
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

        Function_Ability.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Function_Ability)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Function_Ability: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Function_Ability();
            if (object.type != null)
                message.type = String(object.type);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.tips != null)
                message.tips = String(object.tips);
            if (object.child_function) {
                if (!Array.isArray(object.child_function))
                    throw TypeError(".MODEL_ABI.Function_Ability.child_function: array expected");
                message.child_function = [];
                for (let i = 0; i < object.child_function.length; ++i) {
                    if (!$util.isObject(object.child_function[i]))
                        throw TypeError(".MODEL_ABI.Function_Ability.child_function: object expected");
                    message.child_function[i] = $root.MODEL_ABI.Child_Function_Ability.fromObject(object.child_function[i], long + 1);
                }
            }
            return message;
        };

        Function_Ability.toObject = function toObject(message, options, q) {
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
                object.tips = "";
            }
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = message.type;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.tips != null && Object.hasOwnProperty.call(message, "tips"))
                object.tips = message.tips;
            if (message.child_function && message.child_function.length) {
                object.child_function = [];
                for (let j = 0; j < message.child_function.length; ++j)
                    object.child_function[j] = $root.MODEL_ABI.Child_Function_Ability.toObject(message.child_function[j], options, q + 1);
            }
            return object;
        };

        Function_Ability.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Function_Ability.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Function_Ability";
        };

        return Function_Ability;
    })();

    MODEL_ABI.Component_Ability = (function() {

        function Component_Ability(properties) {
            this.entity = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Component_Ability.prototype.type = "";
        Component_Ability.prototype.entity = $util.emptyArray;

        Component_Ability.create = function create(properties) {
            return new Component_Ability(properties);
        };

        Component_Ability.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(10).string(message.type);
            if (message.entity != null && message.entity.length)
                for (let i = 0; i < message.entity.length; ++i)
                    writer.uint32(90).string(message.entity[i]);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Component_Ability.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Component_Ability();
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
                case 11: {
                        if (!(message.entity && message.entity.length))
                            message.entity = [];
                        message.entity.push(reader.string());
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

        Component_Ability.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Component_Ability)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Component_Ability: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Component_Ability();
            if (object.type != null)
                message.type = String(object.type);
            if (object.entity) {
                if (!Array.isArray(object.entity))
                    throw TypeError(".MODEL_ABI.Component_Ability.entity: array expected");
                message.entity = [];
                for (let i = 0; i < object.entity.length; ++i)
                    message.entity[i] = String(object.entity[i]);
            }
            return message;
        };

        Component_Ability.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.entity = [];
            if (options.defaults)
                object.type = "";
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = message.type;
            if (message.entity && message.entity.length) {
                object.entity = [];
                for (let j = 0; j < message.entity.length; ++j)
                    object.entity[j] = message.entity[j];
            }
            return object;
        };

        Component_Ability.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Component_Ability.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Component_Ability";
        };

        return Component_Ability;
    })();

    MODEL_ABI.Controller_Ability = (function() {

        function Controller_Ability(properties) {
            this.component_ability = [];
            this.function_ability = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Controller_Ability.prototype.version = "";
        Controller_Ability.prototype.component_ability = $util.emptyArray;
        Controller_Ability.prototype.function_ability = $util.emptyArray;

        Controller_Ability.create = function create(properties) {
            return new Controller_Ability(properties);
        };

        Controller_Ability.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.version != null && Object.hasOwnProperty.call(message, "version"))
                writer.uint32(10).string(message.version);
            if (message.component_ability != null && message.component_ability.length)
                for (let i = 0; i < message.component_ability.length; ++i)
                    $root.MODEL_ABI.Component_Ability.encode(message.component_ability[i], writer.uint32(90).fork(), q + 1).ldelim();
            if (message.function_ability != null && message.function_ability.length)
                for (let i = 0; i < message.function_ability.length; ++i)
                    $root.MODEL_ABI.Function_Ability.encode(message.function_ability[i], writer.uint32(98).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Controller_Ability.decode = function decode(reader, length, error, long) {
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
            message = new $root.MODEL_ABI.Controller_Ability();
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
                case 11: {
                        if (!(message.component_ability && message.component_ability.length))
                            message.component_ability = [];
                        message.component_ability.push($root.MODEL_ABI.Component_Ability.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 12: {
                        if (!(message.function_ability && message.function_ability.length))
                            message.function_ability = [];
                        message.function_ability.push($root.MODEL_ABI.Function_Ability.decode(reader, reader.uint32(), undefined, long + 1));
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

        Controller_Ability.fromObject = function fromObject(object, long) {
            if (object instanceof $root.MODEL_ABI.Controller_Ability)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".MODEL_ABI.Controller_Ability: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.MODEL_ABI.Controller_Ability();
            if (object.version != null)
                message.version = String(object.version);
            if (object.component_ability) {
                if (!Array.isArray(object.component_ability))
                    throw TypeError(".MODEL_ABI.Controller_Ability.component_ability: array expected");
                message.component_ability = [];
                for (let i = 0; i < object.component_ability.length; ++i) {
                    if (!$util.isObject(object.component_ability[i]))
                        throw TypeError(".MODEL_ABI.Controller_Ability.component_ability: object expected");
                    message.component_ability[i] = $root.MODEL_ABI.Component_Ability.fromObject(object.component_ability[i], long + 1);
                }
            }
            if (object.function_ability) {
                if (!Array.isArray(object.function_ability))
                    throw TypeError(".MODEL_ABI.Controller_Ability.function_ability: array expected");
                message.function_ability = [];
                for (let i = 0; i < object.function_ability.length; ++i) {
                    if (!$util.isObject(object.function_ability[i]))
                        throw TypeError(".MODEL_ABI.Controller_Ability.function_ability: object expected");
                    message.function_ability[i] = $root.MODEL_ABI.Function_Ability.fromObject(object.function_ability[i], long + 1);
                }
            }
            return message;
        };

        Controller_Ability.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults) {
                object.component_ability = [];
                object.function_ability = [];
            }
            if (options.defaults)
                object.version = "";
            if (message.version != null && Object.hasOwnProperty.call(message, "version"))
                object.version = message.version;
            if (message.component_ability && message.component_ability.length) {
                object.component_ability = [];
                for (let j = 0; j < message.component_ability.length; ++j)
                    object.component_ability[j] = $root.MODEL_ABI.Component_Ability.toObject(message.component_ability[j], options, q + 1);
            }
            if (message.function_ability && message.function_ability.length) {
                object.function_ability = [];
                for (let j = 0; j < message.function_ability.length; ++j)
                    object.function_ability[j] = $root.MODEL_ABI.Function_Ability.toObject(message.function_ability[j], options, q + 1);
            }
            return object;
        };

        Controller_Ability.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Controller_Ability.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/MODEL_ABI.Controller_Ability";
        };

        return Controller_Ability;
    })();

    return MODEL_ABI;
})();

export { $root as default };
