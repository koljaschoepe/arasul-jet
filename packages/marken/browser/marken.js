var Rv = Object.create, rd = Object.defineProperty, Cv = Object.getOwnPropertyDescriptor, Bv = Object.getOwnPropertyNames, Yv = Object.getPrototypeOf, dd = Object.prototype.hasOwnProperty, Ht = (f, m) => () => (m || (f((m = { exports: {} }).exports, m), f = null), m.exports), qv = (f, m, _, S) => {
  if (m && typeof m == "object" || typeof m == "function")
    for (var s = Bv(m), U = 0, H = s.length, E; U < H; U++)
      E = s[U], !dd.call(f, E) && E !== _ && rd(f, E, {
        get: ((D) => m[D]).bind(null, E),
        enumerable: !(S = Cv(m, E)) || S.enumerable
      });
  return f;
}, Gv = (f, m, _) => (_ = f != null ? Rv(Yv(f)) : {}, qv(m || !f || !f.__esModule || !dd.call(f, "default") ? rd(_, "default", {
  value: f,
  enumerable: !0
}) : _, f)), Xv = /* @__PURE__ */ Ht(((f) => {
  var m = Symbol.for("react.transitional.element"), _ = Symbol.for("react.portal"), S = Symbol.for("react.fragment"), s = Symbol.for("react.strict_mode"), U = Symbol.for("react.profiler"), H = Symbol.for("react.consumer"), E = Symbol.for("react.context"), D = Symbol.for("react.forward_ref"), j = Symbol.for("react.suspense"), z = Symbol.for("react.memo"), x = Symbol.for("react.lazy"), B = Symbol.for("react.activity"), k = Symbol.iterator;
  function $(d) {
    return d === null || typeof d != "object" ? null : (d = k && d[k] || d["@@iterator"], typeof d == "function" ? d : null);
  }
  var rl = {
    isMounted: function() {
      return !1;
    },
    enqueueForceUpdate: function() {
    },
    enqueueReplaceState: function() {
    },
    enqueueSetState: function() {
    }
  }, bl = Object.assign, Hl = {};
  function Al(d, A, C) {
    this.props = d, this.context = A, this.refs = Hl, this.updater = C || rl;
  }
  Al.prototype.isReactComponent = {}, Al.prototype.setState = function(d, A) {
    if (typeof d != "object" && typeof d != "function" && d != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
    this.updater.enqueueSetState(this, d, A, "setState");
  }, Al.prototype.forceUpdate = function(d) {
    this.updater.enqueueForceUpdate(this, d, "forceUpdate");
  };
  function Zl() {
  }
  Zl.prototype = Al.prototype;
  function fl(d, A, C) {
    this.props = d, this.context = A, this.refs = Hl, this.updater = C || rl;
  }
  var W = fl.prototype = new Zl();
  W.constructor = fl, bl(W, Al.prototype), W.isPureReactComponent = !0;
  var vl = Array.isArray;
  function ul() {
  }
  var F = {
    H: null,
    A: null,
    T: null,
    S: null
  }, Nl = Object.prototype.hasOwnProperty;
  function K(d, A, C) {
    var X = C.ref;
    return {
      $$typeof: m,
      type: d,
      key: A,
      ref: X !== void 0 ? X : null,
      props: C
    };
  }
  function Dl(d, A) {
    return K(d.type, A, d.props);
  }
  function w(d) {
    return typeof d == "object" && d !== null && d.$$typeof === m;
  }
  function jl(d) {
    var A = {
      "=": "=0",
      ":": "=2"
    };
    return "$" + d.replace(/[=:]/g, function(C) {
      return A[C];
    });
  }
  var Yl = /\/+/g;
  function El(d, A) {
    return typeof d == "object" && d !== null && d.key != null ? jl("" + d.key) : A.toString(36);
  }
  function Y(d) {
    switch (d.status) {
      case "fulfilled":
        return d.value;
      case "rejected":
        throw d.reason;
      default:
        switch (typeof d.status == "string" ? d.then(ul, ul) : (d.status = "pending", d.then(function(A) {
          d.status === "pending" && (d.status = "fulfilled", d.value = A);
        }, function(A) {
          d.status === "pending" && (d.status = "rejected", d.reason = A);
        })), d.status) {
          case "fulfilled":
            return d.value;
          case "rejected":
            throw d.reason;
        }
    }
    throw d;
  }
  function R(d, A, C, X, tl) {
    var al = typeof d;
    (al === "undefined" || al === "boolean") && (d = null);
    var hl = !1;
    if (d === null) hl = !0;
    else switch (al) {
      case "bigint":
      case "string":
      case "number":
        hl = !0;
        break;
      case "object":
        switch (d.$$typeof) {
          case m:
          case _:
            hl = !0;
            break;
          case x:
            return hl = d._init, R(hl(d._payload), A, C, X, tl);
        }
    }
    if (hl) return tl = tl(d), hl = X === "" ? "." + El(d, 0) : X, vl(tl) ? (C = "", hl != null && (C = hl.replace(Yl, "$&/") + "/"), R(tl, A, C, "", function(Ae) {
      return Ae;
    })) : tl != null && (w(tl) && (tl = Dl(tl, C + (tl.key == null || d && d.key === tl.key ? "" : ("" + tl.key).replace(Yl, "$&/") + "/") + hl)), A.push(tl)), 1;
    hl = 0;
    var Fl = X === "" ? "." : X + ":";
    if (vl(d)) for (var Rl = 0; Rl < d.length; Rl++) X = d[Rl], al = Fl + El(X, Rl), hl += R(X, A, C, al, tl);
    else if (Rl = $(d), typeof Rl == "function") for (d = Rl.call(d), Rl = 0; !(X = d.next()).done; ) X = X.value, al = Fl + El(X, Rl++), hl += R(X, A, C, al, tl);
    else if (al === "object") {
      if (typeof d.then == "function") return R(Y(d), A, C, X, tl);
      throw A = String(d), Error("Objects are not valid as a React child (found: " + (A === "[object Object]" ? "object with keys {" + Object.keys(d).join(", ") + "}" : A) + "). If you meant to render a collection of children, use an array instead.");
    }
    return hl;
  }
  function T(d, A, C) {
    if (d == null) return d;
    var X = [], tl = 0;
    return R(d, X, "", "", function(al) {
      return A.call(C, al, tl++);
    }), X;
  }
  function q(d) {
    if (d._status === -1) {
      var A = d._result;
      A = A(), A.then(function(C) {
        (d._status === 0 || d._status === -1) && (d._status = 1, d._result = C);
      }, function(C) {
        (d._status === 0 || d._status === -1) && (d._status = 2, d._result = C);
      }), d._status === -1 && (d._status = 0, d._result = A);
    }
    if (d._status === 1) return d._result.default;
    throw d._result;
  }
  var L = typeof reportError == "function" ? reportError : function(d) {
    if (typeof window == "object" && typeof window.ErrorEvent == "function") {
      var A = new window.ErrorEvent("error", {
        bubbles: !0,
        cancelable: !0,
        message: typeof d == "object" && d !== null && typeof d.message == "string" ? String(d.message) : String(d),
        error: d
      });
      if (!window.dispatchEvent(A)) return;
    } else if (typeof process == "object" && typeof process.emit == "function") {
      process.emit("uncaughtException", d);
      return;
    }
    console.error(d);
  }, ll = {
    map: T,
    forEach: function(d, A, C) {
      T(d, function() {
        A.apply(this, arguments);
      }, C);
    },
    count: function(d) {
      var A = 0;
      return T(d, function() {
        A++;
      }), A;
    },
    toArray: function(d) {
      return T(d, function(A) {
        return A;
      }) || [];
    },
    only: function(d) {
      if (!w(d)) throw Error("React.Children.only expected to receive a single React element child.");
      return d;
    }
  };
  f.Activity = B, f.Children = ll, f.Component = Al, f.Fragment = S, f.Profiler = U, f.PureComponent = fl, f.StrictMode = s, f.Suspense = j, f.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = F, f.__COMPILER_RUNTIME = {
    __proto__: null,
    c: function(d) {
      return F.H.useMemoCache(d);
    }
  }, f.cache = function(d) {
    return function() {
      return d.apply(null, arguments);
    };
  }, f.cacheSignal = function() {
    return null;
  }, f.cloneElement = function(d, A, C) {
    if (d == null) throw Error("The argument must be a React element, but you passed " + d + ".");
    var X = bl({}, d.props), tl = d.key;
    if (A != null) for (al in A.key !== void 0 && (tl = "" + A.key), A) !Nl.call(A, al) || al === "key" || al === "__self" || al === "__source" || al === "ref" && A.ref === void 0 || (X[al] = A[al]);
    var al = arguments.length - 2;
    if (al === 1) X.children = C;
    else if (1 < al) {
      for (var hl = Array(al), Fl = 0; Fl < al; Fl++) hl[Fl] = arguments[Fl + 2];
      X.children = hl;
    }
    return K(d.type, tl, X);
  }, f.createContext = function(d) {
    return d = {
      $$typeof: E,
      _currentValue: d,
      _currentValue2: d,
      _threadCount: 0,
      Provider: null,
      Consumer: null
    }, d.Provider = d, d.Consumer = {
      $$typeof: H,
      _context: d
    }, d;
  }, f.createElement = function(d, A, C) {
    var X, tl = {}, al = null;
    if (A != null) for (X in A.key !== void 0 && (al = "" + A.key), A) Nl.call(A, X) && X !== "key" && X !== "__self" && X !== "__source" && (tl[X] = A[X]);
    var hl = arguments.length - 2;
    if (hl === 1) tl.children = C;
    else if (1 < hl) {
      for (var Fl = Array(hl), Rl = 0; Rl < hl; Rl++) Fl[Rl] = arguments[Rl + 2];
      tl.children = Fl;
    }
    if (d && d.defaultProps) for (X in hl = d.defaultProps, hl) tl[X] === void 0 && (tl[X] = hl[X]);
    return K(d, al, tl);
  }, f.createRef = function() {
    return { current: null };
  }, f.forwardRef = function(d) {
    return {
      $$typeof: D,
      render: d
    };
  }, f.isValidElement = w, f.lazy = function(d) {
    return {
      $$typeof: x,
      _payload: {
        _status: -1,
        _result: d
      },
      _init: q
    };
  }, f.memo = function(d, A) {
    return {
      $$typeof: z,
      type: d,
      compare: A === void 0 ? null : A
    };
  }, f.startTransition = function(d) {
    var A = F.T, C = {};
    F.T = C;
    try {
      var X = d(), tl = F.S;
      tl !== null && tl(C, X), typeof X == "object" && X !== null && typeof X.then == "function" && X.then(ul, L);
    } catch (al) {
      L(al);
    } finally {
      A !== null && C.types !== null && (A.types = C.types), F.T = A;
    }
  }, f.unstable_useCacheRefresh = function() {
    return F.H.useCacheRefresh();
  }, f.use = function(d) {
    return F.H.use(d);
  }, f.useActionState = function(d, A, C) {
    return F.H.useActionState(d, A, C);
  }, f.useCallback = function(d, A) {
    return F.H.useCallback(d, A);
  }, f.useContext = function(d) {
    return F.H.useContext(d);
  }, f.useDebugValue = function() {
  }, f.useDeferredValue = function(d, A) {
    return F.H.useDeferredValue(d, A);
  }, f.useEffect = function(d, A) {
    return F.H.useEffect(d, A);
  }, f.useEffectEvent = function(d) {
    return F.H.useEffectEvent(d);
  }, f.useId = function() {
    return F.H.useId();
  }, f.useImperativeHandle = function(d, A, C) {
    return F.H.useImperativeHandle(d, A, C);
  }, f.useInsertionEffect = function(d, A) {
    return F.H.useInsertionEffect(d, A);
  }, f.useLayoutEffect = function(d, A) {
    return F.H.useLayoutEffect(d, A);
  }, f.useMemo = function(d, A) {
    return F.H.useMemo(d, A);
  }, f.useOptimistic = function(d, A) {
    return F.H.useOptimistic(d, A);
  }, f.useReducer = function(d, A, C) {
    return F.H.useReducer(d, A, C);
  }, f.useRef = function(d) {
    return F.H.useRef(d);
  }, f.useState = function(d) {
    return F.H.useState(d);
  }, f.useSyncExternalStore = function(d, A, C) {
    return F.H.useSyncExternalStore(d, A, C);
  }, f.useTransition = function() {
    return F.H.useTransition();
  }, f.version = "19.2.8";
})), cf = /* @__PURE__ */ Ht(((f, m) => {
  m.exports = Xv();
})), Qv = /* @__PURE__ */ Ht(((f) => {
  function m(Y, R) {
    var T = Y.length;
    Y.push(R);
    l: for (; 0 < T; ) {
      var q = T - 1 >>> 1, L = Y[q];
      if (0 < s(L, R)) Y[q] = R, Y[T] = L, T = q;
      else break l;
    }
  }
  function _(Y) {
    return Y.length === 0 ? null : Y[0];
  }
  function S(Y) {
    if (Y.length === 0) return null;
    var R = Y[0], T = Y.pop();
    if (T !== R) {
      Y[0] = T;
      l: for (var q = 0, L = Y.length, ll = L >>> 1; q < ll; ) {
        var d = 2 * (q + 1) - 1, A = Y[d], C = d + 1, X = Y[C];
        if (0 > s(A, T)) C < L && 0 > s(X, A) ? (Y[q] = X, Y[C] = T, q = C) : (Y[q] = A, Y[d] = T, q = d);
        else if (C < L && 0 > s(X, T)) Y[q] = X, Y[C] = T, q = C;
        else break l;
      }
    }
    return R;
  }
  function s(Y, R) {
    var T = Y.sortIndex - R.sortIndex;
    return T !== 0 ? T : Y.id - R.id;
  }
  if (f.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
    var U = performance;
    f.unstable_now = function() {
      return U.now();
    };
  } else {
    var H = Date, E = H.now();
    f.unstable_now = function() {
      return H.now() - E;
    };
  }
  var D = [], j = [], z = 1, x = null, B = 3, k = !1, $ = !1, rl = !1, bl = !1, Hl = typeof setTimeout == "function" ? setTimeout : null, Al = typeof clearTimeout == "function" ? clearTimeout : null, Zl = typeof setImmediate < "u" ? setImmediate : null;
  function fl(Y) {
    for (var R = _(j); R !== null; ) {
      if (R.callback === null) S(j);
      else if (R.startTime <= Y) S(j), R.sortIndex = R.expirationTime, m(D, R);
      else break;
      R = _(j);
    }
  }
  function W(Y) {
    if (rl = !1, fl(Y), !$) if (_(D) !== null) $ = !0, vl || (vl = !0, w());
    else {
      var R = _(j);
      R !== null && El(W, R.startTime - Y);
    }
  }
  var vl = !1, ul = -1, F = 5, Nl = -1;
  function K() {
    return bl ? !0 : !(f.unstable_now() - Nl < F);
  }
  function Dl() {
    if (bl = !1, vl) {
      var Y = f.unstable_now();
      Nl = Y;
      var R = !0;
      try {
        l: {
          $ = !1, rl && (rl = !1, Al(ul), ul = -1), k = !0;
          var T = B;
          try {
            t: {
              for (fl(Y), x = _(D); x !== null && !(x.expirationTime > Y && K()); ) {
                var q = x.callback;
                if (typeof q == "function") {
                  x.callback = null, B = x.priorityLevel;
                  var L = q(x.expirationTime <= Y);
                  if (Y = f.unstable_now(), typeof L == "function") {
                    x.callback = L, fl(Y), R = !0;
                    break t;
                  }
                  x === _(D) && S(D), fl(Y);
                } else S(D);
                x = _(D);
              }
              if (x !== null) R = !0;
              else {
                var ll = _(j);
                ll !== null && El(W, ll.startTime - Y), R = !1;
              }
            }
            break l;
          } finally {
            x = null, B = T, k = !1;
          }
          R = void 0;
        }
      } finally {
        R ? w() : vl = !1;
      }
    }
  }
  var w;
  if (typeof Zl == "function") w = function() {
    Zl(Dl);
  };
  else if (typeof MessageChannel < "u") {
    var jl = new MessageChannel(), Yl = jl.port2;
    jl.port1.onmessage = Dl, w = function() {
      Yl.postMessage(null);
    };
  } else w = function() {
    Hl(Dl, 0);
  };
  function El(Y, R) {
    ul = Hl(function() {
      Y(f.unstable_now());
    }, R);
  }
  f.unstable_IdlePriority = 5, f.unstable_ImmediatePriority = 1, f.unstable_LowPriority = 4, f.unstable_NormalPriority = 3, f.unstable_Profiling = null, f.unstable_UserBlockingPriority = 2, f.unstable_cancelCallback = function(Y) {
    Y.callback = null;
  }, f.unstable_forceFrameRate = function(Y) {
    0 > Y || 125 < Y ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : F = 0 < Y ? Math.floor(1e3 / Y) : 5;
  }, f.unstable_getCurrentPriorityLevel = function() {
    return B;
  }, f.unstable_next = function(Y) {
    switch (B) {
      case 1:
      case 2:
      case 3:
        var R = 3;
        break;
      default:
        R = B;
    }
    var T = B;
    B = R;
    try {
      return Y();
    } finally {
      B = T;
    }
  }, f.unstable_requestPaint = function() {
    bl = !0;
  }, f.unstable_runWithPriority = function(Y, R) {
    switch (Y) {
      case 1:
      case 2:
      case 3:
      case 4:
      case 5:
        break;
      default:
        Y = 3;
    }
    var T = B;
    B = Y;
    try {
      return R();
    } finally {
      B = T;
    }
  }, f.unstable_scheduleCallback = function(Y, R, T) {
    var q = f.unstable_now();
    switch (typeof T == "object" && T !== null ? (T = T.delay, T = typeof T == "number" && 0 < T ? q + T : q) : T = q, Y) {
      case 1:
        var L = -1;
        break;
      case 2:
        L = 250;
        break;
      case 5:
        L = 1073741823;
        break;
      case 4:
        L = 1e4;
        break;
      default:
        L = 5e3;
    }
    return L = T + L, Y = {
      id: z++,
      callback: R,
      priorityLevel: Y,
      startTime: T,
      expirationTime: L,
      sortIndex: -1
    }, T > q ? (Y.sortIndex = T, m(j, Y), _(D) === null && Y === _(j) && (rl ? (Al(ul), ul = -1) : rl = !0, El(W, T - q))) : (Y.sortIndex = L, m(D, Y), $ || k || ($ = !0, vl || (vl = !0, w()))), Y;
  }, f.unstable_shouldYield = K, f.unstable_wrapCallback = function(Y) {
    var R = B;
    return function() {
      var T = B;
      B = R;
      try {
        return Y.apply(this, arguments);
      } finally {
        B = T;
      }
    };
  };
})), Zv = /* @__PURE__ */ Ht(((f, m) => {
  m.exports = Qv();
})), Lv = /* @__PURE__ */ Ht(((f) => {
  var m = cf();
  function _(j) {
    var z = "https://react.dev/errors/" + j;
    if (1 < arguments.length) {
      z += "?args[]=" + encodeURIComponent(arguments[1]);
      for (var x = 2; x < arguments.length; x++) z += "&args[]=" + encodeURIComponent(arguments[x]);
    }
    return "Minified React error #" + j + "; visit " + z + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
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
  function H(j, z, x) {
    var B = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
    return {
      $$typeof: U,
      key: B == null ? null : "" + B,
      children: j,
      containerInfo: z,
      implementation: x
    };
  }
  var E = m.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  function D(j, z) {
    if (j === "font") return "";
    if (typeof z == "string") return z === "use-credentials" ? z : "";
  }
  f.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = s, f.createPortal = function(j, z) {
    var x = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
    if (!z || z.nodeType !== 1 && z.nodeType !== 9 && z.nodeType !== 11) throw Error(_(299));
    return H(j, z, null, x);
  }, f.flushSync = function(j) {
    var z = E.T, x = s.p;
    try {
      if (E.T = null, s.p = 2, j) return j();
    } finally {
      E.T = z, s.p = x, s.d.f();
    }
  }, f.preconnect = function(j, z) {
    typeof j == "string" && (z ? (z = z.crossOrigin, z = typeof z == "string" ? z === "use-credentials" ? z : "" : void 0) : z = null, s.d.C(j, z));
  }, f.prefetchDNS = function(j) {
    typeof j == "string" && s.d.D(j);
  }, f.preinit = function(j, z) {
    if (typeof j == "string" && z && typeof z.as == "string") {
      var x = z.as, B = D(x, z.crossOrigin), k = typeof z.integrity == "string" ? z.integrity : void 0, $ = typeof z.fetchPriority == "string" ? z.fetchPriority : void 0;
      x === "style" ? s.d.S(j, typeof z.precedence == "string" ? z.precedence : void 0, {
        crossOrigin: B,
        integrity: k,
        fetchPriority: $
      }) : x === "script" && s.d.X(j, {
        crossOrigin: B,
        integrity: k,
        fetchPriority: $,
        nonce: typeof z.nonce == "string" ? z.nonce : void 0
      });
    }
  }, f.preinitModule = function(j, z) {
    if (typeof j == "string") if (typeof z == "object" && z !== null) {
      if (z.as == null || z.as === "script") {
        var x = D(z.as, z.crossOrigin);
        s.d.M(j, {
          crossOrigin: x,
          integrity: typeof z.integrity == "string" ? z.integrity : void 0,
          nonce: typeof z.nonce == "string" ? z.nonce : void 0
        });
      }
    } else z ?? s.d.M(j);
  }, f.preload = function(j, z) {
    if (typeof j == "string" && typeof z == "object" && z !== null && typeof z.as == "string") {
      var x = z.as, B = D(x, z.crossOrigin);
      s.d.L(j, x, {
        crossOrigin: B,
        integrity: typeof z.integrity == "string" ? z.integrity : void 0,
        nonce: typeof z.nonce == "string" ? z.nonce : void 0,
        type: typeof z.type == "string" ? z.type : void 0,
        fetchPriority: typeof z.fetchPriority == "string" ? z.fetchPriority : void 0,
        referrerPolicy: typeof z.referrerPolicy == "string" ? z.referrerPolicy : void 0,
        imageSrcSet: typeof z.imageSrcSet == "string" ? z.imageSrcSet : void 0,
        imageSizes: typeof z.imageSizes == "string" ? z.imageSizes : void 0,
        media: typeof z.media == "string" ? z.media : void 0
      });
    }
  }, f.preloadModule = function(j, z) {
    if (typeof j == "string") if (z) {
      var x = D(z.as, z.crossOrigin);
      s.d.m(j, {
        as: typeof z.as == "string" && z.as !== "script" ? z.as : void 0,
        crossOrigin: x,
        integrity: typeof z.integrity == "string" ? z.integrity : void 0
      });
    } else s.d.m(j);
  }, f.requestFormReset = function(j) {
    s.d.r(j);
  }, f.unstable_batchedUpdates = function(j, z) {
    return j(z);
  }, f.useFormState = function(j, z, x) {
    return E.H.useFormState(j, z, x);
  }, f.useFormStatus = function() {
    return E.H.useHostTransitionStatus();
  }, f.version = "19.2.8";
})), Vv = /* @__PURE__ */ Ht(((f, m) => {
  function _() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(_);
      } catch (S) {
        console.error(S);
      }
  }
  _(), m.exports = Lv();
})), Kv = /* @__PURE__ */ Ht(((f) => {
  var m = Zv(), _ = cf(), S = Vv();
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
  function H(l) {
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
  function D(l) {
    if (l.tag === 31) {
      var t = l.memoizedState;
      if (t === null && (l = l.alternate, l !== null && (t = l.memoizedState)), t !== null) return t.dehydrated;
    }
    return null;
  }
  function j(l) {
    if (H(l) !== l) throw Error(s(188));
  }
  function z(l) {
    var t = l.alternate;
    if (!t) {
      if (t = H(l), t === null) throw Error(s(188));
      return t !== l ? null : l;
    }
    for (var a = l, e = t; ; ) {
      var n = a.return;
      if (n === null) break;
      var u = n.alternate;
      if (u === null) {
        if (e = n.return, e !== null) {
          a = e;
          continue;
        }
        break;
      }
      if (n.child === u.child) {
        for (u = n.child; u; ) {
          if (u === a) return j(n), l;
          if (u === e) return j(n), t;
          u = u.sibling;
        }
        throw Error(s(188));
      }
      if (a.return !== e.return) a = n, e = u;
      else {
        for (var i = !1, c = n.child; c; ) {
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
        if (!i) {
          for (c = u.child; c; ) {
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
          if (!i) throw Error(s(189));
        }
      }
      if (a.alternate !== e) throw Error(s(190));
    }
    if (a.tag !== 3) throw Error(s(188));
    return a.stateNode.current === a ? l : t;
  }
  function x(l) {
    var t = l.tag;
    if (t === 5 || t === 26 || t === 27 || t === 6) return l;
    for (l = l.child; l !== null; ) {
      if (t = x(l), t !== null) return t;
      l = l.sibling;
    }
    return null;
  }
  var B = Object.assign, k = Symbol.for("react.element"), $ = Symbol.for("react.transitional.element"), rl = Symbol.for("react.portal"), bl = Symbol.for("react.fragment"), Hl = Symbol.for("react.strict_mode"), Al = Symbol.for("react.profiler"), Zl = Symbol.for("react.consumer"), fl = Symbol.for("react.context"), W = Symbol.for("react.forward_ref"), vl = Symbol.for("react.suspense"), ul = Symbol.for("react.suspense_list"), F = Symbol.for("react.memo"), Nl = Symbol.for("react.lazy"), K = Symbol.for("react.activity"), Dl = Symbol.for("react.memo_cache_sentinel"), w = Symbol.iterator;
  function jl(l) {
    return l === null || typeof l != "object" ? null : (l = w && l[w] || l["@@iterator"], typeof l == "function" ? l : null);
  }
  var Yl = Symbol.for("react.client.reference");
  function El(l) {
    if (l == null) return null;
    if (typeof l == "function") return l.$$typeof === Yl ? null : l.displayName || l.name || null;
    if (typeof l == "string") return l;
    switch (l) {
      case bl:
        return "Fragment";
      case Al:
        return "Profiler";
      case Hl:
        return "StrictMode";
      case vl:
        return "Suspense";
      case ul:
        return "SuspenseList";
      case K:
        return "Activity";
    }
    if (typeof l == "object") switch (l.$$typeof) {
      case rl:
        return "Portal";
      case fl:
        return l.displayName || "Context";
      case Zl:
        return (l._context.displayName || "Context") + ".Consumer";
      case W:
        var t = l.render;
        return l = l.displayName, l || (l = t.displayName || t.name || "", l = l !== "" ? "ForwardRef(" + l + ")" : "ForwardRef"), l;
      case F:
        return t = l.displayName || null, t !== null ? t : El(l.type) || "Memo";
      case Nl:
        t = l._payload, l = l._init;
        try {
          return El(l(t));
        } catch {
        }
    }
    return null;
  }
  var Y = Array.isArray, R = _.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, T = S.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, q = {
    pending: !1,
    data: null,
    method: null,
    action: null
  }, L = [], ll = -1;
  function d(l) {
    return { current: l };
  }
  function A(l) {
    0 > ll || (l.current = L[ll], L[ll] = null, ll--);
  }
  function C(l, t) {
    ll++, L[ll] = l.current, l.current = t;
  }
  var X = d(null), tl = d(null), al = d(null), hl = d(null);
  function Fl(l, t) {
    switch (C(al, t), C(tl, l), C(X, null), t.nodeType) {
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
    A(X), C(X, l);
  }
  function Rl() {
    A(X), A(tl), A(al);
  }
  function Ae(l) {
    l.memoizedState !== null && C(hl, l);
    var t = X.current, a = Hr(t, l.type);
    t !== a && (C(tl, l), C(X, a));
  }
  function zn(l) {
    tl.current === l && (A(X), A(tl)), hl.current === l && (A(hl), yn._currentValue = q);
  }
  var Zu, sf;
  function za(l) {
    if (Zu === void 0) try {
      throw Error();
    } catch (a) {
      var t = a.stack.trim().match(/\n( *(at )?)/);
      Zu = t && t[1] || "", sf = -1 < a.stack.indexOf(`
    at`) ? " (<anonymous>)" : -1 < a.stack.indexOf("@") ? "@unknown:0:0" : "";
    }
    return `
` + Zu + l + sf;
  }
  var Lu = !1;
  function Vu(l, t) {
    if (!l || Lu) return "";
    Lu = !0;
    var a = Error.prepareStackTrace;
    Error.prepareStackTrace = void 0;
    try {
      var e = { DetermineComponentFrameRoot: function() {
        try {
          if (t) {
            var O = function() {
              throw Error();
            };
            if (Object.defineProperty(O.prototype, "props", { set: function() {
              throw Error();
            } }), typeof Reflect == "object" && Reflect.construct) {
              try {
                Reflect.construct(O, []);
              } catch (p) {
                var b = p;
              }
              Reflect.construct(l, [], O);
            } else {
              try {
                O.call();
              } catch (p) {
                b = p;
              }
              l.call(O.prototype);
            }
          } else {
            try {
              throw Error();
            } catch (p) {
              b = p;
            }
            (O = l()) && typeof O.catch == "function" && O.catch(function() {
            });
          }
        } catch (p) {
          if (p && b && typeof p.stack == "string") return [p.stack, b.stack];
        }
        return [null, null];
      } };
      e.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
      var n = Object.getOwnPropertyDescriptor(e.DetermineComponentFrameRoot, "name");
      n && n.configurable && Object.defineProperty(e.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
      var u = e.DetermineComponentFrameRoot(), i = u[0], c = u[1];
      if (i && c) {
        var o = i.split(`
`), g = c.split(`
`);
        for (n = e = 0; e < o.length && !o[e].includes("DetermineComponentFrameRoot"); ) e++;
        for (; n < g.length && !g[n].includes("DetermineComponentFrameRoot"); ) n++;
        if (e === o.length || n === g.length) for (e = o.length - 1, n = g.length - 1; 1 <= e && 0 <= n && o[e] !== g[n]; ) n--;
        for (; 1 <= e && 0 <= n; e--, n--) if (o[e] !== g[n]) {
          if (e !== 1 || n !== 1) do
            if (e--, n--, 0 > n || o[e] !== g[n]) {
              var M = `
` + o[e].replace(" at new ", " at ");
              return l.displayName && M.includes("<anonymous>") && (M = M.replace("<anonymous>", l.displayName)), M;
            }
          while (1 <= e && 0 <= n);
          break;
        }
      }
    } finally {
      Lu = !1, Error.prepareStackTrace = a;
    }
    return (a = l ? l.displayName || l.name : "") ? za(a) : "";
  }
  function gd(l, t) {
    switch (l.tag) {
      case 26:
      case 27:
      case 5:
        return za(l.type);
      case 16:
        return za("Lazy");
      case 13:
        return l.child !== t && t !== null ? za("Suspense Fallback") : za("Suspense");
      case 19:
        return za("SuspenseList");
      case 0:
      case 15:
        return Vu(l.type, !1);
      case 11:
        return Vu(l.type.render, !1);
      case 1:
        return Vu(l.type, !0);
      case 31:
        return za("Activity");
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
  var Ku = Object.prototype.hasOwnProperty, Ju = m.unstable_scheduleCallback, wu = m.unstable_cancelCallback, bd = m.unstable_shouldYield, Sd = m.unstable_requestPaint, it = m.unstable_now, _d = m.unstable_getCurrentPriorityLevel, df = m.unstable_ImmediatePriority, of = m.unstable_UserBlockingPriority, En = m.unstable_NormalPriority, pd = m.unstable_LowPriority, vf = m.unstable_IdlePriority, zd = m.log, Ed = m.unstable_setDisableYieldValue, Ne = null, ct = null;
  function Pt(l) {
    if (typeof zd == "function" && Ed(l), ct && typeof ct.setStrictMode == "function") try {
      ct.setStrictMode(Ne, l);
    } catch {
    }
  }
  var ft = Math.clz32 ? Math.clz32 : Ad, Td = Math.log, Md = Math.LN2;
  function Ad(l) {
    return l >>>= 0, l === 0 ? 32 : 31 - (Td(l) / Md | 0) | 0;
  }
  var Tn = 256, Mn = 262144, An = 4194304;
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
  function Nn(l, t, a) {
    var e = l.pendingLanes;
    if (e === 0) return 0;
    var n = 0, u = l.suspendedLanes, i = l.pingedLanes;
    l = l.warmLanes;
    var c = e & 134217727;
    return c !== 0 ? (e = c & ~u, e !== 0 ? n = Ea(e) : (i &= c, i !== 0 ? n = Ea(i) : a || (a = c & ~l, a !== 0 && (n = Ea(a))))) : (c = e & ~u, c !== 0 ? n = Ea(c) : i !== 0 ? n = Ea(i) : a || (a = e & ~l, a !== 0 && (n = Ea(a)))), n === 0 ? 0 : t !== 0 && t !== n && (t & u) === 0 && (u = n & -n, a = t & -t, u >= a || u === 32 && (a & 4194048) !== 0) ? t : n;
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
    var l = An;
    return An <<= 1, (An & 62914560) === 0 && (An = 4194304), l;
  }
  function ku(l) {
    for (var t = [], a = 0; 31 > a; a++) t.push(l);
    return t;
  }
  function jn(l, t) {
    l.pendingLanes |= t, t !== 268435456 && (l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0);
  }
  function jd(l, t, a, e, n, u) {
    var i = l.pendingLanes;
    l.pendingLanes = a, l.suspendedLanes = 0, l.pingedLanes = 0, l.warmLanes = 0, l.expiredLanes &= a, l.entangledLanes &= a, l.errorRecoveryDisabledLanes &= a, l.shellSuspendCounter = 0;
    var c = l.entanglements, o = l.expirationTimes, g = l.hiddenUpdates;
    for (a = i & ~a; 0 < a; ) {
      var M = 31 - ft(a), O = 1 << M;
      c[M] = 0, o[M] = -1;
      var b = g[M];
      if (b !== null) for (g[M] = null, M = 0; M < b.length; M++) {
        var p = b[M];
        p !== null && (p.lane &= -536870913);
      }
      a &= ~O;
    }
    e !== 0 && hf(l, e, 0), u !== 0 && n === 0 && l.tag !== 0 && (l.suspendedLanes |= u & ~(i & ~t));
  }
  function hf(l, t, a) {
    l.pendingLanes |= t, l.suspendedLanes &= ~t;
    var e = 31 - ft(t);
    l.entangledLanes |= t, l.entanglements[e] = l.entanglements[e] | 1073741824 | a & 261930;
  }
  function yf(l, t) {
    var a = l.entangledLanes |= t;
    for (l = l.entanglements; a; ) {
      var e = 31 - ft(a), n = 1 << e;
      n & t | l[e] & t && (l[e] |= t), a &= ~n;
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
  function $u(l) {
    return l &= -l, 2 < l ? 8 < l ? (l & 134217727) !== 0 ? 32 : 268435456 : 8 : 2;
  }
  function Sf() {
    var l = T.p;
    return l !== 0 ? l : (l = window.event, l === void 0 ? 32 : ld(l.type));
  }
  function _f(l, t) {
    var a = T.p;
    try {
      return T.p = l, t();
    } finally {
      T.p = a;
    }
  }
  var la = Math.random().toString(36).slice(2), Jl = "__reactFiber$" + la, Pl = "__reactProps$" + la, Oe = "__reactContainer$" + la, Wu = "__reactEvents$" + la, Od = "__reactListeners$" + la, Dd = "__reactHandles$" + la, pf = "__reactResources$" + la, De = "__reactMarker$" + la;
  function Fu(l) {
    delete l[Jl], delete l[Pl], delete l[Wu], delete l[Od], delete l[Dd];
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
    var t = l[pf];
    return t || (t = l[pf] = {
      hoistableStyles: /* @__PURE__ */ new Map(),
      hoistableScripts: /* @__PURE__ */ new Map()
    }), t;
  }
  function Vl(l) {
    l[De] = !0;
  }
  var zf = /* @__PURE__ */ new Set(), Ef = {};
  function Ta(l, t) {
    Ja(l, t), Ja(l + "Capture", t);
  }
  function Ja(l, t) {
    for (Ef[l] = t, l = 0; l < t.length; l++) zf.add(t[l]);
  }
  var Ud = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Tf = {}, Mf = {};
  function xd(l) {
    return Ku.call(Mf, l) ? !0 : Ku.call(Tf, l) ? !1 : Ud.test(l) ? Mf[l] = !0 : (Tf[l] = !0, !1);
  }
  function On(l, t, a) {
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
  function Dn(l, t, a) {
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
      var n = e.get, u = e.set;
      return Object.defineProperty(l, t, {
        configurable: !0,
        get: function() {
          return n.call(this);
        },
        set: function(i) {
          a = "" + i, u.call(this, i);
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
  function Iu(l) {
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
  function Un(l) {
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
  function Pu(l, t, a, e, n, u, i, c) {
    l.name = "", i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" ? l.type = i : l.removeAttribute("type"), t != null ? i === "number" ? (t === 0 && l.value === "" || l.value != t) && (l.value = "" + ht(t)) : l.value !== "" + ht(t) && (l.value = "" + ht(t)) : i !== "submit" && i !== "reset" || l.removeAttribute("value"), t != null ? li(l, i, ht(t)) : a != null ? li(l, i, ht(a)) : e != null && l.removeAttribute("value"), n == null && u != null && (l.defaultChecked = !!u), n != null && (l.checked = n && typeof n != "function" && typeof n != "symbol"), c != null && typeof c != "function" && typeof c != "symbol" && typeof c != "boolean" ? l.name = "" + ht(c) : l.removeAttribute("name");
  }
  function jf(l, t, a, e, n, u, i, c) {
    if (u != null && typeof u != "function" && typeof u != "symbol" && typeof u != "boolean" && (l.type = u), t != null || a != null) {
      if (!(u !== "submit" && u !== "reset" || t != null)) {
        Iu(l);
        return;
      }
      a = a != null ? "" + ht(a) : "", t = t != null ? "" + ht(t) : a, c || t === l.value || (l.value = t), l.defaultValue = t;
    }
    e = e ?? n, e = typeof e != "function" && typeof e != "symbol" && !!e, l.checked = c ? l.checked : !!e, l.defaultChecked = !!e, i != null && typeof i != "function" && typeof i != "symbol" && typeof i != "boolean" && (l.name = i), Iu(l);
  }
  function li(l, t, a) {
    t === "number" && Un(l.ownerDocument) === l || l.defaultValue === "" + a || (l.defaultValue = "" + a);
  }
  function wa(l, t, a, e) {
    if (l = l.options, t) {
      t = {};
      for (var n = 0; n < a.length; n++) t["$" + a[n]] = !0;
      for (a = 0; a < l.length; a++) n = t.hasOwnProperty("$" + l[a].value), l[a].selected !== n && (l[a].selected = n), n && e && (l[a].defaultSelected = !0);
    } else {
      for (a = "" + ht(a), t = null, n = 0; n < l.length; n++) {
        if (l[n].value === a) {
          l[n].selected = !0, e && (l[n].defaultSelected = !0);
          return;
        }
        t !== null || l[n].disabled || (t = l[n]);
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
        if (Y(e)) {
          if (1 < e.length) throw Error(s(93));
          e = e[0];
        }
        a = e;
      }
      a ??= "", t = a;
    }
    a = ht(t), l.defaultValue = a, e = l.textContent, e === a && e !== "" && e !== null && (l.value = e), Iu(l);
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
      for (var n in t) e = t[n], t.hasOwnProperty(n) && a[n] !== e && Uf(l, n, e);
    } else for (var u in t) t.hasOwnProperty(u) && Uf(l, u, t[u]);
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
  function xn(l) {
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
          if (Pu(l, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name), t = a.name, a.type === "radio" && t != null) {
            for (a = l; a.parentNode; ) a = a.parentNode;
            for (a = a.querySelectorAll('input[name="' + yt("" + t) + '"][type="radio"]'), t = 0; t < a.length; t++) {
              var e = a[t];
              if (e !== l && e.form === l.form) {
                var n = e[Pl] || null;
                if (!n) throw Error(s(90));
                Pu(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name);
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
  var ni = !1;
  function Rf(l, t, a) {
    if (ni) return l(t, a);
    ni = !0;
    try {
      return l(t);
    } finally {
      if (ni = !1, ($a !== null || Wa !== null) && (Su(), $a && (t = $a, l = Wa, Wa = $a = null, Hf(t), l)))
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
  var Bt = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"), ui = !1;
  if (Bt) try {
    var He = {};
    Object.defineProperty(He, "passive", { get: function() {
      ui = !0;
    } }), window.addEventListener("test", He, He), window.removeEventListener("test", He, He);
  } catch {
    ui = !1;
  }
  var ta = null, ii = null, Hn = null;
  function Cf() {
    if (Hn) return Hn;
    var l, t = ii, a = t.length, e, n = "value" in ta ? ta.value : ta.textContent, u = n.length;
    for (l = 0; l < a && t[l] === n[l]; l++) ;
    var i = a - l;
    for (e = 1; e <= i && t[a - e] === n[u - e]; e++) ;
    return Hn = n.slice(l, 1 < e ? 1 - e : void 0);
  }
  function Rn(l) {
    var t = l.keyCode;
    return "charCode" in l ? (l = l.charCode, l === 0 && t === 13 && (l = 13)) : l = t, l === 10 && (l = 13), 32 <= l || l === 13 ? l : 0;
  }
  function Cn() {
    return !0;
  }
  function Bf() {
    return !1;
  }
  function lt(l) {
    function t(a, e, n, u, i) {
      this._reactName = a, this._targetInst = n, this.type = e, this.nativeEvent = u, this.target = i, this.currentTarget = null;
      for (var c in l) l.hasOwnProperty(c) && (a = l[c], this[c] = a ? a(u) : u[c]);
      return this.isDefaultPrevented = (u.defaultPrevented != null ? u.defaultPrevented : u.returnValue === !1) ? Cn : Bf, this.isPropagationStopped = Bf, this;
    }
    return B(t.prototype, {
      preventDefault: function() {
        this.defaultPrevented = !0;
        var a = this.nativeEvent;
        a && (a.preventDefault ? a.preventDefault() : typeof a.returnValue != "unknown" && (a.returnValue = !1), this.isDefaultPrevented = Cn);
      },
      stopPropagation: function() {
        var a = this.nativeEvent;
        a && (a.stopPropagation ? a.stopPropagation() : typeof a.cancelBubble != "unknown" && (a.cancelBubble = !0), this.isPropagationStopped = Cn);
      },
      persist: function() {
      },
      isPersistent: Cn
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
  }, Bn = lt(Ma), Re = B({}, Ma, {
    view: 0,
    detail: 0
  }), qd = lt(Re), ci, fi, Ce, Yn = B({}, Re, {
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
  }), Yf = lt(Yn), Gd = lt(B({}, Yn, { dataTransfer: 0 })), si = lt(B({}, Re, { relatedTarget: 0 })), Xd = lt(B({}, Ma, {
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
      return l.type === "keypress" ? (l = Rn(l), l === 13 ? "Enter" : String.fromCharCode(l)) : l.type === "keydown" || l.type === "keyup" ? Ld[l.keyCode] || "Unidentified" : "";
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
      return l.type === "keypress" ? Rn(l) : 0;
    },
    keyCode: function(l) {
      return l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    },
    which: function(l) {
      return l.type === "keypress" ? Rn(l) : l.type === "keydown" || l.type === "keyup" ? l.keyCode : 0;
    }
  })), Gf = lt(B({}, Yn, {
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
  })), $d = lt(B({}, Yn, {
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
    if (Fa) return l === "compositionend" || !di && Lf(l, t) ? (l = Cf(), Hn = ii = ta = null, Fa = !1, l) : null;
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
    $a ? Wa ? Wa.push(e) : Wa = [e] : $a = e, t = Au(t, "onChange"), 0 < t.length && (a = new Bn("onChange", "change", null, a, e), l.push({
      event: a,
      listeners: t
    }));
  }
  var Ye = null, qe = null;
  function ao(l) {
    Mr(l, 0);
  }
  function qn(l) {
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
    if (l.propertyName === "value" && qn(qe)) {
      var t = [];
      Jf(t, qe, l, ei(l)), Rf(ao, t);
    }
  }
  function eo(l, t, a) {
    l === "focusin" ? (Wf(), Ye = t, qe = a, Ye.attachEvent("onpropertychange", Ff)) : l === "focusout" && Wf();
  }
  function no(l) {
    if (l === "selectionchange" || l === "keyup" || l === "keydown") return qn(qe);
  }
  function uo(l, t) {
    if (l === "click") return qn(t);
  }
  function io(l, t) {
    if (l === "input" || l === "change") return qn(t);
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
      var n = a[e];
      if (!Ku.call(t, n) || !st(l[n], t[n])) return !1;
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
    for (var t = Un(l.document); t instanceof l.HTMLIFrameElement; ) {
      try {
        var a = typeof t.contentWindow.location.href == "string";
      } catch {
        a = !1;
      }
      if (a) l = t.contentWindow;
      else break;
      t = Un(l.document);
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
    yi || Ia == null || Ia !== Un(e) || (e = Ia, "selectionStart" in e && mi(e) ? e = {
      start: e.selectionStart,
      end: e.selectionEnd
    } : (e = (e.ownerDocument && e.ownerDocument.defaultView || window).getSelection(), e = {
      anchorNode: e.anchorNode,
      anchorOffset: e.anchorOffset,
      focusNode: e.focusNode,
      focusOffset: e.focusOffset
    }), Xe && Ge(Xe, e) || (Xe = e, e = Au(hi, "onSelect"), 0 < e.length && (t = new Bn("onSelect", "select", null, t, a), l.push({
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
  var ns = Na("animationend"), us = Na("animationiteration"), is = Na("animationstart"), so = Na("transitionrun"), ro = Na("transitionstart"), oo = Na("transitioncancel"), cs = Na("transitionend"), fs = /* @__PURE__ */ new Map(), bi = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
  bi.push("scrollEnd");
  function At(l, t) {
    fs.set(l, t), Ta(t, [l]);
  }
  var Gn = typeof reportError == "function" ? reportError : function(l) {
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
  function Xn() {
    for (var l = le, t = Si = le = 0; t < l; ) {
      var a = gt[t];
      gt[t++] = null;
      var e = gt[t];
      gt[t++] = null;
      var n = gt[t];
      gt[t++] = null;
      var u = gt[t];
      if (gt[t++] = null, e !== null && n !== null) {
        var i = e.pending;
        i === null ? n.next = n : (n.next = i.next, i.next = n), e.pending = n;
      }
      u !== 0 && ss(a, n, u);
    }
  }
  function Qn(l, t, a, e) {
    gt[le++] = l, gt[le++] = t, gt[le++] = a, gt[le++] = e, Si |= e, l.lanes |= e, l = l.alternate, l !== null && (l.lanes |= e);
  }
  function _i(l, t, a, e) {
    return Qn(l, t, a, e), Zn(l);
  }
  function ja(l, t) {
    return Qn(l, null, null, t), Zn(l);
  }
  function ss(l, t, a) {
    l.lanes |= a;
    var e = l.alternate;
    e !== null && (e.lanes |= a);
    for (var n = !1, u = l.return; u !== null; ) u.childLanes |= a, e = u.alternate, e !== null && (e.childLanes |= a), u.tag === 22 && (l = u.stateNode, l === null || l._visibility & 1 || (n = !0)), l = u, u = u.return;
    return l.tag === 3 ? (u = l.stateNode, n && t !== null && (n = 31 - ft(a), l = u.hiddenUpdates, e = l[n], e === null ? l[n] = [t] : e.push(t), t.lane = a | 536870912), u) : null;
  }
  function Zn(l) {
    if (50 < sn) throw sn = 0, Oc = null, Error(s(185));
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
  function pi(l) {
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
  function Ln(l, t, a, e, n, u) {
    var i = 0;
    if (e = l, typeof l == "function") pi(l) && (i = 1);
    else if (typeof l == "string") i = Sv(l, a, X.current) ? 26 : l === "html" || l === "head" || l === "body" ? 27 : 5;
    else l: switch (l) {
      case K:
        return l = rt(31, a, t, n), l.elementType = K, l.lanes = u, l;
      case bl:
        return Oa(a.children, n, u, t);
      case Hl:
        i = 8, n |= 24;
        break;
      case Al:
        return l = rt(12, a, t, n | 2), l.elementType = Al, l.lanes = u, l;
      case vl:
        return l = rt(13, a, t, n), l.elementType = vl, l.lanes = u, l;
      case ul:
        return l = rt(19, a, t, n), l.elementType = ul, l.lanes = u, l;
      default:
        if (typeof l == "object" && l !== null) switch (l.$$typeof) {
          case fl:
            i = 10;
            break l;
          case Zl:
            i = 9;
            break l;
          case W:
            i = 11;
            break l;
          case F:
            i = 14;
            break l;
          case Nl:
            i = 16, e = null;
            break l;
        }
        i = 29, a = Error(s(130, l === null ? "null" : typeof l, "")), e = null;
    }
    return t = rt(i, a, t, n), t.elementType = l, t.type = e, t.lanes = u, t;
  }
  function Oa(l, t, a, e) {
    return l = rt(7, l, e, t), l.lanes = a, l;
  }
  function zi(l, t, a) {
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
  var ae = [], ee = 0, Vn = null, Qe = 0, St = [], _t = 0, aa = null, Ot = 1, Dt = "";
  function qt(l, t) {
    ae[ee++] = Qe, ae[ee++] = Vn, Vn = l, Qe = t;
  }
  function vs(l, t, a) {
    St[_t++] = Ot, St[_t++] = Dt, St[_t++] = aa, aa = l;
    var e = Ot;
    l = Dt;
    var n = 32 - ft(e) - 1;
    e &= ~(1 << n), a += 1;
    var u = 32 - ft(t) + n;
    if (30 < u) {
      var i = n - n % 5;
      u = (e & (1 << i) - 1).toString(32), e >>= i, n -= i, Ot = 1 << 32 - ft(t) + n | a << n | e, Dt = u + l;
    } else Ot = 1 << u | a << n | e, Dt = l;
  }
  function Ti(l) {
    l.return !== null && (qt(l, 1), vs(l, 1, 0));
  }
  function Mi(l) {
    for (; l === Vn; ) Vn = ae[--ee], ae[ee] = null, Qe = ae[--ee], ae[ee] = null;
    for (; l === aa; ) aa = St[--_t], St[_t] = null, Dt = St[--_t], St[_t] = null, Ot = St[--_t], St[_t] = null;
  }
  function ms(l, t) {
    St[_t++] = Ot, St[_t++] = Dt, St[_t++] = aa, Ot = t.id, Dt = t.overflow, aa = l;
  }
  var wl = null, Tl = null, sl = !1, ea = null, pt = !1, Ai = Error(s(519));
  function na(l) {
    throw Ze(bt(Error(s(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), l)), Ai;
  }
  function hs(l) {
    var t = l.stateNode, a = l.type, e = l.memoizedProps;
    switch (t[Jl] = l, t[Pl] = e, a) {
      case "dialog":
        nl("cancel", t), nl("close", t);
        break;
      case "iframe":
      case "object":
      case "embed":
        nl("load", t);
        break;
      case "video":
      case "audio":
        for (a = 0; a < dn.length; a++) nl(dn[a], t);
        break;
      case "source":
        nl("error", t);
        break;
      case "img":
      case "image":
      case "link":
        nl("error", t), nl("load", t);
        break;
      case "details":
        nl("toggle", t);
        break;
      case "input":
        nl("invalid", t), jf(t, e.value, e.defaultValue, e.checked, e.defaultChecked, e.type, e.name, !0);
        break;
      case "select":
        nl("invalid", t);
        break;
      case "textarea":
        nl("invalid", t), Df(t, e.value, e.defaultValue, e.children);
    }
    a = e.children, typeof a != "string" && typeof a != "number" && typeof a != "bigint" || t.textContent === "" + a || e.suppressHydrationWarning === !0 || Dr(t.textContent, a) ? (e.popover != null && (nl("beforetoggle", t), nl("toggle", t)), e.onScroll != null && nl("scroll", t), e.onScrollEnd != null && nl("scrollend", t), e.onClick != null && (t.onclick = Ct), t = !0) : t = !1, t || na(l, !0);
  }
  function ys(l) {
    for (wl = l.return; wl; ) switch (wl.tag) {
      case 5:
      case 31:
      case 13:
        pt = !1;
        return;
      case 27:
      case 3:
        pt = !0;
        return;
      default:
        wl = wl.return;
    }
  }
  function ne(l) {
    if (l !== wl) return !1;
    if (!sl) return ys(l), sl = !0, !1;
    var t = l.tag, a;
    if ((a = t !== 3 && t !== 27) && ((a = t === 5) && (a = l.type, a = !(a !== "form" && a !== "button") || Lc(l.type, l.memoizedProps)), a = !a), a && Tl && na(l), ys(l), t === 13) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(s(317));
      Tl = Gr(l);
    } else if (t === 31) {
      if (l = l.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(s(317));
      Tl = Gr(l);
    } else t === 27 ? (t = Tl, ya(l.type) ? (l = kc, kc = null, Tl = l) : Tl = t) : Tl = wl ? Tt(l.stateNode.nextSibling) : null;
    return !0;
  }
  function Da() {
    Tl = wl = null, sl = !1;
  }
  function Ni() {
    var l = ea;
    return l !== null && (nt === null ? nt = l : nt.push.apply(nt, l), ea = null), l;
  }
  function Ze(l) {
    ea === null ? ea = [l] : ea.push(l);
  }
  var ji = d(null), Ua = null, Gt = null;
  function ua(l, t, a) {
    C(ji, t._currentValue), t._currentValue = a;
  }
  function Xt(l) {
    l._currentValue = ji.current, A(ji);
  }
  function Oi(l, t, a) {
    for (; l !== null; ) {
      var e = l.alternate;
      if ((l.childLanes & t) !== t ? (l.childLanes |= t, e !== null && (e.childLanes |= t)) : e !== null && (e.childLanes & t) !== t && (e.childLanes |= t), l === a) break;
      l = l.return;
    }
  }
  function Di(l, t, a, e) {
    var n = l.child;
    for (n !== null && (n.return = l); n !== null; ) {
      var u = n.dependencies;
      if (u !== null) {
        var i = n.child;
        u = u.firstContext;
        l: for (; u !== null; ) {
          var c = u;
          u = n;
          for (var o = 0; o < t.length; o++) if (c.context === t[o]) {
            u.lanes |= a, c = u.alternate, c !== null && (c.lanes |= a), Oi(u.return, a, l), e || (i = null);
            break l;
          }
          u = c.next;
        }
      } else if (n.tag === 18) {
        if (i = n.return, i === null) throw Error(s(341));
        i.lanes |= a, u = i.alternate, u !== null && (u.lanes |= a), Oi(i, a, l), i = null;
      } else i = n.child;
      if (i !== null) i.return = n;
      else for (i = n; i !== null; ) {
        if (i === l) {
          i = null;
          break;
        }
        if (n = i.sibling, n !== null) {
          n.return = i.return, i = n;
          break;
        }
        i = i.return;
      }
      n = i;
    }
  }
  function ue(l, t, a, e) {
    l = null;
    for (var n = t, u = !1; n !== null; ) {
      if (!u) {
        if ((n.flags & 524288) !== 0) u = !0;
        else if ((n.flags & 262144) !== 0) break;
      }
      if (n.tag === 10) {
        var i = n.alternate;
        if (i === null) throw Error(s(387));
        if (i = i.memoizedProps, i !== null) {
          var c = n.type;
          st(n.pendingProps.value, i.value) || (l !== null ? l.push(c) : l = [c]);
        }
      } else if (n === hl.current) {
        if (i = n.alternate, i === null) throw Error(s(387));
        i.memoizedState.memoizedState !== n.memoizedState.memoizedState && (l !== null ? l.push(yn) : l = [yn]);
      }
      n = n.return;
    }
    l !== null && Di(t, l, a, e), t.flags |= 262144;
  }
  function Kn(l) {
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
  function Jn(l, t) {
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
  }, ho = m.unstable_scheduleCallback, yo = m.unstable_NormalPriority, ql = {
    $$typeof: fl,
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
      then: function(n) {
        a.push(n);
      }
    };
    return l.then(function() {
      e.status = "fulfilled", e.value = t;
      for (var n = 0; n < a.length; n++) (0, a[n])(t);
    }, function(n) {
      for (e.status = "rejected", e.reason = n, n = 0; n < a.length; n++) (0, a[n])(void 0);
    }), e;
  }
  var Ss = R.S;
  R.S = function(l, t) {
    P0 = it(), typeof t == "object" && t !== null && typeof t.then == "function" && go(l, t), Ss !== null && Ss(l, t);
  };
  var Ha = d(null);
  function Hi() {
    var l = Ha.current;
    return l !== null ? l : zl.pooledCache;
  }
  function wn(l, t) {
    t === null ? C(Ha, Ha.current) : C(Ha, t.pool);
  }
  function _s() {
    var l = Hi();
    return l === null ? null : {
      parent: ql._currentValue,
      pool: l
    };
  }
  var fe = Error(s(460)), Ri = Error(s(474)), kn = Error(s(542)), $n = { then: function() {
  } };
  function ps(l) {
    return l = l.status, l === "fulfilled" || l === "rejected";
  }
  function zs(l, t, a) {
    switch (a = l[a], a === void 0 ? l.push(t) : a !== t && (t.then(Ct, Ct), t = a), t.status) {
      case "fulfilled":
        return t.value;
      case "rejected":
        throw l = t.reason, Ts(l), l;
      default:
        if (typeof t.status == "string") t.then(Ct, Ct);
        else {
          if (l = zl, l !== null && 100 < l.shellSuspendCounter) throw Error(s(482));
          l = t, l.status = "pending", l.then(function(e) {
            if (t.status === "pending") {
              var n = t;
              n.status = "fulfilled", n.value = e;
            }
          }, function(e) {
            if (t.status === "pending") {
              var n = t;
              n.status = "rejected", n.reason = e;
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
    if (l === fe || l === kn) throw Error(s(483));
  }
  var se = null, Ke = 0;
  function Wn(l) {
    var t = Ke;
    return Ke += 1, se === null && (se = []), zs(se, l, t);
  }
  function Je(l, t) {
    t = t.props.ref, l.ref = t !== void 0 ? t : null;
  }
  function Fn(l, t) {
    throw t.$$typeof === k ? Error(s(525)) : (l = Object.prototype.toString.call(t), Error(s(31, l === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : l)));
  }
  function Ms(l) {
    function t(h, v) {
      if (l) {
        var y = h.deletions;
        y === null ? (h.deletions = [v], h.flags |= 16) : y.push(v);
      }
    }
    function a(h, v) {
      if (!l) return null;
      for (; v !== null; ) t(h, v), v = v.sibling;
      return null;
    }
    function e(h) {
      for (var v = /* @__PURE__ */ new Map(); h !== null; ) h.key !== null ? v.set(h.key, h) : v.set(h.index, h), h = h.sibling;
      return v;
    }
    function n(h, v) {
      return h = Yt(h, v), h.index = 0, h.sibling = null, h;
    }
    function u(h, v, y) {
      return h.index = y, l ? (y = h.alternate, y !== null ? (y = y.index, y < v ? (h.flags |= 67108866, v) : y) : (h.flags |= 67108866, v)) : (h.flags |= 1048576, v);
    }
    function i(h) {
      return l && h.alternate === null && (h.flags |= 67108866), h;
    }
    function c(h, v, y, N) {
      return v === null || v.tag !== 6 ? (v = zi(y, h.mode, N), v.return = h, v) : (v = n(v, y), v.return = h, v);
    }
    function o(h, v, y, N) {
      var V = y.type;
      return V === bl ? M(h, v, y.props.children, N, y.key) : v !== null && (v.elementType === V || typeof V == "object" && V !== null && V.$$typeof === Nl && Ra(V) === v.type) ? (v = n(v, y.props), Je(v, y), v.return = h, v) : (v = Ln(y.type, y.key, y.props, null, h.mode, N), Je(v, y), v.return = h, v);
    }
    function g(h, v, y, N) {
      return v === null || v.tag !== 4 || v.stateNode.containerInfo !== y.containerInfo || v.stateNode.implementation !== y.implementation ? (v = Ei(y, h.mode, N), v.return = h, v) : (v = n(v, y.children || []), v.return = h, v);
    }
    function M(h, v, y, N, V) {
      return v === null || v.tag !== 7 ? (v = Oa(y, h.mode, N, V), v.return = h, v) : (v = n(v, y), v.return = h, v);
    }
    function O(h, v, y) {
      if (typeof v == "string" && v !== "" || typeof v == "number" || typeof v == "bigint") return v = zi("" + v, h.mode, y), v.return = h, v;
      if (typeof v == "object" && v !== null) {
        switch (v.$$typeof) {
          case $:
            return y = Ln(v.type, v.key, v.props, null, h.mode, y), Je(y, v), y.return = h, y;
          case rl:
            return v = Ei(v, h.mode, y), v.return = h, v;
          case Nl:
            return v = Ra(v), O(h, v, y);
        }
        if (Y(v) || jl(v)) return v = Oa(v, h.mode, y, null), v.return = h, v;
        if (typeof v.then == "function") return O(h, Wn(v), y);
        if (v.$$typeof === fl) return O(h, Jn(h, v), y);
        Fn(h, v);
      }
      return null;
    }
    function b(h, v, y, N) {
      var V = v !== null ? v.key : null;
      if (typeof y == "string" && y !== "" || typeof y == "number" || typeof y == "bigint") return V !== null ? null : c(h, v, "" + y, N);
      if (typeof y == "object" && y !== null) {
        switch (y.$$typeof) {
          case $:
            return y.key === V ? o(h, v, y, N) : null;
          case rl:
            return y.key === V ? g(h, v, y, N) : null;
          case Nl:
            return y = Ra(y), b(h, v, y, N);
        }
        if (Y(y) || jl(y)) return V !== null ? null : M(h, v, y, N, null);
        if (typeof y.then == "function") return b(h, v, Wn(y), N);
        if (y.$$typeof === fl) return b(h, v, Jn(h, y), N);
        Fn(h, y);
      }
      return null;
    }
    function p(h, v, y, N, V) {
      if (typeof N == "string" && N !== "" || typeof N == "number" || typeof N == "bigint") return h = h.get(y) || null, c(v, h, "" + N, V);
      if (typeof N == "object" && N !== null) {
        switch (N.$$typeof) {
          case $:
            return h = h.get(N.key === null ? y : N.key) || null, o(v, h, N, V);
          case rl:
            return h = h.get(N.key === null ? y : N.key) || null, g(v, h, N, V);
          case Nl:
            return N = Ra(N), p(h, v, y, N, V);
        }
        if (Y(N) || jl(N)) return h = h.get(y) || null, M(v, h, N, V, null);
        if (typeof N.then == "function") return p(h, v, y, Wn(N), V);
        if (N.$$typeof === fl) return p(h, v, y, Jn(v, N), V);
        Fn(v, N);
      }
      return null;
    }
    function Q(h, v, y, N) {
      for (var V = null, dl = null, Z = v, P = v = 0, cl = null; Z !== null && P < y.length; P++) {
        Z.index > P ? (cl = Z, Z = null) : cl = Z.sibling;
        var ol = b(h, Z, y[P], N);
        if (ol === null) {
          Z === null && (Z = cl);
          break;
        }
        l && Z && ol.alternate === null && t(h, Z), v = u(ol, v, P), dl === null ? V = ol : dl.sibling = ol, dl = ol, Z = cl;
      }
      if (P === y.length) return a(h, Z), sl && qt(h, P), V;
      if (Z === null) {
        for (; P < y.length; P++) Z = O(h, y[P], N), Z !== null && (v = u(Z, v, P), dl === null ? V = Z : dl.sibling = Z, dl = Z);
        return sl && qt(h, P), V;
      }
      for (Z = e(Z); P < y.length; P++) cl = p(Z, h, P, y[P], N), cl !== null && (l && cl.alternate !== null && Z.delete(cl.key === null ? P : cl.key), v = u(cl, v, P), dl === null ? V = cl : dl.sibling = cl, dl = cl);
      return l && Z.forEach(function(pa) {
        return t(h, pa);
      }), sl && qt(h, P), V;
    }
    function J(h, v, y, N) {
      if (y == null) throw Error(s(151));
      for (var V = null, dl = null, Z = v, P = v = 0, cl = null, ol = y.next(); Z !== null && !ol.done; P++, ol = y.next()) {
        Z.index > P ? (cl = Z, Z = null) : cl = Z.sibling;
        var pa = b(h, Z, ol.value, N);
        if (pa === null) {
          Z === null && (Z = cl);
          break;
        }
        l && Z && pa.alternate === null && t(h, Z), v = u(pa, v, P), dl === null ? V = pa : dl.sibling = pa, dl = pa, Z = cl;
      }
      if (ol.done) return a(h, Z), sl && qt(h, P), V;
      if (Z === null) {
        for (; !ol.done; P++, ol = y.next()) ol = O(h, ol.value, N), ol !== null && (v = u(ol, v, P), dl === null ? V = ol : dl.sibling = ol, dl = ol);
        return sl && qt(h, P), V;
      }
      for (Z = e(Z); !ol.done; P++, ol = y.next()) ol = p(Z, h, P, ol.value, N), ol !== null && (l && ol.alternate !== null && Z.delete(ol.key === null ? P : ol.key), v = u(ol, v, P), dl === null ? V = ol : dl.sibling = ol, dl = ol);
      return l && Z.forEach(function(Hv) {
        return t(h, Hv);
      }), sl && qt(h, P), V;
    }
    function pl(h, v, y, N) {
      if (typeof y == "object" && y !== null && y.type === bl && y.key === null && (y = y.props.children), typeof y == "object" && y !== null) {
        switch (y.$$typeof) {
          case $:
            l: {
              for (var V = y.key; v !== null; ) {
                if (v.key === V) {
                  if (V = y.type, V === bl) {
                    if (v.tag === 7) {
                      a(h, v.sibling), N = n(v, y.props.children), N.return = h, h = N;
                      break l;
                    }
                  } else if (v.elementType === V || typeof V == "object" && V !== null && V.$$typeof === Nl && Ra(V) === v.type) {
                    a(h, v.sibling), N = n(v, y.props), Je(N, y), N.return = h, h = N;
                    break l;
                  }
                  a(h, v);
                  break;
                } else t(h, v);
                v = v.sibling;
              }
              y.type === bl ? (N = Oa(y.props.children, h.mode, N, y.key), N.return = h, h = N) : (N = Ln(y.type, y.key, y.props, null, h.mode, N), Je(N, y), N.return = h, h = N);
            }
            return i(h);
          case rl:
            l: {
              for (V = y.key; v !== null; ) {
                if (v.key === V) if (v.tag === 4 && v.stateNode.containerInfo === y.containerInfo && v.stateNode.implementation === y.implementation) {
                  a(h, v.sibling), N = n(v, y.children || []), N.return = h, h = N;
                  break l;
                } else {
                  a(h, v);
                  break;
                }
                else t(h, v);
                v = v.sibling;
              }
              N = Ei(y, h.mode, N), N.return = h, h = N;
            }
            return i(h);
          case Nl:
            return y = Ra(y), pl(h, v, y, N);
        }
        if (Y(y)) return Q(h, v, y, N);
        if (jl(y)) {
          if (V = jl(y), typeof V != "function") throw Error(s(150));
          return y = V.call(y), J(h, v, y, N);
        }
        if (typeof y.then == "function") return pl(h, v, Wn(y), N);
        if (y.$$typeof === fl) return pl(h, v, Jn(h, y), N);
        Fn(h, y);
      }
      return typeof y == "string" && y !== "" || typeof y == "number" || typeof y == "bigint" ? (y = "" + y, v !== null && v.tag === 6 ? (a(h, v.sibling), N = n(v, y), N.return = h, h = N) : (a(h, v), N = zi(y, h.mode, N), N.return = h, h = N), i(h)) : a(h, v);
    }
    return function(h, v, y, N) {
      try {
        Ke = 0;
        var V = pl(h, v, y, N);
        return se = null, V;
      } catch (Z) {
        if (Z === fe || Z === kn) throw Z;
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
    if (e = e.shared, (ml & 2) !== 0) {
      var n = e.pending;
      return n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t, t = Zn(l), ss(l, null, a), t;
    }
    return Qn(l, e, t, a), Zn(l);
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
      var n = null, u = null;
      if (a = a.firstBaseUpdate, a !== null) {
        do {
          var i = {
            lane: a.lane,
            tag: a.tag,
            payload: a.payload,
            callback: null,
            next: null
          };
          u === null ? n = u = i : u = u.next = i, a = a.next;
        } while (a !== null);
        u === null ? n = u = t : u = u.next = t;
      } else n = u = t;
      a = {
        baseState: e.baseState,
        firstBaseUpdate: n,
        lastBaseUpdate: u,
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
    var n = l.updateQueue;
    ia = !1;
    var u = n.firstBaseUpdate, i = n.lastBaseUpdate, c = n.shared.pending;
    if (c !== null) {
      n.shared.pending = null;
      var o = c, g = o.next;
      o.next = null, i === null ? u = g : i.next = g, i = o;
      var M = l.alternate;
      M !== null && (M = M.updateQueue, c = M.lastBaseUpdate, c !== i && (c === null ? M.firstBaseUpdate = g : c.next = g, M.lastBaseUpdate = o));
    }
    if (u !== null) {
      var O = n.baseState;
      i = 0, M = g = o = null, c = u;
      do {
        var b = c.lane & -536870913, p = b !== c.lane;
        if (p ? (il & b) === b : (e & b) === b) {
          b !== 0 && b === ie && (qi = !0), M !== null && (M = M.next = {
            lane: 0,
            tag: c.tag,
            payload: c.payload,
            callback: null,
            next: null
          });
          l: {
            var Q = l, J = c;
            b = t;
            var pl = a;
            switch (J.tag) {
              case 1:
                if (Q = J.payload, typeof Q == "function") {
                  O = Q.call(pl, O, b);
                  break l;
                }
                O = Q;
                break l;
              case 3:
                Q.flags = Q.flags & -65537 | 128;
              case 0:
                if (Q = J.payload, b = typeof Q == "function" ? Q.call(pl, O, b) : Q, b == null) break l;
                O = B({}, O, b);
                break l;
              case 2:
                ia = !0;
            }
          }
          b = c.callback, b !== null && (l.flags |= 64, p && (l.flags |= 8192), p = n.callbacks, p === null ? n.callbacks = [b] : p.push(b));
        } else p = {
          lane: b,
          tag: c.tag,
          payload: c.payload,
          callback: c.callback,
          next: null
        }, M === null ? (g = M = p, o = O) : M = M.next = p, i |= b;
        if (c = c.next, c === null) {
          if (c = n.shared.pending, c === null) break;
          p = c, c = p.next, p.next = null, n.lastBaseUpdate = p, n.shared.pending = null;
        }
      } while (!0);
      M === null && (o = O), n.baseState = o, n.firstBaseUpdate = g, n.lastBaseUpdate = M, u === null && (n.shared.lanes = 0), da |= i, l.lanes = i, l.memoizedState = O;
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
  var re = d(null), In = d(0);
  function Os(l, t) {
    l = $t, C(In, l), C(re, t), $t = l | t.baseLanes;
  }
  function Gi() {
    C(In, $t), C(re, re.current);
  }
  function Xi() {
    $t = In.current, A(re), A(In);
  }
  var dt = d(null), zt = null;
  function ca(l) {
    var t = l.alternate;
    C(Cl, Cl.current & 1), C(dt, l), zt === null && (t === null || re.current !== null || t.memoizedState !== null) && (zt = l);
  }
  function Qi(l) {
    C(Cl, Cl.current), C(dt, l), zt === null && (zt = l);
  }
  function Ds(l) {
    l.tag === 22 ? (C(Cl, Cl.current), C(dt, l), zt === null && (zt = l)) : fa(l);
  }
  function fa() {
    C(Cl, Cl.current), C(dt, dt.current);
  }
  function ot(l) {
    A(dt), zt === l && (zt = null), A(Cl);
  }
  var Cl = d(0);
  function Pn(l) {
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
  var Qt = 0, I = null, Sl = null, Gl = null, lu = !1, de = !1, Ga = !1, tu = 0, We = 0, oe = null, So = 0;
  function Ul() {
    throw Error(s(321));
  }
  function Zi(l, t) {
    if (t === null) return !1;
    for (var a = 0; a < t.length && a < l.length; a++) if (!st(l[a], t[a])) return !1;
    return !0;
  }
  function Li(l, t, a, e, n, u) {
    return Qt = u, I = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, R.H = l === null || l.memoizedState === null ? v0 : nc, Ga = !1, u = a(e, n), Ga = !1, de && (u = xs(t, a, e, n)), Us(l), u;
  }
  function Us(l) {
    R.H = Pe;
    var t = Sl !== null && Sl.next !== null;
    if (Qt = 0, Gl = Sl = I = null, lu = !1, We = 0, oe = null, t) throw Error(s(300));
    l === null || Xl || (l = l.dependencies, l !== null && Kn(l) && (Xl = !0));
  }
  function xs(l, t, a, e) {
    I = l;
    var n = 0;
    do {
      if (de && (oe = null), We = 0, de = !1, 25 <= n) throw Error(s(301));
      if (n += 1, Gl = Sl = null, l.updateQueue != null) {
        var u = l.updateQueue;
        u.lastEffect = null, u.events = null, u.stores = null, u.memoCache != null && (u.memoCache.index = 0);
      }
      R.H = m0, u = t(a, e);
    } while (de);
    return u;
  }
  function _o() {
    var l = R.H, t = l.useState()[0];
    return t = typeof t.then == "function" ? Fe(t) : t, l = l.useState()[0], (Sl !== null ? Sl.memoizedState : null) !== l && (I.flags |= 1024), t;
  }
  function Vi() {
    var l = tu !== 0;
    return tu = 0, l;
  }
  function Ki(l, t, a) {
    t.updateQueue = l.updateQueue, t.flags &= -2053, l.lanes &= ~a;
  }
  function Ji(l) {
    if (lu) {
      for (l = l.memoizedState; l !== null; ) {
        var t = l.queue;
        t !== null && (t.pending = null), l = l.next;
      }
      lu = !1;
    }
    Qt = 0, Gl = Sl = I = null, de = !1, We = tu = 0, oe = null;
  }
  function Il() {
    var l = {
      memoizedState: null,
      baseState: null,
      baseQueue: null,
      queue: null,
      next: null
    };
    return Gl === null ? I.memoizedState = Gl = l : Gl = Gl.next = l, Gl;
  }
  function Bl() {
    if (Sl === null) {
      var l = I.alternate;
      l = l !== null ? l.memoizedState : null;
    } else l = Sl.next;
    var t = Gl === null ? I.memoizedState : Gl.next;
    if (t !== null) Gl = t, Sl = l;
    else {
      if (l === null)
        throw I.alternate === null ? Error(s(467)) : Error(s(310));
      Sl = l, l = {
        memoizedState: Sl.memoizedState,
        baseState: Sl.baseState,
        baseQueue: Sl.baseQueue,
        queue: Sl.queue,
        next: null
      }, Gl === null ? I.memoizedState = Gl = l : Gl = Gl.next = l;
    }
    return Gl;
  }
  function au() {
    return {
      lastEffect: null,
      events: null,
      stores: null,
      memoCache: null
    };
  }
  function Fe(l) {
    var t = We;
    return We += 1, oe === null && (oe = []), l = zs(oe, l, t), t = I, (Gl === null ? t.memoizedState : Gl.next) === null && (t = t.alternate, R.H = t === null || t.memoizedState === null ? v0 : nc), l;
  }
  function eu(l) {
    if (l !== null && typeof l == "object") {
      if (typeof l.then == "function") return Fe(l);
      if (l.$$typeof === fl) return kl(l);
    }
    throw Error(s(438, String(l)));
  }
  function wi(l) {
    var t = null, a = I.updateQueue;
    if (a !== null && (t = a.memoCache), t == null) {
      var e = I.alternate;
      e !== null && (e = e.updateQueue, e !== null && (e = e.memoCache, e != null && (t = {
        data: e.data.map(function(n) {
          return n.slice();
        }),
        index: 0
      })));
    }
    if (t ??= {
      data: [],
      index: 0
    }, a === null && (a = au(), I.updateQueue = a), a.memoCache = t, a = t.data[t.index], a === void 0) for (a = t.data[t.index] = Array(l), e = 0; e < l; e++) a[e] = Dl;
    return t.index++, a;
  }
  function Zt(l, t) {
    return typeof t == "function" ? t(l) : t;
  }
  function nu(l) {
    return ki(Bl(), Sl, l);
  }
  function ki(l, t, a) {
    var e = l.queue;
    if (e === null) throw Error(s(311));
    e.lastRenderedReducer = a;
    var n = l.baseQueue, u = e.pending;
    if (u !== null) {
      if (n !== null) {
        var i = n.next;
        n.next = u.next, u.next = i;
      }
      t.baseQueue = n = u, e.pending = null;
    }
    if (u = l.baseState, n === null) l.memoizedState = u;
    else {
      t = n.next;
      var c = i = null, o = null, g = t, M = !1;
      do {
        var O = g.lane & -536870913;
        if (O !== g.lane ? (il & O) === O : (Qt & O) === O) {
          var b = g.revertLane;
          if (b === 0) o !== null && (o = o.next = {
            lane: 0,
            revertLane: 0,
            gesture: null,
            action: g.action,
            hasEagerState: g.hasEagerState,
            eagerState: g.eagerState,
            next: null
          }), O === ie && (M = !0);
          else if ((Qt & b) === b) {
            g = g.next, b === ie && (M = !0);
            continue;
          } else O = {
            lane: 0,
            revertLane: g.revertLane,
            gesture: null,
            action: g.action,
            hasEagerState: g.hasEagerState,
            eagerState: g.eagerState,
            next: null
          }, o === null ? (c = o = O, i = u) : o = o.next = O, I.lanes |= b, da |= b;
          O = g.action, Ga && a(u, O), u = g.hasEagerState ? g.eagerState : a(u, O);
        } else b = {
          lane: O,
          revertLane: g.revertLane,
          gesture: g.gesture,
          action: g.action,
          hasEagerState: g.hasEagerState,
          eagerState: g.eagerState,
          next: null
        }, o === null ? (c = o = b, i = u) : o = o.next = b, I.lanes |= O, da |= O;
        g = g.next;
      } while (g !== null && g !== t);
      if (o === null ? i = u : o.next = c, !st(u, l.memoizedState) && (Xl = !0, M && (a = ce, a !== null))) throw a;
      l.memoizedState = u, l.baseState = i, l.baseQueue = o, e.lastRenderedState = u;
    }
    return n === null && (e.lanes = 0), [l.memoizedState, e.dispatch];
  }
  function $i(l) {
    var t = Bl(), a = t.queue;
    if (a === null) throw Error(s(311));
    a.lastRenderedReducer = l;
    var e = a.dispatch, n = a.pending, u = t.memoizedState;
    if (n !== null) {
      a.pending = null;
      var i = n = n.next;
      do
        u = l(u, i.action), i = i.next;
      while (i !== n);
      st(u, t.memoizedState) || (Xl = !0), t.memoizedState = u, t.baseQueue === null && (t.baseState = u), a.lastRenderedState = u;
    }
    return [u, e];
  }
  function Hs(l, t, a) {
    var e = I, n = Bl(), u = sl;
    if (u) {
      if (a === void 0) throw Error(s(407));
      a = a();
    } else a = t();
    var i = !st((Sl || n).memoizedState, a);
    if (i && (n.memoizedState = a, Xl = !0), n = n.queue, Ii(Bs.bind(null, e, n, l), [l]), n.getSnapshot !== t || i || Gl !== null && Gl.memoizedState.tag & 1) {
      if (e.flags |= 2048, ve(9, { destroy: void 0 }, Cs.bind(null, e, n, a, t), null), zl === null) throw Error(s(349));
      u || (Qt & 127) !== 0 || Rs(e, t, a);
    }
    return a;
  }
  function Rs(l, t, a) {
    l.flags |= 16384, l = {
      getSnapshot: t,
      value: a
    }, t = I.updateQueue, t === null ? (t = au(), I.updateQueue = t, t.stores = [l]) : (a = t.stores, a === null ? t.stores = [l] : a.push(l));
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
    t !== null && ut(t, l, 2);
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
  function po(l, t, a, e, n) {
    if (cu(l)) throw Error(s(485));
    if (l = t.action, l !== null) {
      var u = {
        payload: n,
        action: l,
        next: null,
        isTransition: !0,
        status: "pending",
        value: null,
        reason: null,
        listeners: [],
        then: function(i) {
          u.listeners.push(i);
        }
      };
      R.T !== null ? a(!0) : u.isTransition = !1, e(u), a = t.pending, a === null ? (u.next = t.pending = u, Xs(t, u)) : (u.next = a.next, t.pending = a.next = u);
    }
  }
  function Xs(l, t) {
    var a = t.action, e = t.payload, n = l.state;
    if (t.isTransition) {
      var u = R.T, i = {};
      R.T = i;
      try {
        var c = a(n, e), o = R.S;
        o !== null && o(i, c), Qs(l, t, c);
      } catch (g) {
        Fi(l, t, g);
      } finally {
        u !== null && i.types !== null && (u.types = i.types), R.T = u;
      }
    } else try {
      u = a(n, e), Qs(l, t, u);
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
    if (sl) {
      var a = zl.formState;
      if (a !== null) {
        l: {
          var e = I;
          if (sl) {
            if (Tl) {
              t: {
                for (var n = Tl, u = pt; n.nodeType !== 8; ) {
                  if (!u) {
                    n = null;
                    break t;
                  }
                  if (n = Tt(n.nextSibling), n === null) {
                    n = null;
                    break t;
                  }
                }
                u = n.data, n = u === "F!" || u === "F" ? n : null;
              }
              if (n) {
                Tl = Tt(n.nextSibling), e = n.data === "F!";
                break l;
              }
            }
            na(e);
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
    }, a.queue = e, a = r0.bind(null, I, e), e.dispatch = a, e = Wi(!1), u = ec.bind(null, I, !1, e.queue), e = Il(), n = {
      state: t,
      dispatch: null,
      action: l,
      pending: null
    }, e.queue = n, a = po.bind(null, I, n, u, a), n.dispatch = a, e.memoizedState = l, [
      t,
      a,
      !1
    ];
  }
  function Js(l) {
    return ws(Bl(), Sl, l);
  }
  function ws(l, t, a) {
    if (t = ki(l, t, Vs)[0], l = nu(Zt)[0], typeof t == "object" && t !== null && typeof t.then == "function") try {
      var e = Fe(t);
    } catch (i) {
      throw i === fe ? kn : i;
    }
    else e = t;
    t = Bl();
    var n = t.queue, u = n.dispatch;
    return a !== t.memoizedState && (I.flags |= 2048, ve(9, { destroy: void 0 }, zo.bind(null, n, a), null)), [
      e,
      u,
      l
    ];
  }
  function zo(l, t) {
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
    }, t = I.updateQueue, t === null && (t = au(), I.updateQueue = t), a = t.lastEffect, a === null ? t.lastEffect = l.next = l : (e = a.next, a.next = l, l.next = e, t.lastEffect = l), l;
  }
  function $s() {
    return Bl().memoizedState;
  }
  function uu(l, t, a, e) {
    var n = Il();
    I.flags |= l, n.memoizedState = ve(1 | t, { destroy: void 0 }, a, e === void 0 ? null : e);
  }
  function iu(l, t, a, e) {
    var n = Bl();
    e = e === void 0 ? null : e;
    var u = n.memoizedState.inst;
    Sl !== null && e !== null && Zi(e, Sl.memoizedState.deps) ? n.memoizedState = ve(t, u, a, e) : (I.flags |= l, n.memoizedState = ve(1 | t, u, a, e));
  }
  function Ws(l, t) {
    uu(8390656, 8, l, t);
  }
  function Ii(l, t) {
    iu(2048, 8, l, t);
  }
  function Eo(l) {
    I.flags |= 4;
    var t = I.updateQueue;
    if (t === null) t = au(), I.updateQueue = t, t.events = [l];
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
      if ((ml & 2) !== 0) throw Error(s(440));
      return t.impl.apply(void 0, arguments);
    };
  }
  function Is(l, t) {
    return iu(4, 2, l, t);
  }
  function Ps(l, t) {
    return iu(4, 4, l, t);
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
    a = a != null ? a.concat([l]) : null, iu(4, 4, l0.bind(null, t, l), a);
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
    return a === void 0 || (Qt & 1073741824) !== 0 && (il & 261930) === 0 ? l.memoizedState = t : (l.memoizedState = a, l = tr(), I.lanes |= l, da |= l, a);
  }
  function n0(l, t, a, e) {
    return st(a, t) ? a : re.current !== null ? (l = lc(l, a, e), st(l, t) || (Xl = !0), l) : (Qt & 42) === 0 || (Qt & 1073741824) !== 0 && (il & 261930) === 0 ? (Xl = !0, l.memoizedState = a) : (l = tr(), I.lanes |= l, da |= l, t);
  }
  function u0(l, t, a, e, n) {
    var u = T.p;
    T.p = u !== 0 && 8 > u ? u : 8;
    var i = R.T, c = {};
    R.T = c, ec(l, !1, t, a);
    try {
      var o = n(), g = R.S;
      g !== null && g(c, o), o !== null && typeof o == "object" && typeof o.then == "function" ? Ie(l, t, bo(o, e), Et(l)) : Ie(l, t, e, Et(l));
    } catch (M) {
      Ie(l, t, {
        then: function() {
        },
        status: "rejected",
        reason: M
      }, Et());
    } finally {
      T.p = u, i !== null && c.types !== null && (i.types = c.types), R.T = i;
    }
  }
  function To() {
  }
  function tc(l, t, a, e) {
    if (l.tag !== 5) throw Error(s(476));
    var n = i0(l).queue;
    u0(l, n, t, q, a === null ? To : function() {
      return c0(l), a(e);
    });
  }
  function i0(l) {
    var t = l.memoizedState;
    if (t !== null) return t;
    t = {
      memoizedState: q,
      baseState: q,
      baseQueue: null,
      queue: {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: Zt,
        lastRenderedState: q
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
    return kl(yn);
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
          e !== null && (ut(e, t, a), we(e, t, a)), t = { cache: Ui() }, l.payload = t;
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
    }, cu(l) ? d0(t, a) : (a = _i(l, t, a, e), a !== null && (ut(a, l, e), o0(a, t, e)));
  }
  function r0(l, t, a) {
    Ie(l, t, a, Et());
  }
  function Ie(l, t, a, e) {
    var n = {
      lane: e,
      revertLane: 0,
      gesture: null,
      action: a,
      hasEagerState: !1,
      eagerState: null,
      next: null
    };
    if (cu(l)) d0(t, n);
    else {
      var u = l.alternate;
      if (l.lanes === 0 && (u === null || u.lanes === 0) && (u = t.lastRenderedReducer, u !== null)) try {
        var i = t.lastRenderedState, c = u(i, a);
        if (n.hasEagerState = !0, n.eagerState = c, st(c, i)) return Qn(l, t, n, 0), zl === null && Xn(), !1;
      } catch {
      }
      if (a = _i(l, t, n, e), a !== null) return ut(a, l, e), o0(a, t, e), !0;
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
    }, cu(l)) {
      if (t) throw Error(s(479));
    } else t = _i(l, a, e, 2), t !== null && ut(t, l, 2);
  }
  function cu(l) {
    var t = l.alternate;
    return l === I || t !== null && t === I;
  }
  function d0(l, t) {
    de = lu = !0;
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
    use: eu,
    useCallback: Ul,
    useContext: Ul,
    useEffect: Ul,
    useImperativeHandle: Ul,
    useLayoutEffect: Ul,
    useInsertionEffect: Ul,
    useMemo: Ul,
    useReducer: Ul,
    useRef: Ul,
    useState: Ul,
    useDebugValue: Ul,
    useDeferredValue: Ul,
    useTransition: Ul,
    useSyncExternalStore: Ul,
    useId: Ul,
    useHostTransitionStatus: Ul,
    useFormState: Ul,
    useActionState: Ul,
    useOptimistic: Ul,
    useMemoCache: Ul,
    useCacheRefresh: Ul
  };
  Pe.useEffectEvent = Ul;
  var v0 = {
    readContext: kl,
    use: eu,
    useCallback: function(l, t) {
      return Il().memoizedState = [l, t === void 0 ? null : t], l;
    },
    useContext: kl,
    useEffect: Ws,
    useImperativeHandle: function(l, t, a) {
      a = a != null ? a.concat([l]) : null, uu(4194308, 4, l0.bind(null, t, l), a);
    },
    useLayoutEffect: function(l, t) {
      return uu(4194308, 4, l, t);
    },
    useInsertionEffect: function(l, t) {
      uu(4, 2, l, t);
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
        var n = a(t);
        if (Ga) {
          Pt(!0);
          try {
            a(t);
          } finally {
            Pt(!1);
          }
        }
      } else n = t;
      return e.memoizedState = e.baseState = n, l = {
        pending: null,
        lanes: 0,
        dispatch: null,
        lastRenderedReducer: l,
        lastRenderedState: n
      }, e.queue = l, l = l.dispatch = Ao.bind(null, I, l), [e.memoizedState, l];
    },
    useRef: function(l) {
      var t = Il();
      return l = { current: l }, t.memoizedState = l;
    },
    useState: function(l) {
      l = Wi(l);
      var t = l.queue, a = r0.bind(null, I, t);
      return t.dispatch = a, [l.memoizedState, a];
    },
    useDebugValue: Pi,
    useDeferredValue: function(l, t) {
      return lc(Il(), l, t);
    },
    useTransition: function() {
      var l = Wi(!1);
      return l = u0.bind(null, I, l.queue, !0, !1), Il().memoizedState = l, [!1, l];
    },
    useSyncExternalStore: function(l, t, a) {
      var e = I, n = Il();
      if (sl) {
        if (a === void 0) throw Error(s(407));
        a = a();
      } else {
        if (a = t(), zl === null) throw Error(s(349));
        (il & 127) !== 0 || Rs(e, t, a);
      }
      n.memoizedState = a;
      var u = {
        value: a,
        getSnapshot: t
      };
      return n.queue = u, Ws(Bs.bind(null, e, u, l), [l]), e.flags |= 2048, ve(9, { destroy: void 0 }, Cs.bind(null, e, u, a, t), null), a;
    },
    useId: function() {
      var l = Il(), t = zl.identifierPrefix;
      if (sl) {
        var a = Dt, e = Ot;
        a = (e & ~(1 << 32 - ft(e) - 1)).toString(32) + a, t = "_" + t + "R_" + a, a = tu++, 0 < a && (t += "H" + a.toString(32)), t += "_";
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
      return t.queue = a, t = ec.bind(null, I, !0, a), a.dispatch = t, [l, t];
    },
    useMemoCache: wi,
    useCacheRefresh: function() {
      return Il().memoizedState = Mo.bind(null, I);
    },
    useEffectEvent: function(l) {
      var t = Il(), a = { impl: l };
      return t.memoizedState = a, function() {
        if ((ml & 2) !== 0) throw Error(s(440));
        return a.impl.apply(void 0, arguments);
      };
    }
  }, nc = {
    readContext: kl,
    use: eu,
    useCallback: a0,
    useContext: kl,
    useEffect: Ii,
    useImperativeHandle: t0,
    useInsertionEffect: Is,
    useLayoutEffect: Ps,
    useMemo: e0,
    useReducer: nu,
    useRef: $s,
    useState: function() {
      return nu(Zt);
    },
    useDebugValue: Pi,
    useDeferredValue: function(l, t) {
      return n0(Bl(), Sl.memoizedState, l, t);
    },
    useTransition: function() {
      var l = nu(Zt)[0], t = Bl().memoizedState;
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
  nc.useEffectEvent = Fs;
  var m0 = {
    readContext: kl,
    use: eu,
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
      return Sl === null ? lc(a, l, t) : n0(a, Sl.memoizedState, l, t);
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
  function uc(l, t, a, e) {
    t = l.memoizedState, a = a(e, t), a = a == null ? t : B({}, t, a), l.memoizedState = a, l.lanes === 0 && (l.updateQueue.baseState = a);
  }
  var ic = {
    enqueueSetState: function(l, t, a) {
      l = l._reactInternals;
      var e = Et(), n = Ya(e);
      n.payload = t, a != null && (n.callback = a), t = qa(l, n, e), t !== null && (ut(t, l, e), we(t, l, e));
    },
    enqueueReplaceState: function(l, t, a) {
      l = l._reactInternals;
      var e = Et(), n = Ya(e);
      n.tag = 1, n.payload = t, a != null && (n.callback = a), t = qa(l, n, e), t !== null && (ut(t, l, e), we(t, l, e));
    },
    enqueueForceUpdate: function(l, t) {
      l = l._reactInternals;
      var a = Et(), e = Ya(a);
      e.tag = 2, t != null && (e.callback = t), t = qa(l, e, a), t !== null && (ut(t, l, a), we(t, l, a));
    }
  };
  function h0(l, t, a, e, n, u, i) {
    return l = l.stateNode, typeof l.shouldComponentUpdate == "function" ? l.shouldComponentUpdate(e, u, i) : t.prototype && t.prototype.isPureReactComponent ? !Ge(a, e) || !Ge(n, u) : !0;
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
      for (var n in l) a[n] === void 0 && (a[n] = l[n]);
    }
    return a;
  }
  function No(l) {
    Gn(l);
  }
  function jo(l) {
    console.error(l);
  }
  function Oo(l) {
    Gn(l);
  }
  function fu(l, t) {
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
    } catch (n) {
      setTimeout(function() {
        throw n;
      });
    }
  }
  function cc(l, t, a) {
    return a = Ya(a), a.tag = 3, a.payload = { element: null }, a.callback = function() {
      fu(l, t);
    }, a;
  }
  function b0(l) {
    return l = Ya(l), l.tag = 3, l;
  }
  function S0(l, t, a, e) {
    var n = a.type.getDerivedStateFromError;
    if (typeof n == "function") {
      var u = e.value;
      l.payload = function() {
        return n(u);
      }, l.callback = function() {
        g0(t, a, e);
      };
    }
    var i = a.stateNode;
    i !== null && typeof i.componentDidCatch == "function" && (l.callback = function() {
      g0(t, a, e), typeof n != "function" && (oa === null ? oa = /* @__PURE__ */ new Set([this]) : oa.add(this));
      var c = e.stack;
      this.componentDidCatch(e.value, { componentStack: c !== null ? c : "" });
    });
  }
  function Do(l, t, a, e, n) {
    if (a.flags |= 32768, e !== null && typeof e == "object" && typeof e.then == "function") {
      if (t = a.alternate, t !== null && ue(t, a, n, !0), a = dt.current, a !== null) {
        switch (a.tag) {
          case 31:
          case 13:
            return zt === null ? _u() : a.alternate === null && xl === 0 && (xl = 3), a.flags &= -257, a.flags |= 65536, a.lanes = n, e === $n ? a.flags |= 16384 : (t = a.updateQueue, t === null ? a.updateQueue = /* @__PURE__ */ new Set([e]) : t.add(e), xc(l, e, n)), !1;
          case 22:
            return a.flags |= 65536, e === $n ? a.flags |= 16384 : (t = a.updateQueue, t === null ? (t = {
              transitions: null,
              markerInstances: null,
              retryQueue: /* @__PURE__ */ new Set([e])
            }, a.updateQueue = t) : (a = t.retryQueue, a === null ? t.retryQueue = /* @__PURE__ */ new Set([e]) : a.add(e)), xc(l, e, n)), !1;
        }
        throw Error(s(435, a.tag));
      }
      return xc(l, e, n), _u(), !1;
    }
    if (sl) return t = dt.current, t !== null ? ((t.flags & 65536) === 0 && (t.flags |= 256), t.flags |= 65536, t.lanes = n, e !== Ai && (l = Error(s(422), { cause: e }), Ze(bt(l, a)))) : (e !== Ai && (t = Error(s(423), { cause: e }), Ze(bt(t, a))), l = l.current.alternate, l.flags |= 65536, n &= -n, l.lanes |= n, e = bt(e, a), n = cc(l.stateNode, e, n), Yi(l, n), xl !== 4 && (xl = 2)), !1;
    var u = Error(s(520), { cause: e });
    if (u = bt(u, a), fn === null ? fn = [u] : fn.push(u), xl !== 4 && (xl = 2), t === null) return !0;
    e = bt(e, a), a = t;
    do {
      switch (a.tag) {
        case 3:
          return a.flags |= 65536, l = n & -n, a.lanes |= l, l = cc(a.stateNode, e, l), Yi(a, l), !1;
        case 1:
          if (t = a.type, u = a.stateNode, (a.flags & 128) === 0 && (typeof t.getDerivedStateFromError == "function" || u !== null && typeof u.componentDidCatch == "function" && (oa === null || !oa.has(u)))) return a.flags |= 65536, n &= -n, a.lanes |= n, n = b0(n), S0(n, l, a, e), Yi(a, n), !1;
      }
      a = a.return;
    } while (a !== null);
    return !1;
  }
  var fc = Error(s(461)), Xl = !1;
  function $l(l, t, a, e) {
    t.child = l === null ? As(t, null, a, e) : Ba(t, l.child, a, e);
  }
  function _0(l, t, a, e, n) {
    a = a.render;
    var u = t.ref;
    if ("ref" in e) {
      var i = {};
      for (var c in e) c !== "ref" && (i[c] = e[c]);
    } else i = e;
    return xa(t), e = Li(l, t, a, i, u, n), c = Vi(), l !== null && !Xl ? (Ki(l, t, n), Lt(l, t, n)) : (sl && c && Ti(t), t.flags |= 1, $l(l, t, e, n), t.child);
  }
  function p0(l, t, a, e, n) {
    if (l === null) {
      var u = a.type;
      return typeof u == "function" && !pi(u) && u.defaultProps === void 0 && a.compare === null ? (t.tag = 15, t.type = u, z0(l, t, u, e, n)) : (l = Ln(a.type, null, e, t, t.mode, n), l.ref = t.ref, l.return = t, t.child = l);
    }
    if (u = l.child, !yc(l, n)) {
      var i = u.memoizedProps;
      if (a = a.compare, a = a !== null ? a : Ge, a(i, e) && l.ref === t.ref) return Lt(l, t, n);
    }
    return t.flags |= 1, l = Yt(u, e), l.ref = t.ref, l.return = t, t.child = l;
  }
  function z0(l, t, a, e, n) {
    if (l !== null) {
      var u = l.memoizedProps;
      if (Ge(u, e) && l.ref === t.ref) if (Xl = !1, t.pendingProps = e = u, yc(l, n)) (l.flags & 131072) !== 0 && (Xl = !0);
      else return t.lanes = l.lanes, Lt(l, t, n);
    }
    return sc(l, t, a, e, n);
  }
  function E0(l, t, a, e) {
    var n = e.children, u = l !== null ? l.memoizedState : null;
    if (l === null && t.stateNode === null && (t.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), e.mode === "hidden") {
      if ((t.flags & 128) !== 0) {
        if (u = u !== null ? u.baseLanes | a : a, l !== null) {
          for (e = t.child = l.child, n = 0; e !== null; ) n = n | e.lanes | e.childLanes, e = e.sibling;
          e = n & ~u;
        } else e = 0, t.child = null;
        return T0(l, t, u, a, e);
      }
      if ((a & 536870912) !== 0) t.memoizedState = {
        baseLanes: 0,
        cachePool: null
      }, l !== null && wn(t, u !== null ? u.cachePool : null), u !== null ? Os(t, u) : Gi(), Ds(t);
      else return e = t.lanes = 536870912, T0(l, t, u !== null ? u.baseLanes | a : a, a, e);
    } else u !== null ? (wn(t, u.cachePool), Os(t, u), fa(t), t.memoizedState = null) : (l !== null && wn(t, null), Gi(), fa(t));
    return $l(l, t, n, a), t.child;
  }
  function ln(l, t) {
    return l !== null && l.tag === 22 || t.stateNode !== null || (t.stateNode = {
      _visibility: 1,
      _pendingMarkers: null,
      _retryCache: null,
      _transitions: null
    }), t.sibling;
  }
  function T0(l, t, a, e, n) {
    var u = Hi();
    return u = u === null ? null : {
      parent: ql._currentValue,
      pool: u
    }, t.memoizedState = {
      baseLanes: a,
      cachePool: u
    }, l !== null && wn(t, null), Gi(), Ds(t), l !== null && ue(l, t, e, !0), t.childLanes = n, null;
  }
  function su(l, t) {
    return t = du({
      mode: t.mode,
      children: t.children
    }, l.mode), t.ref = l.ref, l.child = t, t.return = l, t;
  }
  function M0(l, t, a) {
    return Ba(t, l.child, null, a), l = su(t, t.pendingProps), l.flags |= 2, ot(t), t.memoizedState = null, l;
  }
  function Uo(l, t, a) {
    var e = t.pendingProps, n = (t.flags & 128) !== 0;
    if (t.flags &= -129, l === null) {
      if (sl) {
        if (e.mode === "hidden") return l = su(t, e), t.lanes = 536870912, ln(null, l);
        if (Qi(t), (l = Tl) ? (l = qr(l, pt), l = l !== null && l.data === "&" ? l : null, l !== null && (t.memoizedState = {
          dehydrated: l,
          treeContext: aa !== null ? {
            id: Ot,
            overflow: Dt
          } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, a = ds(l), a.return = t, t.child = a, wl = t, Tl = null)) : l = null, l === null) throw na(t);
        return t.lanes = 536870912, null;
      }
      return su(t, e);
    }
    var u = l.memoizedState;
    if (u !== null) {
      var i = u.dehydrated;
      if (Qi(t), n) if (t.flags & 256) t.flags &= -257, t = M0(l, t, a);
      else if (t.memoizedState !== null) t.child = l.child, t.flags |= 128, t = null;
      else throw Error(s(558));
      else if (Xl || ue(l, t, a, !1), n = (a & l.childLanes) !== 0, Xl || n) {
        if (e = zl, e !== null && (i = gf(e, a), i !== 0 && i !== u.retryLane)) throw u.retryLane = i, ja(l, i), ut(e, l, i), fc;
        _u(), t = M0(l, t, a);
      } else l = u.treeContext, Tl = Tt(i.nextSibling), wl = t, sl = !0, ea = null, pt = !1, l !== null && ms(t, l), t = su(t, e), t.flags |= 4096;
      return t;
    }
    return l = Yt(l.child, {
      mode: e.mode,
      children: e.children
    }), l.ref = t.ref, t.child = l, l.return = t, l;
  }
  function ru(l, t) {
    var a = t.ref;
    if (a === null) l !== null && l.ref !== null && (t.flags |= 4194816);
    else {
      if (typeof a != "function" && typeof a != "object") throw Error(s(284));
      (l === null || l.ref !== a) && (t.flags |= 4194816);
    }
  }
  function sc(l, t, a, e, n) {
    return xa(t), a = Li(l, t, a, e, void 0, n), e = Vi(), l !== null && !Xl ? (Ki(l, t, n), Lt(l, t, n)) : (sl && e && Ti(t), t.flags |= 1, $l(l, t, a, n), t.child);
  }
  function A0(l, t, a, e, n, u) {
    return xa(t), t.updateQueue = null, a = xs(t, e, a, n), Us(l), e = Vi(), l !== null && !Xl ? (Ki(l, t, u), Lt(l, t, u)) : (sl && e && Ti(t), t.flags |= 1, $l(l, t, a, u), t.child);
  }
  function N0(l, t, a, e, n) {
    if (xa(t), t.stateNode === null) {
      var u = te, i = a.contextType;
      typeof i == "object" && i !== null && (u = kl(i)), u = new a(e, u), t.memoizedState = u.state !== null && u.state !== void 0 ? u.state : null, u.updater = ic, t.stateNode = u, u._reactInternals = t, u = t.stateNode, u.props = e, u.state = t.memoizedState, u.refs = {}, Ci(t), i = a.contextType, u.context = typeof i == "object" && i !== null ? kl(i) : te, u.state = t.memoizedState, i = a.getDerivedStateFromProps, typeof i == "function" && (uc(t, a, i, e), u.state = t.memoizedState), typeof a.getDerivedStateFromProps == "function" || typeof u.getSnapshotBeforeUpdate == "function" || typeof u.UNSAFE_componentWillMount != "function" && typeof u.componentWillMount != "function" || (i = u.state, typeof u.componentWillMount == "function" && u.componentWillMount(), typeof u.UNSAFE_componentWillMount == "function" && u.UNSAFE_componentWillMount(), i !== u.state && ic.enqueueReplaceState(u, u.state, null), $e(t, e, u, n), ke(), u.state = t.memoizedState), typeof u.componentDidMount == "function" && (t.flags |= 4194308), e = !0;
    } else if (l === null) {
      u = t.stateNode;
      var c = t.memoizedProps, o = Xa(a, c);
      u.props = o;
      var g = u.context, M = a.contextType;
      i = te, typeof M == "object" && M !== null && (i = kl(M));
      var O = a.getDerivedStateFromProps;
      M = typeof O == "function" || typeof u.getSnapshotBeforeUpdate == "function", c = t.pendingProps !== c, M || typeof u.UNSAFE_componentWillReceiveProps != "function" && typeof u.componentWillReceiveProps != "function" || (c || g !== i) && y0(t, u, e, i), ia = !1;
      var b = t.memoizedState;
      u.state = b, $e(t, e, u, n), ke(), g = t.memoizedState, c || b !== g || ia ? (typeof O == "function" && (uc(t, a, O, e), g = t.memoizedState), (o = ia || h0(t, a, o, e, b, g, i)) ? (M || typeof u.UNSAFE_componentWillMount != "function" && typeof u.componentWillMount != "function" || (typeof u.componentWillMount == "function" && u.componentWillMount(), typeof u.UNSAFE_componentWillMount == "function" && u.UNSAFE_componentWillMount()), typeof u.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof u.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = e, t.memoizedState = g), u.props = e, u.state = g, u.context = i, e = o) : (typeof u.componentDidMount == "function" && (t.flags |= 4194308), e = !1);
    } else {
      u = t.stateNode, Bi(l, t), i = t.memoizedProps, M = Xa(a, i), u.props = M, O = t.pendingProps, b = u.context, g = a.contextType, o = te, typeof g == "object" && g !== null && (o = kl(g)), c = a.getDerivedStateFromProps, (g = typeof c == "function" || typeof u.getSnapshotBeforeUpdate == "function") || typeof u.UNSAFE_componentWillReceiveProps != "function" && typeof u.componentWillReceiveProps != "function" || (i !== O || b !== o) && y0(t, u, e, o), ia = !1, b = t.memoizedState, u.state = b, $e(t, e, u, n), ke();
      var p = t.memoizedState;
      i !== O || b !== p || ia || l !== null && l.dependencies !== null && Kn(l.dependencies) ? (typeof c == "function" && (uc(t, a, c, e), p = t.memoizedState), (M = ia || h0(t, a, M, e, b, p, o) || l !== null && l.dependencies !== null && Kn(l.dependencies)) ? (g || typeof u.UNSAFE_componentWillUpdate != "function" && typeof u.componentWillUpdate != "function" || (typeof u.componentWillUpdate == "function" && u.componentWillUpdate(e, p, o), typeof u.UNSAFE_componentWillUpdate == "function" && u.UNSAFE_componentWillUpdate(e, p, o)), typeof u.componentDidUpdate == "function" && (t.flags |= 4), typeof u.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof u.componentDidUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 4), typeof u.getSnapshotBeforeUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 1024), t.memoizedProps = e, t.memoizedState = p), u.props = e, u.state = p, u.context = o, e = M) : (typeof u.componentDidUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 4), typeof u.getSnapshotBeforeUpdate != "function" || i === l.memoizedProps && b === l.memoizedState || (t.flags |= 1024), e = !1);
    }
    return u = e, ru(l, t), e = (t.flags & 128) !== 0, u || e ? (u = t.stateNode, a = e && typeof a.getDerivedStateFromError != "function" ? null : u.render(), t.flags |= 1, l !== null && e ? (t.child = Ba(t, l.child, null, n), t.child = Ba(t, null, a, n)) : $l(l, t, a, n), t.memoizedState = u.state, l = t.child) : l = Lt(l, t, n), l;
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
    var e = t.pendingProps, n = !1, u = (t.flags & 128) !== 0, i;
    if ((i = u) || (i = l !== null && l.memoizedState === null ? !1 : (Cl.current & 2) !== 0), i && (n = !0, t.flags &= -129), i = (t.flags & 32) !== 0, t.flags &= -33, l === null) {
      if (sl) {
        if (n ? ca(t) : fa(t), (l = Tl) ? (l = qr(l, pt), l = l !== null && l.data !== "&" ? l : null, l !== null && (t.memoizedState = {
          dehydrated: l,
          treeContext: aa !== null ? {
            id: Ot,
            overflow: Dt
          } : null,
          retryLane: 536870912,
          hydrationErrors: null
        }, a = ds(l), a.return = t, t.child = a, wl = t, Tl = null)) : l = null, l === null) throw na(t);
        return wc(l) ? t.lanes = 32 : t.lanes = 536870912, null;
      }
      var c = e.children;
      return e = e.fallback, n ? (fa(t), n = t.mode, c = du({
        mode: "hidden",
        children: c
      }, n), e = Oa(e, n, a, null), c.return = t, e.return = t, c.sibling = e, t.child = c, e = t.child, e.memoizedState = dc(a), e.childLanes = oc(l, i, a), t.memoizedState = rc, ln(null, e)) : (ca(t), vc(t, c));
    }
    var o = l.memoizedState;
    if (o !== null && (c = o.dehydrated, c !== null)) {
      if (u) t.flags & 256 ? (ca(t), t.flags &= -257, t = mc(l, t, a)) : t.memoizedState !== null ? (fa(t), t.child = l.child, t.flags |= 128, t = null) : (fa(t), c = e.fallback, n = t.mode, e = du({
        mode: "visible",
        children: e.children
      }, n), c = Oa(c, n, a, null), c.flags |= 2, e.return = t, c.return = t, e.sibling = c, t.child = e, Ba(t, l.child, null, a), e = t.child, e.memoizedState = dc(a), e.childLanes = oc(l, i, a), t.memoizedState = rc, t = ln(null, e));
      else if (ca(t), wc(c)) {
        if (i = c.nextSibling && c.nextSibling.dataset, i) var g = i.dgst;
        i = g, e = Error(s(419)), e.stack = "", e.digest = i, Ze({
          value: e,
          source: null,
          stack: null
        }), t = mc(l, t, a);
      } else if (Xl || ue(l, t, a, !1), i = (a & l.childLanes) !== 0, Xl || i) {
        if (i = zl, i !== null && (e = gf(i, a), e !== 0 && e !== o.retryLane)) throw o.retryLane = e, ja(l, e), ut(i, l, e), fc;
        Jc(c) || _u(), t = mc(l, t, a);
      } else Jc(c) ? (t.flags |= 192, t.child = l.child, t = null) : (l = o.treeContext, Tl = Tt(c.nextSibling), wl = t, sl = !0, ea = null, pt = !1, l !== null && ms(t, l), t = vc(t, e.children), t.flags |= 4096);
      return t;
    }
    return n ? (fa(t), c = e.fallback, n = t.mode, o = l.child, g = o.sibling, e = Yt(o, {
      mode: "hidden",
      children: e.children
    }), e.subtreeFlags = o.subtreeFlags & 65011712, g !== null ? c = Yt(g, c) : (c = Oa(c, n, a, null), c.flags |= 2), c.return = t, e.return = t, e.sibling = c, t.child = e, ln(null, e), e = t.child, c = l.child.memoizedState, c === null ? c = dc(a) : (n = c.cachePool, n !== null ? (o = ql._currentValue, n = n.parent !== o ? {
      parent: o,
      pool: o
    } : n) : n = _s(), c = {
      baseLanes: c.baseLanes | a,
      cachePool: n
    }), e.memoizedState = c, e.childLanes = oc(l, i, a), t.memoizedState = rc, ln(l.child, e)) : (ca(t), a = l.child, l = a.sibling, a = Yt(a, {
      mode: "visible",
      children: e.children
    }), a.return = t, a.sibling = null, l !== null && (i = t.deletions, i === null ? (t.deletions = [l], t.flags |= 16) : i.push(l)), t.child = a, t.memoizedState = null, a);
  }
  function vc(l, t) {
    return t = du({
      mode: "visible",
      children: t
    }, l.mode), t.return = l, l.child = t;
  }
  function du(l, t) {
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
  function hc(l, t, a, e, n, u) {
    var i = l.memoizedState;
    i === null ? l.memoizedState = {
      isBackwards: t,
      rendering: null,
      renderingStartTime: 0,
      last: e,
      tail: a,
      tailMode: n,
      treeForkCount: u
    } : (i.isBackwards = t, i.rendering = null, i.renderingStartTime = 0, i.last = e, i.tail = a, i.tailMode = n, i.treeForkCount = u);
  }
  function U0(l, t, a) {
    var e = t.pendingProps, n = e.revealOrder, u = e.tail;
    e = e.children;
    var i = Cl.current, c = (i & 2) !== 0;
    if (c ? (i = i & 1 | 2, t.flags |= 128) : i &= 1, C(Cl, i), $l(l, t, e, a), e = sl ? Qe : 0, !c && l !== null && (l.flags & 128) !== 0) l: for (l = t.child; l !== null; ) {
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
    switch (n) {
      case "forwards":
        for (a = t.child, n = null; a !== null; ) l = a.alternate, l !== null && Pn(l) === null && (n = a), a = a.sibling;
        a = n, a === null ? (n = t.child, t.child = null) : (n = a.sibling, a.sibling = null), hc(t, !1, n, a, u, e);
        break;
      case "backwards":
      case "unstable_legacy-backwards":
        for (a = null, n = t.child, t.child = null; n !== null; ) {
          if (l = n.alternate, l !== null && Pn(l) === null) {
            t.child = n;
            break;
          }
          l = n.sibling, n.sibling = a, a = n, n = l;
        }
        hc(t, !0, a, null, u, e);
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
      if (ue(l, t, a, !1), (a & t.childLanes) === 0) return null;
    } else return null;
    if (l !== null && t.child !== l.child) throw Error(s(153));
    if (t.child !== null) {
      for (l = t.child, a = Yt(l, l.pendingProps), t.child = a, a.return = t; l.sibling !== null; ) l = l.sibling, a = a.sibling = Yt(l, l.pendingProps), a.return = t;
      a.sibling = null;
    }
    return t.child;
  }
  function yc(l, t) {
    return (l.lanes & t) !== 0 ? !0 : (l = l.dependencies, !!(l !== null && Kn(l)));
  }
  function xo(l, t, a) {
    switch (t.tag) {
      case 3:
        Fl(t, t.stateNode.containerInfo), ua(t, ql, l.memoizedState.cache), Da();
        break;
      case 27:
      case 5:
        Ae(t);
        break;
      case 4:
        Fl(t, t.stateNode.containerInfo);
        break;
      case 10:
        ua(t, t.type, t.memoizedProps.value);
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
        var n = (l.flags & 128) !== 0;
        if (e = (a & t.childLanes) !== 0, e || (ue(l, t, a, !1), e = (a & t.childLanes) !== 0), n) {
          if (e) return U0(l, t, a);
          t.flags |= 128;
        }
        if (n = t.memoizedState, n !== null && (n.rendering = null, n.tail = null, n.lastEffect = null), C(Cl, Cl.current), e) break;
        return null;
      case 22:
        return t.lanes = 0, E0(l, t, a, t.pendingProps);
      case 24:
        ua(t, ql, l.memoizedState.cache);
    }
    return Lt(l, t, a);
  }
  function x0(l, t, a) {
    if (l !== null) if (l.memoizedProps !== t.pendingProps) Xl = !0;
    else {
      if (!yc(l, a) && (t.flags & 128) === 0) return Xl = !1, xo(l, t, a);
      Xl = (l.flags & 131072) !== 0;
    }
    else Xl = !1, sl && (t.flags & 1048576) !== 0 && vs(t, Qe, t.index);
    switch (t.lanes = 0, t.tag) {
      case 16:
        l: {
          var e = t.pendingProps;
          if (l = Ra(t.elementType), t.type = l, typeof l == "function") pi(l) ? (e = Xa(l, e), t.tag = 1, t = N0(null, t, l, e, a)) : (t.tag = 0, t = sc(null, t, l, e, a));
          else {
            if (l != null) {
              var n = l.$$typeof;
              if (n === W) {
                t.tag = 11, t = _0(null, t, l, e, a);
                break l;
              } else if (n === F) {
                t.tag = 14, t = p0(null, t, l, e, a);
                break l;
              }
            }
            throw t = El(l) || l, Error(s(306, t, ""));
          }
        }
        return t;
      case 0:
        return sc(l, t, t.type, t.pendingProps, a);
      case 1:
        return e = t.type, n = Xa(e, t.pendingProps), N0(l, t, e, n, a);
      case 3:
        l: {
          if (Fl(t, t.stateNode.containerInfo), l === null) throw Error(s(387));
          e = t.pendingProps;
          var u = t.memoizedState;
          n = u.element, Bi(l, t), $e(t, e, null, a);
          var i = t.memoizedState;
          if (e = i.cache, ua(t, ql, e), e !== u.cache && Di(t, [ql], a, !0), ke(), e = i.element, u.isDehydrated) if (u = {
            element: e,
            isDehydrated: !1,
            cache: i.cache
          }, t.updateQueue.baseState = u, t.memoizedState = u, t.flags & 256) {
            t = j0(l, t, e, a);
            break l;
          } else if (e !== n) {
            n = bt(Error(s(424)), t), Ze(n), t = j0(l, t, e, a);
            break l;
          } else {
            switch (l = t.stateNode.containerInfo, l.nodeType) {
              case 9:
                l = l.body;
                break;
              default:
                l = l.nodeName === "HTML" ? l.ownerDocument.body : l;
            }
            for (Tl = Tt(l.firstChild), wl = t, sl = !0, ea = null, pt = !0, a = As(t, null, e, a), t.child = a; a; ) a.flags = a.flags & -3 | 4096, a = a.sibling;
          }
          else {
            if (Da(), e === n) {
              t = Lt(l, t, a);
              break l;
            }
            $l(l, t, e, a);
          }
          t = t.child;
        }
        return t;
      case 26:
        return ru(l, t), l === null ? (a = Vr(t.type, null, t.pendingProps, null)) ? t.memoizedState = a : sl || (a = t.type, l = t.pendingProps, e = Nu(al.current).createElement(a), e[Jl] = t, e[Pl] = l, Wl(e, a, l), Vl(e), t.stateNode = e) : t.memoizedState = Vr(t.type, l.memoizedProps, t.pendingProps, l.memoizedState), null;
      case 27:
        return Ae(t), l === null && sl && (e = t.stateNode = Qr(t.type, t.pendingProps, al.current), wl = t, pt = !0, n = Tl, ya(t.type) ? (kc = n, Tl = Tt(e.firstChild)) : Tl = n), $l(l, t, t.pendingProps.children, a), ru(l, t), l === null && (t.flags |= 4194304), t.child;
      case 5:
        return l === null && sl && ((n = e = Tl) && (e = iv(e, t.type, t.pendingProps, pt), e !== null ? (t.stateNode = e, wl = t, Tl = Tt(e.firstChild), pt = !1, n = !0) : n = !1), n || na(t)), Ae(t), n = t.type, u = t.pendingProps, i = l !== null ? l.memoizedProps : null, e = u.children, Lc(n, u) ? e = null : i !== null && Lc(n, i) && (t.flags |= 32), t.memoizedState !== null && (n = Li(l, t, _o, null, null, a), yn._currentValue = n), ru(l, t), $l(l, t, e, a), t.child;
      case 6:
        return l === null && sl && ((l = a = Tl) && (a = cv(a, t.pendingProps, pt), a !== null ? (t.stateNode = a, wl = t, Tl = null, l = !0) : l = !1), l || na(t)), null;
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
        return e = t.pendingProps, ua(t, t.type, e.value), $l(l, t, e.children, a), t.child;
      case 9:
        return n = t.type._context, e = t.pendingProps.children, xa(t), n = kl(n), e = e(n), t.flags |= 1, $l(l, t, e, a), t.child;
      case 14:
        return p0(l, t, t.type, t.pendingProps, a);
      case 15:
        return z0(l, t, t.type, t.pendingProps, a);
      case 19:
        return U0(l, t, a);
      case 31:
        return Uo(l, t, a);
      case 22:
        return E0(l, t, a, t.pendingProps);
      case 24:
        return xa(t), e = kl(ql), l === null ? (n = Hi(), n === null && (n = zl, u = Ui(), n.pooledCache = u, u.refCount++, u !== null && (n.pooledCacheLanes |= a), n = u), t.memoizedState = {
          parent: e,
          cache: n
        }, Ci(t), ua(t, ql, n)) : ((l.lanes & a) !== 0 && (Bi(l, t), $e(t, null, null, a), ke()), n = l.memoizedState, u = t.memoizedState, n.parent !== e ? (n = {
          parent: e,
          cache: e
        }, t.memoizedState = n, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = n), ua(t, ql, e)) : (e = u.cache, ua(t, ql, e), e !== n.cache && Di(t, [ql], a, !0))), $l(l, t, t.pendingProps.children, a), t.child;
      case 29:
        throw t.pendingProps;
    }
    throw Error(s(156, t.tag));
  }
  function Vt(l) {
    l.flags |= 4;
  }
  function gc(l, t, a, e, n) {
    if ((t = (l.mode & 32) !== 0) && (t = !1), t) {
      if (l.flags |= 16777216, (n & 335544128) === n) if (l.stateNode.complete) l.flags |= 8192;
      else if (ur()) l.flags |= 8192;
      else throw Ca = $n, Ri;
    } else l.flags &= -16777217;
  }
  function H0(l, t) {
    if (t.type !== "stylesheet" || (t.state.loading & 4) !== 0) l.flags &= -16777217;
    else if (l.flags |= 16777216, !$r(t)) if (ur()) l.flags |= 8192;
    else throw Ca = $n, Ri;
  }
  function ou(l, t) {
    t !== null && (l.flags |= 4), l.flags & 16384 && (t = l.tag !== 22 ? mf() : 536870912, l.lanes |= t, ge |= t);
  }
  function tn(l, t) {
    if (!sl) switch (l.tailMode) {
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
  function Ml(l) {
    var t = l.alternate !== null && l.alternate.child === l.child, a = 0, e = 0;
    if (t) for (var n = l.child; n !== null; ) a |= n.lanes | n.childLanes, e |= n.subtreeFlags & 65011712, e |= n.flags & 65011712, n.return = l, n = n.sibling;
    else for (n = l.child; n !== null; ) a |= n.lanes | n.childLanes, e |= n.subtreeFlags, e |= n.flags, n.return = l, n = n.sibling;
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
        return Ml(t), null;
      case 1:
        return Ml(t), null;
      case 3:
        return a = t.stateNode, e = null, l !== null && (e = l.memoizedState.cache), t.memoizedState.cache !== e && (t.flags |= 2048), Xt(ql), Rl(), a.pendingContext && (a.context = a.pendingContext, a.pendingContext = null), (l === null || l.child === null) && (ne(t) ? Vt(t) : l === null || l.memoizedState.isDehydrated && (t.flags & 256) === 0 || (t.flags |= 1024, Ni())), Ml(t), null;
      case 26:
        var n = t.type, u = t.memoizedState;
        return l === null ? (Vt(t), u !== null ? (Ml(t), H0(t, u)) : (Ml(t), gc(t, n, null, e, a))) : u ? u !== l.memoizedState ? (Vt(t), Ml(t), H0(t, u)) : (Ml(t), t.flags &= -16777217) : (l = l.memoizedProps, l !== e && Vt(t), Ml(t), gc(t, n, l, e, a)), null;
      case 27:
        if (zn(t), a = al.current, n = t.type, l !== null && t.stateNode != null) l.memoizedProps !== e && Vt(t);
        else {
          if (!e) {
            if (t.stateNode === null) throw Error(s(166));
            return Ml(t), null;
          }
          l = X.current, ne(t) ? hs(t, l) : (l = Qr(n, e, a), t.stateNode = l, Vt(t));
        }
        return Ml(t), null;
      case 5:
        if (zn(t), n = t.type, l !== null && t.stateNode != null) l.memoizedProps !== e && Vt(t);
        else {
          if (!e) {
            if (t.stateNode === null) throw Error(s(166));
            return Ml(t), null;
          }
          if (u = X.current, ne(t)) hs(t, u);
          else {
            var i = Nu(al.current);
            switch (u) {
              case 1:
                u = i.createElementNS("http://www.w3.org/2000/svg", n);
                break;
              case 2:
                u = i.createElementNS("http://www.w3.org/1998/Math/MathML", n);
                break;
              default:
                switch (n) {
                  case "svg":
                    u = i.createElementNS("http://www.w3.org/2000/svg", n);
                    break;
                  case "math":
                    u = i.createElementNS("http://www.w3.org/1998/Math/MathML", n);
                    break;
                  case "script":
                    u = i.createElement("div"), u.innerHTML = "<script><\/script>", u = u.removeChild(u.firstChild);
                    break;
                  case "select":
                    u = typeof e.is == "string" ? i.createElement("select", { is: e.is }) : i.createElement("select"), e.multiple ? u.multiple = !0 : e.size && (u.size = e.size);
                    break;
                  default:
                    u = typeof e.is == "string" ? i.createElement(n, { is: e.is }) : i.createElement(n);
                }
            }
            u[Jl] = t, u[Pl] = e;
            l: for (i = t.child; i !== null; ) {
              if (i.tag === 5 || i.tag === 6) u.appendChild(i.stateNode);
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
            t.stateNode = u;
            l: switch (Wl(u, n, e), n) {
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
        return Ml(t), gc(t, t.type, l === null ? null : l.memoizedProps, t.pendingProps, a), null;
      case 6:
        if (l && t.stateNode != null) l.memoizedProps !== e && Vt(t);
        else {
          if (typeof e != "string" && t.stateNode === null) throw Error(s(166));
          if (l = al.current, ne(t)) {
            if (l = t.stateNode, a = t.memoizedProps, e = null, n = wl, n !== null) switch (n.tag) {
              case 27:
              case 5:
                e = n.memoizedProps;
            }
            l[Jl] = t, l = !!(l.nodeValue === a || e !== null && e.suppressHydrationWarning === !0 || Dr(l.nodeValue, a)), l || na(t, !0);
          } else l = Nu(l).createTextNode(e), l[Jl] = t, t.stateNode = l;
        }
        return Ml(t), null;
      case 31:
        if (a = t.memoizedState, l === null || l.memoizedState !== null) {
          if (e = ne(t), a !== null) {
            if (l === null) {
              if (!e) throw Error(s(318));
              if (l = t.memoizedState, l = l !== null ? l.dehydrated : null, !l) throw Error(s(557));
              l[Jl] = t;
            } else Da(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            Ml(t), l = !1;
          } else a = Ni(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = a), l = !0;
          if (!l)
            return t.flags & 256 ? (ot(t), t) : (ot(t), null);
          if ((t.flags & 128) !== 0) throw Error(s(558));
        }
        return Ml(t), null;
      case 13:
        if (e = t.memoizedState, l === null || l.memoizedState !== null && l.memoizedState.dehydrated !== null) {
          if (n = ne(t), e !== null && e.dehydrated !== null) {
            if (l === null) {
              if (!n) throw Error(s(318));
              if (n = t.memoizedState, n = n !== null ? n.dehydrated : null, !n) throw Error(s(317));
              n[Jl] = t;
            } else Da(), (t.flags & 128) === 0 && (t.memoizedState = null), t.flags |= 4;
            Ml(t), n = !1;
          } else n = Ni(), l !== null && l.memoizedState !== null && (l.memoizedState.hydrationErrors = n), n = !0;
          if (!n)
            return t.flags & 256 ? (ot(t), t) : (ot(t), null);
        }
        return ot(t), (t.flags & 128) !== 0 ? (t.lanes = a, t) : (a = e !== null, l = l !== null && l.memoizedState !== null, a && (e = t.child, n = null, e.alternate !== null && e.alternate.memoizedState !== null && e.alternate.memoizedState.cachePool !== null && (n = e.alternate.memoizedState.cachePool.pool), u = null, e.memoizedState !== null && e.memoizedState.cachePool !== null && (u = e.memoizedState.cachePool.pool), u !== n && (e.flags |= 2048)), a !== l && a && (t.child.flags |= 8192), ou(t, t.updateQueue), Ml(t), null);
      case 4:
        return Rl(), l === null && Ar(t.stateNode.containerInfo), Ml(t), null;
      case 10:
        return Xt(t.type), Ml(t), null;
      case 19:
        if (A(Cl), e = t.memoizedState, e === null) return Ml(t), null;
        if (n = (t.flags & 128) !== 0, u = e.rendering, u === null) if (n) tn(e, !1);
        else {
          if (xl !== 0 || l !== null && (l.flags & 128) !== 0) for (l = t.child; l !== null; ) {
            if (u = Pn(l), u !== null) {
              for (t.flags |= 128, tn(e, !1), l = u.updateQueue, t.updateQueue = l, ou(t, l), t.subtreeFlags = 0, l = a, a = t.child; a !== null; ) rs(a, l), a = a.sibling;
              return C(Cl, Cl.current & 1 | 2), sl && qt(t, e.treeForkCount), t.child;
            }
            l = l.sibling;
          }
          e.tail !== null && it() > gu && (t.flags |= 128, n = !0, tn(e, !1), t.lanes = 4194304);
        }
        else {
          if (!n) if (l = Pn(u), l !== null) {
            if (t.flags |= 128, n = !0, l = l.updateQueue, t.updateQueue = l, ou(t, l), tn(e, !0), e.tail === null && e.tailMode === "hidden" && !u.alternate && !sl) return Ml(t), null;
          } else 2 * it() - e.renderingStartTime > gu && a !== 536870912 && (t.flags |= 128, n = !0, tn(e, !1), t.lanes = 4194304);
          e.isBackwards ? (u.sibling = t.child, t.child = u) : (l = e.last, l !== null ? l.sibling = u : t.child = u, e.last = u);
        }
        return e.tail !== null ? (l = e.tail, e.rendering = l, e.tail = l.sibling, e.renderingStartTime = it(), l.sibling = null, a = Cl.current, C(Cl, n ? a & 1 | 2 : a & 1), sl && qt(t, e.treeForkCount), l) : (Ml(t), null);
      case 22:
      case 23:
        return ot(t), Xi(), e = t.memoizedState !== null, l !== null ? l.memoizedState !== null !== e && (t.flags |= 8192) : e && (t.flags |= 8192), e ? (a & 536870912) !== 0 && (t.flags & 128) === 0 && (Ml(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : Ml(t), a = t.updateQueue, a !== null && ou(t, a.retryQueue), a = null, l !== null && l.memoizedState !== null && l.memoizedState.cachePool !== null && (a = l.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== a && (t.flags |= 2048), l !== null && A(Ha), null;
      case 24:
        return a = null, l !== null && (a = l.memoizedState.cache), t.memoizedState.cache !== a && (t.flags |= 2048), Xt(ql), Ml(t), null;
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
        return zn(t), null;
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
        return A(Cl), null;
      case 4:
        return Rl(), null;
      case 10:
        return Xt(t.type), null;
      case 22:
      case 23:
        return ot(t), Xi(), l !== null && A(Ha), l = t.flags, l & 65536 ? (t.flags = l & -65537 | 128, t) : null;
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
        zn(t);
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
        A(Cl);
        break;
      case 10:
        Xt(t.type);
        break;
      case 22:
      case 23:
        ot(t), Xi(), l !== null && A(Ha);
        break;
      case 24:
        Xt(ql);
    }
  }
  function an(l, t) {
    try {
      var a = t.updateQueue, e = a !== null ? a.lastEffect : null;
      if (e !== null) {
        var n = e.next;
        a = n;
        do {
          if ((a.tag & l) === l) {
            e = void 0;
            var u = a.create, i = a.inst;
            e = u(), i.destroy = e;
          }
          a = a.next;
        } while (a !== n);
      }
    } catch (c) {
      gl(t, t.return, c);
    }
  }
  function sa(l, t, a) {
    try {
      var e = t.updateQueue, n = e !== null ? e.lastEffect : null;
      if (n !== null) {
        var u = n.next;
        e = u;
        do {
          if ((e.tag & l) === l) {
            var i = e.inst, c = i.destroy;
            if (c !== void 0) {
              i.destroy = void 0, n = t;
              var o = a, g = c;
              try {
                g();
              } catch (M) {
                gl(n, o, M);
              }
            }
          }
          e = e.next;
        } while (e !== u);
      }
    } catch (M) {
      gl(t, t.return, M);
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
  function en(l, t) {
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
    } catch (n) {
      gl(l, t, n);
    }
  }
  function Ut(l, t) {
    var a = l.ref, e = l.refCleanup;
    if (a !== null) if (typeof e == "function") try {
      e();
    } catch (n) {
      gl(l, t, n);
    } finally {
      l.refCleanup = null, l = l.alternate, l != null && (l.refCleanup = null);
    }
    else if (typeof a == "function") try {
      a(null);
    } catch (n) {
      gl(l, t, n);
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
    } catch (n) {
      gl(l, l.return, n);
    }
  }
  function bc(l, t, a) {
    try {
      var e = l.stateNode;
      lv(e, l.type, a, t), e[Pl] = t;
    } catch (n) {
      gl(l, l.return, n);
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
  function vu(l, t, a) {
    var e = l.tag;
    if (e === 5 || e === 6) l = l.stateNode, t ? a.insertBefore(l, t) : a.appendChild(l);
    else if (e !== 4 && (e === 27 && ya(l.type) && (a = l.stateNode), l = l.child, l !== null)) for (vu(l, t, a), l = l.sibling; l !== null; ) vu(l, t, a), l = l.sibling;
  }
  function G0(l) {
    var t = l.stateNode, a = l.memoizedProps;
    try {
      for (var e = l.type, n = t.attributes; n.length; ) t.removeAttributeNode(n[0]);
      Wl(t, e, a), t[Jl] = l, t[Pl] = a;
    } catch (u) {
      gl(l, l.return, u);
    }
  }
  var Kt = !1, Ql = !1, pc = !1, X0 = typeof WeakSet == "function" ? WeakSet : Set, Kl = null;
  function Co(l, t) {
    if (l = l.containerInfo, Qc = Ru, l = ts(l), mi(l)) {
      if ("selectionStart" in l) var a = {
        start: l.selectionStart,
        end: l.selectionEnd
      };
      else l: {
        a = (a = l.ownerDocument) && a.defaultView || window;
        var e = a.getSelection && a.getSelection();
        if (e && e.rangeCount !== 0) {
          a = e.anchorNode;
          var n = e.anchorOffset, u = e.focusNode;
          e = e.focusOffset;
          try {
            a.nodeType, u.nodeType;
          } catch {
            a = null;
            break l;
          }
          var i = 0, c = -1, o = -1, g = 0, M = 0, O = l, b = null;
          t: for (; ; ) {
            for (var p; O !== a || n !== 0 && O.nodeType !== 3 || (c = i + n), O !== u || e !== 0 && O.nodeType !== 3 || (o = i + e), O.nodeType === 3 && (i += O.nodeValue.length), (p = O.firstChild) !== null; )
              b = O, O = p;
            for (; ; ) {
              if (O === l) break t;
              if (b === a && ++g === n && (c = i), b === u && ++M === e && (o = i), (p = O.nextSibling) !== null) break;
              O = b, b = O.parentNode;
            }
            O = p;
          }
          a = c === -1 || o === -1 ? null : {
            start: c,
            end: o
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
    }, Ru = !1, Kl = t; Kl !== null; ) if (t = Kl, l = t.child, (t.subtreeFlags & 1028) !== 0 && l !== null) l.return = t, Kl = l;
    else for (; Kl !== null; ) {
      switch (t = Kl, u = t.alternate, l = t.flags, t.tag) {
        case 0:
          if ((l & 4) !== 0 && (l = t.updateQueue, l = l !== null ? l.events : null, l !== null)) for (a = 0; a < l.length; a++) n = l[a], n.ref.impl = n.nextImpl;
          break;
        case 11:
        case 15:
          break;
        case 1:
          if ((l & 1024) !== 0 && u !== null) {
            l = void 0, a = t, n = u.memoizedProps, u = u.memoizedState, e = a.stateNode;
            try {
              var Q = Xa(a.type, n);
              l = e.getSnapshotBeforeUpdate(Q, u), e.__reactInternalSnapshotBeforeUpdate = l;
            } catch (J) {
              gl(a, a.return, J);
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
        wt(l, a), e & 4 && an(5, a);
        break;
      case 1:
        if (wt(l, a), e & 4) if (l = a.stateNode, t === null) try {
          l.componentDidMount();
        } catch (i) {
          gl(a, a.return, i);
        }
        else {
          var n = Xa(a.type, t.memoizedProps);
          t = t.memoizedState;
          try {
            l.componentDidUpdate(n, t, l.__reactInternalSnapshotBeforeUpdate);
          } catch (i) {
            gl(a, a.return, i);
          }
        }
        e & 64 && C0(a), e & 512 && en(a, a.return);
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
        wt(l, a), t === null && e & 4 && Y0(a), e & 512 && en(a, a.return);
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
          t = t !== null && t.memoizedState !== null || Ql, n = Kt;
          var u = Ql;
          Kt = e, (Ql = t) && !u ? kt(l, a, (a.subtreeFlags & 8772) !== 0) : wt(l, a), Kt = n, Ql = u;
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
    t !== null && (l.alternate = null, Z0(t)), l.child = null, l.deletions = null, l.sibling = null, l.tag === 5 && (t = l.stateNode, t !== null && Fu(t)), l.stateNode = null, l.return = null, l.dependencies = null, l.memoizedProps = null, l.memoizedState = null, l.pendingProps = null, l.stateNode = null, l.updateQueue = null;
  }
  var Ol = null, tt = !1;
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
        var e = Ol, n = tt;
        ya(a.type) && (Ol = a.stateNode, tt = !1), Jt(l, t, a), vn(a.stateNode), Ol = e, tt = n;
        break;
      case 5:
        Ql || Ut(a, t);
      case 6:
        if (e = Ol, n = tt, Ol = null, Jt(l, t, a), Ol = e, tt = n, Ol !== null) if (tt) try {
          (Ol.nodeType === 9 ? Ol.body : Ol.nodeName === "HTML" ? Ol.ownerDocument.body : Ol).removeChild(a.stateNode);
        } catch (u) {
          gl(a, t, u);
        }
        else try {
          Ol.removeChild(a.stateNode);
        } catch (u) {
          gl(a, t, u);
        }
        break;
      case 18:
        Ol !== null && (tt ? (l = Ol, Br(l.nodeType === 9 ? l.body : l.nodeName === "HTML" ? l.ownerDocument.body : l, a.stateNode), Me(l)) : Br(Ol, a.stateNode));
        break;
      case 4:
        e = Ol, n = tt, Ol = a.stateNode.containerInfo, tt = !0, Jt(l, t, a), Ol = e, tt = n;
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
  function mu(l, t) {
    var a = Bo(l);
    t.forEach(function(e) {
      if (!a.has(e)) {
        a.add(e);
        var n = Ko.bind(null, l, e);
        e.then(n, n);
      }
    });
  }
  function at(l, t) {
    var a = t.deletions;
    if (a !== null) for (var e = 0; e < a.length; e++) {
      var n = a[e], u = l, i = t, c = i;
      l: for (; c !== null; ) {
        switch (c.tag) {
          case 27:
            if (ya(c.type)) {
              Ol = c.stateNode, tt = !1;
              break l;
            }
            break;
          case 5:
            Ol = c.stateNode, tt = !1;
            break l;
          case 3:
          case 4:
            Ol = c.stateNode.containerInfo, tt = !0;
            break l;
        }
        c = c.return;
      }
      if (Ol === null) throw Error(s(160));
      L0(u, i, n), Ol = null, tt = !1, u = n.alternate, u !== null && (u.return = null), n.return = null;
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
        at(t, l), et(l), e & 4 && (sa(3, l, l.return), an(3, l), sa(5, l, l.return));
        break;
      case 1:
        at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), e & 64 && Kt && (l = l.updateQueue, l !== null && (e = l.callbacks, e !== null && (a = l.shared.hiddenCallbacks, l.shared.hiddenCallbacks = a === null ? e : a.concat(e))));
        break;
      case 26:
        var n = Nt;
        if (at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), e & 4) {
          var u = a !== null ? a.memoizedState : null;
          if (e = l.memoizedState, a === null) if (e === null) if (l.stateNode === null) {
            l: {
              e = l.type, a = l.memoizedProps, n = n.ownerDocument || n;
              t: switch (e) {
                case "title":
                  u = n.getElementsByTagName("title")[0], (!u || u[De] || u[Jl] || u.namespaceURI === "http://www.w3.org/2000/svg" || u.hasAttribute("itemprop")) && (u = n.createElement(e), n.head.insertBefore(u, n.querySelector("head > title"))), Wl(u, e, a), u[Jl] = l, Vl(u), e = u;
                  break l;
                case "link":
                  var i = wr("link", "href", n).get(e + (a.href || ""));
                  if (i) {
                    for (var c = 0; c < i.length; c++) if (u = i[c], u.getAttribute("href") === (a.href == null || a.href === "" ? null : a.href) && u.getAttribute("rel") === (a.rel == null ? null : a.rel) && u.getAttribute("title") === (a.title == null ? null : a.title) && u.getAttribute("crossorigin") === (a.crossOrigin == null ? null : a.crossOrigin)) {
                      i.splice(c, 1);
                      break t;
                    }
                  }
                  u = n.createElement(e), Wl(u, e, a), n.head.appendChild(u);
                  break;
                case "meta":
                  if (i = wr("meta", "content", n).get(e + (a.content || ""))) {
                    for (c = 0; c < i.length; c++) if (u = i[c], u.getAttribute("content") === (a.content == null ? null : "" + a.content) && u.getAttribute("name") === (a.name == null ? null : a.name) && u.getAttribute("property") === (a.property == null ? null : a.property) && u.getAttribute("http-equiv") === (a.httpEquiv == null ? null : a.httpEquiv) && u.getAttribute("charset") === (a.charSet == null ? null : a.charSet)) {
                      i.splice(c, 1);
                      break t;
                    }
                  }
                  u = n.createElement(e), Wl(u, e, a), n.head.appendChild(u);
                  break;
                default:
                  throw Error(s(468, e));
              }
              u[Jl] = l, Vl(u), e = u;
            }
            l.stateNode = e;
          } else kr(n, l.type, l.stateNode);
          else l.stateNode = Jr(n, e, l.memoizedProps);
          else u !== e ? (u === null ? a.stateNode !== null && (a = a.stateNode, a.parentNode.removeChild(a)) : u.count--, e === null ? kr(n, l.type, l.stateNode) : Jr(n, e, l.memoizedProps)) : e === null && l.stateNode !== null && bc(l, l.memoizedProps, a.memoizedProps);
        }
        break;
      case 27:
        at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), a !== null && e & 4 && bc(l, l.memoizedProps, a.memoizedProps);
        break;
      case 5:
        if (at(t, l), et(l), e & 512 && (Ql || a === null || Ut(a, a.return)), l.flags & 32) {
          n = l.stateNode;
          try {
            ka(n, "");
          } catch (Q) {
            gl(l, l.return, Q);
          }
        }
        e & 4 && l.stateNode != null && (n = l.memoizedProps, bc(l, n, a !== null ? a.memoizedProps : n)), e & 1024 && (pc = !0);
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
        if (Du = null, n = Nt, Nt = ju(t.containerInfo), at(t, l), Nt = n, et(l), e & 4 && a !== null && a.memoizedState.isDehydrated) try {
          Me(t.containerInfo);
        } catch (Q) {
          gl(l, l.return, Q);
        }
        pc && (pc = !1, w0(l));
        break;
      case 4:
        e = Nt, Nt = ju(l.stateNode.containerInfo), at(t, l), et(l), Nt = e;
        break;
      case 12:
        at(t, l), et(l);
        break;
      case 31:
        at(t, l), et(l), e & 4 && (e = l.updateQueue, e !== null && (l.updateQueue = null, mu(l, e)));
        break;
      case 13:
        at(t, l), et(l), l.child.flags & 8192 && l.memoizedState !== null != (a !== null && a.memoizedState !== null) && (yu = it()), e & 4 && (e = l.updateQueue, e !== null && (l.updateQueue = null, mu(l, e)));
        break;
      case 22:
        n = l.memoizedState !== null;
        var o = a !== null && a.memoizedState !== null, g = Kt, M = Ql;
        if (Kt = g || n, Ql = M || o, at(t, l), Ql = M, Kt = g, et(l), e & 8192) l: for (t = l.stateNode, t._visibility = n ? t._visibility & -2 : t._visibility | 1, n && (a === null || o || Kt || Ql || Qa(l)), a = null, t = l; ; ) {
          if (t.tag === 5 || t.tag === 26) {
            if (a === null) {
              o = a = t;
              try {
                if (u = o.stateNode, n) i = u.style, typeof i.setProperty == "function" ? i.setProperty("display", "none", "important") : i.display = "none";
                else {
                  c = o.stateNode;
                  var O = o.memoizedProps.style, b = O != null && O.hasOwnProperty("display") ? O.display : null;
                  c.style.display = b == null || typeof b == "boolean" ? "" : ("" + b).trim();
                }
              } catch (Q) {
                gl(o, o.return, Q);
              }
            }
          } else if (t.tag === 6) {
            if (a === null) {
              o = t;
              try {
                o.stateNode.nodeValue = n ? "" : o.memoizedProps;
              } catch (Q) {
                gl(o, o.return, Q);
              }
            }
          } else if (t.tag === 18) {
            if (a === null) {
              o = t;
              try {
                var p = o.stateNode;
                n ? Yr(p, !0) : Yr(o.stateNode, !1);
              } catch (Q) {
                gl(o, o.return, Q);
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
        e & 4 && (e = l.updateQueue, e !== null && (a = e.retryQueue, a !== null && (e.retryQueue = null, mu(l, a))));
        break;
      case 19:
        at(t, l), et(l), e & 4 && (e = l.updateQueue, e !== null && (l.updateQueue = null, mu(l, e)));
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
            var n = a.stateNode;
            vu(l, Sc(l), n);
            break;
          case 5:
            var u = a.stateNode;
            a.flags & 32 && (ka(u, ""), a.flags &= -33), vu(l, Sc(l), u);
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
          vn(t.stateNode);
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
      var e = t.alternate, n = l, u = t, i = u.flags;
      switch (u.tag) {
        case 0:
        case 11:
        case 15:
          kt(n, u, a), an(4, u);
          break;
        case 1:
          if (kt(n, u, a), e = u, n = e.stateNode, typeof n.componentDidMount == "function") try {
            n.componentDidMount();
          } catch (g) {
            gl(e, e.return, g);
          }
          if (e = u, n = e.updateQueue, n !== null) {
            var c = e.stateNode;
            try {
              var o = n.shared.hiddenCallbacks;
              if (o !== null) for (n.shared.hiddenCallbacks = null, n = 0; n < o.length; n++) Ns(o[n], c);
            } catch (g) {
              gl(e, e.return, g);
            }
          }
          a && i & 64 && C0(u), en(u, u.return);
          break;
        case 27:
          G0(u);
        case 26:
        case 5:
          kt(n, u, a), a && e === null && i & 4 && Y0(u), en(u, u.return);
          break;
        case 12:
          kt(n, u, a);
          break;
        case 31:
          kt(n, u, a), a && i & 4 && V0(n, u);
          break;
        case 13:
          kt(n, u, a), a && i & 4 && K0(n, u);
          break;
        case 22:
          u.memoizedState === null && kt(n, u, a), en(u, u.return);
          break;
        case 30:
          break;
        default:
          kt(n, u, a);
      }
      t = t.sibling;
    }
  }
  function zc(l, t) {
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
    var n = t.flags;
    switch (t.tag) {
      case 0:
      case 11:
      case 15:
        jt(l, t, a, e), n & 2048 && an(9, t);
        break;
      case 1:
        jt(l, t, a, e);
        break;
      case 3:
        jt(l, t, a, e), n & 2048 && (l = null, t.alternate !== null && (l = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== l && (t.refCount++, l != null && Le(l)));
        break;
      case 12:
        if (n & 2048) {
          jt(l, t, a, e), l = t.stateNode;
          try {
            var u = t.memoizedProps, i = u.id, c = u.onPostCommit;
            typeof c == "function" && c(i, t.alternate === null ? "mount" : "update", l.passiveEffectDuration, -0);
          } catch (o) {
            gl(t, t.return, o);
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
        u = t.stateNode, i = t.alternate, t.memoizedState !== null ? u._visibility & 2 ? jt(l, t, a, e) : nn(l, t) : u._visibility & 2 ? jt(l, t, a, e) : (u._visibility |= 2, me(l, t, a, e, (t.subtreeFlags & 10256) !== 0 || !1)), n & 2048 && zc(i, t);
        break;
      case 24:
        jt(l, t, a, e), n & 2048 && Ec(t.alternate, t);
        break;
      default:
        jt(l, t, a, e);
    }
  }
  function me(l, t, a, e, n) {
    for (n = n && ((t.subtreeFlags & 10256) !== 0 || !1), t = t.child; t !== null; ) {
      var u = l, i = t, c = a, o = e, g = i.flags;
      switch (i.tag) {
        case 0:
        case 11:
        case 15:
          me(u, i, c, o, n), an(8, i);
          break;
        case 23:
          break;
        case 22:
          var M = i.stateNode;
          i.memoizedState !== null ? M._visibility & 2 ? me(u, i, c, o, n) : nn(u, i) : (M._visibility |= 2, me(u, i, c, o, n)), n && g & 2048 && zc(i.alternate, i);
          break;
        case 24:
          me(u, i, c, o, n), n && g & 2048 && Ec(i.alternate, i);
          break;
        default:
          me(u, i, c, o, n);
      }
      t = t.sibling;
    }
  }
  function nn(l, t) {
    if (t.subtreeFlags & 10256) for (t = t.child; t !== null; ) {
      var a = l, e = t, n = e.flags;
      switch (e.tag) {
        case 22:
          nn(a, e), n & 2048 && zc(e.alternate, e);
          break;
        case 24:
          nn(a, e), n & 2048 && Ec(e.alternate, e);
          break;
        default:
          nn(a, e);
      }
      t = t.sibling;
    }
  }
  var un = 8192;
  function he(l, t, a) {
    if (l.subtreeFlags & un) for (l = l.child; l !== null; ) $0(l, t, a), l = l.sibling;
  }
  function $0(l, t, a) {
    switch (l.tag) {
      case 26:
        he(l, t, a), l.flags & un && l.memoizedState !== null && _v(a, Nt, l.memoizedState, l.memoizedProps);
        break;
      case 5:
        he(l, t, a);
        break;
      case 3:
      case 4:
        var e = Nt;
        Nt = ju(l.stateNode.containerInfo), he(l, t, a), Nt = e;
        break;
      case 22:
        l.memoizedState === null && (e = l.alternate, e !== null && e.memoizedState !== null ? (e = un, un = 16777216, he(l, t, a), un = e) : he(l, t, a));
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
  function cn(l) {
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
        cn(l), l.flags & 2048 && sa(9, l, l.return);
        break;
      case 3:
        cn(l);
        break;
      case 12:
        cn(l);
        break;
      case 22:
        var t = l.stateNode;
        l.memoizedState !== null && t._visibility & 2 && (l.return === null || l.return.tag !== 13) ? (t._visibility &= -3, hu(l)) : cn(l);
        break;
      default:
        cn(l);
    }
  }
  function hu(l) {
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
          sa(8, t, t.return), hu(t);
          break;
        case 22:
          a = t.stateNode, a._visibility & 2 && (a._visibility &= -3, hu(t));
          break;
        default:
          hu(t);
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
        var n = e.sibling, u = e.return;
        if (Z0(e), e === a) {
          Kl = null;
          break l;
        }
        if (n !== null) {
          n.return = u, Kl = n;
          break l;
        }
        Kl = u;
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
  }, qo = typeof WeakMap == "function" ? WeakMap : Map, ml = 0, zl = null, el = null, il = 0, yl = 0, vt = null, ra = !1, ye = !1, Tc = !1, $t = 0, xl = 0, da = 0, Za = 0, Mc = 0, mt = 0, ge = 0, fn = null, nt = null, Ac = !1, yu = 0, P0 = 0, gu = 1 / 0, bu = null, oa = null, Ll = 0, va = null, be = null, Wt = 0, Nc = 0, jc = null, lr = null, sn = 0, Oc = null;
  function Et() {
    return (ml & 2) !== 0 && il !== 0 ? il & -il : R.T !== null ? Cc() : Sf();
  }
  function tr() {
    if (mt === 0) if ((il & 536870912) === 0 || sl) {
      var l = Mn;
      Mn <<= 1, (Mn & 3932160) === 0 && (Mn = 262144), mt = l;
    } else mt = 536870912;
    return l = dt.current, l !== null && (l.flags |= 32), mt;
  }
  function ut(l, t, a) {
    (l === zl && (yl === 2 || yl === 9) || l.cancelPendingCommit !== null) && (Se(l, 0), ma(l, il, mt, !1)), jn(l, a), ((ml & 2) === 0 || l !== zl) && (l === zl && ((ml & 2) === 0 && (Za |= a), xl === 4 && ma(l, il, mt, !1)), Ft(l));
  }
  function ar(l, t, a) {
    if ((ml & 6) !== 0) throw Error(s(327));
    var e = !a && (t & 127) === 0 && (t & l.expiredLanes) === 0 || je(l, t), n = e ? Qo(l, t) : Uc(l, t, !0), u = e;
    do {
      if (n === 0) {
        ye && !e && ma(l, t, 0, !1);
        break;
      } else {
        if (a = l.current.alternate, u && !Go(a)) {
          n = Uc(l, t, !1), u = !1;
          continue;
        }
        if (n === 2) {
          if (u = t, l.errorRecoveryDisabledLanes & u) var i = 0;
          else i = l.pendingLanes & -536870913, i = i !== 0 ? i : i & 536870912 ? 536870912 : 0;
          if (i !== 0) {
            t = i;
            l: {
              var c = l;
              n = fn;
              var o = c.current.memoizedState.isDehydrated;
              if (o && (Se(c, i).flags |= 256), i = Uc(c, i, !1), i !== 2) {
                if (Tc && !o) {
                  c.errorRecoveryDisabledLanes |= u, Za |= u, n = 4;
                  break l;
                }
                u = nt, nt = n, u !== null && (nt === null ? nt = u : nt.push.apply(nt, u));
              }
              n = i;
            }
            if (u = !1, n !== 2) continue;
          }
        }
        if (n === 1) {
          Se(l, 0), ma(l, t, 0, !0);
          break;
        }
        l: {
          switch (e = l, u = n, u) {
            case 0:
            case 1:
              throw Error(s(345));
            case 4:
              if ((t & 4194048) !== t) break;
            case 6:
              ma(e, t, mt, !ra);
              break l;
            case 2:
              nt = null;
              break;
            case 3:
            case 5:
              break;
            default:
              throw Error(s(329));
          }
          if ((t & 62914560) === t && (n = yu + 300 - it(), 10 < n)) {
            if (ma(e, t, mt, !ra), Nn(e, 0, !0) !== 0) break l;
            Wt = t, e.timeoutHandle = Rr(er.bind(null, e, a, nt, bu, Ac, t, mt, Za, ge, ra, u, "Throttled", -0, 0), n);
            break l;
          }
          er(e, a, nt, bu, Ac, t, mt, Za, ge, ra, u, null, -0, 0);
        }
      }
      break;
    } while (!0);
    Ft(l);
  }
  function er(l, t, a, e, n, u, i, c, o, g, M, O, b, p) {
    if (l.timeoutHandle = -1, O = t.subtreeFlags, O & 8192 || (O & 16785408) === 16785408) {
      O = {
        stylesheets: null,
        count: 0,
        imgCount: 0,
        imgBytes: 0,
        suspenseyImages: [],
        waitingForImages: !0,
        waitingForViewTransition: !1,
        unsuspend: Ct
      }, $0(t, u, O);
      var Q = (u & 62914560) === u ? yu - it() : (u & 4194048) === u ? P0 - it() : 0;
      if (Q = pv(O, Q), Q !== null) {
        Wt = u, l.cancelPendingCommit = Q(dr.bind(null, l, t, u, a, e, n, i, c, o, M, O, null, b, p)), ma(l, u, i, !g);
        return;
      }
    }
    dr(l, t, u, a, e, n, i, c, o);
  }
  function Go(l) {
    for (var t = l; ; ) {
      var a = t.tag;
      if ((a === 0 || a === 11 || a === 15) && t.flags & 16384 && (a = t.updateQueue, a !== null && (a = a.stores, a !== null))) for (var e = 0; e < a.length; e++) {
        var n = a[e], u = n.getSnapshot;
        n = n.value;
        try {
          if (!st(u(), n)) return !1;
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
    for (var n = t; 0 < n; ) {
      var u = 31 - ft(n), i = 1 << u;
      e[u] = -1, n &= ~i;
    }
    a !== 0 && hf(l, a, t);
  }
  function Su() {
    return (ml & 6) === 0 ? (rn(0, !1), !1) : !0;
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
    a !== -1 && (l.timeoutHandle = -1, ev(a)), a = l.cancelPendingCommit, a !== null && (l.cancelPendingCommit = null, a()), Wt = 0, Dc(), zl = l, el = a = Yt(l.current, null), il = t, yl = 0, vt = null, ra = !1, ye = je(l, t), Tc = !1, ge = mt = Mc = Za = da = xl = 0, nt = fn = null, Ac = !1, (t & 8) !== 0 && (t |= t & 32);
    var e = l.entangledLanes;
    if (e !== 0) for (l = l.entanglements, e &= t; 0 < e; ) {
      var n = 31 - ft(e), u = 1 << n;
      t |= l[n], e &= ~u;
    }
    return $t = t, Xn(), a;
  }
  function nr(l, t) {
    I = null, R.H = Pe, t === fe || t === kn ? (t = Es(), yl = 3) : t === Ri ? (t = Es(), yl = 4) : yl = t === fc ? 8 : t !== null && typeof t == "object" && typeof t.then == "function" ? 6 : 1, vt = t, el === null && (xl = 1, fu(l, bt(t, l.current)));
  }
  function ur() {
    var l = dt.current;
    return l === null ? !0 : (il & 4194048) === il ? zt === null : (il & 62914560) === il || (il & 536870912) !== 0 ? l === zt : !1;
  }
  function ir() {
    var l = R.H;
    return R.H = Pe, l === null ? Pe : l;
  }
  function cr() {
    var l = R.A;
    return R.A = Yo, l;
  }
  function _u() {
    xl = 4, ra || (il & 4194048) !== il && dt.current !== null || (ye = !0), (da & 134217727) === 0 && (Za & 134217727) === 0 || zl === null || ma(zl, il, mt, !1);
  }
  function Uc(l, t, a) {
    var e = ml;
    ml |= 2;
    var n = ir(), u = cr();
    (zl !== l || il !== t) && (bu = null, Se(l, t)), t = !1;
    var i = xl;
    l: do
      try {
        if (yl !== 0 && el !== null) {
          var c = el, o = vt;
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
              if (yl = 0, vt = null, _e(l, c, o, g), a && ye) {
                i = 0;
                break l;
              }
              break;
            default:
              g = yl, yl = 0, vt = null, _e(l, c, o, g);
          }
        }
        Xo(), i = xl;
        break;
      } catch (M) {
        nr(l, M);
      }
    while (!0);
    return t && l.shellSuspendCounter++, Gt = Ua = null, ml = e, R.H = n, R.A = u, el === null && (zl = null, il = 0, Xn()), i;
  }
  function Xo() {
    for (; el !== null; ) fr(el);
  }
  function Qo(l, t) {
    var a = ml;
    ml |= 2;
    var e = ir(), n = cr();
    zl !== l || il !== t ? (bu = null, gu = it() + 500, Se(l, t)) : ye = je(l, t);
    l: do
      try {
        if (yl !== 0 && el !== null) {
          t = el;
          var u = vt;
          t: switch (yl) {
            case 1:
              yl = 0, vt = null, _e(l, t, u, 1);
              break;
            case 2:
            case 9:
              if (ps(u)) {
                yl = 0, vt = null, sr(t);
                break;
              }
              t = function() {
                yl !== 2 && yl !== 9 || zl !== l || (yl = 7), Ft(l);
              }, u.then(t, t);
              break l;
            case 3:
              yl = 7;
              break l;
            case 4:
              yl = 5;
              break l;
            case 7:
              ps(u) ? (yl = 0, vt = null, sr(t)) : (yl = 0, vt = null, _e(l, t, u, 7));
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
                    var o = c.sibling;
                    if (o !== null) el = o;
                    else {
                      var g = c.return;
                      g !== null ? (el = g, pu(g)) : el = null;
                    }
                    break t;
                  }
              }
              yl = 0, vt = null, _e(l, t, u, 5);
              break;
            case 6:
              yl = 0, vt = null, _e(l, t, u, 6);
              break;
            case 8:
              Dc(), xl = 6;
              break l;
            default:
              throw Error(s(462));
          }
        }
        Zo();
        break;
      } catch (M) {
        nr(l, M);
      }
    while (!0);
    return Gt = Ua = null, R.H = e, R.A = n, ml = a, el !== null ? 0 : (zl = null, il = 0, Xn(), xl);
  }
  function Zo() {
    for (; el !== null && !bd(); ) fr(el);
  }
  function fr(l) {
    var t = x0(l.alternate, l, $t);
    l.memoizedProps = l.pendingProps, t === null ? pu(l) : el = t;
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
    l.memoizedProps = l.pendingProps, t === null ? pu(l) : el = t;
  }
  function _e(l, t, a, e) {
    Gt = Ua = null, Ji(t), se = null, Ke = 0;
    var n = t.return;
    try {
      if (Do(l, n, t, a, il)) {
        xl = 1, fu(l, bt(a, l.current)), el = null;
        return;
      }
    } catch (u) {
      if (n !== null) throw el = n, u;
      xl = 1, fu(l, bt(a, l.current)), el = null;
      return;
    }
    t.flags & 32768 ? (sl || e === 1 ? l = !0 : ye || (il & 536870912) !== 0 ? l = !1 : (ra = l = !0, (e === 2 || e === 9 || e === 3 || e === 6) && (e = dt.current, e !== null && e.tag === 13 && (e.flags |= 16384))), rr(t, l)) : pu(t);
  }
  function pu(l) {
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
    xl === 0 && (xl = 5);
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
    xl = 6, el = null;
  }
  function dr(l, t, a, e, n, u, i, c, o) {
    l.cancelPendingCommit = null;
    do
      zu();
    while (Ll !== 0);
    if ((ml & 6) !== 0) throw Error(s(327));
    if (t !== null) {
      if (t === l.current) throw Error(s(177));
      if (u = t.lanes | t.childLanes, u |= Si, jd(l, a, u, i, c, o), l === zl && (el = zl = null, il = 0), be = t, va = l, Wt = a, Nc = u, jc = n, lr = e, (t.subtreeFlags & 10256) !== 0 || (t.flags & 10256) !== 0 ? (l.callbackNode = null, l.callbackPriority = 0, Jo(En, function() {
        return yr(), null;
      })) : (l.callbackNode = null, l.callbackPriority = 0), e = (t.flags & 13878) !== 0, (t.subtreeFlags & 13878) !== 0 || e) {
        e = R.T, R.T = null, n = T.p, T.p = 2, i = ml, ml |= 4;
        try {
          Co(l, t, a);
        } finally {
          ml = i, T.p = n, R.T = e;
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
        a = R.T, R.T = null;
        var e = T.p;
        T.p = 2;
        var n = ml;
        ml |= 4;
        try {
          J0(t, l);
          var u = Zc, i = ts(l.containerInfo), c = u.focusedElem, o = u.selectionRange;
          if (i !== c && c && c.ownerDocument && ls(c.ownerDocument.documentElement, c)) {
            if (o !== null && mi(c)) {
              var g = o.start, M = o.end;
              if (M === void 0 && (M = g), "selectionStart" in c) c.selectionStart = g, c.selectionEnd = Math.min(M, c.value.length);
              else {
                var O = c.ownerDocument || document, b = O && O.defaultView || window;
                if (b.getSelection) {
                  var p = b.getSelection(), Q = c.textContent.length, J = Math.min(o.start, Q), pl = o.end === void 0 ? J : Math.min(o.end, Q);
                  !p.extend && J > pl && (i = pl, pl = J, J = i);
                  var h = Pf(c, J), v = Pf(c, pl);
                  if (h && v && (p.rangeCount !== 1 || p.anchorNode !== h.node || p.anchorOffset !== h.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
                    var y = O.createRange();
                    y.setStart(h.node, h.offset), p.removeAllRanges(), J > pl ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
                  }
                }
              }
            }
            for (O = [], p = c; p = p.parentNode; ) p.nodeType === 1 && O.push({
              element: p,
              left: p.scrollLeft,
              top: p.scrollTop
            });
            for (typeof c.focus == "function" && c.focus(), c = 0; c < O.length; c++) {
              var N = O[c];
              N.element.scrollLeft = N.left, N.element.scrollTop = N.top;
            }
          }
          Ru = !!Qc, Zc = Qc = null;
        } finally {
          ml = n, T.p = e, R.T = a;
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
        a = R.T, R.T = null;
        var e = T.p;
        T.p = 2;
        var n = ml;
        ml |= 4;
        try {
          Q0(l, t.alternate, t);
        } finally {
          ml = n, T.p = e, R.T = a;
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
      var n = l.pendingLanes;
      if (n === 0 && (oa = null), $u(a), t = t.stateNode, ct && typeof ct.onCommitFiberRoot == "function") try {
        ct.onCommitFiberRoot(Ne, t, void 0, (t.current.flags & 128) === 128);
      } catch {
      }
      if (e !== null) {
        t = R.T, n = T.p, T.p = 2, R.T = null;
        try {
          for (var u = l.onRecoverableError, i = 0; i < e.length; i++) {
            var c = e[i];
            u(c.value, { componentStack: c.stack });
          }
        } finally {
          R.T = t, T.p = n;
        }
      }
      (Wt & 3) !== 0 && zu(), Ft(l), n = l.pendingLanes, (a & 261930) !== 0 && (n & 42) !== 0 ? l === Oc ? sn++ : (sn = 0, Oc = l) : sn = 0, rn(0, !1);
    }
  }
  function hr(l, t) {
    (l.pooledCacheLanes &= t) === 0 && (t = l.pooledCache, t != null && (l.pooledCache = null, Le(t)));
  }
  function zu() {
    return or(), vr(), mr(), yr();
  }
  function yr() {
    if (Ll !== 5) return !1;
    var l = va, t = Nc;
    Nc = 0;
    var a = $u(Wt), e = R.T, n = T.p;
    try {
      T.p = 32 > a ? 32 : a, R.T = null, a = jc, jc = null;
      var u = va, i = Wt;
      if (Ll = 0, be = va = null, Wt = 0, (ml & 6) !== 0) throw Error(s(331));
      var c = ml;
      if (ml |= 4, F0(u.current), k0(u, u.current, i, a), ml = c, rn(0, !1), ct && typeof ct.onPostCommitFiberRoot == "function") try {
        ct.onPostCommitFiberRoot(Ne, u);
      } catch {
      }
      return !0;
    } finally {
      T.p = n, R.T = e, hr(l, t);
    }
  }
  function gr(l, t, a) {
    t = bt(a, t), t = cc(l.stateNode, t, 2), l = qa(l, t, 2), l !== null && (jn(l, 2), Ft(l));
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
          l = bt(a, l), a = b0(2), e = qa(t, a, 2), e !== null && (S0(a, e, t, l), jn(e, 2), Ft(e));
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
      var n = /* @__PURE__ */ new Set();
      e.set(t, n);
    } else n = e.get(t), n === void 0 && (n = /* @__PURE__ */ new Set(), e.set(t, n));
    n.has(a) || (Tc = !0, n.add(a), l = Lo.bind(null, l, t, a), t.then(l, l));
  }
  function Lo(l, t, a) {
    var e = l.pingCache;
    e !== null && e.delete(t), l.pingedLanes |= l.suspendedLanes & a, l.warmLanes &= ~a, zl === l && (il & a) === a && (xl === 4 || xl === 3 && (il & 62914560) === il && 300 > it() - yu ? (ml & 2) === 0 && Se(l, 0) : Mc |= a, ge === il && (ge = 0)), Ft(l);
  }
  function br(l, t) {
    t === 0 && (t = mf()), l = ja(l, t), l !== null && (jn(l, t), Ft(l));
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
        var e = l.stateNode, n = l.memoizedState;
        n !== null && (a = n.retryLane);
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
    return Ju(l, t);
  }
  var Eu = null, pe = null, Hc = !1, Tu = !1, Rc = !1, ha = 0;
  function Ft(l) {
    l !== pe && l.next === null && (pe === null ? Eu = pe = l : pe = pe.next = l), Tu = !0, Hc || (Hc = !0, ko());
  }
  function rn(l, t) {
    if (!Rc && Tu) {
      Rc = !0;
      do
        for (var a = !1, e = Eu; e !== null; ) {
          if (!t) if (l !== 0) {
            var n = e.pendingLanes;
            if (n === 0) var u = 0;
            else {
              var i = e.suspendedLanes, c = e.pingedLanes;
              u = (1 << 31 - ft(42 | l) + 1) - 1, u &= n & ~(i & ~c), u = u & 201326741 ? u & 201326741 | 1 : u ? u | 2 : 0;
            }
            u !== 0 && (a = !0, zr(e, u));
          } else u = il, u = Nn(e, e === zl ? u : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), (u & 3) === 0 || je(e, u) || (a = !0, zr(e, u));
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
    Tu = Hc = !1;
    var l = 0;
    ha !== 0 && av() && (l = ha);
    for (var t = it(), a = null, e = Eu; e !== null; ) {
      var n = e.next, u = _r(e, t);
      u === 0 ? (e.next = null, a === null ? Eu = n : a.next = n, n === null && (pe = a)) : (a = e, (l !== 0 || (u & 3) !== 0) && (Tu = !0)), e = n;
    }
    Ll !== 0 && Ll !== 5 || rn(l, !1), ha !== 0 && (ha = 0);
  }
  function _r(l, t) {
    for (var a = l.suspendedLanes, e = l.pingedLanes, n = l.expirationTimes, u = l.pendingLanes & -62914561; 0 < u; ) {
      var i = 31 - ft(u), c = 1 << i, o = n[i];
      o === -1 ? ((c & a) === 0 || (c & e) !== 0) && (n[i] = Nd(c, t)) : o <= t && (l.expiredLanes |= c), u &= ~c;
    }
    if (t = zl, a = il, a = Nn(l, l === t ? a : 0, l.cancelPendingCommit !== null || l.timeoutHandle !== -1), e = l.callbackNode, a === 0 || l === t && (yl === 2 || yl === 9) || l.cancelPendingCommit !== null) return e !== null && e !== null && wu(e), l.callbackNode = null, l.callbackPriority = 0;
    if ((a & 3) === 0 || je(l, a)) {
      if (t = a & -a, t === l.callbackPriority) return t;
      switch (e !== null && wu(e), $u(a)) {
        case 2:
        case 8:
          a = of;
          break;
        case 32:
          a = En;
          break;
        case 268435456:
          a = vf;
          break;
        default:
          a = En;
      }
      return e = pr.bind(null, l), a = Ju(a, e), l.callbackPriority = t, l.callbackNode = a, t;
    }
    return e !== null && e !== null && wu(e), l.callbackPriority = 2, l.callbackNode = null, 2;
  }
  function pr(l, t) {
    if (Ll !== 0 && Ll !== 5) return l.callbackNode = null, l.callbackPriority = 0, null;
    var a = l.callbackNode;
    if (zu() && l.callbackNode !== a) return null;
    var e = il;
    return e = Nn(l, l === zl ? e : 0, l.cancelPendingCommit !== null || l.timeoutHandle !== -1), e === 0 ? null : (ar(l, e, t), _r(l, it()), l.callbackNode != null && l.callbackNode === a ? pr.bind(null, l) : null);
  }
  function zr(l, t) {
    if (zu()) return null;
    ar(l, t, !0);
  }
  function ko() {
    nv(function() {
      (ml & 6) !== 0 ? Ju(df, wo) : Sr();
    });
  }
  function Cc() {
    if (ha === 0) {
      var l = ie;
      l === 0 && (l = Tn, Tn <<= 1, (Tn & 261888) === 0 && (Tn = 256)), ha = l;
    }
    return ha;
  }
  function Er(l) {
    return l == null || typeof l == "symbol" || typeof l == "boolean" ? null : typeof l == "function" ? l : xn("" + l);
  }
  function Tr(l, t) {
    var a = t.ownerDocument.createElement("input");
    return a.name = t.name, a.value = t.value, l.id && a.setAttribute("form", l.id), t.parentNode.insertBefore(a, t), l = new FormData(l), a.parentNode.removeChild(a), l;
  }
  function $o(l, t, a, e, n) {
    if (t === "submit" && a && a.stateNode === n) {
      var u = Er((n[Pl] || null).action), i = e.submitter;
      i && (t = (t = i[Pl] || null) ? Er(t.formAction) : i.getAttribute("formAction"), t !== null && (u = t, i = null));
      var c = new Bn("action", "action", null, e, n);
      l.push({
        event: c,
        listeners: [{
          instance: null,
          listener: function() {
            if (e.defaultPrevented) {
              if (ha !== 0) {
                var o = i ? Tr(n, i) : new FormData(n);
                tc(a, {
                  pending: !0,
                  data: o,
                  method: n.method,
                  action: u
                }, null, o);
              }
            } else typeof u == "function" && (c.preventDefault(), o = i ? Tr(n, i) : new FormData(n), tc(a, {
              pending: !0,
              data: o,
              method: n.method,
              action: u
            }, u, o));
          },
          currentTarget: n
        }]
      });
    }
  }
  for (var Bc = 0; Bc < bi.length; Bc++) {
    var Yc = bi[Bc];
    At(Yc.toLowerCase(), "on" + (Yc[0].toUpperCase() + Yc.slice(1)));
  }
  At(ns, "onAnimationEnd"), At(us, "onAnimationIteration"), At(is, "onAnimationStart"), At("dblclick", "onDoubleClick"), At("focusin", "onFocus"), At("focusout", "onBlur"), At(so, "onTransitionRun"), At(ro, "onTransitionStart"), At(oo, "onTransitionCancel"), At(cs, "onTransitionEnd"), Ja("onMouseEnter", ["mouseout", "mouseover"]), Ja("onMouseLeave", ["mouseout", "mouseover"]), Ja("onPointerEnter", ["pointerout", "pointerover"]), Ja("onPointerLeave", ["pointerout", "pointerover"]), Ta("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), Ta("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), Ta("onBeforeInput", [
    "compositionend",
    "keypress",
    "textInput",
    "paste"
  ]), Ta("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), Ta("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), Ta("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
  var dn = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), Wo = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(dn));
  function Mr(l, t) {
    t = (t & 4) !== 0;
    for (var a = 0; a < l.length; a++) {
      var e = l[a], n = e.event;
      e = e.listeners;
      l: {
        var u = void 0;
        if (t) for (var i = e.length - 1; 0 <= i; i--) {
          var c = e[i], o = c.instance, g = c.currentTarget;
          if (c = c.listener, o !== u && n.isPropagationStopped()) break l;
          u = c, n.currentTarget = g;
          try {
            u(n);
          } catch (M) {
            Gn(M);
          }
          n.currentTarget = null, u = o;
        }
        else for (i = 0; i < e.length; i++) {
          if (c = e[i], o = c.instance, g = c.currentTarget, c = c.listener, o !== u && n.isPropagationStopped()) break l;
          u = c, n.currentTarget = g;
          try {
            u(n);
          } catch (M) {
            Gn(M);
          }
          n.currentTarget = null, u = o;
        }
      }
    }
  }
  function nl(l, t) {
    var a = t[Wu];
    a === void 0 && (a = t[Wu] = /* @__PURE__ */ new Set());
    var e = l + "__bubble";
    a.has(e) || (Nr(t, l, 2, !1), a.add(e));
  }
  function qc(l, t, a) {
    var e = 0;
    t && (e |= 4), Nr(a, l, e, t);
  }
  var Mu = "_reactListening" + Math.random().toString(36).slice(2);
  function Ar(l) {
    if (!l[Mu]) {
      l[Mu] = !0, zf.forEach(function(a) {
        a !== "selectionchange" && (Wo.has(a) || qc(a, !1, l), qc(a, !0, l));
      });
      var t = l.nodeType === 9 ? l : l.ownerDocument;
      t === null || t[Mu] || (t[Mu] = !0, qc("selectionchange", !1, t));
    }
  }
  function Nr(l, t, a, e) {
    switch (ld(t)) {
      case 2:
        var n = Av;
        break;
      case 8:
        n = Nv;
        break;
      default:
        n = Pc;
    }
    a = n.bind(null, t, a, l), n = void 0, !ui || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (n = !0), e ? n !== void 0 ? l.addEventListener(t, a, {
      capture: !0,
      passive: n
    }) : l.addEventListener(t, a, !0) : n !== void 0 ? l.addEventListener(t, a, { passive: n }) : l.addEventListener(t, a, !1);
  }
  function Gc(l, t, a, e, n) {
    var u = e;
    if ((t & 1) === 0 && (t & 2) === 0 && e !== null) l: for (; ; ) {
      if (e === null) return;
      var i = e.tag;
      if (i === 3 || i === 4) {
        var c = e.stateNode.containerInfo;
        if (c === n) break;
        if (i === 4) for (i = e.return; i !== null; ) {
          var o = i.tag;
          if ((o === 3 || o === 4) && i.stateNode.containerInfo === n) return;
          i = i.return;
        }
        for (; c !== null; ) {
          if (i = La(c), i === null) return;
          if (o = i.tag, o === 5 || o === 6 || o === 26 || o === 27) {
            e = u = i;
            continue l;
          }
          c = c.parentNode;
        }
      }
      e = e.return;
    }
    Rf(function() {
      var g = u, M = ei(a), O = [];
      l: {
        var b = fs.get(l);
        if (b !== void 0) {
          var p = Bn, Q = l;
          switch (l) {
            case "keypress":
              if (Rn(a) === 0) break l;
            case "keydown":
            case "keyup":
              p = Jd;
              break;
            case "focusin":
              Q = "focus", p = si;
              break;
            case "focusout":
              Q = "blur", p = si;
              break;
            case "beforeblur":
            case "afterblur":
              p = si;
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
              p = Yf;
              break;
            case "drag":
            case "dragend":
            case "dragenter":
            case "dragexit":
            case "dragleave":
            case "dragover":
            case "dragstart":
            case "drop":
              p = Gd;
              break;
            case "touchcancel":
            case "touchend":
            case "touchmove":
            case "touchstart":
              p = wd;
              break;
            case ns:
            case us:
            case is:
              p = Xd;
              break;
            case cs:
              p = kd;
              break;
            case "scroll":
            case "scrollend":
              p = qd;
              break;
            case "wheel":
              p = $d;
              break;
            case "copy":
            case "cut":
            case "paste":
              p = Qd;
              break;
            case "gotpointercapture":
            case "lostpointercapture":
            case "pointercancel":
            case "pointerdown":
            case "pointermove":
            case "pointerout":
            case "pointerover":
            case "pointerup":
              p = Gf;
              break;
            case "toggle":
            case "beforetoggle":
              p = Wd;
          }
          var J = (t & 4) !== 0, pl = !J && (l === "scroll" || l === "scrollend"), h = J ? b !== null ? b + "Capture" : null : b;
          J = [];
          for (var v = g, y; v !== null; ) {
            var N = v;
            if (y = N.stateNode, N = N.tag, N !== 5 && N !== 26 && N !== 27 || y === null || h === null || (N = xe(v, h), N != null && J.push(on(v, N, y))), pl) break;
            v = v.return;
          }
          0 < J.length && (b = new p(b, Q, null, a, M), O.push({
            event: b,
            listeners: J
          }));
        }
      }
      if ((t & 7) === 0) {
        l: {
          if (b = l === "mouseover" || l === "pointerover", p = l === "mouseout" || l === "pointerout", b && a !== ai && (Q = a.relatedTarget || a.fromElement) && (La(Q) || Q[Oe])) break l;
          if ((p || b) && (b = M.window === M ? M : (b = M.ownerDocument) ? b.defaultView || b.parentWindow : window, p ? (Q = a.relatedTarget || a.toElement, p = g, Q = Q ? La(Q) : null, Q !== null && (pl = H(Q), J = Q.tag, Q !== pl || J !== 5 && J !== 27 && J !== 6) && (Q = null)) : (p = null, Q = g), p !== Q)) {
            if (J = Yf, N = "onMouseLeave", h = "onMouseEnter", v = "mouse", (l === "pointerout" || l === "pointerover") && (J = Gf, N = "onPointerLeave", h = "onPointerEnter", v = "pointer"), pl = p == null ? b : Ue(p), y = Q == null ? b : Ue(Q), b = new J(N, v + "leave", p, a, M), b.target = pl, b.relatedTarget = y, N = null, La(M) === g && (J = new J(h, v + "enter", Q, a, M), J.target = y, J.relatedTarget = pl, N = J), pl = N, p && Q) t: {
              for (J = Fo, h = p, v = Q, y = 0, N = h; N; N = J(N)) y++;
              N = 0;
              for (var V = v; V; V = J(V)) N++;
              for (; 0 < y - N; ) h = J(h), y--;
              for (; 0 < N - y; ) v = J(v), N--;
              for (; y--; ) {
                if (h === v || v !== null && h === v.alternate) {
                  J = h;
                  break t;
                }
                h = J(h), v = J(v);
              }
              J = null;
            }
            else J = null;
            p !== null && jr(O, b, p, J, !1), Q !== null && pl !== null && jr(O, pl, Q, J, !0);
          }
        }
        l: {
          if (b = g ? Ue(g) : window, p = b.nodeName && b.nodeName.toLowerCase(), p === "select" || p === "input" && b.type === "file") var dl = wf;
          else if (Kf(b)) if (kf) dl = io;
          else {
            dl = no;
            var Z = eo;
          }
          else p = b.nodeName, !p || p.toLowerCase() !== "input" || b.type !== "checkbox" && b.type !== "radio" ? g && ti(g.elementType) && (dl = wf) : dl = uo;
          if (dl && (dl = dl(l, g))) {
            Jf(O, dl, a, M);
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
            yi = !1, as(O, a, M);
            break;
          case "selectionchange":
            if (fo) break;
          case "keydown":
          case "keyup":
            as(O, a, M);
        }
        var P;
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
        cl && (Xf && a.locale !== "ko" && (Fa || cl !== "onCompositionStart" ? cl === "onCompositionEnd" && Fa && (P = Cf()) : (ta = M, ii = "value" in ta ? ta.value : ta.textContent, Fa = !0)), Z = Au(g, cl), 0 < Z.length && (cl = new qf(cl, l, null, a, M), O.push({
          event: cl,
          listeners: Z
        }), P ? cl.data = P : (P = Vf(a), P !== null && (cl.data = P)))), (P = Id ? Pd(l, a) : lo(l, a)) && (cl = Au(g, "onBeforeInput"), 0 < cl.length && (Z = new qf("onBeforeInput", "beforeinput", null, a, M), O.push({
          event: Z,
          listeners: cl
        }), Z.data = P)), $o(O, l, g, a, M);
      }
      Mr(O, t);
    });
  }
  function on(l, t, a) {
    return {
      instance: l,
      listener: t,
      currentTarget: a
    };
  }
  function Au(l, t) {
    for (var a = t + "Capture", e = []; l !== null; ) {
      var n = l, u = n.stateNode;
      if (n = n.tag, n !== 5 && n !== 26 && n !== 27 || u === null || (n = xe(l, a), n != null && e.unshift(on(l, n, u)), n = xe(l, t), n != null && e.push(on(l, n, u))), l.tag === 3) return e;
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
  function jr(l, t, a, e, n) {
    for (var u = t._reactName, i = []; a !== null && a !== e; ) {
      var c = a, o = c.alternate, g = c.stateNode;
      if (c = c.tag, o !== null && o === e) break;
      c !== 5 && c !== 26 && c !== 27 || g === null || (o = g, n ? (g = xe(a, u), g != null && i.unshift(on(a, g, o))) : n || (g = xe(a, u), g != null && i.push(on(a, g, o)))), a = a.return;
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
  function _l(l, t, a, e, n, u) {
    switch (a) {
      case "children":
        typeof e == "string" ? t === "body" || t === "textarea" && e === "" || ka(l, e) : (typeof e == "number" || typeof e == "bigint") && t !== "body" && ka(l, "" + e);
        break;
      case "className":
        Dn(l, "class", e);
        break;
      case "tabIndex":
        Dn(l, "tabindex", e);
        break;
      case "dir":
      case "role":
      case "viewBox":
      case "width":
      case "height":
        Dn(l, a, e);
        break;
      case "style":
        xf(l, e, u);
        break;
      case "data":
        if (t !== "object") {
          Dn(l, "data", e);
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
        e = xn("" + e), l.setAttribute(a, e);
        break;
      case "action":
      case "formAction":
        if (typeof e == "function") {
          l.setAttribute(a, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
          break;
        } else typeof u == "function" && (a === "formAction" ? (t !== "input" && _l(l, t, "name", n.name, n, null), _l(l, t, "formEncType", n.formEncType, n, null), _l(l, t, "formMethod", n.formMethod, n, null), _l(l, t, "formTarget", n.formTarget, n, null)) : (_l(l, t, "encType", n.encType, n, null), _l(l, t, "method", n.method, n, null), _l(l, t, "target", n.target, n, null)));
        if (e == null || typeof e == "symbol" || typeof e == "boolean") {
          l.removeAttribute(a);
          break;
        }
        e = xn("" + e), l.setAttribute(a, e);
        break;
      case "onClick":
        e != null && (l.onclick = Ct);
        break;
      case "onScroll":
        e != null && nl("scroll", l);
        break;
      case "onScrollEnd":
        e != null && nl("scrollend", l);
        break;
      case "dangerouslySetInnerHTML":
        if (e != null) {
          if (typeof e != "object" || !("__html" in e)) throw Error(s(61));
          if (a = e.__html, a != null) {
            if (n.children != null) throw Error(s(60));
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
        a = xn("" + e), l.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", a);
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
        nl("beforetoggle", l), nl("toggle", l), On(l, "popover", e);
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
        On(l, "is", e);
        break;
      case "innerText":
      case "textContent":
        break;
      default:
        (!(2 < a.length) || a[0] !== "o" && a[0] !== "O" || a[1] !== "n" && a[1] !== "N") && (a = Bd.get(a) || a, On(l, a, e));
    }
  }
  function Xc(l, t, a, e, n, u) {
    switch (a) {
      case "style":
        xf(l, e, u);
        break;
      case "dangerouslySetInnerHTML":
        if (e != null) {
          if (typeof e != "object" || !("__html" in e)) throw Error(s(61));
          if (a = e.__html, a != null) {
            if (n.children != null) throw Error(s(60));
            l.innerHTML = a;
          }
        }
        break;
      case "children":
        typeof e == "string" ? ka(l, e) : (typeof e == "number" || typeof e == "bigint") && ka(l, "" + e);
        break;
      case "onScroll":
        e != null && nl("scroll", l);
        break;
      case "onScrollEnd":
        e != null && nl("scrollend", l);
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
          if (a[0] === "o" && a[1] === "n" && (n = a.endsWith("Capture"), t = a.slice(2, n ? a.length - 7 : void 0), u = l[Pl] || null, u = u != null ? u[a] : null, typeof u == "function" && l.removeEventListener(t, u, n), typeof e == "function")) {
            typeof u != "function" && u !== null && (a in l ? l[a] = null : l.hasAttribute(a) && l.removeAttribute(a)), l.addEventListener(t, e, n);
            break l;
          }
          a in l ? l[a] = e : e === !0 ? l.setAttribute(a, "") : On(l, a, e);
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
        nl("error", l), nl("load", l);
        var e = !1, n = !1, u;
        for (u in a) if (a.hasOwnProperty(u)) {
          var i = a[u];
          if (i != null) switch (u) {
            case "src":
              e = !0;
              break;
            case "srcSet":
              n = !0;
              break;
            case "children":
            case "dangerouslySetInnerHTML":
              throw Error(s(137, t));
            default:
              _l(l, t, u, i, a, null);
          }
        }
        n && _l(l, t, "srcSet", a.srcSet, a, null), e && _l(l, t, "src", a.src, a, null);
        return;
      case "input":
        nl("invalid", l);
        var c = u = i = n = null, o = null, g = null;
        for (e in a) if (a.hasOwnProperty(e)) {
          var M = a[e];
          if (M != null) switch (e) {
            case "name":
              n = M;
              break;
            case "type":
              i = M;
              break;
            case "checked":
              o = M;
              break;
            case "defaultChecked":
              g = M;
              break;
            case "value":
              u = M;
              break;
            case "defaultValue":
              c = M;
              break;
            case "children":
            case "dangerouslySetInnerHTML":
              if (M != null) throw Error(s(137, t));
              break;
            default:
              _l(l, t, e, M, a, null);
          }
        }
        jf(l, u, c, o, g, i, n, !1);
        return;
      case "select":
        nl("invalid", l), e = i = u = null;
        for (n in a) if (a.hasOwnProperty(n) && (c = a[n], c != null)) switch (n) {
          case "value":
            u = c;
            break;
          case "defaultValue":
            i = c;
            break;
          case "multiple":
            e = c;
          default:
            _l(l, t, n, c, a, null);
        }
        t = u, a = i, l.multiple = !!e, t != null ? wa(l, !!e, t, !1) : a != null && wa(l, !!e, a, !0);
        return;
      case "textarea":
        nl("invalid", l), u = n = e = null;
        for (i in a) if (a.hasOwnProperty(i) && (c = a[i], c != null)) switch (i) {
          case "value":
            e = c;
            break;
          case "defaultValue":
            n = c;
            break;
          case "children":
            u = c;
            break;
          case "dangerouslySetInnerHTML":
            if (c != null) throw Error(s(91));
            break;
          default:
            _l(l, t, i, c, a, null);
        }
        Df(l, e, n, u);
        return;
      case "option":
        for (o in a) if (a.hasOwnProperty(o) && (e = a[o], e != null)) switch (o) {
          case "selected":
            l.selected = e && typeof e != "function" && typeof e != "symbol";
            break;
          default:
            _l(l, t, o, e, a, null);
        }
        return;
      case "dialog":
        nl("beforetoggle", l), nl("toggle", l), nl("cancel", l), nl("close", l);
        break;
      case "iframe":
      case "object":
        nl("load", l);
        break;
      case "video":
      case "audio":
        for (e = 0; e < dn.length; e++) nl(dn[e], l);
        break;
      case "image":
        nl("error", l), nl("load", l);
        break;
      case "details":
        nl("toggle", l);
        break;
      case "embed":
      case "source":
      case "link":
        nl("error", l), nl("load", l);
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
          for (M in a) a.hasOwnProperty(M) && (e = a[M], e !== void 0 && Xc(l, t, M, e, a, void 0));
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
        var n = null, u = null, i = null, c = null, o = null, g = null, M = null;
        for (p in a) {
          var O = a[p];
          if (a.hasOwnProperty(p) && O != null) switch (p) {
            case "checked":
              break;
            case "value":
              break;
            case "defaultValue":
              o = O;
            default:
              e.hasOwnProperty(p) || _l(l, t, p, null, e, O);
          }
        }
        for (var b in e) {
          var p = e[b];
          if (O = a[b], e.hasOwnProperty(b) && (p != null || O != null)) switch (b) {
            case "type":
              u = p;
              break;
            case "name":
              n = p;
              break;
            case "checked":
              g = p;
              break;
            case "defaultChecked":
              M = p;
              break;
            case "value":
              i = p;
              break;
            case "defaultValue":
              c = p;
              break;
            case "children":
            case "dangerouslySetInnerHTML":
              if (p != null) throw Error(s(137, t));
              break;
            default:
              p !== O && _l(l, t, b, p, e, O);
          }
        }
        Pu(l, i, c, o, g, M, u, n);
        return;
      case "select":
        p = i = c = b = null;
        for (u in a) if (o = a[u], a.hasOwnProperty(u) && o != null) switch (u) {
          case "value":
            break;
          case "multiple":
            p = o;
          default:
            e.hasOwnProperty(u) || _l(l, t, u, null, e, o);
        }
        for (n in e) if (u = e[n], o = a[n], e.hasOwnProperty(n) && (u != null || o != null)) switch (n) {
          case "value":
            b = u;
            break;
          case "defaultValue":
            c = u;
            break;
          case "multiple":
            i = u;
          default:
            u !== o && _l(l, t, n, u, e, o);
        }
        t = c, a = i, e = p, b != null ? wa(l, !!a, b, !1) : !!e != !!a && (t != null ? wa(l, !!a, t, !0) : wa(l, !!a, a ? [] : "", !1));
        return;
      case "textarea":
        p = b = null;
        for (c in a) if (n = a[c], a.hasOwnProperty(c) && n != null && !e.hasOwnProperty(c)) switch (c) {
          case "value":
            break;
          case "children":
            break;
          default:
            _l(l, t, c, null, e, n);
        }
        for (i in e) if (n = e[i], u = a[i], e.hasOwnProperty(i) && (n != null || u != null)) switch (i) {
          case "value":
            b = n;
            break;
          case "defaultValue":
            p = n;
            break;
          case "children":
            break;
          case "dangerouslySetInnerHTML":
            if (n != null) throw Error(s(91));
            break;
          default:
            n !== u && _l(l, t, i, n, e, u);
        }
        Of(l, b, p);
        return;
      case "option":
        for (var Q in a) if (b = a[Q], a.hasOwnProperty(Q) && b != null && !e.hasOwnProperty(Q)) switch (Q) {
          case "selected":
            l.selected = !1;
            break;
          default:
            _l(l, t, Q, null, e, b);
        }
        for (o in e) if (b = e[o], p = a[o], e.hasOwnProperty(o) && b !== p && (b != null || p != null)) switch (o) {
          case "selected":
            l.selected = b && typeof b != "function" && typeof b != "symbol";
            break;
          default:
            _l(l, t, o, b, e, p);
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
        for (var J in a) b = a[J], a.hasOwnProperty(J) && b != null && !e.hasOwnProperty(J) && _l(l, t, J, null, e, b);
        for (g in e) if (b = e[g], p = a[g], e.hasOwnProperty(g) && b !== p && (b != null || p != null)) switch (g) {
          case "children":
          case "dangerouslySetInnerHTML":
            if (b != null) throw Error(s(137, t));
            break;
          default:
            _l(l, t, g, b, e, p);
        }
        return;
      default:
        if (ti(t)) {
          for (var pl in a) b = a[pl], a.hasOwnProperty(pl) && b !== void 0 && !e.hasOwnProperty(pl) && Xc(l, t, pl, void 0, e, b);
          for (M in e) b = e[M], p = a[M], !e.hasOwnProperty(M) || b === p || b === void 0 && p === void 0 || Xc(l, t, M, b, e, p);
          return;
        }
    }
    for (var h in a) b = a[h], a.hasOwnProperty(h) && b != null && !e.hasOwnProperty(h) && _l(l, t, h, null, e, b);
    for (O in e) b = e[O], p = a[O], !e.hasOwnProperty(O) || b === p || b == null && p == null || _l(l, t, O, b, e, p);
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
        var n = a[e], u = n.transferSize, i = n.initiatorType, c = n.duration;
        if (u && c && Ur(i)) {
          for (i = 0, c = n.responseEnd, e += 1; e < a.length; e++) {
            var o = a[e], g = o.startTime;
            if (g > c) break;
            var M = o.transferSize, O = o.initiatorType;
            M && Ur(O) && (o = o.responseEnd, i += M * (o < c ? 1 : (c - g) / (o - g)));
          }
          if (--e, t += 8 * (u + i) / (n.duration / 1e3), l++, 10 < l) break;
        }
      }
      if (0 < l) return t / l / 1e6;
    }
    return navigator.connection && (l = navigator.connection.downlink, typeof l == "number") ? l : 5;
  }
  var Qc = null, Zc = null;
  function Nu(l) {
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
  var Rr = typeof setTimeout == "function" ? setTimeout : void 0, ev = typeof clearTimeout == "function" ? clearTimeout : void 0, Cr = typeof Promise == "function" ? Promise : void 0, nv = typeof queueMicrotask == "function" ? queueMicrotask : typeof Cr < "u" ? function(l) {
    return Cr.resolve(null).then(l).catch(uv);
  } : Rr;
  function uv(l) {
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
      var n = a.nextSibling;
      if (l.removeChild(a), n && n.nodeType === 8) if (a = n.data, a === "/$" || a === "/&") {
        if (e === 0) {
          l.removeChild(n), Me(t);
          return;
        }
        e--;
      } else if (a === "$" || a === "$?" || a === "$~" || a === "$!" || a === "&") e++;
      else if (a === "html") vn(l.ownerDocument.documentElement);
      else if (a === "head") {
        a = l.ownerDocument.head, vn(a);
        for (var u = a.firstChild; u; ) {
          var i = u.nextSibling, c = u.nodeName;
          u[De] || c === "SCRIPT" || c === "STYLE" || c === "LINK" && u.rel.toLowerCase() === "stylesheet" || a.removeChild(u), u = i;
        }
      } else a === "body" && vn(l.ownerDocument.body);
      a = n;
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
          Kc(a), Fu(a);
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
      var n = a;
      if (l.nodeName.toLowerCase() !== t.toLowerCase()) {
        if (!e && (l.nodeName !== "INPUT" || l.type !== "hidden")) break;
      } else if (e) {
        if (!l[De]) switch (t) {
          case "meta":
            if (!l.hasAttribute("itemprop")) break;
            return l;
          case "link":
            if (u = l.getAttribute("rel"), u === "stylesheet" && l.hasAttribute("data-precedence")) break;
            if (u !== n.rel || l.getAttribute("href") !== (n.href == null || n.href === "" ? null : n.href) || l.getAttribute("crossorigin") !== (n.crossOrigin == null ? null : n.crossOrigin) || l.getAttribute("title") !== (n.title == null ? null : n.title)) break;
            return l;
          case "style":
            if (l.hasAttribute("data-precedence")) break;
            return l;
          case "script":
            if (u = l.getAttribute("src"), (u !== (n.src == null ? null : n.src) || l.getAttribute("type") !== (n.type == null ? null : n.type) || l.getAttribute("crossorigin") !== (n.crossOrigin == null ? null : n.crossOrigin)) && u && l.hasAttribute("async") && !l.hasAttribute("itemprop")) break;
            return l;
          default:
            return l;
        }
      } else if (t === "input" && l.type === "hidden") {
        var u = n.name == null ? null : "" + n.name;
        if (n.type === "hidden" && l.getAttribute("name") === u) return l;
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
    switch (t = Nu(a), l) {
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
  function vn(l) {
    for (var t = l.attributes; t.length; ) l.removeAttributeNode(t[0]);
    Fu(l);
  }
  var Mt = /* @__PURE__ */ new Map(), Zr = /* @__PURE__ */ new Set();
  function ju(l) {
    return typeof l.getRootNode == "function" ? l.getRootNode() : l.nodeType === 9 ? l : l.ownerDocument;
  }
  var It = T.d;
  T.d = {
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
    var l = It.f(), t = Su();
    return l || t;
  }
  function rv(l) {
    var t = Va(l);
    t !== null && t.tag === 5 && t.type === "form" ? c0(t) : It.r(l);
  }
  var ze = typeof document > "u" ? null : document;
  function Lr(l, t, a) {
    var e = ze;
    if (e && typeof t == "string" && t) {
      var n = yt(t);
      n = 'link[rel="' + l + '"][href="' + n + '"]', typeof a == "string" && (n += '[crossorigin="' + a + '"]'), Zr.has(n) || (Zr.add(n), l = {
        rel: l,
        crossOrigin: a,
        href: t
      }, e.querySelector(n) === null && (t = e.createElement("link"), Wl(t, "link", l), Vl(t), e.head.appendChild(t)));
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
    var e = ze;
    if (e && l && t) {
      var n = 'link[rel="preload"][as="' + yt(t) + '"]';
      t === "image" && a && a.imageSrcSet ? (n += '[imagesrcset="' + yt(a.imageSrcSet) + '"]', typeof a.imageSizes == "string" && (n += '[imagesizes="' + yt(a.imageSizes) + '"]')) : n += '[href="' + yt(l) + '"]';
      var u = n;
      switch (t) {
        case "style":
          u = Ee(l);
          break;
        case "script":
          u = Te(l);
      }
      Mt.has(u) || (l = B({
        rel: "preload",
        href: t === "image" && a && a.imageSrcSet ? void 0 : l,
        as: t
      }, a), Mt.set(u, l), e.querySelector(n) !== null || t === "style" && e.querySelector(mn(u)) || t === "script" && e.querySelector(hn(u)) || (t = e.createElement("link"), Wl(t, "link", l), Vl(t), e.head.appendChild(t)));
    }
  }
  function mv(l, t) {
    It.m(l, t);
    var a = ze;
    if (a && l) {
      var e = t && typeof t.as == "string" ? t.as : "script", n = 'link[rel="modulepreload"][as="' + yt(e) + '"][href="' + yt(l) + '"]', u = n;
      switch (e) {
        case "audioworklet":
        case "paintworklet":
        case "serviceworker":
        case "sharedworker":
        case "worker":
        case "script":
          u = Te(l);
      }
      if (!Mt.has(u) && (l = B({
        rel: "modulepreload",
        href: l
      }, t), Mt.set(u, l), a.querySelector(n) === null)) {
        switch (e) {
          case "audioworklet":
          case "paintworklet":
          case "serviceworker":
          case "sharedworker":
          case "worker":
          case "script":
            if (a.querySelector(hn(u))) return;
        }
        e = a.createElement("link"), Wl(e, "link", l), Vl(e), a.head.appendChild(e);
      }
    }
  }
  function hv(l, t, a) {
    It.S(l, t, a);
    var e = ze;
    if (e && l) {
      var n = Ka(e).hoistableStyles, u = Ee(l);
      t = t || "default";
      var i = n.get(u);
      if (!i) {
        var c = {
          loading: 0,
          preload: null
        };
        if (i = e.querySelector(mn(u))) c.loading = 5;
        else {
          l = B({
            rel: "stylesheet",
            href: l,
            "data-precedence": t
          }, a), (a = Mt.get(u)) && $c(l, a);
          var o = i = e.createElement("link");
          Vl(o), Wl(o, "link", l), o._p = new Promise(function(g, M) {
            o.onload = g, o.onerror = M;
          }), o.addEventListener("load", function() {
            c.loading |= 1;
          }), o.addEventListener("error", function() {
            c.loading |= 2;
          }), c.loading |= 4, Ou(i, t, e);
        }
        i = {
          type: "stylesheet",
          instance: i,
          count: 1,
          state: c
        }, n.set(u, i);
      }
    }
  }
  function yv(l, t) {
    It.X(l, t);
    var a = ze;
    if (a && l) {
      var e = Ka(a).hoistableScripts, n = Te(l), u = e.get(n);
      u || (u = a.querySelector(hn(n)), u || (l = B({
        src: l,
        async: !0
      }, t), (t = Mt.get(n)) && Wc(l, t), u = a.createElement("script"), Vl(u), Wl(u, "link", l), a.head.appendChild(u)), u = {
        type: "script",
        instance: u,
        count: 1,
        state: null
      }, e.set(n, u));
    }
  }
  function gv(l, t) {
    It.M(l, t);
    var a = ze;
    if (a && l) {
      var e = Ka(a).hoistableScripts, n = Te(l), u = e.get(n);
      u || (u = a.querySelector(hn(n)), u || (l = B({
        src: l,
        async: !0,
        type: "module"
      }, t), (t = Mt.get(n)) && Wc(l, t), u = a.createElement("script"), Vl(u), Wl(u, "link", l), a.head.appendChild(u)), u = {
        type: "script",
        instance: u,
        count: 1,
        state: null
      }, e.set(n, u));
    }
  }
  function Vr(l, t, a, e) {
    var n = (n = al.current) ? ju(n) : null;
    if (!n) throw Error(s(446));
    switch (l) {
      case "meta":
      case "title":
        return null;
      case "style":
        return typeof a.precedence == "string" && typeof a.href == "string" ? (t = Ee(a.href), a = Ka(n).hoistableStyles, e = a.get(t), e || (e = {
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
          var u = Ka(n).hoistableStyles, i = u.get(l);
          if (i || (n = n.ownerDocument || n, i = {
            type: "stylesheet",
            instance: null,
            count: 0,
            state: {
              loading: 0,
              preload: null
            }
          }, u.set(l, i), (u = n.querySelector(mn(l))) && !u._p && (i.instance = u, i.state.loading = 5), Mt.has(l) || (a = {
            rel: "preload",
            as: "style",
            href: a.href,
            crossOrigin: a.crossOrigin,
            integrity: a.integrity,
            media: a.media,
            hrefLang: a.hrefLang,
            referrerPolicy: a.referrerPolicy
          }, Mt.set(l, a), u || bv(n, l, a, i.state))), t && e === null) throw Error(s(528, ""));
          return i;
        }
        if (t && e !== null) throw Error(s(529, ""));
        return null;
      case "script":
        return t = a.async, a = a.src, typeof a == "string" && t && typeof t != "function" && typeof t != "symbol" ? (t = Te(a), a = Ka(n).hoistableScripts, e = a.get(t), e || (e = {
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
  function mn(l) {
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
  function hn(l) {
    return "script[async]" + l;
  }
  function Jr(l, t, a) {
    if (t.count++, t.instance === null) switch (t.type) {
      case "style":
        var e = l.querySelector('style[data-href~="' + yt(a.href) + '"]');
        if (e) return t.instance = e, Vl(e), e;
        var n = B({}, a, {
          "data-href": a.href,
          "data-precedence": a.precedence,
          href: null,
          precedence: null
        });
        return e = (l.ownerDocument || l).createElement("style"), Vl(e), Wl(e, "style", n), Ou(e, a.precedence, l), t.instance = e;
      case "stylesheet":
        n = Ee(a.href);
        var u = l.querySelector(mn(n));
        if (u) return t.state.loading |= 4, t.instance = u, Vl(u), u;
        e = Kr(a), (n = Mt.get(n)) && $c(e, n), u = (l.ownerDocument || l).createElement("link"), Vl(u);
        var i = u;
        return i._p = new Promise(function(c, o) {
          i.onload = c, i.onerror = o;
        }), Wl(u, "link", e), t.state.loading |= 4, Ou(u, a.precedence, l), t.instance = u;
      case "script":
        return u = Te(a.src), (n = l.querySelector(hn(u))) ? (t.instance = n, Vl(n), n) : (e = a, (n = Mt.get(u)) && (e = B({}, a), Wc(e, n)), l = l.ownerDocument || l, n = l.createElement("script"), Vl(n), Wl(n, "link", e), l.head.appendChild(n), t.instance = n);
      case "void":
        return null;
      default:
        throw Error(s(443, t.type));
    }
    else t.type === "stylesheet" && (t.state.loading & 4) === 0 && (e = t.instance, t.state.loading |= 4, Ou(e, a.precedence, l));
    return t.instance;
  }
  function Ou(l, t, a) {
    for (var e = a.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'), n = e.length ? e[e.length - 1] : null, u = n, i = 0; i < e.length; i++) {
      var c = e[i];
      if (c.dataset.precedence === t) u = c;
      else if (u !== n) break;
    }
    u ? u.parentNode.insertBefore(l, u.nextSibling) : (t = a.nodeType === 9 ? a.head : a, t.insertBefore(l, t.firstChild));
  }
  function $c(l, t) {
    l.crossOrigin ??= t.crossOrigin, l.referrerPolicy ??= t.referrerPolicy, l.title ??= t.title;
  }
  function Wc(l, t) {
    l.crossOrigin ??= t.crossOrigin, l.referrerPolicy ??= t.referrerPolicy, l.integrity ??= t.integrity;
  }
  var Du = null;
  function wr(l, t, a) {
    if (Du === null) {
      var e = /* @__PURE__ */ new Map(), n = Du = /* @__PURE__ */ new Map();
      n.set(a, e);
    } else n = Du, e = n.get(a), e || (e = /* @__PURE__ */ new Map(), n.set(a, e));
    if (e.has(l)) return e;
    for (e.set(l, null), a = a.getElementsByTagName(l), n = 0; n < a.length; n++) {
      var u = a[n];
      if (!(u[De] || u[Jl] || l === "link" && u.getAttribute("rel") === "stylesheet") && u.namespaceURI !== "http://www.w3.org/2000/svg") {
        var i = u.getAttribute(t) || "";
        i = l + i;
        var c = e.get(i);
        c ? c.push(u) : e.set(i, [u]);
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
        var n = Ee(e.href), u = t.querySelector(mn(n));
        if (u) {
          t = u._p, t !== null && typeof t == "object" && typeof t.then == "function" && (l.count++, l = Uu.bind(l), t.then(l, l)), a.state.loading |= 4, a.instance = u, Vl(u);
          return;
        }
        u = t.ownerDocument || t, e = Kr(e), (n = Mt.get(n)) && $c(e, n), u = u.createElement("link"), Vl(u);
        var i = u;
        i._p = new Promise(function(c, o) {
          i.onload = c, i.onerror = o;
        }), Wl(u, "link", e), a.instance = u;
      }
      l.stylesheets === null && (l.stylesheets = /* @__PURE__ */ new Map()), l.stylesheets.set(a, t), (t = a.state.preload) && (a.state.loading & 3) === 0 && (l.count++, a = Uu.bind(l), t.addEventListener("load", a), t.addEventListener("error", a));
    }
  }
  var Fc = 0;
  function pv(l, t) {
    return l.stylesheets && l.count === 0 && Hu(l, l.stylesheets), 0 < l.count || 0 < l.imgCount ? function(a) {
      var e = setTimeout(function() {
        if (l.stylesheets && Hu(l, l.stylesheets), l.unsuspend) {
          var u = l.unsuspend;
          l.unsuspend = null, u();
        }
      }, 6e4 + t);
      0 < l.imgBytes && Fc === 0 && (Fc = 62500 * tv());
      var n = setTimeout(function() {
        if (l.waitingForImages = !1, l.count === 0 && (l.stylesheets && Hu(l, l.stylesheets), l.unsuspend)) {
          var u = l.unsuspend;
          l.unsuspend = null, u();
        }
      }, (l.imgBytes > Fc ? 50 : 800) + t);
      return l.unsuspend = a, function() {
        l.unsuspend = null, clearTimeout(e), clearTimeout(n);
      };
    } : null;
  }
  function Uu() {
    if (this.count--, this.count === 0 && (this.imgCount === 0 || !this.waitingForImages)) {
      if (this.stylesheets) Hu(this, this.stylesheets);
      else if (this.unsuspend) {
        var l = this.unsuspend;
        this.unsuspend = null, l();
      }
    }
  }
  var xu = null;
  function Hu(l, t) {
    l.stylesheets = null, l.unsuspend !== null && (l.count++, xu = /* @__PURE__ */ new Map(), t.forEach(zv, l), xu = null, Uu.call(l));
  }
  function zv(l, t) {
    if (!(t.state.loading & 4)) {
      var a = xu.get(l);
      if (a) var e = a.get(null);
      else {
        a = /* @__PURE__ */ new Map(), xu.set(l, a);
        for (var n = l.querySelectorAll("link[data-precedence],style[data-precedence]"), u = 0; u < n.length; u++) {
          var i = n[u];
          (i.nodeName === "LINK" || i.getAttribute("media") !== "not all") && (a.set(i.dataset.precedence, i), e = i);
        }
        e && a.set(null, e);
      }
      n = t.instance, i = n.getAttribute("data-precedence"), u = a.get(i) || e, u === e && a.set(null, n), a.set(i, n), this.count++, e = Uu.bind(this), n.addEventListener("load", e), n.addEventListener("error", e), u ? u.parentNode.insertBefore(n, u.nextSibling) : (l = l.nodeType === 9 ? l.head : l, l.insertBefore(n, l.firstChild)), t.state.loading |= 4;
    }
  }
  var yn = {
    $$typeof: fl,
    Provider: null,
    Consumer: null,
    _currentValue: q,
    _currentValue2: q,
    _threadCount: 0
  };
  function Ev(l, t, a, e, n, u, i, c, o) {
    this.tag = 1, this.containerInfo = l, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = ku(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = ku(0), this.hiddenUpdates = ku(null), this.identifierPrefix = e, this.onUncaughtError = n, this.onCaughtError = u, this.onRecoverableError = i, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = o, this.incompleteTransitions = /* @__PURE__ */ new Map();
  }
  function Tv(l, t, a, e, n, u, i, c, o, g, M, O) {
    return l = new Ev(l, t, a, i, o, g, M, O, c), t = 1, u === !0 && (t |= 24), u = rt(3, null, null, t), l.current = u, u.stateNode = l, t = Ui(), t.refCount++, l.pooledCache = t, t.refCount++, u.memoizedState = {
      element: e,
      isDehydrated: a,
      cache: t
    }, Ci(u), l;
  }
  function Mv(l) {
    return l ? (l = te, l) : te;
  }
  function Wr(l, t, a, e, n, u) {
    n = Mv(n), e.context === null ? e.context = n : e.pendingContext = n, e = Ya(t), e.payload = { element: a }, u = u === void 0 ? null : u, u !== null && (e.callback = u), a = qa(l, e, t), a !== null && (ut(a, l, t), we(a, l, t));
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
      t !== null && ut(t, l, 67108864), Ic(l, 67108864);
    }
  }
  function Pr(l) {
    if (l.tag === 13 || l.tag === 31) {
      var t = Et();
      t = bf(t);
      var a = ja(l, t);
      a !== null && ut(a, l, t), Ic(l, t);
    }
  }
  var Ru = !0;
  function Av(l, t, a, e) {
    var n = R.T;
    R.T = null;
    var u = T.p;
    try {
      T.p = 2, Pc(l, t, a, e);
    } finally {
      T.p = u, R.T = n;
    }
  }
  function Nv(l, t, a, e) {
    var n = R.T;
    R.T = null;
    var u = T.p;
    try {
      T.p = 8, Pc(l, t, a, e);
    } finally {
      T.p = u, R.T = n;
    }
  }
  function Pc(l, t, a, e) {
    if (Ru) {
      var n = lf(e);
      if (n === null) Gc(l, t, e, Cu, a), td(l, e);
      else if (Ov(n, l, t, a, e)) e.stopPropagation();
      else if (td(l, e), t & 4 && -1 < jv.indexOf(l)) {
        for (; n !== null; ) {
          var u = Va(n);
          if (u !== null) switch (u.tag) {
            case 3:
              if (u = u.stateNode, u.current.memoizedState.isDehydrated) {
                var i = Ea(u.pendingLanes);
                if (i !== 0) {
                  var c = u;
                  for (c.pendingLanes |= 2, c.entangledLanes |= 2; i; ) {
                    var o = 1 << 31 - ft(i);
                    c.entanglements[1] |= o, i &= ~o;
                  }
                  Ft(u), (ml & 6) === 0 && (gu = it() + 500, rn(0, !1));
                }
              }
              break;
            case 31:
            case 13:
              c = ja(u, 2), c !== null && ut(c, u, 2), Su(), Ic(u, 2);
          }
          if (u = lf(e), u === null && Gc(l, t, e, Cu, a), u === n) break;
          n = u;
        }
        n !== null && e.stopPropagation();
      } else Gc(l, t, e, null, a);
    }
  }
  function lf(l) {
    return l = ei(l), tf(l);
  }
  var Cu = null;
  function tf(l) {
    if (Cu = null, l = La(l), l !== null) {
      var t = H(l);
      if (t === null) l = null;
      else {
        var a = t.tag;
        if (a === 13) {
          if (l = E(t), l !== null) return l;
          l = null;
        } else if (a === 31) {
          if (l = D(t), l !== null) return l;
          l = null;
        } else if (a === 3) {
          if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
          l = null;
        } else t !== l && (l = null);
      }
    }
    return Cu = l, null;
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
          case En:
          case pd:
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
  var af = !1, ga = null, ba = null, Sa = null, gn = /* @__PURE__ */ new Map(), bn = /* @__PURE__ */ new Map(), _a = [], jv = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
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
        gn.delete(t.pointerId);
        break;
      case "gotpointercapture":
      case "lostpointercapture":
        bn.delete(t.pointerId);
    }
  }
  function Sn(l, t, a, e, n, u) {
    return l === null || l.nativeEvent !== u ? (l = {
      blockedOn: t,
      domEventName: a,
      eventSystemFlags: e,
      nativeEvent: u,
      targetContainers: [n]
    }, t !== null && (t = Va(t), t !== null && Ir(t)), l) : (l.eventSystemFlags |= e, t = l.targetContainers, n !== null && t.indexOf(n) === -1 && t.push(n), l);
  }
  function Ov(l, t, a, e, n) {
    switch (t) {
      case "focusin":
        return ga = Sn(ga, l, t, a, e, n), !0;
      case "dragenter":
        return ba = Sn(ba, l, t, a, e, n), !0;
      case "mouseover":
        return Sa = Sn(Sa, l, t, a, e, n), !0;
      case "pointerover":
        var u = n.pointerId;
        return gn.set(u, Sn(gn.get(u) || null, l, t, a, e, n)), !0;
      case "gotpointercapture":
        return u = n.pointerId, bn.set(u, Sn(bn.get(u) || null, l, t, a, e, n)), !0;
    }
    return !1;
  }
  function ad(l) {
    var t = La(l.target);
    if (t !== null) {
      var a = H(t);
      if (a !== null) {
        if (t = a.tag, t === 13) {
          if (t = E(a), t !== null) {
            l.blockedOn = t, _f(l.priority, function() {
              Pr(a);
            });
            return;
          }
        } else if (t === 31) {
          if (t = D(a), t !== null) {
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
  function Bu(l) {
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
    Bu(l) && a.delete(t);
  }
  function Dv() {
    af = !1, ga !== null && Bu(ga) && (ga = null), ba !== null && Bu(ba) && (ba = null), Sa !== null && Bu(Sa) && (Sa = null), gn.forEach(ed), bn.forEach(ed);
  }
  function Yu(l, t) {
    l.blockedOn === t && (l.blockedOn = null, af || (af = !0, m.unstable_scheduleCallback(m.unstable_NormalPriority, Dv)));
  }
  var qu = null;
  function nd(l) {
    qu !== l && (qu = l, m.unstable_scheduleCallback(m.unstable_NormalPriority, function() {
      qu === l && (qu = null);
      for (var t = 0; t < l.length; t += 3) {
        var a = l[t], e = l[t + 1], n = l[t + 2];
        if (typeof e != "function") {
          if (tf(e || a) === null) continue;
          break;
        }
        var u = Va(a);
        u !== null && (l.splice(t, 3), t -= 3, tc(u, {
          pending: !0,
          data: n,
          method: a.method,
          action: e
        }, e, n));
      }
    }));
  }
  function Me(l) {
    function t(o) {
      return Yu(o, l);
    }
    ga !== null && Yu(ga, l), ba !== null && Yu(ba, l), Sa !== null && Yu(Sa, l), gn.forEach(t), bn.forEach(t);
    for (var a = 0; a < _a.length; a++) {
      var e = _a[a];
      e.blockedOn === l && (e.blockedOn = null);
    }
    for (; 0 < _a.length && (a = _a[0], a.blockedOn === null); ) ad(a), a.blockedOn === null && _a.shift();
    if (a = (l.ownerDocument || l).$$reactFormReplay, a != null) for (e = 0; e < a.length; e += 3) {
      var n = a[e], u = a[e + 1], i = n[Pl] || null;
      if (typeof u == "function") i || nd(a);
      else if (i) {
        var c = null;
        if (u && u.hasAttribute("formAction")) {
          if (n = u, i = u[Pl] || null) c = i.formAction;
          else if (tf(n) !== null) continue;
        } else c = i.action;
        typeof c == "function" ? a[e + 1] = c : (a.splice(e, 3), e -= 3), nd(a);
      }
    }
  }
  function Uv() {
    function l(u) {
      u.canIntercept && u.info === "react-transition" && u.intercept({
        handler: function() {
          return new Promise(function(i) {
            return n = i;
          });
        },
        focusReset: "manual",
        scroll: "manual"
      });
    }
    function t() {
      n !== null && (n(), n = null), e || setTimeout(a, 20);
    }
    function a() {
      if (!e && !navigation.transition) {
        var u = navigation.currentEntry;
        u && u.url != null && navigation.navigate(u.url, {
          state: u.getState(),
          info: "react-transition",
          history: "replace"
        });
      }
    }
    if (typeof navigation == "object") {
      var e = !1, n = null;
      return navigation.addEventListener("navigate", l), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(a, 100), function() {
        e = !0, navigation.removeEventListener("navigate", l), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), n !== null && (n(), n = null);
      };
    }
  }
  function ef(l) {
    this._internalRoot = l;
  }
  nf.prototype.render = ef.prototype.render = function(l) {
    var t = this._internalRoot;
    if (t === null) throw Error(s(409));
    var a = t.current;
    Wr(a, Et(), l, t, null, null);
  }, nf.prototype.unmount = ef.prototype.unmount = function() {
    var l = this._internalRoot;
    if (l !== null) {
      this._internalRoot = null;
      var t = l.containerInfo;
      Wr(l.current, 2, null, l, null, null), Su(), t[Oe] = null;
    }
  };
  function nf(l) {
    this._internalRoot = l;
  }
  nf.prototype.unstable_scheduleHydration = function(l) {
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
  var ud = _.version;
  if (ud !== "19.2.8") throw Error(s(527, ud, "19.2.8"));
  T.findDOMNode = function(l) {
    var t = l._reactInternals;
    if (t === void 0)
      throw typeof l.render == "function" ? Error(s(188)) : (l = Object.keys(l).join(","), Error(s(268, l)));
    return l = z(t), l = l !== null ? x(l) : null, l = l === null ? null : l.stateNode, l;
  };
  var xv = {
    bundleType: 0,
    version: "19.2.8",
    rendererPackageName: "react-dom",
    currentDispatcherRef: R,
    reconcilerVersion: "19.2.8"
  };
  if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
    var Gu = __REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (!Gu.isDisabled && Gu.supportsFiber) try {
      Ne = Gu.inject(xv), ct = Gu;
    } catch {
    }
  }
  f.createRoot = function(l, t) {
    if (!U(l)) throw Error(s(299));
    var a = !1, e = "", n = No, u = jo, i = Oo;
    return t != null && (t.unstable_strictMode === !0 && (a = !0), t.identifierPrefix !== void 0 && (e = t.identifierPrefix), t.onUncaughtError !== void 0 && (n = t.onUncaughtError), t.onCaughtError !== void 0 && (u = t.onCaughtError), t.onRecoverableError !== void 0 && (i = t.onRecoverableError)), t = Tv(l, 1, !1, null, null, a, e, null, n, u, i, Uv), l[Oe] = t.current, Ar(l), new ef(t);
  };
})), Jv = /* @__PURE__ */ Ht(((f, m) => {
  function _() {
    if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
      try {
        __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(_);
      } catch (S) {
        console.error(S);
      }
  }
  _(), m.exports = Kv();
})), wv = /* @__PURE__ */ Ht(((f) => {
  var m = Symbol.for("react.transitional.element"), _ = Symbol.for("react.fragment");
  function S(s, U, H) {
    var E = null;
    if (H !== void 0 && (E = "" + H), U.key !== void 0 && (E = "" + U.key), "key" in U) {
      H = {};
      for (var D in U) D !== "key" && (H[D] = U[D]);
    } else H = U;
    return U = H.ref, {
      $$typeof: m,
      type: s,
      key: E,
      ref: U !== void 0 ? U : null,
      props: H
    };
  }
  f.Fragment = _, f.jsx = S, f.jsxs = S;
})), kv = /* @__PURE__ */ Ht(((f, m) => {
  m.exports = wv();
})), $v = Jv(), G = /* @__PURE__ */ Gv(cf()), r = kv(), Wv = 1, od = (0, G.createContext)(null);
function mm({ knopf: f, children: m }) {
  const [_, S] = (0, G.useState)([]), s = (0, G.useCallback)((E) => (S((D) => [...D, E]), () => S((D) => D.filter((j) => j !== E))), []), U = _.length > 0 ? Math.min(..._) : null, H = (0, G.useMemo)(() => ({
    knopf: f,
    erster: U,
    anmelden: s
  }), [
    f,
    U,
    s
  ]);
  return /* @__PURE__ */ (0, r.jsxs)(od.Provider, {
    value: H,
    children: [U === null && /* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-kopf__vorne ara-kopf__vorne--allein",
      children: f
    }), m]
  });
}
function hm({ titel: f, beschreibung: m, werkzeuge: _, aktionen: S, vorne: s, mittig: U = !1, ebene: H = 1 }) {
  const E = H === 2 ? "h2" : "h1", D = (0, G.useRef)(null), j = Fv(D, U), z = (0, G.useContext)(od), [x] = (0, G.useState)(() => Wv++), B = z?.anmelden, k = !U && s === void 0 && !!B;
  (0, G.useLayoutEffect)(() => k && B ? B(x) : void 0, [
    k,
    B,
    x
  ]);
  const $ = U ? null : s !== void 0 ? s : z?.erster === x ? z.knopf : null;
  return /* @__PURE__ */ (0, r.jsxs)("header", {
    ref: D,
    className: "ara-kopf",
    "data-mittig": U ? "true" : void 0,
    style: j === null ? void 0 : { paddingRight: j },
    children: [
      /* @__PURE__ */ (0, r.jsxs)("div", {
        className: "ara-kopf__text",
        children: [/* @__PURE__ */ (0, r.jsx)(E, {
          className: "ara-kopf__titel",
          children: f
        }), m && /* @__PURE__ */ (0, r.jsx)("p", {
          className: "ara-kopf__satz",
          children: m
        })]
      }),
      !U && (_ || $) && /* @__PURE__ */ (0, r.jsxs)("div", {
        className: "ara-kopf__werkzeuge",
        role: "toolbar",
        "aria-label": `Aktionen: ${f}`,
        children: [
          _,
          _ && $ && /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-kopf__trenner",
            "aria-hidden": "true"
          }),
          $ && /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-kopf__vorne",
            children: $
          })
        ]
      }),
      S && /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-kopf__aktionen",
        children: S
      })
    ]
  });
}
function Fv(f, m) {
  const [_, S] = (0, G.useState)(null);
  return (0, G.useLayoutEffect)(() => {
    if (m || typeof window > "u") return;
    const s = () => {
      const H = f.current;
      if (!H) return;
      const E = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ara-kapsel-platz"));
      if (!Number.isFinite(E) || E <= 0) {
        S(0);
        return;
      }
      const D = document.documentElement.clientWidth - H.getBoundingClientRect().right;
      S(Math.max(0, Math.ceil(E - D)));
    };
    s();
    const U = typeof ResizeObserver > "u" ? null : new ResizeObserver(s);
    return U?.observe(document.documentElement), window.addEventListener("resize", s), () => {
      U?.disconnect(), window.removeEventListener("resize", s);
    };
  }, [f, m]), _;
}
function ym({ symbol: f, beschriftung: m, aktiv: _, type: S = "button", className: s, ...U }) {
  return /* @__PURE__ */ (0, r.jsx)("button", {
    type: S,
    className: s ? `ara-werkzeug ${s}` : "ara-werkzeug",
    "aria-label": m,
    title: m,
    "aria-pressed": _ === void 0 ? void 0 : _,
    ...U,
    children: /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-werkzeug__symbol",
      "aria-hidden": "true",
      children: f
    })
  });
}
function gm({ beschriftung: f, dicht: m = !1, children: _ }) {
  return /* @__PURE__ */ (0, r.jsxs)("div", { children: [f && /* @__PURE__ */ (0, r.jsx)("div", {
    className: "ara-liste__beschriftung",
    children: f
  }), /* @__PURE__ */ (0, r.jsx)("ul", {
    className: "ara-liste",
    "data-dicht": m ? "true" : void 0,
    "aria-label": f,
    children: _
  })] });
}
function bm({ titel: f, symbol: m, hinweis: _, unterzeile: S, erklaerung: s, onKlick: U, aktiv: H = !1, kennzeichen: E }) {
  const D = /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [
    m && /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-liste__symbol",
      "aria-hidden": "true",
      children: m
    }),
    /* @__PURE__ */ (0, r.jsxs)("span", {
      className: "ara-liste__text",
      children: [/* @__PURE__ */ (0, r.jsx)("span", {
        className: "ara-liste__wort",
        children: f
      }), S && /* @__PURE__ */ (0, r.jsx)("span", {
        className: "ara-liste__unterzeile",
        children: S
      })]
    }),
    _ && /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-liste__hinweis",
      children: _
    })
  ] });
  return /* @__PURE__ */ (0, r.jsx)("li", { children: U ? /* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    className: "ara-liste__eintrag",
    "data-aktiv": H ? "true" : "false",
    "aria-current": H ? "true" : void 0,
    "data-testid": E,
    title: s,
    onClick: U,
    children: D
  }) : /* @__PURE__ */ (0, r.jsx)("div", {
    className: "ara-liste__eintrag",
    "data-aktiv": H ? "true" : "false",
    "data-testid": E,
    title: s,
    children: D
  }) });
}
function Sm({ titel: f, hinweis: m, symbol: _, onKlick: S, kennzeichen: s, children: U }) {
  const H = (f || m) && /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-karte__kopf",
    children: [f && /* @__PURE__ */ (0, r.jsx)("h2", {
      className: "ara-karte__titel",
      children: f
    }), m && /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-karte__hinweis",
      children: m
    })]
  }), E = U && /* @__PURE__ */ (0, r.jsx)("div", {
    className: "ara-karte__inhalt",
    children: U
  }), D = _ ? /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [/* @__PURE__ */ (0, r.jsx)("span", {
    className: "ara-karte__symbol",
    "aria-hidden": "true",
    children: _
  }), /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-karte__rumpf",
    children: [H, E]
  })] }) : /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [H, E] });
  return S ? /* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    className: "ara-karte",
    "data-symbol": _ ? "" : void 0,
    "data-testid": s,
    onClick: S,
    children: D
  }) : /* @__PURE__ */ (0, r.jsx)("div", {
    className: "ara-karte",
    "data-symbol": _ ? "" : void 0,
    "data-testid": s,
    children: D
  });
}
function _m({ onAbsenden: f, aktionen: m, kennzeichen: _, children: S }) {
  const s = (U) => {
    U.preventDefault(), f?.();
  };
  return /* @__PURE__ */ (0, r.jsxs)("form", {
    className: "ara-formular",
    "data-testid": _,
    onSubmit: s,
    noValidate: !0,
    children: [S, m && /* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-formular__aktionen",
      children: m
    })]
  });
}
function pm({ kennung: f, beschriftung: m, hinweis: _, children: S }) {
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-feld",
    children: [
      /* @__PURE__ */ (0, r.jsx)("label", {
        className: "ara-feld__beschriftung",
        htmlFor: f,
        children: m
      }),
      S,
      _ && /* @__PURE__ */ (0, r.jsx)("p", {
        className: "ara-feld__hinweis",
        children: _
      })
    ]
  });
}
function _n({ art: f = "still", typ: m = "knopf", onKlick: _, gesperrt: S = !1, kennzeichen: s, beschriftung: U, children: H }) {
  return /* @__PURE__ */ (0, r.jsx)("button", {
    type: m === "absenden" ? "submit" : "button",
    className: "ara-knopf",
    "data-art": f,
    "data-testid": s,
    "aria-label": U,
    disabled: S,
    onClick: _,
    children: H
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
}, zm = Object.keys(vd);
function xt({ name: f, groesse: m = 20, titel: _ }) {
  return /* @__PURE__ */ (0, r.jsx)("svg", {
    className: "ara-linie",
    width: m,
    height: m,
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
    children: vd[f].map((S) => /* @__PURE__ */ (0, r.jsx)("path", { d: S }, S))
  });
}
function ff({ symbol: f, groesse: m = 44, titel: _ }) {
  const S = { "--ara-appicon": `${m}px` };
  return /* @__PURE__ */ (0, r.jsx)("span", {
    className: "ara-appicon",
    style: S,
    "data-groesse": m,
    children: /* @__PURE__ */ (0, r.jsx)(xt, {
      name: f,
      groesse: m >= 64 || m >= 44 ? 24 : 16,
      titel: _
    })
  });
}
function Em({ als: f = "div", form: m = "karte", kennzeichen: _, className: S, children: s }) {
  return /* @__PURE__ */ (0, r.jsx)(f, {
    className: S ? `ara-glas ${S}` : "ara-glas",
    "data-form": m,
    "data-testid": _,
    children: s
  });
}
function Qu({ symbol: f, hinweis: m, art: _ = "glas", groesse: S = 20, aktiv: s, gesperrt: U, onKlick: H, kennzeichen: E }) {
  return /* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    className: "ara-iknopf",
    "data-art": _,
    "data-hinweis": m,
    "aria-label": m,
    "aria-pressed": s,
    disabled: U,
    onClick: H,
    "data-testid": E,
    children: /* @__PURE__ */ (0, r.jsx)(xt, {
      name: f,
      groesse: S
    })
  });
}
function Tm({ children: f, symbol: m, typ: _ = "knopf", gesperrt: S, onKlick: s, kennzeichen: U }) {
  return /* @__PURE__ */ (0, r.jsxs)("button", {
    type: _ === "absenden" ? "submit" : "button",
    className: "ara-kapsel",
    disabled: S,
    onClick: s,
    "data-testid": U,
    children: [m && /* @__PURE__ */ (0, r.jsx)(xt, {
      name: m,
      groesse: 16
    }), f]
  });
}
function Mm({ children: f, hinweis: m, gesperrt: _, onKlick: S, kennzeichen: s }) {
  return /* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    className: "ara-textknopf",
    "data-hinweis": m,
    disabled: _,
    onClick: S,
    "data-testid": s,
    children: f
  });
}
var Iv = 5e3;
function Am({ art: f = "hinweis", titel: m, kennzeichen: _, beiRueckgaengig: S, frist: s = Iv, beiAblauf: U, children: H }) {
  const E = (0, G.useRef)(U);
  E.current = U;
  const D = !!S;
  return (0, G.useEffect)(() => {
    if (!D) return;
    const j = setTimeout(() => E.current?.(), s);
    return () => clearTimeout(j);
  }, [D, s]), /* @__PURE__ */ (0, r.jsxs)("div", {
    className: D ? "ara-glas ara-meldung" : "ara-meldung",
    "data-form": D ? "kapsel" : void 0,
    "data-art": f,
    "data-rueckgaengig": D ? "true" : void 0,
    "data-testid": _,
    role: f === "fehler" ? "alert" : "status",
    children: [
      D && /* @__PURE__ */ (0, r.jsx)(xt, {
        name: "haken",
        groesse: 20
      }),
      /* @__PURE__ */ (0, r.jsxs)("div", {
        className: "ara-meldung__text",
        children: [m && /* @__PURE__ */ (0, r.jsx)("p", {
          className: "ara-meldung__titel",
          children: m
        }), H]
      }),
      S && /* @__PURE__ */ (0, r.jsx)(Qu, {
        symbol: "rueckgaengig",
        hinweis: "Rückgängig",
        art: "flach",
        onKlick: S
      }),
      D && /* @__PURE__ */ (0, r.jsx)("span", {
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
function Nm({ offen: f, onSchliessen: m, titel: _ = "Menü", kennzeichen: S, children: s }) {
  const U = (0, G.useRef)(null), H = (0, G.useRef)(null);
  return (0, G.useEffect)(() => {
    if (!f) return;
    H.current = document.activeElement;
    const E = (D) => {
      if (D.key === "Escape") {
        m();
        return;
      }
      if (D.key !== "Tab") return;
      const j = id(U.current);
      if (j.length === 0) return;
      const z = j[0], x = j[j.length - 1], B = document.activeElement;
      D.shiftKey && (B === z || !U.current?.contains(B)) ? (D.preventDefault(), x.focus()) : !D.shiftKey && B === x && (D.preventDefault(), z.focus());
    };
    return document.addEventListener("keydown", E), id(U.current)[0]?.focus(), () => {
      document.removeEventListener("keydown", E), H.current?.focus?.();
    };
  }, [f, m]), f ? /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [/* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    className: "ara-menue__schleier",
    "aria-label": `${_} schließen`,
    onClick: m
  }), /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-menue",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": _,
    "data-testid": S,
    ref: U,
    children: [/* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-menue__kopf",
      children: [/* @__PURE__ */ (0, r.jsx)("span", { children: _ }), /* @__PURE__ */ (0, r.jsx)("button", {
        type: "button",
        className: "ara-menue__zu",
        "aria-label": `${_} schließen`,
        onClick: m,
        children: "×"
      })]
    }), /* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-menue__inhalt",
      children: s
    })]
  })] }) : null;
}
function jm({ links: f, mitte: m, rechts: _, test: S, beschriftung: s = "Kopfleiste", kennzeichen: U }) {
  return /* @__PURE__ */ (0, r.jsxs)("header", {
    className: "ara-glas ara-leiste",
    "data-test": S ? "true" : void 0,
    "data-testid": U,
    "aria-label": s,
    children: [
      /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-leiste__links",
        children: f
      }),
      m && /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-leiste__mitte",
        children: m
      }),
      /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-leiste__rechts",
        children: _
      })
    ]
  });
}
function Om({ beschriftung: f = "Hauptnavigation", kennzeichen: m, children: _ }) {
  const S = (0, G.useRef)(null), [s, U] = (0, G.useState)(null);
  (0, G.useLayoutEffect)(() => {
    const E = () => {
      const j = S.current?.querySelector('[aria-current="page"]'), z = j ? {
        x: j.offsetLeft,
        b: j.offsetWidth
      } : null;
      U((x) => x?.x === z?.x && x?.b === z?.b ? x : z);
    };
    if (E(), document.fonts?.ready.then(E), typeof ResizeObserver > "u" || !S.current) return;
    const D = new ResizeObserver(E);
    return D.observe(S.current), () => D.disconnect();
  });
  const H = s ? {
    "--ara-dock-x": `${s.x}px`,
    "--ara-dock-b": `${s.b}px`
  } : void 0;
  return /* @__PURE__ */ (0, r.jsxs)("nav", {
    className: "ara-glas ara-dock",
    "aria-label": f,
    "data-testid": m,
    ref: S,
    style: H,
    children: [s && /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-dock__marke",
      "aria-hidden": "true"
    }), _]
  });
}
function Dm({ symbol: f, beschriftung: m, aktiv: _, zahl: S, plus: s, onKlick: U, kennzeichen: H }) {
  return /* @__PURE__ */ (0, r.jsxs)("button", {
    type: "button",
    className: "ara-dock__eintrag",
    "data-plus": s ? "true" : void 0,
    "aria-label": S ? `${m}, ${S} offen` : m,
    "aria-current": _ ? "page" : void 0,
    onClick: U,
    "data-testid": H,
    children: [
      /* @__PURE__ */ (0, r.jsx)(xt, {
        name: f,
        groesse: s ? 24 : 20
      }),
      !s && /* @__PURE__ */ (0, r.jsx)("span", {
        className: "ara-dock__wort",
        children: m
      }),
      S ? /* @__PURE__ */ (0, r.jsx)("span", {
        className: "ara-dock__zahl",
        children: S > 99 ? "99+" : S
      }) : null
    ]
  });
}
function cd(f) {
  return f ? [...f.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')] : [];
}
function md(f, m, _, S) {
  (0, G.useEffect)(() => {
    if (!f) return;
    const s = document.activeElement, U = (H) => {
      if (H.key === "Escape") {
        H.stopPropagation(), _();
        return;
      }
      if (H.key !== "Tab") return;
      const E = cd(m.current);
      if (E.length === 0) return;
      const D = E[0], j = E[E.length - 1], z = document.activeElement;
      H.shiftKey && (z === D || !m.current?.contains(z)) ? (H.preventDefault(), j.focus()) : !H.shiftKey && (z === j || !m.current?.contains(z)) && (H.preventDefault(), D.focus());
    };
    return document.addEventListener("keydown", U), (S?.current ?? cd(m.current)[0])?.focus(), () => {
      document.removeEventListener("keydown", U), s?.focus?.();
    };
  }, [
    f,
    _,
    m,
    S
  ]);
}
function Um({ offen: f, onSchliessen: m, titel: _, suche: S, leerText: s = "Nichts gefunden.", leer: U, kennzeichen: H, children: E }) {
  const D = (0, G.useRef)(null), j = (0, G.useRef)(null);
  if (md(f, D, m, S ? j : void 0), !f) return null;
  const z = (x) => {
    if (x.key === "Enter" && x.target === j.current) {
      const $ = j.current?.value.trim().toLowerCase() ?? "", rl = (($ ? [...D.current?.querySelectorAll(".ara-popup__gruppe") ?? []].find((bl) => bl.querySelector(".ara-popup__gruppentitel")?.textContent?.trim().toLowerCase() === $) : void 0) ?? D.current)?.querySelector(".ara-popup__eintrag");
      rl && (x.preventDefault(), rl.click());
      return;
    }
    if (x.key !== "ArrowDown" && x.key !== "ArrowUp") return;
    const B = [...D.current?.querySelectorAll("input, .ara-popup__eintrag") ?? []], k = B[(B.indexOf(document.activeElement) + (x.key === "ArrowDown" ? 1 : -1) + B.length) % B.length];
    k && (x.preventDefault(), k.focus());
  };
  return /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [/* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    tabIndex: -1,
    className: "ara-schleier",
    "aria-label": `${_} schließen`,
    onClick: m
  }), /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-glas ara-popup",
    "data-form": "karte",
    role: "dialog",
    "aria-modal": "true",
    "aria-label": _,
    "data-testid": H,
    ref: D,
    onKeyDown: z,
    children: [S && /* @__PURE__ */ (0, r.jsxs)("label", {
      className: "ara-popup__suche",
      children: [
        /* @__PURE__ */ (0, r.jsx)(xt, {
          name: "suche",
          groesse: 20
        }),
        /* @__PURE__ */ (0, r.jsx)("input", {
          ref: j,
          type: "search",
          value: S.wert,
          placeholder: S.platzhalter ?? "Suchen",
          "aria-label": S.platzhalter ?? "Suchen",
          onChange: (x) => S.onAendern(x.target.value)
        }),
        /* @__PURE__ */ (0, r.jsx)("kbd", {
          className: "ara-popup__kuerzel",
          children: "esc"
        })
      ]
    }), /* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-popup__inhalt",
      children: U ? /* @__PURE__ */ (0, r.jsx)("p", {
        className: "ara-popup__leer",
        children: s
      }) : E
    })]
  })] });
}
function xm({ titel: f, children: m }) {
  return /* @__PURE__ */ (0, r.jsxs)("section", {
    className: "ara-popup__gruppe",
    "aria-label": f,
    children: [/* @__PURE__ */ (0, r.jsx)("h2", {
      className: "ara-popup__gruppentitel",
      children: f
    }), m]
  });
}
function Hm({ symbol: f, app: m, bild: _, titel: S, unterzeile: s, kuerzel: U, onWaehlen: H }) {
  return /* @__PURE__ */ (0, r.jsxs)("button", {
    type: "button",
    className: "ara-popup__eintrag",
    onClick: H,
    children: [
      _ ? /* @__PURE__ */ (0, r.jsx)("span", {
        className: "ara-appicon",
        style: { "--ara-appicon": "32px" },
        "data-groesse": 32,
        "aria-hidden": "true",
        children: _
      }) : null,
      !_ && f && (m ? /* @__PURE__ */ (0, r.jsx)(ff, {
        symbol: f,
        groesse: 32
      }) : /* @__PURE__ */ (0, r.jsx)(xt, {
        name: f,
        groesse: 20
      })),
      /* @__PURE__ */ (0, r.jsxs)("span", {
        className: "ara-popup__text",
        children: [/* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-popup__titel",
          children: S
        }), s && /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-popup__unterzeile",
          children: s
        })]
      }),
      U && /* @__PURE__ */ (0, r.jsx)("kbd", {
        className: "ara-popup__kuerzel",
        children: U
      })
    ]
  });
}
var Pv = 80;
function Rm({ offen: f, onSchliessen: m, art: _ = "blatt", titel: S, aktionen: s, kennzeichen: U, children: H }) {
  const E = (0, G.useRef)(null), D = (0, G.useRef)(null), [j, z] = (0, G.useState)(0);
  if (md(f, E, m), !f) return null;
  const x = ($) => {
    D.current = $.clientY, $.currentTarget.setPointerCapture?.($.pointerId);
  }, B = ($) => {
    D.current !== null && z(Math.max(0, $.clientY - D.current));
  }, k = () => {
    if (D.current === null) return;
    const $ = j > Pv;
    D.current = null, z(0), $ && m();
  };
  return /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [_ === "blatt" && /* @__PURE__ */ (0, r.jsx)("button", {
    type: "button",
    tabIndex: -1,
    className: "ara-ebene__schleier",
    "aria-label": `${S} schließen`,
    onClick: m
  }), /* @__PURE__ */ (0, r.jsx)("div", {
    className: "ara-ebene",
    "data-art": _,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": S,
    "data-testid": U,
    ref: E,
    style: j ? {
      transform: `translateY(${j}px)`,
      transition: "none"
    } : void 0,
    children: _ === "blatt" ? /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [
      /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-ebene__griff",
        onPointerDown: x,
        onPointerMove: B,
        onPointerUp: k,
        onPointerCancel: k,
        children: /* @__PURE__ */ (0, r.jsx)("span", {})
      }),
      /* @__PURE__ */ (0, r.jsxs)("div", {
        className: "ara-ebene__kopf",
        children: [/* @__PURE__ */ (0, r.jsx)("h2", {
          className: "ara-ebene__titel",
          children: S
        }), /* @__PURE__ */ (0, r.jsx)(Qu, {
          symbol: "schliessen",
          hinweis: "Schließen",
          art: "flach",
          onKlick: m
        })]
      }),
      /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-ebene__rumpf",
        children: H
      }),
      s && /* @__PURE__ */ (0, r.jsx)("div", {
        className: "ara-ebene__aktionen",
        children: s
      })
    ] }) : /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [/* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-ebene__x",
      children: /* @__PURE__ */ (0, r.jsx)(Qu, {
        symbol: "schliessen",
        hinweis: "Schließen",
        onKlick: m
      })
    }), /* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-ebene__rumpf",
      "data-vollbild": "true",
      children: H
    })] })
  })] });
}
function Cm({ titel: f, symbol: m, werkzeuge: _, zurueck: S, hoehe: s = 420, kennzeichen: U, children: H }) {
  return /* @__PURE__ */ (0, r.jsxs)("section", {
    className: "ara-fenster",
    style: { height: s },
    "aria-label": f,
    "data-testid": U,
    children: [/* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-glas ara-fenster__leiste",
      "data-form": "leiste",
      children: [
        S,
        /* @__PURE__ */ (0, r.jsx)(ff, {
          symbol: m,
          groesse: 32
        }),
        /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-fenster__titel",
          children: f
        }),
        /* @__PURE__ */ (0, r.jsx)("div", {
          className: "ara-fenster__werkzeuge",
          children: _
        })
      ]
    }), /* @__PURE__ */ (0, r.jsx)("div", {
      className: "ara-fenster__inhalt",
      children: H
    })]
  });
}
var Bm = 400, lm = 4, Xu = 48;
function Ym({ stufen: f, karten: m, beiVerschieben: _, beiOeffnen: S, darfNach: s, beiMehr: U, hervorheben: H, beschriftung: E = "Board", kennzeichen: D, leerText: j = "Leer", mehrText: z = (x) => `${x} weitere` }) {
  const x = (0, G.useRef)(null), B = (0, G.useRef)(null), [k, $] = (0, G.useState)(null), [rl, bl] = (0, G.useState)(null), [Hl, Al] = (0, G.useState)(null), [Zl, fl] = (0, G.useState)({
    x: 0,
    y: 0
  }), [W, vl] = (0, G.useState)(null), ul = (0, G.useRef)(!1), F = k ? m.find((T) => T.id === k) : void 0, Nl = m.find((T) => T.id === (k ?? rl)), K = (T, q) => !!q.blass || !!(T && s && !s(T, q));
  (0, G.useEffect)(() => {
    const T = x.current;
    if (!T) return;
    const q = (L) => {
      B.current?.aktiv && L.preventDefault();
    };
    return T.addEventListener("touchmove", q, { passive: !1 }), () => T.removeEventListener("touchmove", q);
  }, []);
  const Dl = (T, q) => {
    const L = document.elementsFromPoint ? document.elementsFromPoint(T, q) : [document.elementFromPoint(T, q)];
    for (const ll of L) {
      if (!ll || ll.closest?.(".ara-board__kopie")) continue;
      const d = ll.closest?.("[data-stufe]");
      if (d && x.current?.contains(d)) return d.dataset.stufe ?? null;
      if (d) return null;
    }
    return null;
  }, w = (T, q) => {
    T.aktiv = !0, T.knoten = q;
    const L = q.getBoundingClientRect();
    vl({
      left: L.left,
      top: L.top,
      width: L.width,
      height: L.height
    }), fl({
      x: 0,
      y: 0
    }), $(T.id), bl(null), q.setPointerCapture?.(T.pointerId);
  }, jl = (T, q) => {
    if (q.button > 0) return;
    const L = {
      id: T.id,
      pointerId: q.pointerId,
      art: q.pointerType,
      x0: q.clientX,
      y0: q.clientY,
      aktiv: !1
    };
    if (B.current = L, q.pointerType !== "mouse") {
      const ll = q.currentTarget;
      L.timer = setTimeout(() => {
        B.current === L && w(L, ll);
      }, 400);
    }
  }, Yl = (T, q) => {
    const L = x.current;
    if (L && L.scrollWidth > L.clientWidth) {
      const ll = L.getBoundingClientRect();
      T < ll.left + Xu ? L.scrollLeft -= 12 : T > ll.right - Xu && (L.scrollLeft += 12);
    }
    document.documentElement.scrollHeight <= window.innerHeight || (q < Xu ? window.scrollBy(0, -12) : q > window.innerHeight - Xu && window.scrollBy(0, 12));
  }, El = (T) => {
    const q = B.current;
    if (!q || q.pointerId !== T.pointerId) return;
    const L = T.clientX - q.x0, ll = T.clientY - q.y0;
    if (!q.aktiv) {
      q.art === "mouse" && Math.hypot(L, ll) > lm ? w(q, T.currentTarget) : q.art !== "mouse" && Math.hypot(L, ll) > 10 && (clearTimeout(q.timer), B.current = null);
      return;
    }
    Yl(T.clientX, T.clientY), fl({
      x: L,
      y: ll
    }), Al(Dl(T.clientX, T.clientY));
  }, Y = (T, q, L) => {
    const ll = B.current;
    if (!ll || ll.pointerId !== q.pointerId || (clearTimeout(ll.timer), B.current = null, $(null), Al(null), !ll.aktiv)) return;
    ul.current = !0, setTimeout(() => ul.current = !1, 0);
    const d = L ? null : Dl(q.clientX, q.clientY), A = f.find((X) => X.id === d);
    if (A && A.id !== T.stufe && !K(T, A)) {
      fl({
        x: 0,
        y: 0
      }), _(T, A);
      return;
    }
    bl(T.id);
    const C = ll.knoten?.getBoundingClientRect();
    requestAnimationFrame(() => fl((X) => C && W ? {
      x: C.left - W.left,
      y: C.top - W.top
    } : {
      x: X.x,
      y: X.y
    })), setTimeout(() => bl((X) => X === T.id ? null : X), 240);
  }, R = (T, q) => {
    if (!q.altKey || q.key !== "ArrowLeft" && q.key !== "ArrowRight") return;
    q.preventDefault();
    const L = f.findIndex((d) => d.id === T.stufe), ll = q.key === "ArrowRight" ? 1 : -1;
    for (let d = L + ll; d >= 0 && d < f.length; d += ll) {
      const A = f[d];
      if (!K(T, A)) {
        _(T, A);
        return;
      }
    }
  };
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    ref: x,
    className: "ara-board",
    role: "group",
    "aria-label": E,
    "data-testid": D,
    "data-zieht": k ? "true" : void 0,
    style: { "--ara-board-spalten": f.length },
    children: [f.map((T) => {
      const q = m.filter((d) => d.stufe === T.id), L = q.length + (T.mehr ?? 0), ll = T.blass || (F ? K(F, T) : !1);
      return /* @__PURE__ */ (0, r.jsxs)("section", {
        className: "ara-board__stufe",
        "data-stufe": T.id,
        "data-aus": T.aus ? "true" : void 0,
        "data-blass": ll ? "true" : void 0,
        "data-ziel": Hl === T.id && k && !ll ? "true" : void 0,
        "aria-label": `${T.titel}, ${L}`,
        children: [/* @__PURE__ */ (0, r.jsxs)("h3", {
          className: "ara-board__kopf",
          children: [/* @__PURE__ */ (0, r.jsx)("span", { children: T.titel }), /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-board__zaehler",
            children: L
          })]
        }), /* @__PURE__ */ (0, r.jsxs)("div", {
          className: "ara-board__karten",
          children: [
            L === 0 && /* @__PURE__ */ (0, r.jsx)("p", {
              className: "ara-board__leer",
              children: j
            }),
            q.map((d) => {
              const A = k === d.id || rl === d.id;
              return /* @__PURE__ */ (0, r.jsxs)("button", {
                type: "button",
                className: "ara-board__karte",
                "data-karte": d.id,
                "data-platz": A ? "true" : void 0,
                "data-neu": H === d.id ? "true" : void 0,
                onPointerDown: (C) => jl(d, C),
                onPointerMove: El,
                onPointerUp: (C) => Y(d, C, !1),
                onPointerCancel: (C) => Y(d, C, !0),
                onContextMenu: (C) => {
                  B.current && C.preventDefault();
                },
                onKeyDown: (C) => R(d, C),
                onClick: () => {
                  ul.current || S?.(d);
                },
                children: [
                  /* @__PURE__ */ (0, r.jsx)("span", {
                    className: "ara-board__titel",
                    children: d.titel
                  }),
                  /* @__PURE__ */ (0, r.jsx)("span", {
                    className: "ara-board__nummer",
                    children: d.nummer
                  }),
                  d.etikett && /* @__PURE__ */ (0, r.jsx)("span", {
                    className: "ara-board__etikett",
                    children: d.etikett
                  })
                ]
              }, d.id);
            }),
            T.mehr && U ? /* @__PURE__ */ (0, r.jsx)("button", {
              type: "button",
              className: "ara-board__mehr",
              onClick: () => U(T),
              "data-testid": D ? `${D}-mehr-${T.id}` : void 0,
              children: z(T.mehr)
            }) : null
          ]
        })]
      }, T.id);
    }), Nl && W && /* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-board__karte ara-board__kopie",
      "aria-hidden": "true",
      "data-zieht": k ? "true" : void 0,
      "data-gleitet": rl ? "true" : void 0,
      style: {
        left: W.left,
        top: W.top,
        width: W.width,
        height: W.height,
        transform: `translate(${Zl.x}px, ${Zl.y}px)`
      },
      children: [
        /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-board__titel",
          children: Nl.titel
        }),
        /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-board__nummer",
          children: Nl.nummer
        }),
        Nl.etikett && /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-board__etikett",
          children: Nl.etikett
        })
      ]
    })]
  });
}
function tm({ stufen: f, aktuell: m, aus: _, onWaehlen: S, beschriftung: s = "Stufe" }) {
  const U = m >= 0 ? f[m] : _;
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-stufen",
    "data-aus": m < 0 ? "true" : void 0,
    children: [/* @__PURE__ */ (0, r.jsx)("ol", {
      className: "ara-stufen__reihe",
      "aria-label": s,
      children: f.map((H, E) => {
        const D = E < m ? "erreicht" : E === m ? "jetzt" : "offen", j = /* @__PURE__ */ (0, r.jsxs)(r.Fragment, { children: [/* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-stufen__balken",
          "aria-hidden": "true"
        }), /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-stufen__name",
          children: H
        })] });
        return /* @__PURE__ */ (0, r.jsx)("li", {
          className: "ara-stufen__stufe",
          "data-zustand": D,
          children: S ? /* @__PURE__ */ (0, r.jsx)("button", {
            type: "button",
            className: "ara-stufen__knopf",
            "aria-current": E === m ? "step" : void 0,
            onClick: () => S(E),
            children: j
          }) : /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-stufen__knopf",
            "aria-current": E === m ? "step" : void 0,
            children: j
          })
        }, H);
      })
    }), /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-stufen__jetzt",
      "aria-hidden": m >= 0 ? !0 : void 0,
      children: U
    })]
  });
}
function hd(f, m, _, S) {
  const s = f.key === "ArrowRight" ? 1 : f.key === "ArrowLeft" ? -1 : 0;
  if (f.key === "Home" || f.key === "End" || s) {
    f.preventDefault();
    const U = m.indexOf(_), H = f.key === "Home" ? 0 : f.key === "End" ? m.length - 1 : (U + s + m.length) % m.length;
    S(m[H]), f.currentTarget.querySelectorAll("[role]")[H]?.focus();
  }
}
function yd(f) {
  const m = (0, G.useRef)(null), [_, S] = (0, G.useState)();
  return (0, G.useLayoutEffect)(() => {
    const s = () => {
      const H = m.current?.querySelector('[aria-selected="true"],[aria-checked="true"]');
      if (!H) return;
      const E = `${H.offsetLeft}px`, D = `${H.offsetWidth}px`;
      S((j) => j && j["--ara-marke-x"] === E && j["--ara-marke-b"] === D ? j : {
        "--ara-marke-x": E,
        "--ara-marke-b": D
      });
    };
    if (s(), document.fonts?.ready.then(s), typeof ResizeObserver > "u" || !m.current) return;
    const U = new ResizeObserver(s);
    return U.observe(m.current), () => U.disconnect();
  }, [f]), {
    wurzel: m,
    marke: _
  };
}
function qm({ eintraege: f, aktiv: m, onWaehlen: _, beschriftung: S = "Reiter" }) {
  const { wurzel: s, marke: U } = yd(m), H = f.map((E) => E.id);
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-reiter",
    role: "tablist",
    "aria-label": S,
    ref: s,
    style: U,
    onKeyDown: (E) => hd(E, H, m, _),
    children: [f.map((E) => /* @__PURE__ */ (0, r.jsxs)("button", {
      type: "button",
      role: "tab",
      id: `ara-reiter-${E.id}`,
      className: "ara-reiter__knopf",
      "aria-selected": E.id === m,
      tabIndex: E.id === m ? 0 : -1,
      onClick: () => _(E.id),
      children: [E.titel, E.zahl ? /* @__PURE__ */ (0, r.jsx)("span", {
        className: "ara-reiter__zahl",
        children: E.zahl
      }) : null]
    }, E.id)), /* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-reiter__marke",
      "aria-hidden": "true"
    })]
  });
}
function Gm({ eintraege: f, wert: m, onWaehlen: _, beschriftung: S }) {
  const { wurzel: s, marke: U } = yd(m), H = f.map((E) => E.id);
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-segmente",
    role: "radiogroup",
    "aria-label": S,
    ref: s,
    style: U,
    onKeyDown: (E) => hd(E, H, m, _),
    children: [/* @__PURE__ */ (0, r.jsx)("span", {
      className: "ara-segmente__marke",
      "aria-hidden": "true"
    }), f.map((E) => /* @__PURE__ */ (0, r.jsx)("button", {
      type: "button",
      role: "radio",
      className: "ara-segmente__knopf",
      "aria-checked": E.id === m,
      "aria-label": E.beschriftung,
      tabIndex: E.id === m ? 0 : -1,
      onClick: () => _(E.id),
      children: E.titel
    }, E.id))]
  });
}
function Xm({ eintraege: f, beschriftung: m = "Kennzahlen", kennzeichen: _ }) {
  return /* @__PURE__ */ (0, r.jsx)("p", {
    className: "ara-kz",
    "aria-label": m,
    "data-testid": _,
    children: f.map((S) => /* @__PURE__ */ (0, r.jsxs)("span", {
      className: "ara-kz__eintrag",
      "data-warnung": S.warnung ? "true" : void 0,
      children: [/* @__PURE__ */ (0, r.jsx)("b", {
        className: "ara-kz__zahl",
        children: S.zahl
      }), S.text]
    }, S.text))
  });
}
function Qm({ nummer: f, titel: m, stufen: _, aktuell: S, aus: s, haupt: U, neben: H, werkzeuge: E, ebene: D = 2, titelKennung: j, kennzeichen: z }) {
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-ds",
    "data-testid": z,
    children: [
      /* @__PURE__ */ (0, r.jsx)("p", {
        className: "ara-ds__nr",
        children: f
      }),
      /* @__PURE__ */ (0, r.jsx)(D === 1 ? "h1" : "h2", {
        className: "ara-ds__titel",
        id: j,
        children: m
      }),
      /* @__PURE__ */ (0, r.jsx)(tm, {
        stufen: _,
        aktuell: S,
        aus: s
      }),
      (U || H || E) && /* @__PURE__ */ (0, r.jsxs)("div", {
        className: "ara-ds__aktionen",
        children: [
          U,
          H,
          E && /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-ds__rechts",
            children: E
          })
        ]
      })
    ]
  });
}
function Zm({ anhaenge: f, beiOeffnen: m, beiHinzufuegen: _, annehmen: S = "image/*,application/pdf", hinzufuegenText: s = "Datei anhängen", fotoText: U = "Foto aufnehmen", leerText: H = "Noch kein Anhang.", kennzeichen: E }) {
  const D = (0, G.useRef)(null), j = (0, G.useRef)(null), z = (x) => {
    x.files?.length && _?.(x.files), x.value = "";
  };
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-anh",
    "data-testid": E,
    children: [_ && /* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-anh__werkzeug",
      children: [
        /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-anh__zahl",
          children: f.length || ""
        }),
        /* @__PURE__ */ (0, r.jsxs)("span", {
          className: "ara-anh__knoepfe",
          children: [/* @__PURE__ */ (0, r.jsx)("button", {
            type: "button",
            className: "ara-iknopf",
            "data-art": "flach",
            "data-hinweis": U,
            "aria-label": U,
            onClick: () => j.current?.click(),
            children: /* @__PURE__ */ (0, r.jsx)(xt, {
              name: "kamera",
              groesse: 20
            })
          }), /* @__PURE__ */ (0, r.jsx)("button", {
            type: "button",
            className: "ara-iknopf",
            "data-art": "flach",
            "data-hinweis": s,
            "aria-label": s,
            onClick: () => D.current?.click(),
            "data-testid": E ? `${E}-hinzu` : void 0,
            children: /* @__PURE__ */ (0, r.jsx)(xt, {
              name: "anhang",
              groesse: 20
            })
          })]
        }),
        /* @__PURE__ */ (0, r.jsx)("input", {
          ref: D,
          type: "file",
          accept: S,
          hidden: !0,
          onChange: (x) => z(x.currentTarget)
        }),
        /* @__PURE__ */ (0, r.jsx)("input", {
          ref: j,
          type: "file",
          accept: "image/*",
          capture: "environment",
          hidden: !0,
          onChange: (x) => z(x.currentTarget)
        })
      ]
    }), f.length === 0 ? /* @__PURE__ */ (0, r.jsx)("p", {
      className: "ara-anh__leer",
      children: H
    }) : /* @__PURE__ */ (0, r.jsx)("ul", {
      className: "ara-anh__raster",
      children: f.map((x) => /* @__PURE__ */ (0, r.jsx)("li", { children: /* @__PURE__ */ (0, r.jsxs)("button", {
        type: "button",
        className: "ara-anh__eintrag",
        onClick: () => m?.(x),
        "data-testid": E ? `${E}-${x.id}` : void 0,
        children: [
          x.vorschau ? /* @__PURE__ */ (0, r.jsx)("img", {
            className: "ara-anh__bild",
            src: x.vorschau,
            alt: "",
            loading: "lazy"
          }) : /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-anh__bild ara-anh__art",
            "aria-hidden": "true",
            children: x.art === "pdf" ? "PDF" : x.art === "bild" ? "Bild" : "Datei"
          }),
          /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-anh__name",
            children: x.name
          }),
          x.unterzeile && /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-anh__unter",
            children: x.unterzeile
          })
        ]
      }) }, x.id))
    })]
  });
}
function am(f, m) {
  const _ = f.slice(0, m), S = _.lastIndexOf("@");
  if (S < 0 || S > 0 && !/\s/.test(_[S - 1] ?? "")) return null;
  const s = _.slice(S + 1);
  return /[\n@]/.test(s) || s.length > 24 ? null : {
    ab: S,
    wort: s
  };
}
function em(f, m) {
  if (m.length === 0) return [f];
  const _ = [...m].sort((H, E) => E.length - H.length), S = [];
  let s = f, U = 0;
  for (; s.length; ) {
    const H = s.indexOf("@");
    if (H < 0) break;
    const E = _.find((D) => s.startsWith(D, H + 1));
    if (!E) {
      S.push(s.slice(0, H + 1)), s = s.slice(H + 1);
      continue;
    }
    H && S.push(s.slice(0, H)), S.push(/* @__PURE__ */ (0, r.jsxs)("span", {
      className: "ara-notizen__erw",
      children: ["@", E]
    }, U++)), s = s.slice(H + 1 + E.length);
  }
  return s && S.push(s), S;
}
function Lm({ notizen: f, personen: m, beiSenden: _, platzhalter: S = "Notiz schreiben, @ erwähnt", sendenText: s = "Senden", leerText: U = "Noch keine Notiz.", beschriftung: H = "Notiz", kennzeichen: E }) {
  const D = (0, G.useId)(), j = (0, G.useRef)(null), [z, x] = (0, G.useState)(""), [B, k] = (0, G.useState)(0), [$, rl] = (0, G.useState)(0), [bl, Hl] = (0, G.useState)(!1), [Al, Zl] = (0, G.useState)(!1), fl = bl ? null : am(z, B), W = (0, G.useMemo)(() => {
    if (!fl) return [];
    const K = fl.wort.toLocaleLowerCase("de");
    return m.filter((Dl) => Dl.toLocaleLowerCase("de").split(/\s+/).some((w) => w.startsWith(K))).slice(0, 6);
  }, [fl, m]), vl = W.length > 0, ul = (K) => {
    if (!fl) return;
    const Dl = `${z.slice(0, fl.ab)}@${K} ${z.slice(B)}`, w = fl.ab + K.length + 2;
    x(Dl), k(w), rl(0), requestAnimationFrame(() => {
      j.current?.focus(), j.current?.setSelectionRange(w, w);
    });
  }, F = async () => {
    const K = z.trim();
    if (!(!K || Al)) {
      Zl(!0);
      try {
        await _(K), x(""), k(0);
      } finally {
        Zl(!1);
      }
    }
  }, Nl = (K) => {
    if (vl)
      if (K.key === "ArrowDown" || K.key === "ArrowUp") {
        K.preventDefault();
        const Dl = W.length;
        rl((w) => (w + (K.key === "ArrowDown" ? 1 : Dl - 1)) % Dl);
      } else K.key === "Enter" || K.key === "Tab" ? (K.preventDefault(), ul(W[Math.min($, W.length - 1)])) : K.key === "Escape" && (K.preventDefault(), Hl(!0));
  };
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-notizen",
    "data-testid": E,
    children: [f.length === 0 ? /* @__PURE__ */ (0, r.jsx)("p", {
      className: "ara-notizen__leer",
      children: U
    }) : /* @__PURE__ */ (0, r.jsx)("ul", {
      className: "ara-notizen__liste",
      children: f.map((K) => /* @__PURE__ */ (0, r.jsxs)("li", {
        className: "ara-notizen__eintrag",
        children: [/* @__PURE__ */ (0, r.jsxs)("span", {
          className: "ara-notizen__kopf",
          children: [
            K.wer,
            " · ",
            K.wann
          ]
        }), /* @__PURE__ */ (0, r.jsx)("p", {
          className: "ara-notizen__text",
          children: em(K.text, m)
        })]
      }, K.id))
    }), /* @__PURE__ */ (0, r.jsxs)("form", {
      className: "ara-notizen__form",
      onSubmit: (K) => {
        K.preventDefault(), F();
      },
      children: [/* @__PURE__ */ (0, r.jsxs)("span", {
        className: "ara-notizen__feld",
        children: [/* @__PURE__ */ (0, r.jsx)("input", {
          ref: j,
          className: "ara-notizen__eingabe",
          value: z,
          placeholder: S,
          "aria-label": H,
          role: "combobox",
          "aria-expanded": vl,
          "aria-controls": `${D}-liste`,
          "aria-autocomplete": "list",
          "aria-activedescendant": vl ? `${D}-${$}` : void 0,
          autoComplete: "off",
          enterKeyHint: "send",
          onChange: (K) => {
            x(K.target.value), k(K.target.selectionStart ?? K.target.value.length), Hl(!1), rl(0);
          },
          onSelect: (K) => k(K.currentTarget.selectionStart ?? 0),
          onKeyDown: Nl,
          onBlur: () => setTimeout(() => Hl(!0), 120),
          onFocus: () => Hl(!1),
          "data-testid": E ? `${E}-feld` : void 0
        }), vl && /* @__PURE__ */ (0, r.jsx)("ul", {
          className: "ara-notizen__personen",
          role: "listbox",
          id: `${D}-liste`,
          children: W.map((K, Dl) => /* @__PURE__ */ (0, r.jsx)("li", {
            id: `${D}-${Dl}`,
            role: "option",
            "aria-selected": Dl === $,
            className: "ara-notizen__person",
            onPointerDown: (w) => {
              w.preventDefault(), ul(K);
            },
            children: K
          }, K))
        })]
      }), /* @__PURE__ */ (0, r.jsx)("button", {
        type: "submit",
        className: "ara-iknopf",
        "data-art": "glas",
        "data-hinweis": s,
        "aria-label": s,
        disabled: !z.trim() || Al,
        "data-testid": E ? `${E}-senden` : void 0,
        children: /* @__PURE__ */ (0, r.jsx)(xt, {
          name: "senden",
          groesse: 20
        })
      })]
    })]
  });
}
function Vm({ symbol: f, titel: m, unterzeile: _, beiFreigeben: S, beiAblehnen: s, schwelle: U = 0.4, freigebenText: H = "Freigeben", ablehnenText: E = "Ablehnen", kennzeichen: D }) {
  const j = (0, G.useRef)(null), z = (0, G.useRef)(null), [x, B] = (0, G.useState)(0), [k, $] = (0, G.useState)(null), rl = (W) => {
    W.button > 0 || W.target.closest("button") || (z.current = {
      x: W.clientX,
      y: W.clientY,
      id: W.pointerId
    });
  }, bl = (W) => {
    const vl = z.current;
    if (!vl || vl.id !== W.pointerId) return;
    const ul = W.clientX - vl.x;
    if (Math.abs(ul) < 6 && Math.abs(W.clientY - vl.y) > 6) {
      z.current = null;
      return;
    }
    Math.abs(ul) > 6 && W.currentTarget.setPointerCapture?.(W.pointerId), B(ul);
  }, Hl = (W) => {
    const vl = z.current;
    if (!vl || vl.id !== W.pointerId) return;
    z.current = null;
    const ul = j.current?.offsetWidth ?? 1;
    if (Math.abs(x) >= ul * U) {
      const F = x > 0;
      $(F ? "frei" : "ab"), B(F ? ul : -ul), setTimeout(() => F ? S() : s(), 160);
    } else B(0);
  }, Al = x > 0 ? "frei" : x < 0 ? "ab" : null, Zl = j.current?.offsetWidth ?? 1, fl = Math.abs(x) >= Zl * U;
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    className: "ara-wisch",
    ref: j,
    "data-richtung": Al ?? void 0,
    "data-erreicht": fl ? "true" : void 0,
    "data-raus": k ?? void 0,
    "data-testid": D,
    children: [/* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-wisch__hinten",
      "aria-hidden": "true",
      children: [/* @__PURE__ */ (0, r.jsx)("span", { children: H }), /* @__PURE__ */ (0, r.jsx)("span", { children: E })]
    }), /* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-wisch__zeile",
      style: {
        transform: `translateX(${x}px)`,
        transition: z.current ? "none" : void 0
      },
      onPointerDown: rl,
      onPointerMove: bl,
      onPointerUp: Hl,
      onPointerCancel: Hl,
      children: [
        f && /* @__PURE__ */ (0, r.jsx)(ff, {
          symbol: f,
          groesse: 32
        }),
        /* @__PURE__ */ (0, r.jsxs)("div", {
          className: "ara-wisch__text",
          children: [/* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-wisch__titel",
            children: m
          }), _ && /* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-wisch__unterzeile",
            children: _
          })]
        }),
        /* @__PURE__ */ (0, r.jsx)(Qu, {
          symbol: "haken",
          hinweis: H,
          art: "flach",
          onKlick: S
        })
      ]
    })]
  });
}
var Km = 900;
function nm(f = 900) {
  const [m, _] = (0, G.useState)(() => typeof window > "u" || typeof window.matchMedia != "function" ? !1 : window.matchMedia(`(max-width: ${f - 1}px)`).matches);
  return (0, G.useEffect)(() => {
    if (typeof window > "u" || typeof window.matchMedia != "function") return;
    const S = window.matchMedia(`(max-width: ${f - 1}px)`), s = () => _(S.matches);
    return s(), typeof S.addEventListener == "function" ? (S.addEventListener("change", s), () => S.removeEventListener("change", s)) : (S.addListener?.(s), () => S.removeListener?.(s));
  }, [f]), m;
}
var um = typeof window > "u" ? G.useEffect : G.useLayoutEffect;
function Jm(f) {
  const m = nm(f), [_, S] = (0, G.useState)(null), [s, U] = (0, G.useState)(null), H = (0, G.useCallback)((E) => S(E), []);
  return um(() => {
    if (!_) {
      U(null);
      return;
    }
    const E = () => {
      const j = _.getBoundingClientRect().width;
      U(j > 0 ? j : null);
    };
    if (E(), typeof ResizeObserver != "function") return;
    const D = new ResizeObserver(E);
    return D.observe(_), () => D.disconnect();
  }, [_]), [
    H,
    s === null ? m : s < f,
    s
  ];
}
var wm = "6.2.0", im = 0.25, cm = 4, fm = 24;
function fd(f) {
  return Math.min(cm, Math.max(im, f));
}
var sm = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/;
function rm(f, m) {
  if (m) return m;
  if (typeof f != "string")
    return f.type === "application/pdf" ? "pdf" : f.type.startsWith("image/") ? "bild" : null;
  if (f.startsWith("data:image/")) return "bild";
  if (f.startsWith("data:application/pdf")) return "pdf";
  const _ = (f.split("?")[0] ?? "").toLowerCase();
  return _.endsWith(".pdf") ? "pdf" : sm.test(_) ? "bild" : null;
}
function pn(f) {
  return new URL("pdf-dateien/" + f, import.meta.url).toString();
}
var sd = null;
function dm() {
  return sd ??= import("./marken-pdf.js").then((f) => (!f.GlobalWorkerOptions.workerSrc && !f.GlobalWorkerOptions.workerPort && (f.GlobalWorkerOptions.workerSrc = pn("pdf.worker.min.js")), f)), sd;
}
var uf = "Das Dokument ließ sich nicht öffnen.", om = "Dieses Format kann hier nicht angezeigt werden.";
function vm(f) {
  return f instanceof Error && f.name === "RenderingCancelledException";
}
function km({ quelle: f, art: m, name: _, leerHinweis: S = "Kein Dokument ausgewählt.", hoehe: s, kennzeichen: U, className: H }) {
  const [E, D] = G.useState({ stufe: "leer" }), [j, z] = G.useState(1), [x, B] = G.useState(0), [k, $] = G.useState(null), [rl, bl] = G.useState(!1), [Hl, Al] = G.useState(null), Zl = G.useRef(null), fl = G.useRef(null), W = G.useRef(null), vl = G.useRef(null), ul = _ ?? (f instanceof File ? f.name : void 0);
  G.useEffect(() => {
    if (z(1), B(0), $(null), Al(null), f == null || f === "") {
      D({ stufe: "leer" });
      return;
    }
    const w = rm(f, m);
    if (!w) {
      D({
        stufe: "fehler",
        meldung: om
      });
      return;
    }
    if (w === "bild") {
      if (typeof f == "string") {
        D({
          stufe: "bild",
          url: f
        });
        return;
      }
      const El = URL.createObjectURL(f);
      return D({
        stufe: "bild",
        url: El
      }), () => URL.revokeObjectURL(El);
    }
    let jl = !1, Yl;
    return D({ stufe: "laden" }), (async () => {
      try {
        const El = await dm(), Y = typeof f == "string" ? { url: f } : { data: new Uint8Array(await f.arrayBuffer()) };
        if (jl) return;
        Yl = El.getDocument({
          ...Y,
          cMapUrl: pn("cmaps/"),
          cMapPacked: !0,
          standardFontDataUrl: pn("standard_fonts/"),
          wasmUrl: pn("wasm/"),
          iccUrl: pn("iccs/")
        });
        const R = await Yl.promise;
        if (jl) return;
        B(R.numPages), D({
          stufe: "pdf",
          dokument: R
        });
      } catch {
        jl || D({
          stufe: "fehler",
          meldung: uf
        });
      }
    })(), () => {
      jl = !0, Yl?.destroy().catch(() => {
      });
    };
  }, [f, m]), G.useEffect(() => {
    if (E.stufe !== "pdf") return;
    let w = !1, jl;
    return (async () => {
      try {
        const Yl = await E.dokument.getPage(j);
        if (w) return;
        if (k === null) {
          const T = fl.current?.clientWidth ?? 640, q = Yl.getViewport({ scale: 1 });
          $(fd((T - fm) / q.width));
          return;
        }
        const El = W.current;
        if (!El) return;
        const Y = Yl.getViewport({ scale: k }), R = window.devicePixelRatio || 1;
        El.width = Math.floor(Y.width * R), El.height = Math.floor(Y.height * R), El.style.width = `${Math.floor(Y.width)}px`, El.style.height = `${Math.floor(Y.height)}px`, jl = Yl.render({
          canvas: El,
          viewport: Y,
          transform: R !== 1 ? [
            R,
            0,
            0,
            R,
            0,
            0
          ] : void 0
        }), await jl.promise;
      } catch (Yl) {
        !w && !vm(Yl) && D({
          stufe: "fehler",
          meldung: uf
        });
      }
    })(), () => {
      w = !0, jl?.cancel();
    };
  }, [
    E,
    j,
    k
  ]), G.useEffect(() => {
    if (!rl) return;
    const w = (Yl) => {
      Yl.key === "Escape" && bl(!1);
    }, jl = () => {
      document.fullscreenElement || bl(!1);
    };
    return document.addEventListener("keydown", w), document.addEventListener("fullscreenchange", jl), () => {
      document.removeEventListener("keydown", w), document.removeEventListener("fullscreenchange", jl);
    };
  }, [rl]);
  const F = () => {
    if (rl) {
      document.fullscreenElement && document.exitFullscreen().catch(() => {
      }), bl(!1);
      return;
    }
    bl(!0);
    try {
      Zl.current?.requestFullscreen?.().catch(() => {
      });
    } catch {
    }
  }, Nl = () => {
    if (k !== null) return k;
    const w = vl.current;
    return w && w.naturalWidth > 0 ? w.clientWidth / w.naturalWidth : 1;
  }, K = (w) => {
    $(fd(Nl() * w));
  }, Dl = E.stufe === "pdf" || E.stufe === "bild";
  return /* @__PURE__ */ (0, r.jsxs)("div", {
    ref: Zl,
    className: H ? `ara-dokumentanzeige ${H}` : "ara-dokumentanzeige",
    "data-vollbild": rl || void 0,
    "data-testid": U,
    style: s ? { "--ara-dokument-hoehe": s } : void 0,
    role: "group",
    "aria-label": ul ? `Dokument ${ul}` : "Dokumentanzeige",
    children: [Dl && /* @__PURE__ */ (0, r.jsxs)("div", {
      className: "ara-dokumentanzeige__leiste",
      children: [
        /* @__PURE__ */ (0, r.jsx)("span", {
          className: "ara-dokumentanzeige__name",
          title: ul,
          children: ul
        }),
        E.stufe === "pdf" && x > 1 && /* @__PURE__ */ (0, r.jsxs)("div", {
          className: "ara-dokumentanzeige__gruppe",
          children: [
            /* @__PURE__ */ (0, r.jsx)(_n, {
              beschriftung: "Vorige Seite",
              gesperrt: j <= 1,
              onKlick: () => z((w) => Math.max(1, w - 1)),
              children: "‹"
            }),
            /* @__PURE__ */ (0, r.jsx)("span", {
              className: "ara-dokumentanzeige__stand",
              "aria-live": "polite",
              children: `Seite ${j} von ${x}`
            }),
            /* @__PURE__ */ (0, r.jsx)(_n, {
              beschriftung: "Nächste Seite",
              gesperrt: j >= x,
              onKlick: () => z((w) => Math.min(x, w + 1)),
              children: "›"
            })
          ]
        }),
        /* @__PURE__ */ (0, r.jsxs)("div", {
          className: "ara-dokumentanzeige__gruppe",
          children: [
            /* @__PURE__ */ (0, r.jsx)(_n, {
              beschriftung: "Verkleinern",
              onKlick: () => K(0.8),
              children: "−"
            }),
            /* @__PURE__ */ (0, r.jsx)("span", {
              className: "ara-dokumentanzeige__stand",
              children: k === null ? "passend" : `${Math.round(k * 100)} %`
            }),
            /* @__PURE__ */ (0, r.jsx)(_n, {
              beschriftung: "Vergrößern",
              onKlick: () => K(1.25),
              children: "+"
            }),
            /* @__PURE__ */ (0, r.jsx)(_n, {
              beschriftung: rl ? "Vollbild verlassen" : "Vollbild",
              onKlick: F,
              children: /* @__PURE__ */ (0, r.jsx)("svg", {
                viewBox: "0 0 24 24",
                width: "14",
                height: "14",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: "2",
                strokeLinecap: "round",
                strokeLinejoin: "round",
                "aria-hidden": "true",
                children: /* @__PURE__ */ (0, r.jsx)("path", { d: "M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" })
              })
            })
          ]
        })
      ]
    }), /* @__PURE__ */ (0, r.jsxs)("div", {
      ref: fl,
      className: "ara-dokumentanzeige__flaeche",
      children: [
        E.stufe === "leer" && /* @__PURE__ */ (0, r.jsx)("p", {
          className: "ara-dokumentanzeige__meldung",
          children: S
        }),
        E.stufe === "laden" && /* @__PURE__ */ (0, r.jsxs)("p", {
          className: "ara-dokumentanzeige__meldung",
          role: "status",
          "aria-live": "polite",
          children: [/* @__PURE__ */ (0, r.jsx)("span", {
            className: "ara-dokumentanzeige__kreisel",
            "aria-hidden": "true"
          }), "Wird geladen …"]
        }),
        E.stufe === "fehler" && /* @__PURE__ */ (0, r.jsx)("p", {
          className: "ara-dokumentanzeige__meldung",
          role: "alert",
          children: E.meldung
        }),
        E.stufe === "pdf" && /* @__PURE__ */ (0, r.jsx)("canvas", {
          ref: W,
          className: "ara-dokumentanzeige__seite",
          role: "img",
          "aria-label": ul ? `Seite ${j} von ${x} aus ${ul}` : `Seite ${j} von ${x}`
        }),
        E.stufe === "bild" && /* @__PURE__ */ (0, r.jsx)("img", {
          ref: vl,
          src: E.url,
          alt: ul ?? "Bild",
          className: "ara-dokumentanzeige__bild",
          onLoad: (w) => Al(w.currentTarget.naturalWidth),
          onError: () => D({
            stufe: "fehler",
            meldung: uf
          }),
          style: k !== null && Hl ? {
            width: `${Math.round(Hl * k)}px`,
            maxWidth: "none",
            maxHeight: "none"
          } : void 0
        })
      ]
    })]
  });
}
var $m = G.createElement;
function Wm(f, m) {
  (0, $v.createRoot)(m).render(f);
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
  pm as Feld,
  Cm as Fenster,
  _m as Formular,
  Fm as Fragment,
  Em as Glas,
  jm as Glasleiste,
  Tm as Hauptkapsel,
  Qu as IconKnopf,
  Sm as Karte,
  Xm as Kennzahlzeile,
  _n as Knopf,
  hm as Kopf,
  mm as KopfVorne,
  zm as LINIEN_NAMEN,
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
  nm as useSchmalesFenster,
  t1 as useState
};
