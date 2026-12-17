# Architecture

Planned design. `src/canvas.ts` exists today.

```
local edit -> Canvas.set / remove -> op {shape, field, value, stamp}
                                          |  send to peers, any order, any number of times
peer op  -------------------------------> Canvas.apply -> registers (last writer wins per field)
                                                              |
                                              snapshot, visible order, later: undo, groups, text
```

- Every field of every shape is its own register, so two people moving and recoloring one shape do not overwrite each other.
- A stamp is a Lamport counter plus the replica id, which gives one total order for all edits.
- A delete is a field set to `true`, so shapes stay as tombstones and late edits cannot resurrect missing data.
- Applying an op is idempotent, commutative and associative. Replicas that saw the same ops have the same state.
- Next layers: causal delivery tracking, operation compaction, ordered text inside shapes and a sequence type for z order.
