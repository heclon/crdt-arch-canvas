# CRDT Arch Canvas

The data layer of a shared architecture diagram editor. Several people edit the same canvas at the same time, edits can arrive late, twice or out of order, and every copy still ends up identical. All diagrams are made up and there is no server or account.

**Status: early scaffold.** The canvas with per field last writer wins registers, Lamport stamps, tombstone deletes, a visible order by z and the first convergence tests exist.

## The hard part

Convergence has to hold for any delivery order, not just the ones that are easy to think of. Beyond simple registers, the canvas needs ordered sequences for z order and text inside shapes, grouping, and undo that only reverts your own edits, all while the state stays small.

## Planned scale

5,000 shapes, 20 replicas and 1 million operations per run, applying at least 200,000 operations per second on one core, with state that stays bounded after compaction. TypeScript on Node with no dependencies.

## Milestones

| # | Milestone | Hours (estimate) |
|---|---|---|
| 1 | Registers, tombstones and randomized convergence tests | 3 |
| 2 | Causal delivery buffer and version vectors | 5 |
| 3 | Sequence type for z order | 5 |
| 4 | Ordered text inside shapes | 5 |
| 5 | Groups, moves and edge routing data | 4 |
| 6 | Undo for local edits only | 4 |
| 7 | Compaction and snapshot files | 3 |
| 8 | Benchmarks and a small canvas viewer | 2 |

## Done when

- 20 replicas converge on 10,000 random runs with shuffled, delayed and duplicated messages.
- Undo never changes another replica's edits.
- Applying 1 million operations reaches 200,000 operations per second.
- A compacted snapshot loads to the same visible canvas as the full history.

## Run

```
npm test
```
