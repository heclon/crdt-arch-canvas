export type Value = string | number | boolean | null;
export type Stamp = { counter: number; replica: string };
export type Op = { id: string; field: string; value: Value; stamp: Stamp };
export type Snapshot = Record<string, Record<string, Value>>;

/** Total order on stamps: the higher counter wins, a tie goes to the larger replica id. */
export function newer(a: Stamp, b: Stamp): boolean {
  return a.counter !== b.counter ? a.counter > b.counter : a.replica > b.replica;
}

/**
 * A shared diagram canvas. Every field of every shape is a last writer wins register.
 * Deleting a shape sets its `deleted` field, so the shape stays as a tombstone and a
 * late edit can never bring back a missing record. Applying an op is idempotent,
 * commutative and associative, so replicas that saw the same ops agree in any order.
 */
export class Canvas {
  readonly replica: string;
  private counter = 0;
  private regs = new Map<string, Map<string, { value: Value; stamp: Stamp }>>();

  constructor(replica: string) {
    this.replica = replica;
  }

  /** A local edit. Returns the op to send to the other replicas. */
  set(id: string, field: string, value: Value): Op {
    const op: Op = { id, field, value, stamp: { counter: ++this.counter, replica: this.replica } };
    this.apply(op);
    return op;
  }

  remove(id: string): Op {
    return this.set(id, 'deleted', true);
  }

  /** An op from another replica, or one seen before. */
  apply(op: Op): void {
    this.counter = Math.max(this.counter, op.stamp.counter);
    let fields = this.regs.get(op.id);
    if (!fields) this.regs.set(op.id, (fields = new Map()));
    const cur = fields.get(op.field);
    if (!cur || newer(op.stamp, cur.stamp)) fields.set(op.field, { value: op.value, stamp: op.stamp });
  }

  /** Every shape with its fields, tombstones included. */
  snapshot(): Snapshot {
    const out: Snapshot = {};
    for (const [id, fields] of [...this.regs].sort(([a], [b]) => (a < b ? -1 : 1))) {
      out[id] = {};
      for (const [f, r] of [...fields].sort(([a], [b]) => (a < b ? -1 : 1))) out[id][f] = r.value;
    }
    return out;
  }

  /** Visible shapes from back to front: by `z`, then by id. */
  visible(): string[] {
    const s = this.snapshot();
    const z = (id: string) => (typeof s[id].z === 'number' ? (s[id].z as number) : 0);
    return Object.keys(s)
      .filter((id) => s[id].deleted !== true)
      .sort((a, b) => z(a) - z(b) || (a < b ? -1 : 1));
  }
}
