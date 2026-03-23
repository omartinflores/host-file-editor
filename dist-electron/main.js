import { app as h, BrowserWindow as F, ipcMain as v } from "electron";
import { fileURLToPath as G } from "node:url";
import m from "node:path";
import B from "node:fs/promises";
import z from "child_process";
import x from "crypto";
import Z from "fs";
import S from "os";
import W from "path";
import D from "util";
var V = {}, n = {
  child: z,
  crypto: x,
  fs: Z,
  os: S,
  path: W,
  process,
  util: D
};
function I(A, t) {
  var e = n.process.platform;
  if (e === "darwin") return y(A, t);
  if (e === "linux") return T(A, t);
  if (e === "win32") return AA(A, t);
  t(new Error("Platform not yet supported."));
}
function c(A) {
  if (typeof A != "string") throw new Error("Expected a string.");
  return A.replace(/"/g, '\\"');
}
function M() {
  if (arguments.length < 1 || arguments.length > 3)
    throw new Error("Wrong number of arguments.");
  var A = arguments[0], t = {}, e = function() {
  };
  if (typeof A != "string")
    throw new Error("Command should be a string.");
  if (arguments.length === 2)
    if (n.util.isObject(arguments[1]))
      t = arguments[1];
    else if (n.util.isFunction(arguments[1]))
      e = arguments[1];
    else
      throw new Error("Expected options or callback.");
  else if (arguments.length === 3) {
    if (n.util.isObject(arguments[1]))
      t = arguments[1];
    else
      throw new Error("Expected options to be an object.");
    if (n.util.isFunction(arguments[2]))
      e = arguments[2];
    else
      throw new Error("Expected callback to be a function.");
  }
  if (/^sudo/i.test(A))
    return e(new Error('Command should not be prefixed with "sudo".'));
  if (typeof t.name > "u") {
    var o = n.process.title;
    if (C(o))
      t.name = o;
    else
      return e(new Error("process.title cannot be used as a valid name."));
  } else if (!C(t.name)) {
    var r = "";
    return r += "options.name must be alphanumeric only ", r += "(spaces are allowed) and <= 70 characters.", e(new Error(r));
  }
  if (typeof t.icns < "u") {
    if (typeof t.icns != "string")
      return e(new Error("options.icns must be a string if provided."));
    if (t.icns.trim().length === 0)
      return e(new Error("options.icns must not be empty if provided."));
  }
  if (typeof t.env < "u") {
    if (typeof t.env != "object")
      return e(new Error("options.env must be an object if provided."));
    if (Object.keys(t.env).length === 0)
      return e(new Error("options.env must not be empty if provided."));
    for (var u in t.env) {
      var i = t.env[u];
      if (typeof u != "string" || typeof i != "string")
        return e(
          new Error("options.env environment variables must be strings.")
        );
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(u))
        return e(
          new Error(
            "options.env has an invalid environment variable name: " + JSON.stringify(u)
          )
        );
      if (/[\r\n]/.test(i))
        return e(
          new Error(
            "options.env has an invalid environment variable value: " + JSON.stringify(i)
          )
        );
    }
  }
  var s = n.process.platform;
  if (s !== "darwin" && s !== "linux" && s !== "win32")
    return e(new Error("Platform not yet supported."));
  var a = {
    command: A,
    options: t,
    uuid: void 0,
    path: void 0
  };
  I(a, e);
}
function T(A, t) {
  Y(
    A,
    function(e, o) {
      if (e) return t(e);
      var r = [];
      r.push('cd "' + c(n.process.cwd()) + '";');
      for (var u in A.options.env) {
        var i = A.options.env[u];
        r.push("export " + u + '="' + c(i) + '";');
      }
      r.push('"' + c(o) + '"'), /kdesudo/i.test(o) ? (r.push(
        "--comment",
        '"' + A.options.name + ' wants to make changes. Enter your password to allow this."'
      ), r.push("-d"), r.push("--")) : /pkexec/i.test(o) && r.push("--disable-internal-agent");
      var s = `SUDOPROMPT
`;
      r.push(
        '/bin/bash -c "echo ' + c(s.trim()) + "; " + c(A.command) + '"'
      ), r = r.join(" "), n.child.exec(
        r,
        { encoding: "utf-8", maxBuffer: uA },
        function(a, f, p) {
          var l = f && f.slice(0, s.length) === s;
          l && (f = f.slice(s.length)), a && !l && (/No authentication agent found/.test(p) ? a.message = iA : a.message = w), t(a, f, p);
        }
      );
    }
  );
}
function Y(A, t) {
  var e = 0, o = ["/usr/bin/kdesudo", "/usr/bin/pkexec"];
  function r() {
    if (e === o.length)
      return t(new Error("Unable to find pkexec or kdesudo."));
    var u = o[e++];
    n.fs.stat(
      u,
      function(i) {
        if (i) {
          if (i.code === "ENOTDIR" || i.code === "ENOENT") return r();
          t(i);
        } else
          t(void 0, u);
      }
    );
  }
  r();
}
function y(A, t) {
  var e = n.os.tmpdir();
  if (!e) return t(new Error("os.tmpdir() not defined."));
  var o = n.process.env.USER;
  if (!o) return t(new Error("env['USER'] not defined."));
  U(
    A,
    function(r, u) {
      if (r) return t(r);
      A.uuid = u, A.path = n.path.join(
        e,
        A.uuid,
        A.options.name + ".app"
      );
      function i(s, a, f) {
        L(
          n.path.dirname(A.path),
          function(p) {
            if (s) return t(s);
            if (p) return t(p);
            t(void 0, a, f);
          }
        );
      }
      J(
        A,
        function(s, a, f) {
          if (s) return i(s, a, f);
          q(
            A,
            function(p) {
              if (p) return i(p);
              _(
                A,
                function(l, E, R) {
                  if (l) return i(l, E, R);
                  k(
                    A,
                    function(g) {
                      if (g) return i(g);
                      K(
                        A,
                        function(b, X, N) {
                          if (b) return i(b, X, N);
                          $(A, i);
                        }
                      );
                    }
                  );
                }
              );
            }
          );
        }
      );
    }
  );
}
function J(A, t) {
  var e = n.path.dirname(A.path);
  n.fs.mkdir(
    e,
    function(o) {
      if (o) return t(o);
      var r = n.path.join(e, "sudo-prompt-applet.zip");
      n.fs.writeFile(
        r,
        rA,
        "base64",
        function(u) {
          if (u) return t(u);
          var i = [];
          i.push("/usr/bin/unzip"), i.push("-o"), i.push('"' + c(r) + '"'), i.push('-d "' + c(A.path) + '"'), i = i.join(" "), n.child.exec(i, { encoding: "utf-8" }, t);
        }
      );
    }
  );
}
function k(A, t) {
  var e = n.path.join(
    A.path,
    "Contents",
    "MacOS",
    "sudo-prompt-command"
  ), o = [];
  o.push('cd "' + c(n.process.cwd()) + '"');
  for (var r in A.options.env) {
    var u = A.options.env[r];
    o.push("export " + r + '="' + c(u) + '"');
  }
  o.push(A.command), o = o.join(`
`), n.fs.writeFile(e, o, "utf-8", t);
}
function q(A, t) {
  if (!A.options.icns) return t();
  n.fs.readFile(
    A.options.icns,
    function(e, o) {
      if (e) return t(e);
      var r = n.path.join(
        A.path,
        "Contents",
        "Resources",
        "applet.icns"
      );
      n.fs.writeFile(r, o, t);
    }
  );
}
function K(A, t) {
  var e = n.path.join(A.path, "Contents", "MacOS", "applet"), o = {
    cwd: n.path.dirname(e),
    encoding: "utf-8"
  };
  n.child.exec("./" + n.path.basename(e), o, t);
}
function _(A, t) {
  var e = n.path.join(A.path, "Contents", "Info.plist"), o = c(e), r = c("CFBundleName"), u = A.options.name + " Password Prompt";
  if (/'/.test(u))
    return t(new Error("Value should not contain single quotes."));
  var i = [];
  i.push("/usr/bin/defaults"), i.push("write"), i.push('"' + o + '"'), i.push('"' + r + '"'), i.push("'" + u + "'"), i = i.join(" "), n.child.exec(i, { encoding: "utf-8" }, t);
}
function $(A, t) {
  var e = n.path.join(A.path, "Contents", "MacOS");
  n.fs.readFile(
    n.path.join(e, "code"),
    "utf-8",
    function(o, r) {
      if (o) {
        if (o.code === "ENOENT") return t(new Error(w));
        t(o);
      } else
        n.fs.readFile(
          n.path.join(e, "stdout"),
          "utf-8",
          function(u, i) {
            if (u) return t(u);
            n.fs.readFile(
              n.path.join(e, "stderr"),
              "utf-8",
              function(s, a) {
                if (s) return t(s);
                r = parseInt(r.trim(), 10), r === 0 ? t(void 0, i, a) : (s = new Error(
                  "Command failed: " + A.command + `
` + a
                ), s.code = r, t(s, i, a));
              }
            );
          }
        );
    }
  );
}
function L(A, t) {
  if (typeof A != "string" || !A.trim())
    return t(new Error("Argument path not defined."));
  var e = [];
  if (n.process.platform === "win32") {
    if (/"/.test(A))
      return t(new Error("Argument path cannot contain double-quotes."));
    e.push('rmdir /s /q "' + A + '"');
  } else
    e.push("/bin/rm"), e.push("-rf"), e.push('"' + c(n.path.normalize(A)) + '"');
  e = e.join(" "), n.child.exec(e, { encoding: "utf-8" }, t);
}
function U(A, t) {
  n.crypto.randomBytes(
    256,
    function(e, o) {
      e && (o = Date.now() + "" + Math.random());
      var r = n.crypto.createHash("SHA256");
      r.update("sudo-prompt-3"), r.update(A.options.name), r.update(A.command), r.update(o);
      var u = r.digest("hex").slice(-32);
      if (!u || typeof u != "string" || u.length !== 32)
        return t(new Error("Expected a valid UUID."));
      t(void 0, u);
    }
  );
}
function C(A) {
  return !(!/^[a-z0-9 ]+$/i.test(A) || A.trim().length === 0 || A.length > 70);
}
function AA(A, t) {
  var e = n.os.tmpdir();
  if (!e) return t(new Error("os.tmpdir() not defined."));
  U(
    A,
    function(o, r) {
      if (o) return t(o);
      if (A.uuid = r, A.path = n.path.join(e, A.uuid), /"/.test(A.path))
        return t(
          new Error("instance.path cannot contain double-quotes.")
        );
      A.pathElevate = n.path.join(A.path, "elevate.vbs"), A.pathExecute = n.path.join(A.path, "execute.bat"), A.pathCommand = n.path.join(A.path, "command.bat"), A.pathStdout = n.path.join(A.path, "stdout"), A.pathStderr = n.path.join(A.path, "stderr"), A.pathStatus = n.path.join(A.path, "status"), n.fs.mkdir(
        A.path,
        function(u) {
          if (u) return t(u);
          function i(s, a, f) {
            L(
              A.path,
              function(p) {
                if (s) return t(s);
                if (p) return t(p);
                t(void 0, a, f);
              }
            );
          }
          oA(
            A,
            function(s) {
              if (s) return i(s);
              nA(
                A,
                function(a) {
                  if (a) return i(a);
                  tA(
                    A,
                    function(f, p, l) {
                      if (f) return i(f, p, l);
                      j(
                        A,
                        function(E) {
                          if (E) return i(E);
                          eA(A, i);
                        }
                      );
                    }
                  );
                }
              );
            }
          );
        }
      );
    }
  );
}
function tA(A, t) {
  var e = [];
  e.push("powershell.exe"), e.push("Start-Process"), e.push("-FilePath"), e.push(`"'` + A.pathExecute.replace(/'/g, "`'") + `'"`), e.push("-WindowStyle hidden"), e.push("-Verb runAs"), e = e.join(" ");
  var o = n.child.exec(
    e,
    { encoding: "utf-8" },
    function(r, u, i) {
      if (r) return t(new Error(w), u, i);
      t();
    }
  );
  o.stdin.end();
}
function eA(A, t) {
  n.fs.readFile(
    A.pathStatus,
    "utf-8",
    function(e, o) {
      if (e) return t(e);
      n.fs.readFile(
        A.pathStdout,
        "utf-8",
        function(r, u) {
          if (r) return t(r);
          n.fs.readFile(
            A.pathStderr,
            "utf-8",
            function(i, s) {
              if (i) return t(i);
              o = parseInt(o.trim(), 10), o === 0 ? t(void 0, u, s) : (i = new Error(
                "Command failed: " + A.command + `\r
` + s
              ), i.code = o, t(i, u, s));
            }
          );
        }
      );
    }
  );
}
function j(A, t) {
  n.fs.stat(
    A.pathStatus,
    function(e, o) {
      e && e.code === "ENOENT" || o.size < 2 ? setTimeout(
        function() {
          n.fs.stat(
            A.pathStdout,
            function(r) {
              if (r) return t(new Error(w));
              j(A, t);
            }
          );
        },
        1e3
      ) : e ? t(e) : t();
    }
  );
}
function nA(A, t) {
  var e = n.process.cwd();
  if (/"/.test(e))
    return t(new Error("process.cwd() cannot contain double-quotes."));
  var o = [];
  o.push("@echo off"), o.push("chcp 65001>nul"), o.push('cd /d "' + e + '"');
  for (var r in A.options.env) {
    var u = A.options.env[r];
    o.push("set " + r + "=" + u.replace(/([<>\\|&^])/g, "^$1"));
  }
  o.push(A.command), o = o.join(`\r
`), n.fs.writeFile(A.pathCommand, o, "utf-8", t);
}
function oA(A, t) {
  var e = [];
  e.push("@echo off"), e.push(
    'call "' + A.pathCommand + '" > "' + A.pathStdout + '" 2> "' + A.pathStderr + '"'
  ), e.push('(echo %ERRORLEVEL%) > "' + A.pathStatus + '"'), e = e.join(`\r
`), n.fs.writeFile(A.pathExecute, e, "utf-8", t);
}
V.exec = M;
var rA = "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", w = "User did not grant permission.", iA = "No polkit authentication agent found.", uA = 134217728;
function sA(A) {
  return A.map((t) => {
    if (!t.isCustom)
      return t.comment;
    let e = "";
    t.group && (e += `[Group: ${t.group}] `), t.comment && (e += t.comment), e = e.trim();
    const o = e ? ` # ${e}` : "";
    return t.enabled ? `${t.ip} ${t.hostname}${o}` : `# [OFF] ${t.ip} ${t.hostname}${o}`;
  }).join(`
`);
}
const O = m.dirname(G(import.meta.url));
process.env.APP_ROOT = m.join(O, "..");
const Q = process.env.VITE_DEV_SERVER_URL, wA = m.join(process.env.APP_ROOT, "dist-electron"), H = m.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = Q ? m.join(process.env.APP_ROOT, "public") : H;
let d;
function P() {
  d = new F({
    icon: m.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    webPreferences: {
      preload: m.join(O, "preload.mjs")
    }
  }), d.webContents.on("did-finish-load", () => {
    d == null || d.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  }), Q ? d.loadURL(Q) : d.loadFile(m.join(H, "index.html"));
}
h.on("window-all-closed", () => {
  process.platform !== "darwin" && (h.quit(), d = null);
});
h.on("activate", () => {
  F.getAllWindows().length === 0 && P();
});
h.whenReady().then(() => {
  P(), v.handle("check-permissions", async () => {
    try {
      return await B.access("/etc/hosts", B.constants.W_OK), !0;
    } catch {
      return !1;
    }
  }), v.handle("request-sudo", async () => new Promise((A, t) => {
    const e = { name: "Hosts Editor" };
    V.exec("chmod 666 /etc/hosts", e, (r, u, i) => {
      r ? (console.error("Sudo error:", r), t(r)) : A({ stdout: u, stderr: i });
    });
  })), v.handle("read-hosts", async () => {
    try {
      return await B.readFile("/etc/hosts", "utf-8");
    } catch (A) {
      throw console.error("Error reading hosts file:", A), A;
    }
  }), v.handle("write-hosts", async (A, t) => {
    try {
      const e = sA(t);
      return await B.writeFile("/etc/hosts", e, "utf-8"), { success: !0 };
    } catch (e) {
      throw console.error("Write error:", e), e;
    }
  });
});
function aA() {
  const A = { name: "Hosts Editor" };
  V.exec("chmod 644 /etc/hosts", A, (e) => {
    e && console.error("Failed to restore permissions:", e);
  });
}
h.on("will-quit", aA);
export {
  wA as MAIN_DIST,
  H as RENDERER_DIST,
  Q as VITE_DEV_SERVER_URL
};
