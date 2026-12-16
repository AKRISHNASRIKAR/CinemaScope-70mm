// Reading the .csv files out of a .zip in the browser, so members can drop
// the file Letterboxd emails them without unzipping it first. No imports (the
// tests run it in Node). Handles stored and deflated entries, which is what
// Letterboxd and every common zip tool write; nothing leaves the device.

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;
const LOCAL_HEADER = 0x04034b50;

const inflate = async (bytes) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());

/** True when the bytes start like a zip file. */
export const isZip = (bytes) => bytes.length > 4 && new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true) === LOCAL_HEADER;

/**
 * Every .csv inside the zip as { name, text }, `name` being its path in the
 * zip (e.g. "lists/2024-ranked.csv"). Throws if the bytes aren't a zip.
 */
export async function readZipCsvs(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();

  // The end-of-directory record sits in the last 22 bytes plus any comment.
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i -= 1) {
    if (view.getUint32(i, true) === END_OF_DIRECTORY) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("This file isn't a zip.");

  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const files = [];

  for (let n = 0; n < count; n += 1) {
    if (view.getUint32(at, true) !== DIRECTORY_ENTRY) throw new Error("This zip is damaged.");
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + extraLength + commentLength;

    if (!name.toLowerCase().endsWith(".csv") || name.split("/").some((part) => part.startsWith("."))) continue;
    if (view.getUint32(local, true) !== LOCAL_HEADER) throw new Error("This zip is damaged.");
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);

    let raw;
    if (method === 0) raw = data;
    else if (method === 8) raw = await inflate(data);
    else continue; // another compression method: skip rather than fail the whole import
    files.push({ name, text: decoder.decode(raw) });
  }
  return files;
}
