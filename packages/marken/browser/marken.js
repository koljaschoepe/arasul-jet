var Rv = Object.create, rd = Object.defineProperty, Cv = Object.getOwnPropertyDescriptor, Bv = Object.getOwnPropertyNames, Yv = Object.getPrototypeOf, dd = Object.prototype.hasOwnProperty, Ht = (f, v) => () => (v || (f((v = { exports: {} }).exports, v), f = null), v.exports), qv = (f, v, _, S) => {
  if (v && typeof v == "object" || typeof v == "function")
    for (var s = Bv(v), U = 0, x = s.length, E; U < x; U++)
      E = s[U], !dd.call(f, E) && E !== _ && rd(f, E, {
        get: ((H) => v[H]).bind(null, E),
        enumerable: !(S = Cv(v, E)) || S.enumerable
      });
  return f;
}, Gv = (f, v, _) => (_ = f != null ? Rv(Yv(f)) : {}, qv(v || !f || !f.__esModule || !dd.call(f, "default") ? rd(_, "default", {
  value: f,
  enumerable: !0
}) : _, f)), Xv = /* @__PURE__ */ Ht(((f) => {
  var v = Symbol.for("react.transitional.element"), _ = Symbol.for("react.portal"), S = Symbol.for("react.fragment"), s = Symbol.for("react.strict_mode"), U = Symbol.for("react.profiler"), x = Symbol.for("react.consumer"), E = Symbol.for("react.context"), H = Symbol.for("react.forward_ref"), O = Symbol.for("react.suspense"), p = Symbol.for("react.memo"), R = Symbol.for("react.lazy"), B = Symbol.for("react.activity"), k = Symbol.iterator;
  function F(m) {
    return m === null || typeof m != "object" ? null : (m = k && m[k] || m["@@iterator"], typeof m == "function" ? m : null);
  }
  var hl = {
    isMounted: function() {
      return !1;
    },
    enqueueForceUpdate: function() {
    },
    enqueueReplaceState: function() {
    },
    enqueueSetState: function() {
    }
  }, El = Object.assign, Ul = {};
  function Nl(m, D, q) {
    this.props = m, this.context = D, this.refs = Ul, this.updater = q || hl;
  }
  Nl.prototype.isReactComponent = {}, Nl.prototype.setState = function(m, D) {
    if (typeof m != "object" && typeof m != "function" && m != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
    this.updater.enqueueSetState(this, m, D, "setState");
  }, Nl.prototype.forceUpdate = function(m) {
    this.updater.enqueueForceUpdate(this, m, "forceUpdate");
  };
  function Zl() {
  }
  Zl.prototype = Nl.prototype;
  function sl(m, D, q) {
    this.props = m, this.context = D, this.refs = Ul, this.updater = q || hl;
  }
  var P = sl.prototype = new Zl();
  P.constructor = sl, El(P, Nl.prototype), P.isPureReactComponent = !0;
  var rl = Array.isArray;
  function nl() {
  }
  var $ = {
    H: null,
    A: null,
    T: null,
    S: null
  }, xl = Object.prototype.hasOwnProperty;
  function J(m, D, q) {
    var L = q.ref;
    return {
      $$typeof: v,
      type: m,
      key: D,
      ref: L !== void 0 ? L : null,
      props: q
    };
  }
  function Hl(m, D) {
    return J(m.type, D, m.props);
  }
  function w(m) {
    return typeof m == "object" && m !== null && m.$$typeof === v;
  }
  function Tl(m) {
    var D = {
      "=": "=0",
      ":": "=2"
    };
    return "$" + m.replace(/[=:]/g, function(q) {
      return D[q];
    });
  }
  var Yl = /\/+/g;
  function Y(m, D) {
    return typeof m == "object" && m !== null && m.key != null ? Tl("" + m.key) : D.toString(36);
  }
  function M(m) {
    switch (m.status) {
      case "fulfilled":
        return m.value;
      case "rejected":
        throw m.reason;
      default:
        switch (typeof m.status == "string" ? m.then(nl, nl) : (m.status = "pending", m.then(function(D) {
          m.status === "pending" && (m.status = "fulfilled", m.value = D);
        }, function(D) {
          m.status === "pending" && (m.status = "rejected", m.reason = D);
        })), m.status) {
          case "fulfilled":
            return m.value;
          case "rejected":
            throw m.reason;
        }
    }
    throw m;
  }
  function T(m, D, q, L, tl) {
    var al = typeof m;
    (al === "undefined" || al === "boolean") && (m = null);
    var ml = !1;
    if (m === null) ml = !0;
    else switch (al) {
      case "bigint":
      case "string":
      case "number":
        ml = !0;
        break;
      case "object":
        switch (m.$$typeof) {
          case v:
          case _:
            ml = !0;
            break;
          case R:
            return ml = m._init, T(ml(m._payload), D, q, L, tl);
        }
    }
    if (ml) return tl = tl(m), ml = L === "" ? "." + Y(m, 0) : L, rl(tl) ? (q = "", ml != null && (q = ml.replace(Yl, "$&/") + "/"), T(tl, D, q, "", function(Ae) {
      return Ae;
    })) : tl != null && (w(tl) && (tl = Hl(tl, q + (tl.key == null || m && m.key === tl.key ? "" : ("" + tl.key).replace(Yl, "$&/") + "/") + ml)), D.push(tl)), 1;
    ml = 0;
    var Fl = L === "" ? "." : L + ":";
    if (rl(m)) for (var Rl = 0; Rl < m.length; Rl++) L = m[Rl], al = Fl + Y(L, Rl), ml += T(L, D, q, al, tl);
    else if (Rl = F(m), typeof Rl == "function") for (m = Rl.call(m), Rl = 0; !(L = m.next()).done; ) L = L.value, al = Fl + Y(L, Rl++), ml += T(L, D, q, al, tl);
    else if (al === "object") {
      if (typeof m.then == "function") return T(M(m), D, q, L, tl);
      throw D = String(m), Error("Objects are not valid as a React child (found: " + (D === "[object Object]" ? "object with keys {" + Object.keys(m).join(", ") + "}" : D) + "). If you meant to render a collection of children, use an array instead.");
    }
    return ml;
  }
  function C(m, D, q) {
    if (m == null) return m;
    var L = [], tl = 0;
    return T(m, L, "", "", function(al) {
      return D.call(q, al, tl++);
    }), L;
  }
  function X(m) {
    if (m._status === -1) {
      var D = m._result;
      D = D(), D.then(function(q) {
        (m._status === 0 || m._status === -1) && (m._status = 1, m._result = q);
      }, function(q) {
        (m._status === 0 || m._status === -1) && (m._status = 2, m._result = q);
      }), m._status === -1 && (m._status = 0, m._result = D);
    }
    if (m._status === 1) return m._result.default;
    throw m._result;
  }
  var ll = typeof reportError == "function" ? reportError : function(m) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var D = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof m == "object" && m !== null && typeof m.message == "string" ? String(m.message) : String(m),
        error: m
      });
      if (!window.dispatchEvent(D)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", m);
      return;
    }
    console.error(m);
  }, bl = {
    map: C,
    forEach: function(m, D, q) {
      C(m, function() {
        D.apply(this, arguments);
      }, q);
    },
    count: function(m) {
      var D = 0;
      return C(m, function() {
        D++;
      }), D;
    },
    toArray: function(m) {
      return C(m, function(D) {
        return D;
      }) || [];
    },
    only: function(m) {
      if (!w(m)) throw Error("React.Children.only expected to receive a single React element child.");
      return m;
    }
  };
  f.Activity = B, f.Children = bl, f.Component = Nl, f.Fragment = S, f.Profiler = U, f.PureComponent = sl, f.StrictMode = s, f.Suspense = O, f.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = $, f.__COMPILER_RUNTIME = {
    __proto__: null,
    c: function(m) {
      return $.H.useMemoCache(m);
    }
  }, f.cache = function(m) {
    return function() {
      return m.apply(null, arguments);
    };
  }, f.cacheSignal = function() {
    return null;
  }, f.cloneElement = function(m, D, q) {
    if (m == null) throw Error("The argument must be a React element, but you passed " + m + ".");
    var L = El({}, m.props), tl = m.key;
    if (D != null) for (al in D.key !== void 0 && (tl = "" + D.key), D) !xl.call(D, al) || al === "key" || al === "__self" || al === "__source" || al === "ref" && D.ref === void 0 || (L[al] = D[al]);
    var al = arguments.length - 2;
    if (al === 1) L.children = q;
    else if (1 < al) {
      for (var ml = Array(al), Fl = 0; Fl < al; Fl++) ml[Fl] = arguments[Fl + 2];
      L.children = ml;
    }
    return J(m.type, tl, L);
  }, f.createContext = function(m) {
    return m = {
      $$typeof: E,
      _currentValue: m,
      _currentValue2: m,
      _threadCount: 0,
      Provider: null,
      Consumer: null
    }, m.Provider = m, m.Consumer = {
      $$typeof: x,
      _context: m
    }, m;
  }, f.createElement = function(m, D, q) {
    var L, tl = {}, al = null;
    if (D != null) for (L in D.key !== void 0 && (al = "" + D.key), D) xl.call(D, L) && L !== "key" && L !== "__self" && L !== "__source" && (tl[L] = D[L]);
    var ml = arguments.length - 2;
    if (ml === 1) tl.children = q;
    else if (1 < ml) {
      for (var Fl = Array(ml), Rl = 0; Rl < ml; Rl++) Fl[Rl] = arguments[Rl + 2];
      tl.children = Fl;
    }
    if (m && m.defaultProps) for (L in ml = m.defaultProps, ml) tl[L] === void 0 && (tl[L] = ml[L]);
    return J(m, al, tl);
  }, f.createRef = function() {
    return { current: null };
  }, f.forwardRef = function(m) {
    return {
      $$typeof: H,
      render: m
    };
  }, f.isValidElement = w, f.lazy = function(m) {
    return {
      $$typeof: R,
      _payload: {
        _status: -1,
        _result: m
      },
      _init: X
    };
  }, f.memo = function(m, D) {
    return {
      $$typeof: p,
      type: m,
      compare: D === void 0 ? null : D
    };
  }, f.startTransition = function(m) {
    var D = $.T, q = {};
    $.T = q;
    try {
      var L = m(), tl = $.S;
      tl !== null && tl(q, L), typeof L == "object" && L !== null && typeof L.then == "function" && L.then(nl, ll);
    } catch (al) {
      ll(al);
    } finally {
      D !== null && q.types !== null && (D.types = q.types), $.T = D;
    }
  }, f.unstable_useCacheRefresh = function() {
    return $.H.useCacheRefresh();
  }, f.use = function(m) {
    return $.H.use(m);
  }, f.useActionState = function(m, D, q) {
    return $.H.useActionState(m, D, q);
  }, f.useCallback = function(m, D) {
    return $.H.useCallback(m, D);
  }, f.useContext = function(m) {
    return $.H.useContext(m);
  }, f.useDebugValue = function() {
  }, f.useDeferredValue = function(m, D) {
    return $.H.useDeferredValue(m, D);
  }, f.useEffect = function(m, D) {
    return $.H.useEffect(m, D);
  }, f.useEffectEvent = function(m) {
    return $.H.useEffectEvent(m);
  }, f.useId = function() {
    return $.H.useId();
  }, f.useImperativeHandle = function(m, D, q) {
    return $.H.useImperativeHandle(m, D, q);
  }, f.useInsertionEffect = function(m, D) {
    return $.H.useInsertionEffect(m, D);
  }, f.useLayoutEffect = function(m, D) {
    return $.H.useLayoutEffect(m, D);
  }, f.useMemo = function(m, D) {
    return $.H.useMemo(m, D);
  }, f.useOptimistic = function(m, D) {
    return $.H.useOptimistic(m, D);
  }, f.useReducer = function(m, D, q) {
    return $.H.useReducer(m, D, q);
  }, f.useRef = function(m) {
    return $.H.useRef(m);
  }, f.useState = function(m) {
    return $.H.useState(m);
  }, f.useSyncExternalStore = function(m, D, q) {
    return $.H.useSyncExternalStore(m, D, q);
  }, f.useTransition = function() {
    return $.H.useTransition();
  }, f.version = "19.2.8";
})), cf = /* @__PURE__ */ Ht(((f, v) => {
  v.exports = Xv();
})), Qv = /* @__PURE__ */ Ht(((f) => {
  function v(M, T) {
    var C = M.length;
    M.push(T);
    l: for (; 0 < C; ) {
      var X = C - 1 >>> 1, ll = M[X];
      if (0 < s(ll, T)) M[X] = T, M[C] = ll, C = X;
      else break l;
    }
  }
  function _(M) {
    return M.length === 0 ? null : M[0];
  }
  function S(M) {
    if (M.length === 0) return null;
    var T = M[0], C = M.pop();
    if (C !== T) {
      M[0] = C;
      l: for (var X = 0, ll = M.length, bl = ll >>> 1; X < bl; ) {
        var m = 2 * (X + 1) - 1, D = M[m], q = m + 1, L = M[q];
        if (0 > s(D, C)) q < ll && 0 > s(L, D) ? (M[X] = L, M[q] = C, X = q) : (M[X] = D, M[m] = C, X = m);
        else if (q < ll && 0 > s(L, C)) M[X] = L, M[q] = C, X = q;
        else break l;
      }
    }
    return T;
  }
  function s(M, T) {
    var C = M.sortIndex - T.sortIndex;
    return C !== 0 ? C : M.id - T.id;
  }
  if (f.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
    var U = performance;
    f.unstable_now = function() {
      return U.now();
    };
  } else {
    var x = Date, E = x.now();
    f.unstable_now = function() {
      return x.now() - E;
    };
  }
  var H = [], O = [], p = 1, R = null, B = 3, k = !1, F = !1, hl = !1, El = !1, Ul = typeof setTimeout == "function" ? setTimeout : null, Nl = typeof clearTimeout == "function" ? clearTimeout : null, Zl = typeof setImmediate < "u" ? setImmediate : null;
  function sl(M) {
    for (var T = _(O); T !== null; ) {
      if (T.callback === null) S(O);
      else if (T.startTime <= M) S(O), T.sortIndex = T.expirationTime, v(H, T);
      else break;
      T = _(O);
    }
  }
  function P(M) {
    if (hl = !1, sl(M), !F) if (_(H) !== null) F = !0, rl || (rl = !0, w());
    else {
      var T = _(O);
      T !== null && Y(P, T.startTime - M);
    }
  }
  var rl = !1, nl = -1, $ = 5, xl = -1;
  function J() {
    return El ? !0 : !(f.unstable_now() - xl < $);
  }
  function Hl() {
    if (El = !1, rl) {
      var M = f.unstable_now();
      xl = M;
      var T = !0;
      try {
        l: {
          F = !1, hl && (hl = !1, Nl(nl), nl = -1), k = !0;
          var C = B;
          try {
            t: {
              for (sl(M), R = _(H); R !== null && !(R.expirationTime > M && J()); ) {
                var X = R.callback;
                if (typeof X == "function") {
                  R.callback = null, B = R.priorityLevel;
                  var ll = X(R.expirationTime <= M);
                  if (M = f.unstable_now(), typeof ll == "function") {
                    R.callback = ll, sl(M), T = !0;
                    break t;
                  }
                  R === _(H) && S(H), sl(M);
                } else S(H);
                R = _(H);
              }
              if (R !== null) T = !0;
              else {
                var bl = _(O);
                bl !== null && Y(P, bl.startTime - M), T = !1;
              }
            }
            break l;
          } finally {
            R = null, B = C, k = !1;
          }
          T = void 0;
        }
      } finally {
        T ? w() : rl = !1;
      }
    }
  }
  var w;
  if (typeof Zl == "function") w = function() {
    Zl(Hl);
  };
  else if (typeof MessageChannel < "u") {
    var Tl = new MessageChannel(), Yl = Tl.port2;
    Tl.port1.onmessage = Hl, w = function() {
      Yl.postMessage(null);
    };
  } else w = function() {
    Ul(Hl, 0);
  };
  function Y(M, T) {
    nl = Ul(function() {
      M(f.unstable_now());
    }, T);
  }
  f.unstable_IdlePriority = 5, f.unstable_ImmediatePriority = 1, f.unstable_LowPriority = 4, f.unstable_NormalPriority = 3, f.unstable_Profiling = null, f.unstable_UserBlockingPriority = 2, f.unstable_cancelCallback = function(M) {
    M.callback = null;
  }, f.unstable_forceFrameRate = function(M) {
    0 > M || 125 < M ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : $ = 0 < M ? Math.floor(1e3 / M) : 5;
  }, f.unstable_getCurrentPriorityLevel = function() {
    return B;
  }, f.unstable_next = function(M) {
    switch (B) {
      case 1:
      case 2:
      case 3:
        var T = 3;
        break;
      default:
        T = B;
    }
    var C = B;
    B = T;
    try {
      return M();
    } finally {
      B = C;
    }
  }, f.unstable_requestPaint = function() {
    El = !0;
  }, f.unstable_runWithPriority = function(M, T) {
    switch (M) {
      case 1:
      case 2:
      case 3:
      case 4:
      case 5:
        break;
      default:
        M = 3;
    }
    var C = B;
    B = M;
    try {
      return T();
    } finally {
      B = C;
    }
  }, f.unstable_scheduleCallback = function(M, T, C) {
    var X = f.unstable_now();
    switch (typeof C == "object" && C !== null ? (C = C.delay, C = typeof C == "number" && 0 < C ? X + C : X) : C = X, M) {
      case 1:
        var ll = -1;
        break;
      case 2:
        ll = 250;
        break;
      case 5:
        ll = 1073741823;
        break;
      case 4:
        ll = 1e4;
        break;
      default:
        ll = 5e3;
    }
    return ll = C + ll, M = {
      id: p++,
      callback: T,
      priorityLevel: M,
      startTime: C,
      expirationTime: ll,
      sortIndex: -1
    }, C > X ? (M.sortIndex = C, v(O, M), _(H) === null && M === _(O) && (hl ? (Nl(nl), nl = -1) : hl = !0, Y(P, C - X))) : (M.sortIndex = ll, v(H, M), F || k || (F = !0, rl || (rl = !0, w()))), M;
  }, f.unstable_shouldYield = J, f.unstable_wrapCallback = function(M) {
    var T = B;
    return function() {
      var C = B;
      B = T;
      try {
        return M.apply(this, arguments);
      } finally {
        B = C;
      }
    };
  };
})), Zv = /* @__PURE__ */ Ht(((f, v) => {
  v.exports = Qv();
})), Lv = /* @__PURE__ */ Ht(((f) => {
  var v = cf();
  function _(O) {
    var p = "https://react.dev/errors/" + O;
    if (1 < arguments.length) {
      p += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var R = 2; R < arguments.length; R++) p += "&args[]=" + encodeURIComponent(arguments[R]);
    }
    return "Minified React error #" + O + "; visit " + p + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function S() {
  }
  var s = {
    d: {
      f: S,
      r: function() {
        throw Error(_(522));
      },
      D: S,
      C: S,
      L: S,
      m: S,
      X: S,
      S,
      M: S
    },
    p: 0,
    findDOMNode: null
  }, U = Symbol.for("react.portal");
  function x(O, p, R) {
    var B = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return {
      $$typeof: U,
      key: B == null ? null : "" + B,
      children: O,
      containerInfo: p,
      implementation: R
    };
  }
  var E = v.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function H(O, p) {
    if (O === "font") return "";
    if (typeof p == "string") return p === "use-credentials" ? p : "";
  }
  f.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = s, f.createPortal = function(O, p) {
    var R = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!p || p.nodeType !== 1 && p.nodeType !== 9 && p.nodeType !== 11) throw Error(_(299));
    return x(O, p, null, R);
  }, f.flushSync = function(O) {
    var p = E.T, R = s.p;
    try {
      if (E.T = null, s.p = 2, O) return O();
    } finally {
      E.T = p, s.p = R, s.d.f();
    }
  }, f.preconnect = function(O, p) {
    typeof O == "string" && (p ? (p = p.crossOrigin, p = typeof p == "string" ? p === "use-credentials" ? p : "" : void 0) : p = null, s.d.C(O, p));
  }, f.prefetchDNS = function(O) {
    typeof O == "string" && s.d.D(O);
  }, f.preinit = function(O, p) {
    if (typeof O == "string" && p && typeof p.as == "string") {
      var R = p.as, B = H(R, p.crossOrigin), k = typeof p.integrity == "string" ? p.integrity : void 0, F = typeof p.fetchPriority == "string" ? p.fetchPriority : void 0;
      R === "style" ? s.d.S(O, typeof p.precedence == "string" ? p.precedence : void 0, {
        crossOrigin: B,
        integrity: k,
        fetchPriority: F
      }) : R === "script" && s.d.X(O, {
        crossOrigin: B,
        integrity: k,
        fetchPriority: F,
        nonce: typeof p.nonce == "string" ? p.nonce : void 0
      });
    }
  }, f.preinitModule = function(O, p) {
    if (typeof O == "string") if (typeof p == "object" && p !== null) {
      if (p.as == null || p.as === "script") {
        var R = H(p.as, p.crossOrigin);
        s.d.M(O, {
          crossOrigin: R,
          integrity: typeof p.integrity == "string" ? p.integrity : void 0,
          nonce: typeof p.nonce == "string" ? p.nonce : void 0
        });
      }
    } else p ?? s.d.M(O);
  }, f.preload = function(O, p) {
    if (typeof O == "string" && typeof p == "object" && p !== null && typeof p.as == "string") {
      var R = p.as, B = H(R, p.crossOrigin);
      s.d.L(O, R, {
        crossOrigin: B,
        integrity: typeof p.integrity == "string" ? p.integrity : void 0,
        nonce: typeof p.nonce == "string" ? p.nonce : void 0,
        type: typeof p.type == "string" ? p.type : void 0,
        fetchPriority: typeof p.fetchPriority == "string" ? p.fetchPriority : void 0,
        referrerPolicy: typeof p.referrerPolicy == "string" ? p.referrerPolicy : void 0,
        imageSrcSet: typeof p.imageSrcSet == "string" ? p.imageSrcSet : void 0,
        imageSizes: typeof p.imageSizes == "string" ? p.imageSizes : void 0,
        media: typeof p.media == "string" ? p.media : void 0
      });
    }
  }, f.preloadModule = function(O, p) {
    if (typeof O == "string") if (p) {
      var R = H(p.as, p.crossOrigin);
      s.d.m(O, {
        as: typeof p.as == "string" && p.as !== "script" ? p.as : void 0,
        crossOrigin: R,
        integrity: typeof p.integrity == "string" ? p.integrity : void 0
      });
    } else s.d.m(O);
  }, f.requestFormReset = function(O) {
    s.d.r(O);
  }, f.unstable_batchedUpdates = function(O, p) {
    return O(p);
  }, f.useFormState = function(O, p, R) {
    return E.H.useFormState(O, p, R);
  }, f.useFormStatus = function() {
    return E.H.useHostTransitionStatus();
  }, f.version = "19.2.8";
})), Vv = /* @__PURE__ */ Ht(((f, v) => {
  function _() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(_);
      } catch (S) {
        console.error(S);
      }
  }
  _(), v.exports = Lv();
})), Kv = /* @__PURE__ */ Ht(((f) => {
  var v = Zv(), _ = cf(), S = Vv();
  function s(l) {
    var t = "https://react.dev/errors/" + l;
    if (1 < arguments.length) {
      t += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var a = 2; a < arguments.length; a++) t += "&args[]=" + encodeURIComponent(arguments[a]);
    }
    return "Minified React error #" + l + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
  }
  function U(l) {
    return !(!l || l.nodeType !== 1 && l.nodeType !== 9 && l.nodeType !== 11);
  }
  function x(l) {
    var t = l, a = l;
    if (l.alternate) for (; t.return; ) t = t.return;
    else {
      l = t;
      do
        t = l, (t.flags & 4098) !== 0 && (a = t.return), l = t.return;
      while (l);
    }
    return t.tag === 3 ? a : null;
  }
  function E(l) {
    if (l.tag === 13) {
      var t = l.memoizedState;
      if (t === null && (l = l.alternate, l !== null && (t = l.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function H(l) {
    if (l.tag === 31) {
      var t = l.memoizedState;
      if (t === null && (l = l.alternate, l !== null && (t = l.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function O(l) {
    if (x(l) !== l) throw Error(s(188));
  }
  function p(l) {
    var t = l.alternate;
    if (!t) {
      if (t = x(l), t === null) throw Error(s(188));
      return t !== l ? null : l;
    }
    for (var a = l, e = t; ; ) {
      var u = a.return;
      if (u === null) break;
      var n = u.alternate;
      if (n === null) {
        if (e = u.return, e !== null) {
          a = e;
          continue;
        }
        break;
      }
      if (u.child === n.child) {
        for (n = u.child; n; ) {
          if (n === a) return O(u), l;
          if (n === e) return O(u), t;
          n = n.sibling;
        }
        throw Error(s(188));
      }
      if (a.return !== e.return) a = u, e = n;
      else {
        for (var i = !1, c = u.child; c; ) {
          if (c === a) {
            i = !0, a = u, e = n;
            break;
          }
          if (c === e) {
            i = !0, e = u, a = n;
            break;
          }
          c = c.sibling;
        }
        if (!i) {
          for (c = n.child; c; ) {
            if (c === a) {
              i = !0, a = n, e = u;
              break;
            }
            if (c === e) {
              i = !0, e = n, a = u;
              break;
            }
            c = c.sibling;
          }
          if (!i) throw Error(s(189));
        }
      }
      if (a.alternate !== e) throw Error(s(190));
    }
    if (a.tag !== 3) throw Error(s(188));
    return a.stateNode.current === a ? l : t;
  }
  function R(l) {
    var t = l.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) return l;
    for (l = l.child; l !== null; ) {
      if (t = R(l), t !== null) return t;
      l = l.sibling;
    }
    return null;
  }
  var B = Object.assign, k = Symbol.for("react.element"), F = Symbol.for("react.transitional.element"), hl = Symbol.for("react.portal"), El = Symbol.for("react.fragment"), Ul = Symbol.for("react.strict_mode"), Nl = Symbol.for("react.profiler"), Zl = Symbol.for("react.consumer"), sl = Symbol.for("react.context"), P = Symbol.for("react.forward_ref"), rl = Symbol.for("react.suspense"), nl = Symbol.for("react.suspense_list"), $ = Symbol.for("react.memo"), xl = Symbol.for("react.lazy"), J = Symbol.for("react.activity"), Hl = Symbol.for("react.memo_cache_sentinel"), w = Symbol.iterator;
  function Tl(l) {
    return l === null || typeof l != "object" ? null : (l = w && l[w] || l["@@iterator"], typeof l == "function" ? l : null);
  }
  var Yl = Symbol.for("react.client.reference");
  function Y(l) {
    if (l == null) return null;
    if (typeof l == "function") return l.$$typeof === Yl ? null : l.displayName || l.name || null;
    if (typeof l == "string") return l;
    switch (l) {
      case El:
        return "Fragment";
      case Nl:
        return "Profiler";
      case Ul:
        return "StrictMode";
      case rl:
        return "Suspense";
      case nl:
        return "SuspenseList";
      case J:
        return "Activity";
    }
    if (typeof l == "object") switch (l.$$typeof) {
      case hl:
        return "Portal";
      case sl:
        return l.displayName || "Context";
      case Zl:
        return (l._context.displayName || "Context") + ".Consumer";
      case P:
        var t = l.render;
        return l = l.displayName, l || (l = t.displayName || t.name || "", l = l !== "" ? "ForwardRef(" + l + ")" : "ForwardRef"), l;
      case $:
        return t = l.displayName || null, t !== null ? t : Y(l.type) || "Memo";
      case xl:
        t = l._payload, l = l._init;
        try {
          return Y(l(t));
        } catch {
        }
    }
    return null;
  }
  var M = Array.isArray, T = _.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, C = S.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, X = {
    pending: !1,
    data: null,
    method: null,
    action: null
  }, ll = [], bl = -1;
  function m(l) {
    return { current: l };
  }
  function D(l) {
    0 > bl || (l.current = ll[bl], ll[bl] = null, bl--);
  }
  function q(l, t) {
    bl++, ll[bl] = l.current, l.current = t;
  }
  var L = m(null), tl = m(null), al = m(null), ml = m(null);
  function Fl(l, t) {
    switch (q(al, t), q(tl, l), q(L, null), t.nodeType) {
      case 9:
      case 11:
        l = (l = t.documentElement) && (l = l.namespaceURI) ? xr(l) : 0;
        break;
      default:
        if (l = t.tagName, t = t.namespaceURI) t = xr(t), l = Hr(t, l);
        else switch (l) {
          case "svg":
            l = 1;
            break;
          case "math":
            l = 2;
            break;
          default:
            l = 0;
        }
    }
    D(L), q(L, l);
  }
  function Rl() {
    D(L), D(tl), D(al);
  }
  function Ae(l) {
    l.memoizedState !== null && q(ml, l);
    var t = L.current, a = Hr(t, l.type);
    t !== a && (q(tl, l), q(L, a));
  }
  function zu(l) {
    tl.current === l && (D(L), D(tl)), ml.current === l && (D(ml), hu._currentValue = X);
  }
  var Zn, sf;
  function pa(l) {
    if (Zn === void 0) try {
      throw Error();
    } catch (a) {
      var t = a.stack.trim().match(/\n( *(at )?)/);
      Zn = t && t[1] || "", sf = -1 < a.stack.indexOf(`
    at`) ? " (<anonymous>)" : -1 < a.stack.indexOf("@") ? "@unknown:0:0" : "";
    }
    return `
` + Zn + l + sf;
  }
  var Ln = !1;
  function Vn(l, t) {
    if (!l || Ln) return "";
    Ln = !0;
    var a = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var e = { DetermineComponentFrameRoot: function() {
        try {
          if (t) {
            var j = function() {
              throw Error();
            };
            if (Object.defineProperty(j.prototype, "props", { set: function() {
              throw Error();
            } }), typeof Reflect == "object" && Reflect.construct) {
              try {
                Reflect.construct(j, []);
              } catch (z) {
                var b = z;
              }
              Reflect.construct(l, [], j);
            } else {
              try {
                j.call();
              } catch (z) {
                b = z;
              }
              l.call(j.prototype);
            }
          } else {
            try {
              throw Error();
            } catch (z) {
              b = z;
            }
            (j = l()) && typeof j.catch == "function" && j.catch(function() {
            });
          }
        } catch (z) {
          if (z && b && typeof z.stack == "string") return [z.stack, b.stack];
        }
        return [null, null];
      } };
      e.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
      var u = Object.getOwnPropertyDescriptor(e.DetermineComponentFrameRoot, "name");
      u && u.configurable && Object.defineProperty(e.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
      var n = e.DetermineComponentFrameRoot(), i = n[0], c = n[1];
      if (i && c) {
        var r = i.split(`
`), g = c.split(`
`);
        for (u = e = 0; e < r.length && !r[e].includes("DetermineComponentFrameRoot"); ) e++;
        for (; u < g.length && !g[u].includes("DetermineComponentFrameRoot"); ) u++;
        if (e === r.length || u === g.length) for (e = r.length - 1, u = g.length - 1; 1 <= e && 0 <= u && r[e] !== g[u]; ) u--;
        for (; 1 <= e && 0 <= u; e--, u--) if (r[e] !== g[u]) {
          if (e !== 1 || u !== 1) do
            if (e--, u--, 0 > u || r[e] !== g[u]) {
              var A = `
` + r[e].replace(" at new ", " at ");
              return l.displayName && A.includes("<anonymous>") && (A = A.replace("<anonymous>", l.displayName)), A;
            }
          while (1 <= e && 0 <= u);
          break;
        }
      }
    } finally {
      Ln = !1, Error.prepareStackTrace = a;
    }
    return (a = l ? l.displayName || l.name : "") ? pa(a) : "";
  }
  function gd(l, t) {
    switch (l.tag) {
      case 26:
      case 27:
      case 5:
        return pa(l.type);
      case 16:
        return pa("Lazy");
      case 13:
        return l.child !== t && t !== null ? pa("Suspense Fallback") : pa("Suspense");
      case 19:
        return pa("SuspenseList");
      case 0:
      case 15:
        return Vn(l.type, !1);
      case 11:
        return Vn(l.type.render, !1);
      case 1:
        return Vn(l.type, !0);
      case 31:
        return pa("Activity");
      default:
        return "";
    }
  }
  function rf(l) {
    try {
      var t = "", a = null;
      do
        t += gd(l, a), a = l, l = l.return;
      while (l);
      return t;
    } catch (e) {
      return `
Error generating stack: ` + e.message + `
` + e.stack;
    }
  }
  var Kn = Object.prototype.hasOwnProperty, Jn = v.unstable_scheduleCallback, wn = v.unstable_cancelCallback, bd = v.unstable_shouldYield, Sd = v.unstable_requestPaint, it = v.unstable_now, _d = v.unstable_getCurrentPriorityLevel, df = v.unstable_ImmediatePriority, of = v.unstable_UserBlockingPriority, pu = v.unstable_NormalPriority, zd = v.unstable_LowPriority, vf = v.unstable_IdlePriority, pd = v.log, Ed = v.unstable_setDisableYieldValue, Ne = null, ct = null;
  function Pt(l) {
    if (typeof pd == "function" && Ed(l), ct && typeof ct.setStrictMode == "function") try {
      ct.setStrictMode(Ne, l);
    } catch {
    }
  }
  var ft = Math.clz32 ? Math.clz32 : Ad, Td = Math.log, Md = Math.LN2;
  function Ad(l) {
    return l >>>= 0, l === 0 ? 32 : 31 - (Td(l) / Md | 0) | 0;
  }
  var Eu = 256, Tu = 262144, Mu = 4194304;
  function Ea(l) {
    var t = l & 42;
    if (t !== 0) return t;
    switch (l & -l) {
      case 1:
        return 1;
      case 2:
        return 2;
      case 4:
        return 4;
      case 8:
        return 8;
      case 16:
        return 16;
      case 32:
        return 32;
      case 64:
        return 64;
      case 128:
        return 128;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
        return l & 261888;
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return l & 3932160;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return l & 62914560;
      case 67108864:
        return 67108864;
      case 134217728:
        return 134217728;
      case 268435456:
        return 268435456;
      case 536870912:
        return 536870912;
      case 1073741824:
        return 0;
      default:
        return l;
    }
  }
  function Au(l, t, a) {
    var e = l.pendingLanes;
    if (e === 0) return 0;
    var u = 0, n = l.suspendedLanes, i = l.pingedLanes;
    l = l.warmLanes;
    var c = e & 134217727;
    return c !== 0 ? (e = c & ~n, e !== 0 ? u = Ea(e) : (i &= c, i !== 0 ? u = Ea(i) : a || (a = c & ~l, a !== 0 && (u = Ea(a))))) : (c = e & ~n, c !== 0 ? u = Ea(c) : i !== 0 ? u = Ea(i) : a || (a = e & ~l, a !== 0 && (u = Ea(a)))), u === 0 ? 0 : t !== 0 && t !== u && (t & n) === 0 && (n = u & -u, a = t & -t, n >= a || n === 32 && (a & 4194048) !== 0) ? t : u;
  }
  function je(l, t) {
    return (l.pendingLanes & ~(l.suspendedLanes & ~l.pingedLanes) & t) === 0;
  }
  function Nd(l, t) {
    switch (l) {
      case 1:
      case 2:
      case 4:
      case 8:
      case 64:
        return t + 250;
      case 16:
      case 32:
      case 128:
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
        return t + 5e3;
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        return -1;
      case 67108864:
      case 134217728:
      case 268435456:
      case 536870912:
      case 1073741824:
        return -1;
      default:
        return -1;
    }
  }
  function mf() {
    var l = Mu;
    return Mu <<= 1, (Mu & 62914560) === 0 && (Mu = 4194304), l;
  }
  function kn(l) {
    for (var t = [], a = 0; 31 > a; a++) t.push(l);
    return t;
  }
  function Nu(l, t) {
    l.pendingLanes |= t, t !== 268435456 && (l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0);
  }
  function jd(l, t, a, e, u, n) {
    var i = l.pendingLanes;
    l.pendingLanes = a, l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0, l.expiredLanes &= a, l.entangledLanes &= a, l.errorRecoveryDisabledLanes &= a, l.shellSuspendCounter = 0;
    var c = l.entanglements, r = l.expirationTimes, g = l.hiddenUpdates;
    for (a = i & ~a; 0 < a; ) {
      var A = 31 - ft(a), j = 1 << A;
      c[A] = 0, r[A] = -1;
      var b = g[A];
      if (b !== null) for (g[A] = null, A = 0; A < b.length; A++) {
        var z = b[A];
        z !== null && (z.lane &= -536870913);
      }
      a &= ~j;
    }
    e !== 0 && hf(l, e, 0), n !== 0 && u === 0 && l.tag !== 0 && (l.suspendedLanes |= n & ~(i & ~t));
  }
  function hf(l, t, a) {
    l.pendingLanes |= t, l.suspendedLanes &= ~t;
    var e = 31 - ft(t);
    l.entangledLanes |= t, l.entanglements[e] = l.entanglements[e] | 1073741824 | a & 261930;
  }
  function yf(l, t) {
    var a = l.entangledLanes |= t;
    for (l = l.entanglements; a; ) {
      var e = 31 - ft(a), u = 1 << e;
      u & t | l[e] & t && (l[e] |= t), a &= ~u;
    }
  }
  function gf(l, t) {
    var a = t & -t;
    return a = (a & 42) !== 0 ? 1 : bf(a), (a & (l.suspendedLanes | t)) !== 0 ? 0 : a;
  }
  function bf(l) {
    switch (l) {
      case 2:
        l = 1;
        break;
      case 8:
        l = 4;
        break;
      case 32:
        l = 16;
        break;
      case 256:
      case 512:
      case 1024:
      case 2048:
      case 4096:
      case 8192:
      case 16384:
      case 32768:
      case 65536:
      case 131072:
      case 262144:
      case 524288:
      case 1048576:
      case 2097152:
      case 4194304:
      case 8388608:
      case 16777216:
      case 33554432:
        l = 128;
        break;
      case 268435456:
        l = 134217728;
        break;
      default:
        l = 0;
    }
    return l;
  }
  function $n(l) {
    return l &= -l, 2 < l ? 8 < l ? (l & 134217727) !== 0 ? 32 : 268435456 : 8 : 2;
  }
  function Sf() {
    var l = C.p;
    return l !== 0 ? l : (l = window.event, l === void 0 ? 32 : ld(l.type));
  }
  function _f(l, t) {
    var a = C.p;
    try {
      return C.p = l, t();
    } finally {
      C.p = a;
    }
  }
  var la = Math.random().toString(36).slice(2), Jl = "__reactFiber$" + la, Pl = "__reactProps$" + la, Oe = "__reactContainer$" + la, Wn = "__reactEvents$" + la, Od = "__reactListeners$" + la, Dd = "__reactHandles$" + la, zf = "__reactResources$" + la, De = "__reactMarker$" + la;
  function Fn(l) {
    delete l[Jl], delete l[Pl], delete l[Wn], delete l[Od], delete l[Dd];
  }
  function La(l) {
    var t = l[Jl];
    if (t) return t;
    for (var a = l.parentNode; a; ) {
      if (t = a[Oe] || a[Jl]) {
        if (a = t.alternate, t.child !== null || a !== null && a.child !== null) for (l = Xr(l); l !== null; ) {
          if (a = l[Jl]) return a;
          l = Xr(l);
        }
        return t;
      }
      l = a, a = l.parentNode;
    }
    return null;
  }
  function Va(l) {
    if (l = l[Jl] || l[Oe]) {
      var t = l.tag;
      if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return l;
    }
    return null;
  }
  function Ue(l) {
    var t = l.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) return l.stateNode;
    throw Error(s(33));
  }
  function Ka(l) {
    var t = l[zf];
    return t || (t = l[zf] = {
      hoistableStyles: /* @__PURE__ */ new Map(),
      hoistableScripts: /* @__PURE__ */ new Map()
    }), t;
  }
  function Vl(l) {
    l[De] = !0;
  }
  var pf = /* @__PURE__ */ new Set(), Ef = {};
  function Ta(l, t) {
    Ja(l, t), Ja(l + "Capture", t);
  }
  function Ja(l, t) {
    for (Ef[l] = t, l = 0; l < t.length; l++) pf.add(t[l]);
  }
  var Ud = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Tf = {}, Mf = {};
  function xd(l) {
    return Kn.call(Mf, l) ? !0 : Kn.call(Tf, l) ? !1 : Ud.test(l) ? Mf[l] = !0 : (Tf[l] = !0, !1);
  }
  function ju(l, t, a) {
    if (xd(t)) if (a === null) l.removeAttribute(t);
    else {
      switch (typeof a) {
        case "undefined":
        case "function":
        case "symbol":
          l.removeAttribute(t);
          return;
        case "boolean":
          var e = t.toLowerCase().slice(0, 5);
          if (e !== "data-" && e !== "aria-") {
            l.removeAttribute(t);
            return;
          }
      }
      l.setAttribute(t, "" + a);
    }
  }
  function Ou(l, t, a) {
    if (a === null) l.removeAttribute(t);
    else {
      switch (typeof a) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          l.removeAttribute(t);
          return;
      }
      l.setAttribute(t, "" + a);
    }
  }
  function Rt(l, t, a, e) {
    if (e === null) l.removeAttribute(a);
    else {
      switch (typeof e) {
        case "undefined":
        case "function":
        case "symbol":
        case "boolean":
          l.removeAttribute(a);
          return;
      }
      l.setAttributeNS(t, a, "" + e);
    }
  }
  function ht(l) {
    switch (typeof l) {
      case "bigint":
      case "boolean":
      case "number":
      case "string":
      case "undefined":
        return l;
      case "object":
        return l;
      default:
        return "";
    }
  }
  function Af(l) {
    var t = l.type;
    return (l = l.nodeName) && l.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
  }
  function Hd(l, t, a) {
    var e = Object.getOwnPropertyDescriptor(l.constructor.prototype, t);
    if (!l.hasOwnProperty(t) && typeof e < "u" && typeof e.get == "function" && typeof e.set == "function") {
      var u = e.get, n = e.set;
      return Object.defineProperty(l, t, {
        configurable: !0,
        get: function() {
          return u.call(this);
        },
        set: function(i) {
          a = "" + i, n.call(this, i);
        }
      }), Object.defineProperty(l, t, { enumerable: e.enumerable }), {
        getValue: function() {
          return a;
        },
        setValue: function(i) {
          a = "" + i;
        },
        stopTracking: function() {
          l._valueTracker = null, delete l[t];
        }
      };
    }
  }
  function In(l) {
    if (!l._valueTracker) {
      var t = Af(l) ? "checked" : "value";
      l._valueTracker = Hd(l, t, "" + l[t]);
    }
  }
  function Nf(l) {
    if (!l) return !1;
    var t = l._valueTracker;
    if (!t) return !0;
    var a = t.getValue(), e = "";
    return l && (e = Af(l) ? l.checked ? "true" : "false" : l.value), l = e, l !== a ? (t.setValue(l), !0) : !1;
  }
  function Du(l) {
    if (l = l || (typeof document < "u" ? document : void 0), typeof l > "u") return null;
    try {
      return l.activeElement || l.body;
    } catch {
      return l.body;
    }
  }
  var Rd = /[\n"\\]/g;
  function yt(l) {
    return l.replace(Rd, function(t) {
      return "\\" + t.charCodeAt(0).toString(16) + " ";
    });
  }
  function Pn(l, t, a, e, u, n, i, c) {
    l.name = "", i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" ? l.type = i : l.removeAttribute("type"), t != null ? i === "number" ? (t === 0 && l.value === "" || l.value != t) && (l.value = "" + ht(t)) : l.value !== "" + ht(t) && (l.value = "" + ht(t)) : i !== "submit" && i !== "reset" || l.removeAttribute("value"), t != null ? li(l, i, ht(t)) : a != null ? li(l, i, ht(a)) : e != null && l.removeAttribute("value"), u == null && n != null && (l.defaultChecked = !!n), u != null && (l.checked = u && typeof u != "function" && typeof u != "symbol"), c != null && typeof c != "function" && typeof c != "symbol" && typeof c != "boolean" ? l.name = "" + ht(c) : l.removeAttribute("name");
  }
  function jf(l, t, a, e, u, n, i, c) {
    if (n != null && typeof n != "function" && typeof n != "symbol" && typeof n != "boolean" && (l.type = n), t != null || a != null) {
      if (!(n !== "submit" && n !== "reset" || t != null)) {
        In(l);
        return;
      }
      a = a != null ? "" + ht(a) : "", t = t != null ? "" + ht(t) : a, c || t === l.value || (l.value = t), l.defaultValue = t;
    }
    e = e ?? u, e = typeof e != "function" && typeof e != "symbol" && !!e, l.checked = c ? l.checked : !!e, l.defaultChecked = !!e, i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" && (l.name = i), In(l);
  }
  function li(l, t, a) {
    t === "number" && Du(l.ownerDocument) === l || l.defaultValue === "" + a || (l.defaultValue = "" + a);
  }
  function wa(l, t, a, e) {
    if (l = l.options, t) {
      t = {};
      for (var u = 0; u < a.length; u++) t["$" + a[u]] = !0;
      for (a = 0; a < l.length; a++) u = t.hasOwnProperty("$" + l[a].value), l[a].selected !== u && (l[a].selected = u), u && e && (l[a].defaultSelected = !0);
    } else {
      for (a = "" + ht(a), t = null, u = 0; u < l.length; u++) {
        if (l[u].value === a) {
          l[u].selected = !0, e && (l[u].defaultSelected = !0);
          return;
        }
        t !== null || l[u].disabled || (t = l[u]);
      }
      t !== null && (t.selected = !0);
    }
  }
  function Of(l, t, a) {
    if (t != null && (t = "" + ht(t), t !== l.value && (l.value = t), a == null)) {
      l.defaultValue !== t && (l.defaultValue = t);
      return;
    }
    l.defaultValue = a != null ? "" + ht(a) : "";
  }
  function Df(l, t, a, e) {
    if (t == null) {
      if (e != null) {
        if (a != null) throw Error(s(92));
        if (M(e)) {
          if (1 < e.length) throw Error(s(93));
          e = e[0];
        }
        a = e;
      }
      a ??= "", t = a;
    }
    a = ht(t), l.defaultValue = a, e = l.textContent, e === a && e !== "" && e !== null && (l.value = e), In(l);
  }
  function ka(l, t) {
    if (t) {
      var a = l.firstChild;
      if (a && a === l.lastChild && a.nodeType === 3) {
        a.nodeValue = t;
        return;
      }
    }
    l.textContent = t;
  }
  var Cd = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
  function Uf(l, t, a) {
    var e = t.indexOf("--") === 0;
    a == null || typeof a == "boolean" || a === "" ? e ? l.setProperty(t, "") : t === "float" ? l.cssFloat = "" : l[t] = "" : e ? l.setProperty(t, a) : typeof a != "number" || a === 0 || Cd.has(t) ? t === "float" ? l.cssFloat = a : l[t] = ("" + a).trim() : l[t] = a + "px";
  }
  function xf(l, t, a) {
    if (t != null && typeof t != "object") throw Error(s(62));
    if (l = l.style, a != null) {
      for (var e in a) !a.hasOwnProperty(e) || t != null && t.hasOwnProperty(e) || (e.indexOf("--") === 0 ? l.setProperty(e, "") : e === "float" ? l.cssFloat = "" : l[e] = "");
      for (var u in t) e = t[u], t.hasOwnProperty(u) && a[u] !== e && Uf(l, u, e);
    } else for (var n in t) t.hasOwnProperty(n) && Uf(l, n, t[n]);
  }
  function ti(l) {
    if (l.indexOf("-") === -1) return !1;
    switch (l) {
      case "annotation-xml":
      case "color-profile":
      case "font-face":
      case "font-face-src":
      case "font-face-uri":
      case "font-face-format":
      case "font-face-name":
      case "missing-glyph":
        return !1;
      default:
        return !0;
    }
  }
  var Bd = /* @__PURE__ */ new Map([
    ["acceptCharset", "accept-charset"],
    ["htmlFor", "for"],
    ["httpEquiv", "http-equiv"],
    ["crossOrigin", "crossorigin"],
    ["accentHeight", "accent-height"],
    ["alignmentBaseline", "alignment-baseline"],
    ["arabicForm", "arabic-form"],
    ["baselineShift", "baseline-shift"],
    ["capHeight", "cap-height"],
    ["clipPath", "clip-path"],
    ["clipRule", "clip-rule"],
    ["colorInterpolation", "color-interpolation"],
    ["colorInterpolationFilters", "color-interpolation-filters"],
    ["colorProfile", "color-profile"],
    ["colorRendering", "color-rendering"],
    ["dominantBaseline", "dominant-baseline"],
    ["enableBackground", "enable-background"],
    ["fillOpacity", "fill-opacity"],
    ["fillRule", "fill-rule"],
    ["floodColor", "flood-color"],
    ["floodOpacity", "flood-opacity"],
    ["fontFamily", "font-family"],
    ["fontSize", "font-size"],
    ["fontSizeAdjust", "font-size-adjust"],
    ["fontStretch", "font-stretch"],
    ["fontStyle", "font-style"],
    ["fontVariant", "font-variant"],
    ["fontWeight", "font-weight"],
    ["glyphName", "glyph-name"],
    ["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
    ["glyphOrientationVertical", "glyph-orientation-vertical"],
    ["horizAdvX", "horiz-adv-x"],
    ["horizOriginX", "horiz-origin-x"],
    ["imageRendering", "image-rendering"],
    ["letterSpacing", "letter-spacing"],
    ["lightingColor", "lighting-color"],
    ["markerEnd", "marker-end"],
    ["markerMid", "marker-mid"],
    ["markerStart", "marker-start"],
    ["overlinePosition", "overline-position"],
    ["overlineThickness", "overline-thickness"],
    ["paintOrder", "paint-order"],
    ["panose-1", "panose-1"],
    ["pointerEvents", "pointer-events"],
    ["renderingIntent", "rendering-intent"],
    ["shapeRendering", "shape-rendering"],
    ["stopColor", "stop-color"],
    ["stopOpacity", "stop-opacity"],
    ["strikethroughPosition", "strikethrough-position"],
    ["strikethroughThickness", "strikethrough-thickness"],
    ["strokeDasharray", "stroke-dasharray"],
    ["strokeDashoffset", "stroke-dashoffset"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeMiterlimit", "stroke-miterlimit"],
    ["strokeOpacity", "stroke-opacity"],
    ["strokeWidth", "stroke-width"],
    ["textAnchor", "text-anchor"],
    ["textDecoration", "text-decoration"],
    ["textRendering", "text-rendering"],
    ["transformOrigin", "transform-origin"],
    ["underlinePosition", "underline-position"],
    ["underlineThickness", "underline-thickness"],
    ["unicodeBidi", "unicode-bidi"],
    ["unicodeRange", "unicode-range"],
    ["unitsPerEm", "units-per-em"],
    ["vAlphabetic", "v-alphabetic"],
    ["vHanging", "v-hanging"],
    ["vIdeographic", "v-ideographic"],
    ["vMathematical", "v-mathematical"],
    ["vectorEffect", "vector-effect"],
    ["vertAdvY", "vert-adv-y"],
    ["vertOriginX", "vert-origin-x"],
    ["vertOriginY", "vert-origin-y"],
    ["wordSpacing", "word-spacing"],
    ["writingMode", "writing-mode"],
    ["xmlnsXlink", "xmlns:xlink"],
    ["xHeight", "x-height"]
  ]), Yd = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
  function Uu(l) {
    return Yd.test("" + l) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : l;
  }
  function Ct() {
  }
  var ai = null;
  function ei(l) {
    return l = l.target || l.srcElement || window, l.correspondingUseElement && (l = l.correspondingUseElement), l.nodeType === 3 ? l.parentNode : l;
  }
  var $a = null, Wa = null;
  function Hf(l) {
    var t = Va(l);
    if (t && (l = t.stateNode)) {
      var a = l[Pl] || null;
      l: switch (l = t.stateNode, t.type) {
        case "input":
          if (Pn(l, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name), t = a.name, a.type === "radio" && t != null) {
            for (a = l; a.parentNode; ) a = a.parentNode;
            for (a = a.querySelectorAll('input[name="' + yt("" + t) + '"][type="radio"]'), t = 0; t < a.length; t++) {
              var e = a[t];
              if (e !== l && e.form === l.form) {
                var u = e[Pl] || null;
                if (!u) throw Error(s(90));
                Pn(e, u.value, u.defaultValue, u.defaultValue, u.checked, u.defaultChecked, u.type, u.name);
              }
            }
            for (t = 0; t < a.length; t++) e = a[t], e.form === l.form && Nf(e);
          }
          break l;
        case "textarea":
          Of(l, a.value, a.defaultValue);
          break l;
        case "select":
          t = a.value, t != null && wa(l, !!a.multiple, t, !1);
      }
    }
  }
  var ui = !1;
  function Rf(l, t, a) {
    if (ui) return l(t, a);
    ui = !0;
    try {
      return l(t);
    } finally {
      if (ui = !1, ($a !== null || Wa !== null) && (Sn(), $a && (t = $a, l = Wa, Wa = $a = null, Hf(t), l)))
        for (t = 0; t < l.length; t++) Hf(l[t]);
    }
  }
  function xe(l, t) {
    var a = l.stateNode;
    if (a === null) return null;
    var e = a[Pl] || null;
    if (e === null) return null;
    a = e[t];
    l: switch (t) {
      case "onClick":
      case "onClickCapture":
      case "onDoubleClick":
      case "onDoubleClickCapture":
      case "onMouseDown":
      case "onMouseDownCapture":
      case "onMouseMove":
      case "onMouseMoveCapture":
      case "onMouseUp":
      case "onMouseUpCapture":
      case "onMouseEnter":
        (e = !e.disabled) || (l = l.type, e = !(l === "button" || l === "input" || l === "select" || l === "textarea")), l = !e;
        break l;
      default:
        l = !1;
    }
    if (l) return null;
    if (a && typeof a != "function") throw Error(s(231, t, typeof a));
    return a;
  }
  var Bt = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), ni = !1;
  if (Bt) try {
    var He = {};
    Object.defineProperty(He, "passive", { get: function() {
      ni = !0;
    } }), window.addEventListener("test", He, He), window.removeEventListener("test", He, He);
  } catch {
    ni = !1;
  }
  var ta = null, ii = null, xu = null;
  function Cf() {
    if (xu) return xu;
    var l, t = ii, a = t.length, e, u = "value" in ta ? ta.value : ta.textContent, n = u.length;
    for (l = 0; l < a && t[l] === u[l]; l++) ;
    var i = a - l;
    for (e = 1; e <= i && t[a - e] === u[n - e]; e++) ;
    return xu = u.slice(l, 1 < e ? 1 - e : void 0);
  }
  function Hu(l) {
    var t = l.keyCode;
    return "charCode" in l ? (l = l.charCode, l === 0 && t === 13 && (l = 13)) : l = t, l === 10 && (l = 13), 32 <= l || l === 13 ? l : 0;
  }
  function Ru() {
    return !0;
  }
  function Bf() {
    return !1;
  }
  function lt(l) {
    function t(a, e, u, n, i) {
      this._reactName = a, this._targetInst = u, this.type = e, this.nativeEvent = n, this.target = i, this.currentTarget = null;
      for (var c in l) l.hasOwnProperty(c) && (a = l[c], this[c] = a ? a(n) : n[c]);
      return this.isDefaultPrevented = (n.defaultPrevented != null ? n.defaultPrevented : n.returnValue === !1) ? Ru : Bf, this.isPropagationStopped = Bf, this;
    }
    return B(t.prototype, {
      preventDefault: function() {
        this.defaultPrevented = !0;
        var a = this.nativeEvent;
        a && (a.preventDefault ? a.preventDefault() : typeof a.returnValue != "unknown" && (a.returnValue = !1), this.isDefaultPrevented = Ru);
      },
      stopPropagation: function() {
        var a = this.nativeEvent;
        a && (a.stopPropagation ? a.stopPropagation() : typeof a.cancelBubble != "unknown" && (a.cancelBubble = !0), this.isPropagationStopped = Ru);
      },
      persist: function() {
      },
      isPersistent: Ru
    }), t;
  }
  var Ma = {
    eventPhase: 0,
    bubbles: 0,
    cancelable: 0,
    timeStamp: function(l) {
      return l.timeStamp || Date.now();
    },
    defaultPrevented: 0,
    isTrusted: 0
  }, Cu = lt(Ma), Re = B({}, Ma, {
    view: 0,
    detail: 0
  }), qd = lt(Re), ci, fi, Ce, Bu = B({}, Re, {
    screenX: 0,
    screenY: 0,
    clientX: 0,
    clientY: 0,
    pageX: 0,
    pageY: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    getModifierState: ri,
    button: 0,
    buttons: 0,
    relatedTarget: function(l) {
      return l.relatedTarget === void 0 ? l.fromElement === l.srcElement ? l.toElement : l.fromElement : l.relatedTarget;
    },
    movementX: function(l) {
      return "movementX" in l ? l.movementX : (l !== Ce && (Ce && l.type === "mousemove" ? (ci = l.screenX - Ce.screenX, fi = l.screenY - Ce.screenY) : fi = ci = 0, Ce = l), ci);
    },
    movementY: function(l) {
      return "movementY" in l ? l.movementY : fi;
    }
  }), Yf = lt(Bu), Gd = lt(B({}, Bu, { dataTransfer: 0 })), si = lt(B({}, Re, { relatedTarget: 0 })), Xd = lt(B({}, Ma, {
    animationName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  })), Qd = lt(B({}, Ma, { clipboardData: function(l) {
    return "clipboardData" in l ? l.clipboardData : window.clipboardData;
  } })), qf = lt(B({}, Ma, { data: 0 })), Zd = {
    Esc: "Escape",
    Spacebar: " ",
    Left: "ArrowLeft",
    Up: "ArrowUp",
    Right: "ArrowRight",
    Down: "ArrowDown",
    Del: "Delete",
    Win: "OS",
    Menu: "ContextMenu",
    Apps: "ContextMenu",
    Scroll: "ScrollLock",
    MozPrintableKey: "Unidentified"
  }, Ld = {
    8: "Backspace",
    9: "Tab",
    12: "Clear",
    13: "Enter",
    16: "Shift",
    17: "Control",
    18: "Alt",
    19: "Pause",
    20: "CapsLock",
    27: "Escape",
    32: " ",
    33: "PageUp",
    34: "PageDown",
    35: "End",
    36: "Home",
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    45: "Insert",
    46: "Delete",
    112: "F1",
    113: "F2",
    114: "F3",
    115: "F4",
    116: "F5",
    117: "F6",
    118: "F7",
    119: "F8",
    120: "F9",
    121: "F10",
    122: "F11",
    123: "F12",
    144: "NumLock",
    145: "ScrollLock",
    224: "Meta"
  }, Vd = {
    Alt: "altKey",
    Control: "ctrlKey",
    Meta: "metaKey",
    Shift: "shiftKey"
  };
  function Kd(l) {
    var t = this.nativeEvent;
    return t.getModifierState ? t.getModifierState(l) : (l = Vd[l]) ? !!t[l] : !1;
  }
  function ri() {
    return Kd;
  }
  var Jd = lt(B({}, Re, {
    key: function(l) {
      if (l.key) {
        var t = Zd[l.key] || l.key;
        if (t !== "Unidentified") return t;
      }
      return l.type === "keypress" ? (l = Hu(l), l === 13 ? "Enter" : String.fromCharCode(l)) : l.type === "keydown" || l.type === "keyup" ? Ld[l.keyCode] || "Unidentified" : "";
    },
    code: 0,
    location: 0,
    ctrlKey: 0,
    shiftKey: 0,
    altKey: 0,
    metaKey: 0,
    repeat: 0,
    locale: 0,
    getModifierState: ri,
    charCode: function(l) {
      return l.type === "keypress" ? Hu(l) : 0;
    },
    keyCode: function(l) {
      return l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    },
    which: function(l) {
      return l.type === "keypress" ? Hu(l) : l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    }
  })), Gf = lt(B({}, Bu, {
    pointerId: 0,
    width: 0,
    height: 0,
    pressure: 0,
    tangentialPressure: 0,
    tiltX: 0,
    tiltY: 0,
    twist: 0,
    pointerType: 0,
    isPrimary: 0
  })), wd = lt(B({}, Re, {
    touches: 0,
    targetTouches: 0,
    changedTouches: 0,
    altKey: 0,
    metaKey: 0,
    ctrlKey: 0,
    shiftKey: 0,
    getModifierState: ri
  })), kd = lt(B({}, Ma, {
    propertyName: 0,
    elapsedTime: 0,
    pseudoElement: 0
  })), $d = lt(B({}, Bu, {
    deltaX: function(l) {
      return "deltaX" in l ? l.deltaX : "wheelDeltaX" in l ? -l.wheelDeltaX : 0;
    },
    deltaY: function(l) {
      return "deltaY" in l ? l.deltaY : "wheelDeltaY" in l ? -l.wheelDeltaY : "wheelDelta" in l ? -l.wheelDelta : 0;
    },
    deltaZ: 0,
    deltaMode: 0
  })), Wd = lt(B({}, Ma, {
    newState: 0,
    oldState: 0
  })), Fd = [
    9,
    13,
    27,
    32
  ], di = Bt && "CompositionEvent" in window, Be = null;
  Bt && "documentMode" in document && (Be = document.documentMode);
  var Id = Bt && "TextEvent" in window && !Be, Xf = Bt && (!di || Be && 8 < Be && 11 >= Be), Qf = " ", Zf = !1;
  function Lf(l, t) {
    switch (l) {
      case "keyup":
        return Fd.indexOf(t.keyCode) !== -1;
      case "keydown":
        return t.keyCode !== 229;
      case "keypress":
      case "mousedown":
      case "focusout":
        return !0;
      default:
        return !1;
    }
  }
  function Vf(l) {
    return l = l.detail, typeof l == "object" && "data" in l ? l.data : null;
  }
  var Fa = !1;
  function Pd(l, t) {
    switch (l) {
      case "compositionend":
        return Vf(t);
      case "keypress":
        return t.which !== 32 ? null : (Zf = !0, Qf);
      case "textInput":
        return l = t.data, l === Qf && Zf ? null : l;
      default:
        return null;
    }
  }
  function lo(l, t) {
    if (Fa) return l === "compositionend" || !di && Lf(l, t) ? (l = Cf(), xu = ii = ta = null, Fa = !1, l) : null;
    switch (l) {
      case "paste":
        return null;
      case "keypress":
        if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
          if (t.char && 1 < t.char.length) return t.char;
          if (t.which) return String.fromCharCode(t.which);
        }
        return null;
      case "compositionend":
        return Xf && t.locale !== "ko" ? null : t.data;
      default:
        return null;
    }
  }
  var to = {
    color: !0,
    date: !0,
    datetime: !0,
    "datetime-local": !0,
    email: !0,
    month: !0,
    number: !0,
    password: !0,
    range: !0,
    search: !0,
    tel: !0,
    text: !0,
    time: !0,
    url: !0,
    week: !0
  };
  function Kf(l) {
    var t = l && l.nodeName && l.nodeName.toLowerCase();
    return t === "input" ? !!to[l.type] : t === "textarea";
  }
  function Jf(l, t, a, e) {
    $a ? Wa ? Wa.push(e) : Wa = [e] : $a = e, t = An(t, "onChange"), 0 < t.length && (a = new Cu("onChange", "change", null, a, e), l.push({
      event: a,
      listeners: t
    }));
  }
  var Ye = null, qe = null;
  function ao(l) {
    Mr(l, 0);
  }
  function Yu(l) {
    if (Nf(Ue(l))) return l;
  }
  function wf(l, t) {
    if (l === "change") return t;
  }
  var kf = !1;
  if (Bt) {
    var oi;
    if (Bt) {
      var vi = "oninput" in document;
      if (!vi) {
        var $f = document.createElement("div");
        $f.setAttribute("oninput", "return;"), vi = typeof $f.oninput == "function";
      }
      oi = vi;
    } else oi = !1;
    kf = oi && (!document.documentMode || 9 < document.documentMode);
  }
  function Wf() {
    Ye && (Ye.detachEvent("onpropertychange", Ff), qe = Ye = null);
  }
  function Ff(l) {
    if (l.propertyName === "value" && Yu(qe)) {
      var t = [];
      Jf(t, qe, l, ei(l)), Rf(ao, t);
    }
  }
  function eo(l, t, a) {
    l === "focusin" ? (Wf(), Ye = t, qe = a, Ye.attachEvent("onpropertychange", Ff)) : l === "focusout" && Wf();
  }
  function uo(l) {
    if (l === "selectionchange" || l === "keyup" || l === "keydown") return Yu(qe);
  }
  function no(l, t) {
    if (l === "click") return Yu(t);
  }
  function io(l, t) {
    if (l === "input" || l === "change") return Yu(t);
  }
  function co(l, t) {
    return l === t && (l !== 0 || 1 / l === 1 / t) || l !== l && t !== t;
  }
  var st = typeof Object.is == "function" ? Object.is : co;
  function Ge(l, t) {
    if (st(l, t)) return !0;
    if (typeof l != "object" || l === null || typeof t != "object" || t === null) return !1;
    var a = Object.keys(l), e = Object.keys(t);
    if (a.length !== e.length) return !1;
    for (e = 0; e < a.length; e++) {
      var u = a[e];
      if (!Kn.call(t, u) || !st(l[u], t[u])) return !1;
    }
    return !0;
  }
  function If(l) {
    for (; l && l.firstChild; ) l = l.firstChild;
    return l;
  }
  function Pf(l, t) {
    var a = If(l);
    l = 0;
    for (var e; a; ) {
      if (a.nodeType === 3) {
        if (e = l + a.textContent.length, l <= t && e >= t) return {
          node: a,
          offset: t - l
        };
        l = e;
      }
      l: {
        for (; a; ) {
          if (a.nextSibling) {
            a = a.nextSibling;
            break l;
          }
          a = a.parentNode;
        }
        a = void 0;
      }
      a = If(a);
    }
  }
  function ls(l, t) {
    return l && t ? l === t ? !0 : l && l.nodeType === 3 ? !1 : t && t.nodeType === 3 ? ls(l, t.parentNode) : "contains" in l ? l.contains(t) : l.compareDocumentPosition ? !!(l.compareDocumentPosition(t) & 16) : !1 : !1;
  }
  function ts(l) {
    l = l != null && l.ownerDocument != null && l.ownerDocument.defaultView != null ? l.ownerDocument.defaultView : window;
    for (var t = Du(l.document); t instanceof l.HTMLIFrameElement; ) {
      try {
        var a = typeof t.contentWindow.location.href == "string";
      } catch {
        a = !1;
      }
      if (a) l = t.contentWindow;
      else break;
      t = Du(l.document);
    }
    return t;
  }
  function mi(l) {
    var t = l && l.nodeName && l.nodeName.toLowerCase();
    return t && (t === "input" && (l.type === "text" || l.type === "search" || l.type === "tel" || l.type === "url" || l.type === "password") || t === "textarea" || l.contentEditable === "true");
  }
  var fo = Bt && "documentMode" in document && 11 >= document.documentMode, Ia = null, hi = null, Xe = null, yi = !1;
  function as(l, t, a) {
    var e = a.window === a ? a.document : a.nodeType === 9 ? a : a.ownerDocument;
    yi || Ia == null || Ia !== Du(e) || (e = Ia, "selectionStart" in e && mi(e) ? e = {
      start: e.selectionStart,
      end: e.selectionEnd
    } : (e = (e.ownerDocument && e.ownerDocument.defaultView || window).getSelection(), e = {
      anchorNode: e.anchorNode,
      anchorOffset: e.anchorOffset,
      focusNode: e.focusNode,
      focusOffset: e.focusOffset
    }), Xe && Ge(Xe, e) || (Xe = e, e = An(hi, "onSelect"), 0 < e.length && (t = new Cu("onSelect", "select", null, t, a), l.push({
      event: t,
      listeners: e
    }), t.target = Ia)));
  }
  function Aa(l, t) {
    var a = {};
    return a[l.toLowerCase()] = t.toLowerCase(), a["Webkit" + l] = "webkit" + t, a["Moz" + l] = "moz" + t, a;
  }
  var Pa = {
    animationend: Aa("Animation", "AnimationEnd"),
    animationiteration: Aa("Animation", "AnimationIteration"),
    animationstart: Aa("Animation", "AnimationStart"),
    transitionrun: Aa("Transition", "TransitionRun"),
    transitionstart: Aa("Transition", "TransitionStart"),
    transitioncancel: Aa("Transition", "TransitionCancel"),
    transitionend: Aa("Transition", "TransitionEnd")
  }, gi = {}, es = {};
  Bt && (es = document.createElement("div").style, "AnimationEvent" in window || (delete Pa.animationend.animation, delete Pa.animationiteration.animation, delete Pa.animationstart.animation), "TransitionEvent" in window || delete Pa.transitionend.transition);
  function Na(l) {
    if (gi[l]) return gi[l];
    if (!Pa[l]) return l;
    var t = Pa[l], a;
    for (a in t) if (t.hasOwnProperty(a) && a in es) return gi[l] = t[a];
    return l;
  }
  var us = Na("animationend"), ns = Na("animationiteration"), is = Na("animationstart"), so = Na("transitionrun"), ro = Na("transitionstart"), oo = Na("transitioncancel"), cs = Na("transitionend"), fs = /* @__PURE__ */ new Map(), bi = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
  bi.push("scrollEnd");
  function At(l, t) {
    fs.set(l, t), Ta(t, [l]);
  }
  var qu = typeof reportError == "function" ? reportError : function(l) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var t = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof l == "object" && l !== null && typeof l.message == "string" ? String(l.message) : String(l),
        error: l
      });
      if (!window.dispatchEvent(t)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", l);
      return;
    }
    console.error(l);
  }, gt = [], le = 0, Si = 0;
  function Gu() {
    for (var l = le, t = Si = le = 0; t < l; ) {
      var a = gt[t];
      gt[t++] = null;
      var e = gt[t];
      gt[t++] = null;
      var u = gt[t];
      gt[t++] = null;
      var n = gt[t];
      if (gt[t++] = null, e !== null && u !== null) {
        var i = e.pending;
        i === null ? u.next = u : (u.next = i.next, i.next = u), e.pending = u;
      }
      n !== 0 && ss(a, u, n);
    }
  }
  function Xu(l, t, a, e) {
    gt[le++] = l, gt[le++] = t, gt[le++] = a, gt[le++] = e, Si |= e, l.lanes |= e, l = l.alternate, l !== null && (l.lanes |= e);
  }
  function _i(l, t, a, e) {
    return Xu(l, t, a, e), Qu(l);
  }
  function ja(l, t) {
    return Xu(l, null, null, t), Qu(l);
  }
  function ss(l, t, a) {
    l.lanes |= a;
    var e = l.alternate;
    e !== null && (e.lanes |= a);
    for (var u = !1, n = l.return; n !== null; ) n.childLanes |= a, e = n.alternate, e !== null && (e.childLanes |= a), n.tag === 22 && (l = n.stateNode, l === null || l._visibility & 1 || (u = !0)), l = n, n = n.return;
    return l.tag === 3 ? (n = l.stateNode, u && t !== null && (u = 31 - ft(a), l = n.hiddenUpdates, e = l[u], e === null ? l[u] = [t] : e.push(t), t.lane = a | 536870912), n) : null;
  }
  function Qu(l) {
    if (50 < fu) throw fu = 0, Oc = null, Error(s(185));
    for (var t = l.return; t !== null; ) l = t, t = l.return;
    return l.tag === 3 ? l.stateNode : null;
  }
  var te = {};
  function vo(l, t, a, e) {
    this.tag = l, this.key = a, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = e, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
  }
  function rt(l, t, a, e) {
    return new vo(l, t, a, e);
  }
  function zi(l) {
    return l = l.prototype, !(!l || !l.isReactComponent);
  }
  function Yt(l, t) {
    var a = l.alternate;
    return a === null ? (a = rt(l.tag, t, l.key, l.mode), a.elementType = l.elementType, a.type = l.type, a.stateNode = l.stateNode, a.alternate = l, l.alternate = a) : (a.pendingProps = t, a.type = l.type, a.flags = 0, a.subtreeFlags = 0, a.deletions = null), a.flags = l.flags & 65011712, a.childLanes = l.childLanes, a.lanes = l.lanes, a.child = l.child, a.memoizedProps = l.memoizedProps, a.memoizedState = l.memoizedState, a.updateQueue = l.updateQueue, t = l.dependencies, a.dependencies = t === null ? null : {
      lanes: t.lanes,
      firstContext: t.firstContext
    }, a.sibling = l.sibling, a.index = l.index, a.ref = l.ref, a.refCleanup = l.refCleanup, a;
  }
  function rs(l, t) {
    l.flags &= 65011714;
    var a = l.alternate;
    return a === null ? (l.childLanes = 0, l.lanes = t, l.child = null, l.subtreeFlags = 0, l.memoizedProps = null, l.memoizedState = null, l.updateQueue = null, l.dependencies = null, l.stateNode = null) : (l.childLanes = a.childLanes, l.lanes = a.lanes, l.child = a.child, l.subtreeFlags = 0, l.deletions = null, l.memoizedProps = a.memoizedProps, l.memoizedState = a.memoizedState, l.updateQueue = a.updateQueue, l.type = a.type, t = a.dependencies, l.dependencies = t === null ? null : {
      lanes: t.lanes,
      firstContext: t.firstContext
    }), l;
  }
  function Zu(l, t, a, e, u, n) {
    var i = 0;
    if (e = l, typeof l == "function") zi(l) && (i = 1);
    else if (typeof l == "string") i = Sv(l, a, L.current) ? 26 : l === "html" || l === "head" || l === "body" ? 27 : 5;
    else l: switch (l) {
      case J:
        return l = rt(31, a, t, u), l.elementType = J, l.lanes = n, l;
      case El:
        return Oa(a.children, u, n, t);
      case Ul:
        i = 8, u |= 24;
        break;
      case Nl:
        return l = rt(12, a, t, u | 2), l.elementType = Nl, l.lanes = n, l;
      case rl:
        return l = rt(13, a, t, u), l.elementType = rl, l.lanes = n, l;
      case nl:
        return l = rt(19, a, t, u), l.elementType = nl, l.lanes = n, l;
      default:
        if (typeof l == "object" && l !== null) switch (l.$$typeof) {
          case sl:
            i = 10;
            break l;
          case Zl:
            i = 9;
            break l;
          case P:
            i = 11;
            break l;
          case $:
            i = 14;
            break l;
          case xl:
            i = 16, e = null;
            break l;
        }
        i = 29, a = Error(s(130, l === null ? "null" : typeof l, "")), e = null;
    }
    return t = rt(i, a, t, u), t.elementType = l, t.type = e, t.lanes = n, t;
  }
  function Oa(l, t, a, e) {
    return l = rt(7, l, e, t), l.lanes = a, l;
  }
  function pi(l, t, a) {
    return l = rt(6, l, null, t), l.lanes = a, l;
  }
  function ds(l) {
    var t = rt(18, null, null, 0);
    return t.stateNode = l, t;
  }
  function Ei(l, t, a) {
    return t = rt(4, l.children !== null ? l.children : [], l.key, t), t.lanes = a, t.stateNode = {
      containerInfo: l.containerInfo,
      pendingChildren: null,
      implementation: l.implementation
    }, t;
  }
  var os = /* @__PURE__ */ new WeakMap();
  function bt(l, t) {
    if (typeof l == "object" && l !== null) {
      var a = os.get(l);
      return a !== void 0 ? a : (t = {
        value: l,
        source: t,
        stack: rf(t)
      }, os.set(l, t), t);
    }
    return {
      value: l,
      source: t,
      stack: rf(t)
    };
  }
  var ae = [], ee = 0, Lu = null, Qe = 0, St = [], _t = 0, aa = null, Ot = 1, Dt = "";
  function qt(l, t) {
    ae[ee++] = Qe, ae[ee++] = Lu, Lu = l, Qe = t;
  }
  function vs(l, t, a) {
    St[_t++] = Ot, St[_t++] = Dt, St[_t++] = aa, aa = l;
    var e = Ot;
    l = Dt;
    var u = 32 - ft(e) - 1;
    e &= ~(1 << u), a += 1;
    var n = 32 - ft(t) + u;
    if (30 < n) {
      var i = u - u % 5;
      n = (e & (1 << i) - 1).toString(32), e >>= i, u -= i, Ot = 1 << 32 - ft(t) + u | a << u | e, Dt = n + l;
    } else Ot = 1 << n | a << u | e, Dt = l;
  }
  function Ti(l) {
    l.return !== null && (qt(l, 1), vs(l, 1, 0));
  }
  function Mi(l) {
    for (; l === Lu; ) Lu = ae[--ee], ae[ee] = null, Qe = ae[--ee], ae[ee] = null;
    for (; l === aa; ) aa = St[--_t], St[_t] = null, Dt = St[--_t], St[_t] = null, Ot = St[--_t], St[_t] = null;
  }
  function ms(l, t) {
    St[_t++] = Ot, St[_t++] = Dt, St[_t++] = aa, Ot = t.id, Dt = t.overflow, aa = l;
  }
  var wl = null, Ml = null, fl = !1, ea = null, zt = !1, Ai = Error(s(519));
  function ua(l) {
    throw Ze(bt(Error(s(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), l)), Ai;
  }
  function hs(l) {
    var t = l.stateNode, a = l.type, e = l.memoizedProps;
    switch (t[Jl] = l, t[Pl] = e, a) {
      case "dialog":
        ul("cancel", t), ul("close", t);
        break;
      case "iframe":
      case "object":
      case "embed":
        ul("load", t);
        break;
      case "video":
      case "audio":
        for (a = 0; a < ru.length; a++) ul(ru[a], t);
        break;
      case "source":
        ul("error", t);
        break;
      case "img":
      case "image":
      case "link":
        ul("error", t), ul("load", t);
        break;
      case "details":
        ul("toggle", t);
        break;
      case "input":
        ul("invalid", t), jf(t, e.value, e.defaultValue, e.checked, e.defaultChecked, e.type, e.name, !0);
        break;
      case "select":
        ul("invalid", t);
        break;
      case "textarea":
        ul("invalid", t), Df(t, e.value, e.defaultValue, e.children);
    }
    a = e.children, typeof a != "string" && typeof a != "number" && typeof a != "bigint" || t.textContent === "" + a || e.suppressHydrationWarning === !0 || Dr(t.textContent, a) ? (e.popover != null && (ul("beforetoggle", t), ul("toggle", t)), e.onScroll != null && ul("scroll", t), e.onScrollEnd != null && ul("scrollend", t), e.onClick != null && (t.onclick = Ct), t = !0) : t = !1, t || ua(l, !0);
  }
  function ys(l) {
    for (wl = l.return; wl; ) switch (wl.tag) {
      case 5:
      case 31:
      case 13:
        zt = !1;
        return;
      case 27:
      case 3:
        zt = !0;
        return;
      default:
        wl = wl.return;
    }
  }
  function ue(l) {
    if (l !== wl) return !1;
    if (!fl) return ys(l), fl = !0, !1;
    var t = l.tag, a;
    if ((a = t !== 3 && t !== 27) && ((a = t === 5) && (a = l.type, a = !(a !== "form" && a !== "button") || Lc(l.type, l.memoizedProps)), a = !a), a && Ml && ua(l), ys(l), t === 13) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(s(317));
      Ml = Gr(l);
    } else if (t === 31) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(s(317));
      Ml = Gr(l);
    } else t === 27 ? (t = Ml, ya(l.type) ? (l = kc, kc = null, Ml = l) : Ml = t) : Ml = wl ? Tt(l.stateNode.nextSibling) : null;
    return !0;
  }
  function Da() {
    Ml = wl = null, fl = !1;
  }
  function Ni() {
    var l = ea;
    return l !== null && (ut === null ? ut = l : ut.push.apply(ut, l), ea = null), l;
  }
  function Ze(l) {
    ea === null ? ea = [l] : ea.push(l);
  }
  var ji = m(null), Ua = null, Gt = null;
  function na(l, t, a) {
    q(ji, t._currentValue), t._currentValue = a;
  }
  function Xt(l) {
    l._currentValue = ji.current, D(ji);
  }
  function Oi(l, t, a) {
    for (; l !== null; ) {
      var e = l.alternate;
      if ((l.childLanes & t) !== t ? (l.childLanes |= t, e !== null && (e.childLanes |= t)) : e !== null && (e.childLanes & t) !== t && (e.childLanes |= t), l === a) break;
      l = l.return;
    }
  }
  function Di(l, t, a, e) {
    var u = l.child;
    for (u !== null && (u.return = l); u !== null; ) {
      var n = u.dependencies;
      if (n !== null) {
        var i = u.child;
        n = n.firstContext;
        l: for (; n !== null; ) {
          var c = n;
          n = u;
          for (var r = 0; r < t.length; r++) if (c.context === t[r]) {
            n.lanes |= a, c = n.alternate, c !== null && (c.lanes |= a), Oi(n.return, a, l), e || (i = null);
            break l;
          }
          n = c.next;
        }
      } else if (u.tag === 18) {
        if (i = u.return, i === null) throw Error(s(341));
        i.lanes |= a, n = i.alternate, n !== null && (n.lanes |= a), Oi(i, a, l), i = null;
      } else i = u.child;
      if (i !== null) i.return = u;
      else for (i = u; i !== null; ) {
        if (i === l) {
          i = null;
          break;
        }
        if (u = i.sibling, u !== null) {
          u.return = i.return, i = u;
          break;
        }
        i = i.return;
      }
      u = i;
    }
  }
  function ne(l, t, a, e) {
    l = null;
    for (var u = t, n = !1; u !== null; ) {
      if (!n) {
        if ((u.flags & 524288) !== 0) n = !0;
        else if ((u.flags & 262144) !== 0) break;
      }
      if (u.tag === 10) {
        var i = u.alternate;
        if (i === null) throw Error(s(387));
        if (i = i.memoizedProps, i !== null) {
          var c = u.type;
          st(u.pendingProps.value, i.value) || (l !== null ? l.push(c) : l = [c]);
        }
      } else if (u === ml.current) {
        if (i = u.alternate, i === null) throw Error(s(387));
        i.memoizedState.memoizedState !== u.memoizedState.memoizedState && (l !== null ? l.push(hu) : l = [hu]);
      }
      u = u.return;
    }
    l !== null && Di(t, l, a, e), t.flags |= 262144;
  }
  function Vu(l) {
    for (l = l.firstContext; l !== null; ) {
      if (!st(l.context._currentValue, l.memoizedValue)) return !0;
      l = l.next;
    }
    return !1;
  }
  function xa(l) {
    Ua = l, Gt = null, l = l.dependencies, l !== null && (l.firstContext = null);
  }
  function kl(l) {
    return gs(Ua, l);
  }
  function Ku(l, t) {
    return Ua === null && xa(l), gs(l, t);
  }
  function gs(l, t) {
    var a = t._currentValue;
    if (t = {
      context: t,
      memoizedValue: a,
      next: null
    }, Gt === null) {
      if (l === null) throw Error(s(308));
      Gt = t, l.dependencies = {
        lanes: 0,
        firstContext: t
      }, l.flags |= 524288;
    } else Gt = Gt.next = t;
    return a;
  }
  var mo = typeof AbortController < "u" ? AbortController : function() {
    var l = [], t = this.signal = {
      aborted: !1,
      addEventListener: function(a, e) {
        l.push(e);
      }
    };
    this.abort = function() {
      t.aborted = !0, l.forEach(function(a) {
        return a();
      });
    };
  }, ho = v.unstable_scheduleCallback, yo = v.unstable_NormalPriority, ql = {
    $$typeof: sl,
    Consumer: null,
    Provider: null,
    _currentValue: null,
    _currentValue2: null,
    _threadCount: 0
  };
  function Ui() {
    return {
      controller: new mo(),
      data: /* @__PURE__ */ new Map(),
      refCount: 0
    };
  }
  function Le(l) {
    l.refCount--, l.refCount === 0 && ho(yo, function() {
      l.controller.abort();
    });
  }
  var Ve = null, xi = 0, ie = 0, ce = null;
  function go(l, t) {
    if (Ve === null) {
      var a = Ve = [];
      xi = 0, ie = Cc(), ce = {
        status: "pending",
        value: void 0,
        then: function(e) {
          a.push(e);
        }
      };
    }
    return xi++, t.then(bs, bs), t;
  }
  function bs() {
    if (--xi === 0 && Ve !== null) {
      ce !== null && (ce.status = "fulfilled");
      var l = Ve;
      Ve = null, ie = 0, ce = null;
      for (var t = 0; t < l.length; t++) (0, l[t])();
    }
  }
  function bo(l, t) {
    var a = [], e = {
      status: "pending",
      value: null,
      reason: null,
      then: function(u) {
        a.push(u);
      }
    };
    return l.then(function() {
      e.status = "fulfilled", e.value = t;
      for (var u = 0; u < a.length; u++) (0, a[u])(t);
    }, function(u) {
      for (e.status = "rejected", e.reason = u, u = 0; u < a.length; u++) (0, a[u])(void 0);
    }), e;
  }
  var Ss = T.S;
  T.S = function(l, t) {
    P0 = it(), typeof t == "object" && t !== null && typeof t.then == "function" && go(l, t), Ss !== null && Ss(l, t);
  };
  var Ha = m(null);
  function Hi() {
    var l = Ha.current;
    return l !== null ? l : pl.pooledCache;
  }
  function Ju(l, t) {
    t === null ? q(Ha, Ha.current) : q(Ha, t.pool);
  }
  function _s() {
    var l = Hi();
    return l === null ? null : {
      parent: ql._currentValue,
      pool: l
    };
  }
  var fe = Error(s(460)), Ri = Error(s(474)), wu = Error(s(542)), ku = { then: function() {
  } };
  function zs(l) {
    return l = l.status, l === "fulfilled" || l === "rejected";
  }
  function ps(l, t, a) {
    switch (a = l[a], a === void 0 ? l.push(t) : a !== t && (t.then(Ct, Ct), t = a), t.status) {
      case "fulfilled":
        return t.value;
      case "rejected":
        throw l = t.reason, Ts(l), l;
      default:
        if (typeof t.status == "string") t.then(Ct, Ct);
        else {
          if (l = pl, l !== null && 100 < l.shellSuspendCounter) throw Error(s(482));
          l = t, l.status = "pending", l.then(function(e) {
            if (t.status === "pending") {
              var u = t;
              u.status = "fulfilled", u.value = e;
            }
          }, function(e) {
            if (t.status === "pending") {
              var u = t;
              u.status = "rejected", u.reason = e;
            }
          });
        }
        switch (t.status) {
          case "fulfilled":
            return t.value;
          case "rejected":
            throw l = t.reason, Ts(l), l;
        }
        throw Ca = t, fe;
    }
  }
  function Ra(l) {
    try {
      var t = l._init;
      return t(l._payload);
    } catch (a) {
      throw a !== null && typeof a == "object" && typeof a.then == "function" ? (Ca = a, fe) : a;
    }
  }
  var Ca = null;
  function Es() {
    if (Ca === null) throw Error(s(459));
    var l = Ca;
    return Ca = null, l;
  }
  function Ts(l) {
    if (l === fe || l === wu) throw Error(s(483));
  }
  var se = null, Ke = 0;
  function $u(l) {
    var t = Ke;
    return Ke += 1, se === null && (se = []), ps(se, l, t);
  }
  function Je(l, t) {
    t = t.props.ref, l.ref = t !== void 0 ? t : null;
  }
  function Wu(l, t) {
    throw t.$$typeof === k ? Error(s(525)) : (l = Object.prototype.toString.call(t), Error(s(31, l === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : l)));
  }
  function Ms(l) {
    function t(h, o) {
      if (l) {
        var y = h.deletions;
        y === null ? (h.deletions = [o], h.flags |= 16) : y.push(o);
      }
    }
    function a(h, o) {
      if (!l) return null;
      for (; o !== null; ) t(h, o), o = o.sibling;
      return null;
    }
    function e(h) {
      for (var o = /* @__PURE__ */ new Map(); h !== null; ) h.key !== null ? o.set(h.key, h) : o.set(h.index, h), h = h.sibling;
      return o;
    }
    function u(h, o) {
      return h = Yt(h, o), h.index = 0, h.sibling = null, h;
    }
    function n(h, o, y) {
      return h.index = y, l ? (y = h.alternate, y !== null ? (y = y.index, y < o ? (h.flags |= 67108866, o) : y) : (h.flags |= 67108866, o)) : (h.flags |= 1048576, o);
    }
    function i(h) {
      return l && h.alternate === null && (h.flags |= 67108866), h;
    }
    function c(h, o, y, N) {
      return o === null || o.tag !== 6 ? (o = pi(y, h.mode, N), o.return = h, o) : (o = u(o, y), o.return = h, o);
    }
    function r(h, o, y, N) {
      var V = y.type;
      return V === El ? A(h, o, y.props.children, N, y.key) : o !== null && (o.elementType === V || typeof V == "object" && V !== null && V.$$typeof === xl && Ra(V) === o.type) ? (o = u(o, y.props), Je(o, y), o.return = h, o) : (o = Zu(y.type, y.key, y.props, null, h.mode, N), Je(o, y), o.return = h, o);
    }
    function g(h, o, y, N) {
      return o === null || o.tag !== 4 || o.stateNode.containerInfo !== y.containerInfo || o.stateNode.implementation !== y.implementation ? (o = Ei(y, h.mode, N), o.return = h, o) : (o = u(o, y.children || []), o.return = h, o);
    }
    function A(h, o, y, N, V) {
      return o === null || o.tag !== 7 ? (o = Oa(y, h.mode, N, V), o.return = h, o) : (o = u(o, y), o.return = h, o);
    }
    function j(h, o, y) {
      if (typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint") return o = pi("" + o, h.mode, y), o.return = h, o;
      if (typeof o == "object" && o !== null) {
        switch (o.$$typeof) {
          case F:
            return y = Zu(o.type, o.key, o.props, null, h.mode, y), Je(y, o), y.return = h, y;
          case hl:
            return o = Ei(o, h.mode, y), o.return = h, o;
          case xl:
            return o = Ra(o), j(h, o, y);
        }
        if (M(o) || Tl(o)) return o = Oa(o, h.mode, y, null), o.return = h, o;
        if (typeof o.then == "function") return j(h, $u(o), y);
        if (o.$$typeof === sl) return j(h, Ku(h, o), y);
        Wu(h, o);
      }
      return null;
    }
    function b(h, o, y, N) {
      var V = o !== null ? o.key : null;
      if (typeof y == "string" && y !== "" || typeof y == "number" || typeof y == "bigint") return V !== null ? null : c(h, o, "" + y, N);
      if (typeof y == "object" && y !== null) {
        switch (y.$$typeof) {
          case F:
            return y.key === V ? r(h, o, y, N) : null;
          case hl:
            return y.key === V ? g(h, o, y, N) : null;
          case xl:
            return y = Ra(y), b(h, o, y, N);
        }
        if (M(y) || Tl(y)) return V !== null ? null : A(h, o, y, N, null);
        if (typeof y.then == "function") return b(h, o, $u(y), N);
        if (y.$$typeof === sl) return b(h, o, Ku(h, y), N);
        Wu(h, y);
      }
      return null;
    }
    function z(h, o, y, N, V) {
      if (typeof N == "string" && N !== "" || typeof N == "number" || typeof N == "bigint") return h = h.get(y) || null, c(o, h, "" + N, V);
      if (typeof N == "object" && N !== null) {
        switch (N.$$typeof) {
          case F:
            return h = h.get(N.key === null ? y : N.key) || null, r(o, h, N, V);
          case hl:
            return h = h.get(N.key === null ? y : N.key) || null, g(o, h, N, V);
          case xl:
            return N = Ra(N), z(h, o, y, N, V);
        }
        if (M(N) || Tl(N)) return h = h.get(y) || null, A(o, h, N, V, null);
        if (typeof N.then == "function") return z(h, o, y, $u(N), V);
        if (N.$$typeof === sl) return z(h, o, y, Ku(o, N), V);
        Wu(o, N);
      }
      return null;
    }
    function Q(h, o, y, N) {
      for (var V = null, dl = null, Z = o, I = o = 0, cl = null; Z !== null && I < y.length; I++) {
        Z.index > I ? (cl = Z, Z = null) : cl = Z.sibling;
        var ol = b(h, Z, y[I], N);
        if (ol === null) {
          Z === null && (Z = cl);
          break;
        }
        l && Z && ol.alternate === null && t(h, Z), o = n(ol, o, I), dl === null ? V = ol : dl.sibling = ol, dl = ol, Z = cl;
      }
      if (I === y.length) return a(h, Z), fl && qt(h, I), V;
      if (Z === null) {
        for (; I < y.length; I++) Z = j(h, y[I], N), Z !== null && (o = n(Z, o, I), dl === null ? V = Z : dl.sibling = Z, dl = Z);
        return fl && qt(h, I), V;
      }
      for (Z = e(Z); I < y.length; I++) cl = z(Z, h, I, y[I], N), cl !== null && (l && cl.alternate !== null && Z.delete(cl.key === null ? I : cl.key), o = n(cl, o, I), dl === null ? V = cl : dl.sibling = cl, dl = cl);
      return l && Z.forEach(function(za) {
        return t(h, za);
      }), fl && qt(h, I), V;
    }
    function K(h, o, y, N) {
      if (y == null) throw Error(s(151));
      for (var V = null, dl = null, Z = o, I = o = 0, cl = null, ol = y.next(); Z !== null && !ol.done; I++, ol = y.next()) {
        Z.index > I ? (cl = Z, Z = null) : cl = Z.sibling;
        var za = b(h, Z, ol.value, N);
        if (za === null) {
          Z === null && (Z = cl);
          break;
        }
        l && Z && za.alternate === null && t(h, Z), o = n(za, o, I), dl === null ? V = za : dl.sibling = za, dl = za, Z = cl;
      }
      if (ol.done) return a(h, Z), fl && qt(h, I), V;
      if (Z === null) {
        for (; !ol.done; I++, ol = y.next()) ol = j(h, ol.value, N), ol !== null && (o = n(ol, o, I), dl === null ? V = ol : dl.sibling = ol, dl = ol);
        return fl && qt(h, I), V;
      }
      for (Z = e(Z); !ol.done; I++, ol = y.next()) ol = z(Z, h, I, ol.value, N), ol !== null && (l && ol.alternate !== null && Z.delete(ol.key === null ? I : ol.key), o = n(ol, o, I), dl === null ? V = ol : dl.sibling = ol, dl = ol);
      return l && Z.forEach(function(Hv) {
        return t(h, Hv);
      }), fl && qt(h, I), V;
    }
    function zl(h, o, y, N) {
      if (typeof y == "object" && y !== null && y.type === El && y.key === null && (y = y.props.children), typeof y == "object" && y !== null) {
        switch (y.$$typeof) {
          case F:
            l: {
              for (var V = y.key; o !== null; ) {
                if (o.key === V) {
                  if (V = y.type, V === El) {
                    if (o.tag === 7) {
                      a(h, o.sibling), N = u(o, y.props.children), N.return = h, h = N;
                      break l;
                    }
                  } else if (o.elementType === V || typeof V == "object" && V !== null && V.$$typeof === xl && Ra(V) === o.type) {
                    a(h, o.sibling), N = u(o, y.props), Je(N, y), N.return = h, h = N;
                    break l;
                  }
                  a(h, o);
                  break;
                } else t(h, o);
                o = o.sibling;
              }
              y.type === El ? (N = Oa(y.props.children, h.mode, N, y.key), N.return = h, h = N) : (N = Zu(y.type, y.key, y.props, null, h.mode, N), Je(N, y), N.return = h, h = N);
            }
            return i(h);
          case hl:
            l: {
              for (V = y.key; o !== null; ) {
                if (o.key === V) if (o.tag === 4 && o.stateNode.containerInfo === y.containerInfo && o.stateNode.implementation === y.implementation) {
                  a(h, o.sibling), N = u(o, y.children || []), N.return = h, h = N;
                  break l;
                } else {
                  a(h, o);
                  break;
                }
                else t(h, o);
                o = o.sibling;
              }
              N = Ei(y, h.mode, N), N.return = h, h = N;
            }
            return i(h);
          case xl:
            return y = Ra(y), zl(h, o, y, N);
        }
        if (M(y)) return Q(h, o, y, N);
        if (Tl(y)) {
          if (V = Tl(y), typeof V != "function") throw Error(s(150));
          return y = V.call(y), K(h, o, y, N);
        }
        if (typeof y.then == "function") return zl(h, o, $u(y), N);
        if (y.$$typeof === sl) return zl(h, o, Ku(h, y), N);
        Wu(h, y);
      }
      return typeof y == "string" && y !== "" || typeof y == "number" || typeof y == "bigint" ? (y = "" + y, o !== null && o.tag === 6 ? (a(h, o.sibling), N = u(o, y), N.return = h, h = N) : (a(h, o), N = pi(y, h.mode, N), N.return = h, h = N), i(h)) : a(h, o);
    }
    return function(h, o, y, N) {
      try {
        Ke = 0;
        var V = zl(h, o, y, N);
        return se = null, V;
      } catch (Z) {
        if (Z === fe || Z === wu) throw Z;
        var dl = rt(29, Z, null, h.mode);
        return dl.lanes = N, dl.return = h, dl;
      }
    };
  }
  var Ba = Ms(!0), As = Ms(!1), ia = !1;
  function Ci(l) {
    l.updateQueue = {
      baseState: l.memoizedState,
      firstBaseUpdate: null,
      lastBaseUpdate: null,
      shared: {
        pending: null,
        lanes: 0,
        hiddenCallbacks: null
      },
      callbacks: null
    };
  }
  function Bi(l, t) {
    l = l.updateQueue, t.updateQueue === l && (t.updateQueue = {
      baseState: l.baseState,
      firstBaseUpdate: l.firstBaseUpdate,
      lastBaseUpdate: l.lastBaseUpdate,
      shared: l.shared,
      callbacks: null
    });
  }
  function Ya(l) {
    return {
      lane: l,
      tag: 0,
      payload: null,
      callback: null,
      next: null
    };
  }
  function qa(l, t, a) {
    var e = l.updateQueue;
    if (e === null) return null;
    if (e = e.shared, (vl & 2) !== 0) {
      var u = e.pending;
      return u === null ? t.next = t : (t.next = u.next, u.next = t), e.pending = t, t = Qu(l), ss(l, null, a), t;
    }
    return Xu(l, e, t, a), Qu(l);
  }
  function we(l, t, a) {
    if (t = t.updateQueue, t !== null && (t = t.shared, (a & 4194048) !== 0)) {
      var e = t.lanes;
      e &= l.pendingLanes, a |= e, t.lanes = a, yf(l, a);
    }
  }
  function Yi(l, t) {
    var a = l.updateQueue, e = l.alternate;
    if (e !== null && (e = e.updateQueue, a === e)) {
      var u = null, n = null;
      if (a = a.firstBaseUpdate, a !== null) {
        do {
          var i = {
            lane: a.lane,
            tag: a.tag,
            payload: a.payload,
            callback: null,
            next: null
          };
          n === null ? u = n = i : n = n.next = i, a = a.next;
        } while (a !== null);
        n === null ? u = n = t : n = n.next = t;
      } else u = n = t;
      a = {
        baseState: e.baseState,
        firstBaseUpdate: u,
        lastBaseUpdate: n,
        shared: e.shared,
        callbacks: e.callbacks
      }, l.updateQueue = a;
      return;
    }
    l = a.lastBaseUpdate, l === null ? a.firstBaseUpdate = t : l.next = t, a.lastBaseUpdate = t;
  }
  var qi = !1;
  function ke() {
    if (qi) {
      var l = ce;
      if (l !== null) throw l;
    }
  }
  function $e(l, t, a, e) {
    qi = !1;
    var u = l.updateQueue;
    ia = !1;
    var n = u.firstBaseUpdate, i = u.lastBaseUpdate, c = u.shared.pending;
    if (c !== null) {
      u.shared.pending = null;
      var r = c, g = r.next;
      r.next = null, i === null ? n = g : i.next = g, i = r;
      var A = l.alternate;
      A !== null && (A = A.updateQueue, c = A.lastBaseUpdate, c !== i && (c === null ? A.firstBaseUpdate = g : c.next = g, A.lastBaseUpdate = r));
    }
    if (n !== null) {
      var j = u.baseState;
      i = 0, A = g = r = null, c = n;
      do {
        var b = c.lane & -536870913, z = b !== c.lane;
        if (z ? (il & b) === b : (e & b) === b) {
          b !== 0 && b === ie && (qi = !0), A !== null && (A = A.next = {
            lane: 0,
            tag: c.tag,
            payload: c.payload,
            callback: null,
            next: null
          });
          l: {
            var Q = l, K = c;
            b = t;
            var zl = a;
            switch (K.tag) {
              case 1:
                if (Q = K.payload, typeof Q == "function") {
                  j = Q.call(zl, j, b);
                  break l;
                }
                j = Q;
                break l;
              case 3:
                Q.flags = Q.flags & -65537 | 128;
              case 0:
                if (Q = K.payload, b = typeof Q == "function" ? Q.call(zl, j, b) : Q, b == null) break l;
                j = B({}, j, b);
                break l;
              case 2:
                ia = !0;
            }
          }
          b = c.callback, b !== null && (l.flags |= 64, z && (l.flags |= 8192), z = u.callbacks, z === null ? u.callbacks = [b] : z.push(b));
        } else z = {
          lane: b,
          tag: c.tag,
          payload: c.payload,
          callback: c.callback,
          next: null
        }, A === null ? (g = A = z, r = j) : A = A.next = z, i |= b;
        if (c = c.next, c === null) {
          if (c = u.shared.pending, c === null) break;
          z = c, c = z.next, z.next = null, u.lastBaseUpdate = z, u.shared.pending = null;
        }
      } while (!0);
      A === null && (r = j), u.baseState = r, u.firstBaseUpdate = g, u.lastBaseUpdate = A, n === null && (u.shared.lanes = 0), da |= i, l.lanes = i, l.memoizedState = j;
    }
  }
  function Ns(l, t) {
    if (typeof l != "function") throw Error(s(191, l));
    l.call(t);
  }
  function js(l, t) {
    var a = l.callbacks;
    if (a !== null) for (l.callbacks = null, l = 0; l < a.length; l++) Ns(a[l], t);
  }
  var re = m(null), Fu = m(0);
  function Os(l, t) {
    l = $t, q(Fu, l), q(re, t), $t = l | t.baseLanes;
  }
  function Gi() {
    q(Fu, $t), q(re, re.current);
  }
  function Xi() {
    $t = Fu.current, D(re), D(Fu);
  }
  var dt = m(null), pt = null;
  function ca(l) {
    var t = l.alternate;
    q(Cl, Cl.current & 1), q(dt, l), pt === null && (t === null || re.current !== null || t.memoizedState !== null) && (pt = l);
  }
  function Qi(l) {
    q(Cl, Cl.current), q(dt, l), pt === null && (pt = l);
  }
  function Ds(l) {
    l.tag === 22 ? (q(Cl, Cl.current), q(dt, l), pt === null && (pt = l)) : fa(l);
  }
  function fa() {
    q(Cl, Cl.current), q(dt, dt.current);
  }
  function ot(l) {
    D(dt), pt === l && (pt = null), D(Cl);
  }
  var Cl = m(0);
  function Iu(l) {
    for (var t = l; t !== null; ) {
      if (t.tag === 13) {
        var a = t.memoizedState;
        if (a !== null && (a = a.dehydrated, a === null || Jc(a) || wc(a))) return t;
      } else if (t.tag === 19 && (t.memoizedProps.revealOrder === "forwards" || t.memoizedProps.revealOrder === "backwards" || t.memoizedProps.revealOrder === "unstable_legacy-backwards" || t.memoizedProps.revealOrder === "together")) {
        if ((t.flags & 128) !== 0) return t;
      } else if (t.child !== null) {
        t.child.return = t, t = t.child;
        continue;
      }
      if (t === l) break;
      for (; t.sibling === null; ) {
        if (t.return === null || t.return === l) return null;
        t = t.return;
      }
      t.sibling.return = t.return, t = t.sibling;
    }
    return null;
  }
  var Qt = 0, W = null, Sl = null, Gl = null, Pu = !1, de = !1, Ga = !1, ln = 0, We = 0, oe = null, So = 0;
  function Ol() {
    throw Error(s(321));
  }
  function Zi(l, t) {
    if (t === null) return !1;
    for (var a = 0; a < t.length && a < l.length; a++) if (!st(l[a], t[a])) return !1;
    return !0;
  }
  function Li(l, t, a, e, u, n) {
    return Qt = n, W = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, T.H = l === null || l.memoizedState === null ? v0 : uc, Ga = !1, n = a(e, u), Ga = !1, de && (n = xs(t, a, e, u)), Us(l), n;
  }
  function Us(l) {
    T.H = Pe;
    var t = Sl !== null && Sl.next !== null;
    if (Qt = 0, Gl = Sl = W = null, Pu = !1, We = 0, oe = null, t) throw Error(s(300));
    l === null || Xl || (l = l.dependencies, l !== null && Vu(l) && (Xl = !0));
  }
  function xs(l, t, a, e) {
    W = l;
    var u = 0;
    do {
      if (de && (oe = null), We = 0, de = !1, 25 <= u) throw Error(s(301));
      if (u += 1, Gl = Sl = null, l.updateQueue != null) {
        var n = l.updateQueue;
        n.lastEffect = null, n.events = null, n.stores = null, n.memoCache != null && (n.memoCache.index = 0);
      }
      T.H = m0, n = t(a, e);
    } while (de);
    return n;
  }
  function _o() {
    var l = T.H, t = l.useState()[0];
    return t = typeof t.then == "function" ? Fe(t) : t, l = l.useState()[0], (Sl !== null ? Sl.memoizedState : null) !== l && (W.flags |= 1024), t;
  }
  function Vi() {
    var l = ln !== 0;
    return ln = 0, l;
  }
  function Ki(l, t, a) {
    t.updateQueue = l.updateQueue, t.flags &= -2053, l.lanes &= ~a;
  }
  function Ji(l) {
    if (Pu) {
      for (l = l.memoizedState; l !== null; ) {
        var t = l.queue;
        t !== null && (t.pending = null), l = l.next;
      }
      Pu = !1;
    }
    Qt = 0, Gl = Sl = W = null, de = !1, We = ln = 0, oe = null;
  }
  function Il() {
    var l = {
      memoizedState: null,
      baseState: null,
      baseQueue: null,
      queue: null,
      next: null
    };
    return Gl === null ? W.memoizedState = Gl = l : Gl = Gl.next = l, Gl;
  }
  function Bl() {
    if (Sl === null) {
      var l = W.alternate;
      l = l !== null ? l.memoizedState : null;
    } else l = Sl.next;
    var t = Gl === null ? W.memoizedState : Gl.next;
    if (t !== null) Gl = t, Sl = l;
    else {
      if (l === null)
        throw W.alternate === null ? Error(s(467)) : Error(s(310));
      Sl = l, l = {
        memoizedState: Sl.memoizedState,
        baseState: Sl.baseState,
        baseQueue: Sl.baseQueue,
        queue: Sl.queue,
        next: null
      }, Gl === null ? W.memoizedState = Gl = l : Gl = Gl.next = l;
    }
    return Gl;
  }
  function tn() {
    return {
      lastEffect: null,
      events: null,
      stores: null,
      memoCache: null
    };
  }
  function Fe(l) {
    var t = We;
    return We += 1, oe === null && (oe = []), l = ps(oe, l, t), t = W, (Gl === null ? t.memoizedState : Gl.next) === null && (t = t.alternate, T.H = t === null || t.memoizedState === null ? v0 : uc), l;
  }
  function an(l) {
    if (l !== null && typeof l == "object") {
      if (typeof l.then == "function") return Fe(l);
      if (l.$$typeof === sl) return kl(l);
    }
    throw Error(s(438, String(l)));
  }
  function wi(l) {
    var t = null, a = W.updateQueue;
    if (a !== null && (t = a.memoCache), t == null) {
      var e = W.alternate;
      e !== null && (e = e.updateQueue, e !== null && (e = e.memoCache, e != null && (t = {
        data: e.data.map(function(u) {
          return u.slice();
        }),
        index: 0
      })));
    }
    if (t ??= {
      data: [],
      index: 0
    }, a === null && (a = tn(), W.updateQueue = a), a.memoCache = t, a = t.data[t.index], a === void 0) for (a = t.data[t.index] = Array(l), e = 0; e < l; e++) a[e] = Hl;
    return t.index++, a;
  }
  function Zt(l, t) {
    return typeof t == "function" ? t(l) : t;
  }
  function en(l) {
    return ki(Bl(), Sl, l);
  }
  function ki(l, t, a) {
    var e = l.queue;
    if (e === null) throw Error(s(311));
    e.lastRenderedReducer = a;
    var u = l.baseQueue, n = e.pending;
    if (n !== null) {
      if (u !== null) {
        var i = u.next;
        u.next = n.next, n.next = i;
      }
      t.baseQueue = u = n, e.pending = null;
    }
    if (n = l.baseState, u === null) l.memoizedState = n;
    else {
      t = u.next;
      var c = i = null, r = null, g = t, A = !1;
      do {
        var j = g.lane & -536870913;
        if (j !== g.lane ? (il & j) === j : (Qt & j) === j) {
          var b = g.revertLane;
          if (b === 0) r !== null && (r = r.next = {
            lane: 0,
            revertLane: 0,
            gesture: null,
            action: g.action,
            hasEagerState: g.hasEagerState,
            eagerState: g.eagerState,
            next: null
          }), j === ie && (A = !0);
          else if ((Qt & b) === b) {
            g = g.next, b === ie && (A = !0);
            continue;
          } else j = {
            lane: 0,
            revertLane: g.revertLane,
            gesture: null,
            action: g.action,
            hasEagerState: g.hasEagerState,
            eagerState: g.eagerState,
            next: null
          }, r === null ? (c = r = j, i = n) : r = r.next = j, W.lanes |= b, da |= b;
          j = g.action, Ga && a(n, j), n = g.hasEagerState ? g.eagerState : a(n, j);
        } else b = {
          lane: j,
          revertLane: g.revertLane,
          gesture: g.gesture,
          action: g.action,
          hasEagerState: g.hasEagerState,
          eagerState: g.eagerState,
          next: null
        }, r === null ? (c = r = b, i = n) : r = r.next = b, W.lanes |= j, da |= j;
        g = g.next;
      } while (g !== null && g !== t);
      if (r === null ? i = n : r.next = c, !st(n, l.memoizedState) && (Xl = !0, A && (a = ce, a !== null))) throw a;
      l.memoizedState = n, l.baseState = i, l.baseQueue = r, e.lastRenderedState = n;
    }
    return u === null && (e.lanes = 0), [l.memoizedState, e.dispatch];
  }
  function $i(l) {
    var t = Bl(), a = t.queue;
    if (a === null) throw Error(s(311));
    a.lastRenderedReducer = l;
    var e = a.dispatch, u = a.pending, n = t.memoizedState;
    if (u !== null) {
      a.pending = null;
      var i = u = u.next;
      do
        n = l(n, i.action), i = i.next;
      while (i !== u);
      st(n, t.memoizedState) || (Xl = !0), t.memoizedState = n, t.baseQueue === null && (t.baseState = n), a.lastRenderedState = n;
    }
    return [n, e];
  }
  function Hs(l, t, a) {
    var e = W, u = Bl(), n = fl;
    if (n) {
      if (a === void 0) throw Error(s(407));
      a = a();
    } else a = t();
    var i = !st((Sl || u).memoizedState, a);
    if (i && (u.memoizedState = a, Xl = !0), u = u.queue, Ii(Bs.bind(null, e, u, l), [l]), u.getSnapshot !== t || i || Gl !== null && Gl.memoizedState.tag & 1) {
      if (e.flags |= 2048, ve(9, { destroy: void 0 }, Cs.bind(null, e, u, a, t), null), pl === null) throw Error(s(349));
      n || (Qt & 127) !== 0 || Rs(e, t, a);
    }
    return a;
  }
  function Rs(l, t, a) {
    l.flags |= 16384, l = {
      getSnapshot: t,
      value: a
    }, t = W.updateQueue, t === null ? (t = tn(), W.updateQueue = t, t.stores = [l]) : (a = t.stores, a === null ? t.stores = [l] : a.push(l));
  }
  function Cs(l, t, a, e) {
    t.value = a, t.getSnapshot = e, Ys(t) && qs(l);
  }
  function Bs(l, t, a) {
    return a(function() {
      Ys(t) && qs(l);
    });
  }
  function Ys(l) {
    var t = l.getSnapshot;
    l = l.value;
    try {
      var a = t();
      return !st(l, a);
    } catch {
      return !0;
    }
  }
  function qs(l) {
    var t = ja(l, 2);
    t !== null && nt(t, l, 2);
  }
  function Wi(l) {
    var t = Il();
    if (typeof l == "function") {
      var a = l;
      if (l = a(), Ga) {
        Pt(!0);
        try {
          a();
        } finally {
          Pt(!1);
        }
      }
    }
    return t.memoizedState = t.baseState = l, t.queue = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: Zt,
      lastRenderedState: l
    }, t;
  }
  function Gs(l, t, a, e) {
    return l.baseState = a, ki(l, Sl, typeof e == "function" ? e : Zt);
  }
  function zo(l, t, a, e, u) {
    if (cn(l)) throw Error(s(485));
    if (l = t.action, l !== null) {
      var n = {
        payload: u,
        action: l,
        next: null,
        isTransition: !0,
        status: "pending",
        value: null,
        reason: null,
        listeners: [],
        then: function(i) {
          n.listeners.push(i);
        }
      };
      T.T !== null ? a(!0) : n.isTransition = !1, e(n), a = t.pending, a === null ? (n.next = t.pending = n, Xs(t, n)) : (n.next = a.next, t.pending = a.next = n);
    }
  }
  function Xs(l, t) {
    var a = t.action, e = t.payload, u = l.state;
    if (t.isTransition) {
      var n = T.T, i = {};
      T.T = i;
      try {
        var c = a(u, e), r = T.S;
        r !== null && r(i, c), Qs(l, t, c);
      } catch (g) {
        Fi(l, t, g);
      } finally {
        n !== null && i.types !== null && (n.types = i.types), T.T = n;
      }
    } else try {
      n = a(u, e), Qs(l, t, n);
    } catch (g) {
      Fi(l, t, g);
    }
  }
  function Qs(l, t, a) {
    a !== null && typeof a == "object" && typeof a.then == "function" ? a.then(function(e) {
      Zs(l, t, e);
    }, function(e) {
      return Fi(l, t, e);
    }) : Zs(l, t, a);
  }
  function Zs(l, t, a) {
    t.status = "fulfilled", t.value = a, Ls(t), l.state = a, t = l.pending, t !== null && (a = t.next, a === t ? l.pending = null : (a = a.next, t.next = a, Xs(l, a)));
  }
  function Fi(l, t, a) {
    var e = l.pending;
    if (l.pending = null, e !== null) {
      e = e.next;
      do
        t.status = "rejected", t.reason = a, Ls(t), t = t.next;
      while (t !== e);
    }
    l.action = null;
  }
  function Ls(l) {
    l = l.listeners;
    for (var t = 0; t < l.length; t++) (0, l[t])();
  }
  function Vs(l, t) {
    return t;
  }
  function Ks(l, t) {
    if (fl) {
      var a = pl.formState;
      if (a !== null) {
        l: {
          var e = W;
          if (fl) {
            if (Ml) {
              t: {
                for (var u = Ml, n = zt; u.nodeType !== 8; ) {
                  if (!n) {
                    u = null;
                    break t;
                  }
                  if (u = Tt(u.nextSibling), u === null) {
                    u = null;
                    break t;
                  }
                }
                n = u.data, u = n === "F!" || n === "F" ? u : null;
              }
              if (u) {
                Ml = Tt(u.nextSibling), e = u.data === "F!";
                break l;
              }
            }
            ua(e);
          }
          e = !1;
        }
        e && (t = a[0]);
      }
    }
    return a = Il(), a.memoizedState = a.baseState = t, e = {
      pending: null,
      lanes: 0,
      dispatch: null,
      lastRenderedReducer: Vs,
      lastRenderedState: t
    }, a.queue = e, a = r0.bind(null, W, e), e.dispatch = a, e = Wi(!1), n = ec.bind(null, W, !1, e.queue), e = Il(), u = {
      state: t,
      dispatch: null,
      action: l,
      pending: null
    }, e.queue = u, a = zo.bind(null, W, u, n, a), u.dispatch = a, e.memoizedState = l, [
      t,
      a,
      !1
    ];
  }
  function Js(l) {
    return ws(Bl(), Sl, l);
  }
  function ws(l, t, a) {
    if (t = ki(l, t, Vs)[0], l = en(Zt)[0], typeof t == "object" && t !== null && typeof t.then == "function") try {
      var e = Fe(t);
    } catch (i) {
      throw i === fe ? wu : i;
    }
    else e = t;
    t = Bl();
    var u = t.queue, n = u.dispatch;
    return a !== t.memoizedState && (W.flags |= 2048, ve(9, { destroy: void 0 }, po.bind(null, u, a), null)), [
      e,
      n,
      l
    ];
  }
  function po(l, t) {
    l.action = t;
  }
  function ks(l) {
    var t = Bl(), a = Sl;
    if (a !== null) return ws(t, a, l);
    Bl(), t = t.memoizedState, a = Bl();
    var e = a.queue.dispatch;
    return a.memoizedState = l, [
      t,
      e,
      !1
    ];
  }
  function ve(l, t, a, e) {
    return l = {
      tag: l,
      create: a,
      deps: e,
      inst: t,
      next: null
    }, t = W.updateQueue, t === null && (t = tn(), W.updateQueue = t), a = t.lastEffect, a === null ? t.lastEffect = l.next = l : (e = a.next, a.next = l, l.next = e, t.lastEffect = l), l;
  }
  function $s() {
    return Bl().memoizedState;
  }
  function un(l, t, a, e) {
    var u = Il();
    W.flags |= l, u.memoizedState = ve(1 | t, { destroy: void 0 }, a, e === void 0 ? null : e);
  }
  function nn(l, t, a, e) {
    var u = Bl();
    e = e === void 0 ? null : e;
    var n = u.memoizedState.inst;
    Sl !== null && e !== null && Zi(e, Sl.memoizedState.deps) ? u.memoizedState = ve(t, n, a, e) : (W.flags |= l, u.memoizedState = ve(1 | t, n, a, e));
  }
  function Ws(l, t) {
    un(8390656, 8, l, t);
  }
  function Ii(l, t) {
    nn(2048, 8, l, t);
  }
  function Eo(l) {
    W.flags |= 4;
    var t = W.updateQueue;
    if (t === null) t = tn(), W.updateQueue = t, t.events = [l];
    else {
      var a = t.events;
      a === null ? t.events = [l] : a.push(l);
    }
  }
  function Fs(l) {
    var t = Bl().memoizedState;
    return Eo({
      ref: t,
      nextImpl: l
    }), function() {
      if ((vl & 2) !== 0) throw Error(s(440));
      return t.impl.apply(void 0, arguments);
    };
  }
  function Is(l, t) {
    return nn(4, 2, l, t);
  }
  function Ps(l, t) {
    return nn(4, 4, l, t);
  }
  function l0(l, t) {
    if (typeof t == "function") {
      l = l();
      var a = t(l);
      return function() {
        typeof a == "function" ? a() : t(null);
      };
    }
    if (t != null) return l = l(), t.current = l, function() {
      t.current = null;
    };
  }
  function t0(l, t, a) {
    a = a != null ? a.concat([l]) : null, nn(4, 4, l0.bind(null, t, l), a);
  }
  function Pi() {
  }
  function a0(l, t) {
    var a = Bl();
    t = t === void 0 ? null : t;
    var e = a.memoizedState;
    return t !== null && Zi(t, e[1]) ? e[0] : (a.memoizedState = [l, t], l);
  }
  function e0(l, t) {
    var a = Bl();
    t = t === void 0 ? null : t;
    var e = a.memoizedState;
    if (t !== null && Zi(t, e[1])) return e[0];
    if (e = l(), Ga) {
      Pt(!0);
      try {
        l();
      } finally {
        Pt(!1);
      }
    }
    return a.memoizedState = [e, t], e;
  }
  function lc(l, t, a) {
    return a === void 0 || (Qt & 1073741824) !== 0 && (il & 261930) === 0 ? l.memoizedState = t : (l.memoizedState = a, l = tr(), W.lanes |= l, da |= l, a);
  }
  function u0(l, t, a, e) {
    return st(a, t) ? a : re.current !== null ? (l = lc(l, a, e), st(l, t) || (Xl = !0), l) : (Qt & 42) === 0 || (Qt & 1073741824) !== 0 && (il & 261930) === 0 ? (Xl = !0, l.memoizedState = a) : (l = tr(), W.lanes |= l, da |= l, t);
  }
  function n0(l, t, a, e, u) {
    var n = C.p;
    C.p = n !== 0 && 8 > n ? n : 8;
    var i = T.T, c = {};
    T.T = c, ec(l, !1, t, a);
    try {
      var r = u(), g = T.S;
      g !== null && g(c, r), r !== null && typeof r == "object" && typeof r.then == "function" ? Ie(l, t, bo(r, e), Et(l)) : Ie(l, t, e, Et(l));
    } catch (A) {
      Ie(l, t, {
        then: function() {
        },
        status: "rejected",
        reason: A
      }, Et());
    } finally {
      C.p = n, i !== null && c.types !== null && (i.types = c.types), T.T = i;
    }
  }
  function To() {
  }
  function tc(l, t, a, e) {
    if (l.tag !== 5) throw Error(s(476));
    var u = i0(l).queue;
    n0(l, u, t, X, a === null ? To : function() {
      return c0(l), a(e);
    });
  }
  function i0(l) {
    var t = l.memoizedState;
    if (t !== null) return t;
    t = {
      memoizedState: X,
      baseState: X,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: Zt,
        lastRenderedState: X
      },
      next: null
    };
    var a = {};
    return t.next = {
      memoizedState: a,
      baseState: a,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: Zt,
        lastRenderedState: a
      },
      next: null
    }, l.memoizedState = t, l = l.alternate, l !== null && (l.memoizedState = t), t;
  }
  function c0(l) {
    var t = i0(l);
    t.next === null && (t = l.alternate.memoizedState), Ie(l, t.next.queue, {}, Et());
  }
  function ac() {
    return kl(hu);
  }
  function f0() {
    return Bl().memoizedState;
  }
  function s0() {
    return Bl().memoizedState;
  }
  function Mo(l) {
    for (var t = l.return; t !== null; ) {
      switch (t.tag) {
        case 24:
        case 3:
          var a = Et();
          l = Ya(a);
          var e = qa(t, l, a);
          e !== null && (nt(e, t, a), we(e, t, a)), t = { cache: Ui() }, l.payload = t;
          return;
      }
      t = t.return;
    }
  }
  function Ao(l, t, a) {
    var e = Et();
    a = {
      lane: e,
      revertLane: 0,
      gesture: null,
      action: a,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, cn(l) ? d0(t, a) : (a = _i(l, t, a, e), a !== null && (nt(a, l, e), o0(a, t, e)));
  }
  function r0(l, t, a) {
    Ie(l, t, a, Et());
  }
  function Ie(l, t, a, e) {
    var u = {
      lane: e,
      revertLane: 0,
      gesture: null,
      action: a,
      hasEagerState: !1,
      eagerState: null,
      next: null
    };
    if (cn(l)) d0(t, u);
    else {
      var n = l.alternate;
      if (l.lanes === 0 && (n === null || n.lanes === 0) && (n = t.lastRenderedReducer, n !== null)) try {
        var i = t.lastRenderedState, c = n(i, a);
        if (u.hasEagerState = !0, u.eagerState = c, st(c, i)) return Xu(l, t, u, 0), pl === null && Gu(), !1;
      } catch {
      }
      if (a = _i(l, t, u, e), a !== null) return nt(a, l, e), o0(a, t, e), !0;
    }
    return !1;
  }
  function ec(l, t, a, e) {
    if (e = {
      lane: 2,
      revertLane: Cc(),
      gesture: null,
      action: e,
      hasEagerState: !1,
      eagerState: null,
      next: null
    }, cn(l)) {
      if (t) throw Error(s(479));
    } else t = _i(l, a, e, 2), t !== null && nt(t, l, 2);
  }
  function cn(l) {
    var t = l.alternate;
    return l === W || t !== null && t === W;
  }
  function d0(l, t) {
    de = Pu = !0;
    var a = l.pending;
    a === null ? t.next = t : (t.next = a.next, a.next = t), l.pending = t;
  }
  function o0(l, t, a) {
    if ((a & 4194048) !== 0) {
      var e = t.lanes;
      e &= l.pendingLanes, a |= e, t.lanes = a, yf(l, a);
    }
  }
  var Pe = {
    readContext: kl,
    use: an,
    useCallback: Ol,
    useContext: Ol,
    useEffect: Ol,
    useImperativeHandle: Ol,
    useLayoutEffect: Ol,
    useInsertionEffect: Ol,
    useMemo: Ol,
    useReducer: Ol,
    useRef: Ol,
    useState: Ol,
    useDebugValue: Ol,
    useDeferredValue: Ol,
    useTransition: Ol,
    useSyncExternalStore: Ol,
    useId: Ol,
    useHostTransitionStatus: Ol,
    useFormState: Ol,
    useActionState: Ol,
    useOptimistic: Ol,
    useMemoCache: Ol,
    useCacheRefresh: Ol
  };
  Pe.useEffectEvent = Ol;
  var v0 = {
    readContext: kl,
    use: an,
    useCallback: function(l, t) {
      return Il().memoizedState = [l, t === void 0 ? null : t], l;
    },
    useContext: kl,
    useEffect: Ws,
    useImperativeHandle: function(l, t, a) {
      a = a != null ? a.concat([l]) : null, un(4194308, 4, l0.bind(null, t, l), a);
    },
    useLayoutEffect: function(l, t) {
      return un(4194308, 4, l, t);
    },
    useInsertionEffect: function(l, t) {
      un(4, 2, l, t);
    },
    useMemo: function(l, t) {
      var a = Il();
      t = t === void 0 ? null : t;
      var e = l();
      if (Ga) {
        Pt(!0);
        try {
          l();
        } finally {
          Pt(!1);
        }
      }
      return a.memoizedState = [e, t], e;
    },
    useReducer: function(l, t, a) {
      var e = Il();
      if (a !== void 0) {
        var u = a(t);
        if (Ga) {
          Pt(!0);
          try {
            a(t);
          } finally {
            Pt(!1);
          }
        }
      } else u = t;
      return e.memoizedState = e.baseState = u, l = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: l,
        lastRenderedState: u
      }, e.queue = l, l = l.dispatch = Ao.bind(null, W, l), [e.memoizedState, l];
    },
    useRef: function(l) {
      var t = Il();
      return l = { current: l }, t.memoizedState = l;
    },
    useState: function(l) {
      l = Wi(l);
      var t = l.queue, a = r0.bind(null, W, t);
      return t.dispatch = a, [l.memoizedState, a];
    },
    useDebugValue: Pi,
    useDeferredValue: function(l, t) {
      return lc(Il(), l, t);
    },
    useTransition: function() {
      var l = Wi(!1);
      return l = n0.bind(null, W, l.queue, !0, !1), Il().memoizedState = l, [!1, l];
    },
    useSyncExternalStore: function(l, t, a) {
      var e = W, u = Il();
      if (fl) {
        if (a === void 0) throw Error(s(407));
        a = a();
      } else {
        if (a = t(), pl === null) throw Error(s(349));
        (il & 127) !== 0 || Rs(e, t, a);
      }
      u.memoizedState = a;
      var n = {
        value: a,
        getSnapshot: t
      };
      return u.queue = n, Ws(Bs.bind(null, e, n, l), [l]), e.flags |= 2048, ve(9, { destroy: void 0 }, Cs.bind(null, e, n, a, t), null), a;
    },
    useId: function() {
      var l = Il(), t = pl.identifierPrefix;
      if (fl) {
        var a = Dt, e = Ot;
        a = (e & ~(1 << 32 - ft(e) - 1)).toString(32) + a, t = "_" + t + "R_" + a, a = ln++, 0 < a && (t += "H" + a.toString(32)), t += "_";
      } else a = So++, t = "_" + t + "r_" + a.toString(32) + "_";
      return l.memoizedState = t;
    },
    useHostTransitionStatus: ac,
    useFormState: Ks,
    useActionState: Ks,
    useOptimistic: function(l) {
      var t = Il();
      t.memoizedState = t.baseState = l;
      var a = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: null,
        lastRenderedState: null
      };
      return t.queue = a, t = ec.bind(null, W, !0, a), a.dispatch = t, [l, t];
    },
    useMemoCache: wi,
    useCacheRefresh: function() {
      return Il().memoizedState = Mo.bind(null, W);
    },
    useEffectEvent: function(l) {
      var t = Il(), a = { impl: l };
      return t.memoizedState = a, function() {
        if ((vl & 2) !== 0) throw Error(s(440));
        return a.impl.apply(void 0, arguments);
      };
    }
  }, uc = {
    readContext: kl,
    use: an,
    useCallback: a0,
    useContext: kl,
    useEffect: Ii,
    useImperativeHandle: t0,
    useInsertionEffect: Is,
    useLayoutEffect: Ps,
    useMemo: e0,
    useReducer: en,
    useRef: $s,
    useState: function() {
      return en(Zt);
    },
    useDebugValue: Pi,
    useDeferredValue: function(l, t) {
      return u0(Bl(), Sl.memoizedState, l, t);
    },
    useTransition: function() {
      var l = en(Zt)[0], t = Bl().memoizedState;
      return [typeof l == "boolean" ? l : Fe(l), t];
    },
    useSyncExternalStore: Hs,
    useId: f0,
    useHostTransitionStatus: ac,
    useFormState: Js,
    useActionState: Js,
    useOptimistic: function(l, t) {
      return Gs(Bl(), Sl, l, t);
    },
    useMemoCache: wi,
    useCacheRefresh: s0
  };
  uc.useEffectEvent = Fs;
  var m0 = {
    readContext: kl,
    use: an,
    useCallback: a0,
    useContext: kl,
    useEffect: Ii,
    useImperativeHandle: t0,
    useInsertionEffect: Is,
    useLayoutEffect: Ps,
    useMemo: e0,
    useReducer: $i,
    useRef: $s,
    useState: function() {
      return $i(Zt);
    },
    useDebugValue: Pi,
    useDeferredValue: function(l, t) {
      var a = Bl();
      return Sl === null ? lc(a, l, t) : u0(a, Sl.memoizedState, l, t);
    },
    useTransition: function() {
      var l = $i(Zt)[0], t = Bl().memoizedState;
      return [typeof l == "boolean" ? l : Fe(l), t];
    },
    useSyncExternalStore: Hs,
    useId: f0,
    useHostTransitionStatus: ac,
    useFormState: ks,
    useActionState: ks,
    useOptimistic: function(l, t) {
      var a = Bl();
      return Sl !== null ? Gs(a, Sl, l, t) : (a.baseState = l, [l, a.queue.dispatch]);
    },
    useMemoCache: wi,
    useCacheRefresh: s0
  };
  m0.useEffectEvent = Fs;
  function nc(l, t, a, e) {
    t = l.memoizedState, a = a(e, t), a = a == null ? t : B({}, t, a), l.memoizedState = a, l.lanes === 0 && (l.updateQueue.baseState = a);
  }
  var ic = {
    enqueueSetState: function(l, t, a) {
      l = l._reactInternals;
      var e = Et(), u = Ya(e);
      u.payload = t, a != null && (u.callback = a), t = qa(l, u, e), t !== null && (nt(t, l, e), we(t, l, e));
    },
    enqueueReplaceState: function(l, t, a) {
      l = l._reactInternals;
      var e = Et(), u = Ya(e);
      u.tag = 1, u.payload = t, a != null && (u.callback = a), t = qa(l, u, e), t !== null && (nt(t, l, e), we(t, l, e));
    },
    enqueueForceUpdate: function(l, t) {
      l = l._reactInternals;
      var a = Et(), e = Ya(a);
      e.tag = 2, t != null && (e.callback = t), t = qa(l, e, a), t !== null && (nt(t, l, a), we(t, l, a));
    }
  };
  function h0(l, t, a, e, u, n, i) {
    return l = l.stateNode, typeof l.shouldComponentUpdate == "function" ? l.shouldComponentUpdate(e, n, i) : t.prototype && t.prototype.isPureReactComponent ? !Ge(a, e) || !Ge(u, n) : !0;
  }
  function y0(l, t, a, e) {
    l = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(a, e), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(a, e), t.state !== l && ic.enqueueReplaceState(t, t.state, null);
  }
  function Xa(l, t) {
    var a = t;
    if ("ref" in t) {
      a = {};
      for (var e in t) e !== "ref" && (a[e] = t[e]);
    }
    if (l = l.defaultProps) {
      a === t && (a = B({}, a));
      for (var u in l) a[u] === void 0 && (a[u] = l[u]);
    }
    return a;
  }
  function No(l) {
    qu(l);
  }
  function jo(l) {
    console.error(l);
  }
  function Oo(l) {
    qu(l);
  }
  function fn(l, t) {
    try {
      var a = l.onUncaughtError;
      a(t.value, { componentStack: t.stack });
    } catch (e) {
      setTimeout(function() {
        throw e;
      });
    }
  }
  function g0(l, t, a) {
    try {
      var e = l.onCaughtError;
      e(a.value, {
        componentStack: a.stack,
        errorBoundary: t.tag === 1 ? t.stateNode : null
      });
    } catch (u) {
      setTimeout(function() {
        throw u;
      });
    }
  }
  function cc(l, t, a) {
    return a = Ya(a), a.tag = 3, a.payload = { element: null }, a.callback = function() {
      fn(l, t);
    }, a;
  }
  function b0(l) {
    return l = Ya(l), l.tag = 3, l;
  }
  function S0(l, t, a, e) {
    var u = a.type.getDerivedStateFromError;
    if (typeof u == "function") {
      var n = e.value;
      l.payload = function() {
        return u(n);
      }, l.callback = function() {
        g0(t, a, e);
      };
    }
    var i = a.stateNode;
    i !== null && typeof i.componentDidCatch == "function" && (l.callback = function() {
      g0(t, a, e), typeof u != "function" && (oa === null ? oa = /* @__PURE__ */ new Set([this]) : oa.add(this));
      var c = e.stack;
      this.componentDidCatch(e.value, { componentStack: c !== null ? c : "" });
    });
  }
  function Do(l, t, a, e, u) {
    if (a.flags |= 32768, e !== null && typeof e == "object" && typeof e.then == "function") {
      if (t = a.alternate, t !== null && ne(t, a, u, !0), a = dt.current, a !== null) {
        switch (a.tag) {
          case 31:
          case 13:
            return pt === null ? _n() : a.alternate === null && Dl === 0 && (Dl = 3), a.flags &= -257, a.flags |= 65536, a.lanes = u, e === ku ? a.flags |= 16384 : (t = a.updateQueue, t === null ? a.updateQueue = /* @__PURE__ */ new Set([e]) : t.add(e), xc(l, e, u)), !1;
          case 22:
            return a.flags |= 65536, e === ku ? a.flags |= 16384 : (t = a.updateQueue, t === null ? (t = {
              transitions: null,
              markerInstances: null,
              retryQueue: /* @__PURE__ */ new Set([e])
            }, a.updateQueue = t) : (a = t.retryQueue, a === null ? t.retryQueue = /* @__PURE__ */ new Set([e]) : a.add(e)), xc(l, e, u)), !1;
        }
        throw Error(s(435, a.tag));
      }
      return xc(l, e, u), _n(), !1;
    }
    if (fl) return t = dt.current, t !== null ? ((t.flags & 65536) === 0 && (t.flags |= 256), t.flags |= 65536, t.lanes = u, e !== Ai && (l = Error(s(422), { cause: e }), Ze(bt(l, a)))) : (e !== Ai && (t = Error(s(423), { cause: e }), Ze(bt(t, a))), l = l.current.alternate, l.flags |= 65536, u &= -u, l.lanes |= u, e = bt(e, a), u = cc(l.stateNode, e, u), Yi(l, u), Dl !== 4 && (Dl = 2)), !1;
    var n = Error(s(520), { cause: e });
    if (n = bt(n, a), cu === null ? cu = [n] : cu.push(n), Dl !== 4 && (Dl = 2), t === null) return !0;
    e = bt(e, a), a = t;
    do {
      switch (a.tag) {
        case 3:
          return a.flags |= 65536, l = u & -u, a.lanes |= l, l = cc(a.stateNode, e, l), Yi(a, l), !1;
        case 1:
          if (t = a.type, n = a.stateNode, (a.flags & 128) === 0 && (typeof t.getDerivedStateFromError == "function" || n !== null && typeof n.componentDidCatch == "function" && (oa === null || !oa.has(n)))) return a.flags |= 65536, u &= -u, a.lanes |= u, u = b0(u), S0(u, l, a, e), Yi(a, u), !1;
      }
      a = a.return;
    } while (a !== null);
    return !1;
  }
  var fc = Error(s(461)), Xl = !1;
  function $l(l, t, a, e) {
    t.child = l === null ? As(t, null, a, e) : Ba(t, l.child, a, e);
  }
  function _0(l, t, a, e, u) {
    a = a.render;
    var n = t.ref;
    if ("ref" in e) {
      var i = {};
      for (var c in e) c !== "ref" && (i[c] = e[c]);
    } else i = e;
    return xa(t), e = Li(l, t, a, i, n, u), c = Vi(), l !== null && !Xl ? (Ki(l, t, u), Lt(l, t, u)) : (fl && c && Ti(t), t.flags |= 1, $l(l, t, e, u), t.child);
  }
  function z0(l, t, a, e, u) {
    if (l === null) {
      var n = a.type;
      return typeof n == "function" && !zi(n) && n.defaultProps === void 0 && a.compare === null ? (t.tag = 15, t.type = n, p0(l, t, n, e, u)) : (l = Zu(a.type, null, e, t, t.mode, u), l.ref = t.ref, l.return = t, t.child = l);
    }
    if (n = l.child, !yc(l, u)) {
      var i = n.memoizedProps;
      if (a = a.compare, a = a !== null ? a : Ge, a(i, e) && l.ref === t.ref) return Lt(l, t, u);
    }
    return t.flags |= 1, l = Yt(n, e), l.ref = t.ref, l.return = t, t.child = l;
  }
  function p0(l, t, a, e, u) {
    if (l !== null) {
      var n = l.memoizedProps;
      if (Ge(n, e) && l.ref === t.ref) if (Xl = !1, t.pendingProps = e = n, yc(l, u)) (l.flags & 131072) !== 0 && (Xl = !0);
      else return t.lanes = l.lanes, Lt(l, t, u);
    }
    return sc(l, t, a, e, u);
  }
  function E0(l, t, a, e) {
    var u = e.children, n = l !== null ? l.memoizedState : null;
    if (l === null && t.stateNode === null && (t.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), e.mode === "hidden") {
      if ((t.flags & 128) !== 0) {
        if (n = n !== null ? n.baseLanes | a : a, l !== null) {
          for (e = t.child = l.child, u = 0; e !== null; ) u = u | e.lanes | e.childLanes, e = e.sibling;
          e = u & ~n;
        } else e = 0, t.child = null;
        return T0(l, t, n, a, e);
      }
      if ((a & 536870912) !== 0) t.memoizedState = {
        baseLanes: 0,
        cachePool: null
      }, l !== null && Ju(t, n !== null ? n.cachePool : null), n !== null ? Os(t, n) : Gi(), Ds(t);
      else return e = t.lanes = 536870912, T0(l, t, n !== null ? n.baseLanes | a : a, a, e);
    } else n !== null ? (Ju(t, n.cachePool), Os(t, n), fa(t), t.memoizedState = null) : (l !== null && Ju(t, null), Gi(), fa(t));
    return $l(l, t, u, a), t.child;
  }
  function lu(l, t) {
    return l !== null && l.tag === 22 || t.stateNode !== null || (t.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), t.sibling;
  }
  function T0(l, t, a, e, u) {
    var n = Hi();
    return n = n === null ? null : {
      parent: ql._currentValue,
      pool: n
    }, t.memoizedState = {
      baseLanes: a,
      cachePool: n
    }, l !== null && Ju(t, null), Gi(), Ds(t), l !== null && ne(l, t, e, !0), t.childLanes = u, null;
  }
  function sn(l, t) {
    return t = dn({
      mode: t.mode,
      children: t.children
    }, l.mode), t.ref = l.ref, l.child = t, t.return = l, t;
  }
  function M0(l, t, a) {
    return Ba(t, l.child, null, a), l = sn(t, t.pendingProps), l.flags |= 2, ot(t), t.memoizedState = null, l;
  }
  function Uo(l, t, a) {
    var e = t.pendingProps, u = (t.flags & 128) !== 0;
    if (t.flags &= -129, l === null) {
      if (fl) {
        if (e.mode === "hidden") return l = sn(t, e), t.lanes = 536870912, lu(null, l);
        if (Qi(t), (l = Ml) ? (l = qr(l, zt), l = l !== null && l.data === "&" ? l : null, l !== null && (t.memoizedState = {
          dehydrated: l,
          treeContext: aa !== null ? {
            id: Ot,
            overflow: Dt
          } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, a = ds(l), a.return = t, t.child = a, wl = t, Ml = null)) : l = null, l === null) throw ua(t);
        return t.lanes = 536870912, null;
      }
      return sn(t, e);
    }
    var n = l.memoizedState;
    if (n !== null) {
      var i = n.dehydrated;
      if (Qi(t), u) if (t.flags & 256) t.flags &= -257, t = M0(l, t, a);
      else if (t.memoizedState !== null) t.child = l.child, t.flags |= 128, t = null;
      else throw Error(s(558));
      else if (Xl || ne(l, t, a, !1), u = (a & l.childLanes) !== 0, Xl || u) {
        if (e = pl, e !== null && (i = gf(e, a), i !== 0 && i !== n.retryLane)) throw n.retryLane = i, ja(l, i), nt(e, l, i), fc;
        _n(), t = M0(l, t, a);
      } else l = n.treeContext, Ml = Tt(i.nextSibling), wl = t, fl = !0, ea = null, zt = !1, l !== null && ms(t, l), t = sn(t, e), t.flags |= 4096;
      return t;
    }
    return l = Yt(l.child, {
      mode: e.mode,
      children: e.children
    }), l.ref = t.ref, t.child = l, l.return = t, l;
  }
  function rn(l, t) {
    var a = t.ref;
    if (a === null) l !== null && l.ref !== null && (t.flags |= 4194816);
    else {
      if (typeof a != "function" && typeof a != "object") throw Error(s(284));
      (l === null || l.ref !== a) && (t.flags |= 4194816);
    }
  }
  function sc(l, t, a, e, u) {
    return xa(t), a = Li(l, t, a, e, void 0, u), e = Vi(), l !== null && !Xl ? (Ki(l, t, u), Lt(l, t, u)) : (fl && e && Ti(t), t.flags |= 1, $l(l, t, a, u), t.child);
  }
  function A0(l, t, a, e, u, n) {
    return xa(t), t.updateQueue = null, a = xs(t, e, a, u), Us(l), e = Vi(), l !== null && !Xl ? (Ki(l, t, n), Lt(l, t, n)) : (fl && e && Ti(t), t.flags |= 1, $l(l, t, a, n), t.child);
  }
  function N0(l, t, a, e, u) {
    if (xa(t), t.stateNode === null) {
      var n = te, i = a.contextType;
      typeof i == "object" && i !== null && (n = kl(i)), n = new a(e, n), t.memoizedState = n.state !== null && n.state !== void 0 ? n.state : null, n.updater = ic, t.stateNode = n, n._reactInternals = t, n = t.stateNode, n.props = e, n.state = t.memoizedState, n.refs = {}, Ci(t), i = a.contextType, n.context = typeof i == "object" && i !== null ? kl(i) : te, n.state = t.memoizedState, i = a.getDerivedStateFromProps, typeof i == "function" && (nc(t, a, i, e), n.state = t.memoizedState), typeof a.getDerivedStateFromProps == "function" || typeof n.getSnapshotBeforeUpdate == "function" || typeof n.UNSAFE_componentWillMount != "function" && typeof n.componentWillMount != "function" || (i = n.state, typeof n.componentWillMount == "function" && n.componentWillMount(), typeof n.UNSAFE_componentWillMount == "function" && n.UNSAFE_componentWillMount(), i !== n.state && ic.enqueueReplaceState(n, n.state, null), $e(t, e, n, u), ke(), n.state = t.memoizedState), typeof n.componentDidMount == "function" && (t.flags |= 4194308), e = !0;
    } else if (l === null) {
      n = t.stateNode;
      var c = t.memoizedProps, r = Xa(a, c);
      n.props = r;
      var g = n.context, A = a.contextType;
      i = te, typeof A == "object" && A !== null && (i = kl(A));
      var j = a.getDerivedStateFromProps;
      A = typeof j == "function" || typeof n.getSnapshotBeforeUpdate == "function", c = t.pendingProps !== c, A || typeof n.UNSAFE_componentWillReceiveProps != "function" && typeof n.componentWillReceiveProps != "function" || (c || g !== i) && y0(t, n, e, i), ia = !1;
      var b = t.memoizedState;
      n.state = b, $e(t, e, n, u), ke(), g = t.memoizedState, c || b !== g || ia ? (typeof j == "function" && (nc(t, a, j, e), g = t.memoizedState), (r = ia || h0(t, a, r, e, b, g, i)) ? (A || typeof n.UNSAFE_componentWillMount != "function" && typeof n.componentWillMount != "function" || (typeof n.componentWillMount == "function" && n.componentWillMount(), typeof n.UNSAFE_componentWillMount == "function" && n.UNSAFE_componentWillMount()), typeof n.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof n.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = e, t.memoizedState = g), n.props = e, n.state = g, n.context = i, e = r) : (typeof n.componentDidMount == "function" && (t.flags |= 4194308), e = !1);
    } else {
      n = t.stateNode, Bi(l, t), i = t.memoizedProps, A = Xa(a, i), n.props = A, j = t.pendingProps, b = n.context, g = a.contextType, r = te, typeof g == "object" && g !== null && (r = kl(g)), c = a.getDerivedStateFromProps, (g = typeof c == "function" || typeof n.getSnapshotBeforeUpdate == "function") || typeof n.UNSAFE_componentWillReceiveProps != "function" && typeof n.componentWillReceiveProps != "function" || (i !== j || b !== r) && y0(t, n, e, r), ia = !1, b = t.memoizedState, n.state = b, $e(t, e, n, u), ke();
      var z = t.memoizedState;
      i !== j || b !== z || ia || l !== null && l.dependencies !== null && Vu(l.dependencies) ? (typeof c == "function" && (nc(t, a, c, e), z = t.memoizedState), (A = ia || h0(t, a, A, e, b, z, r) || l !== null && l.dependencies !== null && Vu(l.dependencies)) ? (g || typeof n.UNSAFE_componentWillUpdate != "function" && typeof n.componentWillUpdate != "function" || (typeof n.componentWillUpdate == "function" && n.componentWillUpdate(e, z, r), typeof n.UNSAFE_componentWillUpdate == "function" && n.UNSAFE_componentWillUpdate(e, z, r)), typeof n.componentDidUpdate == "function" && (t.flags |= 4), typeof n.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof n.componentDidUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 4), typeof n.getSnapshotBeforeUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 1024), t.memoizedProps = e, t.memoizedState = z), n.props = e, n.state = z, n.context = r, e = A) : (typeof n.componentDidUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 4), typeof n.getSnapshotBeforeUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 1024), e = !1);
    }
    return n = e, rn(l, t), e = (t.flags & 128) !== 0, n || e ? (n = t.stateNode, a = e && typeof a.getDerivedStateFromError != "function" ? null : n.render(), t.flags |= 1, l !== null && e ? (t.child = Ba(t, l.child, null, u), t.child = Ba(t, null, a, u)) : $l(l, t, a, u), t.memoizedState = n.state, l = t.child) : l = Lt(l, t, u), l;
  }
  function j0(l, t, a, e) {
    return Da(), t.flags |= 256, $l(l, t, a, e), t.child;
  }
  var rc = {
    dehydrated: null,
    treeContext: null,
    retryLane: 0,
    hydrationErrors: null
  };
  function dc(l) {
    return {
      baseLanes: l,
      cachePool: _s()
    };
  }
  function oc(l, t, a) {
    return l = l !== null ? l.childLanes & ~a : 0, t && (l |= mt), l;
  }
  function O0(l, t, a) {
    var e = t.pendingProps, u = !1, n = (t.flags & 128) !== 0, i;
    if ((i = n) || (i = l !== null && l.memoizedState === null ? !1 : (Cl.current & 2) !== 0), i && (u = !0, t.flags &= -129), i = (t.flags & 32) !== 0, t.flags &= -33, l === null) {
      if (fl) {
        if (u ? ca(t) : fa(t), (l = Ml) ? (l = qr(l, zt), l = l !== null && l.data !== "&" ? l : null, l !== null && (t.memoizedState = {
          dehydrated: l,
          treeContext: aa !== null ? {
            id: Ot,
            overflow: Dt
          } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, a = ds(l), a.return = t, t.child = a, wl = t, Ml = null)) : l = null, l === null) throw ua(t);
        return wc(l) ? t.lanes = 32 : t.lanes = 536870912, null;
      }
      var c = e.children;
      return e = e.fallback, u ? (fa(t), u = t.mode, c = dn({
        mode: "hidden",
        children: c
      }, u), e = Oa(e, u, a, null), c.return = t, e.return = t, c.sibling = e, t.child = c, e = t.child, e.memoizedState = dc(a), e.childLanes = oc(l, i, a), t.memoizedState = rc, lu(null, e)) : (ca(t), vc(t, c));
    }
    var r = l.memoizedState;
    if (r !== null && (c = r.dehydrated, c !== null)) {
      if (n) t.flags & 256 ? (ca(t), t.flags &= -257, t = mc(l, t, a)) : t.memoizedState !== null ? (fa(t), t.child = l.child, t.flags |= 128, t = null) : (fa(t), c = e.fallback, u = t.mode, e = dn({
        mode: "visible",
        children: e.children
      }, u), c = Oa(c, u, a, null), c.flags |= 2, e.return = t, c.return = t, e.sibling = c, t.child = e, Ba(t, l.child, null, a), e = t.child, e.memoizedState = dc(a), e.childLanes = oc(l, i, a), t.memoizedState = rc, t = lu(null, e));
      else if (ca(t), wc(c)) {
        if (i = c.nextSibling && c.nextSibling.dataset, i) var g = i.dgst;
        i = g, e = Error(s(419)), e.stack = "", e.digest = i, Ze({
          value: e,
          source: null,
          stack: null
        }), t = mc(l, t, a);
      } else if (Xl || ne(l, t, a, !1), i = (a & l.childLanes) !== 0, Xl || i) {
        if (i = pl, i !== null && (e = gf(i, a), e !== 0 && e !== r.retryLane)) throw r.retryLane = e, ja(l, e), nt(i, l, e), fc;
        Jc(c) || _n(), t = mc(l, t, a);
      } else Jc(c) ? (t.flags |= 192, t.child = l.child, t = null) : (l = r.treeContext, Ml = Tt(c.nextSibling), wl = t, fl = !0, ea = null, zt = !1, l !== null && ms(t, l), t = vc(t, e.children), t.flags |= 4096);
      return t;
    }
    return u ? (fa(t), c = e.fallback, u = t.mode, r = l.child, g = r.sibling, e = Yt(r, {
      mode: "hidden",
      children: e.children
    }), e.subtreeFlags = r.subtreeFlags & 65011712, g !== null ? c = Yt(g, c) : (c = Oa(c, u, a, null), c.flags |= 2), c.return = t, e.return = t, e.sibling = c, t.child = e, lu(null, e), e = t.child, c = l.child.memoizedState, c === null ? c = dc(a) : (u = c.cachePool, u !== null ? (r = ql._currentValue, u = u.parent !== r ? {
      parent: r,
      pool: r
    } : u) : u = _s(), c = {
      baseLanes: c.baseLanes | a,
      cachePool: u
    }), e.memoizedState = c, e.childLanes = oc(l, i, a), t.memoizedState = rc, lu(l.child, e)) : (ca(t), a = l.child, l = a.sibling, a = Yt(a, {
      mode: "visible",
      children: e.children
    }), a.return = t, a.sibling = null, l !== null && (i = t.deletions, i === null ? (t.deletions = [l], t.flags |= 16) : i.push(l)), t.child = a, t.memoizedState = null, a);
  }
  function vc(l, t) {
    return t = dn({
      mode: "visible",
      children: t
    }, l.mode), t.return = l, l.child = t;
  }
  function dn(l, t) {
    return l = rt(22, l, null, t), l.lanes = 0, l;
  }
  function mc(l, t, a) {
    return Ba(t, l.child, null, a), l = vc(t, t.pendingProps.children), l.flags |= 2, t.memoizedState = null, l;
  }
  function D0(l, t, a) {
    l.lanes |= t;
    var e = l.alternate;
    e !== null && (e.lanes |= t), Oi(l.return, t, a);
  }
  function hc(l, t, a, e, u, n) {
    var i = l.memoizedState;
    i === null ? l.memoizedState = {
      isBackwards: t,
      rendering: null,
      renderingStartTime: 0,
      last: e,
      tail: a,
      tailMode: u,
      treeForkCount: n
    } : (i.isBackwards = t, i.rendering = null, i.renderingStartTime = 0, i.last = e, i.tail = a, i.tailMode = u, i.treeForkCount = n);
  }
  function U0(l, t, a) {
    var e = t.pendingProps, u = e.revealOrder, n = e.tail;
    e = e.children;
    var i = Cl.current, c = (i & 2) !== 0;
    if (c ? (i = i & 1 | 2, t.flags |= 128) : i &= 1, q(Cl, i), $l(l, t, e, a), e = fl ? Qe : 0, !c && l !== null && (l.flags & 128) !== 0) l: for (l = t.child; l !== null; ) {
      if (l.tag === 13) l.memoizedState !== null && D0(l, a, t);
      else if (l.tag === 19) D0(l, a, t);
      else if (l.child !== null) {
        l.child.return = l, l = l.child;
        continue;
      }
      if (l === t) break l;
      for (; l.sibling === null; ) {
        if (l.return === null || l.return === t) break l;
        l = l.return;
      }
      l.sibling.return = l.return, l = l.sibling;
    }
    switch (u) {
      case "forwards":
        for (a = t.child, u = null; a !== null; ) l = a.alternate, l !== null && Iu(l) === null && (u = a), a = a.sibling;
        a = u, a === null ? (u = t.child, t.child = null) : (u = a.sibling, a.sibling = null), hc(t, !1, u, a, n, e);
        break;
      case "backwards":
      case "unstable_legacy-backwards":
        for (a = null, u = t.child, t.child = null; u !== null; ) {
          if (l = u.alternate, l !== null && Iu(l) === null) {
            t.child = u;
            break;
          }
          l = u.sibling, u.sibling = a, a = u, u = l;
        }
        hc(t, !0, a, null, n, e);
        break;
      case "together":
        hc(t, !1, null, null, void 0, e);
        break;
      default:
        t.memoizedState = null;
    }
    return t.child;
  }
  function Lt(l, t, a) {
    if (l !== null && (t.dependencies = l.dependencies), da |= t.lanes, (a & t.childLanes) === 0) if (l !== null) {
      if (ne(l, t, a, !1), (a & t.childLanes) === 0) return null;
    } else return null;
    if (l !== null && t.child !== l.child) throw Error(s(153));
    if (t.child !== null) {
      for (l = t.child, a = Yt(l, l.pendingProps), t.child = a, a.return = t; l.sibling !== null; ) l = l.sibling, a = a.sibling = Yt(l, l.pendingProps), a.return = t;
      a.sibling = null;
    }
    return t.child;
  }
  function yc(l, t) {
    return (l.lanes & t) !== 0 ? !0 : (l = l.dependencies, !!(l !== null && Vu(l)));
  }
  function xo(l, t, a) {
    switch (t.tag) {
      case 3:
        Fl(t, t.stateNode.containerInfo), na(t, ql, l.memoizedState.cache), Da();
        break;
      case 27:
      case 5:
        Ae(t);
        break;
      case 4:
        Fl(t, t.stateNode.containerInfo);
        break;
      case 10:
        na(t, t.type, t.memoizedProps.value);
        break;
      case 31:
        if (t.memoizedState !== null) return t.flags |= 128, Qi(t), null;
        break;
      case 13:
        var e = t.memoizedState;
        if (e !== null)
          return e.dehydrated !== null ? (ca(t), t.flags |= 128, null) : (a & t.child.childLanes) !== 0 ? O0(l, t, a) : (ca(t), l = Lt(l, t, a), l !== null ? l.sibling : null);
        ca(t);
        break;
      case 19:
        var u = (l.flags & 128) !== 0;
        if (e = (a & t.childLanes) !== 0, e || (ne(l, t, a, !1), e = (a & t.childLanes) !== 0), u) {
          if (e) return U0(l, t, a);
          t.flags |= 128;
        }
        if (u = t.memoizedState, u !== null && (u.rendering = null, u.tail = null, u.lastEffect = null), q(Cl, Cl.current), e) break;
        return null;
      case 22:
        return t.lanes = 0, E0(l, t, a, t.pendingProps);
      case 24:
        na(t, ql, l.memoizedState.cache);
    }
    return Lt(l, t, a);
  }
  function x0(l, t, a) {
    if (l !== null) if (l.memoizedProps !== t.pendingProps) Xl = !0;
    else {
      if (!yc(l, a) && (t.flags & 128) === 0) return Xl = !1, xo(l, t, a);
      Xl = (l.flags & 131072) !== 0;
    }
    else Xl = !1, fl && (t.flags & 1048576) !== 0 && vs(t, Qe, t.index);
    switch (t.lanes = 0, t.tag) {
      case 16:
        l: {
          var e = t.pendingProps;
          if (l = Ra(t.elementType), t.type = l, typeof l == "function") zi(l) ? (e = Xa(l, e), t.tag = 1, t = N0(null, t, l, e, a)) : (t.tag = 0, t = sc(null, t, l, e, a));
          else {
            if (l != null) {
              var u = l.$$typeof;
              if (u === P) {
                t.tag = 11, t = _0(null, t, l, e, a);
                break l;
              } else if (u === $) {
                t.tag = 14, t = z0(null, t, l, e, a);
                break l;
              }
            }
            throw t = Y(l) || l, Error(s(306, t, ""));
          }
        }
        return t;
      case 0:
        return sc(l, t, t.type, t.pendingProps, a);
      case 1:
        return e = t.type, u = Xa(e, t.pendingProps), N0(l, t, e, u, a);
      case 3:
        l: {
          if (Fl(t, t.stateNode.containerInfo), l === null) throw Error(s(387));
          e = t.pendingProps;
          var n = t.memoizedState;
          u = n.element, Bi(l, t), $e(t, e, null, a);
          var i = t.memoizedState;
          if (e = i.cache, na(t, ql, e), e !== n.cache && Di(t, [ql], a, !0), ke(), e = i.element, n.isDehydrated) if (n = {
            element: e,
            isDehydrated: !1,
            cache: i.cache
          }, t.updateQueue.baseState = n, t.memoizedState = n, t.flags & 256) {
            t = j0(l, t, e, a);
            break l;
          } else if (e !== u) {
            u = bt(Error(s(424)), t), Ze(u), t = j0(l, t, e, a);
            break l;
          } else {
            switch (l = t.stateNode.containerInfo, l.nodeType) {
              case 9:
                l = l.body;
                break;
              default:
                l = l.nodeName === "HTML" ? l.ownerDocument.body : l;
            }
            for (Ml = Tt(l.firstChild), wl = t, fl = !0, ea = null, zt = !0, a = As(t, null, e, a), t.child = a; a; ) a.flags = a.flags & -3 | 4096, a = a.sibling;
          }
          else {
            if (Da(), e === u) {
              t = Lt(l, t, a);
              break l;
            }
            $l(l, t, e, a);
          }
          t = t.child;
        }
        return t;
      case 26:
        return rn(l, t), l === null ? (a = Vr(t.type, null, t.pendingProps, null)) ? t.memoizedState = a : fl || (a = t.type, l = t.pendingProps, e = Nn(al.current).createElement(a), e[Jl] = t, e[Pl] = l, Wl(e, a, l), Vl(e), t.stateNode = e) : t.memoizedState = Vr(t.type, l.memoizedProps, t.pendingProps, l.memoizedState), null;
      case 27:
        return Ae(t), l === null && fl && (e = t.stateNode = Qr(t.type, t.pendingProps, al.current), wl = t, zt = !0, u = Ml, ya(t.type) ? (kc = u, Ml = Tt(e.firstChild)) : Ml = u), $l(l, t, t.pendingProps.children, a), rn(l, t), l === null && (t.flags |= 4194304), t.child;
      case 5:
        return l === null && fl && ((u = e = Ml) && (e = iv(e, t.type, t.pendingProps, zt), e !== null ? (t.stateNode = e, wl = t, Ml = Tt(e.firstChild), zt = !1, u = !0) : u = !1), u || ua(t)), Ae(t), u = t.type, n = t.pendingProps, i = l !== null ? l.memoizedProps : null, e = n.children, Lc(u, n) ? e = null : i !== null && Lc(u, i) && (t.flags |= 32), t.memoizedState !== null && (u = Li(l, t, _o, null, null, a), hu._currentValue = u), rn(l, t), $l(l, t, e, a), t.child;
      case 6:
        return l === null && fl && ((l = a = Ml) && (a = cv(a, t.pendingProps, zt), a !== null ? (t.stateNode = a, wl = t, Ml = null, l = !0) : l = !1), l || ua(t)), null;
      case 13:
        return O0(l, t, a);
      case 4:
        return Fl(t, t.stateNode.containerInfo), e = t.pendingProps, l === null ? t.child = Ba(t, null, e, a) : $l(l, t, e, a), t.child;
      case 11:
        return _0(l, t, t.type, t.pendingProps, a);
      case 7:
        return $l(l, t, t.pendingProps, a), t.child;
      case 8:
        return $l(l, t, t.pendingProps.children, a), t.child;
      case 12:
        return $l(l, t, t.pendingProps.children, a), t.child;
      case 10:
        return e = t.pendingProps, na(t, t.type, e.value), $l(l, t, e.children, a), t.child;
      case 9:
        return u = t.type._context, e = t.pendingProps.children, xa(t), u = kl(u), e = e(u), t.flags |= 1, $l(l, t, e, a), t.child;
      case 14:
        return z0(l, t, t.type, t.pendingProps, a);
      case 15:
        return p0(l, t, t.type, t.pendingProps, a);
      case 19:
        return U0(l, t, a);
      case 31:
        return Uo(l, t, a);
      case 22:
        return E0(l, t, a, t.pendingProps);
      case 24:
        return xa(t), e = kl(ql), l === null ? (u = Hi(), u === null && (u = pl, n = Ui(), u.pooledCache = n, n.refCount++, n !== null && (u.pooledCacheLanes |= a), u = n), t.memoizedState = {
          parent: e,
          cache: u
        }, Ci(t), na(t, ql, u)) : ((l.lanes & a) !== 0 && (Bi(l, t), $e(t, null, null, a), ke()), u = l.memoizedState, n = t.memoizedState, u.parent !== e ? (u = {
          parent: e,
          cache: e
        }, t.memoizedState = u, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = u), na(t, ql, e)) : (e = n.cache, na(t, ql, e), e !== u.cache && Di(t, [ql], a, !0))), $l(l, t, t.pendingProps.children, a), t.child;
      case 29:
        throw t.pendingProps;
    }
    throw Error(s(156, t.tag));
  }
  function Vt(l) {
    l.flags |= 4;
  }
  function gc(l, t, a, e, u) {
    if ((t = (l.mode & 32) !== 0) && (t = !1), t) {
      if (l.flags |= 16777216, (u & 335544128) === u) if (l.stateNode.complete) l.flags |= 8192;
      else if (nr()) l.flags |= 8192;
      else throw Ca = ku, Ri;
    } else l.flags &= -16777217;
  }
  function H0(l, t) {
    if (t.type !== "stylesheet" || (t.state.loading & 4) !== 0) l.flags &= -16777217;
    else if (l.flags |= 16777216, !$r(t)) if (nr()) l.flags |= 8192;
    else throw Ca = ku, Ri;
  }
  function on(l, t) {
    t !== null && (l.flags |= 4), l.flags & 16384 && (t = l.tag !== 22 ? mf() : 536870912, l.lanes |= t, ge |= t);
  }
  function tu(l, t) {
    if (!fl) switch (l.tailMode) {
      case "hidden":
        t = l.tail;
        for (var a = null; t !== null; ) t.alternate !== null && (a = t), t = t.sibling;
        a === null ? l.tail = null : a.sibling = null;
        break;
      case "collapsed":
        a = l.tail;
        for (var e = null; a !== null; ) a.alternate !== null && (e = a), a = a.sibling;
        e === null ? t || l.tail === null ? l.tail = null : l.tail.sibling = null : e.sibling = null;
    }
  }
  function Al(l) {
    var t = l.alternate !== null && l.alternate.child === l.child, a = 0, e = 0;
    if (t) for (var u = l.child; u !== null; ) a |= u.lanes | u.childLanes, e |= u.subtreeFlags & 65011712, e |= u.flags & 65011712, u.return = l, u = u.sibling;
    else for (u = l.child; u !== null; ) a |= u.lanes | u.childLanes, e |= u.subtreeFlags, e |= u.flags, u.return = l, u = u.sibling;
    return l.subtreeFlags |= e, l.childLanes = a, t;
  }
  function Ho(l, t, a) {
    var e = t.pendingProps;
    switch (Mi(t), t.tag) {
      case 16:
      case 15:
      case 0:
      case 11:
      case 7:
      case 8:
      case 12:
      case 9:
      case 14:
        return Al(t), null;
      case 1:
        return Al(t), null;
      case 3:
        return a = t.stateNode, e = null, l !== null && (e = l.memoizedState.cache), t.memoizedState.cache !== e && (t.flags |= 2048), Xt(ql), Rl(), a.pendingContext && (a.context = a.pendingContext, a.pendingContext = null), (l === null || l.child === null) && (ue(t) ? Vt(t) : l === null || l.memoizedState.isDehydrated && (t.flags & 256) === 0 || (t.flags |= 1024, Ni())), Al(t), null;
      case 26:
        var u = t.type, n = t.memoizedState;
        return l === null ? (Vt(t), n !== null ? (Al(t), H0(t, n)) : (Al(t), gc(t, u, null, e, a))) : n ? n !== l.memoizedState ? (Vt(t), Al(t), H0(t, n)) : (Al(t), t.flags &= -16777217) : (l = l.memoizedProps, l !== e && Vt(t), Al(t), gc(t, u, l, e, a)), null;
      case 27:
        if (zu(t), a = al.current, u = t.type, l !== null && t.stateNode != null) l.memoizedProps !== e && Vt(t);
        else {
          if (!e) {
            if (t.stateNode === null) throw Error(s(166));
            return Al(t), null;
          }
          l = L.current, ue(t) ? hs(t, l) : (l = Qr(u, e, a), t.stateNode = l, Vt(t));
        }
        return Al(t), null;
      case 5:
        if (zu(t), u = t.type, l !== null && t.stateNode != null) l.memoizedProps !== e && Vt(t);
        else {
          if (!e) {
            if (t.stateNode === null) throw Error(s(166));
            return Al(t), null;
          }
          if (n = L.current, ue(t)) hs(t, n);
          else {
            var i = Nn(al.current);
            switch (n) {
              case 1:
                n = i.createElementNS("http://www.w3.org/2000/svg", u);
                break;
              case 2:
                n = i.createElementNS("http://www.w3.org/1998/Math/MathML", u);
                break;
              default:
                switch (u) {
                  case "svg":
                    n = i.createElementNS("http://www.w3.org/2000/svg", u);
                    break;
                  case "math":
                    n = i.createElementNS("http://www.w3.org/1998/Math/MathML", u);
                    break;
                  case "script":
                    n = i.createElement("div"), n.innerHTML = "<script><\/script>", n = n.removeChild(n.firstChild);
                    break;
                  case "select":
                    n = typeof e.is == "string" ? i.createElement("select", { is: e.is }) : i.createElement("select"), e.multiple ? n.multiple = !0 : e.size && (n.size = e.size);
                    break;
                  default:
                    n = typeof e.is == "string" ? i.createElement(u, { is: e.is }) : i.createElement(u);
                }
            }
            n[Jl] = t, n[Pl] = e;
            l: for (i = t.child; i !== null; ) {
              if (i.tag === 5 || i.tag === 6) n.appendChild(i.stateNode);
              else if (i.tag !== 4 && i.tag !== 27 && i.child !== null) {
                i.child.return = i, i = i.child;
                continue;
              }
              if (i === t) break l;
              for (; i.sibling === null; ) {
                if (i.return === null || i.return === t) break l;
                i = i.return;
              }
              i.sibling.return = i.return, i = i.sibling;
            }
            t.stateNode = n;
            l: switch (Wl(n, u, e), u) {
              case "button":
              case "input":
              case "select":
              case "textarea":
                e = !!e.autoFocus;
                break l;
              case "img":
                e = !0;
                break l;
              default:
                e = !1;
            }
            e && Vt(t);
          }
        }
        return Al(t), gc(t, t.type, l === null ? null : l.memoizedProps, t.pendingProps, a), null;
      case 6:
        if (l && t.stateNode != null) l.memoizedProps !== e && Vt(t);
        else {
          if (typeof e != "string" && t.stateNode === null) throw Error(s(166));
          if (l = al.current, ue(t)) {
            if (l = t.stateNode, a = t.memoizedProps, e = null, u = wl, u !== null) switch (u.tag) {
              case 27:
              case 5:
                e = u.memoizedProps;
            }
            l[Jl] = t, l = !!(l.nodeValue === a || e !== null && e.suppressHydrationWarning === !0 || Dr(l.nodeValue, a)), l || ua(t, !0);
          } else l = Nn(l).createTextNode(e), l[Jl] = t, t.stateNode = l;
        }
        return Al(t), null;
      case 31:
        if (a = t.memoizedState, l === null || l.memoizedState !== null) {
          if (e = ue(t), a !== null) {
            if (l === null) {
              if (!e) throw Error(s(318));
              if (l = t.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(s(557));
              l[Jl] = t;
            } else Da(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            Al(t), l = !1;
          } else a = Ni(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = a), l = !0;
          if (!l)
            return t.flags & 256 ? (ot(t), t) : (ot(t), null);
          if ((t.flags & 128) !== 0) throw Error(s(558));
        }
        return Al(t), null;
      case 13:
        if (e = t.memoizedState, l === null || l.memoizedState !== null && l.memoizedState.dehydrated !== null) {
          if (u = ue(t), e !== null && e.dehydrated !== null) {
            if (l === null) {
              if (!u) throw Error(s(318));
              if (u = t.memoizedState, u = u !== null ? u.dehydrated : null, !u) throw Error(s(317));
              u[Jl] = t;
            } else Da(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            Al(t), u = !1;
          } else u = Ni(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = u), u = !0;
          if (!u)
            return t.flags & 256 ? (ot(t), t) : (ot(t), null);
        }
        return ot(t), (t.flags & 128) !== 0 ? (t.lanes = a, t) : (a = e !== null, l = l !== null && l.memoizedState !== null, a && (e = t.child, u = null, e.alternate !== null && e.alternate.memoizedState !== null && e.alternate.memoizedState.cachePool !== null && (u = e.alternate.memoizedState.cachePool.pool), n = null, e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), n !== u && (e.flags |= 2048)), a !== l && a && (t.child.flags |= 8192), on(t, t.updateQueue), Al(t), null);
      case 4:
        return Rl(), l === null && Ar(t.stateNode.containerInfo), Al(t), null;
      case 10:
        return Xt(t.type), Al(t), null;
      case 19:
        if (D(Cl), e = t.memoizedState, e === null) return Al(t), null;
        if (u = (t.flags & 128) !== 0, n = e.rendering, n === null) if (u) tu(e, !1);
        else {
          if (Dl !== 0 || l !== null && (l.flags & 128) !== 0) for (l = t.child; l !== null; ) {
            if (n = Iu(l), n !== null) {
              for (t.flags |= 128, tu(e, !1), l = n.updateQueue, t.updateQueue = l, on(t, l), t.subtreeFlags = 0, l = a, a = t.child; a !== null; ) rs(a, l), a = a.sibling;
              return q(Cl, Cl.current & 1 | 2), fl && qt(t, e.treeForkCount), t.child;
            }
            l = l.sibling;
          }
          e.tail !== null && it() > gn && (t.flags |= 128, u = !0, tu(e, !1), t.lanes = 4194304);
        }
        else {
          if (!u) if (l = Iu(n), l !== null) {
            if (t.flags |= 128, u = !0, l = l.updateQueue, t.updateQueue = l, on(t, l), tu(e, !0), e.tail === null && e.tailMode === "hidden" && !n.alternate && !fl) return Al(t), null;
          } else 2 * it() - e.renderingStartTime > gn && a !== 536870912 && (t.flags |= 128, u = !0, tu(e, !1), t.lanes = 4194304);
          e.isBackwards ? (n.sibling = t.child, t.child = n) : (l = e.last, l !== null ? l.sibling = n : t.child = n, e.last = n);
        }
        return e.tail !== null ? (l = e.tail, e.rendering = l, e.tail = l.sibling, e.renderingStartTime = it(), l.sibling = null, a = Cl.current, q(Cl, u ? a & 1 | 2 : a & 1), fl && qt(t, e.treeForkCount), l) : (Al(t), null);
      case 22:
      case 23:
        return ot(t), Xi(), e = t.memoizedState !== null, l !== null ? l.memoizedState !== null !== e && (t.flags |= 8192) : e && (t.flags |= 8192), e ? (a & 536870912) !== 0 && (t.flags & 128) === 0 && (Al(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : Al(t), a = t.updateQueue, a !== null && on(t, a.retryQueue), a = null, l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (a = l.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== a && (t.flags |= 2048), l !== null && D(Ha), null;
      case 24:
        return a = null, l !== null && (a = l.memoizedState.cache), t.memoizedState.cache !== a && (t.flags |= 2048), Xt(ql), Al(t), null;
      case 25:
        return null;
      case 30:
        return null;
    }
    throw Error(s(156, t.tag));
  }
  function Ro(l, t) {
    switch (Mi(t), t.tag) {
      case 1:
        return l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 3:
        return Xt(ql), Rl(), l = t.flags, (l & 65536) !== 0 && (l & 128) === 0 ? (t.flags = l & -65537 | 128, t) : null;
      case 26:
      case 27:
      case 5:
        return zu(t), null;
      case 31:
        if (t.memoizedState !== null) {
          if (ot(t), t.alternate === null) throw Error(s(340));
          Da();
        }
        return l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 13:
        if (ot(t), l = t.memoizedState, l !== null && l.dehydrated !== null) {
          if (t.alternate === null) throw Error(s(340));
          Da();
        }
        return l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 19:
        return D(Cl), null;
      case 4:
        return Rl(), null;
      case 10:
        return Xt(t.type), null;
      case 22:
      case 23:
        return ot(t), Xi(), l !== null && D(Ha), l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
      case 24:
        return Xt(ql), null;
      case 25:
        return null;
      default:
        return null;
    }
  }
  function R0(l, t) {
    switch (Mi(t), t.tag) {
      case 3:
        Xt(ql), Rl();
        break;
      case 26:
      case 27:
      case 5:
        zu(t);
        break;
      case 4:
        Rl();
        break;
      case 31:
        t.memoizedState !== null && ot(t);
        break;
      case 13:
        ot(t);
        break;
      case 19:
        D(Cl);
        break;
      case 10:
        Xt(t.type);
        break;
      case 22:
      case 23:
        ot(t), Xi(), l !== null && D(Ha);
        break;
      case 24:
        Xt(ql);
    }
  }
  function au(l, t) {
    try {
      var a = t.updateQueue, e = a !== null ? a.lastEffect : null;
      if (e !== null) {
        var u = e.next;
        a = u;
        do {
          if ((a.tag & l) === l) {
            e = void 0;
            var n = a.create, i = a.inst;
            e = n(), i.destroy = e;
          }
          a = a.next;
        } while (a !== u);
      }
    } catch (c) {
      gl(t, t.return, c);
    }
  }
  function sa(l, t, a) {
    try {
      var e = t.updateQueue, u = e !== null ? e.lastEffect : null;
      if (u !== null) {
        var n = u.next;
        e = n;
        do {
          if ((e.tag & l) === l) {
            var i = e.inst, c = i.destroy;
            if (c !== void 0) {
              i.destroy = void 0, u = t;
              var r = a, g = c;
              try {
                g();
              } catch (A) {
                gl(u, r, A);
              }
            }
          }
          e = e.next;
        } while (e !== n);
      }
    } catch (A) {
      gl(t, t.return, A);
    }
  }
  function C0(l) {
    var t = l.updateQueue;
    if (t !== null) {
      var a = l.stateNode;
      try {
        js(t, a);
      } catch (e) {
        gl(l, l.return, e);
      }
    }
  }
  function B0(l, t, a) {
    a.props = Xa(l.type, l.memoizedProps), a.state = l.memoizedState;
    try {
      a.componentWillUnmount();
    } catch (e) {
      gl(l, t, e);
    }
  }
  function eu(l, t) {
    try {
      var a = l.ref;
      if (a !== null) {
        switch (l.tag) {
          case 26:
          case 27:
          case 5:
            var e = l.stateNode;
            break;
          case 30:
            e = l.stateNode;
            break;
          default:
            e = l.stateNode;
        }
        typeof a == "function" ? l.refCleanup = a(e) : a.current = e;
      }
    } catch (u) {
      gl(l, t, u);
    }
  }
  function Ut(l, t) {
    var a = l.ref, e = l.refCleanup;
    if (a !== null) if (typeof e == "function") try {
      e();
    } catch (u) {
      gl(l, t, u);
    } finally {
      l.refCleanup = null, l = l.alternate, l != null && (l.refCleanup = null);
    }
    else if (typeof a == "function") try {
      a(null);
    } catch (u) {
      gl(l, t, u);
    }
    else a.current = null;
  }
  function Y0(l) {
    var t = l.type, a = l.memoizedProps, e = l.stateNode;
    try {
      l: switch (t) {
        case "button":
        case "input":
        case "select":
        case "textarea":
          a.autoFocus && e.focus();
          break l;
        case "img":
          a.src ? e.src = a.src : a.srcSet && (e.srcset = a.srcSet);
      }
    } catch (u) {
      gl(l, l.return, u);
    }
  }
  function bc(l, t, a) {
    try {
      var e = l.stateNode;
      lv(e, l.type, a, t), e[Pl] = t;
    } catch (u) {
      gl(l, l.return, u);
    }
  }
  function q0(l) {
    return l.tag === 5 || l.tag === 3 || l.tag === 26 || l.tag === 27 && ya(l.type) || l.tag === 4;
  }
  function Sc(l) {
    l: for (; ; ) {
      for (; l.sibling === null; ) {
        if (l.return === null || q0(l.return)) return null;
        l = l.return;
      }
      for (l.sibling.return = l.return, l = l.sibling; l.tag !== 5 && l.tag !== 6 && l.tag !== 18; ) {
        if (l.tag === 27 && ya(l.type) || l.flags & 2 || l.child === null || l.tag === 4) continue l;
        l.child.return = l, l = l.child;
      }
      if (!(l.flags & 2)) return l.stateNode;
    }
  }
  function _c(l, t, a) {
    var e = l.tag;
    if (e === 5 || e === 6) l = l.stateNode, t ? (a.nodeType === 9 ? a.body : a.nodeName === "HTML" ? a.ownerDocument.body : a).insertBefore(l, t) : (t = a.nodeType === 9 ? a.body : a.nodeName === "HTML" ? a.ownerDocument.body : a, t.appendChild(l), a = a._reactRootContainer, a != null || t.onclick !== null || (t.onclick = Ct));
    else if (e !== 4 && (e === 27 && ya(l.type) && (a = l.stateNode, t = null), l = l.child, l !== null)) for (_c(l, t, a), l = l.sibling; l !== null; ) _c(l, t, a), l = l.sibling;
  }
  function vn(l, t, a) {
    var e = l.tag;
    if (e === 5 || e === 6) l = l.stateNode, t ? a.insertBefore(l, t) : a.appendChild(l);
    else if (e !== 4 && (e === 27 && ya(l.type) && (a = l.stateNode), l = l.child, l !== null)) for (vn(l, t, a), l = l.sibling; l !== null; ) vn(l, t, a), l = l.sibling;
  }
  function G0(l) {
    var t = l.stateNode, a = l.memoizedProps;
    try {
      for (var e = l.type, u = t.attributes; u.length; ) t.removeAttributeNode(u[0]);
      Wl(t, e, a), t[Jl] = l, t[Pl] = a;
    } catch (n) {
      gl(l, l.return, n);
    }
  }
  var Kt = !1, Ql = !1, zc = !1, X0 = typeof WeakSet == "function" ? WeakSet : Set, Kl = null;
  function Co(l, t) {
    if (l = l.containerInfo, Qc = Rn, l = ts(l), mi(l)) {
      if ("selectionStart" in l) var a = {
        start: l.selectionStart,
        end: l.selectionEnd
      };
      else l: {
        a = (a = l.ownerDocument) && a.defaultView || window;
        var e = a.getSelection && a.getSelection();
        if (e && e.rangeCount !== 0) {
          a = e.anchorNode;
          var u = e.anchorOffset, n = e.focusNode;
          e = e.focusOffset;
          try {
            a.nodeType, n.nodeType;
          } catch {
            a = null;
            break l;
          }
          var i = 0, c = -1, r = -1, g = 0, A = 0, j = l, b = null;
          t: for (; ; ) {
            for (var z; j !== a || u !== 0 && j.nodeType !== 3 || (c = i + u), j !== n || e !== 0 && j.nodeType !== 3 || (r = i + e), j.nodeType === 3 && (i += j.nodeValue.length), (z = j.firstChild) !== null; )
              b = j, j = z;
            for (; ; ) {
              if (j === l) break t;
              if (b === a && ++g === u && (c = i), b === n && ++A === e && (r = i), (z = j.nextSibling) !== null) break;
              j = b, b = j.parentNode;
            }
            j = z;
          }
          a = c === -1 || r === -1 ? null : {
            start: c,
            end: r
          };
        } else a = null;
      }
      a = a || {
        start: 0,
        end: 0
      };
    } else a = null;
    for (Zc = {
      focusedElem: l,
      selectionRange: a
    }, Rn = !1, Kl = t; Kl !== null; ) if (t = Kl, l = t.child, (t.subtreeFlags & 1028) !== 0 && l !== null) l.return = t, Kl = l;
    else for (; Kl !== null; ) {
      switch (t = Kl, n = t.alternate, l = t.flags, t.tag) {
        case 0:
          if ((l & 4) !== 0 && (l = t.updateQueue, l = l !== null ? l.events : null, l !== null)) for (a = 0; a < l.length; a++) u = l[a], u.ref.impl = u.nextImpl;
          break;
        case 11:
        case 15:
          break;
        case 1:
          if ((l & 1024) !== 0 && n !== null) {
            l = void 0, a = t, u = n.memoizedProps, n = n.memoizedState, e = a.stateNode;
            try {
              var Q = Xa(a.type, u);
              l = e.getSnapshotBeforeUpdate(Q, n), e.__reactInternalSnapshotBeforeUpdate = l;
            } catch (K) {
              gl(a, a.return, K);
            }
          }
          break;
        case 3:
          if ((l & 1024) !== 0) {
            if (l = t.stateNode.containerInfo, a = l.nodeType, a === 9) Kc(l);
            else if (a === 1) switch (l.nodeName) {
              case "HEAD":
              case "HTML":
              case "BODY":
                Kc(l);
                break;
              default:
                l.textContent = "";
            }
          }
          break;
        case 5:
        case 26:
        case 27:
        case 6:
        case 4:
        case 17:
          break;
        default:
          if ((l & 1024) !== 0) throw Error(s(163));
      }
      if (l = t.sibling, l !== null) {
        l.return = t.return, Kl = l;
        break;
      }
      Kl = t.return;
    }
  }
  function Q0(l, t, a) {
    var e = a.flags;
    switch (a.tag) {
      case 0:
      case 11:
      case 15:
        wt(l, a), e & 4 && au(5, a);
        break;
      case 1:
        if (wt(l, a), e & 4) if (l = a.stateNode, t === null) try {
          l.componentDidMount();
        } catch (i) {
          gl(a, a.return, i);
        }
        else {
          var u = Xa(a.type, t.memoizedProps);
          t = t.memoizedState;
          try {
            l.componentDidUpdate(u, t, l.__reactInternalSnapshotBeforeUpdate);
          } catch (i) {
            gl(a, a.return, i);
          }
        }
        e & 64 && C0(a), e & 512 && eu(a, a.return);
        break;
      case 3:
        if (wt(l, a), e & 64 && (l = a.updateQueue, l !== null)) {
          if (t = null, a.child !== null) switch (a.child.tag) {
            case 27:
            case 5:
              t = a.child.stateNode;
              break;
            case 1:
              t = a.child.stateNode;
          }
          try {
            js(l, t);
          } catch (i) {
            gl(a, a.return, i);
          }
        }
        break;
      case 27:
        t === null && e & 4 && G0(a);
      case 26:
      case 5:
        wt(l, a), t === null && e & 4 && Y0(a), e & 512 && eu(a, a.return);
        break;
      case 12:
        wt(l, a);
        break;
      case 31:
        wt(l, a), e & 4 && V0(l, a);
        break;
      case 13:
        wt(l, a), e & 4 && K0(l, a), e & 64 && (l = a.memoizedState, l !== null && (l = l.dehydrated, l !== null && (a = Vo.bind(null, a), fv(l, a))));
        break;
      case 22:
        if (e = a.memoizedState !== null || Kt, !e) {
          t = t !== null && t.memoizedState !== null || Ql, u = Kt;
          var n = Ql;
          Kt = e, (Ql = t) && !n ? kt(l, a, (a.subtreeFlags & 8772) !== 0) : wt(l, a), Kt = u, Ql = n;
        }
        break;
      case 30:
        break;
      default:
        wt(l, a);
    }
  }
  function Z0(l) {
    var t = l.alternate;
    t !== null && (l.alternate = null, Z0(t)), l.child = null, l.deletions = null, l.sibling = null, l.tag === 5 && (t = l.stateNode, t !== null && Fn(t)), l.stateNode = null, l.return = null, l.dependencies = null, l.memoizedProps = null, l.memoizedState = null, l.pendingProps = null, l.stateNode = null, l.updateQueue = null;
  }
  var jl = null, tt = !1;
  function Jt(l, t, a) {
    for (a = a.child; a !== null; ) L0(l, t, a), a = a.sibling;
  }
  function L0(l, t, a) {
    if (ct && typeof ct.onCommitFiberUnmount == "function") try {
      ct.onCommitFiberUnmount(Ne, a);
    } catch {
    }
    switch (a.tag) {
      case 26:
        Ql || Ut(a, t), Jt(l, t, a), a.memoizedState ? a.memoizedState.count-- : a.stateNode && (a = a.stateNode, a.parentNode.removeChild(a));
        break;
      case 27:
        Ql || Ut(a, t);
        var e = jl, u = tt;
        ya(a.type) && (jl = a.stateNode, tt = !1), Jt(l, t, a), ou(a.stateNode), jl = e, tt = u;
        break;
      case 5:
        Ql || Ut(a, t);
      case 6:
        if (e = jl, u = tt, jl = null, Jt(l, t, a), jl = e, tt = u, jl !== null) if (tt) try {
          (jl.nodeType === 9 ? jl.body : jl.nodeName === "HTML" ? jl.ownerDocument.body : jl).removeChild(a.stateNode);
        } catch (n) {
          gl(a, t, n);
        }
        else try {
          jl.removeChild(a.stateNode);
        } catch (n) {
          gl(a, t, n);
        }
        break;
      case 18:
        jl !== null && (tt ? (l = jl, Br(l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l, a.stateNode), Me(l)) : Br(jl, a.stateNode));
        break;
      case 4:
        e = jl, u = tt, jl = a.stateNode.containerInfo, tt = !0, Jt(l, t, a), jl = e, tt = u;
        break;
      case 0:
      case 11:
      case 14:
      case 15:
        sa(2, a, t), Ql || sa(4, a, t), Jt(l, t, a);
        break;
      case 1:
        Ql || (Ut(a, t), e = a.stateNode, typeof e.componentWillUnmount == "function" && B0(a, t, e)), Jt(l, t, a);
        break;
      case 21:
        Jt(l, t, a);
        break;
      case 22:
        Ql = (e = Ql) || a.memoizedState !== null, Jt(l, t, a), Ql = e;
        break;
      default:
        Jt(l, t, a);
    }
  }
  function V0(l, t) {
    if (t.memoizedState === null && (l = t.alternate, l !== null && (l = l.memoizedState, l !== null))) {
      l = l.dehydrated;
      try {
        Me(l);
      } catch (a) {
        gl(t, t.return, a);
      }
    }
  }
  function K0(l, t) {
    if (t.memoizedState === null && (l = t.alternate, l !== null && (l = l.memoizedState, l !== null && (l = l.dehydrated, l !== null)))) try {
      Me(l);
    } catch (a) {
      gl(t, t.return, a);
    }
  }
  function Bo(l) {
    switch (l.tag) {
      case 31:
      case 13:
      case 19:
        var t = l.stateNode;
        return t === null && (t = l.stateNode = new X0()), t;
      case 22:
        return l = l.stateNode, t = l._retryCache, t === null && (t = l._retryCache = new X0()), t;
      default:
        throw Error(s(435, l.tag));
    }
  }
  function mn(l, t) {
    var a = Bo(l);
    t.forEach(function(e) {
      if (!a.has(e)) {
        a.add(e);
        var u = Ko.bind(null, l, e);
        e.then(u, u);
      }
    });
  }
  function at(l, t) {
    var a = t.deletions;
    if (a !== null) for (var e = 0; e < a.length; e++) {
      var u = a[e], n = l, i = t, c = i;
      l: for (; c !== null; ) {
        switch (c.tag) {
          case 27:
            if (ya(c.type)) {
              jl = c.stateNode, tt = !1;
              break l;
            }
            break;
          case 5:
            jl = c.stateNode, tt = !1;
            break l;
          case 3:
          case 4:
            jl = c.stateNode.containerInfo, tt = !0;
            break l;
        }
        c = c.return;
      }
      if (jl === null) throw Error(s(160));
      L0(n, i, u), jl = null, tt = !1, n = u.alternate, n !== null && (n.return = null), u.return = null;
    }
    if (t.subtreeFlags & 13886) for (t = t.child; t !== null; ) J0(t, l), t = t.sibling;
  }
  var Nt = null;
  function J0(l, t) {
    var a = l.alternate, e = l.flags;
    switch (l.tag) {
      case 0:
      case 11:
      case 14:
      case 15:
        at(t, l), et(l), e & 4 && (sa(3, l, l.return), au(3, l), sa(5, l, l.return));
        break;
      case 1:
        at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), e & 64 && Kt && (l = l.updateQueue, l !== null && (e = l.callbacks, e !== null && (a = l.shared.hiddenCallbacks, l.shared.hiddenCallbacks = a === null ? e : a.concat(e))));
        break;
      case 26:
        var u = Nt;
        if (at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), e & 4) {
          var n = a !== null ? a.memoizedState : null;
          if (e = l.memoizedState, a === null) if (e === null) if (l.stateNode === null) {
            l: {
              e = l.type, a = l.memoizedProps, u = u.ownerDocument || u;
              t: switch (e) {
                case "title":
                  n = u.getElementsByTagName("title")[0], (!n || n[De] || n[Jl] || n.namespaceURI === "http://www.w3.org/2000/svg" || n.hasAttribute("itemprop")) && (n = u.createElement(e), u.head.insertBefore(n, u.querySelector("head > title"))), Wl(n, e, a), n[Jl] = l, Vl(n), e = n;
                  break l;
                case "link":
                  var i = wr("link", "href", u).get(e + (a.href || ""));
                  if (i) {
                    for (var c = 0; c < i.length; c++) if (n = i[c], n.getAttribute("href") === (a.href == null || a.href === "" ? null : a.href) && n.getAttribute("rel") === (a.rel == null ? null : a.rel) && n.getAttribute("title") === (a.title == null ? null : a.title) && n.getAttribute("crossorigin") === (a.crossOrigin == null ? null : a.crossOrigin)) {
                      i.splice(c, 1);
                      break t;
                    }
                  }
                  n = u.createElement(e), Wl(n, e, a), u.head.appendChild(n);
                  break;
                case "meta":
                  if (i = wr("meta", "content", u).get(e + (a.content || ""))) {
                    for (c = 0; c < i.length; c++) if (n = i[c], n.getAttribute("content") === (a.content == null ? null : "" + a.content) && n.getAttribute("name") === (a.name == null ? null : a.name) && n.getAttribute("property") === (a.property == null ? null : a.property) && n.getAttribute("http-equiv") === (a.httpEquiv == null ? null : a.httpEquiv) && n.getAttribute("charset") === (a.charSet == null ? null : a.charSet)) {
                      i.splice(c, 1);
                      break t;
                    }
                  }
                  n = u.createElement(e), Wl(n, e, a), u.head.appendChild(n);
                  break;
                default:
                  throw Error(s(468, e));
              }
              n[Jl] = l, Vl(n), e = n;
            }
            l.stateNode = e;
          } else kr(u, l.type, l.stateNode);
          else l.stateNode = Jr(u, e, l.memoizedProps);
          else n !== e ? (n === null ? a.stateNode !== null && (a = a.stateNode, a.parentNode.removeChild(a)) : n.count--, e === null ? kr(u, l.type, l.stateNode) : Jr(u, e, l.memoizedProps)) : e === null && l.stateNode !== null && bc(l, l.memoizedProps, a.memoizedProps);
        }
        break;
      case 27:
        at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), a !== null && e & 4 && bc(l, l.memoizedProps, a.memoizedProps);
        break;
      case 5:
        if (at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), l.flags & 32) {
          u = l.stateNode;
          try {
            ka(u, "");
          } catch (Q) {
            gl(l, l.return, Q);
          }
        }
        e & 4 && l.stateNode != null && (u = l.memoizedProps, bc(l, u, a !== null ? a.memoizedProps : u)), e & 1024 && (zc = !0);
        break;
      case 6:
        if (at(t, l), et(l), e & 4) {
          if (l.stateNode === null) throw Error(s(162));
          e = l.memoizedProps, a = l.stateNode;
          try {
            a.nodeValue = e;
          } catch (Q) {
            gl(l, l.return, Q);
          }
        }
        break;
      case 3:
        if (Dn = null, u = Nt, Nt = jn(t.containerInfo), at(t, l), Nt = u, et(l), e & 4 && a !== null && a.memoizedState.isDehydrated) try {
          Me(t.containerInfo);
        } catch (Q) {
          gl(l, l.return, Q);
        }
        zc && (zc = !1, w0(l));
        break;
      case 4:
        e = Nt, Nt = jn(l.stateNode.containerInfo), at(t, l), et(l), Nt = e;
        break;
      case 12:
        at(t, l), et(l);
        break;
      case 31:
        at(t, l), et(l), e & 4 && (e = l.updateQueue, e !== null && (l.updateQueue = null, mn(l, e)));
        break;
      case 13:
        at(t, l), et(l), l.child.flags & 8192 && l.memoizedState !== null != (a !== null && a.memoizedState !== null) && (yn = it()), e & 4 && (e = l.updateQueue, e !== null && (l.updateQueue = null, mn(l, e)));
        break;
      case 22:
        u = l.memoizedState !== null;
        var r = a !== null && a.memoizedState !== null, g = Kt, A = Ql;
        if (Kt = g || u, Ql = A || r, at(t, l), Ql = A, Kt = g, et(l), e & 8192) l: for (t = l.stateNode, t._visibility = u ? t._visibility & -2 : t._visibility | 1, u && (a === null || r || Kt || Ql || Qa(l)), a = null, t = l; ; ) {
          if (t.tag === 5 || t.tag === 26) {
            if (a === null) {
              r = a = t;
              try {
                if (n = r.stateNode, u) i = n.style, typeof i.setProperty == "function" ? i.setProperty("display", "none", "important") : i.display = "none";
                else {
                  c = r.stateNode;
                  var j = r.memoizedProps.style, b = j != null && j.hasOwnProperty("display") ? j.display : null;
                  c.style.display = b == null || typeof b == "boolean" ? "" : ("" + b).trim();
                }
              } catch (Q) {
                gl(r, r.return, Q);
              }
            }
          } else if (t.tag === 6) {
            if (a === null) {
              r = t;
              try {
                r.stateNode.nodeValue = u ? "" : r.memoizedProps;
              } catch (Q) {
                gl(r, r.return, Q);
              }
            }
          } else if (t.tag === 18) {
            if (a === null) {
              r = t;
              try {
                var z = r.stateNode;
                u ? Yr(z, !0) : Yr(r.stateNode, !1);
              } catch (Q) {
                gl(r, r.return, Q);
              }
            }
          } else if ((t.tag !== 22 && t.tag !== 23 || t.memoizedState === null || t === l) && t.child !== null) {
            t.child.return = t, t = t.child;
            continue;
          }
          if (t === l) break l;
          for (; t.sibling === null; ) {
            if (t.return === null || t.return === l) break l;
            a === t && (a = null), t = t.return;
          }
          a === t && (a = null), t.sibling.return = t.return, t = t.sibling;
        }
        e & 4 && (e = l.updateQueue, e !== null && (a = e.retryQueue, a !== null && (e.retryQueue = null, mn(l, a))));
        break;
      case 19:
        at(t, l), et(l), e & 4 && (e = l.updateQueue, e !== null && (l.updateQueue = null, mn(l, e)));
        break;
      case 30:
        break;
      case 21:
        break;
      default:
        at(t, l), et(l);
    }
  }
  function et(l) {
    var t = l.flags;
    if (t & 2) {
      try {
        for (var a, e = l.return; e !== null; ) {
          if (q0(e)) {
            a = e;
            break;
          }
          e = e.return;
        }
        if (a == null) throw Error(s(160));
        switch (a.tag) {
          case 27:
            var u = a.stateNode;
            vn(l, Sc(l), u);
            break;
          case 5:
            var n = a.stateNode;
            a.flags & 32 && (ka(n, ""), a.flags &= -33), vn(l, Sc(l), n);
            break;
          case 3:
          case 4:
            var i = a.stateNode.containerInfo;
            _c(l, Sc(l), i);
            break;
          default:
            throw Error(s(161));
        }
      } catch (c) {
        gl(l, l.return, c);
      }
      l.flags &= -3;
    }
    t & 4096 && (l.flags &= -4097);
  }
  function w0(l) {
    if (l.subtreeFlags & 1024) for (l = l.child; l !== null; ) {
      var t = l;
      w0(t), t.tag === 5 && t.flags & 1024 && t.stateNode.reset(), l = l.sibling;
    }
  }
  function wt(l, t) {
    if (t.subtreeFlags & 8772) for (t = t.child; t !== null; ) Q0(l, t.alternate, t), t = t.sibling;
  }
  function Qa(l) {
    for (l = l.child; l !== null; ) {
      var t = l;
      switch (t.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          sa(4, t, t.return), Qa(t);
          break;
        case 1:
          Ut(t, t.return);
          var a = t.stateNode;
          typeof a.componentWillUnmount == "function" && B0(t, t.return, a), Qa(t);
          break;
        case 27:
          ou(t.stateNode);
        case 26:
        case 5:
          Ut(t, t.return), Qa(t);
          break;
        case 22:
          t.memoizedState === null && Qa(t);
          break;
        case 30:
          Qa(t);
          break;
        default:
          Qa(t);
      }
      l = l.sibling;
    }
  }
  function kt(l, t, a) {
    for (a = a && (t.subtreeFlags & 8772) !== 0, t = t.child; t !== null; ) {
      var e = t.alternate, u = l, n = t, i = n.flags;
      switch (n.tag) {
        case 0:
        case 11:
        case 15:
          kt(u, n, a), au(4, n);
          break;
        case 1:
          if (kt(u, n, a), e = n, u = e.stateNode, typeof u.componentDidMount == "function") try {
            u.componentDidMount();
          } catch (g) {
            gl(e, e.return, g);
          }
          if (e = n, u = e.updateQueue, u !== null) {
            var c = e.stateNode;
            try {
              var r = u.shared.hiddenCallbacks;
              if (r !== null) for (u.shared.hiddenCallbacks = null, u = 0; u < r.length; u++) Ns(r[u], c);
            } catch (g) {
              gl(e, e.return, g);
            }
          }
          a && i & 64 && C0(n), eu(n, n.return);
          break;
        case 27:
          G0(n);
        case 26:
        case 5:
          kt(u, n, a), a && e === null && i & 4 && Y0(n), eu(n, n.return);
          break;
        case 12:
          kt(u, n, a);
          break;
        case 31:
          kt(u, n, a), a && i & 4 && V0(u, n);
          break;
        case 13:
          kt(u, n, a), a && i & 4 && K0(u, n);
          break;
        case 22:
          n.memoizedState === null && kt(u, n, a), eu(n, n.return);
          break;
        case 30:
          break;
        default:
          kt(u, n, a);
      }
      t = t.sibling;
    }
  }
  function pc(l, t) {
    var a = null;
    l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (a = l.memoizedState.cachePool.pool), l = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (l = t.memoizedState.cachePool.pool), l !== a && (l != null && l.refCount++, a != null && Le(a));
  }
  function Ec(l, t) {
    l = null, t.alternate !== null && (l = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== l && (t.refCount++, l != null && Le(l));
  }
  function jt(l, t, a, e) {
    if (t.subtreeFlags & 10256) for (t = t.child; t !== null; ) k0(l, t, a, e), t = t.sibling;
  }
  function k0(l, t, a, e) {
    var u = t.flags;
    switch (t.tag) {
      case 0:
      case 11:
      case 15:
        jt(l, t, a, e), u & 2048 && au(9, t);
        break;
      case 1:
        jt(l, t, a, e);
        break;
      case 3:
        jt(l, t, a, e), u & 2048 && (l = null, t.alternate !== null && (l = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== l && (t.refCount++, l != null && Le(l)));
        break;
      case 12:
        if (u & 2048) {
          jt(l, t, a, e), l = t.stateNode;
          try {
            var n = t.memoizedProps, i = n.id, c = n.onPostCommit;
            typeof c == "function" && c(i, t.alternate === null ? "mount" : "update", l.passiveEffectDuration, -0);
          } catch (r) {
            gl(t, t.return, r);
          }
        } else jt(l, t, a, e);
        break;
      case 31:
        jt(l, t, a, e);
        break;
      case 13:
        jt(l, t, a, e);
        break;
      case 23:
        break;
      case 22:
        n = t.stateNode, i = t.alternate, t.memoizedState !== null ? n._visibility & 2 ? jt(l, t, a, e) : uu(l, t) : n._visibility & 2 ? jt(l, t, a, e) : (n._visibility |= 2, me(l, t, a, e, (t.subtreeFlags & 10256) !== 0 || !1)), u & 2048 && pc(i, t);
        break;
      case 24:
        jt(l, t, a, e), u & 2048 && Ec(t.alternate, t);
        break;
      default:
        jt(l, t, a, e);
    }
  }
  function me(l, t, a, e, u) {
    for (u = u && ((t.subtreeFlags & 10256) !== 0 || !1), t = t.child; t !== null; ) {
      var n = l, i = t, c = a, r = e, g = i.flags;
      switch (i.tag) {
        case 0:
        case 11:
        case 15:
          me(n, i, c, r, u), au(8, i);
          break;
        case 23:
          break;
        case 22:
          var A = i.stateNode;
          i.memoizedState !== null ? A._visibility & 2 ? me(n, i, c, r, u) : uu(n, i) : (A._visibility |= 2, me(n, i, c, r, u)), u && g & 2048 && pc(i.alternate, i);
          break;
        case 24:
          me(n, i, c, r, u), u && g & 2048 && Ec(i.alternate, i);
          break;
        default:
          me(n, i, c, r, u);
      }
      t = t.sibling;
    }
  }
  function uu(l, t) {
    if (t.subtreeFlags & 10256) for (t = t.child; t !== null; ) {
      var a = l, e = t, u = e.flags;
      switch (e.tag) {
        case 22:
          uu(a, e), u & 2048 && pc(e.alternate, e);
          break;
        case 24:
          uu(a, e), u & 2048 && Ec(e.alternate, e);
          break;
        default:
          uu(a, e);
      }
      t = t.sibling;
    }
  }
  var nu = 8192;
  function he(l, t, a) {
    if (l.subtreeFlags & nu) for (l = l.child; l !== null; ) $0(l, t, a), l = l.sibling;
  }
  function $0(l, t, a) {
    switch (l.tag) {
      case 26:
        he(l, t, a), l.flags & nu && l.memoizedState !== null && _v(a, Nt, l.memoizedState, l.memoizedProps);
        break;
      case 5:
        he(l, t, a);
        break;
      case 3:
      case 4:
        var e = Nt;
        Nt = jn(l.stateNode.containerInfo), he(l, t, a), Nt = e;
        break;
      case 22:
        l.memoizedState === null && (e = l.alternate, e !== null && e.memoizedState !== null ? (e = nu, nu = 16777216, he(l, t, a), nu = e) : he(l, t, a));
        break;
      default:
        he(l, t, a);
    }
  }
  function W0(l) {
    var t = l.alternate;
    if (t !== null && (l = t.child, l !== null)) {
      t.child = null;
      do
        t = l.sibling, l.sibling = null, l = t;
      while (l !== null);
    }
  }
  function iu(l) {
    var t = l.deletions;
    if ((l.flags & 16) !== 0) {
      if (t !== null) for (var a = 0; a < t.length; a++) {
        var e = t[a];
        Kl = e, I0(e, l);
      }
      W0(l);
    }
    if (l.subtreeFlags & 10256) for (l = l.child; l !== null; ) F0(l), l = l.sibling;
  }
  function F0(l) {
    switch (l.tag) {
      case 0:
      case 11:
      case 15:
        iu(l), l.flags & 2048 && sa(9, l, l.return);
        break;
      case 3:
        iu(l);
        break;
      case 12:
        iu(l);
        break;
      case 22:
        var t = l.stateNode;
        l.memoizedState !== null && t._visibility & 2 && (l.return === null || l.return.tag !== 13) ? (t._visibility &= -3, hn(l)) : iu(l);
        break;
      default:
        iu(l);
    }
  }
  function hn(l) {
    var t = l.deletions;
    if ((l.flags & 16) !== 0) {
      if (t !== null) for (var a = 0; a < t.length; a++) {
        var e = t[a];
        Kl = e, I0(e, l);
      }
      W0(l);
    }
    for (l = l.child; l !== null; ) {
      switch (t = l, t.tag) {
        case 0:
        case 11:
        case 15:
          sa(8, t, t.return), hn(t);
          break;
        case 22:
          a = t.stateNode, a._visibility & 2 && (a._visibility &= -3, hn(t));
          break;
        default:
          hn(t);
      }
      l = l.sibling;
    }
  }
  function I0(l, t) {
    for (; Kl !== null; ) {
      var a = Kl;
      switch (a.tag) {
        case 0:
        case 11:
        case 15:
          sa(8, a, t);
          break;
        case 23:
        case 22:
          if (a.memoizedState !== null && a.memoizedState.cachePool !== null) {
            var e = a.memoizedState.cachePool.pool;
            e != null && e.refCount++;
          }
          break;
        case 24:
          Le(a.memoizedState.cache);
      }
      if (e = a.child, e !== null) e.return = a, Kl = e;
      else l: for (a = l; Kl !== null; ) {
        e = Kl;
        var u = e.sibling, n = e.return;
        if (Z0(e), e === a) {
          Kl = null;
          break l;
        }
        if (u !== null) {
          u.return = n, Kl = u;
          break l;
        }
        Kl = n;
      }
    }
  }
  var Yo = {
    getCacheForType: function(l) {
      var t = kl(ql), a = t.data.get(l);
      return a === void 0 && (a = l(), t.data.set(l, a)), a;
    },
    cacheSignal: function() {
      return kl(ql).controller.signal;
    }
  }, qo = typeof WeakMap == "function" ? WeakMap : Map, vl = 0, pl = null, el = null, il = 0, yl = 0, vt = null, ra = !1, ye = !1, Tc = !1, $t = 0, Dl = 0, da = 0, Za = 0, Mc = 0, mt = 0, ge = 0, cu = null, ut = null, Ac = !1, yn = 0, P0 = 0, gn = 1 / 0, bn = null, oa = null, Ll = 0, va = null, be = null, Wt = 0, Nc = 0, jc = null, lr = null, fu = 0, Oc = null;
  function Et() {
    return (vl & 2) !== 0 && il !== 0 ? il & -il : T.T !== null ? Cc() : Sf();
  }
  function tr() {
    if (mt === 0) if ((il & 536870912) === 0 || fl) {
      var l = Tu;
      Tu <<= 1, (Tu & 3932160) === 0 && (Tu = 262144), mt = l;
    } else mt = 536870912;
    return l = dt.current, l !== null && (l.flags |= 32), mt;
  }
  function nt(l, t, a) {
    (l === pl && (yl === 2 || yl === 9) || l.cancelPendingCommit !== null) && (Se(l, 0), ma(l, il, mt, !1)), Nu(l, a), ((vl & 2) === 0 || l !== pl) && (l === pl && ((vl & 2) === 0 && (Za |= a), Dl === 4 && ma(l, il, mt, !1)), Ft(l));
  }
  function ar(l, t, a) {
    if ((vl & 6) !== 0) throw Error(s(327));
    var e = !a && (t & 127) === 0 && (t & l.expiredLanes) === 0 || je(l, t), u = e ? Qo(l, t) : Uc(l, t, !0), n = e;
    do {
      if (u === 0) {
        ye && !e && ma(l, t, 0, !1);
        break;
      } else {
        if (a = l.current.alternate, n && !Go(a)) {
          u = Uc(l, t, !1), n = !1;
          continue;
        }
        if (u === 2) {
          if (n = t, l.errorRecoveryDisabledLanes & n) var i = 0;
          else i = l.pendingLanes & -536870913, i = i !== 0 ? i : i & 536870912 ? 536870912 : 0;
          if (i !== 0) {
            t = i;
            l: {
              var c = l;
              u = cu;
              var r = c.current.memoizedState.isDehydrated;
              if (r && (Se(c, i).flags |= 256), i = Uc(c, i, !1), i !== 2) {
                if (Tc && !r) {
                  c.errorRecoveryDisabledLanes |= n, Za |= n, u = 4;
                  break l;
                }
                n = ut, ut = u, n !== null && (ut === null ? ut = n : ut.push.apply(ut, n));
              }
              u = i;
            }
            if (n = !1, u !== 2) continue;
          }
        }
        if (u === 1) {
          Se(l, 0), ma(l, t, 0, !0);
          break;
        }
        l: {
          switch (e = l, n = u, n) {
            case 0:
            case 1:
              throw Error(s(345));
            case 4:
              if ((t & 4194048) !== t) break;
            case 6:
              ma(e, t, mt, !ra);
              break l;
            case 2:
              ut = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(s(329));
          }
          if ((t & 62914560) === t && (u = yn + 300 - it(), 10 < u)) {
            if (ma(e, t, mt, !ra), Au(e, 0, !0) !== 0) break l;
            Wt = t, e.timeoutHandle = Rr(er.bind(null, e, a, ut, bn, Ac, t, mt, Za, ge, ra, n, "Throttled", -0, 0), u);
            break l;
          }
          er(e, a, ut, bn, Ac, t, mt, Za, ge, ra, n, null, -0, 0);
        }
      }
      break;
    } while (!0);
    Ft(l);
  }
  function er(l, t, a, e, u, n, i, c, r, g, A, j, b, z) {
    if (l.timeoutHandle = -1, j = t.subtreeFlags, j & 8192 || (j & 16785408) === 16785408) {
      j = {
        stylesheets: null,
        count: 0,
        imgCount: 0,
        imgBytes: 0,
        suspenseyImages: [],
        waitingForImages: !0,
        waitingForViewTransition: !1,
        unsuspend: Ct
      }, $0(t, n, j);
      var Q = (n & 62914560) === n ? yn - it() : (n & 4194048) === n ? P0 - it() : 0;
      if (Q = zv(j, Q), Q !== null) {
        Wt = n, l.cancelPendingCommit = Q(dr.bind(null, l, t, n, a, e, u, i, c, r, A, j, null, b, z)), ma(l, n, i, !g);
        return;
      }
    }
    dr(l, t, n, a, e, u, i, c, r);
  }
  function Go(l) {
    for (var t = l; ; ) {
      var a = t.tag;
      if ((a === 0 || a === 11 || a === 15) && t.flags & 16384 && (a = t.updateQueue, a !== null && (a = a.stores, a !== null))) for (var e = 0; e < a.length; e++) {
        var u = a[e], n = u.getSnapshot;
        u = u.value;
        try {
          if (!st(n(), u)) return !1;
        } catch {
          return !1;
        }
      }
      if (a = t.child, t.subtreeFlags & 16384 && a !== null) a.return = t, t = a;
      else {
        if (t === l) break;
        for (; t.sibling === null; ) {
          if (t.return === null || t.return === l) return !0;
          t = t.return;
        }
        t.sibling.return = t.return, t = t.sibling;
      }
    }
    return !0;
  }
  function ma(l, t, a, e) {
    t &= ~Mc, t &= ~Za, l.suspendedLanes |= t, l.pingedLanes &= ~t, e && (l.warmLanes |= t), e = l.expirationTimes;
    for (var u = t; 0 < u; ) {
      var n = 31 - ft(u), i = 1 << n;
      e[n] = -1, u &= ~i;
    }
    a !== 0 && hf(l, a, t);
  }
  function Sn() {
    return (vl & 6) === 0 ? (su(0, !1), !1) : !0;
  }
  function Dc() {
    if (el !== null) {
      if (yl === 0) var l = el.return;
      else l = el, Gt = Ua = null, Ji(l), se = null, Ke = 0, l = el;
      for (; l !== null; ) R0(l.alternate, l), l = l.return;
      el = null;
    }
  }
  function Se(l, t) {
    var a = l.timeoutHandle;
    a !== -1 && (l.timeoutHandle = -1, ev(a)), a = l.cancelPendingCommit, a !== null && (l.cancelPendingCommit = null, a()), Wt = 0, Dc(), pl = l, el = a = Yt(l.current, null), il = t, yl = 0, vt = null, ra = !1, ye = je(l, t), Tc = !1, ge = mt = Mc = Za = da = Dl = 0, ut = cu = null, Ac = !1, (t & 8) !== 0 && (t |= t & 32);
    var e = l.entangledLanes;
    if (e !== 0) for (l = l.entanglements, e &= t; 0 < e; ) {
      var u = 31 - ft(e), n = 1 << u;
      t |= l[u], e &= ~n;
    }
    return $t = t, Gu(), a;
  }
  function ur(l, t) {
    W = null, T.H = Pe, t === fe || t === wu ? (t = Es(), yl = 3) : t === Ri ? (t = Es(), yl = 4) : yl = t === fc ? 8 : t !== null && typeof t == "object" && typeof t.then == "function" ? 6 : 1, vt = t, el === null && (Dl = 1, fn(l, bt(t, l.current)));
  }
  function nr() {
    var l = dt.current;
    return l === null ? !0 : (il & 4194048) === il ? pt === null : (il & 62914560) === il || (il & 536870912) !== 0 ? l === pt : !1;
  }
  function ir() {
    var l = T.H;
    return T.H = Pe, l === null ? Pe : l;
  }
  function cr() {
    var l = T.A;
    return T.A = Yo, l;
  }
  function _n() {
    Dl = 4, ra || (il & 4194048) !== il && dt.current !== null || (ye = !0), (da & 134217727) === 0 && (Za & 134217727) === 0 || pl === null || ma(pl, il, mt, !1);
  }
  function Uc(l, t, a) {
    var e = vl;
    vl |= 2;
    var u = ir(), n = cr();
    (pl !== l || il !== t) && (bn = null, Se(l, t)), t = !1;
    var i = Dl;
    l: do
      try {
        if (yl !== 0 && el !== null) {
          var c = el, r = vt;
          switch (yl) {
            case 8:
              Dc(), i = 6;
              break l;
            case 3:
            case 2:
            case 9:
            case 6:
              dt.current === null && (t = !0);
              var g = yl;
              if (yl = 0, vt = null, _e(l, c, r, g), a && ye) {
                i = 0;
                break l;
              }
              break;
            default:
              g = yl, yl = 0, vt = null, _e(l, c, r, g);
          }
        }
        Xo(), i = Dl;
        break;
      } catch (A) {
        ur(l, A);
      }
    while (!0);
    return t && l.shellSuspendCounter++, Gt = Ua = null, vl = e, T.H = u, T.A = n, el === null && (pl = null, il = 0, Gu()), i;
  }
  function Xo() {
    for (; el !== null; ) fr(el);
  }
  function Qo(l, t) {
    var a = vl;
    vl |= 2;
    var e = ir(), u = cr();
    pl !== l || il !== t ? (bn = null, gn = it() + 500, Se(l, t)) : ye = je(l, t);
    l: do
      try {
        if (yl !== 0 && el !== null) {
          t = el;
          var n = vt;
          t: switch (yl) {
            case 1:
              yl = 0, vt = null, _e(l, t, n, 1);
              break;
            case 2:
            case 9:
              if (zs(n)) {
                yl = 0, vt = null, sr(t);
                break;
              }
              t = function() {
                yl !== 2 && yl !== 9 || pl !== l || (yl = 7), Ft(l);
              }, n.then(t, t);
              break l;
            case 3:
              yl = 7;
              break l;
            case 4:
              yl = 5;
              break l;
            case 7:
              zs(n) ? (yl = 0, vt = null, sr(t)) : (yl = 0, vt = null, _e(l, t, n, 7));
              break;
            case 5:
              var i = null;
              switch (el.tag) {
                case 26:
                  i = el.memoizedState;
                case 5:
                case 27:
                  var c = el;
                  if (i ? $r(i) : c.stateNode.complete) {
                    yl = 0, vt = null;
                    var r = c.sibling;
                    if (r !== null) el = r;
                    else {
                      var g = c.return;
                      g !== null ? (el = g, zn(g)) : el = null;
                    }
                    break t;
                  }
              }
              yl = 0, vt = null, _e(l, t, n, 5);
              break;
            case 6:
              yl = 0, vt = null, _e(l, t, n, 6);
              break;
            case 8:
              Dc(), Dl = 6;
              break l;
            default:
              throw Error(s(462));
          }
        }
        Zo();
        break;
      } catch (A) {
        ur(l, A);
      }
    while (!0);
    return Gt = Ua = null, T.H = e, T.A = u, vl = a, el !== null ? 0 : (pl = null, il = 0, Gu(), Dl);
  }
  function Zo() {
    for (; el !== null && !bd(); ) fr(el);
  }
  function fr(l) {
    var t = x0(l.alternate, l, $t);
    l.memoizedProps = l.pendingProps, t === null ? zn(l) : el = t;
  }
  function sr(l) {
    var t = l, a = t.alternate;
    switch (t.tag) {
      case 15:
      case 0:
        t = A0(a, t, t.pendingProps, t.type, void 0, il);
        break;
      case 11:
        t = A0(a, t, t.pendingProps, t.type.render, t.ref, il);
        break;
      case 5:
        Ji(t);
      default:
        R0(a, t), t = el = rs(t, $t), t = x0(a, t, $t);
    }
    l.memoizedProps = l.pendingProps, t === null ? zn(l) : el = t;
  }
  function _e(l, t, a, e) {
    Gt = Ua = null, Ji(t), se = null, Ke = 0;
    var u = t.return;
    try {
      if (Do(l, u, t, a, il)) {
        Dl = 1, fn(l, bt(a, l.current)), el = null;
        return;
      }
    } catch (n) {
      if (u !== null) throw el = u, n;
      Dl = 1, fn(l, bt(a, l.current)), el = null;
      return;
    }
    t.flags & 32768 ? (fl || e === 1 ? l = !0 : ye || (il & 536870912) !== 0 ? l = !1 : (ra = l = !0, (e === 2 || e === 9 || e === 3 || e === 6) && (e = dt.current, e !== null && e.tag === 13 && (e.flags |= 16384))), rr(t, l)) : zn(t);
  }
  function zn(l) {
    var t = l;
    do {
      if ((t.flags & 32768) !== 0) {
        rr(t, ra);
        return;
      }
      l = t.return;
      var a = Ho(t.alternate, t, $t);
      if (a !== null) {
        el = a;
        return;
      }
      if (t = t.sibling, t !== null) {
        el = t;
        return;
      }
      el = t = l;
    } while (t !== null);
    Dl === 0 && (Dl = 5);
  }
  function rr(l, t) {
    do {
      var a = Ro(l.alternate, l);
      if (a !== null) {
        a.flags &= 32767, el = a;
        return;
      }
      if (a = l.return, a !== null && (a.flags |= 32768, a.subtreeFlags = 0, a.deletions = null), !t && (l = l.sibling, l !== null)) {
        el = l;
        return;
      }
      el = l = a;
    } while (l !== null);
    Dl = 6, el = null;
  }
  function dr(l, t, a, e, u, n, i, c, r) {
    l.cancelPendingCommit = null;
    do
      pn();
    while (Ll !== 0);
    if ((vl & 6) !== 0) throw Error(s(327));
    if (t !== null) {
      if (t === l.current) throw Error(s(177));
      if (n = t.lanes | t.childLanes, n |= Si, jd(l, a, n, i, c, r), l === pl && (el = pl = null, il = 0), be = t, va = l, Wt = a, Nc = n, jc = u, lr = e, (t.subtreeFlags & 10256) !== 0 || (t.flags & 10256) !== 0 ? (l.callbackNode = null, l.callbackPriority = 0, Jo(pu, function() {
        return yr(), null;
      })) : (l.callbackNode = null, l.callbackPriority = 0), e = (t.flags & 13878) !== 0, (t.subtreeFlags & 13878) !== 0 || e) {
        e = T.T, T.T = null, u = C.p, C.p = 2, i = vl, vl |= 4;
        try {
          Co(l, t, a);
        } finally {
          vl = i, C.p = u, T.T = e;
        }
      }
      Ll = 1, or(), vr(), mr();
    }
  }
  function or() {
    if (Ll === 1) {
      Ll = 0;
      var l = va, t = be, a = (t.flags & 13878) !== 0;
      if ((t.subtreeFlags & 13878) !== 0 || a) {
        a = T.T, T.T = null;
        var e = C.p;
        C.p = 2;
        var u = vl;
        vl |= 4;
        try {
          J0(t, l);
          var n = Zc, i = ts(l.containerInfo), c = n.focusedElem, r = n.selectionRange;
          if (i !== c && c && c.ownerDocument && ls(c.ownerDocument.documentElement, c)) {
            if (r !== null && mi(c)) {
              var g = r.start, A = r.end;
              if (A === void 0 && (A = g), "selectionStart" in c) c.selectionStart = g, c.selectionEnd = Math.min(A, c.value.length);
              else {
                var j = c.ownerDocument || document, b = j && j.defaultView || window;
                if (b.getSelection) {
                  var z = b.getSelection(), Q = c.textContent.length, K = Math.min(r.start, Q), zl = r.end === void 0 ? K : Math.min(r.end, Q);
                  !z.extend && K > zl && (i = zl, zl = K, K = i);
                  var h = Pf(c, K), o = Pf(c, zl);
                  if (h && o && (z.rangeCount !== 1 || z.anchorNode !== h.node || z.anchorOffset !== h.offset || z.focusNode !== o.node || z.focusOffset !== o.offset)) {
                    var y = j.createRange();
                    y.setStart(h.node, h.offset), z.removeAllRanges(), K > zl ? (z.addRange(y), z.extend(o.node, o.offset)) : (y.setEnd(o.node, o.offset), z.addRange(y));
                  }
                }
              }
            }
            for (j = [], z = c; z = z.parentNode; ) z.nodeType === 1 && j.push({
              element: z,
              left: z.scrollLeft,
              top: z.scrollTop
            });
            for (typeof c.focus == "function" && c.focus(), c = 0; c < j.length; c++) {
              var N = j[c];
              N.element.scrollLeft = N.left, N.element.scrollTop = N.top;
            }
          }
          Rn = !!Qc, Zc = Qc = null;
        } finally {
          vl = u, C.p = e, T.T = a;
        }
      }
      l.current = t, Ll = 2;
    }
  }
  function vr() {
    if (Ll === 2) {
      Ll = 0;
      var l = va, t = be, a = (t.flags & 8772) !== 0;
      if ((t.subtreeFlags & 8772) !== 0 || a) {
        a = T.T, T.T = null;
        var e = C.p;
        C.p = 2;
        var u = vl;
        vl |= 4;
        try {
          Q0(l, t.alternate, t);
        } finally {
          vl = u, C.p = e, T.T = a;
        }
      }
      Ll = 3;
    }
  }
  function mr() {
    if (Ll === 4 || Ll === 3) {
      Ll = 0, Sd();
      var l = va, t = be, a = Wt, e = lr;
      (t.subtreeFlags & 10256) !== 0 || (t.flags & 10256) !== 0 ? Ll = 5 : (Ll = 0, be = va = null, hr(l, l.pendingLanes));
      var u = l.pendingLanes;
      if (u === 0 && (oa = null), $n(a), t = t.stateNode, ct && typeof ct.onCommitFiberRoot == "function") try {
        ct.onCommitFiberRoot(Ne, t, void 0, (t.current.flags & 128) === 128);
      } catch {
      }
      if (e !== null) {
        t = T.T, u = C.p, C.p = 2, T.T = null;
        try {
          for (var n = l.onRecoverableError, i = 0; i < e.length; i++) {
            var c = e[i];
            n(c.value, { componentStack: c.stack });
          }
        } finally {
          T.T = t, C.p = u;
        }
      }
      (Wt & 3) !== 0 && pn(), Ft(l), u = l.pendingLanes, (a & 261930) !== 0 && (u & 42) !== 0 ? l === Oc ? fu++ : (fu = 0, Oc = l) : fu = 0, su(0, !1);
    }
  }
  function hr(l, t) {
    (l.pooledCacheLanes &= t) === 0 && (t = l.pooledCache, t != null && (l.pooledCache = null, Le(t)));
  }
  function pn() {
    return or(), vr(), mr(), yr();
  }
  function yr() {
    if (Ll !== 5) return !1;
    var l = va, t = Nc;
    Nc = 0;
    var a = $n(Wt), e = T.T, u = C.p;
    try {
      C.p = 32 > a ? 32 : a, T.T = null, a = jc, jc = null;
      var n = va, i = Wt;
      if (Ll = 0, be = va = null, Wt = 0, (vl & 6) !== 0) throw Error(s(331));
      var c = vl;
      if (vl |= 4, F0(n.current), k0(n, n.current, i, a), vl = c, su(0, !1), ct && typeof ct.onPostCommitFiberRoot == "function") try {
        ct.onPostCommitFiberRoot(Ne, n);
      } catch {
      }
      return !0;
    } finally {
      C.p = u, T.T = e, hr(l, t);
    }
  }
  function gr(l, t, a) {
    t = bt(a, t), t = cc(l.stateNode, t, 2), l = qa(l, t, 2), l !== null && (Nu(l, 2), Ft(l));
  }
  function gl(l, t, a) {
    if (l.tag === 3) gr(l, l, a);
    else for (; t !== null; ) {
      if (t.tag === 3) {
        gr(t, l, a);
        break;
      } else if (t.tag === 1) {
        var e = t.stateNode;
        if (typeof t.type.getDerivedStateFromError == "function" || typeof e.componentDidCatch == "function" && (oa === null || !oa.has(e))) {
          l = bt(a, l), a = b0(2), e = qa(t, a, 2), e !== null && (S0(a, e, t, l), Nu(e, 2), Ft(e));
          break;
        }
      }
      t = t.return;
    }
  }
  function xc(l, t, a) {
    var e = l.pingCache;
    if (e === null) {
      e = l.pingCache = new qo();
      var u = /* @__PURE__ */ new Set();
      e.set(t, u);
    } else u = e.get(t), u === void 0 && (u = /* @__PURE__ */ new Set(), e.set(t, u));
    u.has(a) || (Tc = !0, u.add(a), l = Lo.bind(null, l, t, a), t.then(l, l));
  }
  function Lo(l, t, a) {
    var e = l.pingCache;
    e !== null && e.delete(t), l.pingedLanes |= l.suspendedLanes & a, l.warmLanes &= ~a, pl === l && (il & a) === a && (Dl === 4 || Dl === 3 && (il & 62914560) === il && 300 > it() - yn ? (vl & 2) === 0 && Se(l, 0) : Mc |= a, ge === il && (ge = 0)), Ft(l);
  }
  function br(l, t) {
    t === 0 && (t = mf()), l = ja(l, t), l !== null && (Nu(l, t), Ft(l));
  }
  function Vo(l) {
    var t = l.memoizedState, a = 0;
    t !== null && (a = t.retryLane), br(l, a);
  }
  function Ko(l, t) {
    var a = 0;
    switch (l.tag) {
      case 31:
      case 13:
        var e = l.stateNode, u = l.memoizedState;
        u !== null && (a = u.retryLane);
        break;
      case 19:
        e = l.stateNode;
        break;
      case 22:
        e = l.stateNode._retryCache;
        break;
      default:
        throw Error(s(314));
    }
    e !== null && e.delete(t), br(l, a);
  }
  function Jo(l, t) {
    return Jn(l, t);
  }
  var En = null, ze = null, Hc = !1, Tn = !1, Rc = !1, ha = 0;
  function Ft(l) {
    l !== ze && l.next === null && (ze === null ? En = ze = l : ze = ze.next = l), Tn = !0, Hc || (Hc = !0, ko());
  }
  function su(l, t) {
    if (!Rc && Tn) {
      Rc = !0;
      do
        for (var a = !1, e = En; e !== null; ) {
          if (!t) if (l !== 0) {
            var u = e.pendingLanes;
            if (u === 0) var n = 0;
            else {
              var i = e.suspendedLanes, c = e.pingedLanes;
              n = (1 << 31 - ft(42 | l) + 1) - 1, n &= u & ~(i & ~c), n = n & 201326741 ? n & 201326741 | 1 : n ? n | 2 : 0;
            }
            n !== 0 && (a = !0, pr(e, n));
          } else n = il, n = Au(e, e === pl ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), (n & 3) === 0 || je(e, n) || (a = !0, pr(e, n));
          e = e.next;
        }
      while (a);
      Rc = !1;
    }
  }
  function wo() {
    Sr();
  }
  function Sr() {
    Tn = Hc = !1;
    var l = 0;
    ha !== 0 && av() && (l = ha);
    for (var t = it(), a = null, e = En; e !== null; ) {
      var u = e.next, n = _r(e, t);
      n === 0 ? (e.next = null, a === null ? En = u : a.next = u, u === null && (ze = a)) : (a = e, (l !== 0 || (n & 3) !== 0) && (Tn = !0)), e = u;
    }
    Ll !== 0 && Ll !== 5 || su(l, !1), ha !== 0 && (ha = 0);
  }
  function _r(l, t) {
    for (var a = l.suspendedLanes, e = l.pingedLanes, u = l.expirationTimes, n = l.pendingLanes & -62914561; 0 < n; ) {
      var i = 31 - ft(n), c = 1 << i, r = u[i];
      r === -1 ? ((c & a) === 0 || (c & e) !== 0) && (u[i] = Nd(c, t)) : r <= t && (l.expiredLanes |= c), n &= ~c;
    }
    if (t = pl, a = il, a = Au(l, l === t ? a : 0, l.cancelPendingCommit !== null || l.timeoutHandle !== -1), e = l.callbackNode, a === 0 || l === t && (yl === 2 || yl === 9) || l.cancelPendingCommit !== null) return e !== null && e !== null && wn(e), l.callbackNode = null, l.callbackPriority = 0;
    if ((a & 3) === 0 || je(l, a)) {
      if (t = a & -a, t === l.callbackPriority) return t;
      switch (e !== null && wn(e), $n(a)) {
        case 2:
        case 8:
          a = of;
          break;
        case 32:
          a = pu;
          break;
        case 268435456:
          a = vf;
          break;
        default:
          a = pu;
      }
      return e = zr.bind(null, l), a = Jn(a, e), l.callbackPriority = t, l.callbackNode = a, t;
    }
    return e !== null && e !== null && wn(e), l.callbackPriority = 2, l.callbackNode = null, 2;
  }
  function zr(l, t) {
    if (Ll !== 0 && Ll !== 5) return l.callbackNode = null, l.callbackPriority = 0, null;
    var a = l.callbackNode;
    if (pn() && l.callbackNode !== a) return null;
    var e = il;
    return e = Au(l, l === pl ? e : 0, l.cancelPendingCommit !== null || l.timeoutHandle !== -1), e === 0 ? null : (ar(l, e, t), _r(l, it()), l.callbackNode != null && l.callbackNode === a ? zr.bind(null, l) : null);
  }
  function pr(l, t) {
    if (pn()) return null;
    ar(l, t, !0);
  }
  function ko() {
    uv(function() {
      (vl & 6) !== 0 ? Jn(df, wo) : Sr();
    });
  }
  function Cc() {
    if (ha === 0) {
      var l = ie;
      l === 0 && (l = Eu, Eu <<= 1, (Eu & 261888) === 0 && (Eu = 256)), ha = l;
    }
    return ha;
  }
  function Er(l) {
    return l == null || typeof l == "symbol" || typeof l == "boolean" ? null : typeof l == "function" ? l : Uu("" + l);
  }
  function Tr(l, t) {
    var a = t.ownerDocument.createElement("input");
    return a.name = t.name, a.value = t.value, l.id && a.setAttribute("form", l.id), t.parentNode.insertBefore(a, t), l = new FormData(l), a.parentNode.removeChild(a), l;
  }
  function $o(l, t, a, e, u) {
    if (t === "submit" && a && a.stateNode === u) {
      var n = Er((u[Pl] || null).action), i = e.submitter;
      i && (t = (t = i[Pl] || null) ? Er(t.formAction) : i.getAttribute("formAction"), t !== null && (n = t, i = null));
      var c = new Cu("action", "action", null, e, u);
      l.push({
        event: c,
        listeners: [{
          instance: null,
          listener: function() {
            if (e.defaultPrevented) {
              if (ha !== 0) {
                var r = i ? Tr(u, i) : new FormData(u);
                tc(a, {
                  pending: !0,
                  data: r,
                  method: u.method,
                  action: n
                }, null, r);
              }
            } else typeof n == "function" && (c.preventDefault(), r = i ? Tr(u, i) : new FormData(u), tc(a, {
              pending: !0,
              data: r,
              method: u.method,
              action: n
            }, n, r));
          },
          currentTarget: u
        }]
      });
    }
  }
  for (var Bc = 0; Bc < bi.length; Bc++) {
    var Yc = bi[Bc];
    At(Yc.toLowerCase(), "on" + (Yc[0].toUpperCase() + Yc.slice(1)));
  }
  At(us, "onAnimationEnd"), At(ns, "onAnimationIteration"), At(is, "onAnimationStart"), At("dblclick", "onDoubleClick"), At("focusin", "onFocus"), At("focusout", "onBlur"), At(so, "onTransitionRun"), At(ro, "onTransitionStart"), At(oo, "onTransitionCancel"), At(cs, "onTransitionEnd"), Ja("onMouseEnter", ["mouseout", "mouseover"]), Ja("onMouseLeave", ["mouseout", "mouseover"]), Ja("onPointerEnter", ["pointerout", "pointerover"]), Ja("onPointerLeave", ["pointerout", "pointerover"]), Ta("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), Ta("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), Ta("onBeforeInput", [
    "compositionend",
    "keypress",
    "textInput",
    "paste"
  ]), Ta("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), Ta("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), Ta("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
  var ru = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), Wo = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(ru));
  function Mr(l, t) {
    t = (t & 4) !== 0;
    for (var a = 0; a < l.length; a++) {
      var e = l[a], u = e.event;
      e = e.listeners;
      l: {
        var n = void 0;
        if (t) for (var i = e.length - 1; 0 <= i; i--) {
          var c = e[i], r = c.instance, g = c.currentTarget;
          if (c = c.listener, r !== n && u.isPropagationStopped()) break l;
          n = c, u.currentTarget = g;
          try {
            n(u);
          } catch (A) {
            qu(A);
          }
          u.currentTarget = null, n = r;
        }
        else for (i = 0; i < e.length; i++) {
          if (c = e[i], r = c.instance, g = c.currentTarget, c = c.listener, r !== n && u.isPropagationStopped()) break l;
          n = c, u.currentTarget = g;
          try {
            n(u);
          } catch (A) {
            qu(A);
          }
          u.currentTarget = null, n = r;
        }
      }
    }
  }
  function ul(l, t) {
    var a = t[Wn];
    a === void 0 && (a = t[Wn] = /* @__PURE__ */ new Set());
    var e = l + "__bubble";
    a.has(e) || (Nr(t, l, 2, !1), a.add(e));
  }
  function qc(l, t, a) {
    var e = 0;
    t && (e |= 4), Nr(a, l, e, t);
  }
  var Mn = "_reactListening" + Math.random().toString(36).slice(2);
  function Ar(l) {
    if (!l[Mn]) {
      l[Mn] = !0, pf.forEach(function(a) {
        a !== "selectionchange" && (Wo.has(a) || qc(a, !1, l), qc(a, !0, l));
      });
      var t = l.nodeType === 9 ? l : l.ownerDocument;
      t === null || t[Mn] || (t[Mn] = !0, qc("selectionchange", !1, t));
    }
  }
  function Nr(l, t, a, e) {
    switch (ld(t)) {
      case 2:
        var u = Av;
        break;
      case 8:
        u = Nv;
        break;
      default:
        u = Pc;
    }
    a = u.bind(null, t, a, l), u = void 0, !ni || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (u = !0), e ? u !== void 0 ? l.addEventListener(t, a, {
      capture: !0,
      passive: u
    }) : l.addEventListener(t, a, !0) : u !== void 0 ? l.addEventListener(t, a, { passive: u }) : l.addEventListener(t, a, !1);
  }
  function Gc(l, t, a, e, u) {
    var n = e;
    if ((t & 1) === 0 && (t & 2) === 0 && e !== null) l: for (; ; ) {
      if (e === null) return;
      var i = e.tag;
      if (i === 3 || i === 4) {
        var c = e.stateNode.containerInfo;
        if (c === u) break;
        if (i === 4) for (i = e.return; i !== null; ) {
          var r = i.tag;
          if ((r === 3 || r === 4) && i.stateNode.containerInfo === u) return;
          i = i.return;
        }
        for (; c !== null; ) {
          if (i = La(c), i === null) return;
          if (r = i.tag, r === 5 || r === 6 || r === 26 || r === 27) {
            e = n = i;
            continue l;
          }
          c = c.parentNode;
        }
      }
      e = e.return;
    }
    Rf(function() {
      var g = n, A = ei(a), j = [];
      l: {
        var b = fs.get(l);
        if (b !== void 0) {
          var z = Cu, Q = l;
          switch (l) {
            case "keypress":
              if (Hu(a) === 0) break l;
            case "keydown":
            case "keyup":
              z = Jd;
              break;
            case "focusin":
              Q = "focus", z = si;
              break;
            case "focusout":
              Q = "blur", z = si;
              break;
            case "beforeblur":
            case "afterblur":
              z = si;
              break;
            case "click":
              if (a.button === 2) break l;
            case "auxclick":
            case "dblclick":
            case "mousedown":
            case "mousemove":
            case "mouseup":
            case "mouseout":
            case "mouseover":
            case "contextmenu":
              z = Yf;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              z = Gd;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              z = wd;
              break;
            case us:
            case ns:
            case is:
              z = Xd;
              break;
            case cs:
              z = kd;
              break;
            case "scroll":
            case "scrollend":
              z = qd;
              break;
            case "wheel":
              z = $d;
              break;
            case "copy":
            case "cut":
            case "paste":
              z = Qd;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              z = Gf;
              break;
            case "toggle":
            case "beforetoggle":
              z = Wd;
          }
          var K = (t & 4) !== 0, zl = !K && (l === "scroll" || l === "scrollend"), h = K ? b !== null ? b + "Capture" : null : b;
          K = [];
          for (var o = g, y; o !== null; ) {
            var N = o;
            if (y = N.stateNode, N = N.tag, N !== 5 && N !== 26 && N !== 27 || y === null || h === null || (N = xe(o, h), N != null && K.push(du(o, N, y))), zl) break;
            o = o.return;
          }
          0 < K.length && (b = new z(b, Q, null, a, A), j.push({
            event: b,
            listeners: K
          }));
        }
      }
      if ((t & 7) === 0) {
        l: {
          if (b = l === "mouseover" || l === "pointerover", z = l === "mouseout" || l === "pointerout", b && a !== ai && (Q = a.relatedTarget || a.fromElement) && (La(Q) || Q[Oe])) break l;
          if ((z || b) && (b = A.window === A ? A : (b = A.ownerDocument) ? b.defaultView || b.parentWindow : window, z ? (Q = a.relatedTarget || a.toElement, z = g, Q = Q ? La(Q) : null, Q !== null && (zl = x(Q), K = Q.tag, Q !== zl || K !== 5 && K !== 27 && K !== 6) && (Q = null)) : (z = null, Q = g), z !== Q)) {
            if (K = Yf, N = "onMouseLeave", h = "onMouseEnter", o = "mouse", (l === "pointerout" || l === "pointerover") && (K = Gf, N = "onPointerLeave", h = "onPointerEnter", o = "pointer"), zl = z == null ? b : Ue(z), y = Q == null ? b : Ue(Q), b = new K(N, o + "leave", z, a, A), b.target = zl, b.relatedTarget = y, N = null, La(A) === g && (K = new K(h, o + "enter", Q, a, A), K.target = y, K.relatedTarget = zl, N = K), zl = N, z && Q) t: {
              for (K = Fo, h = z, o = Q, y = 0, N = h; N; N = K(N)) y++;
              N = 0;
              for (var V = o; V; V = K(V)) N++;
              for (; 0 < y - N; ) h = K(h), y--;
              for (; 0 < N - y; ) o = K(o), N--;
              for (; y--; ) {
                if (h === o || o !== null && h === o.alternate) {
                  K = h;
                  break t;
                }
                h = K(h), o = K(o);
              }
              K = null;
            }
            else K = null;
            z !== null && jr(j, b, z, K, !1), Q !== null && zl !== null && jr(j, zl, Q, K, !0);
          }
        }
        l: {
          if (b = g ? Ue(g) : window, z = b.nodeName && b.nodeName.toLowerCase(), z === "select" || z === "input" && b.type === "file") var dl = wf;
          else if (Kf(b)) if (kf) dl = io;
          else {
            dl = uo;
            var Z = eo;
          }
          else z = b.nodeName, !z || z.toLowerCase() !== "input" || b.type !== "checkbox" && b.type !== "radio" ? g && ti(g.elementType) && (dl = wf) : dl = no;
          if (dl && (dl = dl(l, g))) {
            Jf(j, dl, a, A);
            break l;
          }
          Z && Z(l, b, g), l === "focusout" && g && b.type === "number" && g.memoizedProps.value != null && li(b, "number", b.value);
        }
        switch (Z = g ? Ue(g) : window, l) {
          case "focusin":
            (Kf(Z) || Z.contentEditable === "true") && (Ia = Z, hi = g, Xe = null);
            break;
          case "focusout":
            Xe = hi = Ia = null;
            break;
          case "mousedown":
            yi = !0;
            break;
          case "contextmenu":
          case "mouseup":
          case "dragend":
            yi = !1, as(j, a, A);
            break;
          case "selectionchange":
            if (fo) break;
          case "keydown":
          case "keyup":
            as(j, a, A);
        }
        var I;
        if (di) l: {
          switch (l) {
            case "compositionstart":
              var cl = "onCompositionStart";
              break l;
            case "compositionend":
              cl = "onCompositionEnd";
              break l;
            case "compositionupdate":
              cl = "onCompositionUpdate";
              break l;
          }
          cl = void 0;
        }
        else Fa ? Lf(l, a) && (cl = "onCompositionEnd") : l === "keydown" && a.keyCode === 229 && (cl = "onCompositionStart");
        cl && (Xf && a.locale !== "ko" && (Fa || cl !== "onCompositionStart" ? cl === "onCompositionEnd" && Fa && (I = Cf()) : (ta = A, ii = "value" in ta ? ta.value : ta.textContent, Fa = !0)), Z = An(g, cl), 0 < Z.length && (cl = new qf(cl, l, null, a, A), j.push({
          event: cl,
          listeners: Z
        }), I ? cl.data = I : (I = Vf(a), I !== null && (cl.data = I)))), (I = Id ? Pd(l, a) : lo(l, a)) && (cl = An(g, "onBeforeInput"), 0 < cl.length && (Z = new qf("onBeforeInput", "beforeinput", null, a, A), j.push({
          event: Z,
          listeners: cl
        }), Z.data = I)), $o(j, l, g, a, A);
      }
      Mr(j, t);
    });
  }
  function du(l, t, a) {
    return {
      instance: l,
      listener: t,
      currentTarget: a
    };
  }
  function An(l, t) {
    for (var a = t + "Capture", e = []; l !== null; ) {
      var u = l, n = u.stateNode;
      if (u = u.tag, u !== 5 && u !== 26 && u !== 27 || n === null || (u = xe(l, a), u != null && e.unshift(du(l, u, n)), u = xe(l, t), u != null && e.push(du(l, u, n))), l.tag === 3) return e;
      l = l.return;
    }
    return [];
  }
  function Fo(l) {
    if (l === null) return null;
    do
      l = l.return;
    while (l && l.tag !== 5 && l.tag !== 27);
    return l || null;
  }
  function jr(l, t, a, e, u) {
    for (var n = t._reactName, i = []; a !== null && a !== e; ) {
      var c = a, r = c.alternate, g = c.stateNode;
      if (c = c.tag, r !== null && r === e) break;
      c !== 5 && c !== 26 && c !== 27 || g === null || (r = g, u ? (g = xe(a, n), g != null && i.unshift(du(a, g, r))) : u || (g = xe(a, n), g != null && i.push(du(a, g, r)))), a = a.return;
    }
    i.length !== 0 && l.push({
      event: t,
      listeners: i
    });
  }
  var Io = /\r\n?/g, Po = /\u0000|\uFFFD/g;
  function Or(l) {
    return (typeof l == "string" ? l : "" + l).replace(Io, `
`).replace(Po, "");
  }
  function Dr(l, t) {
    return t = Or(t), Or(l) === t;
  }
  function _l(l, t, a, e, u, n) {
    switch (a) {
      case "children":
        typeof e == "string" ? t === "body" || t === "textarea" && e === "" || ka(l, e) : (typeof e == "number" || typeof e == "bigint") && t !== "body" && ka(l, "" + e);
        break;
      case "className":
        Ou(l, "class", e);
        break;
      case "tabIndex":
        Ou(l, "tabindex", e);
        break;
      case "dir":
      case "role":
      case "viewBox":
      case "width":
      case "height":
        Ou(l, a, e);
        break;
      case "style":
        xf(l, e, n);
        break;
      case "data":
        if (t !== "object") {
          Ou(l, "data", e);
          break;
        }
      case "src":
      case "href":
        if (e === "" && (t !== "a" || a !== "href")) {
          l.removeAttribute(a);
          break;
        }
        if (e == null || typeof e == "function" || typeof e == "symbol" || typeof e == "boolean") {
          l.removeAttribute(a);
          break;
        }
        e = Uu("" + e), l.setAttribute(a, e);
        break;
      case "action":
      case "formAction":
        if (typeof e == "function") {
          l.setAttribute(a, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
          break;
        } else typeof n == "function" && (a === "formAction" ? (t !== "input" && _l(l, t, "name", u.name, u, null), _l(l, t, "formEncType", u.formEncType, u, null), _l(l, t, "formMethod", u.formMethod, u, null), _l(l, t, "formTarget", u.formTarget, u, null)) : (_l(l, t, "encType", u.encType, u, null), _l(l, t, "method", u.method, u, null), _l(l, t, "target", u.target, u, null)));
        if (e == null || typeof e == "symbol" || typeof e == "boolean") {
          l.removeAttribute(a);
          break;
        }
        e = Uu("" + e), l.setAttribute(a, e);
        break;
      case "onClick":
        e != null && (l.onclick = Ct);
        break;
      case "onScroll":
        e != null && ul("scroll", l);
        break;
      case "onScrollEnd":
        e != null && ul("scrollend", l);
        break;
      case "dangerouslySetInnerHTML":
        if (e != null) {
          if (typeof e != "object" || !("__html" in e)) throw Error(s(61));
          if (a = e.__html, a != null) {
            if (u.children != null) throw Error(s(60));
            l.innerHTML = a;
          }
        }
        break;
      case "multiple":
        l.multiple = e && typeof e != "function" && typeof e != "symbol";
        break;
      case "muted":
        l.muted = e && typeof e != "function" && typeof e != "symbol";
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "defaultValue":
      case "defaultChecked":
      case "innerHTML":
      case "ref":
        break;
      case "autoFocus":
        break;
      case "xlinkHref":
        if (e == null || typeof e == "function" || typeof e == "boolean" || typeof e == "symbol") {
          l.removeAttribute("xlink:href");
          break;
        }
        a = Uu("" + e), l.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", a);
        break;
      case "contentEditable":
      case "spellCheck":
      case "draggable":
      case "value":
      case "autoReverse":
      case "externalResourcesRequired":
      case "focusable":
      case "preserveAlpha":
        e != null && typeof e != "function" && typeof e != "symbol" ? l.setAttribute(a, "" + e) : l.removeAttribute(a);
        break;
      case "inert":
      case "allowFullScreen":
      case "async":
      case "autoPlay":
      case "controls":
      case "default":
      case "defer":
      case "disabled":
      case "disablePictureInPicture":
      case "disableRemotePlayback":
      case "formNoValidate":
      case "hidden":
      case "loop":
      case "noModule":
      case "noValidate":
      case "open":
      case "playsInline":
      case "readOnly":
      case "required":
      case "reversed":
      case "scoped":
      case "seamless":
      case "itemScope":
        e && typeof e != "function" && typeof e != "symbol" ? l.setAttribute(a, "") : l.removeAttribute(a);
        break;
      case "capture":
      case "download":
        e === !0 ? l.setAttribute(a, "") : e !== !1 && e != null && typeof e != "function" && typeof e != "symbol" ? l.setAttribute(a, e) : l.removeAttribute(a);
        break;
      case "cols":
      case "rows":
      case "size":
      case "span":
        e != null && typeof e != "function" && typeof e != "symbol" && !isNaN(e) && 1 <= e ? l.setAttribute(a, e) : l.removeAttribute(a);
        break;
      case "rowSpan":
      case "start":
        e == null || typeof e == "function" || typeof e == "symbol" || isNaN(e) ? l.removeAttribute(a) : l.setAttribute(a, e);
        break;
      case "popover":
        ul("beforetoggle", l), ul("toggle", l), ju(l, "popover", e);
        break;
      case "xlinkActuate":
        Rt(l, "http://www.w3.org/1999/xlink", "xlink:actuate", e);
        break;
      case "xlinkArcrole":
        Rt(l, "http://www.w3.org/1999/xlink", "xlink:arcrole", e);
        break;
      case "xlinkRole":
        Rt(l, "http://www.w3.org/1999/xlink", "xlink:role", e);
        break;
      case "xlinkShow":
        Rt(l, "http://www.w3.org/1999/xlink", "xlink:show", e);
        break;
      case "xlinkTitle":
        Rt(l, "http://www.w3.org/1999/xlink", "xlink:title", e);
        break;
      case "xlinkType":
        Rt(l, "http://www.w3.org/1999/xlink", "xlink:type", e);
        break;
      case "xmlBase":
        Rt(l, "http://www.w3.org/XML/1998/namespace", "xml:base", e);
        break;
      case "xmlLang":
        Rt(l, "http://www.w3.org/XML/1998/namespace", "xml:lang", e);
        break;
      case "xmlSpace":
        Rt(l, "http://www.w3.org/XML/1998/namespace", "xml:space", e);
        break;
      case "is":
        ju(l, "is", e);
        break;
      case "innerText":
      case "textContent":
        break;
      default:
        (!(2 < a.length) || a[0] !== "o" && a[0] !== "O" || a[1] !== "n" && a[1] !== "N") && (a = Bd.get(a) || a, ju(l, a, e));
    }
  }
  function Xc(l, t, a, e, u, n) {
    switch (a) {
      case "style":
        xf(l, e, n);
        break;
      case "dangerouslySetInnerHTML":
        if (e != null) {
          if (typeof e != "object" || !("__html" in e)) throw Error(s(61));
          if (a = e.__html, a != null) {
            if (u.children != null) throw Error(s(60));
            l.innerHTML = a;
          }
        }
        break;
      case "children":
        typeof e == "string" ? ka(l, e) : (typeof e == "number" || typeof e == "bigint") && ka(l, "" + e);
        break;
      case "onScroll":
        e != null && ul("scroll", l);
        break;
      case "onScrollEnd":
        e != null && ul("scrollend", l);
        break;
      case "onClick":
        e != null && (l.onclick = Ct);
        break;
      case "suppressContentEditableWarning":
      case "suppressHydrationWarning":
      case "innerHTML":
      case "ref":
        break;
      case "innerText":
      case "textContent":
        break;
      default:
        if (!Ef.hasOwnProperty(a)) l: {
          if (a[0] === "o" && a[1] === "n" && (u = a.endsWith("Capture"), t = a.slice(2, u ? a.length - 7 : void 0), n = l[Pl] || null, n = n != null ? n[a] : null, typeof n == "function" && l.removeEventListener(t, n, u), typeof e == "function")) {
            typeof n != "function" && n !== null && (a in l ? l[a] = null : l.hasAttribute(a) && l.removeAttribute(a)), l.addEventListener(t, e, u);
            break l;
          }
          a in l ? l[a] = e : e === !0 ? l.setAttribute(a, "") : ju(l, a, e);
        }
    }
  }
  function Wl(l, t, a) {
    switch (t) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "img":
        ul("error", l), ul("load", l);
        var e = !1, u = !1, n;
        for (n in a) if (a.hasOwnProperty(n)) {
          var i = a[n];
          if (i != null) switch (n) {
            case "src":
              e = !0;
              break;
            case "srcSet":
              u = !0;
              break;
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(s(137, t));
            default:
              _l(l, t, n, i, a, null);
          }
        }
        u && _l(l, t, "srcSet", a.srcSet, a, null), e && _l(l, t, "src", a.src, a, null);
        return;
      case "input":
        ul("invalid", l);
        var c = n = i = u = null, r = null, g = null;
        for (e in a) if (a.hasOwnProperty(e)) {
          var A = a[e];
          if (A != null) switch (e) {
            case "name":
              u = A;
              break;
            case "type":
              i = A;
              break;
            case "checked":
              r = A;
              break;
            case "defaultChecked":
              g = A;
              break;
            case "value":
              n = A;
              break;
            case "defaultValue":
              c = A;
              break;
            case "children":
            case "dangerouslySetInnerHTML":
              if (A != null) throw Error(s(137, t));
              break;
            default:
              _l(l, t, e, A, a, null);
          }
        }
        jf(l, n, c, r, g, i, u, !1);
        return;
      case "select":
        ul("invalid", l), e = i = n = null;
        for (u in a) if (a.hasOwnProperty(u) && (c = a[u], c != null)) switch (u) {
          case "value":
            n = c;
            break;
          case "defaultValue":
            i = c;
            break;
          case "multiple":
            e = c;
          default:
            _l(l, t, u, c, a, null);
        }
        t = n, a = i, l.multiple = !!e, t != null ? wa(l, !!e, t, !1) : a != null && wa(l, !!e, a, !0);
        return;
      case "textarea":
        ul("invalid", l), n = u = e = null;
        for (i in a) if (a.hasOwnProperty(i) && (c = a[i], c != null)) switch (i) {
          case "value":
            e = c;
            break;
          case "defaultValue":
            u = c;
            break;
          case "children":
            n = c;
            break;
          case "dangerouslySetInnerHTML":
            if (c != null) throw Error(s(91));
            break;
          default:
            _l(l, t, i, c, a, null);
        }
        Df(l, e, u, n);
        return;
      case "option":
        for (r in a) if (a.hasOwnProperty(r) && (e = a[r], e != null)) switch (r) {
          case "selected":
            l.selected = e && typeof e != "function" && typeof e != "symbol";
            break;
          default:
            _l(l, t, r, e, a, null);
        }
        return;
      case "dialog":
        ul("beforetoggle", l), ul("toggle", l), ul("cancel", l), ul("close", l);
        break;
      case "iframe":
      case "object":
        ul("load", l);
        break;
      case "video":
      case "audio":
        for (e = 0; e < ru.length; e++) ul(ru[e], l);
        break;
      case "image":
        ul("error", l), ul("load", l);
        break;
      case "details":
        ul("toggle", l);
        break;
      case "embed":
      case "source":
      case "link":
        ul("error", l), ul("load", l);
      case "area":
      case "base":
      case "br":
      case "col":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "track":
      case "wbr":
      case "menuitem":
        for (g in a) if (a.hasOwnProperty(g) && (e = a[g], e != null)) switch (g) {
          case "children":
          case "dangerouslySetInnerHTML":
            throw Error(s(137, t));
          default:
            _l(l, t, g, e, a, null);
        }
        return;
      default:
        if (ti(t)) {
          for (A in a) a.hasOwnProperty(A) && (e = a[A], e !== void 0 && Xc(l, t, A, e, a, void 0));
          return;
        }
    }
    for (c in a) a.hasOwnProperty(c) && (e = a[c], e != null && _l(l, t, c, e, a, null));
  }
  function lv(l, t, a, e) {
    switch (t) {
      case "div":
      case "span":
      case "svg":
      case "path":
      case "a":
      case "g":
      case "p":
      case "li":
        break;
      case "input":
        var u = null, n = null, i = null, c = null, r = null, g = null, A = null;
        for (z in a) {
          var j = a[z];
          if (a.hasOwnProperty(z) && j != null) switch (z) {
            case "checked":
              break;
            case "value":
              break;
            case "defaultValue":
              r = j;
            default:
              e.hasOwnProperty(z) || _l(l, t, z, null, e, j);
          }
        }
        for (var b in e) {
          var z = e[b];
          if (j = a[b], e.hasOwnProperty(b) && (z != null || j != null)) switch (b) {
            case "type":
              n = z;
              break;
            case "name":
              u = z;
              break;
            case "checked":
              g = z;
              break;
            case "defaultChecked":
              A = z;
              break;
            case "value":
              i = z;
              break;
            case "defaultValue":
              c = z;
              break;
            case "children":
            case "dangerouslySetInnerHTML":
              if (z != null) throw Error(s(137, t));
              break;
            default:
              z !== j && _l(l, t, b, z, e, j);
          }
        }
        Pn(l, i, c, r, g, A, n, u);
        return;
      case "select":
        z = i = c = b = null;
        for (n in a) if (r = a[n], a.hasOwnProperty(n) && r != null) switch (n) {
          case "value":
            break;
          case "multiple":
            z = r;
          default:
            e.hasOwnProperty(n) || _l(l, t, n, null, e, r);
        }
        for (u in e) if (n = e[u], r = a[u], e.hasOwnProperty(u) && (n != null || r != null)) switch (u) {
          case "value":
            b = n;
            break;
          case "defaultValue":
            c = n;
            break;
          case "multiple":
            i = n;
          default:
            n !== r && _l(l, t, u, n, e, r);
        }
        t = c, a = i, e = z, b != null ? wa(l, !!a, b, !1) : !!e != !!a && (t != null ? wa(l, !!a, t, !0) : wa(l, !!a, a ? [] : "", !1));
        return;
      case "textarea":
        z = b = null;
        for (c in a) if (u = a[c], a.hasOwnProperty(c) && u != null && !e.hasOwnProperty(c)) switch (c) {
          case "value":
            break;
          case "children":
            break;
          default:
            _l(l, t, c, null, e, u);
        }
        for (i in e) if (u = e[i], n = a[i], e.hasOwnProperty(i) && (u != null || n != null)) switch (i) {
          case "value":
            b = u;
            break;
          case "defaultValue":
            z = u;
            break;
          case "children":
            break;
          case "dangerouslySetInnerHTML":
            if (u != null) throw Error(s(91));
            break;
          default:
            u !== n && _l(l, t, i, u, e, n);
        }
        Of(l, b, z);
        return;
      case "option":
        for (var Q in a) if (b = a[Q], a.hasOwnProperty(Q) && b != null && !e.hasOwnProperty(Q)) switch (Q) {
          case "selected":
            l.selected = !1;
            break;
          default:
            _l(l, t, Q, null, e, b);
        }
        for (r in e) if (b = e[r], z = a[r], e.hasOwnProperty(r) && b !== z && (b != null || z != null)) switch (r) {
          case "selected":
            l.selected = b && typeof b != "function" && typeof b != "symbol";
            break;
          default:
            _l(l, t, r, b, e, z);
        }
        return;
      case "img":
      case "link":
      case "area":
      case "base":
      case "br":
      case "col":
      case "embed":
      case "hr":
      case "keygen":
      case "meta":
      case "param":
      case "source":
      case "track":
      case "wbr":
      case "menuitem":
        for (var K in a) b = a[K], a.hasOwnProperty(K) && b != null && !e.hasOwnProperty(K) && _l(l, t, K, null, e, b);
        for (g in e) if (b = e[g], z = a[g], e.hasOwnProperty(g) && b !== z && (b != null || z != null)) switch (g) {
          case "children":
          case "dangerouslySetInnerHTML":
            if (b != null) throw Error(s(137, t));
            break;
          default:
            _l(l, t, g, b, e, z);
        }
        return;
      default:
        if (ti(t)) {
          for (var zl in a) b = a[zl], a.hasOwnProperty(zl) && b !== void 0 && !e.hasOwnProperty(zl) && Xc(l, t, zl, void 0, e, b);
          for (A in e) b = e[A], z = a[A], !e.hasOwnProperty(A) || b === z || b === void 0 && z === void 0 || Xc(l, t, A, b, e, z);
          return;
        }
    }
    for (var h in a) b = a[h], a.hasOwnProperty(h) && b != null && !e.hasOwnProperty(h) && _l(l, t, h, null, e, b);
    for (j in e) b = e[j], z = a[j], !e.hasOwnProperty(j) || b === z || b == null && z == null || _l(l, t, j, b, e, z);
  }
  function Ur(l) {
    switch (l) {
      case "css":
      case "script":
      case "font":
      case "img":
      case "image":
      case "input":
      case "link":
        return !0;
      default:
        return !1;
    }
  }
  function tv() {
    if (typeof performance.getEntriesByType == "function") {
      for (var l = 0, t = 0, a = performance.getEntriesByType("resource"), e = 0; e < a.length; e++) {
        var u = a[e], n = u.transferSize, i = u.initiatorType, c = u.duration;
        if (n && c && Ur(i)) {
          for (i = 0, c = u.responseEnd, e += 1; e < a.length; e++) {
            var r = a[e], g = r.startTime;
            if (g > c) break;
            var A = r.transferSize, j = r.initiatorType;
            A && Ur(j) && (r = r.responseEnd, i += A * (r < c ? 1 : (c - g) / (r - g)));
          }
          if (--e, t += 8 * (n + i) / (u.duration / 1e3), l++, 10 < l) break;
        }
      }
      if (0 < l) return t / l / 1e6;
    }
    return navigator.connection && (l = navigator.connection.downlink, typeof l == "number") ? l : 5;
  }
  var Qc = null, Zc = null;
  function Nn(l) {
    return l.nodeType === 9 ? l : l.ownerDocument;
  }
  function xr(l) {
    switch (l) {
      case "http://www.w3.org/2000/svg":
        return 1;
      case "http://www.w3.org/1998/Math/MathML":
        return 2;
      default:
        return 0;
    }
  }
  function Hr(l, t) {
    if (l === 0) switch (t) {
      case "svg":
        return 1;
      case "math":
        return 2;
      default:
        return 0;
    }
    return l === 1 && t === "foreignObject" ? 0 : l;
  }
  function Lc(l, t) {
    return l === "textarea" || l === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
  }
  var Vc = null;
  function av() {
    var l = window.event;
    return l && l.type === "popstate" ? l === Vc ? !1 : (Vc = l, !0) : (Vc = null, !1);
  }
  var Rr = typeof setTimeout == "function" ? setTimeout : void 0, ev = typeof clearTimeout == "function" ? clearTimeout : void 0, Cr = typeof Promise == "function" ? Promise : void 0, uv = typeof queueMicrotask == "function" ? queueMicrotask : typeof Cr < "u" ? function(l) {
    return Cr.resolve(null).then(l).catch(nv);
  } : Rr;
  function nv(l) {
    setTimeout(function() {
      throw l;
    });
  }
  function ya(l) {
    return l === "head";
  }
  function Br(l, t) {
    var a = t, e = 0;
    do {
      var u = a.nextSibling;
      if (l.removeChild(a), u && u.nodeType === 8) if (a = u.data, a === "/$" || a === "/&") {
        if (e === 0) {
          l.removeChild(u), Me(t);
          return;
        }
        e--;
      } else if (a === "$" || a === "$?" || a === "$~" || a === "$!" || a === "&") e++;
      else if (a === "html") ou(l.ownerDocument.documentElement);
      else if (a === "head") {
        a = l.ownerDocument.head, ou(a);
        for (var n = a.firstChild; n; ) {
          var i = n.nextSibling, c = n.nodeName;
          n[De] || c === "SCRIPT" || c === "STYLE" || c === "LINK" && n.rel.toLowerCase() === "stylesheet" || a.removeChild(n), n = i;
        }
      } else a === "body" && ou(l.ownerDocument.body);
      a = u;
    } while (a);
    Me(t);
  }
  function Yr(l, t) {
    var a = l;
    l = 0;
    do {
      var e = a.nextSibling;
      if (a.nodeType === 1 ? t ? (a._stashedDisplay = a.style.display, a.style.display = "none") : (a.style.display = a._stashedDisplay || "", a.getAttribute("style") === "" && a.removeAttribute("style")) : a.nodeType === 3 && (t ? (a._stashedText = a.nodeValue, a.nodeValue = "") : a.nodeValue = a._stashedText || ""), e && e.nodeType === 8) if (a = e.data, a === "/$") {
        if (l === 0) break;
        l--;
      } else a !== "$" && a !== "$?" && a !== "$~" && a !== "$!" || l++;
      a = e;
    } while (a);
  }
  function Kc(l) {
    var t = l.firstChild;
    for (t && t.nodeType === 10 && (t = t.nextSibling); t; ) {
      var a = t;
      switch (t = t.nextSibling, a.nodeName) {
        case "HTML":
        case "HEAD":
        case "BODY":
          Kc(a), Fn(a);
          continue;
        case "SCRIPT":
        case "STYLE":
          continue;
        case "LINK":
          if (a.rel.toLowerCase() === "stylesheet") continue;
      }
      l.removeChild(a);
    }
  }
  function iv(l, t, a, e) {
    for (; l.nodeType === 1; ) {
      var u = a;
      if (l.nodeName.toLowerCase() !== t.toLowerCase()) {
        if (!e && (l.nodeName !== "INPUT" || l.type !== "hidden")) break;
      } else if (e) {
        if (!l[De]) switch (t) {
          case "meta":
            if (!l.hasAttribute("itemprop")) break;
            return l;
          case "link":
            if (n = l.getAttribute("rel"), n === "stylesheet" && l.hasAttribute("data-precedence")) break;
            if (n !== u.rel || l.getAttribute("href") !== (u.href == null || u.href === "" ? null : u.href) || l.getAttribute("crossorigin") !== (u.crossOrigin == null ? null : u.crossOrigin) || l.getAttribute("title") !== (u.title == null ? null : u.title)) break;
            return l;
          case "style":
            if (l.hasAttribute("data-precedence")) break;
            return l;
          case "script":
            if (n = l.getAttribute("src"), (n !== (u.src == null ? null : u.src) || l.getAttribute("type") !== (u.type == null ? null : u.type) || l.getAttribute("crossorigin") !== (u.crossOrigin == null ? null : u.crossOrigin)) && n && l.hasAttribute("async") && !l.hasAttribute("itemprop")) break;
            return l;
          default:
            return l;
        }
      } else if (t === "input" && l.type === "hidden") {
        var n = u.name == null ? null : "" + u.name;
        if (u.type === "hidden" && l.getAttribute("name") === n) return l;
      } else return l;
      if (l = Tt(l.nextSibling), l === null) break;
    }
    return null;
  }
  function cv(l, t, a) {
    if (t === "") return null;
    for (; l.nodeType !== 3; )
      if ((l.nodeType !== 1 || l.nodeName !== "INPUT" || l.type !== "hidden") && !a || (l = Tt(l.nextSibling), l === null)) return null;
    return l;
  }
  function qr(l, t) {
    for (; l.nodeType !== 8; )
      if ((l.nodeType !== 1 || l.nodeName !== "INPUT" || l.type !== "hidden") && !t || (l = Tt(l.nextSibling), l === null)) return null;
    return l;
  }
  function Jc(l) {
    return l.data === "$?" || l.data === "$~";
  }
  function wc(l) {
    return l.data === "$!" || l.data === "$?" && l.ownerDocument.readyState !== "loading";
  }
  function fv(l, t) {
    var a = l.ownerDocument;
    if (l.data === "$~") l._reactRetry = t;
    else if (l.data !== "$?" || a.readyState !== "loading") t();
    else {
      var e = function() {
        t(), a.removeEventListener("DOMContentLoaded", e);
      };
      a.addEventListener("DOMContentLoaded", e), l._reactRetry = e;
    }
  }
  function Tt(l) {
    for (; l != null; l = l.nextSibling) {
      var t = l.nodeType;
      if (t === 1 || t === 3) break;
      if (t === 8) {
        if (t = l.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
        if (t === "/$" || t === "/&") return null;
      }
    }
    return l;
  }
  var kc = null;
  function Gr(l) {
    l = l.nextSibling;
    for (var t = 0; l; ) {
      if (l.nodeType === 8) {
        var a = l.data;
        if (a === "/$" || a === "/&") {
          if (t === 0) return Tt(l.nextSibling);
          t--;
        } else a !== "$" && a !== "$!" && a !== "$?" && a !== "$~" && a !== "&" || t++;
      }
      l = l.nextSibling;
    }
    return null;
  }
  function Xr(l) {
    l = l.previousSibling;
    for (var t = 0; l; ) {
      if (l.nodeType === 8) {
        var a = l.data;
        if (a === "$" || a === "$!" || a === "$?" || a === "$~" || a === "&") {
          if (t === 0) return l;
          t--;
        } else a !== "/$" && a !== "/&" || t++;
      }
      l = l.previousSibling;
    }
    return null;
  }
  function Qr(l, t, a) {
    switch (t = Nn(a), l) {
      case "html":
        if (l = t.documentElement, !l) throw Error(s(452));
        return l;
      case "head":
        if (l = t.head, !l) throw Error(s(453));
        return l;
      case "body":
        if (l = t.body, !l) throw Error(s(454));
        return l;
      default:
        throw Error(s(451));
    }
  }
  function ou(l) {
    for (var t = l.attributes; t.length; ) l.removeAttributeNode(t[0]);
    Fn(l);
  }
  var Mt = /* @__PURE__ */ new Map(), Zr = /* @__PURE__ */ new Set();
  function jn(l) {
    return typeof l.getRootNode == "function" ? l.getRootNode() : l.nodeType === 9 ? l : l.ownerDocument;
  }
  var It = C.d;
  C.d = {
    f: sv,
    r: rv,
    D: dv,
    C: ov,
    L: vv,
    m: mv,
    X: yv,
    S: hv,
    M: gv
  };
  function sv() {
    var l = It.f(), t = Sn();
    return l || t;
  }
  function rv(l) {
    var t = Va(l);
    t !== null && t.tag === 5 && t.type === "form" ? c0(t) : It.r(l);
  }
  var pe = typeof document > "u" ? null : document;
  function Lr(l, t, a) {
    var e = pe;
    if (e && typeof t == "string" && t) {
      var u = yt(t);
      u = 'link[rel="' + l + '"][href="' + u + '"]', typeof a == "string" && (u += '[crossorigin="' + a + '"]'), Zr.has(u) || (Zr.add(u), l = {
        rel: l,
        crossOrigin: a,
        href: t
      }, e.querySelector(u) === null && (t = e.createElement("link"), Wl(t, "link", l), Vl(t), e.head.appendChild(t)));
    }
  }
  function dv(l) {
    It.D(l), Lr("dns-prefetch", l, null);
  }
  function ov(l, t) {
    It.C(l, t), Lr("preconnect", l, t);
  }
  function vv(l, t, a) {
    It.L(l, t, a);
    var e = pe;
    if (e && l && t) {
      var u = 'link[rel="preload"][as="' + yt(t) + '"]';
      t === "image" && a && a.imageSrcSet ? (u += '[imagesrcset="' + yt(a.imageSrcSet) + '"]', typeof a.imageSizes == "string" && (u += '[imagesizes="' + yt(a.imageSizes) + '"]')) : u += '[href="' + yt(l) + '"]';
      var n = u;
      switch (t) {
        case "style":
          n = Ee(l);
          break;
        case "script":
          n = Te(l);
      }
      Mt.has(n) || (l = B({
        rel: "preload",
        href: t === "image" && a && a.imageSrcSet ? void 0 : l,
        as: t
      }, a), Mt.set(n, l), e.querySelector(u) !== null || t === "style" && e.querySelector(vu(n)) || t === "script" && e.querySelector(mu(n)) || (t = e.createElement("link"), Wl(t, "link", l), Vl(t), e.head.appendChild(t)));
    }
  }
  function mv(l, t) {
    It.m(l, t);
    var a = pe;
    if (a && l) {
      var e = t && typeof t.as == "string" ? t.as : "script", u = 'link[rel="modulepreload"][as="' + yt(e) + '"][href="' + yt(l) + '"]', n = u;
      switch (e) {
        case "audioworklet":
        case "paintworklet":
        case "serviceworker":
        case "sharedworker":
        case "worker":
        case "script":
          n = Te(l);
      }
      if (!Mt.has(n) && (l = B({
        rel: "modulepreload",
        href: l
      }, t), Mt.set(n, l), a.querySelector(u) === null)) {
        switch (e) {
          case "audioworklet":
          case "paintworklet":
          case "serviceworker":
          case "sharedworker":
          case "worker":
          case "script":
            if (a.querySelector(mu(n))) return;
        }
        e = a.createElement("link"), Wl(e, "link", l), Vl(e), a.head.appendChild(e);
      }
    }
  }
  function hv(l, t, a) {
    It.S(l, t, a);
    var e = pe;
    if (e && l) {
      var u = Ka(e).hoistableStyles, n = Ee(l);
      t = t || "default";
      var i = u.get(n);
      if (!i) {
        var c = {
          loading: 0,
          preload: null
        };
        if (i = e.querySelector(vu(n))) c.loading = 5;
        else {
          l = B({
            rel: "stylesheet",
            href: l,
            "data-precedence": t
          }, a), (a = Mt.get(n)) && $c(l, a);
          var r = i = e.createElement("link");
          Vl(r), Wl(r, "link", l), r._p = new Promise(function(g, A) {
            r.onload = g, r.onerror = A;
          }), r.addEventListener("load", function() {
            c.loading |= 1;
          }), r.addEventListener("error", function() {
            c.loading |= 2;
          }), c.loading |= 4, On(i, t, e);
        }
        i = {
          type: "stylesheet",
          instance: i,
          count: 1,
          state: c
        }, u.set(n, i);
      }
    }
  }
  function yv(l, t) {
    It.X(l, t);
    var a = pe;
    if (a && l) {
      var e = Ka(a).hoistableScripts, u = Te(l), n = e.get(u);
      n || (n = a.querySelector(mu(u)), n || (l = B({
        src: l,
        async: !0
      }, t), (t = Mt.get(u)) && Wc(l, t), n = a.createElement("script"), Vl(n), Wl(n, "link", l), a.head.appendChild(n)), n = {
        type: "script",
        instance: n,
        count: 1,
        state: null
      }, e.set(u, n));
    }
  }
  function gv(l, t) {
    It.M(l, t);
    var a = pe;
    if (a && l) {
      var e = Ka(a).hoistableScripts, u = Te(l), n = e.get(u);
      n || (n = a.querySelector(mu(u)), n || (l = B({
        src: l,
        async: !0,
        type: "module"
      }, t), (t = Mt.get(u)) && Wc(l, t), n = a.createElement("script"), Vl(n), Wl(n, "link", l), a.head.appendChild(n)), n = {
        type: "script",
        instance: n,
        count: 1,
        state: null
      }, e.set(u, n));
    }
  }
  function Vr(l, t, a, e) {
    var u = (u = al.current) ? jn(u) : null;
    if (!u) throw Error(s(446));
    switch (l) {
      case "meta":
      case "title":
        return null;
      case "style":
        return typeof a.precedence == "string" && typeof a.href == "string" ? (t = Ee(a.href), a = Ka(u).hoistableStyles, e = a.get(t), e || (e = {
          type: "style",
          instance: null,
          count: 0,
          state: null
        }, a.set(t, e)), e) : {
          type: "void",
          instance: null,
          count: 0,
          state: null
        };
      case "link":
        if (a.rel === "stylesheet" && typeof a.href == "string" && typeof a.precedence == "string") {
          l = Ee(a.href);
          var n = Ka(u).hoistableStyles, i = n.get(l);
          if (i || (u = u.ownerDocument || u, i = {
            type: "stylesheet",
            instance: null,
            count: 0,
            state: {
              loading: 0,
              preload: null
            }
          }, n.set(l, i), (n = u.querySelector(vu(l))) && !n._p && (i.instance = n, i.state.loading = 5), Mt.has(l) || (a = {
            rel: "preload",
            as: "style",
            href: a.href,
            crossOrigin: a.crossOrigin,
            integrity: a.integrity,
            media: a.media,
            hrefLang: a.hrefLang,
            referrerPolicy: a.referrerPolicy
          }, Mt.set(l, a), n || bv(u, l, a, i.state))), t && e === null) throw Error(s(528, ""));
          return i;
        }
        if (t && e !== null) throw Error(s(529, ""));
        return null;
      case "script":
        return t = a.async, a = a.src, typeof a == "string" && t && typeof t != "function" && typeof t != "symbol" ? (t = Te(a), a = Ka(u).hoistableScripts, e = a.get(t), e || (e = {
          type: "script",
          instance: null,
          count: 0,
          state: null
        }, a.set(t, e)), e) : {
          type: "void",
          instance: null,
          count: 0,
          state: null
        };
      default:
        throw Error(s(444, l));
    }
  }
  function Ee(l) {
    return 'href="' + yt(l) + '"';
  }
  function vu(l) {
    return 'link[rel="stylesheet"][' + l + "]";
  }
  function Kr(l) {
    return B({}, l, {
      "data-precedence": l.precedence,
      precedence: null
    });
  }
  function bv(l, t, a, e) {
    l.querySelector('link[rel="preload"][as="style"][' + t + "]") ? e.loading = 1 : (t = l.createElement("link"), e.preload = t, t.addEventListener("load", function() {
      return e.loading |= 1;
    }), t.addEventListener("error", function() {
      return e.loading |= 2;
    }), Wl(t, "link", a), Vl(t), l.head.appendChild(t));
  }
  function Te(l) {
    return '[src="' + yt(l) + '"]';
  }
  function mu(l) {
    return "script[async]" + l;
  }
  function Jr(l, t, a) {
    if (t.count++, t.instance === null) switch (t.type) {
      case "style":
        var e = l.querySelector('style[data-href~="' + yt(a.href) + '"]');
        if (e) return t.instance = e, Vl(e), e;
        var u = B({}, a, {
          "data-href": a.href,
          "data-precedence": a.precedence,
          href: null,
          precedence: null
        });
        return e = (l.ownerDocument || l).createElement("style"), Vl(e), Wl(e, "style", u), On(e, a.precedence, l), t.instance = e;
      case "stylesheet":
        u = Ee(a.href);
        var n = l.querySelector(vu(u));
        if (n) return t.state.loading |= 4, t.instance = n, Vl(n), n;
        e = Kr(a), (u = Mt.get(u)) && $c(e, u), n = (l.ownerDocument || l).createElement("link"), Vl(n);
        var i = n;
        return i._p = new Promise(function(c, r) {
          i.onload = c, i.onerror = r;
        }), Wl(n, "link", e), t.state.loading |= 4, On(n, a.precedence, l), t.instance = n;
      case "script":
        return n = Te(a.src), (u = l.querySelector(mu(n))) ? (t.instance = u, Vl(u), u) : (e = a, (u = Mt.get(n)) && (e = B({}, a), Wc(e, u)), l = l.ownerDocument || l, u = l.createElement("script"), Vl(u), Wl(u, "link", e), l.head.appendChild(u), t.instance = u);
      case "void":
        return null;
      default:
        throw Error(s(443, t.type));
    }
    else t.type === "stylesheet" && (t.state.loading & 4) === 0 && (e = t.instance, t.state.loading |= 4, On(e, a.precedence, l));
    return t.instance;
  }
  function On(l, t, a) {
    for (var e = a.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'), u = e.length ? e[e.length - 1] : null, n = u, i = 0; i < e.length; i++) {
      var c = e[i];
      if (c.dataset.precedence === t) n = c;
      else if (n !== u) break;
    }
    n ? n.parentNode.insertBefore(l, n.nextSibling) : (t = a.nodeType === 9 ? a.head : a, t.insertBefore(l, t.firstChild));
  }
  function $c(l, t) {
    l.crossOrigin ??= t.crossOrigin, l.referrerPolicy ??= t.referrerPolicy, l.title ??= t.title;
  }
  function Wc(l, t) {
    l.crossOrigin ??= t.crossOrigin, l.referrerPolicy ??= t.referrerPolicy, l.integrity ??= t.integrity;
  }
  var Dn = null;
  function wr(l, t, a) {
    if (Dn === null) {
      var e = /* @__PURE__ */ new Map(), u = Dn = /* @__PURE__ */ new Map();
      u.set(a, e);
    } else u = Dn, e = u.get(a), e || (e = /* @__PURE__ */ new Map(), u.set(a, e));
    if (e.has(l)) return e;
    for (e.set(l, null), a = a.getElementsByTagName(l), u = 0; u < a.length; u++) {
      var n = a[u];
      if (!(n[De] || n[Jl] || l === "link" && n.getAttribute("rel") === "stylesheet") && n.namespaceURI !== "http://www.w3.org/2000/svg") {
        var i = n.getAttribute(t) || "";
        i = l + i;
        var c = e.get(i);
        c ? c.push(n) : e.set(i, [n]);
      }
    }
    return e;
  }
  function kr(l, t, a) {
    l = l.ownerDocument || l, l.head.insertBefore(a, t === "title" ? l.querySelector("head > title") : null);
  }
  function Sv(l, t, a) {
    if (a === 1 || t.itemProp != null) return !1;
    switch (l) {
      case "meta":
      case "title":
        return !0;
      case "style":
        if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
        return !0;
      case "link":
        if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
        switch (t.rel) {
          case "stylesheet":
            return l = t.disabled, typeof t.precedence == "string" && l == null;
          default:
            return !0;
        }
      case "script":
        if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
    }
    return !1;
  }
  function $r(l) {
    return !(l.type === "stylesheet" && (l.state.loading & 3) === 0);
  }
  function _v(l, t, a, e) {
    if (a.type === "stylesheet" && (typeof e.media != "string" || matchMedia(e.media).matches !== !1) && (a.state.loading & 4) === 0) {
      if (a.instance === null) {
        var u = Ee(e.href), n = t.querySelector(vu(u));
        if (n) {
          t = n._p, t !== null && typeof t == "object" && typeof t.then == "function" && (l.count++, l = Un.bind(l), t.then(l, l)), a.state.loading |= 4, a.instance = n, Vl(n);
          return;
        }
        n = t.ownerDocument || t, e = Kr(e), (u = Mt.get(u)) && $c(e, u), n = n.createElement("link"), Vl(n);
        var i = n;
        i._p = new Promise(function(c, r) {
          i.onload = c, i.onerror = r;
        }), Wl(n, "link", e), a.instance = n;
      }
      l.stylesheets === null && (l.stylesheets = /* @__PURE__ */ new Map()), l.stylesheets.set(a, t), (t = a.state.preload) && (a.state.loading & 3) === 0 && (l.count++, a = Un.bind(l), t.addEventListener("load", a), t.addEventListener("error", a));
    }
  }
  var Fc = 0;
  function zv(l, t) {
    return l.stylesheets && l.count === 0 && Hn(l, l.stylesheets), 0 < l.count || 0 < l.imgCount ? function(a) {
      var e = setTimeout(function() {
        if (l.stylesheets && Hn(l, l.stylesheets), l.unsuspend) {
          var n = l.unsuspend;
          l.unsuspend = null, n();
        }
      }, 6e4 + t);
      0 < l.imgBytes && Fc === 0 && (Fc = 62500 * tv());
      var u = setTimeout(function() {
        if (l.waitingForImages = !1, l.count === 0 && (l.stylesheets && Hn(l, l.stylesheets), l.unsuspend)) {
          var n = l.unsuspend;
          l.unsuspend = null, n();
        }
      }, (l.imgBytes > Fc ? 50 : 800) + t);
      return l.unsuspend = a, function() {
        l.unsuspend = null, clearTimeout(e), clearTimeout(u);
      };
    } : null;
  }
  function Un() {
    if (this.count--, this.count === 0 && (this.imgCount === 0 || !this.waitingForImages)) {
      if (this.stylesheets) Hn(this, this.stylesheets);
      else if (this.unsuspend) {
        var l = this.unsuspend;
        this.unsuspend = null, l();
      }
    }
  }
  var xn = null;
  function Hn(l, t) {
    l.stylesheets = null, l.unsuspend !== null && (l.count++, xn = /* @__PURE__ */ new Map(), t.forEach(pv, l), xn = null, Un.call(l));
  }
  function pv(l, t) {
    if (!(t.state.loading & 4)) {
      var a = xn.get(l);
      if (a) var e = a.get(null);
      else {
        a = /* @__PURE__ */ new Map(), xn.set(l, a);
        for (var u = l.querySelectorAll("link[data-precedence],style[data-precedence]"), n = 0; n < u.length; n++) {
          var i = u[n];
          (i.nodeName === "LINK" || i.getAttribute("media") !== "not all") && (a.set(i.dataset.precedence, i), e = i);
        }
        e && a.set(null, e);
      }
      u = t.instance, i = u.getAttribute("data-precedence"), n = a.get(i) || e, n === e && a.set(null, u), a.set(i, u), this.count++, e = Un.bind(this), u.addEventListener("load", e), u.addEventListener("error", e), n ? n.parentNode.insertBefore(u, n.nextSibling) : (l = l.nodeType === 9 ? l.head : l, l.insertBefore(u, l.firstChild)), t.state.loading |= 4;
    }
  }
  var hu = {
    $$typeof: sl,
    Provider: null,
    Consumer: null,
    _currentValue: X,
    _currentValue2: X,
    _threadCount: 0
  };
  function Ev(l, t, a, e, u, n, i, c, r) {
    this.tag = 1, this.containerInfo = l, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = kn(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = kn(0), this.hiddenUpdates = kn(null), this.identifierPrefix = e, this.onUncaughtError = u, this.onCaughtError = n, this.onRecoverableError = i, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = r, this.incompleteTransitions = /* @__PURE__ */ new Map();
  }
  function Tv(l, t, a, e, u, n, i, c, r, g, A, j) {
    return l = new Ev(l, t, a, i, r, g, A, j, c), t = 1, n === !0 && (t |= 24), n = rt(3, null, null, t), l.current = n, n.stateNode = l, t = Ui(), t.refCount++, l.pooledCache = t, t.refCount++, n.memoizedState = {
      element: e,
      isDehydrated: a,
      cache: t
    }, Ci(n), l;
  }
  function Mv(l) {
    return l ? (l = te, l) : te;
  }
  function Wr(l, t, a, e, u, n) {
    u = Mv(u), e.context === null ? e.context = u : e.pendingContext = u, e = Ya(t), e.payload = { element: a }, n = n === void 0 ? null : n, n !== null && (e.callback = n), a = qa(l, e, t), a !== null && (nt(a, l, t), we(a, l, t));
  }
  function Fr(l, t) {
    if (l = l.memoizedState, l !== null && l.dehydrated !== null) {
      var a = l.retryLane;
      l.retryLane = a !== 0 && a < t ? a : t;
    }
  }
  function Ic(l, t) {
    Fr(l, t), (l = l.alternate) && Fr(l, t);
  }
  function Ir(l) {
    if (l.tag === 13 || l.tag === 31) {
      var t = ja(l, 67108864);
      t !== null && nt(t, l, 67108864), Ic(l, 67108864);
    }
  }
  function Pr(l) {
    if (l.tag === 13 || l.tag === 31) {
      var t = Et();
      t = bf(t);
      var a = ja(l, t);
      a !== null && nt(a, l, t), Ic(l, t);
    }
  }
  var Rn = !0;
  function Av(l, t, a, e) {
    var u = T.T;
    T.T = null;
    var n = C.p;
    try {
      C.p = 2, Pc(l, t, a, e);
    } finally {
      C.p = n, T.T = u;
    }
  }
  function Nv(l, t, a, e) {
    var u = T.T;
    T.T = null;
    var n = C.p;
    try {
      C.p = 8, Pc(l, t, a, e);
    } finally {
      C.p = n, T.T = u;
    }
  }
  function Pc(l, t, a, e) {
    if (Rn) {
      var u = lf(e);
      if (u === null) Gc(l, t, e, Cn, a), td(l, e);
      else if (Ov(u, l, t, a, e)) e.stopPropagation();
      else if (td(l, e), t & 4 && -1 < jv.indexOf(l)) {
        for (; u !== null; ) {
          var n = Va(u);
          if (n !== null) switch (n.tag) {
            case 3:
              if (n = n.stateNode, n.current.memoizedState.isDehydrated) {
                var i = Ea(n.pendingLanes);
                if (i !== 0) {
                  var c = n;
                  for (c.pendingLanes |= 2, c.entangledLanes |= 2; i; ) {
                    var r = 1 << 31 - ft(i);
                    c.entanglements[1] |= r, i &= ~r;
                  }
                  Ft(n), (vl & 6) === 0 && (gn = it() + 500, su(0, !1));
                }
              }
              break;
            case 31:
            case 13:
              c = ja(n, 2), c !== null && nt(c, n, 2), Sn(), Ic(n, 2);
          }
          if (n = lf(e), n === null && Gc(l, t, e, Cn, a), n === u) break;
          u = n;
        }
        u !== null && e.stopPropagation();
      } else Gc(l, t, e, null, a);
    }
  }
  function lf(l) {
    return l = ei(l), tf(l);
  }
  var Cn = null;
  function tf(l) {
    if (Cn = null, l = La(l), l !== null) {
      var t = x(l);
      if (t === null) l = null;
      else {
        var a = t.tag;
        if (a === 13) {
          if (l = E(t), l !== null) return l;
          l = null;
        } else if (a === 31) {
          if (l = H(t), l !== null) return l;
          l = null;
        } else if (a === 3) {
          if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
          l = null;
        } else t !== l && (l = null);
      }
    }
    return Cn = l, null;
  }
  function ld(l) {
    switch (l) {
      case "beforetoggle":
      case "cancel":
      case "click":
      case "close":
      case "contextmenu":
      case "copy":
      case "cut":
      case "auxclick":
      case "dblclick":
      case "dragend":
      case "dragstart":
      case "drop":
      case "focusin":
      case "focusout":
      case "input":
      case "invalid":
      case "keydown":
      case "keypress":
      case "keyup":
      case "mousedown":
      case "mouseup":
      case "paste":
      case "pause":
      case "play":
      case "pointercancel":
      case "pointerdown":
      case "pointerup":
      case "ratechange":
      case "reset":
      case "resize":
      case "seeked":
      case "submit":
      case "toggle":
      case "touchcancel":
      case "touchend":
      case "touchstart":
      case "volumechange":
      case "change":
      case "selectionchange":
      case "textInput":
      case "compositionstart":
      case "compositionend":
      case "compositionupdate":
      case "beforeblur":
      case "afterblur":
      case "beforeinput":
      case "blur":
      case "fullscreenchange":
      case "focus":
      case "hashchange":
      case "popstate":
      case "select":
      case "selectstart":
        return 2;
      case "drag":
      case "dragenter":
      case "dragexit":
      case "dragleave":
      case "dragover":
      case "mousemove":
      case "mouseout":
      case "mouseover":
      case "pointermove":
      case "pointerout":
      case "pointerover":
      case "scroll":
      case "touchmove":
      case "wheel":
      case "mouseenter":
      case "mouseleave":
      case "pointerenter":
      case "pointerleave":
        return 8;
      case "message":
        switch (_d()) {
          case df:
            return 2;
          case of:
            return 8;
          case pu:
          case zd:
            return 32;
          case vf:
            return 268435456;
          default:
            return 32;
        }
      default:
        return 32;
    }
  }
  var af = !1, ga = null, ba = null, Sa = null, yu = /* @__PURE__ */ new Map(), gu = /* @__PURE__ */ new Map(), _a = [], jv = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
  function td(l, t) {
    switch (l) {
      case "focusin":
      case "focusout":
        ga = null;
        break;
      case "dragenter":
      case "dragleave":
        ba = null;
        break;
      case "mouseover":
      case "mouseout":
        Sa = null;
        break;
      case "pointerover":
      case "pointerout":
        yu.delete(t.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        gu.delete(t.pointerId);
    }
  }
  function bu(l, t, a, e, u, n) {
    return l === null || l.nativeEvent !== n ? (l = {
      blockedOn: t,
      domEventName: a,
      eventSystemFlags: e,
      nativeEvent: n,
      targetContainers: [u]
    }, t !== null && (t = Va(t), t !== null && Ir(t)), l) : (l.eventSystemFlags |= e, t = l.targetContainers, u !== null && t.indexOf(u) === -1 && t.push(u), l);
  }
  function Ov(l, t, a, e, u) {
    switch (t) {
      case "focusin":
        return ga = bu(ga, l, t, a, e, u), !0;
      case "dragenter":
        return ba = bu(ba, l, t, a, e, u), !0;
      case "mouseover":
        return Sa = bu(Sa, l, t, a, e, u), !0;
      case "pointerover":
        var n = u.pointerId;
        return yu.set(n, bu(yu.get(n) || null, l, t, a, e, u)), !0;
      case "gotpointercapture":
        return n = u.pointerId, gu.set(n, bu(gu.get(n) || null, l, t, a, e, u)), !0;
    }
    return !1;
  }
  function ad(l) {
    var t = La(l.target);
    if (t !== null) {
      var a = x(t);
      if (a !== null) {
        if (t = a.tag, t === 13) {
          if (t = E(a), t !== null) {
            l.blockedOn = t, _f(l.priority, function() {
              Pr(a);
            });
            return;
          }
        } else if (t === 31) {
          if (t = H(a), t !== null) {
            l.blockedOn = t, _f(l.priority, function() {
              Pr(a);
            });
            return;
          }
        } else if (t === 3 && a.stateNode.current.memoizedState.isDehydrated) {
          l.blockedOn = a.tag === 3 ? a.stateNode.containerInfo : null;
          return;
        }
      }
    }
    l.blockedOn = null;
  }
  function Bn(l) {
    if (l.blockedOn !== null) return !1;
    for (var t = l.targetContainers; 0 < t.length; ) {
      var a = lf(l.nativeEvent);
      if (a === null) {
        a = l.nativeEvent;
        var e = new a.constructor(a.type, a);
        ai = e, a.target.dispatchEvent(e), ai = null;
      } else return t = Va(a), t !== null && Ir(t), l.blockedOn = a, !1;
      t.shift();
    }
    return !0;
  }
  function ed(l, t, a) {
    Bn(l) && a.delete(t);
  }
  function Dv() {
    af = !1, ga !== null && Bn(ga) && (ga = null), ba !== null && Bn(ba) && (ba = null), Sa !== null && Bn(Sa) && (Sa = null), yu.forEach(ed), gu.forEach(ed);
  }
  function Yn(l, t) {
    l.blockedOn === t && (l.blockedOn = null, af || (af = !0, v.unstable_scheduleCallback(v.unstable_NormalPriority, Dv)));
  }
  var qn = null;
  function ud(l) {
    qn !== l && (qn = l, v.unstable_scheduleCallback(v.unstable_NormalPriority, function() {
      qn === l && (qn = null);
      for (var t = 0; t < l.length; t += 3) {
        var a = l[t], e = l[t + 1], u = l[t + 2];
        if (typeof e != "function") {
          if (tf(e || a) === null) continue;
          break;
        }
        var n = Va(a);
        n !== null && (l.splice(t, 3), t -= 3, tc(n, {
          pending: !0,
          data: u,
          method: a.method,
          action: e
        }, e, u));
      }
    }));
  }
  function Me(l) {
    function t(r) {
      return Yn(r, l);
    }
    ga !== null && Yn(ga, l), ba !== null && Yn(ba, l), Sa !== null && Yn(Sa, l), yu.forEach(t), gu.forEach(t);
    for (var a = 0; a < _a.length; a++) {
      var e = _a[a];
      e.blockedOn === l && (e.blockedOn = null);
    }
    for (; 0 < _a.length && (a = _a[0], a.blockedOn === null); ) ad(a), a.blockedOn === null && _a.shift();
    if (a = (l.ownerDocument || l).$$reactFormReplay, a != null) for (e = 0; e < a.length; e += 3) {
      var u = a[e], n = a[e + 1], i = u[Pl] || null;
      if (typeof n == "function") i || ud(a);
      else if (i) {
        var c = null;
        if (n && n.hasAttribute("formAction")) {
          if (u = n, i = n[Pl] || null) c = i.formAction;
          else if (tf(u) !== null) continue;
        } else c = i.action;
        typeof c == "function" ? a[e + 1] = c : (a.splice(e, 3), e -= 3), ud(a);
      }
    }
  }
  function Uv() {
    function l(n) {
      n.canIntercept && n.info === "react-transition" && n.intercept({
        handler: function() {
          return new Promise(function(i) {
            return u = i;
          });
        },
        focusReset: "manual",
        scroll: "manual"
      });
    }
    function t() {
      u !== null && (u(), u = null), e || setTimeout(a, 20);
    }
    function a() {
      if (!e && !navigation.transition) {
        var n = navigation.currentEntry;
        n && n.url != null && navigation.navigate(n.url, {
          state: n.getState(),
          info: "react-transition",
          history: "replace"
        });
      }
    }
    if (typeof navigation == "object") {
      var e = !1, u = null;
      return navigation.addEventListener("navigate", l), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(a, 100), function() {
        e = !0, navigation.removeEventListener("navigate", l), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), u !== null && (u(), u = null);
      };
    }
  }
  function ef(l) {
    this._internalRoot = l;
  }
  uf.prototype.render = ef.prototype.render = function(l) {
    var t = this._internalRoot;
    if (t === null) throw Error(s(409));
    var a = t.current;
    Wr(a, Et(), l, t, null, null);
  }, uf.prototype.unmount = ef.prototype.unmount = function() {
    var l = this._internalRoot;
    if (l !== null) {
      this._internalRoot = null;
      var t = l.containerInfo;
      Wr(l.current, 2, null, l, null, null), Sn(), t[Oe] = null;
    }
  };
  function uf(l) {
    this._internalRoot = l;
  }
  uf.prototype.unstable_scheduleHydration = function(l) {
    if (l) {
      var t = Sf();
      l = {
        blockedOn: null,
        target: l,
        priority: t
      };
      for (var a = 0; a < _a.length && t !== 0 && t < _a[a].priority; a++) ;
      _a.splice(a, 0, l), a === 0 && ad(l);
    }
  };
  var nd = _.version;
  if (nd !== "19.2.8") throw Error(s(527, nd, "19.2.8"));
  C.findDOMNode = function(l) {
    var t = l._reactInternals;
    if (t === void 0)
      throw typeof l.render == "function" ? Error(s(188)) : (l = Object.keys(l).join(","), Error(s(268, l)));
    return l = p(t), l = l !== null ? R(l) : null, l = l === null ? null : l.stateNode, l;
  };
  var xv = {
    bundleType: 0,
    version: "19.2.8",
    rendererPackageName: "react-dom",
    currentDispatcherRef: T,
    reconcilerVersion: "19.2.8"
  };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var Gn = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!Gn.isDisabled && Gn.supportsFiber) try {
      Ne = Gn.inject(xv), ct = Gn;
    } catch {
    }
  }
  f.createRoot = function(l, t) {
    if (!U(l)) throw Error(s(299));
    var a = !1, e = "", u = No, n = jo, i = Oo;
    return t != null && (t.unstable_strictMode === !0 && (a = !0), t.identifierPrefix !== void 0 && (e = t.identifierPrefix), t.onUncaughtError !== void 0 && (u = t.onUncaughtError), t.onCaughtError !== void 0 && (n = t.onCaughtError), t.onRecoverableError !== void 0 && (i = t.onRecoverableError)), t = Tv(l, 1, !1, null, null, a, e, null, u, n, i, Uv), l[Oe] = t.current, Ar(l), new ef(t);
  };
})), Jv = /* @__PURE__ */ Ht(((f, v) => {
  function _() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(_);
      } catch (S) {
        console.error(S);
      }
  }
  _(), v.exports = Kv();
})), wv = /* @__PURE__ */ Ht(((f) => {
  var v = Symbol.for("react.transitional.element"), _ = Symbol.for("react.fragment");
  function S(s, U, x) {
    var E = null;
    if (x !== void 0 && (E = "" + x), U.key !== void 0 && (E = "" + U.key), "key" in U) {
      x = {};
      for (var H in U) H !== "key" && (x[H] = U[H]);
    } else x = U;
    return U = x.ref, {
      $$typeof: v,
      type: s,
      key: E,
      ref: U !== void 0 ? U : null,
      props: x
    };
  }
  f.Fragment = _, f.jsx = S, f.jsxs = S;
})), kv = /* @__PURE__ */ Ht(((f, v) => {
  v.exports = wv();
})), $v = Jv(), G = /* @__PURE__ */ Gv(cf()), d = kv(), Wv = 1, od = (0, G.createContext)(null);
function mm({ knopf: f, children: v }) {
  const [_, S] = (0, G.useState)([]), s = (0, G.useCallback)((E) => (S((H) => [...H, E]), () => S((H) => H.filter((O) => O !== E))), []), U = _.length > 0 ? Math.min(..._) : null, x = (0, G.useMemo)(() => ({
    knopf: f,
    erster: U,
    anmelden: s
  }), [
    f,
    U,
    s
  ]);
  return /* @__PURE__ */ (0, d.jsxs)(od.Provider, {
    value: x,
    children: [U === null && /* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-kopf__vorne ara-kopf__vorne--allein",
      children: f
    }), v]
  });
}
function hm({ titel: f, beschreibung: v, werkzeuge: _, aktionen: S, vorne: s, mittig: U = !1, ebene: x = 1 }) {
  const E = x === 2 ? "h2" : "h1", H = (0, G.useRef)(null), O = Fv(H, U), p = (0, G.useContext)(od), [R] = (0, G.useState)(() => Wv++), B = p?.anmelden, k = !U && s === void 0 && !!B;
  (0, G.useLayoutEffect)(() => k && B ? B(R) : void 0, [
    k,
    B,
    R
  ]);
  const F = U ? null : s !== void 0 ? s : p?.erster === R ? p.knopf : null;
  return /* @__PURE__ */ (0, d.jsxs)("header", {
    ref: H,
    className: "ara-kopf",
    "data-mittig": U ? "true" : void 0,
    style: O === null ? void 0 : { paddingRight: O },
    children: [
      /* @__PURE__ */ (0, d.jsxs)("div", {
        className: "ara-kopf__text",
        children: [/* @__PURE__ */ (0, d.jsx)(E, {
          className: "ara-kopf__titel",
          children: f
        }), v && /* @__PURE__ */ (0, d.jsx)("p", {
          className: "ara-kopf__satz",
          children: v
        })]
      }),
      !U && (_ || F) && /* @__PURE__ */ (0, d.jsxs)("div", {
        className: "ara-kopf__werkzeuge",
        role: "toolbar",
        "aria-label": `Aktionen: ${f}`,
        children: [
          _,
          _ && F && /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-kopf__trenner",
            "aria-hidden": "true"
          }),
          F && /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-kopf__vorne",
            children: F
          })
        ]
      }),
      S && /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-kopf__aktionen",
        children: S
      })
    ]
  });
}
function Fv(f, v) {
  const [_, S] = (0, G.useState)(null);
  return (0, G.useLayoutEffect)(() => {
    if (v || typeof window > "u") return;
    const s = () => {
      const x = f.current;
      if (!x) return;
      const E = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ara-kapsel-platz"));
      if (!Number.isFinite(E) || E <= 0) {
        S(0);
        return;
      }
      const H = document.documentElement.clientWidth - x.getBoundingClientRect().right;
      S(Math.max(0, Math.ceil(E - H)));
    };
    s();
    const U = typeof ResizeObserver > "u" ? null : new ResizeObserver(s);
    return U?.observe(document.documentElement), window.addEventListener("resize", s), () => {
      U?.disconnect(), window.removeEventListener("resize", s);
    };
  }, [f, v]), _;
}
function ym({ symbol: f, beschriftung: v, aktiv: _, type: S = "button", className: s, ...U }) {
  return /* @__PURE__ */ (0, d.jsx)("button", {
    type: S,
    className: s ? `ara-werkzeug ${s}` : "ara-werkzeug",
    "aria-label": v,
    title: v,
    "aria-pressed": _ === void 0 ? void 0 : _,
    ...U,
    children: /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-werkzeug__symbol",
      "aria-hidden": "true",
      children: f
    })
  });
}
function gm({ beschriftung: f, dicht: v = !1, children: _ }) {
  return /* @__PURE__ */ (0, d.jsxs)("div", { children: [f && /* @__PURE__ */ (0, d.jsx)("div", {
    className: "ara-liste__beschriftung",
    children: f
  }), /* @__PURE__ */ (0, d.jsx)("ul", {
    className: "ara-liste",
    "data-dicht": v ? "true" : void 0,
    "aria-label": f,
    children: _
  })] });
}
function bm({ titel: f, symbol: v, hinweis: _, unterzeile: S, erklaerung: s, onKlick: U, aktiv: x = !1, kennzeichen: E }) {
  const H = /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [
    v && /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-liste__symbol",
      "aria-hidden": "true",
      children: v
    }),
    /* @__PURE__ */ (0, d.jsxs)("span", {
      className: "ara-liste__text",
      children: [/* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-liste__wort",
        children: f
      }), S && /* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-liste__unterzeile",
        children: S
      })]
    }),
    _ && /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-liste__hinweis",
      children: _
    })
  ] });
  return /* @__PURE__ */ (0, d.jsx)("li", { children: U ? /* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    className: "ara-liste__eintrag",
    "data-aktiv": x ? "true" : "false",
    "aria-current": x ? "true" : void 0,
    "data-testid": E,
    title: s,
    onClick: U,
    children: H
  }) : /* @__PURE__ */ (0, d.jsx)("div", {
    className: "ara-liste__eintrag",
    "data-aktiv": x ? "true" : "false",
    "data-testid": E,
    title: s,
    children: H
  }) });
}
function Sm({ titel: f, hinweis: v, symbol: _, onKlick: S, kennzeichen: s, children: U }) {
  const x = (f || v) && /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-karte__kopf",
    children: [f && /* @__PURE__ */ (0, d.jsx)("h2", {
      className: "ara-karte__titel",
      children: f
    }), v && /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-karte__hinweis",
      children: v
    })]
  }), E = U && /* @__PURE__ */ (0, d.jsx)("div", {
    className: "ara-karte__inhalt",
    children: U
  }), H = _ ? /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [/* @__PURE__ */ (0, d.jsx)("span", {
    className: "ara-karte__symbol",
    "aria-hidden": "true",
    children: _
  }), /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-karte__rumpf",
    children: [x, E]
  })] }) : /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [x, E] });
  return S ? /* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    className: "ara-karte",
    "data-symbol": _ ? "" : void 0,
    "data-testid": s,
    onClick: S,
    children: H
  }) : /* @__PURE__ */ (0, d.jsx)("div", {
    className: "ara-karte",
    "data-symbol": _ ? "" : void 0,
    "data-testid": s,
    children: H
  });
}
function _m({ onAbsenden: f, aktionen: v, kennzeichen: _, children: S }) {
  const s = (U) => {
    U.preventDefault(), f?.();
  };
  return /* @__PURE__ */ (0, d.jsxs)("form", {
    className: "ara-formular",
    "data-testid": _,
    onSubmit: s,
    noValidate: !0,
    children: [S, v && /* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-formular__aktionen",
      children: v
    })]
  });
}
function zm({ kennung: f, beschriftung: v, hinweis: _, children: S }) {
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-feld",
    children: [
      /* @__PURE__ */ (0, d.jsx)("label", {
        className: "ara-feld__beschriftung",
        htmlFor: f,
        children: v
      }),
      S,
      _ && /* @__PURE__ */ (0, d.jsx)("p", {
        className: "ara-feld__hinweis",
        children: _
      })
    ]
  });
}
function Su({ art: f = "still", typ: v = "knopf", onKlick: _, gesperrt: S = !1, kennzeichen: s, beschriftung: U, children: x }) {
  return /* @__PURE__ */ (0, d.jsx)("button", {
    type: v === "absenden" ? "submit" : "button",
    className: "ara-knopf",
    "data-art": f,
    "data-testid": s,
    "aria-label": U,
    disabled: S,
    onClick: _,
    children: x
  });
}
var vd = {
  start: ["M4 11l8-7 8 7", "M6 10v9h12v-9"],
  fuerSie: ["M4 13l2-7h12l2 7v5H4z", "M4 13h5l1 2h4l1-2h5"],
  plus: ["M12 5v14", "M5 12h14"],
  store: ["M5 8h14l-1 12H6z", "M9 8V7a3 3 0 0 1 6 0v1"],
  zuletzt: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"],
  suche: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-4-4"],
  idee: [
    "M9 18h6",
    "M10 21h4",
    "M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"
  ],
  live: [
    "M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    "M7.8 7.8a6 6 0 0 0 0 8.4",
    "M16.2 7.8a6 6 0 0 1 0 8.4"
  ],
  test: ["M9 3h6", "M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"],
  rueckmeldung: ["M4 5h16v11H9l-5 4z", "M8 10h8"],
  zurueck: ["M15 5l-7 7 7 7"],
  weiter: ["M9 5l7 7-7 7"],
  unten: ["M5 9l7 7 7-7"],
  schliessen: ["M6 6l12 12", "M18 6L6 18"],
  haken: ["M5 12.5l4.5 4.5L19 7.5"],
  rueckgaengig: ["M9 14L4 9l5-5", "M4 9h10a6 6 0 0 1 0 12h-3"],
  angebote: [
    "M7 3h7l4 4v14H7z",
    "M14 3v4h4",
    "M10 13h5"
  ],
  kalender: [
    "M4 6h16v14H4z",
    "M4 10h16",
    "M8 3v4M16 3v4"
  ],
  personen: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 20a8 8 0 0 1 16 0"],
  einstellungen: [
    "M4 8h9M17 8h3",
    "M4 16h3M11 16h9",
    "M15 6v4M9 14v4"
  ],
  lager: [
    "M4 8l8-4 8 4v8l-8 4-8-4z",
    "M4 8l8 4 8-4",
    "M12 12v8"
  ],
  bauen: ["M12 4v4M12 16v4M4 12h4M16 12h4", "M12 10l1 1-1 1-1-1z"],
  freigabe: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M8.5 12.5l2.5 2.5 4.5-5"],
  ziehen: [
    "M9 6h.01M15 6h.01",
    "M9 12h.01M15 12h.01",
    "M9 18h.01M15 18h.01"
  ],
  anhang: ["M20 11l-8 8a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7"],
  kamera: ["M4 8h4l2-3h4l2 3h4v11H4z", "M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  bearbeiten: ["M4 20h4L19 9l-4-4L4 16z", "M13 7l4 4"],
  loeschen: [
    "M5 7h14",
    "M9 7V4h6v3",
    "M7 7l1 13h8l1-13"
  ],
  senden: ["M4 12l16-8-6 16-3-7z", "M11 13l9-9"]
}, pm = Object.keys(vd);
function xt({ name: f, groesse: v = 20, titel: _ }) {
  return /* @__PURE__ */ (0, d.jsx)("svg", {
    className: "ara-linie",
    width: v,
    height: v,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    role: _ ? "img" : void 0,
    "aria-label": _,
    "aria-hidden": _ ? void 0 : !0,
    focusable: "false",
    children: vd[f].map((S) => /* @__PURE__ */ (0, d.jsx)("path", { d: S }, S))
  });
}
function ff({ symbol: f, groesse: v = 44, titel: _ }) {
  const S = { "--ara-appicon": `${v}px` };
  return /* @__PURE__ */ (0, d.jsx)("span", {
    className: "ara-appicon",
    style: S,
    "data-groesse": v,
    children: /* @__PURE__ */ (0, d.jsx)(xt, {
      name: f,
      groesse: v >= 64 || v >= 44 ? 24 : 16,
      titel: _
    })
  });
}
function Em({ als: f = "div", form: v = "karte", kennzeichen: _, className: S, children: s }) {
  return /* @__PURE__ */ (0, d.jsx)(f, {
    className: S ? `ara-glas ${S}` : "ara-glas",
    "data-form": v,
    "data-testid": _,
    children: s
  });
}
function Qn({ symbol: f, hinweis: v, art: _ = "glas", groesse: S = 20, aktiv: s, gesperrt: U, onKlick: x, kennzeichen: E }) {
  return /* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    className: "ara-iknopf",
    "data-art": _,
    "data-hinweis": v,
    "aria-label": v,
    "aria-pressed": s,
    disabled: U,
    onClick: x,
    "data-testid": E,
    children: /* @__PURE__ */ (0, d.jsx)(xt, {
      name: f,
      groesse: S
    })
  });
}
function Tm({ children: f, symbol: v, typ: _ = "knopf", gesperrt: S, onKlick: s, kennzeichen: U }) {
  return /* @__PURE__ */ (0, d.jsxs)("button", {
    type: _ === "absenden" ? "submit" : "button",
    className: "ara-kapsel",
    disabled: S,
    onClick: s,
    "data-testid": U,
    children: [v && /* @__PURE__ */ (0, d.jsx)(xt, {
      name: v,
      groesse: 16
    }), f]
  });
}
function Mm({ children: f, hinweis: v, gesperrt: _, onKlick: S, kennzeichen: s }) {
  return /* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    className: "ara-textknopf",
    "data-hinweis": v,
    disabled: _,
    onClick: S,
    "data-testid": s,
    children: f
  });
}
var Iv = 5e3;
function Am({ art: f = "hinweis", titel: v, kennzeichen: _, beiRueckgaengig: S, frist: s = Iv, beiAblauf: U, children: x }) {
  const E = (0, G.useRef)(U);
  E.current = U;
  const H = !!S;
  return (0, G.useEffect)(() => {
    if (!H) return;
    const O = setTimeout(() => E.current?.(), s);
    return () => clearTimeout(O);
  }, [H, s]), /* @__PURE__ */ (0, d.jsxs)("div", {
    className: H ? "ara-glas ara-meldung" : "ara-meldung",
    "data-form": H ? "kapsel" : void 0,
    "data-art": f,
    "data-rueckgaengig": H ? "true" : void 0,
    "data-testid": _,
    role: f === "fehler" ? "alert" : "status",
    children: [
      H && /* @__PURE__ */ (0, d.jsx)(xt, {
        name: "haken",
        groesse: 20
      }),
      /* @__PURE__ */ (0, d.jsxs)("div", {
        className: "ara-meldung__text",
        children: [v && /* @__PURE__ */ (0, d.jsx)("p", {
          className: "ara-meldung__titel",
          children: v
        }), x]
      }),
      S && /* @__PURE__ */ (0, d.jsx)(Qn, {
        symbol: "rueckgaengig",
        hinweis: "Rückgängig",
        art: "flach",
        onKlick: S
      }),
      H && /* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-meldung__frist",
        style: { animationDuration: `${s}ms` },
        "aria-hidden": "true"
      })
    ]
  });
}
function id(f) {
  return f ? [...f.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')] : [];
}
function Nm({ offen: f, onSchliessen: v, titel: _ = "Menü", kennzeichen: S, children: s }) {
  const U = (0, G.useRef)(null), x = (0, G.useRef)(null);
  return (0, G.useEffect)(() => {
    if (!f) return;
    x.current = document.activeElement;
    const E = (H) => {
      if (H.key === "Escape") {
        v();
        return;
      }
      if (H.key !== "Tab") return;
      const O = id(U.current);
      if (O.length === 0) return;
      const p = O[0], R = O[O.length - 1], B = document.activeElement;
      H.shiftKey && (B === p || !U.current?.contains(B)) ? (H.preventDefault(), R.focus()) : !H.shiftKey && B === R && (H.preventDefault(), p.focus());
    };
    return document.addEventListener("keydown", E), id(U.current)[0]?.focus(), () => {
      document.removeEventListener("keydown", E), x.current?.focus?.();
    };
  }, [f, v]), f ? /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [/* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    className: "ara-menue__schleier",
    "aria-label": `${_} schließen`,
    onClick: v
  }), /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-menue",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": _,
    "data-testid": S,
    ref: U,
    children: [/* @__PURE__ */ (0, d.jsxs)("div", {
      className: "ara-menue__kopf",
      children: [/* @__PURE__ */ (0, d.jsx)("span", { children: _ }), /* @__PURE__ */ (0, d.jsx)("button", {
        type: "button",
        className: "ara-menue__zu",
        "aria-label": `${_} schließen`,
        onClick: v,
        children: "×"
      })]
    }), /* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-menue__inhalt",
      children: s
    })]
  })] }) : null;
}
function jm({ links: f, mitte: v, rechts: _, test: S, beschriftung: s = "Kopfleiste", kennzeichen: U }) {
  return /* @__PURE__ */ (0, d.jsxs)("header", {
    className: "ara-glas ara-leiste",
    "data-test": S ? "true" : void 0,
    "data-testid": U,
    "aria-label": s,
    children: [
      /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-leiste__links",
        children: f
      }),
      v && /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-leiste__mitte",
        children: v
      }),
      /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-leiste__rechts",
        children: _
      })
    ]
  });
}
function Om({ beschriftung: f = "Hauptnavigation", kennzeichen: v, children: _ }) {
  const S = (0, G.useRef)(null), [s, U] = (0, G.useState)(null);
  (0, G.useLayoutEffect)(() => {
    const E = () => {
      const O = S.current?.querySelector('[aria-current="page"]'), p = O ? {
        x: O.offsetLeft,
        b: O.offsetWidth
      } : null;
      U((R) => R?.x === p?.x && R?.b === p?.b ? R : p);
    };
    if (E(), document.fonts?.ready.then(E), typeof ResizeObserver > "u" || !S.current) return;
    const H = new ResizeObserver(E);
    return H.observe(S.current), () => H.disconnect();
  });
  const x = s ? {
    "--ara-dock-x": `${s.x}px`,
    "--ara-dock-b": `${s.b}px`
  } : void 0;
  return /* @__PURE__ */ (0, d.jsxs)("nav", {
    className: "ara-glas ara-dock",
    "aria-label": f,
    "data-testid": v,
    ref: S,
    style: x,
    children: [s && /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-dock__marke",
      "aria-hidden": "true"
    }), _]
  });
}
function Dm({ symbol: f, beschriftung: v, aktiv: _, zahl: S, plus: s, onKlick: U, kennzeichen: x }) {
  return /* @__PURE__ */ (0, d.jsxs)("button", {
    type: "button",
    className: "ara-dock__eintrag",
    "data-plus": s ? "true" : void 0,
    "aria-label": S ? `${v}, ${S} offen` : v,
    "aria-current": _ ? "page" : void 0,
    onClick: U,
    "data-testid": x,
    children: [
      /* @__PURE__ */ (0, d.jsx)(xt, {
        name: f,
        groesse: s ? 24 : 20
      }),
      !s && /* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-dock__wort",
        children: v
      }),
      S ? /* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-dock__zahl",
        children: S > 99 ? "99+" : S
      }) : null
    ]
  });
}
function cd(f) {
  return f ? [...f.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')] : [];
}
function md(f, v, _, S) {
  (0, G.useEffect)(() => {
    if (!f) return;
    const s = document.activeElement, U = (x) => {
      if (x.key === "Escape") {
        x.stopPropagation(), _();
        return;
      }
      if (x.key !== "Tab") return;
      const E = cd(v.current);
      if (E.length === 0) return;
      const H = E[0], O = E[E.length - 1], p = document.activeElement;
      x.shiftKey && (p === H || !v.current?.contains(p)) ? (x.preventDefault(), O.focus()) : !x.shiftKey && (p === O || !v.current?.contains(p)) && (x.preventDefault(), H.focus());
    };
    return document.addEventListener("keydown", U), (S?.current ?? cd(v.current)[0])?.focus(), () => {
      document.removeEventListener("keydown", U), s?.focus?.();
    };
  }, [
    f,
    _,
    v,
    S
  ]);
}
function Um({ offen: f, onSchliessen: v, titel: _, suche: S, leerText: s = "Nichts gefunden.", leer: U, kennzeichen: x, children: E }) {
  const H = (0, G.useRef)(null), O = (0, G.useRef)(null);
  if (md(f, H, v, S ? O : void 0), !f) return null;
  const p = (R) => {
    if (R.key !== "ArrowDown" && R.key !== "ArrowUp") return;
    const B = [...H.current?.querySelectorAll("input, .ara-popup__eintrag") ?? []], k = B[(B.indexOf(document.activeElement) + (R.key === "ArrowDown" ? 1 : -1) + B.length) % B.length];
    k && (R.preventDefault(), k.focus());
  };
  return /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [/* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    tabIndex: -1,
    className: "ara-schleier",
    "aria-label": `${_} schließen`,
    onClick: v
  }), /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-glas ara-popup",
    "data-form": "karte",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": _,
    "data-testid": x,
    ref: H,
    onKeyDown: p,
    children: [S && /* @__PURE__ */ (0, d.jsxs)("label", {
      className: "ara-popup__suche",
      children: [
        /* @__PURE__ */ (0, d.jsx)(xt, {
          name: "suche",
          groesse: 20
        }),
        /* @__PURE__ */ (0, d.jsx)("input", {
          ref: O,
          type: "search",
          value: S.wert,
          placeholder: S.platzhalter ?? "Suchen",
          "aria-label": S.platzhalter ?? "Suchen",
          onChange: (R) => S.onAendern(R.target.value)
        }),
        /* @__PURE__ */ (0, d.jsx)("kbd", {
          className: "ara-popup__kuerzel",
          children: "esc"
        })
      ]
    }), /* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-popup__inhalt",
      children: U ? /* @__PURE__ */ (0, d.jsx)("p", {
        className: "ara-popup__leer",
        children: s
      }) : E
    })]
  })] });
}
function xm({ titel: f, children: v }) {
  return /* @__PURE__ */ (0, d.jsxs)("section", {
    className: "ara-popup__gruppe",
    "aria-label": f,
    children: [/* @__PURE__ */ (0, d.jsx)("h2", {
      className: "ara-popup__gruppentitel",
      children: f
    }), v]
  });
}
function Hm({ symbol: f, app: v, bild: _, titel: S, unterzeile: s, kuerzel: U, onWaehlen: x }) {
  return /* @__PURE__ */ (0, d.jsxs)("button", {
    type: "button",
    className: "ara-popup__eintrag",
    onClick: x,
    children: [
      _ ? /* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-appicon",
        style: { "--ara-appicon": "32px" },
        "data-groesse": 32,
        "aria-hidden": "true",
        children: _
      }) : null,
      !_ && f && (v ? /* @__PURE__ */ (0, d.jsx)(ff, {
        symbol: f,
        groesse: 32
      }) : /* @__PURE__ */ (0, d.jsx)(xt, {
        name: f,
        groesse: 20
      })),
      /* @__PURE__ */ (0, d.jsxs)("span", {
        className: "ara-popup__text",
        children: [/* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-popup__titel",
          children: S
        }), s && /* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-popup__unterzeile",
          children: s
        })]
      }),
      U && /* @__PURE__ */ (0, d.jsx)("kbd", {
        className: "ara-popup__kuerzel",
        children: U
      })
    ]
  });
}
var Pv = 80;
function Rm({ offen: f, onSchliessen: v, art: _ = "blatt", titel: S, aktionen: s, kennzeichen: U, children: x }) {
  const E = (0, G.useRef)(null), H = (0, G.useRef)(null), [O, p] = (0, G.useState)(0);
  if (md(f, E, v), !f) return null;
  const R = (F) => {
    H.current = F.clientY, F.currentTarget.setPointerCapture?.(F.pointerId);
  }, B = (F) => {
    H.current !== null && p(Math.max(0, F.clientY - H.current));
  }, k = () => {
    if (H.current === null) return;
    const F = O > Pv;
    H.current = null, p(0), F && v();
  };
  return /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [_ === "blatt" && /* @__PURE__ */ (0, d.jsx)("button", {
    type: "button",
    tabIndex: -1,
    className: "ara-ebene__schleier",
    "aria-label": `${S} schließen`,
    onClick: v
  }), /* @__PURE__ */ (0, d.jsx)("div", {
    className: "ara-ebene",
    "data-art": _,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": S,
    "data-testid": U,
    ref: E,
    style: O ? {
      transform: `translateY(${O}px)`,
      transition: "none"
    } : void 0,
    children: _ === "blatt" ? /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [
      /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-ebene__griff",
        onPointerDown: R,
        onPointerMove: B,
        onPointerUp: k,
        onPointerCancel: k,
        children: /* @__PURE__ */ (0, d.jsx)("span", {})
      }),
      /* @__PURE__ */ (0, d.jsxs)("div", {
        className: "ara-ebene__kopf",
        children: [/* @__PURE__ */ (0, d.jsx)("h2", {
          className: "ara-ebene__titel",
          children: S
        }), /* @__PURE__ */ (0, d.jsx)(Qn, {
          symbol: "schliessen",
          hinweis: "Schließen",
          art: "flach",
          onKlick: v
        })]
      }),
      /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-ebene__rumpf",
        children: x
      }),
      s && /* @__PURE__ */ (0, d.jsx)("div", {
        className: "ara-ebene__aktionen",
        children: s
      })
    ] }) : /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [/* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-ebene__x",
      children: /* @__PURE__ */ (0, d.jsx)(Qn, {
        symbol: "schliessen",
        hinweis: "Schließen",
        onKlick: v
      })
    }), /* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-ebene__rumpf",
      "data-vollbild": "true",
      children: x
    })] })
  })] });
}
function Cm({ titel: f, symbol: v, werkzeuge: _, zurueck: S, hoehe: s = 420, kennzeichen: U, children: x }) {
  return /* @__PURE__ */ (0, d.jsxs)("section", {
    className: "ara-fenster",
    style: { height: s },
    "aria-label": f,
    "data-testid": U,
    children: [/* @__PURE__ */ (0, d.jsxs)("div", {
      className: "ara-glas ara-fenster__leiste",
      "data-form": "leiste",
      children: [
        S,
        /* @__PURE__ */ (0, d.jsx)(ff, {
          symbol: v,
          groesse: 32
        }),
        /* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-fenster__titel",
          children: f
        }),
        /* @__PURE__ */ (0, d.jsx)("div", {
          className: "ara-fenster__werkzeuge",
          children: _
        })
      ]
    }), /* @__PURE__ */ (0, d.jsx)("div", {
      className: "ara-fenster__inhalt",
      children: x
    })]
  });
}
var Bm = 400, lm = 4, Xn = 48;
function Ym({ stufen: f, karten: v, beiVerschieben: _, beiOeffnen: S, darfNach: s, beiMehr: U, hervorheben: x, beschriftung: E = "Board", kennzeichen: H, leerText: O = "Leer", mehrText: p = (R) => `${R} weitere` }) {
  const R = (0, G.useRef)(null), B = (0, G.useRef)(null), [k, F] = (0, G.useState)(null), [hl, El] = (0, G.useState)(null), [Ul, Nl] = (0, G.useState)(null), [Zl, sl] = (0, G.useState)({
    x: 0,
    y: 0
  }), P = (0, G.useRef)(!1), rl = k ? v.find((Y) => Y.id === k) : void 0, nl = (Y, M) => !!M.blass || !!(Y && s && !s(Y, M));
  (0, G.useEffect)(() => {
    const Y = R.current;
    if (!Y) return;
    const M = (T) => {
      B.current?.aktiv && T.preventDefault();
    };
    return Y.addEventListener("touchmove", M, { passive: !1 }), () => Y.removeEventListener("touchmove", M);
  }, []);
  const $ = (Y, M) => {
    const T = document.elementsFromPoint ? document.elementsFromPoint(Y, M) : [document.elementFromPoint(Y, M)];
    for (const C of T) {
      if (!C || C.closest?.('[data-zieht="true"].ara-board__karte')) continue;
      const X = C.closest?.("[data-stufe]");
      if (X && R.current?.contains(X)) return X.dataset.stufe ?? null;
      if (X) return null;
    }
    return null;
  }, xl = (Y, M) => {
    Y.aktiv = !0, F(Y.id), El(null), M.setPointerCapture?.(Y.pointerId);
  }, J = (Y, M) => {
    if (M.button > 0) return;
    const T = {
      id: Y.id,
      pointerId: M.pointerId,
      art: M.pointerType,
      x0: M.clientX,
      y0: M.clientY,
      sl0: R.current?.scrollLeft ?? 0,
      sy0: window.scrollY,
      aktiv: !1
    };
    if (B.current = T, M.pointerType !== "mouse") {
      const C = M.currentTarget;
      T.timer = setTimeout(() => {
        B.current === T && xl(T, C);
      }, 400);
    }
  }, Hl = (Y, M) => {
    const T = R.current;
    if (T && T.scrollWidth > T.clientWidth) {
      const C = T.getBoundingClientRect();
      Y < C.left + Xn ? T.scrollLeft -= 12 : Y > C.right - Xn && (T.scrollLeft += 12);
    }
    document.documentElement.scrollHeight <= window.innerHeight || (M < Xn ? window.scrollBy(0, -12) : M > window.innerHeight - Xn && window.scrollBy(0, 12));
  }, w = (Y) => {
    const M = B.current;
    if (!M || M.pointerId !== Y.pointerId) return;
    const T = Y.clientX - M.x0, C = Y.clientY - M.y0;
    if (!M.aktiv) {
      M.art === "mouse" && Math.hypot(T, C) > lm ? xl(M, Y.currentTarget) : M.art !== "mouse" && Math.hypot(T, C) > 10 && (clearTimeout(M.timer), B.current = null);
      return;
    }
    Hl(Y.clientX, Y.clientY);
    const X = (R.current?.scrollLeft ?? 0) - M.sl0, ll = window.scrollY - M.sy0;
    sl({
      x: T + X,
      y: C + ll
    }), Nl($(Y.clientX, Y.clientY));
  }, Tl = (Y, M, T) => {
    const C = B.current;
    if (!C || C.pointerId !== M.pointerId || (clearTimeout(C.timer), B.current = null, F(null), Nl(null), !C.aktiv)) return;
    P.current = !0, setTimeout(() => P.current = !1, 0);
    const X = T ? null : $(M.clientX, M.clientY), ll = f.find((bl) => bl.id === X);
    if (ll && ll.id !== Y.stufe && !nl(Y, ll)) {
      sl({
        x: 0,
        y: 0
      }), _(Y, ll);
      return;
    }
    El(Y.id), requestAnimationFrame(() => sl({
      x: 0,
      y: 0
    })), setTimeout(() => El((bl) => bl === Y.id ? null : bl), 240);
  }, Yl = (Y, M) => {
    if (!M.altKey || M.key !== "ArrowLeft" && M.key !== "ArrowRight") return;
    M.preventDefault();
    const T = f.findIndex((X) => X.id === Y.stufe), C = M.key === "ArrowRight" ? 1 : -1;
    for (let X = T + C; X >= 0 && X < f.length; X += C) {
      const ll = f[X];
      if (!nl(Y, ll)) {
        _(Y, ll);
        return;
      }
    }
  };
  return /* @__PURE__ */ (0, d.jsx)("div", {
    ref: R,
    className: "ara-board",
    role: "group",
    "aria-label": E,
    "data-testid": H,
    "data-zieht": k ? "true" : void 0,
    style: { "--ara-board-spalten": f.length },
    children: f.map((Y) => {
      const M = v.filter((X) => X.stufe === Y.id), T = M.length + (Y.mehr ?? 0), C = Y.blass || (rl ? nl(rl, Y) : !1);
      return /* @__PURE__ */ (0, d.jsxs)("section", {
        className: "ara-board__stufe",
        "data-stufe": Y.id,
        "data-aus": Y.aus ? "true" : void 0,
        "data-blass": C ? "true" : void 0,
        "data-ziel": Ul === Y.id && k && !C ? "true" : void 0,
        "aria-label": `${Y.titel}, ${T}`,
        children: [/* @__PURE__ */ (0, d.jsxs)("h3", {
          className: "ara-board__kopf",
          children: [/* @__PURE__ */ (0, d.jsx)("span", { children: Y.titel }), /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-board__zaehler",
            children: T
          })]
        }), /* @__PURE__ */ (0, d.jsxs)("div", {
          className: "ara-board__karten",
          children: [
            T === 0 && /* @__PURE__ */ (0, d.jsx)("p", {
              className: "ara-board__leer",
              children: O
            }),
            M.map((X) => {
              const ll = k === X.id || hl === X.id;
              return /* @__PURE__ */ (0, d.jsxs)("button", {
                type: "button",
                className: "ara-board__karte",
                "data-karte": X.id,
                "data-zieht": k === X.id ? "true" : void 0,
                "data-gleitet": hl === X.id ? "true" : void 0,
                "data-neu": x === X.id ? "true" : void 0,
                style: ll ? { transform: `translate(${Zl.x}px, ${Zl.y}px)` } : void 0,
                onPointerDown: (bl) => J(X, bl),
                onPointerMove: w,
                onPointerUp: (bl) => Tl(X, bl, !1),
                onPointerCancel: (bl) => Tl(X, bl, !0),
                onContextMenu: (bl) => {
                  B.current && bl.preventDefault();
                },
                onKeyDown: (bl) => Yl(X, bl),
                onClick: () => {
                  P.current || S?.(X);
                },
                children: [
                  /* @__PURE__ */ (0, d.jsx)("span", {
                    className: "ara-board__titel",
                    children: X.titel
                  }),
                  /* @__PURE__ */ (0, d.jsx)("span", {
                    className: "ara-board__nummer",
                    children: X.nummer
                  }),
                  X.etikett && /* @__PURE__ */ (0, d.jsx)("span", {
                    className: "ara-board__etikett",
                    children: X.etikett
                  })
                ]
              }, X.id);
            }),
            Y.mehr && U ? /* @__PURE__ */ (0, d.jsx)("button", {
              type: "button",
              className: "ara-board__mehr",
              onClick: () => U(Y),
              "data-testid": H ? `${H}-mehr-${Y.id}` : void 0,
              children: p(Y.mehr)
            }) : null
          ]
        })]
      }, Y.id);
    })
  });
}
function tm({ stufen: f, aktuell: v, aus: _, onWaehlen: S, beschriftung: s = "Stufe" }) {
  const U = v >= 0 ? f[v] : _;
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-stufen",
    "data-aus": v < 0 ? "true" : void 0,
    children: [/* @__PURE__ */ (0, d.jsx)("ol", {
      className: "ara-stufen__reihe",
      "aria-label": s,
      children: f.map((x, E) => {
        const H = E < v ? "erreicht" : E === v ? "jetzt" : "offen", O = /* @__PURE__ */ (0, d.jsxs)(d.Fragment, { children: [/* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-stufen__balken",
          "aria-hidden": "true"
        }), /* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-stufen__name",
          children: x
        })] });
        return /* @__PURE__ */ (0, d.jsx)("li", {
          className: "ara-stufen__stufe",
          "data-zustand": H,
          children: S ? /* @__PURE__ */ (0, d.jsx)("button", {
            type: "button",
            className: "ara-stufen__knopf",
            "aria-current": E === v ? "step" : void 0,
            onClick: () => S(E),
            children: O
          }) : /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-stufen__knopf",
            "aria-current": E === v ? "step" : void 0,
            children: O
          })
        }, x);
      })
    }), /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-stufen__jetzt",
      "aria-hidden": v >= 0 ? !0 : void 0,
      children: U
    })]
  });
}
function hd(f, v, _, S) {
  const s = f.key === "ArrowRight" ? 1 : f.key === "ArrowLeft" ? -1 : 0;
  if (f.key === "Home" || f.key === "End" || s) {
    f.preventDefault();
    const U = v.indexOf(_), x = f.key === "Home" ? 0 : f.key === "End" ? v.length - 1 : (U + s + v.length) % v.length;
    S(v[x]), f.currentTarget.querySelectorAll("[role]")[x]?.focus();
  }
}
function yd(f) {
  const v = (0, G.useRef)(null), [_, S] = (0, G.useState)();
  return (0, G.useLayoutEffect)(() => {
    const s = () => {
      const x = v.current?.querySelector('[aria-selected="true"],[aria-checked="true"]');
      if (!x) return;
      const E = `${x.offsetLeft}px`, H = `${x.offsetWidth}px`;
      S((O) => O && O["--ara-marke-x"] === E && O["--ara-marke-b"] === H ? O : {
        "--ara-marke-x": E,
        "--ara-marke-b": H
      });
    };
    if (s(), document.fonts?.ready.then(s), typeof ResizeObserver > "u" || !v.current) return;
    const U = new ResizeObserver(s);
    return U.observe(v.current), () => U.disconnect();
  }, [f]), {
    wurzel: v,
    marke: _
  };
}
function qm({ eintraege: f, aktiv: v, onWaehlen: _, beschriftung: S = "Reiter" }) {
  const { wurzel: s, marke: U } = yd(v), x = f.map((E) => E.id);
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-reiter",
    role: "tablist",
    "aria-label": S,
    ref: s,
    style: U,
    onKeyDown: (E) => hd(E, x, v, _),
    children: [f.map((E) => /* @__PURE__ */ (0, d.jsxs)("button", {
      type: "button",
      role: "tab",
      id: `ara-reiter-${E.id}`,
      className: "ara-reiter__knopf",
      "aria-selected": E.id === v,
      tabIndex: E.id === v ? 0 : -1,
      onClick: () => _(E.id),
      children: [E.titel, E.zahl ? /* @__PURE__ */ (0, d.jsx)("span", {
        className: "ara-reiter__zahl",
        children: E.zahl
      }) : null]
    }, E.id)), /* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-reiter__marke",
      "aria-hidden": "true"
    })]
  });
}
function Gm({ eintraege: f, wert: v, onWaehlen: _, beschriftung: S }) {
  const { wurzel: s, marke: U } = yd(v), x = f.map((E) => E.id);
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-segmente",
    role: "radiogroup",
    "aria-label": S,
    ref: s,
    style: U,
    onKeyDown: (E) => hd(E, x, v, _),
    children: [/* @__PURE__ */ (0, d.jsx)("span", {
      className: "ara-segmente__marke",
      "aria-hidden": "true"
    }), f.map((E) => /* @__PURE__ */ (0, d.jsx)("button", {
      type: "button",
      role: "radio",
      className: "ara-segmente__knopf",
      "aria-checked": E.id === v,
      "aria-label": E.beschriftung,
      tabIndex: E.id === v ? 0 : -1,
      onClick: () => _(E.id),
      children: E.titel
    }, E.id))]
  });
}
function Xm({ eintraege: f, beschriftung: v = "Kennzahlen", kennzeichen: _ }) {
  return /* @__PURE__ */ (0, d.jsx)("p", {
    className: "ara-kz",
    "aria-label": v,
    "data-testid": _,
    children: f.map((S) => /* @__PURE__ */ (0, d.jsxs)("span", {
      className: "ara-kz__eintrag",
      "data-warnung": S.warnung ? "true" : void 0,
      children: [/* @__PURE__ */ (0, d.jsx)("b", {
        className: "ara-kz__zahl",
        children: S.zahl
      }), S.text]
    }, S.text))
  });
}
function Qm({ nummer: f, titel: v, stufen: _, aktuell: S, aus: s, haupt: U, neben: x, werkzeuge: E, ebene: H = 2, titelKennung: O, kennzeichen: p }) {
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-ds",
    "data-testid": p,
    children: [
      /* @__PURE__ */ (0, d.jsx)("p", {
        className: "ara-ds__nr",
        children: f
      }),
      /* @__PURE__ */ (0, d.jsx)(H === 1 ? "h1" : "h2", {
        className: "ara-ds__titel",
        id: O,
        children: v
      }),
      /* @__PURE__ */ (0, d.jsx)(tm, {
        stufen: _,
        aktuell: S,
        aus: s
      }),
      (U || x || E) && /* @__PURE__ */ (0, d.jsxs)("div", {
        className: "ara-ds__aktionen",
        children: [
          U,
          x,
          E && /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-ds__rechts",
            children: E
          })
        ]
      })
    ]
  });
}
function Zm({ anhaenge: f, beiOeffnen: v, beiHinzufuegen: _, annehmen: S = "image/*,application/pdf", hinzufuegenText: s = "Datei anhängen", fotoText: U = "Foto aufnehmen", leerText: x = "Noch kein Anhang.", kennzeichen: E }) {
  const H = (0, G.useRef)(null), O = (0, G.useRef)(null), p = (R) => {
    R.files?.length && _?.(R.files), R.value = "";
  };
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-anh",
    "data-testid": E,
    children: [_ && /* @__PURE__ */ (0, d.jsxs)("div", {
      className: "ara-anh__werkzeug",
      children: [
        /* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-anh__zahl",
          children: f.length || ""
        }),
        /* @__PURE__ */ (0, d.jsxs)("span", {
          className: "ara-anh__knoepfe",
          children: [/* @__PURE__ */ (0, d.jsx)("button", {
            type: "button",
            className: "ara-iknopf",
            "data-art": "flach",
            "data-hinweis": U,
            "aria-label": U,
            onClick: () => O.current?.click(),
            children: /* @__PURE__ */ (0, d.jsx)(xt, {
              name: "kamera",
              groesse: 20
            })
          }), /* @__PURE__ */ (0, d.jsx)("button", {
            type: "button",
            className: "ara-iknopf",
            "data-art": "flach",
            "data-hinweis": s,
            "aria-label": s,
            onClick: () => H.current?.click(),
            "data-testid": E ? `${E}-hinzu` : void 0,
            children: /* @__PURE__ */ (0, d.jsx)(xt, {
              name: "anhang",
              groesse: 20
            })
          })]
        }),
        /* @__PURE__ */ (0, d.jsx)("input", {
          ref: H,
          type: "file",
          accept: S,
          hidden: !0,
          onChange: (R) => p(R.currentTarget)
        }),
        /* @__PURE__ */ (0, d.jsx)("input", {
          ref: O,
          type: "file",
          accept: "image/*",
          capture: "environment",
          hidden: !0,
          onChange: (R) => p(R.currentTarget)
        })
      ]
    }), f.length === 0 ? /* @__PURE__ */ (0, d.jsx)("p", {
      className: "ara-anh__leer",
      children: x
    }) : /* @__PURE__ */ (0, d.jsx)("ul", {
      className: "ara-anh__raster",
      children: f.map((R) => /* @__PURE__ */ (0, d.jsx)("li", { children: /* @__PURE__ */ (0, d.jsxs)("button", {
        type: "button",
        className: "ara-anh__eintrag",
        onClick: () => v?.(R),
        "data-testid": E ? `${E}-${R.id}` : void 0,
        children: [
          R.vorschau ? /* @__PURE__ */ (0, d.jsx)("img", {
            className: "ara-anh__bild",
            src: R.vorschau,
            alt: "",
            loading: "lazy"
          }) : /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-anh__bild ara-anh__art",
            "aria-hidden": "true",
            children: R.art === "pdf" ? "PDF" : R.art === "bild" ? "Bild" : "Datei"
          }),
          /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-anh__name",
            children: R.name
          }),
          R.unterzeile && /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-anh__unter",
            children: R.unterzeile
          })
        ]
      }) }, R.id))
    })]
  });
}
function am(f, v) {
  const _ = f.slice(0, v), S = _.lastIndexOf("@");
  if (S < 0 || S > 0 && !/\s/.test(_[S - 1] ?? "")) return null;
  const s = _.slice(S + 1);
  return /[\n@]/.test(s) || s.length > 24 ? null : {
    ab: S,
    wort: s
  };
}
function em(f, v) {
  if (v.length === 0) return [f];
  const _ = [...v].sort((x, E) => E.length - x.length), S = [];
  let s = f, U = 0;
  for (; s.length; ) {
    const x = s.indexOf("@");
    if (x < 0) break;
    const E = _.find((H) => s.startsWith(H, x + 1));
    if (!E) {
      S.push(s.slice(0, x + 1)), s = s.slice(x + 1);
      continue;
    }
    x && S.push(s.slice(0, x)), S.push(/* @__PURE__ */ (0, d.jsxs)("span", {
      className: "ara-notizen__erw",
      children: ["@", E]
    }, U++)), s = s.slice(x + 1 + E.length);
  }
  return s && S.push(s), S;
}
function Lm({ notizen: f, personen: v, beiSenden: _, platzhalter: S = "Notiz schreiben, @ erwähnt", sendenText: s = "Senden", leerText: U = "Noch keine Notiz.", beschriftung: x = "Notiz", kennzeichen: E }) {
  const H = (0, G.useId)(), O = (0, G.useRef)(null), [p, R] = (0, G.useState)(""), [B, k] = (0, G.useState)(0), [F, hl] = (0, G.useState)(0), [El, Ul] = (0, G.useState)(!1), [Nl, Zl] = (0, G.useState)(!1), sl = El ? null : am(p, B), P = (0, G.useMemo)(() => {
    if (!sl) return [];
    const J = sl.wort.toLocaleLowerCase("de");
    return v.filter((Hl) => Hl.toLocaleLowerCase("de").split(/\s+/).some((w) => w.startsWith(J))).slice(0, 6);
  }, [sl, v]), rl = P.length > 0, nl = (J) => {
    if (!sl) return;
    const Hl = `${p.slice(0, sl.ab)}@${J} ${p.slice(B)}`, w = sl.ab + J.length + 2;
    R(Hl), k(w), hl(0), requestAnimationFrame(() => {
      O.current?.focus(), O.current?.setSelectionRange(w, w);
    });
  }, $ = async () => {
    const J = p.trim();
    if (!(!J || Nl)) {
      Zl(!0);
      try {
        await _(J), R(""), k(0);
      } finally {
        Zl(!1);
      }
    }
  }, xl = (J) => {
    if (rl)
      if (J.key === "ArrowDown" || J.key === "ArrowUp") {
        J.preventDefault();
        const Hl = P.length;
        hl((w) => (w + (J.key === "ArrowDown" ? 1 : Hl - 1)) % Hl);
      } else J.key === "Enter" || J.key === "Tab" ? (J.preventDefault(), nl(P[Math.min(F, P.length - 1)])) : J.key === "Escape" && (J.preventDefault(), Ul(!0));
  };
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-notizen",
    "data-testid": E,
    children: [f.length === 0 ? /* @__PURE__ */ (0, d.jsx)("p", {
      className: "ara-notizen__leer",
      children: U
    }) : /* @__PURE__ */ (0, d.jsx)("ul", {
      className: "ara-notizen__liste",
      children: f.map((J) => /* @__PURE__ */ (0, d.jsxs)("li", {
        className: "ara-notizen__eintrag",
        children: [/* @__PURE__ */ (0, d.jsxs)("span", {
          className: "ara-notizen__kopf",
          children: [
            J.wer,
            " · ",
            J.wann
          ]
        }), /* @__PURE__ */ (0, d.jsx)("p", {
          className: "ara-notizen__text",
          children: em(J.text, v)
        })]
      }, J.id))
    }), /* @__PURE__ */ (0, d.jsxs)("form", {
      className: "ara-notizen__form",
      onSubmit: (J) => {
        J.preventDefault(), $();
      },
      children: [/* @__PURE__ */ (0, d.jsxs)("span", {
        className: "ara-notizen__feld",
        children: [/* @__PURE__ */ (0, d.jsx)("input", {
          ref: O,
          className: "ara-notizen__eingabe",
          value: p,
          placeholder: S,
          "aria-label": x,
          role: "combobox",
          "aria-expanded": rl,
          "aria-controls": `${H}-liste`,
          "aria-autocomplete": "list",
          "aria-activedescendant": rl ? `${H}-${F}` : void 0,
          autoComplete: "off",
          enterKeyHint: "send",
          onChange: (J) => {
            R(J.target.value), k(J.target.selectionStart ?? J.target.value.length), Ul(!1), hl(0);
          },
          onSelect: (J) => k(J.currentTarget.selectionStart ?? 0),
          onKeyDown: xl,
          onBlur: () => setTimeout(() => Ul(!0), 120),
          onFocus: () => Ul(!1),
          "data-testid": E ? `${E}-feld` : void 0
        }), rl && /* @__PURE__ */ (0, d.jsx)("ul", {
          className: "ara-notizen__personen",
          role: "listbox",
          id: `${H}-liste`,
          children: P.map((J, Hl) => /* @__PURE__ */ (0, d.jsx)("li", {
            id: `${H}-${Hl}`,
            role: "option",
            "aria-selected": Hl === F,
            className: "ara-notizen__person",
            onPointerDown: (w) => {
              w.preventDefault(), nl(J);
            },
            children: J
          }, J))
        })]
      }), /* @__PURE__ */ (0, d.jsx)("button", {
        type: "submit",
        className: "ara-iknopf",
        "data-art": "glas",
        "data-hinweis": s,
        "aria-label": s,
        disabled: !p.trim() || Nl,
        "data-testid": E ? `${E}-senden` : void 0,
        children: /* @__PURE__ */ (0, d.jsx)(xt, {
          name: "senden",
          groesse: 20
        })
      })]
    })]
  });
}
function Vm({ symbol: f, titel: v, unterzeile: _, beiFreigeben: S, beiAblehnen: s, schwelle: U = 0.4, freigebenText: x = "Freigeben", ablehnenText: E = "Ablehnen", kennzeichen: H }) {
  const O = (0, G.useRef)(null), p = (0, G.useRef)(null), [R, B] = (0, G.useState)(0), [k, F] = (0, G.useState)(null), hl = (P) => {
    P.button > 0 || P.target.closest("button") || (p.current = {
      x: P.clientX,
      y: P.clientY,
      id: P.pointerId
    });
  }, El = (P) => {
    const rl = p.current;
    if (!rl || rl.id !== P.pointerId) return;
    const nl = P.clientX - rl.x;
    if (Math.abs(nl) < 6 && Math.abs(P.clientY - rl.y) > 6) {
      p.current = null;
      return;
    }
    Math.abs(nl) > 6 && P.currentTarget.setPointerCapture?.(P.pointerId), B(nl);
  }, Ul = (P) => {
    const rl = p.current;
    if (!rl || rl.id !== P.pointerId) return;
    p.current = null;
    const nl = O.current?.offsetWidth ?? 1;
    if (Math.abs(R) >= nl * U) {
      const $ = R > 0;
      F($ ? "frei" : "ab"), B($ ? nl : -nl), setTimeout(() => $ ? S() : s(), 160);
    } else B(0);
  }, Nl = R > 0 ? "frei" : R < 0 ? "ab" : null, Zl = O.current?.offsetWidth ?? 1, sl = Math.abs(R) >= Zl * U;
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    className: "ara-wisch",
    ref: O,
    "data-richtung": Nl ?? void 0,
    "data-erreicht": sl ? "true" : void 0,
    "data-raus": k ?? void 0,
    "data-testid": H,
    children: [/* @__PURE__ */ (0, d.jsxs)("div", {
      className: "ara-wisch__hinten",
      "aria-hidden": "true",
      children: [/* @__PURE__ */ (0, d.jsx)("span", { children: x }), /* @__PURE__ */ (0, d.jsx)("span", { children: E })]
    }), /* @__PURE__ */ (0, d.jsxs)("div", {
      className: "ara-wisch__zeile",
      style: {
        transform: `translateX(${R}px)`,
        transition: p.current ? "none" : void 0
      },
      onPointerDown: hl,
      onPointerMove: El,
      onPointerUp: Ul,
      onPointerCancel: Ul,
      children: [
        f && /* @__PURE__ */ (0, d.jsx)(ff, {
          symbol: f,
          groesse: 32
        }),
        /* @__PURE__ */ (0, d.jsxs)("div", {
          className: "ara-wisch__text",
          children: [/* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-wisch__titel",
            children: v
          }), _ && /* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-wisch__unterzeile",
            children: _
          })]
        }),
        /* @__PURE__ */ (0, d.jsx)(Qn, {
          symbol: "haken",
          hinweis: x,
          art: "flach",
          onKlick: S
        })
      ]
    })]
  });
}
var Km = 900;
function um(f = 900) {
  const [v, _] = (0, G.useState)(() => typeof window > "u" || typeof window.matchMedia != "function" ? !1 : window.matchMedia(`(max-width: ${f - 1}px)`).matches);
  return (0, G.useEffect)(() => {
    if (typeof window > "u" || typeof window.matchMedia != "function") return;
    const S = window.matchMedia(`(max-width: ${f - 1}px)`), s = () => _(S.matches);
    return s(), typeof S.addEventListener == "function" ? (S.addEventListener("change", s), () => S.removeEventListener("change", s)) : (S.addListener?.(s), () => S.removeListener?.(s));
  }, [f]), v;
}
var nm = typeof window > "u" ? G.useEffect : G.useLayoutEffect;
function Jm(f) {
  const v = um(f), [_, S] = (0, G.useState)(null), [s, U] = (0, G.useState)(null), x = (0, G.useCallback)((E) => S(E), []);
  return nm(() => {
    if (!_) {
      U(null);
      return;
    }
    const E = () => {
      const O = _.getBoundingClientRect().width;
      U(O > 0 ? O : null);
    };
    if (E(), typeof ResizeObserver != "function") return;
    const H = new ResizeObserver(E);
    return H.observe(_), () => H.disconnect();
  }, [_]), [
    x,
    s === null ? v : s < f,
    s
  ];
}
var wm = "6.1.0", im = 0.25, cm = 4, fm = 24;
function fd(f) {
  return Math.min(cm, Math.max(im, f));
}
var sm = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/;
function rm(f, v) {
  if (v) return v;
  if (typeof f != "string")
    return f.type === "application/pdf" ? "pdf" : f.type.startsWith("image/") ? "bild" : null;
  if (f.startsWith("data:image/")) return "bild";
  if (f.startsWith("data:application/pdf")) return "pdf";
  const _ = (f.split("?")[0] ?? "").toLowerCase();
  return _.endsWith(".pdf") ? "pdf" : sm.test(_) ? "bild" : null;
}
function _u(f) {
  return new URL("pdf-dateien/" + f, import.meta.url).toString();
}
var sd = null;
function dm() {
  return sd ??= import("./marken-pdf.js").then((f) => (!f.GlobalWorkerOptions.workerSrc && !f.GlobalWorkerOptions.workerPort && (f.GlobalWorkerOptions.workerSrc = _u("pdf.worker.min.js")), f)), sd;
}
var nf = "Das Dokument ließ sich nicht öffnen.", om = "Dieses Format kann hier nicht angezeigt werden.";
function vm(f) {
  return f instanceof Error && f.name === "RenderingCancelledException";
}
function km({ quelle: f, art: v, name: _, leerHinweis: S = "Kein Dokument ausgewählt.", hoehe: s, kennzeichen: U, className: x }) {
  const [E, H] = G.useState({ stufe: "leer" }), [O, p] = G.useState(1), [R, B] = G.useState(0), [k, F] = G.useState(null), [hl, El] = G.useState(!1), [Ul, Nl] = G.useState(null), Zl = G.useRef(null), sl = G.useRef(null), P = G.useRef(null), rl = G.useRef(null), nl = _ ?? (f instanceof File ? f.name : void 0);
  G.useEffect(() => {
    if (p(1), B(0), F(null), Nl(null), f == null || f === "") {
      H({ stufe: "leer" });
      return;
    }
    const w = rm(f, v);
    if (!w) {
      H({
        stufe: "fehler",
        meldung: om
      });
      return;
    }
    if (w === "bild") {
      if (typeof f == "string") {
        H({
          stufe: "bild",
          url: f
        });
        return;
      }
      const Y = URL.createObjectURL(f);
      return H({
        stufe: "bild",
        url: Y
      }), () => URL.revokeObjectURL(Y);
    }
    let Tl = !1, Yl;
    return H({ stufe: "laden" }), (async () => {
      try {
        const Y = await dm(), M = typeof f == "string" ? { url: f } : { data: new Uint8Array(await f.arrayBuffer()) };
        if (Tl) return;
        Yl = Y.getDocument({
          ...M,
          cMapUrl: _u("cmaps/"),
          cMapPacked: !0,
          standardFontDataUrl: _u("standard_fonts/"),
          wasmUrl: _u("wasm/"),
          iccUrl: _u("iccs/")
        });
        const T = await Yl.promise;
        if (Tl) return;
        B(T.numPages), H({
          stufe: "pdf",
          dokument: T
        });
      } catch {
        Tl || H({
          stufe: "fehler",
          meldung: nf
        });
      }
    })(), () => {
      Tl = !0, Yl?.destroy().catch(() => {
      });
    };
  }, [f, v]), G.useEffect(() => {
    if (E.stufe !== "pdf") return;
    let w = !1, Tl;
    return (async () => {
      try {
        const Yl = await E.dokument.getPage(O);
        if (w) return;
        if (k === null) {
          const C = sl.current?.clientWidth ?? 640, X = Yl.getViewport({ scale: 1 });
          F(fd((C - fm) / X.width));
          return;
        }
        const Y = P.current;
        if (!Y) return;
        const M = Yl.getViewport({ scale: k }), T = window.devicePixelRatio || 1;
        Y.width = Math.floor(M.width * T), Y.height = Math.floor(M.height * T), Y.style.width = `${Math.floor(M.width)}px`, Y.style.height = `${Math.floor(M.height)}px`, Tl = Yl.render({
          canvas: Y,
          viewport: M,
          transform: T !== 1 ? [
            T,
            0,
            0,
            T,
            0,
            0
          ] : void 0
        }), await Tl.promise;
      } catch (Yl) {
        !w && !vm(Yl) && H({
          stufe: "fehler",
          meldung: nf
        });
      }
    })(), () => {
      w = !0, Tl?.cancel();
    };
  }, [
    E,
    O,
    k
  ]), G.useEffect(() => {
    if (!hl) return;
    const w = (Yl) => {
      Yl.key === "Escape" && El(!1);
    }, Tl = () => {
      document.fullscreenElement || El(!1);
    };
    return document.addEventListener("keydown", w), document.addEventListener("fullscreenchange", Tl), () => {
      document.removeEventListener("keydown", w), document.removeEventListener("fullscreenchange", Tl);
    };
  }, [hl]);
  const $ = () => {
    if (hl) {
      document.fullscreenElement && document.exitFullscreen().catch(() => {
      }), El(!1);
      return;
    }
    El(!0);
    try {
      Zl.current?.requestFullscreen?.().catch(() => {
      });
    } catch {
    }
  }, xl = () => {
    if (k !== null) return k;
    const w = rl.current;
    return w && w.naturalWidth > 0 ? w.clientWidth / w.naturalWidth : 1;
  }, J = (w) => {
    F(fd(xl() * w));
  }, Hl = E.stufe === "pdf" || E.stufe === "bild";
  return /* @__PURE__ */ (0, d.jsxs)("div", {
    ref: Zl,
    className: x ? `ara-dokumentanzeige ${x}` : "ara-dokumentanzeige",
    "data-vollbild": hl || void 0,
    "data-testid": U,
    style: s ? { "--ara-dokument-hoehe": s } : void 0,
    role: "group",
    "aria-label": nl ? `Dokument ${nl}` : "Dokumentanzeige",
    children: [Hl && /* @__PURE__ */ (0, d.jsxs)("div", {
      className: "ara-dokumentanzeige__leiste",
      children: [
        /* @__PURE__ */ (0, d.jsx)("span", {
          className: "ara-dokumentanzeige__name",
          title: nl,
          children: nl
        }),
        E.stufe === "pdf" && R > 1 && /* @__PURE__ */ (0, d.jsxs)("div", {
          className: "ara-dokumentanzeige__gruppe",
          children: [
            /* @__PURE__ */ (0, d.jsx)(Su, {
              beschriftung: "Vorige Seite",
              gesperrt: O <= 1,
              onKlick: () => p((w) => Math.max(1, w - 1)),
              children: "‹"
            }),
            /* @__PURE__ */ (0, d.jsx)("span", {
              className: "ara-dokumentanzeige__stand",
              "aria-live": "polite",
              children: `Seite ${O} von ${R}`
            }),
            /* @__PURE__ */ (0, d.jsx)(Su, {
              beschriftung: "Nächste Seite",
              gesperrt: O >= R,
              onKlick: () => p((w) => Math.min(R, w + 1)),
              children: "›"
            })
          ]
        }),
        /* @__PURE__ */ (0, d.jsxs)("div", {
          className: "ara-dokumentanzeige__gruppe",
          children: [
            /* @__PURE__ */ (0, d.jsx)(Su, {
              beschriftung: "Verkleinern",
              onKlick: () => J(0.8),
              children: "−"
            }),
            /* @__PURE__ */ (0, d.jsx)("span", {
              className: "ara-dokumentanzeige__stand",
              children: k === null ? "passend" : `${Math.round(k * 100)} %`
            }),
            /* @__PURE__ */ (0, d.jsx)(Su, {
              beschriftung: "Vergrößern",
              onKlick: () => J(1.25),
              children: "+"
            }),
            /* @__PURE__ */ (0, d.jsx)(Su, {
              beschriftung: hl ? "Vollbild verlassen" : "Vollbild",
              onKlick: $,
              children: /* @__PURE__ */ (0, d.jsx)("svg", {
                viewBox: "0 0 24 24",
                width: "14",
                height: "14",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "2",
                strokeLinecap: "round",
                strokeLinejoin: "round",
                "aria-hidden": "true",
                children: /* @__PURE__ */ (0, d.jsx)("path", { d: "M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" })
              })
            })
          ]
        })
      ]
    }), /* @__PURE__ */ (0, d.jsxs)("div", {
      ref: sl,
      className: "ara-dokumentanzeige__flaeche",
      children: [
        E.stufe === "leer" && /* @__PURE__ */ (0, d.jsx)("p", {
          className: "ara-dokumentanzeige__meldung",
          children: S
        }),
        E.stufe === "laden" && /* @__PURE__ */ (0, d.jsxs)("p", {
          className: "ara-dokumentanzeige__meldung",
          role: "status",
          "aria-live": "polite",
          children: [/* @__PURE__ */ (0, d.jsx)("span", {
            className: "ara-dokumentanzeige__kreisel",
            "aria-hidden": "true"
          }), "Wird geladen …"]
        }),
        E.stufe === "fehler" && /* @__PURE__ */ (0, d.jsx)("p", {
          className: "ara-dokumentanzeige__meldung",
          role: "alert",
          children: E.meldung
        }),
        E.stufe === "pdf" && /* @__PURE__ */ (0, d.jsx)("canvas", {
          ref: P,
          className: "ara-dokumentanzeige__seite",
          role: "img",
          "aria-label": nl ? `Seite ${O} von ${R} aus ${nl}` : `Seite ${O} von ${R}`
        }),
        E.stufe === "bild" && /* @__PURE__ */ (0, d.jsx)("img", {
          ref: rl,
          src: E.url,
          alt: nl ?? "Bild",
          className: "ara-dokumentanzeige__bild",
          onLoad: (w) => Nl(w.currentTarget.naturalWidth),
          onError: () => H({
            stufe: "fehler",
            meldung: nf
          }),
          style: k !== null && Ul ? {
            width: `${Math.round(Ul * k)}px`,
            maxWidth: "none",
            maxHeight: "none"
          } : void 0
        })
      ]
    })]
  });
}
var $m = G.createElement;
function Wm(f, v) {
  (0, $v.createRoot)(v).render(f);
}
var Fm = G.Fragment, Im = G.useEffect, Pm = G.useMemo, l1 = G.useRef, t1 = G.useState;
export {
  Zm as Anhaenge,
  ff as AppIcon,
  Ym as Board,
  Qm as Datensatzkopf,
  Om as Dock,
  Dm as DockEintrag,
  km as Dokumentanzeige,
  Rm as Ebene,
  wm as FASSUNG,
  zm as Feld,
  Cm as Fenster,
  _m as Formular,
  Fm as Fragment,
  Em as Glas,
  jm as Glasleiste,
  Tm as Hauptkapsel,
  Qn as IconKnopf,
  Sm as Karte,
  Xm as Kennzahlzeile,
  Su as Knopf,
  hm as Kopf,
  mm as KopfVorne,
  pm as LINIEN_NAMEN,
  xt as Linie,
  gm as Liste,
  bm as ListenEintrag,
  Am as Meldung,
  Nm as Menue,
  Lm as Notizen,
  Um as Popup,
  Hm as PopupEintrag,
  xm as PopupGruppe,
  Iv as RUECKGAENGIG_FRIST_MS,
  qm as Reiter,
  Km as SCHMAL_AB_PX,
  Gm as Segmente,
  tm as Stufenleiste,
  Mm as TextKnopf,
  ym as Werkzeug,
  Vm as Wischzeile,
  Bm as ZIEHEN_NACH_MS,
  $m as h,
  Wm as rendern,
  Im as useEffect,
  Pm as useMemo,
  l1 as useRef,
  Jm as useSchmalerBehaelter,
  um as useSchmalesFenster,
  t1 as useState
};
