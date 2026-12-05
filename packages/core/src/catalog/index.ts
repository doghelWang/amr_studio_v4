/**
 * The module catalog: one registry of product templates, organised main type → sub type → product.
 * Built by scripts/gen-catalog.mjs from catalog/modules and catalog/boards.
 */
import { decode, encode, CompType, type ModuleInfo } from '../proto/index';
import { openCmodel } from '../codec/cmodel';
import { mainTypeOf, nameOf, productOf, subTypeOf, sysOf, vendorOf, valueOf, interfacesOf } from '../model/view';

export interface CatalogEntry {
  id: string; name: string; desc: string; sys: string; subSys: string;
  mainType: string; subType: string; vendor: string; product: string;
  /** Number of modules the template adds (more than one for assemblies such as wheel sets). */
  components: number;
  interfaces: string;
  /** base64 of the template in wire form (Message_Module_Info). */
  data: string;
}
export interface CatalogData { modules: CatalogEntry[]; boards: Record<string, unknown>; blank?: string }

const fromBase64 = (s: string): Uint8Array => {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

/** Separator between a reference model and one of its modules in a template id: "mq-q3::laser-Front". */
export const REF_SEP = '::';

export class Catalog {
  private readonly refs = new Map<string, Uint8Array>();
  private refEntries: CatalogEntry[] = [];
  private readonly refTemplates = new Map<string, Uint8Array>();
  constructor(private readonly data: CatalogData) {}
  /** Catalog templates followed by the modules of every reference model. */
  get entries(): CatalogEntry[] { return [...this.data.modules, ...this.refEntries]; }
  get references(): string[] { return [...this.refs.keys()]; }
  reference(name: string): Uint8Array | undefined { return this.refs.get(name); }

  /**
   * Register a real vendor model as a reference. Each of its modules becomes a template
   * ("<name>::<module>") carrying exactly what the vendor tool wrote, and the model can serve as a base.
   */
  addReference(name: string, bytes: Uint8Array): number {
    const p = openCmodel(bytes, name);
    this.refs.set(name, bytes);
    this.refEntries = this.refEntries.filter((e) => !e.id.startsWith(name + REF_SEP));
    for (const k of [...this.refTemplates.keys()]) if (k.startsWith(name + REF_SEP)) this.refTemplates.delete(k);
    let n = 0;
    const walk = (g: ModuleInfo) => {
      for (const comp of g.module_componets) {
        const id = `${name}${REF_SEP}${nameOf(comp)}`;
        const wrapper = CompType.create({ module_group_name: nameOf(comp), module_group_uuid: '', module_sys: g.module_sys, module_componets: [comp], more_module_info: [], model_version: '' });
        this.refTemplates.set(id, encode('comp', wrapper));
        this.refEntries.push({
          id, name: nameOf(comp), desc: String(valueOf(comp.general_attr?.module_desc)), sys: g.module_sys, subSys: sysOf(comp),
          mainType: mainTypeOf(comp), subType: subTypeOf(comp), vendor: vendorOf(comp), product: productOf(comp), components: 1,
          interfaces: (comp.interface_ability?.bus_interface_ability ?? []).map((b) => `${b.bus_interface_type}×${b.bus_interface_nums}`).join(' ') || interfacesOf(comp).map((i) => i.key).join(' '),
          data: '',
        });
        n++;
      }
      for (const c of g.more_module_info) walk(c);
    };
    walk(p.comp);
    return n;
  }
  get boards(): Record<string, unknown> { return this.data.boards; }
  byId(id: string): CatalogEntry | undefined { return this.entries.find((m) => m.id === id); }
  /** main type → sub type → entries */
  tree(): Map<string, Map<string, CatalogEntry[]>> {
    const t = new Map<string, Map<string, CatalogEntry[]>>();
    for (const e of this.entries) {
      const main = t.get(e.mainType) ?? t.set(e.mainType, new Map()).get(e.mainType)!;
      (main.get(e.subType) ?? main.set(e.subType, []).get(e.subType)!).push(e);
    }
    return t;
  }
  search(q: string): CatalogEntry[] {
    const s = q.trim().toLowerCase();
    if (!s) return this.entries;
    return this.entries.filter((e) => [e.id, e.name, e.desc, e.mainType, e.subType, e.vendor, e.product].some((f) => f.toLowerCase().includes(s)));
  }
  /** Bytes of the empty starting model (no modules; function prototypes and capability library). */
  blank(): Uint8Array {
    if (!this.data.blank) throw new Error('The catalog has no blank model; run npm run gen');
    return fromBase64(this.data.blank);
  }
  /** Decode a template, ready for `addTemplate`. */
  template(id: string): ModuleInfo {
    const ref = this.refTemplates.get(id);
    if (ref) return decode('comp', ref);
    if (id.includes(REF_SEP)) throw new Error(`Unknown reference module "${id}" (references: ${this.references.join(', ') || 'none'})`);
    const e = this.byId(id);
    if (!e) throw new Error(`Unknown catalog entry "${id}"`);
    return decode('comp', fromBase64(e.data));
  }
}

/** Load the generated catalog (a separate chunk in the browser). */
export async function loadCatalog(): Promise<Catalog> {
  const mod = await import('../../generated/catalog.json');
  return new Catalog((mod.default ?? mod) as unknown as CatalogData);
}
