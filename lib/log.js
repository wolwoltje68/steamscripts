// Simpele logger met tijdstempel. 'tag' is meestal de steamId (of null).
function log(tag, msg) {
  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`[${stamp}] ${tag ? `(${tag}) ` : ''}${msg}`);
}

module.exports = { log };
