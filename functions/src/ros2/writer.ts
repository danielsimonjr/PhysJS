/** Little-endian binary writer. CDR alignment is relative to the payload after encapsulation. */
const utf8 = new TextEncoder();
/** Binary writer for ROS 2 message data. */
export class Writer {
  private data = new DataView(new ArrayBuffer(256));
  private cursor = 0;
  constructor(private readonly cdr = false) {
    if (cdr) this.raw(new Uint8Array([0, 1, 0, 0]));
  }
  private reserve(size: number, alignment = 1) {
    const offset = this.cdr ? this.cursor + ((4 - this.cursor) & (alignment - 1)) : this.cursor;
    const end = offset + size;
    if (end > 0xffffffff) throw new RangeError('message exceeds 4 GiB');
    if (end > this.data.byteLength) {
      const larger = new ArrayBuffer(Math.min(0xffffffff, Math.max(end, 2 * this.data.byteLength)));
      new Uint8Array(larger).set(new Uint8Array(this.data.buffer));
      this.data = new DataView(larger);
    }
    this.cursor = end;
    return offset;
  }
  byte(value: number) {
    const k = this.reserve(1);
    this.data.setUint8(k, value);
  }
  u16(value: number) {
    const k = this.reserve(2, 2);
    this.data.setUint16(k, value, true);
  }
  u32(value: number) {
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff)
      throw new RangeError('invalid unsigned integer');
    const k = this.reserve(4, 4);
    this.data.setUint32(k, value, true);
  }
  u64(value: bigint) {
    const k = this.reserve(8, 8);
    this.data.setBigUint64(k, value, true);
  }
  f64(value: number) {
    if (!Number.isFinite(value)) throw new RangeError('expected finite ROS sample');
    const k = this.reserve(8, 8);
    this.data.setFloat64(k, value, true);
  }
  /** Write a quiet NaN for a reading that is not available. */
  unavailable() {
    const k = this.reserve(8, 8);
    this.data.setFloat64(k, NaN, true);
  }
  raw(value: Uint8Array) {
    const k = this.reserve(value.byteLength);
    new Uint8Array(this.data.buffer, k, value.byteLength).set(value);
  }
  bytes(value: Uint8Array) {
    this.u32(value.byteLength);
    this.raw(value);
  }
  text(value: string) {
    if (typeof value !== 'string' || value.includes('\0'))
      throw new TypeError('invalid ROS string');
    const bytes = utf8.encode(value);
    this.u32(bytes.length + (this.cdr ? 1 : 0));
    this.raw(bytes);
    if (this.cdr) this.byte(0);
  }
  finish() {
    return new Uint8Array(this.data.buffer, 0, this.cursor).slice();
  }
}
