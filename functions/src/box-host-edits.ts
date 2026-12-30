/** Host-side geometry and palette setters absent from the Box3D opcode stream. */
export interface BoxHostPosition {
  /** Apply after this many recorded frames, before the next command. Zero means the initial image. */
  readonly afterFrame: number;
  /** Skip this many non-step commands since the indicated frame. Defaults to zero. */
  readonly afterCommands?: number;
  readonly shapeId: bigint;
}

/** Skip empty positions and reject missing commands, including after the end marker. */
export function boxHostEdits<T extends BoxHostPosition>(
  dims: 2 | 3,
  kind: 'material' | 'geometry',
  edits: readonly T[],
  apply: (edit: T) => void
) {
  if (dims !== 3 || !Array.isArray(edits)) throw new TypeError('expected Box3D ' + kind + ' edits');
  const batches = new Map<string, T[]>();
  for (const edit of structuredClone(edits)) {
    const { afterFrame, afterCommands = 0, shapeId } = edit;
    if (
      !Number.isSafeInteger(afterFrame) ||
      afterFrame < 0 ||
      !Number.isSafeInteger(afterCommands) ||
      afterCommands < 0 ||
      typeof shapeId !== 'bigint' ||
      shapeId <= 0n ||
      shapeId > 0xffffffffffffffffn
    )
      throw new RangeError('invalid Box3D ' + kind + ' edit position or shape');
    const key = afterFrame + ':' + afterCommands;
    const batch = batches.get(key);
    if (batch) batch.push(edit);
    else batches.set(key, [edit]);
  }
  return {
    before(frame: number, commands: number) {
      if (!batches.size) return;
      const key = frame + ':' + commands;
      const batch = batches.get(key);
      if (batch) {
        for (const edit of batch) apply(edit);
        batches.delete(key);
      }
    },
    finish() {
      if (batches.size) throw new RangeError('Box3D ' + kind + ' edit position outside recording');
    },
  };
}
