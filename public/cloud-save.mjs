const enc = new TextEncoder();
const dec = new TextDecoder();
const MAX = 1_500_000;

const b64 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const bytes = (s) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export function newCode() {
  return b64(crypto.getRandomValues(new Uint8Array(32)));
}

function raw(code) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(code.trim())) {
    throw Error("Use the 43-character recovery code.");
  }
  const k = bytes(code.trim());
  if (k.length !== 32) throw Error("Invalid recovery code.");
  return k;
}

async function key(code) {
  return crypto.subtle.importKey("raw", raw(code), "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function locator(code) {
  return b64(new Uint8Array(await crypto.subtle.digest("SHA-256", raw(code))));
}

export async function encryptSave(save, code) {
  const plaintext = enc.encode(JSON.stringify(save));
  if (plaintext.length > MAX) throw Error("Save is too large.");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(code),
    plaintext
  );
  return { version: 1, iv: b64(iv), ciphertext: b64(new Uint8Array(encrypted)) };
}

export async function decryptSave(envelope, code) {
  if (
    envelope?.version !== 1 ||
    typeof envelope.iv !== "string" ||
    typeof envelope.ciphertext !== "string" ||
    envelope.ciphertext.length > MAX * 1.4
  ) {
    throw Error("Invalid backup.");
  }
  const result = JSON.parse(
    dec.decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes(envelope.iv) },
        await key(code),
        bytes(envelope.ciphertext)
      )
    )
  );
  if (
    !result?.profile ||
    typeof result.profile !== "object" ||
    Array.isArray(result.profile) ||
    (result.run &&
      (!result.run.board || !result.run.build || ![1, 2, 3].includes(result.run.version)))
  ) {
    throw Error("Unrecognized save format.");
  }
  return result;
}

async function url(endpoint, code) {
  const u = new URL(endpoint);
  if (
    u.protocol !== "https:" &&
    !(u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname))
  ) {
    throw Error("A secure HTTPS server is required.");
  }
  if (u.username || u.password || u.search || u.hash) throw Error("Use a clean server URL.");
  return u.href.replace(/\/$/, "") + "/save/" + (await locator(code));
}

async function request(path, opts) {
  const r = await fetch(path, { ...opts, signal: AbortSignal.timeout(15_000), cache: "no-store" });
  if (!r.ok) {
    if (r.status === 409) throw Error("Remote save changed; restore it before uploading again.");
    throw Error("Sync server returned " + r.status + ".");
  }
  return r.json();
}

export async function upload(endpoint, code, save, options = {}) {
  const path = await url(endpoint, code);
  const envelope = await encryptSave(save, code);
  let revision = 0;
  const old = await fetch(path, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (old.ok) {
    const r = await old.json();
    revision = r.revision;
    const confirmOverwrite = options.confirmOverwrite;
    const approved =
      typeof confirmOverwrite === "function"
        ? await confirmOverwrite(revision)
        : typeof globalThis.confirm === "function"
          ? globalThis.confirm("Replace cloud revision " + revision + " with this local save?")
          : false;
    if (!approved) throw Error("Upload canceled.");
  } else if (old.status !== 404) {
    throw Error("Cannot check remote revision.");
  }
  return request(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ revision, envelope }),
  });
}

export async function download(endpoint, code) {
  const result = await request(await url(endpoint, code));
  return decryptSave(result.envelope, code);
}
