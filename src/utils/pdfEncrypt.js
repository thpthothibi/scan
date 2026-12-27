/**
 * Pure-JS PDF 1.4 Standard Security Handler (V=2, R=3, RC4 128-bit)
 * Implements RFC 1321 MD5, RC4 stream cipher, and ISO 32000-1 Algorithms 2, 3, and 5
 * without any external dependencies.
 */

const PDF_PAD = new Uint8Array([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41,
  0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
  0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80,
  0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
]);

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = new Uint32Array(64);
for (let i = 0; i < 64; i++) {
  MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
}

export function md5Bytes(input) {
  const src = input instanceof Uint8Array ? input : new Uint8Array(input);
  const origLen = src.length;
  const bitLen = origLen * 8;
  const padLen = ((56 - ((origLen + 1) % 64)) + 64) % 64;
  const totalLen = origLen + 1 + padLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(src, 0);
  buf[origLen] = 0x80;

  const dv = new DataView(buf.buffer);
  dv.setUint32(totalLen - 8, bitLen >>> 0, true);
  dv.setUint32(totalLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let j = 0; j < 16; j++) {
      M[j] = dv.getUint32(offset + j * 4, true);
    }

    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F = 0;
      let g = 0;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + MD5_K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      const shift = MD5_S[i];
      B = (B + (((F << shift) | (F >>> (32 - shift))) >>> 0)) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outDv = new DataView(out.buffer);
  outDv.setUint32(0, a0, true);
  outDv.setUint32(4, b0, true);
  outDv.setUint32(8, c0, true);
  outDv.setUint32(12, d0, true);
  return out;
}

export function rc4(keyBytes, dataBytes) {
  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  const kLen = keyBytes.length;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + keyBytes[i % kLen]) & 0xff;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }

  const out = new Uint8Array(dataBytes.length);
  let x = 0;
  let y = 0;
  for (let i = 0; i < dataBytes.length; i++) {
    x = (x + 1) & 0xff;
    y = (y + S[x]) & 0xff;
    const tmp = S[x];
    S[x] = S[y];
    S[y] = tmp;
    out[i] = dataBytes[i] ^ S[(S[x] + S[y]) & 0xff];
  }
  return out;
}

function concatBytes(...arrays) {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const a of arrays) {
    out.set(a, pos);
    pos += a.length;
  }
  return out;
}

function bytesToHex(bytes) {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).toUpperCase().padStart(2, '0');
  }
  return hex;
}

function padPassword(passwordStr) {
  const enc = new TextEncoder().encode(passwordStr || '');
  const out = new Uint8Array(32);
  if (enc.length >= 32) {
    out.set(enc.slice(0, 32), 0);
  } else {
    out.set(enc, 0);
    out.set(PDF_PAD.slice(0, 32 - enc.length), enc.length);
  }
  return out;
}

function randomFileId() {
  const id = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(id);
  } else {
    for (let i = 0; i < 16; i++) id[i] = Math.floor(Math.random() * 256);
  }
  return id;
}

/**
 * Creates a PDF 1.4 Standard Security Handler encryptor (V=2, R=3, 128-bit RC4).
 */
export function createPdfEncryptor(userPassword, ownerPassword = '') {
  const fileId = randomFileId();
  // Permissions P = -4 (0xFFFFFFFC): allow print, copy, modify after unlock with password
  const P = -4;
  const pBytes = new Uint8Array(4);
  new DataView(pBytes.buffer).setInt32(0, P, true);

  const paddedUser = padPassword(userPassword);
  const paddedOwner = padPassword(ownerPassword || userPassword);

  // Algorithm 3: Compute Owner password hash O (32 bytes)
  let oKey = md5Bytes(paddedOwner);
  for (let i = 0; i < 50; i++) {
    oKey = md5Bytes(oKey);
  }
  let O = rc4(oKey, paddedUser);
  for (let i = 1; i <= 19; i++) {
    const tmpKey = new Uint8Array(oKey.length);
    for (let k = 0; k < oKey.length; k++) tmpKey[k] = oKey[k] ^ i;
    O = rc4(tmpKey, O);
  }

  // Algorithm 2: Compute File Encryption Key (16 bytes for 128-bit)
  let hash = md5Bytes(concatBytes(paddedUser, O, pBytes, fileId));
  for (let i = 0; i < 50; i++) {
    hash = md5Bytes(hash.slice(0, 16));
  }
  const fileKey = hash.slice(0, 16);

  // Algorithm 5: Compute User password hash U (32 bytes)
  const uHash = md5Bytes(concatBytes(PDF_PAD, fileId));
  let uPart = rc4(fileKey, uHash);
  for (let i = 1; i <= 19; i++) {
    const tmpKey = new Uint8Array(fileKey.length);
    for (let k = 0; k < fileKey.length; k++) tmpKey[k] = fileKey[k] ^ i;
    uPart = rc4(tmpKey, uPart);
  }
  const U = concatBytes(uPart, PDF_PAD.slice(0, 16));

  function getObjectKey(objNum, genNum = 0) {
    const ext = new Uint8Array([
      objNum & 0xff,
      (objNum >> 8) & 0xff,
      (objNum >> 16) & 0xff,
      genNum & 0xff,
      (genNum >> 8) & 0xff,
    ]);
    const digest = md5Bytes(concatBytes(fileKey, ext));
    const keyLen = Math.min(fileKey.length + 5, 16);
    return digest.slice(0, keyLen);
  }

  function encryptObjectBytes(bytes, objNum, genNum = 0) {
    const src = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    return rc4(getObjectKey(objNum, genNum), src);
  }

  function encryptHexString(str, objNum, genNum = 0) {
    // Encode with UTF-16BE BOM so PDF viewers display Vietnamese metadata strings cleanly
    const s = String(str || '');
    const raw = new Uint8Array(2 + s.length * 2);
    raw[0] = 0xfe;
    raw[1] = 0xff;
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      raw[2 + i * 2] = (code >> 8) & 0xff;
      raw[3 + i * 2] = code & 0xff;
    }
    return `<${bytesToHex(encryptObjectBytes(raw, objNum, genNum))}>`;
  }

  const hexO = bytesToHex(O);
  const hexU = bytesToHex(U);
  const fileIdHex = bytesToHex(fileId);
  const encryptDictStr = `<< /Filter /Standard /V 2 /R 3 /Length 128 /P ${P} /O <${hexO}> /U <${hexU}> >>`;

  return {
    encryptObjectBytes,
    encryptHexString,
    encryptDictStr,
    fileIdHex,
  };
}
