/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import $protobuf from "protobufjs/minimal.js";

const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

/** copies kept unknown-field bytes into the output as they are */
const $writeRaw = (val, buf, pos) => { for (let i = 0; i < val.length; ++i) buf[pos + i] = val[i]; };

const $root = $protobuf.roots["amr_comp"] || ($protobuf.roots["amr_comp"] = {});

export const AMR_MODEL_NSP = $root.AMR_MODEL_NSP = (() => {

    const AMR_MODEL_NSP = {};

    AMR_MODEL_NSP.MESSAGE_BASE_DATA_TYPE = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "DATA_BYTES"] = 0;
        values[valuesById[1] = "DATA_STRING"] = 1;
        values[valuesById[3] = "DATA_IP"] = 3;
        values[valuesById[4] = "DATA_BOOL"] = 4;
        values[valuesById[5] = "DATA_INT32"] = 5;
        values[valuesById[6] = "DATA_UINT32"] = 6;
        values[valuesById[7] = "DATA_INT64"] = 7;
        values[valuesById[8] = "DATA_UINT64"] = 8;
        values[valuesById[9] = "DATA_FLOAT"] = 9;
        values[valuesById[10] = "DATA_DOUBLE"] = 10;
        values[valuesById[11] = "DATA_COMBOX"] = 11;
        values[valuesById[12] = "DATA_FIXED_E"] = 12;
        return values;
    })();

    AMR_MODEL_NSP.Message_Combox_Item = (function() {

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
                    $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.array_cmob_ele[i], writer.uint32(26).fork(), q + 1).ldelim();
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
            message = new $root.AMR_MODEL_NSP.Message_Combox_Item();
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
                        message.array_cmob_ele.push($root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1));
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
            if (object instanceof $root.AMR_MODEL_NSP.Message_Combox_Item)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Combox_Item: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Combox_Item();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.array_cmob_ele) {
                if (!Array.isArray(object.array_cmob_ele))
                    throw TypeError(".AMR_MODEL_NSP.Message_Combox_Item.array_cmob_ele: array expected");
                message.array_cmob_ele = [];
                for (let i = 0; i < object.array_cmob_ele.length; ++i) {
                    if (!$util.isObject(object.array_cmob_ele[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Combox_Item.array_cmob_ele: object expected");
                    message.array_cmob_ele[i] = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.array_cmob_ele[i], long + 1);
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
                    object.array_cmob_ele[j] = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.array_cmob_ele[j], options, q + 1);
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
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Combox_Item";
        };

        return Message_Combox_Item;
    })();

    AMR_MODEL_NSP.Message_Combox_Type = (function() {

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
                    $root.AMR_MODEL_NSP.Message_Combox_Item.encode(message.type_groups[i], writer.uint32(26).fork(), q + 1).ldelim();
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
            message = new $root.AMR_MODEL_NSP.Message_Combox_Type();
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
                        message.type_groups.push($root.AMR_MODEL_NSP.Message_Combox_Item.decode(reader, reader.uint32(), undefined, long + 1));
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
            if (object instanceof $root.AMR_MODEL_NSP.Message_Combox_Type)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Combox_Type: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Combox_Type();
            if (object.type_key != null)
                message.type_key = String(object.type_key);
            if (object.type_desc != null)
                message.type_desc = String(object.type_desc);
            if (object.type_groups) {
                if (!Array.isArray(object.type_groups))
                    throw TypeError(".AMR_MODEL_NSP.Message_Combox_Type.type_groups: array expected");
                message.type_groups = [];
                for (let i = 0; i < object.type_groups.length; ++i) {
                    if (!$util.isObject(object.type_groups[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Combox_Type.type_groups: object expected");
                    message.type_groups[i] = $root.AMR_MODEL_NSP.Message_Combox_Item.fromObject(object.type_groups[i], long + 1);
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
                    object.type_groups[j] = $root.AMR_MODEL_NSP.Message_Combox_Item.toObject(message.type_groups[j], options, q + 1);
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
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Combox_Type";
        };

        return Message_Combox_Type;
    })();

    AMR_MODEL_NSP.Message_Base_Element = (function() {

        function Message_Base_Element(properties) {
            this.fixed_source = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Base_Element.prototype.key = "";
        Message_Base_Element.prototype.type = 0;
        Message_Base_Element.prototype.string_value = null;
        Message_Base_Element.prototype.bool_value = null;
        Message_Base_Element.prototype.int32_value = null;
        Message_Base_Element.prototype.uint32_value = null;
        Message_Base_Element.prototype.int64_value = null;
        Message_Base_Element.prototype.uint64_value = null;
        Message_Base_Element.prototype.float_value = null;
        Message_Base_Element.prototype.double_value = null;
        Message_Base_Element.prototype.bytes_value = null;
        Message_Base_Element.prototype.ip_value = null;
        Message_Base_Element.prototype.string_fix = null;
        Message_Base_Element.prototype.combo_type = null;
        Message_Base_Element.prototype.int32_maxvalue = null;
        Message_Base_Element.prototype.uint32_maxvalue = null;
        Message_Base_Element.prototype.int64_maxvalue = null;
        Message_Base_Element.prototype.uint64_maxvalue = null;
        Message_Base_Element.prototype.float_maxvalue = null;
        Message_Base_Element.prototype.double_maxvalue = null;
        Message_Base_Element.prototype.int32_minvalue = null;
        Message_Base_Element.prototype.uint32_minvalue = null;
        Message_Base_Element.prototype.int64_minvalue = null;
        Message_Base_Element.prototype.uint64_minvalue = null;
        Message_Base_Element.prototype.float_minvalue = null;
        Message_Base_Element.prototype.double_minvalue = null;
        Message_Base_Element.prototype.unit = "";
        Message_Base_Element.prototype.desc = "";
        Message_Base_Element.prototype.bool_parse = false;
        Message_Base_Element.prototype.bool_hide = false;
        Message_Base_Element.prototype.bool_noeditable = false;
        Message_Base_Element.prototype.bool_mustfill = false;
        Message_Base_Element.prototype.bool_basic = false;
        Message_Base_Element.prototype.fixed_source = $util.emptyArray;

        let $oneOfFields;

        Object.defineProperty(Message_Base_Element.prototype, "oneof_value", {
            get: $util.oneOfGetter($oneOfFields = ["string_value", "bool_value", "int32_value", "uint32_value", "int64_value", "uint64_value", "float_value", "double_value", "bytes_value", "ip_value", "string_fix", "combo_type"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Object.defineProperty(Message_Base_Element.prototype, "oneof_maxValue", {
            get: $util.oneOfGetter($oneOfFields = ["int32_maxvalue", "uint32_maxvalue", "int64_maxvalue", "uint64_maxvalue", "float_maxvalue", "double_maxvalue"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Object.defineProperty(Message_Base_Element.prototype, "oneof_minValue", {
            get: $util.oneOfGetter($oneOfFields = ["int32_minvalue", "uint32_minvalue", "int64_minvalue", "uint64_minvalue", "float_minvalue", "double_minvalue"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Message_Base_Element.create = function create(properties) {
            return new Message_Base_Element(properties);
        };

        Message_Base_Element.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(10).string(message.key);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(16).int32(message.type);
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
            if (message.ip_value != null && Object.hasOwnProperty.call(message, "ip_value"))
                writer.uint32(154).string(message.ip_value);
            if (message.string_fix != null && Object.hasOwnProperty.call(message, "string_fix"))
                writer.uint32(162).string(message.string_fix);
            if (message.combo_type != null && Object.hasOwnProperty.call(message, "combo_type"))
                $root.AMR_MODEL_NSP.Message_Combox_Type.encode(message.combo_type, writer.uint32(170).fork(), q + 1).ldelim();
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
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(410).string(message.desc);
            if (message.bool_parse != null && Object.hasOwnProperty.call(message, "bool_parse"))
                writer.uint32(416).bool(message.bool_parse);
            if (message.bool_hide != null && Object.hasOwnProperty.call(message, "bool_hide"))
                writer.uint32(424).bool(message.bool_hide);
            if (message.bool_noeditable != null && Object.hasOwnProperty.call(message, "bool_noeditable"))
                writer.uint32(432).bool(message.bool_noeditable);
            if (message.bool_mustfill != null && Object.hasOwnProperty.call(message, "bool_mustfill"))
                writer.uint32(440).bool(message.bool_mustfill);
            if (message.bool_basic != null && Object.hasOwnProperty.call(message, "bool_basic"))
                writer.uint32(448).bool(message.bool_basic);
            if (message.fixed_source != null && message.fixed_source.length)
                for (let i = 0; i < message.fixed_source.length; ++i)
                    writer.uint32(458).string(message.fixed_source[i]);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Base_Element.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Base_Element();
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
                        message.ip_value = reader.string();
                        break;
                    }
                case 20: {
                        message.string_fix = reader.string();
                        break;
                    }
                case 21: {
                        message.combo_type = $root.AMR_MODEL_NSP.Message_Combox_Type.decode(reader, reader.uint32(), undefined, long + 1);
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
                        message.desc = reader.string();
                        break;
                    }
                case 52: {
                        message.bool_parse = reader.bool();
                        break;
                    }
                case 53: {
                        message.bool_hide = reader.bool();
                        break;
                    }
                case 54: {
                        message.bool_noeditable = reader.bool();
                        break;
                    }
                case 55: {
                        message.bool_mustfill = reader.bool();
                        break;
                    }
                case 56: {
                        message.bool_basic = reader.bool();
                        break;
                    }
                case 57: {
                        if (!(message.fixed_source && message.fixed_source.length))
                            message.fixed_source = [];
                        message.fixed_source.push(reader.string());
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

        Message_Base_Element.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Base_Element)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Base_Element: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Base_Element();
            if (object.key != null)
                message.key = String(object.key);
            switch (object.type) {
            default:
                if (typeof object.type === "number") {
                    message.type = object.type;
                    break;
                }
                break;
            case "DATA_BYTES":
            case 0:
                message.type = 0;
                break;
            case "DATA_STRING":
            case 1:
                message.type = 1;
                break;
            case "DATA_IP":
            case 3:
                message.type = 3;
                break;
            case "DATA_BOOL":
            case 4:
                message.type = 4;
                break;
            case "DATA_INT32":
            case 5:
                message.type = 5;
                break;
            case "DATA_UINT32":
            case 6:
                message.type = 6;
                break;
            case "DATA_INT64":
            case 7:
                message.type = 7;
                break;
            case "DATA_UINT64":
            case 8:
                message.type = 8;
                break;
            case "DATA_FLOAT":
            case 9:
                message.type = 9;
                break;
            case "DATA_DOUBLE":
            case 10:
                message.type = 10;
                break;
            case "DATA_COMBOX":
            case 11:
                message.type = 11;
                break;
            case "DATA_FIXED_E":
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
            if (object.ip_value != null)
                message.ip_value = String(object.ip_value);
            if (object.string_fix != null)
                message.string_fix = String(object.string_fix);
            if (object.combo_type != null) {
                if (!$util.isObject(object.combo_type))
                    throw TypeError(".AMR_MODEL_NSP.Message_Base_Element.combo_type: object expected");
                message.combo_type = $root.AMR_MODEL_NSP.Message_Combox_Type.fromObject(object.combo_type, long + 1);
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
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.bool_parse != null)
                message.bool_parse = Boolean(object.bool_parse);
            if (object.bool_hide != null)
                message.bool_hide = Boolean(object.bool_hide);
            if (object.bool_noeditable != null)
                message.bool_noeditable = Boolean(object.bool_noeditable);
            if (object.bool_mustfill != null)
                message.bool_mustfill = Boolean(object.bool_mustfill);
            if (object.bool_basic != null)
                message.bool_basic = Boolean(object.bool_basic);
            if (object.fixed_source) {
                if (!Array.isArray(object.fixed_source))
                    throw TypeError(".AMR_MODEL_NSP.Message_Base_Element.fixed_source: array expected");
                message.fixed_source = [];
                for (let i = 0; i < object.fixed_source.length; ++i)
                    message.fixed_source[i] = String(object.fixed_source[i]);
            }
            return message;
        };

        Message_Base_Element.toObject = function toObject(message, options, q) {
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
                object.type = options.enums === String ? "DATA_BYTES" : 0;
                object.unit = "";
                object.desc = "";
                object.bool_parse = false;
                object.bool_hide = false;
                object.bool_noeditable = false;
                object.bool_mustfill = false;
                object.bool_basic = false;
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = options.enums === String ? $root.AMR_MODEL_NSP.MESSAGE_BASE_DATA_TYPE[message.type] === undefined ? message.type : $root.AMR_MODEL_NSP.MESSAGE_BASE_DATA_TYPE[message.type] : message.type;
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
            if (message.ip_value != null && Object.hasOwnProperty.call(message, "ip_value")) {
                object.ip_value = message.ip_value;
                if (options.oneofs)
                    object.oneof_value = "ip_value";
            }
            if (message.string_fix != null && Object.hasOwnProperty.call(message, "string_fix")) {
                object.string_fix = message.string_fix;
                if (options.oneofs)
                    object.oneof_value = "string_fix";
            }
            if (message.combo_type != null && Object.hasOwnProperty.call(message, "combo_type")) {
                object.combo_type = $root.AMR_MODEL_NSP.Message_Combox_Type.toObject(message.combo_type, options, q + 1);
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
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.bool_parse != null && Object.hasOwnProperty.call(message, "bool_parse"))
                object.bool_parse = message.bool_parse;
            if (message.bool_hide != null && Object.hasOwnProperty.call(message, "bool_hide"))
                object.bool_hide = message.bool_hide;
            if (message.bool_noeditable != null && Object.hasOwnProperty.call(message, "bool_noeditable"))
                object.bool_noeditable = message.bool_noeditable;
            if (message.bool_mustfill != null && Object.hasOwnProperty.call(message, "bool_mustfill"))
                object.bool_mustfill = message.bool_mustfill;
            if (message.bool_basic != null && Object.hasOwnProperty.call(message, "bool_basic"))
                object.bool_basic = message.bool_basic;
            if (message.fixed_source && message.fixed_source.length) {
                object.fixed_source = [];
                for (let j = 0; j < message.fixed_source.length; ++j)
                    object.fixed_source[j] = message.fixed_source[j];
            }
            return object;
        };

        Message_Base_Element.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Base_Element.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Base_Element";
        };

        return Message_Base_Element;
    })();

    AMR_MODEL_NSP.Message_Base_Group_Element = (function() {

        function Message_Base_Group_Element(properties) {
            this.array_base_ele = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Base_Group_Element.prototype.key = "";
        Message_Base_Group_Element.prototype.desc = "";
        Message_Base_Group_Element.prototype.array_base_ele = $util.emptyArray;
        Message_Base_Group_Element.prototype.bool_deprecated = false;

        Message_Base_Group_Element.create = function create(properties) {
            return new Message_Base_Group_Element(properties);
        };

        Message_Base_Group_Element.encode = function encode(message, writer, q) {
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
            if (message.array_base_ele != null && message.array_base_ele.length)
                for (let i = 0; i < message.array_base_ele.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.array_base_ele[i], writer.uint32(26).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(32).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Base_Group_Element.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Base_Group_Element();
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
                        if (!(message.array_base_ele && message.array_base_ele.length))
                            message.array_base_ele = [];
                        message.array_base_ele.push($root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 4: {
                        message.bool_deprecated = reader.bool();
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

        Message_Base_Group_Element.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Base_Group_Element)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Base_Group_Element: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Base_Group_Element();
            if (object.key != null)
                message.key = String(object.key);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.array_base_ele) {
                if (!Array.isArray(object.array_base_ele))
                    throw TypeError(".AMR_MODEL_NSP.Message_Base_Group_Element.array_base_ele: array expected");
                message.array_base_ele = [];
                for (let i = 0; i < object.array_base_ele.length; ++i) {
                    if (!$util.isObject(object.array_base_ele[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Base_Group_Element.array_base_ele: object expected");
                    message.array_base_ele[i] = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.array_base_ele[i], long + 1);
                }
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Base_Group_Element.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.array_base_ele = [];
            if (options.defaults) {
                object.key = "";
                object.desc = "";
                object.bool_deprecated = false;
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.array_base_ele && message.array_base_ele.length) {
                object.array_base_ele = [];
                for (let j = 0; j < message.array_base_ele.length; ++j)
                    object.array_base_ele[j] = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.array_base_ele[j], options, q + 1);
            }
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Base_Group_Element.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Base_Group_Element.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Base_Group_Element";
        };

        return Message_Base_Group_Element;
    })();

    AMR_MODEL_NSP.MESSAGE_SHAPE_TYPE = (function() {
        const valuesById = {}, values = Object.create(valuesById);
        values[valuesById[0] = "ENUM_SPHERE"] = 0;
        values[valuesById[1] = "ENUM_BOX"] = 1;
        values[valuesById[2] = "ENUM_CYLINDER"] = 2;
        return values;
    })();

    AMR_MODEL_NSP.Message_Sphere = (function() {

        function Message_Sphere(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Sphere.prototype.diameter = 0;
        Message_Sphere.prototype.bool_deprecated = false;

        Message_Sphere.create = function create(properties) {
            return new Message_Sphere(properties);
        };

        Message_Sphere.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.diameter != null && Object.hasOwnProperty.call(message, "diameter"))
                writer.uint32(8).uint32(message.diameter);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(32).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Sphere.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Sphere();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.diameter = reader.uint32();
                        break;
                    }
                case 4: {
                        message.bool_deprecated = reader.bool();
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

        Message_Sphere.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Sphere)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Sphere: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Sphere();
            if (object.diameter != null)
                message.diameter = object.diameter >>> 0;
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Sphere.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.diameter = 0;
                object.bool_deprecated = false;
            }
            if (message.diameter != null && Object.hasOwnProperty.call(message, "diameter"))
                object.diameter = message.diameter;
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Sphere.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Sphere.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Sphere";
        };

        return Message_Sphere;
    })();

    AMR_MODEL_NSP.Message_BOX = (function() {

        function Message_BOX(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_BOX.prototype.size_len = 0;
        Message_BOX.prototype.size_width = 0;
        Message_BOX.prototype.size_height = 0;
        Message_BOX.prototype.bool_deprecated = false;

        Message_BOX.create = function create(properties) {
            return new Message_BOX(properties);
        };

        Message_BOX.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.size_len != null && Object.hasOwnProperty.call(message, "size_len"))
                writer.uint32(8).uint32(message.size_len);
            if (message.size_width != null && Object.hasOwnProperty.call(message, "size_width"))
                writer.uint32(16).uint32(message.size_width);
            if (message.size_height != null && Object.hasOwnProperty.call(message, "size_height"))
                writer.uint32(24).uint32(message.size_height);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(32).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_BOX.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_BOX();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.size_len = reader.uint32();
                        break;
                    }
                case 2: {
                        message.size_width = reader.uint32();
                        break;
                    }
                case 3: {
                        message.size_height = reader.uint32();
                        break;
                    }
                case 4: {
                        message.bool_deprecated = reader.bool();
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

        Message_BOX.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_BOX)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_BOX: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_BOX();
            if (object.size_len != null)
                message.size_len = object.size_len >>> 0;
            if (object.size_width != null)
                message.size_width = object.size_width >>> 0;
            if (object.size_height != null)
                message.size_height = object.size_height >>> 0;
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_BOX.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.size_len = 0;
                object.size_width = 0;
                object.size_height = 0;
                object.bool_deprecated = false;
            }
            if (message.size_len != null && Object.hasOwnProperty.call(message, "size_len"))
                object.size_len = message.size_len;
            if (message.size_width != null && Object.hasOwnProperty.call(message, "size_width"))
                object.size_width = message.size_width;
            if (message.size_height != null && Object.hasOwnProperty.call(message, "size_height"))
                object.size_height = message.size_height;
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_BOX.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_BOX.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_BOX";
        };

        return Message_BOX;
    })();

    AMR_MODEL_NSP.Message_CYLINDER = (function() {

        function Message_CYLINDER(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_CYLINDER.prototype.diameter = 0;
        Message_CYLINDER.prototype.height = 0;
        Message_CYLINDER.prototype.bool_deprecated = false;

        Message_CYLINDER.create = function create(properties) {
            return new Message_CYLINDER(properties);
        };

        Message_CYLINDER.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.diameter != null && Object.hasOwnProperty.call(message, "diameter"))
                writer.uint32(8).uint32(message.diameter);
            if (message.height != null && Object.hasOwnProperty.call(message, "height"))
                writer.uint32(16).uint32(message.height);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(24).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_CYLINDER.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_CYLINDER();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.diameter = reader.uint32();
                        break;
                    }
                case 2: {
                        message.height = reader.uint32();
                        break;
                    }
                case 3: {
                        message.bool_deprecated = reader.bool();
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

        Message_CYLINDER.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_CYLINDER)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_CYLINDER: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_CYLINDER();
            if (object.diameter != null)
                message.diameter = object.diameter >>> 0;
            if (object.height != null)
                message.height = object.height >>> 0;
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_CYLINDER.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.diameter = 0;
                object.height = 0;
                object.bool_deprecated = false;
            }
            if (message.diameter != null && Object.hasOwnProperty.call(message, "diameter"))
                object.diameter = message.diameter;
            if (message.height != null && Object.hasOwnProperty.call(message, "height"))
                object.height = message.height;
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_CYLINDER.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_CYLINDER.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_CYLINDER";
        };

        return Message_CYLINDER;
    })();

    AMR_MODEL_NSP.Message_Module_Shape = (function() {

        function Message_Module_Shape(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Module_Shape.prototype.shape_type = 0;
        Message_Module_Shape.prototype.bool_deprecated = false;
        Message_Module_Shape.prototype.sphere = null;
        Message_Module_Shape.prototype.box = null;
        Message_Module_Shape.prototype.cylinder = null;

        let $oneOfFields;

        Object.defineProperty(Message_Module_Shape.prototype, "oneof_value", {
            get: $util.oneOfGetter($oneOfFields = ["sphere", "box", "cylinder"]),
            set: $util.oneOfSetter($oneOfFields)
        });

        Message_Module_Shape.create = function create(properties) {
            return new Message_Module_Shape(properties);
        };

        Message_Module_Shape.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.shape_type != null && Object.hasOwnProperty.call(message, "shape_type"))
                writer.uint32(8).int32(message.shape_type);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(16).bool(message.bool_deprecated);
            if (message.sphere != null && Object.hasOwnProperty.call(message, "sphere"))
                $root.AMR_MODEL_NSP.Message_Sphere.encode(message.sphere, writer.uint32(82).fork(), q + 1).ldelim();
            if (message.box != null && Object.hasOwnProperty.call(message, "box"))
                $root.AMR_MODEL_NSP.Message_BOX.encode(message.box, writer.uint32(90).fork(), q + 1).ldelim();
            if (message.cylinder != null && Object.hasOwnProperty.call(message, "cylinder"))
                $root.AMR_MODEL_NSP.Message_CYLINDER.encode(message.cylinder, writer.uint32(98).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Module_Shape.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Module_Shape();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.shape_type = reader.int32();
                        break;
                    }
                case 2: {
                        message.bool_deprecated = reader.bool();
                        break;
                    }
                case 10: {
                        message.sphere = $root.AMR_MODEL_NSP.Message_Sphere.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 11: {
                        message.box = $root.AMR_MODEL_NSP.Message_BOX.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 12: {
                        message.cylinder = $root.AMR_MODEL_NSP.Message_CYLINDER.decode(reader, reader.uint32(), undefined, long + 1);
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

        Message_Module_Shape.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Module_Shape)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Module_Shape: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Module_Shape();
            switch (object.shape_type) {
            default:
                if (typeof object.shape_type === "number") {
                    message.shape_type = object.shape_type;
                    break;
                }
                break;
            case "ENUM_SPHERE":
            case 0:
                message.shape_type = 0;
                break;
            case "ENUM_BOX":
            case 1:
                message.shape_type = 1;
                break;
            case "ENUM_CYLINDER":
            case 2:
                message.shape_type = 2;
                break;
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            if (object.sphere != null) {
                if (!$util.isObject(object.sphere))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Shape.sphere: object expected");
                message.sphere = $root.AMR_MODEL_NSP.Message_Sphere.fromObject(object.sphere, long + 1);
            }
            if (object.box != null) {
                if (!$util.isObject(object.box))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Shape.box: object expected");
                message.box = $root.AMR_MODEL_NSP.Message_BOX.fromObject(object.box, long + 1);
            }
            if (object.cylinder != null) {
                if (!$util.isObject(object.cylinder))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Shape.cylinder: object expected");
                message.cylinder = $root.AMR_MODEL_NSP.Message_CYLINDER.fromObject(object.cylinder, long + 1);
            }
            return message;
        };

        Message_Module_Shape.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.shape_type = options.enums === String ? "ENUM_SPHERE" : 0;
                object.bool_deprecated = false;
            }
            if (message.shape_type != null && Object.hasOwnProperty.call(message, "shape_type"))
                object.shape_type = options.enums === String ? $root.AMR_MODEL_NSP.MESSAGE_SHAPE_TYPE[message.shape_type] === undefined ? message.shape_type : $root.AMR_MODEL_NSP.MESSAGE_SHAPE_TYPE[message.shape_type] : message.shape_type;
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            if (message.sphere != null && Object.hasOwnProperty.call(message, "sphere")) {
                object.sphere = $root.AMR_MODEL_NSP.Message_Sphere.toObject(message.sphere, options, q + 1);
                if (options.oneofs)
                    object.oneof_value = "sphere";
            }
            if (message.box != null && Object.hasOwnProperty.call(message, "box")) {
                object.box = $root.AMR_MODEL_NSP.Message_BOX.toObject(message.box, options, q + 1);
                if (options.oneofs)
                    object.oneof_value = "box";
            }
            if (message.cylinder != null && Object.hasOwnProperty.call(message, "cylinder")) {
                object.cylinder = $root.AMR_MODEL_NSP.Message_CYLINDER.toObject(message.cylinder, options, q + 1);
                if (options.oneofs)
                    object.oneof_value = "cylinder";
            }
            return object;
        };

        Message_Module_Shape.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Module_Shape.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Module_Shape";
        };

        return Message_Module_Shape;
    })();

    AMR_MODEL_NSP.Message_Module_General_Attribute = (function() {

        function Message_Module_General_Attribute(properties) {
            this.extend_params = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Module_General_Attribute.prototype.module_name = null;
        Message_Module_General_Attribute.prototype.module_desc = null;
        Message_Module_General_Attribute.prototype.module_uuid = null;
        Message_Module_General_Attribute.prototype.version_info = null;
        Message_Module_General_Attribute.prototype.module_3d_icon = null;
        Message_Module_General_Attribute.prototype.sub_sys_type = null;
        Message_Module_General_Attribute.prototype.main_module_type = null;
        Message_Module_General_Attribute.prototype.sub_module_type = null;
        Message_Module_General_Attribute.prototype.vender_name = null;
        Message_Module_General_Attribute.prototype.module_dsc_type = null;
        Message_Module_General_Attribute.prototype.module_icon = null;
        Message_Module_General_Attribute.prototype.module_shape = null;
        Message_Module_General_Attribute.prototype.bool_deprecated = false;
        Message_Module_General_Attribute.prototype.extend_params = $util.emptyArray;

        Message_Module_General_Attribute.create = function create(properties) {
            return new Message_Module_General_Attribute(properties);
        };

        Message_Module_General_Attribute.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.module_name != null && Object.hasOwnProperty.call(message, "module_name"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.module_name, writer.uint32(10).fork(), q + 1).ldelim();
            if (message.module_desc != null && Object.hasOwnProperty.call(message, "module_desc"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.module_desc, writer.uint32(26).fork(), q + 1).ldelim();
            if (message.module_uuid != null && Object.hasOwnProperty.call(message, "module_uuid"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.module_uuid, writer.uint32(34).fork(), q + 1).ldelim();
            if (message.version_info != null && Object.hasOwnProperty.call(message, "version_info"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.version_info, writer.uint32(42).fork(), q + 1).ldelim();
            if (message.module_3d_icon != null && Object.hasOwnProperty.call(message, "module_3d_icon"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.module_3d_icon, writer.uint32(50).fork(), q + 1).ldelim();
            if (message.sub_sys_type != null && Object.hasOwnProperty.call(message, "sub_sys_type"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.sub_sys_type, writer.uint32(58).fork(), q + 1).ldelim();
            if (message.main_module_type != null && Object.hasOwnProperty.call(message, "main_module_type"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.main_module_type, writer.uint32(66).fork(), q + 1).ldelim();
            if (message.sub_module_type != null && Object.hasOwnProperty.call(message, "sub_module_type"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.sub_module_type, writer.uint32(74).fork(), q + 1).ldelim();
            if (message.vender_name != null && Object.hasOwnProperty.call(message, "vender_name"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.vender_name, writer.uint32(82).fork(), q + 1).ldelim();
            if (message.module_dsc_type != null && Object.hasOwnProperty.call(message, "module_dsc_type"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.module_dsc_type, writer.uint32(90).fork(), q + 1).ldelim();
            if (message.module_icon != null && Object.hasOwnProperty.call(message, "module_icon"))
                $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.module_icon, writer.uint32(98).fork(), q + 1).ldelim();
            if (message.module_shape != null && Object.hasOwnProperty.call(message, "module_shape"))
                $root.AMR_MODEL_NSP.Message_Module_Shape.encode(message.module_shape, writer.uint32(106).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(112).bool(message.bool_deprecated);
            if (message.extend_params != null && message.extend_params.length)
                for (let i = 0; i < message.extend_params.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.extend_params[i], writer.uint32(162).fork(), q + 1).ldelim();
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Module_General_Attribute.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Module_General_Attribute();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.module_name = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 3: {
                        message.module_desc = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 4: {
                        message.module_uuid = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 5: {
                        message.version_info = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 6: {
                        message.module_3d_icon = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 7: {
                        message.sub_sys_type = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 8: {
                        message.main_module_type = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 9: {
                        message.sub_module_type = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 10: {
                        message.vender_name = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 11: {
                        message.module_dsc_type = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 12: {
                        message.module_icon = $root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 13: {
                        message.module_shape = $root.AMR_MODEL_NSP.Message_Module_Shape.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 14: {
                        message.bool_deprecated = reader.bool();
                        break;
                    }
                case 20: {
                        if (!(message.extend_params && message.extend_params.length))
                            message.extend_params = [];
                        message.extend_params.push($root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1));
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

        Message_Module_General_Attribute.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Module_General_Attribute)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Module_General_Attribute();
            if (object.module_name != null) {
                if (!$util.isObject(object.module_name))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_name: object expected");
                message.module_name = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.module_name, long + 1);
            }
            if (object.module_desc != null) {
                if (!$util.isObject(object.module_desc))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_desc: object expected");
                message.module_desc = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.module_desc, long + 1);
            }
            if (object.module_uuid != null) {
                if (!$util.isObject(object.module_uuid))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_uuid: object expected");
                message.module_uuid = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.module_uuid, long + 1);
            }
            if (object.version_info != null) {
                if (!$util.isObject(object.version_info))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.version_info: object expected");
                message.version_info = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.version_info, long + 1);
            }
            if (object.module_3d_icon != null) {
                if (!$util.isObject(object.module_3d_icon))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_3d_icon: object expected");
                message.module_3d_icon = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.module_3d_icon, long + 1);
            }
            if (object.sub_sys_type != null) {
                if (!$util.isObject(object.sub_sys_type))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.sub_sys_type: object expected");
                message.sub_sys_type = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.sub_sys_type, long + 1);
            }
            if (object.main_module_type != null) {
                if (!$util.isObject(object.main_module_type))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.main_module_type: object expected");
                message.main_module_type = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.main_module_type, long + 1);
            }
            if (object.sub_module_type != null) {
                if (!$util.isObject(object.sub_module_type))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.sub_module_type: object expected");
                message.sub_module_type = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.sub_module_type, long + 1);
            }
            if (object.vender_name != null) {
                if (!$util.isObject(object.vender_name))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.vender_name: object expected");
                message.vender_name = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.vender_name, long + 1);
            }
            if (object.module_dsc_type != null) {
                if (!$util.isObject(object.module_dsc_type))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_dsc_type: object expected");
                message.module_dsc_type = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.module_dsc_type, long + 1);
            }
            if (object.module_icon != null) {
                if (!$util.isObject(object.module_icon))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_icon: object expected");
                message.module_icon = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.module_icon, long + 1);
            }
            if (object.module_shape != null) {
                if (!$util.isObject(object.module_shape))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.module_shape: object expected");
                message.module_shape = $root.AMR_MODEL_NSP.Message_Module_Shape.fromObject(object.module_shape, long + 1);
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            if (object.extend_params) {
                if (!Array.isArray(object.extend_params))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.extend_params: array expected");
                message.extend_params = [];
                for (let i = 0; i < object.extend_params.length; ++i) {
                    if (!$util.isObject(object.extend_params[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Module_General_Attribute.extend_params: object expected");
                    message.extend_params[i] = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.extend_params[i], long + 1);
                }
            }
            return message;
        };

        Message_Module_General_Attribute.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.extend_params = [];
            if (options.defaults) {
                object.module_name = null;
                object.module_desc = null;
                object.module_uuid = null;
                object.version_info = null;
                object.module_3d_icon = null;
                object.sub_sys_type = null;
                object.main_module_type = null;
                object.sub_module_type = null;
                object.vender_name = null;
                object.module_dsc_type = null;
                object.module_icon = null;
                object.module_shape = null;
                object.bool_deprecated = false;
            }
            if (message.module_name != null && Object.hasOwnProperty.call(message, "module_name"))
                object.module_name = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.module_name, options, q + 1);
            if (message.module_desc != null && Object.hasOwnProperty.call(message, "module_desc"))
                object.module_desc = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.module_desc, options, q + 1);
            if (message.module_uuid != null && Object.hasOwnProperty.call(message, "module_uuid"))
                object.module_uuid = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.module_uuid, options, q + 1);
            if (message.version_info != null && Object.hasOwnProperty.call(message, "version_info"))
                object.version_info = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.version_info, options, q + 1);
            if (message.module_3d_icon != null && Object.hasOwnProperty.call(message, "module_3d_icon"))
                object.module_3d_icon = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.module_3d_icon, options, q + 1);
            if (message.sub_sys_type != null && Object.hasOwnProperty.call(message, "sub_sys_type"))
                object.sub_sys_type = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.sub_sys_type, options, q + 1);
            if (message.main_module_type != null && Object.hasOwnProperty.call(message, "main_module_type"))
                object.main_module_type = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.main_module_type, options, q + 1);
            if (message.sub_module_type != null && Object.hasOwnProperty.call(message, "sub_module_type"))
                object.sub_module_type = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.sub_module_type, options, q + 1);
            if (message.vender_name != null && Object.hasOwnProperty.call(message, "vender_name"))
                object.vender_name = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.vender_name, options, q + 1);
            if (message.module_dsc_type != null && Object.hasOwnProperty.call(message, "module_dsc_type"))
                object.module_dsc_type = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.module_dsc_type, options, q + 1);
            if (message.module_icon != null && Object.hasOwnProperty.call(message, "module_icon"))
                object.module_icon = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.module_icon, options, q + 1);
            if (message.module_shape != null && Object.hasOwnProperty.call(message, "module_shape"))
                object.module_shape = $root.AMR_MODEL_NSP.Message_Module_Shape.toObject(message.module_shape, options, q + 1);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            if (message.extend_params && message.extend_params.length) {
                object.extend_params = [];
                for (let j = 0; j < message.extend_params.length; ++j)
                    object.extend_params[j] = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.extend_params[j], options, q + 1);
            }
            return object;
        };

        Message_Module_General_Attribute.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Module_General_Attribute.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Module_General_Attribute";
        };

        return Message_Module_General_Attribute;
    })();

    AMR_MODEL_NSP.Message_Struct_Param = (function() {

        function Message_Struct_Param(properties) {
            this.extend_params = [];
            this.segmented_limits_params = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Struct_Param.prototype.extend_params = $util.emptyArray;
        Message_Struct_Param.prototype.segmented_limits_params = $util.emptyArray;
        Message_Struct_Param.prototype.bool_deprecated = false;

        Message_Struct_Param.create = function create(properties) {
            return new Message_Struct_Param(properties);
        };

        Message_Struct_Param.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.extend_params != null && message.extend_params.length)
                for (let i = 0; i < message.extend_params.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.extend_params[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.segmented_limits_params != null && message.segmented_limits_params.length)
                for (let i = 0; i < message.segmented_limits_params.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Base_Group_Element.encode(message.segmented_limits_params[i], writer.uint32(18).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(24).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Struct_Param.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Struct_Param();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.extend_params && message.extend_params.length))
                            message.extend_params = [];
                        message.extend_params.push($root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 2: {
                        if (!(message.segmented_limits_params && message.segmented_limits_params.length))
                            message.segmented_limits_params = [];
                        message.segmented_limits_params.push($root.AMR_MODEL_NSP.Message_Base_Group_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 3: {
                        message.bool_deprecated = reader.bool();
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

        Message_Struct_Param.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Struct_Param)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Struct_Param: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Struct_Param();
            if (object.extend_params) {
                if (!Array.isArray(object.extend_params))
                    throw TypeError(".AMR_MODEL_NSP.Message_Struct_Param.extend_params: array expected");
                message.extend_params = [];
                for (let i = 0; i < object.extend_params.length; ++i) {
                    if (!$util.isObject(object.extend_params[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Struct_Param.extend_params: object expected");
                    message.extend_params[i] = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.extend_params[i], long + 1);
                }
            }
            if (object.segmented_limits_params) {
                if (!Array.isArray(object.segmented_limits_params))
                    throw TypeError(".AMR_MODEL_NSP.Message_Struct_Param.segmented_limits_params: array expected");
                message.segmented_limits_params = [];
                for (let i = 0; i < object.segmented_limits_params.length; ++i) {
                    if (!$util.isObject(object.segmented_limits_params[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Struct_Param.segmented_limits_params: object expected");
                    message.segmented_limits_params[i] = $root.AMR_MODEL_NSP.Message_Base_Group_Element.fromObject(object.segmented_limits_params[i], long + 1);
                }
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Struct_Param.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults) {
                object.extend_params = [];
                object.segmented_limits_params = [];
            }
            if (options.defaults)
                object.bool_deprecated = false;
            if (message.extend_params && message.extend_params.length) {
                object.extend_params = [];
                for (let j = 0; j < message.extend_params.length; ++j)
                    object.extend_params[j] = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.extend_params[j], options, q + 1);
            }
            if (message.segmented_limits_params && message.segmented_limits_params.length) {
                object.segmented_limits_params = [];
                for (let j = 0; j < message.segmented_limits_params.length; ++j)
                    object.segmented_limits_params[j] = $root.AMR_MODEL_NSP.Message_Base_Group_Element.toObject(message.segmented_limits_params[j], options, q + 1);
            }
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Struct_Param.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Struct_Param.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Struct_Param";
        };

        return Message_Struct_Param;
    })();

    AMR_MODEL_NSP.Message_Module_Private_Attribute = (function() {

        function Message_Module_Private_Attribute(properties) {
            this.private_attrs = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Module_Private_Attribute.prototype.private_attrs = $util.emptyArray;
        Message_Module_Private_Attribute.prototype.bool_deprecated = false;

        Message_Module_Private_Attribute.create = function create(properties) {
            return new Message_Module_Private_Attribute(properties);
        };

        Message_Module_Private_Attribute.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.private_attrs != null && message.private_attrs.length)
                for (let i = 0; i < message.private_attrs.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Base_Group_Element.encode(message.private_attrs[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(16).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Module_Private_Attribute.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Module_Private_Attribute();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.private_attrs && message.private_attrs.length))
                            message.private_attrs = [];
                        message.private_attrs.push($root.AMR_MODEL_NSP.Message_Base_Group_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 2: {
                        message.bool_deprecated = reader.bool();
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

        Message_Module_Private_Attribute.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Module_Private_Attribute)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Module_Private_Attribute: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Module_Private_Attribute();
            if (object.private_attrs) {
                if (!Array.isArray(object.private_attrs))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Private_Attribute.private_attrs: array expected");
                message.private_attrs = [];
                for (let i = 0; i < object.private_attrs.length; ++i) {
                    if (!$util.isObject(object.private_attrs[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Module_Private_Attribute.private_attrs: object expected");
                    message.private_attrs[i] = $root.AMR_MODEL_NSP.Message_Base_Group_Element.fromObject(object.private_attrs[i], long + 1);
                }
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Module_Private_Attribute.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.private_attrs = [];
            if (options.defaults)
                object.bool_deprecated = false;
            if (message.private_attrs && message.private_attrs.length) {
                object.private_attrs = [];
                for (let j = 0; j < message.private_attrs.length; ++j)
                    object.private_attrs[j] = $root.AMR_MODEL_NSP.Message_Base_Group_Element.toObject(message.private_attrs[j], options, q + 1);
            }
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Module_Private_Attribute.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Module_Private_Attribute.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Module_Private_Attribute";
        };

        return Message_Module_Private_Attribute;
    })();

    AMR_MODEL_NSP.Message_Bus_Interface_Element = (function() {

        function Message_Bus_Interface_Element(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Bus_Interface_Element.prototype.bus_interface_type = "";
        Message_Bus_Interface_Element.prototype.bus_interface_sub_type = "";
        Message_Bus_Interface_Element.prototype.bus_interface_nums = 0;
        Message_Bus_Interface_Element.prototype.bool_deprecated = false;

        Message_Bus_Interface_Element.create = function create(properties) {
            return new Message_Bus_Interface_Element(properties);
        };

        Message_Bus_Interface_Element.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.bus_interface_type != null && Object.hasOwnProperty.call(message, "bus_interface_type"))
                writer.uint32(10).string(message.bus_interface_type);
            if (message.bus_interface_sub_type != null && Object.hasOwnProperty.call(message, "bus_interface_sub_type"))
                writer.uint32(18).string(message.bus_interface_sub_type);
            if (message.bus_interface_nums != null && Object.hasOwnProperty.call(message, "bus_interface_nums"))
                writer.uint32(24).int32(message.bus_interface_nums);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(32).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Bus_Interface_Element.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Bus_Interface_Element();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.bus_interface_type = reader.string();
                        break;
                    }
                case 2: {
                        message.bus_interface_sub_type = reader.string();
                        break;
                    }
                case 3: {
                        message.bus_interface_nums = reader.int32();
                        break;
                    }
                case 4: {
                        message.bool_deprecated = reader.bool();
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

        Message_Bus_Interface_Element.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Bus_Interface_Element)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Bus_Interface_Element: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Bus_Interface_Element();
            if (object.bus_interface_type != null)
                message.bus_interface_type = String(object.bus_interface_type);
            if (object.bus_interface_sub_type != null)
                message.bus_interface_sub_type = String(object.bus_interface_sub_type);
            if (object.bus_interface_nums != null)
                message.bus_interface_nums = object.bus_interface_nums | 0;
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Bus_Interface_Element.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.bus_interface_type = "";
                object.bus_interface_sub_type = "";
                object.bus_interface_nums = 0;
                object.bool_deprecated = false;
            }
            if (message.bus_interface_type != null && Object.hasOwnProperty.call(message, "bus_interface_type"))
                object.bus_interface_type = message.bus_interface_type;
            if (message.bus_interface_sub_type != null && Object.hasOwnProperty.call(message, "bus_interface_sub_type"))
                object.bus_interface_sub_type = message.bus_interface_sub_type;
            if (message.bus_interface_nums != null && Object.hasOwnProperty.call(message, "bus_interface_nums"))
                object.bus_interface_nums = message.bus_interface_nums;
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Bus_Interface_Element.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Bus_Interface_Element.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Bus_Interface_Element";
        };

        return Message_Bus_Interface_Element;
    })();

    AMR_MODEL_NSP.Message_Interface_Ability = (function() {

        function Message_Interface_Ability(properties) {
            this.bus_interface_ability = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Interface_Ability.prototype.bus_interface_ability = $util.emptyArray;
        Message_Interface_Ability.prototype.bool_deprecated = false;

        Message_Interface_Ability.create = function create(properties) {
            return new Message_Interface_Ability(properties);
        };

        Message_Interface_Ability.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.bus_interface_ability != null && message.bus_interface_ability.length)
                for (let i = 0; i < message.bus_interface_ability.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Bus_Interface_Element.encode(message.bus_interface_ability[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(16).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Interface_Ability.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Interface_Ability();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.bus_interface_ability && message.bus_interface_ability.length))
                            message.bus_interface_ability = [];
                        message.bus_interface_ability.push($root.AMR_MODEL_NSP.Message_Bus_Interface_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 2: {
                        message.bool_deprecated = reader.bool();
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

        Message_Interface_Ability.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Interface_Ability)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Interface_Ability: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Interface_Ability();
            if (object.bus_interface_ability) {
                if (!Array.isArray(object.bus_interface_ability))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Ability.bus_interface_ability: array expected");
                message.bus_interface_ability = [];
                for (let i = 0; i < object.bus_interface_ability.length; ++i) {
                    if (!$util.isObject(object.bus_interface_ability[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Interface_Ability.bus_interface_ability: object expected");
                    message.bus_interface_ability[i] = $root.AMR_MODEL_NSP.Message_Bus_Interface_Element.fromObject(object.bus_interface_ability[i], long + 1);
                }
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Interface_Ability.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.bus_interface_ability = [];
            if (options.defaults)
                object.bool_deprecated = false;
            if (message.bus_interface_ability && message.bus_interface_ability.length) {
                object.bus_interface_ability = [];
                for (let j = 0; j < message.bus_interface_ability.length; ++j)
                    object.bus_interface_ability[j] = $root.AMR_MODEL_NSP.Message_Bus_Interface_Element.toObject(message.bus_interface_ability[j], options, q + 1);
            }
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Interface_Ability.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Interface_Ability.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Interface_Ability";
        };

        return Message_Interface_Ability;
    })();

    AMR_MODEL_NSP.Message_Interface_Attribute = (function() {

        function Message_Interface_Attribute(properties) {
            this.interface_params_array = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Interface_Attribute.prototype.interface_params_array = $util.emptyArray;
        Message_Interface_Attribute.prototype.bool_deprecated = false;

        Message_Interface_Attribute.create = function create(properties) {
            return new Message_Interface_Attribute(properties);
        };

        Message_Interface_Attribute.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.interface_params_array != null && message.interface_params_array.length)
                for (let i = 0; i < message.interface_params_array.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Base_Element.encode(message.interface_params_array[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(16).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Interface_Attribute.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Interface_Attribute();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.interface_params_array && message.interface_params_array.length))
                            message.interface_params_array = [];
                        message.interface_params_array.push($root.AMR_MODEL_NSP.Message_Base_Element.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 2: {
                        message.bool_deprecated = reader.bool();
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

        Message_Interface_Attribute.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Interface_Attribute)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Interface_Attribute: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Interface_Attribute();
            if (object.interface_params_array) {
                if (!Array.isArray(object.interface_params_array))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Attribute.interface_params_array: array expected");
                message.interface_params_array = [];
                for (let i = 0; i < object.interface_params_array.length; ++i) {
                    if (!$util.isObject(object.interface_params_array[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Interface_Attribute.interface_params_array: object expected");
                    message.interface_params_array[i] = $root.AMR_MODEL_NSP.Message_Base_Element.fromObject(object.interface_params_array[i], long + 1);
                }
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Interface_Attribute.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.interface_params_array = [];
            if (options.defaults)
                object.bool_deprecated = false;
            if (message.interface_params_array && message.interface_params_array.length) {
                object.interface_params_array = [];
                for (let j = 0; j < message.interface_params_array.length; ++j)
                    object.interface_params_array[j] = $root.AMR_MODEL_NSP.Message_Base_Element.toObject(message.interface_params_array[j], options, q + 1);
            }
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Interface_Attribute.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Interface_Attribute.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Interface_Attribute";
        };

        return Message_Interface_Attribute;
    })();

    AMR_MODEL_NSP.Message_Interface_Param_Group = (function() {

        function Message_Interface_Param_Group(properties) {
            this.linked_interface_uuid = [];
            this.link_attrs = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Interface_Param_Group.prototype.key = "";
        Message_Interface_Param_Group.prototype.type = "";
        Message_Interface_Param_Group.prototype.path = "";
        Message_Interface_Param_Group.prototype.desc = "";
        Message_Interface_Param_Group.prototype.interface_uuid = "";
        Message_Interface_Param_Group.prototype.linked_interface_uuid = $util.emptyArray;
        Message_Interface_Param_Group.prototype.link_attrs = $util.emptyArray;
        Message_Interface_Param_Group.prototype.interface_attrs = null;
        Message_Interface_Param_Group.prototype.interface_params = null;
        Message_Interface_Param_Group.prototype.bool_deprecated = false;

        Message_Interface_Param_Group.create = function create(properties) {
            return new Message_Interface_Param_Group(properties);
        };

        Message_Interface_Param_Group.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                writer.uint32(10).string(message.key);
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                writer.uint32(18).string(message.type);
            if (message.path != null && Object.hasOwnProperty.call(message, "path"))
                writer.uint32(26).string(message.path);
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                writer.uint32(34).string(message.desc);
            if (message.interface_uuid != null && Object.hasOwnProperty.call(message, "interface_uuid"))
                writer.uint32(42).string(message.interface_uuid);
            if (message.linked_interface_uuid != null && message.linked_interface_uuid.length)
                for (let i = 0; i < message.linked_interface_uuid.length; ++i)
                    writer.uint32(50).string(message.linked_interface_uuid[i]);
            if (message.link_attrs != null && message.link_attrs.length)
                for (let i = 0; i < message.link_attrs.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Combox_Item.encode(message.link_attrs[i], writer.uint32(58).fork(), q + 1).ldelim();
            if (message.interface_attrs != null && Object.hasOwnProperty.call(message, "interface_attrs"))
                $root.AMR_MODEL_NSP.Message_Interface_Attribute.encode(message.interface_attrs, writer.uint32(66).fork(), q + 1).ldelim();
            if (message.interface_params != null && Object.hasOwnProperty.call(message, "interface_params"))
                $root.AMR_MODEL_NSP.Message_Interface_Attribute.encode(message.interface_params, writer.uint32(74).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(80).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Interface_Param_Group.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Interface_Param_Group();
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
                        message.type = reader.string();
                        break;
                    }
                case 3: {
                        message.path = reader.string();
                        break;
                    }
                case 4: {
                        message.desc = reader.string();
                        break;
                    }
                case 5: {
                        message.interface_uuid = reader.string();
                        break;
                    }
                case 6: {
                        if (!(message.linked_interface_uuid && message.linked_interface_uuid.length))
                            message.linked_interface_uuid = [];
                        message.linked_interface_uuid.push(reader.string());
                        break;
                    }
                case 7: {
                        if (!(message.link_attrs && message.link_attrs.length))
                            message.link_attrs = [];
                        message.link_attrs.push($root.AMR_MODEL_NSP.Message_Combox_Item.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 8: {
                        message.interface_attrs = $root.AMR_MODEL_NSP.Message_Interface_Attribute.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 9: {
                        message.interface_params = $root.AMR_MODEL_NSP.Message_Interface_Attribute.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 10: {
                        message.bool_deprecated = reader.bool();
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

        Message_Interface_Param_Group.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Interface_Param_Group)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param_Group: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Interface_Param_Group();
            if (object.key != null)
                message.key = String(object.key);
            if (object.type != null)
                message.type = String(object.type);
            if (object.path != null)
                message.path = String(object.path);
            if (object.desc != null)
                message.desc = String(object.desc);
            if (object.interface_uuid != null)
                message.interface_uuid = String(object.interface_uuid);
            if (object.linked_interface_uuid) {
                if (!Array.isArray(object.linked_interface_uuid))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param_Group.linked_interface_uuid: array expected");
                message.linked_interface_uuid = [];
                for (let i = 0; i < object.linked_interface_uuid.length; ++i)
                    message.linked_interface_uuid[i] = String(object.linked_interface_uuid[i]);
            }
            if (object.link_attrs) {
                if (!Array.isArray(object.link_attrs))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param_Group.link_attrs: array expected");
                message.link_attrs = [];
                for (let i = 0; i < object.link_attrs.length; ++i) {
                    if (!$util.isObject(object.link_attrs[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param_Group.link_attrs: object expected");
                    message.link_attrs[i] = $root.AMR_MODEL_NSP.Message_Combox_Item.fromObject(object.link_attrs[i], long + 1);
                }
            }
            if (object.interface_attrs != null) {
                if (!$util.isObject(object.interface_attrs))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param_Group.interface_attrs: object expected");
                message.interface_attrs = $root.AMR_MODEL_NSP.Message_Interface_Attribute.fromObject(object.interface_attrs, long + 1);
            }
            if (object.interface_params != null) {
                if (!$util.isObject(object.interface_params))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param_Group.interface_params: object expected");
                message.interface_params = $root.AMR_MODEL_NSP.Message_Interface_Attribute.fromObject(object.interface_params, long + 1);
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Interface_Param_Group.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults) {
                object.linked_interface_uuid = [];
                object.link_attrs = [];
            }
            if (options.defaults) {
                object.key = "";
                object.type = "";
                object.path = "";
                object.desc = "";
                object.interface_uuid = "";
                object.interface_attrs = null;
                object.interface_params = null;
                object.bool_deprecated = false;
            }
            if (message.key != null && Object.hasOwnProperty.call(message, "key"))
                object.key = message.key;
            if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                object.type = message.type;
            if (message.path != null && Object.hasOwnProperty.call(message, "path"))
                object.path = message.path;
            if (message.desc != null && Object.hasOwnProperty.call(message, "desc"))
                object.desc = message.desc;
            if (message.interface_uuid != null && Object.hasOwnProperty.call(message, "interface_uuid"))
                object.interface_uuid = message.interface_uuid;
            if (message.linked_interface_uuid && message.linked_interface_uuid.length) {
                object.linked_interface_uuid = [];
                for (let j = 0; j < message.linked_interface_uuid.length; ++j)
                    object.linked_interface_uuid[j] = message.linked_interface_uuid[j];
            }
            if (message.link_attrs && message.link_attrs.length) {
                object.link_attrs = [];
                for (let j = 0; j < message.link_attrs.length; ++j)
                    object.link_attrs[j] = $root.AMR_MODEL_NSP.Message_Combox_Item.toObject(message.link_attrs[j], options, q + 1);
            }
            if (message.interface_attrs != null && Object.hasOwnProperty.call(message, "interface_attrs"))
                object.interface_attrs = $root.AMR_MODEL_NSP.Message_Interface_Attribute.toObject(message.interface_attrs, options, q + 1);
            if (message.interface_params != null && Object.hasOwnProperty.call(message, "interface_params"))
                object.interface_params = $root.AMR_MODEL_NSP.Message_Interface_Attribute.toObject(message.interface_params, options, q + 1);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Interface_Param_Group.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Interface_Param_Group.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Interface_Param_Group";
        };

        return Message_Interface_Param_Group;
    })();

    AMR_MODEL_NSP.Message_Interface_Param = (function() {

        function Message_Interface_Param(properties) {
            this.interface_Group = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Interface_Param.prototype.interface_Group = $util.emptyArray;
        Message_Interface_Param.prototype.node_pos_x = 0;
        Message_Interface_Param.prototype.node_pos_y = 0;
        Message_Interface_Param.prototype.bool_deprecated = false;

        Message_Interface_Param.create = function create(properties) {
            return new Message_Interface_Param(properties);
        };

        Message_Interface_Param.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.interface_Group != null && message.interface_Group.length)
                for (let i = 0; i < message.interface_Group.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Interface_Param_Group.encode(message.interface_Group[i], writer.uint32(10).fork(), q + 1).ldelim();
            if (message.node_pos_x != null && Object.hasOwnProperty.call(message, "node_pos_x"))
                writer.uint32(21).float(message.node_pos_x);
            if (message.node_pos_y != null && Object.hasOwnProperty.call(message, "node_pos_y"))
                writer.uint32(29).float(message.node_pos_y);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(32).bool(message.bool_deprecated);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Interface_Param.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Interface_Param();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        if (!(message.interface_Group && message.interface_Group.length))
                            message.interface_Group = [];
                        message.interface_Group.push($root.AMR_MODEL_NSP.Message_Interface_Param_Group.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 2: {
                        message.node_pos_x = reader.float();
                        break;
                    }
                case 3: {
                        message.node_pos_y = reader.float();
                        break;
                    }
                case 4: {
                        message.bool_deprecated = reader.bool();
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

        Message_Interface_Param.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Interface_Param)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Interface_Param();
            if (object.interface_Group) {
                if (!Array.isArray(object.interface_Group))
                    throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param.interface_Group: array expected");
                message.interface_Group = [];
                for (let i = 0; i < object.interface_Group.length; ++i) {
                    if (!$util.isObject(object.interface_Group[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Interface_Param.interface_Group: object expected");
                    message.interface_Group[i] = $root.AMR_MODEL_NSP.Message_Interface_Param_Group.fromObject(object.interface_Group[i], long + 1);
                }
            }
            if (object.node_pos_x != null)
                message.node_pos_x = Number(object.node_pos_x);
            if (object.node_pos_y != null)
                message.node_pos_y = Number(object.node_pos_y);
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            return message;
        };

        Message_Interface_Param.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults)
                object.interface_Group = [];
            if (options.defaults) {
                object.node_pos_x = 0;
                object.node_pos_y = 0;
                object.bool_deprecated = false;
            }
            if (message.interface_Group && message.interface_Group.length) {
                object.interface_Group = [];
                for (let j = 0; j < message.interface_Group.length; ++j)
                    object.interface_Group[j] = $root.AMR_MODEL_NSP.Message_Interface_Param_Group.toObject(message.interface_Group[j], options, q + 1);
            }
            if (message.node_pos_x != null && Object.hasOwnProperty.call(message, "node_pos_x"))
                object.node_pos_x = options.json && !isFinite(message.node_pos_x) ? String(message.node_pos_x) : message.node_pos_x;
            if (message.node_pos_y != null && Object.hasOwnProperty.call(message, "node_pos_y"))
                object.node_pos_y = options.json && !isFinite(message.node_pos_y) ? String(message.node_pos_y) : message.node_pos_y;
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            return object;
        };

        Message_Interface_Param.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Interface_Param.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Interface_Param";
        };

        return Message_Interface_Param;
    })();

    AMR_MODEL_NSP.Message_Module_Componets = (function() {

        function Message_Module_Componets(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Module_Componets.prototype.general_attr = null;
        Message_Module_Componets.prototype.private_attr = null;
        Message_Module_Componets.prototype.interface_ability = null;
        Message_Module_Componets.prototype.interface_params = null;
        Message_Module_Componets.prototype.struct_param = null;
        Message_Module_Componets.prototype.bool_deprecated = false;
        Message_Module_Componets.prototype.bool_disable = false;

        Message_Module_Componets.create = function create(properties) {
            return new Message_Module_Componets(properties);
        };

        Message_Module_Componets.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.general_attr != null && Object.hasOwnProperty.call(message, "general_attr"))
                $root.AMR_MODEL_NSP.Message_Module_General_Attribute.encode(message.general_attr, writer.uint32(10).fork(), q + 1).ldelim();
            if (message.private_attr != null && Object.hasOwnProperty.call(message, "private_attr"))
                $root.AMR_MODEL_NSP.Message_Module_Private_Attribute.encode(message.private_attr, writer.uint32(18).fork(), q + 1).ldelim();
            if (message.interface_ability != null && Object.hasOwnProperty.call(message, "interface_ability"))
                $root.AMR_MODEL_NSP.Message_Interface_Ability.encode(message.interface_ability, writer.uint32(26).fork(), q + 1).ldelim();
            if (message.interface_params != null && Object.hasOwnProperty.call(message, "interface_params"))
                $root.AMR_MODEL_NSP.Message_Interface_Param.encode(message.interface_params, writer.uint32(34).fork(), q + 1).ldelim();
            if (message.struct_param != null && Object.hasOwnProperty.call(message, "struct_param"))
                $root.AMR_MODEL_NSP.Message_Struct_Param.encode(message.struct_param, writer.uint32(42).fork(), q + 1).ldelim();
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                writer.uint32(48).bool(message.bool_deprecated);
            if (message.bool_disable != null && Object.hasOwnProperty.call(message, "bool_disable"))
                writer.uint32(56).bool(message.bool_disable);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Module_Componets.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Module_Componets();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.general_attr = $root.AMR_MODEL_NSP.Message_Module_General_Attribute.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 2: {
                        message.private_attr = $root.AMR_MODEL_NSP.Message_Module_Private_Attribute.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 3: {
                        message.interface_ability = $root.AMR_MODEL_NSP.Message_Interface_Ability.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 4: {
                        message.interface_params = $root.AMR_MODEL_NSP.Message_Interface_Param.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 5: {
                        message.struct_param = $root.AMR_MODEL_NSP.Message_Struct_Param.decode(reader, reader.uint32(), undefined, long + 1);
                        break;
                    }
                case 6: {
                        message.bool_deprecated = reader.bool();
                        break;
                    }
                case 7: {
                        message.bool_disable = reader.bool();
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

        Message_Module_Componets.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Module_Componets)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Module_Componets: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Module_Componets();
            if (object.general_attr != null) {
                if (!$util.isObject(object.general_attr))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Componets.general_attr: object expected");
                message.general_attr = $root.AMR_MODEL_NSP.Message_Module_General_Attribute.fromObject(object.general_attr, long + 1);
            }
            if (object.private_attr != null) {
                if (!$util.isObject(object.private_attr))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Componets.private_attr: object expected");
                message.private_attr = $root.AMR_MODEL_NSP.Message_Module_Private_Attribute.fromObject(object.private_attr, long + 1);
            }
            if (object.interface_ability != null) {
                if (!$util.isObject(object.interface_ability))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Componets.interface_ability: object expected");
                message.interface_ability = $root.AMR_MODEL_NSP.Message_Interface_Ability.fromObject(object.interface_ability, long + 1);
            }
            if (object.interface_params != null) {
                if (!$util.isObject(object.interface_params))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Componets.interface_params: object expected");
                message.interface_params = $root.AMR_MODEL_NSP.Message_Interface_Param.fromObject(object.interface_params, long + 1);
            }
            if (object.struct_param != null) {
                if (!$util.isObject(object.struct_param))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Componets.struct_param: object expected");
                message.struct_param = $root.AMR_MODEL_NSP.Message_Struct_Param.fromObject(object.struct_param, long + 1);
            }
            if (object.bool_deprecated != null)
                message.bool_deprecated = Boolean(object.bool_deprecated);
            if (object.bool_disable != null)
                message.bool_disable = Boolean(object.bool_disable);
            return message;
        };

        Message_Module_Componets.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.defaults) {
                object.general_attr = null;
                object.private_attr = null;
                object.interface_ability = null;
                object.interface_params = null;
                object.struct_param = null;
                object.bool_deprecated = false;
                object.bool_disable = false;
            }
            if (message.general_attr != null && Object.hasOwnProperty.call(message, "general_attr"))
                object.general_attr = $root.AMR_MODEL_NSP.Message_Module_General_Attribute.toObject(message.general_attr, options, q + 1);
            if (message.private_attr != null && Object.hasOwnProperty.call(message, "private_attr"))
                object.private_attr = $root.AMR_MODEL_NSP.Message_Module_Private_Attribute.toObject(message.private_attr, options, q + 1);
            if (message.interface_ability != null && Object.hasOwnProperty.call(message, "interface_ability"))
                object.interface_ability = $root.AMR_MODEL_NSP.Message_Interface_Ability.toObject(message.interface_ability, options, q + 1);
            if (message.interface_params != null && Object.hasOwnProperty.call(message, "interface_params"))
                object.interface_params = $root.AMR_MODEL_NSP.Message_Interface_Param.toObject(message.interface_params, options, q + 1);
            if (message.struct_param != null && Object.hasOwnProperty.call(message, "struct_param"))
                object.struct_param = $root.AMR_MODEL_NSP.Message_Struct_Param.toObject(message.struct_param, options, q + 1);
            if (message.bool_deprecated != null && Object.hasOwnProperty.call(message, "bool_deprecated"))
                object.bool_deprecated = message.bool_deprecated;
            if (message.bool_disable != null && Object.hasOwnProperty.call(message, "bool_disable"))
                object.bool_disable = message.bool_disable;
            return object;
        };

        Message_Module_Componets.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Module_Componets.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Module_Componets";
        };

        return Message_Module_Componets;
    })();

    AMR_MODEL_NSP.Message_Module_Info = (function() {

        function Message_Module_Info(properties) {
            this.module_componets = [];
            this.more_module_info = [];
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null && keys[i] !== "__proto__")
                        this[keys[i]] = properties[keys[i]];
        }

        Message_Module_Info.prototype.module_group_name = "";
        Message_Module_Info.prototype.module_group_uuid = "";
        Message_Module_Info.prototype.module_sys = "";
        Message_Module_Info.prototype.module_componets = $util.emptyArray;
        Message_Module_Info.prototype.more_module_info = $util.emptyArray;
        Message_Module_Info.prototype.model_version = "";

        Message_Module_Info.create = function create(properties) {
            return new Message_Module_Info(properties);
        };

        Message_Module_Info.encode = function encode(message, writer, q) {
            if (!writer)
                writer = $Writer.create();
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            if (message.module_group_name != null && Object.hasOwnProperty.call(message, "module_group_name"))
                writer.uint32(10).string(message.module_group_name);
            if (message.module_group_uuid != null && Object.hasOwnProperty.call(message, "module_group_uuid"))
                writer.uint32(18).string(message.module_group_uuid);
            if (message.module_sys != null && Object.hasOwnProperty.call(message, "module_sys"))
                writer.uint32(26).string(message.module_sys);
            if (message.module_componets != null && message.module_componets.length)
                for (let i = 0; i < message.module_componets.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Module_Componets.encode(message.module_componets[i], writer.uint32(34).fork(), q + 1).ldelim();
            if (message.more_module_info != null && message.more_module_info.length)
                for (let i = 0; i < message.more_module_info.length; ++i)
                    $root.AMR_MODEL_NSP.Message_Module_Info.encode(message.more_module_info[i], writer.uint32(42).fork(), q + 1).ldelim();
            if (message.model_version != null && Object.hasOwnProperty.call(message, "model_version"))
                writer.uint32(50).string(message.model_version);
            if (message.$unknown != null)
                for (let i = 0; i < message.$unknown.length; ++i)
                    writer._push($writeRaw, message.$unknown[i].length, message.$unknown[i]);
            return writer;
        };

        Message_Module_Info.decode = function decode(reader, length, error, long) {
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
            message = new $root.AMR_MODEL_NSP.Message_Module_Info();
            while (reader.pos < end) {
                const $at = reader.pos;
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message.module_group_name = reader.string();
                        break;
                    }
                case 2: {
                        message.module_group_uuid = reader.string();
                        break;
                    }
                case 3: {
                        message.module_sys = reader.string();
                        break;
                    }
                case 4: {
                        if (!(message.module_componets && message.module_componets.length))
                            message.module_componets = [];
                        message.module_componets.push($root.AMR_MODEL_NSP.Message_Module_Componets.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 5: {
                        if (!(message.more_module_info && message.more_module_info.length))
                            message.more_module_info = [];
                        message.more_module_info.push($root.AMR_MODEL_NSP.Message_Module_Info.decode(reader, reader.uint32(), undefined, long + 1));
                        break;
                    }
                case 6: {
                        message.model_version = reader.string();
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

        Message_Module_Info.fromObject = function fromObject(object, long) {
            if (object instanceof $root.AMR_MODEL_NSP.Message_Module_Info)
                return object;
            if (!$util.isObject(object))
                throw TypeError(".AMR_MODEL_NSP.Message_Module_Info: object expected");
            if (long === undefined)
                long = 0;
            if (long > $util.recursionLimit)
                throw Error("maximum nesting depth exceeded");
            let message = new $root.AMR_MODEL_NSP.Message_Module_Info();
            if (object.module_group_name != null)
                message.module_group_name = String(object.module_group_name);
            if (object.module_group_uuid != null)
                message.module_group_uuid = String(object.module_group_uuid);
            if (object.module_sys != null)
                message.module_sys = String(object.module_sys);
            if (object.module_componets) {
                if (!Array.isArray(object.module_componets))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Info.module_componets: array expected");
                message.module_componets = [];
                for (let i = 0; i < object.module_componets.length; ++i) {
                    if (!$util.isObject(object.module_componets[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Module_Info.module_componets: object expected");
                    message.module_componets[i] = $root.AMR_MODEL_NSP.Message_Module_Componets.fromObject(object.module_componets[i], long + 1);
                }
            }
            if (object.more_module_info) {
                if (!Array.isArray(object.more_module_info))
                    throw TypeError(".AMR_MODEL_NSP.Message_Module_Info.more_module_info: array expected");
                message.more_module_info = [];
                for (let i = 0; i < object.more_module_info.length; ++i) {
                    if (!$util.isObject(object.more_module_info[i]))
                        throw TypeError(".AMR_MODEL_NSP.Message_Module_Info.more_module_info: object expected");
                    message.more_module_info[i] = $root.AMR_MODEL_NSP.Message_Module_Info.fromObject(object.more_module_info[i], long + 1);
                }
            }
            if (object.model_version != null)
                message.model_version = String(object.model_version);
            return message;
        };

        Message_Module_Info.toObject = function toObject(message, options, q) {
            if (!options)
                options = {};
            if (q === undefined)
                q = 0;
            if (q > $util.recursionLimit)
                throw Error("max depth exceeded");
            let object = {};
            if (options.arrays || options.defaults) {
                object.module_componets = [];
                object.more_module_info = [];
            }
            if (options.defaults) {
                object.module_group_name = "";
                object.module_group_uuid = "";
                object.module_sys = "";
                object.model_version = "";
            }
            if (message.module_group_name != null && Object.hasOwnProperty.call(message, "module_group_name"))
                object.module_group_name = message.module_group_name;
            if (message.module_group_uuid != null && Object.hasOwnProperty.call(message, "module_group_uuid"))
                object.module_group_uuid = message.module_group_uuid;
            if (message.module_sys != null && Object.hasOwnProperty.call(message, "module_sys"))
                object.module_sys = message.module_sys;
            if (message.module_componets && message.module_componets.length) {
                object.module_componets = [];
                for (let j = 0; j < message.module_componets.length; ++j)
                    object.module_componets[j] = $root.AMR_MODEL_NSP.Message_Module_Componets.toObject(message.module_componets[j], options, q + 1);
            }
            if (message.more_module_info && message.more_module_info.length) {
                object.more_module_info = [];
                for (let j = 0; j < message.more_module_info.length; ++j)
                    object.more_module_info[j] = $root.AMR_MODEL_NSP.Message_Module_Info.toObject(message.more_module_info[j], options, q + 1);
            }
            if (message.model_version != null && Object.hasOwnProperty.call(message, "model_version"))
                object.model_version = message.model_version;
            return object;
        };

        Message_Module_Info.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        Message_Module_Info.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/AMR_MODEL_NSP.Message_Module_Info";
        };

        return Message_Module_Info;
    })();

    return AMR_MODEL_NSP;
})();

export { $root as default };
