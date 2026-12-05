/* Safe LocalStorage wrapper: falls back to memory if storage is blocked/full. */
window.ToniaStore = (function () {
  var ok = true, mem = {};
  try { localStorage.setItem("__t", "1"); localStorage.removeItem("__t"); } catch (e) { ok = false; }
  return {
    available: ok,
    get: function (k) {
      try { var v = ok ? localStorage.getItem(k) : mem[k]; return v ? JSON.parse(v) : null; } catch (e) { return null; }
    },
    set: function (k, v) {
      var s = JSON.stringify(v);
      try { if (ok) localStorage.setItem(k, s); else mem[k] = s; return true; }
      catch (e) { mem[k] = s; return false; } // quota exceeded etc.
    },
    del: function (k) { try { if (ok) localStorage.removeItem(k); } catch (e) {} delete mem[k]; }
  };
})();
