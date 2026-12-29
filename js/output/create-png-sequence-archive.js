const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1)
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[i] = value >>> 0;
  }
  return table;
})();
export function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes)
    value = CRC_TABLE[(value ^ byte) & 255] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}
const u16 = (view, offset, value) => view.setUint16(offset, value, true);
const u32 = (view, offset, value) => view.setUint32(offset, value >>> 0, true);
export async function createPngSequenceArchive(files) {
  if (!Array.isArray(files) || files.length < 1 || files.length > 65535)
    throw new RangeError(
      "A PNG sequence archive requires 1–65535 frame files.",
    );
  const prepared = [],
    names = new Set();
  for (const file of files) {
    const filename = String(file?.filename ?? "");
    if (
      !filename ||
      /[\\/]/.test(filename) ||
      filename === "." ||
      filename === ".." ||
      names.has(filename)
    )
      throw new TypeError(
        "PNG sequence filenames must be unique plain file names.",
      );
    names.add(filename);
    const bytes =
      file.blob instanceof Blob
        ? new Uint8Array(await file.blob.arrayBuffer())
        : file.bytes instanceof Uint8Array
          ? file.bytes
          : null;
    if (!bytes)
      throw new TypeError(
        "PNG sequence entries require Blob or Uint8Array data.",
      );
    prepared.push({
      filename,
      name: new TextEncoder().encode(filename),
      bytes,
      crc: crc32(bytes),
    });
  }
  const locals = [],
    centrals = [];
  let offset = 0,
    centralSize = 0;
  for (const file of prepared) {
    const local = new Uint8Array(30 + file.name.length),
      lv = new DataView(local.buffer);
    u32(lv, 0, 0x04034b50);
    u16(lv, 4, 20);
    u16(lv, 6, 0x0800);
    u16(lv, 8, 0);
    u16(lv, 10, 0);
    u16(lv, 12, 0x21);
    u32(lv, 14, file.crc);
    u32(lv, 18, file.bytes.length);
    u32(lv, 22, file.bytes.length);
    u16(lv, 26, file.name.length);
    u16(lv, 28, 0);
    local.set(file.name, 30);
    locals.push(local, file.bytes);
    const central = new Uint8Array(46 + file.name.length),
      cv = new DataView(central.buffer);
    u32(cv, 0, 0x02014b50);
    u16(cv, 4, 20);
    u16(cv, 6, 20);
    u16(cv, 8, 0x0800);
    u16(cv, 10, 0);
    u16(cv, 12, 0);
    u16(cv, 14, 0x21);
    u32(cv, 16, file.crc);
    u32(cv, 20, file.bytes.length);
    u32(cv, 24, file.bytes.length);
    u16(cv, 28, file.name.length);
    u16(cv, 30, 0);
    u16(cv, 32, 0);
    u16(cv, 34, 0);
    u16(cv, 36, 0);
    u32(cv, 38, 0);
    u32(cv, 42, offset);
    central.set(file.name, 46);
    centrals.push(central);
    offset += local.length + file.bytes.length;
    centralSize += central.length;
  }
  if (offset > 0xffffffff || centralSize > 0xffffffff)
    throw new RangeError("PNG sequence archive exceeds ZIP32 size limits.");
  const end = new Uint8Array(22),
    ev = new DataView(end.buffer);
  u32(ev, 0, 0x06054b50);
  u16(ev, 4, 0);
  u16(ev, 6, 0);
  u16(ev, 8, prepared.length);
  u16(ev, 10, prepared.length);
  u32(ev, 12, centralSize);
  u32(ev, 16, offset);
  u16(ev, 20, 0);
  return new Blob([...locals, ...centrals, end], { type: "application/zip" });
}
