/** Ordered replay needs native broadphase traversal because the
 * same candidate set in a different order can change a loaded solve.
 * This index supplies ordering only. PhysJS still tests every pair. */
import type { Aabb, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import { aabbOverlap } from './collision/dynamic-tree';

export type Discovery = NonNullable<NonNullable<World['solver']['box3D']>['discovery']>;
type Tree = Discovery['trees'][number];
type Node = Tree['nodes'] extends Map<number, infer T> ? T : never;
type Kids = [number, number];
const F = Math.fround;

export function union(a: Aabb, b: Aabb): Aabb {
  return {
    min: [Math.min(a.min[0], b.min[0]), Math.min(a.min[1], b.min[1]), Math.min(a.min[2], b.min[2])],
    max: [Math.max(a.max[0], b.max[0]), Math.max(a.max[1], b.max[1]), Math.max(a.max[2], b.max[2])],
  };
}

// Round the comparisons to the single precision used in these recordings.
// Equal areas are common in stacks and can reverse an insertion decision.
function perimeter(b: Aabb) {
  return 2 * F(F(b.max[0] - b.min[0]) + F(b.max[1] - b.min[1]));
}
function surfaceArea(b: Aabb) {
  const x = F(b.max[0] - b.min[0]),
    y = F(b.max[1] - b.min[1]),
    z = F(b.max[2] - b.min[2]);
  return 2 * F(F(F(x * z) + F(y * x)) + F(z * y));
}
function center(a: Aabb, i: number) {
  return 0.5 * F(a.min[i]! + a.max[i]!);
}
function distance(a: Aabb, b: Aabb) {
  let squared = 0;
  for (let i = 0; i < 3; i++) {
    const d = F(center(a, i) - center(b, i));
    squared = F(squared + F(d * d));
  }
  return squared;
}

export class ProxyTree {
  constructor(
    readonly tree: Tree,
    private readonly planar = false
  ) {}

  private at(i: number) {
    return this.tree.nodes.get(i)!;
  }
  private allocate(n: Node) {
    const i = this.tree.free.pop() ?? this.tree.nodes.size;
    this.tree.nodes.set(i, n);
    return i;
  }
  private release(i: number) {
    this.tree.nodes.delete(i);
    this.tree.free.push(i);
  }
  private fit(node: Node) {
    const [i, j] = node.children!;
    const a = this.at(i),
      b = this.at(j);
    node.bounds = union(a.bounds, b.bounds);
    if (a.enlarged || b.enlarged) node.enlarged = true;
    else if (this.planar) delete node.enlarged;
  }
  private replace(index: number, child: number, next: number) {
    if (index < 0) this.tree.root = next;
    else {
      const kids = this.at(index).children!;
      kids[kids[0] === child ? 0 : 1] = next;
    }
    this.at(next).parent = index;
  }

  /** Surface area heuristic, following the cheaper lower bound until
   * neither child can improve on the best known sibling. */
  private sibling(box: Aabb) {
    const area = this.planar ? perimeter : surfaceArea;
    const cost = area(box);
    let best = this.tree.root,
      node = this.at(best);
    let total = 0,
      bestCost = area(union(node.bounds, box)),
      direct = bestCost;
    while (node.children) {
      total = F(total + F(direct - area(node.bounds)));
      const bounds = [Infinity, Infinity];
      const children = node.children;
      for (let i = 0; i < 2; i++) {
        const id = children[i]!,
          child = this.at(id);
        const joined = area(union(box, child.bounds));
        const value = F(total + joined);
        if (!child.children) {
          if (value < bestCost) {
            best = id;
            bestCost = value;
          }
        } else bounds[i] = F(value + Math.min(0, F(cost - area(child.bounds))));
      }
      if (Math.min(bounds[0]!, bounds[1]!) >= bestCost) break;
      if (bounds[0] === bounds[1]) {
        for (let i = 0; i < 2; i++) bounds[i] = distance(box, this.at(children[i]!).bounds);
      }
      const id = children[bounds[0]! < bounds[1]! ? 0 : 1];
      node = this.at(id);
      direct = area(union(box, node.bounds));
      if (F(total + direct) < bestCost) {
        best = id;
        bestCost = F(total + direct);
      }
    }
    return best;
  }

  /** Compare the four possible exchanges of a child with a grandchild.
   * A leaf next to a branch uses the second exchange on a tie. */
  private rotate(i: number) {
    const root = this.at(i),
      kids = root.children!;
    const both = !!this.at(kids[0]).children && !!this.at(kids[1]).children;
    let best = Infinity,
      move: Kids | undefined;
    for (let side = 0; side < 2; side++) {
      const node = this.at(kids[side]!),
        branch = this.at(kids[1 - side]!);
      if (!branch.children) continue;
      const fixed = both ? surfaceArea(node.bounds) : 0;
      // The planar heuristic accepts a strict perimeter improvement.
      // The spatial tree also rearranges a leaf beside an equal-cost branch.
      best = Math.min(best, this.planar ? 0 : F(fixed + surfaceArea(branch.bounds)));
      for (let k = 0; k < 2; k++) {
        const other = this.at(branch.children[1 - k]!);
        const joined = union(node.bounds, other.bounds);
        const candidate = this.planar
          ? F(perimeter(joined) - perimeter(branch.bounds))
          : F(fixed + surfaceArea(joined));
        if (candidate < best || (!this.planar && !both && candidate === best)) {
          best = candidate;
          move = [side, k];
        }
      }
    }
    if (!move) return;
    const [side, k] = move;
    const branch = kids[1 - side]!,
      sub = this.at(branch).children!;
    const down = kids[side]!,
      up = sub[k]!;
    kids[side] = up;
    sub[k] = down;
    this.at(up).parent = i;
    this.at(down).parent = branch;
    this.fit(this.at(branch));
    this.fit(root);
  }
  private join(i: number, j: number) {
    const a = this.at(i),
      b = this.at(j);
    const parent = this.allocate({
      parent: -1,
      children: [i, j],
      bounds: union(a.bounds, b.bounds),
    });
    a.parent = b.parent = parent;
    return parent;
  }
  private insert(i: number, rotate: boolean) {
    if (this.tree.root === -1) {
      this.tree.root = i;
      this.at(i).parent = -1;
      return;
    }
    const sibling = this.sibling(this.at(i).bounds);
    const parent = this.at(sibling).parent;
    const joined = this.join(sibling, i);
    this.replace(parent, sibling, joined);
    for (let j = joined; j !== -1; j = this.at(j).parent) {
      this.fit(this.at(j));
      if (rotate) this.rotate(j);
    }
  }
  private unlink(i: number) {
    const parent = this.at(i).parent;
    if (parent === -1) {
      this.tree.root = -1;
      return;
    }
    const branch = this.at(parent),
      kids = branch.children!;
    this.replace(branch.parent, parent, kids[kids[0] === i ? 1 : 0]);
    this.release(parent);
    for (let j = branch.parent; j !== -1; j = this.at(j).parent) this.fit(this.at(j));
  }
  add(collider: ColliderHandle, bounds: Aabb) {
    const id = this.allocate({ parent: -1, collider, bounds });
    if (this.planar) this.at(id).enlarged = true;
    this.insert(id, true);
    return id;
  }
  drop(id: number) {
    this.unlink(id);
    this.release(id);
  }
  move(id: number, bounds: Aabb) {
    this.unlink(id);
    this.at(id).bounds = bounds;
    if (this.planar) this.at(id).enlarged = true;
    this.insert(id, false);
  }
  enlarge(id: number, bounds: Aabb) {
    this.at(id).bounds = bounds;
    if (this.planar) this.at(id).enlarged = true;
    for (let j = this.at(id).parent; j !== -1; j = this.at(j).parent) {
      const node = this.at(j);
      node.enlarged = true;
      if (this.planar) this.fit(node);
      else node.bounds = union(node.bounds, bounds);
    }
  }
  /** Spatial queries pop the second child first and prepend matches.
   * A left-to-right traversal therefore gives allocation order. */
  ranks(rank: Map<ColliderHandle, number>) {
    const stack = this.tree.root === -1 ? [] : [this.tree.root];
    while (stack.length) {
      const node = this.at(stack.pop()!);
      if (node.children) stack.push(node.children[1], node.children[0]);
      else rank.set(node.collider!, rank.size);
    }
  }
  /** Sweeps consume callbacks as visited. Box2D visits sibling leaves
   * immediately and pushes only the branches. Box3D pushes both children. */
  sweepRanks(rank: Map<ColliderHandle, number>) {
    for (const h of this.query()) rank.set(h, rank.size);
  }
  /** End-of-frame sensors traverse in the same order, pruning padded branches. */
  *query(bounds?: Aabb) {
    const stack = this.tree.root === -1 ? [] : [this.tree.root];
    while (stack.length) {
      const node = this.at(stack.pop()!);
      if (bounds && !aabbOverlap(bounds, node.bounds)) continue;
      if (!node.children) {
        yield node.collider!;
        continue;
      }
      for (const i of node.children) {
        const child = this.at(i);
        if (this.planar && !child.children) {
          if (!bounds || aabbOverlap(bounds, child.bounds)) yield child.collider!;
        } else stack.push(i);
      }
    }
  }
  /** Regroup enlarged branches after discovery, retaining every
   * unchanged subtree. Partition centers at the longest-axis midpoint. */
  rebuild() {
    if (this.tree.root === -1 || !this.at(this.tree.root).enlarged) return;
    const stack = [this.tree.root],
      parts: number[] = [];
    while (stack.length) {
      const id = stack.pop()!,
        node = this.at(id);
      if (node.children && node.enlarged) {
        if (this.planar) {
          // Siblings share one entry in the planar stack. Collect a
          // retained child immediately, then visit pending pairs LIFO.
          for (const child of node.children) {
            const n = this.at(child);
            if (n.children && n.enlarged) stack.push(child);
            else parts.push(child);
          }
        } else stack.push(node.children[1], node.children[0]);
        this.release(id);
      } else parts.push(id);
    }
    if (this.planar) for (const id of parts) delete this.at(id).enlarged;
    const build = (start: number, end: number): number => {
      if (end - start === 1) return parts[start]!;
      let mid = start + 1;
      if (end - start > 2) {
        let axis = 0,
          span = -1,
          split = 0;
        for (let i = 0; i < 3; i++) {
          let low = Infinity,
            high = -Infinity;
          for (let j = start; j < end; j++) {
            const v = center(this.at(parts[j]!).bounds, i);
            low = Math.min(low, v);
            high = Math.max(high, v);
          }
          if (F(high - low) > span || (this.planar && i === 1 && F(high - low) === span)) {
            axis = i;
            span = F(high - low);
            split = F(low + high) / 2;
          }
        }
        let left = start,
          right = end;
        while (left < right) {
          if (center(this.at(parts[left]!).bounds, axis) < split) left++;
          else if (center(this.at(parts[right - 1]!).bounds, axis) >= split) right--;
          else {
            const temp = parts[left]!;
            parts[left++] = parts[--right]!;
            parts[right] = temp;
          }
        }
        mid = left > start && left < end ? left : Math.floor((start + end) / 2);
      }
      return this.join(build(start, mid), build(mid, end));
    };
    this.tree.root = build(0, parts.length);
    this.at(this.tree.root).parent = -1;
  }
}
