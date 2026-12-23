// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(
      await _compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

let _isCompileStreamingSupported;
async function _compileStreaming(source, builtins) {
  _isCompileStreamingSupported ??= WebAssembly.compileStreaming(
    new Response(
      new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,23,1,14,119,97,115,109,58,106,115,45,115,116,114,105,110,103,4,99,97,115,116,0,0]),
      {headers: {'Content-Type': 'application/wasm'}},
    ),
    builtins,
  ).then(() => false, (e) => e instanceof WebAssembly.CompileError);
  if (await _isCompileStreamingSupported) {
    return WebAssembly.compileStreaming(source, builtins);
  }
  return WebAssembly.compile(await (await source).arrayBuffer(), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: b => !!b,
      AC: Function.prototype.call.bind(DataView.prototype.setInt16),
      AD: x0 => x0.height,
      AE: x0 => x0.computedStyleMap(),
      AF: x0 => x0.clientX,
      AG: (x0,x1) => x0.adoptText(x1),
      AH: (x0,x1) => x0.go(x1),
      AI: x0 => x0.naturalWidth,
      AJ: x0 => new WeakRef(x0),
      AK: (x0,x1) => x0.close(x1),
      AL: x0 => x0.href,
      AM: x0 => x0.getVideoTracks(),
      AN: x0 => x0.videoElement,
      AO: (x0,x1) => { x0.srcObject = x1 },
      AP: x0 => x0.coords,
      AQ: x0 => x0.destination,
      B: s => printToConsole(s),
      BB: () => globalThis.document,
      BC: Function.prototype.call.bind(DataView.prototype.setUint16),
      BD: x0 => x0.width,
      BE: (x0,x1) => x0.get(x1),
      BF: x0 => x0.changedTouches,
      BG: x0 => x0.first(),
      BH: (x0,x1) => x0.querySelectorAll(x1),
      BI: (x0,x1) => x0.createElement(x1),
      BJ: x0 => x0.deref(),
      BK: x0 => x0.close(),
      BL: x0 => x0.location,
      BM: x0 => x0.getSettings(),
      BN: x0 => x0.decodeContinuously,
      BO: x0 => ({willReadFrequently: x0}),
      BP: (x0,x1) => x0.clearWatch(x1),
      BQ: (x0,x1) => { x0.value = x1 },
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      CC: Function.prototype.call.bind(DataView.prototype.setUint8),
      CD: x0 => x0.screen,
      CE: (o, p) => p in o,
      CF: x0 => x0.key,
      CG: x0 => x0.next(),
      CH: (x0,x1) => x0.removeProperty(x1),
      CI: (x0,x1) => { x0.pointerEvents = x1 },
      CJ: () => globalThis.WeakRef,
      CK: (x0,x1) => x0.send(x1),
      CL: (x0,x1) => x0.removeItem(x1),
      CM: x0 => x0.facingMode,
      CN: (x0,x1) => new ZXing.BrowserMultiFormatReader(x0,x1),
      CO: (x0,x1,x2) => x0.getContext(x1,x2),
      CP: (x0,x1) => x0.query(x1),
      CQ: x0 => x0.gain,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: (x0,x1) => x0.focus(x1),
      DC: Function.prototype.call.bind(DataView.prototype.setInt8),
      DD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      DE: (x0,x1) => { x0.textContent = x1 },
      DF: x0 => x0.identifier,
      DG: x0 => x0.current(),
      DH: (x0,x1) => x0.add(x1),
      DI: (x0,x1) => { x0.height = x1 },
      DJ: (a, i) => a.splice(i, 1),
      DK: x0 => x0.readyState,
      DL: (x0,x1,x2) => x0.setItem(x1,x2),
      DM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      DN: (x0,x1) => ({width: x0,height: x1}),
      DO: () => new BarcodeDetector(),
      DP: x0 => x0.state,
      DQ: x0 => x0.code,
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: () => ({}),
      EC: Function.prototype.call.bind(DataView.prototype.getInt8),
      ED: x0 => x0.tabIndex,
      EE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EF: x0 => x0.touches,
      EG: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      EH: x0 => x0.data,
      EI: (x0,x1) => { x0.width = x1 },
      EJ: (a, l) => a.length = l,
      EK: (x0,x1) => { x0.binaryType = x1 },
      EL: x0 => new BroadcastChannel(x0),
      EM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EN: (x0,x1,x2) => ({width: x0,height: x1,facingMode: x2}),
      EO: x0 => ({formats: x0}),
      EP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EQ: x0 => x0.message,
      F: () => new Error().stack,
      FB: (o, p, v) => o[p] = v,
      FC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      FD: (x0,x1) => x0.contains(x1),
      FE: x0 => x0.matches,
      FF: x0 => x0.pressure,
      FG: x0 => x0.v8BreakIterator,
      FH: (x0,x1) => x0.removeAttribute(x1),
      FI: x0 => x0.style,
      FJ: a => a.pop(),
      FK: (a, l) => a.length = l,
      FL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      FM: (x0,x1) => x0.append(x1),
      FN: x0 => x0.facingMode,
      FO: x0 => new BarcodeDetector(x0),
      FP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      FQ: x0 => x0.error,
      G: s => JSON.stringify(s),
      GB: () => [],
      GC: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      GD: x0 => x0.activeElement,
      GE: (x0,x1) => x0.matchMedia(x1),
      GF: x0 => x0.tiltY,
      GG: () => globalThis.Intl,
      GH: (x0,x1) => { x0.value = x1 },
      GI: (x0,x1) => { x0.src = x1 },
      GJ: (x0,x1,x2) => x0.insertBefore(x1,x2),
      GK: () => new FileReader(),
      GL: x0 => x0.close(),
      GM: (x0,x1) => { x0.onpause = x1 },
      GN: x0 => x0.height,
      GO: (x0,x1) => x0.detect(x1),
      GP: (x0,x1,x2,x3) => x0.getCurrentPosition(x1,x2,x3),
      GQ: x0 => x0.duration,
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (a, i) => a.push(i),
      HC: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      HD: x0 => x0.parentNode,
      HE: x0 => x0.matches,
      HF: x0 => x0.tiltX,
      HG: (x0,x1) => x0.segment(x1),
      HH: (x0,x1) => { x0.value = x1 },
      HI: () => globalThis.document,
      HJ: x0 => x0.id,
      HK: (x0,x1) => x0.readAsArrayBuffer(x1),
      HL: (x0,x1) => x0.postMessage(x1),
      HM: (x0,x1) => { x0.onplay = x1 },
      HN: x0 => x0.width,
      HO: x0 => x0.rawValue,
      HP: x0 => x0.permissions,
      HQ: (x0,x1) => { x0.playbackRate = x1 },
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Int8Array(x0),
      IC: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      ID: x0 => x0.tagName,
      IE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      IF: x0 => x0.pointerType,
      IG: x0 => x0.index,
      IH: x0 => x0.value,
      II: x0 => x0.src,
      IJ: x0 => x0.offsetHeight,
      IK: x0 => x0.result,
      IL: (x0,x1) => { x0.onmessage = x1 },
      IM: (x0,x1) => { x0.controls = x1 },
      IN: x0 => x0.attachStreamToVideo,
      IO: x0 => x0.format,
      IP: x0 => x0.geolocation,
      IQ: (x0,x1) => { x0.loop = x1 },
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      JD: x0 => x0.target,
      JE: f => f.dartFunction,
      JF: x0 => x0.pointerId,
      JG: x0 => x0.next(),
      JH: x0 => x0.selectionDirection,
      JI: x0 => x0.close(),
      JJ: x0 => x0.offsetWidth,
      JK: () => new XMLHttpRequest(),
      JL: x0 => x0.canvasKitMaximumSurfaces,
      JM: (x0,x1) => { x0.muted = x1 },
      JN: () => new Map(),
      JO: x0 => x0.y,
      JP: x0 => x0.lang,
      JQ: (x0,x1) => { x0.crossOrigin = x1 },
      K: o => o,
      KB: x0 => new Uint8Array(x0),
      KC: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      KD: x0 => x0.clientY,
      KE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      KF: x0 => x0.getCoalescedEvents(),
      KG: x0 => x0.value,
      KH: x0 => x0.selectionStart,
      KI: (o, p, v) => o[p] = v,
      KJ: x0 => x0.stopPropagation(),
      KK: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      KL: x0 => x0.nextSibling,
      KM: (x0,x1) => { x0.playsInline = x1 },
      KN: (x0,x1,x2) => x0.set(x1,x2),
      KO: x0 => x0.x,
      KP: x0 => x0.getVoices(),
      KQ: (x0,x1) => { x0.preload = x1 },
      L: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      LB: x0 => new Uint8ClampedArray(x0),
      LC: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      LD: x0 => x0.clientX,
      LE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      LF: s => s.trimLeft(),
      LG: x0 => x0.done,
      LH: x0 => x0.selectionEnd,
      LI: x0 => x0.height,
      LJ: x0 => x0.disabled,
      LK: x0 => x0.send(),
      LL: (x0,x1) => x0.debug(x1),
      LM: (x0,x1) => { x0.pointerEvents = x1 },
      LN: (x0,x1) => x0.querySelector(x1),
      LO: x0 => x0.cornerPoints,
      LP: () => globalThis.speechSynthesis,
      LQ: x0 => x0.extraAssets,
      M: x0 => x0.index,
      MB: x0 => new Int16Array(x0),
      MC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      MD: (x0,x1,x2) => x0.addEventListener(x1,x2),
      ME: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      MF: s => s.toUpperCase(),
      MG: (o, m, a) => o[m].apply(o, a),
      MH: x0 => x0.value,
      MI: x0 => x0.width,
      MJ: (x0,x1) => { x0.min = x1 },
      MK: x0 => x0.type,
      ML: x0 => x0.hostElement,
      MM: (x0,x1) => { x0.transformOrigin = x1 },
      MN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      MO: x0 => globalThis.URL.revokeObjectURL(x0),
      MP: (x0,x1) => { x0.pitch = x1 },
      MQ: x0 => x0.fontManifest,
      N: o => String(o),
      NB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      NC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      ND: (x0,x1,x2) => x0.setAttribute(x1,x2),
      NE: (o, i) => o[i],
      NF: x0 => x0.pop(),
      NG: x0 => x0.iterator,
      NH: x0 => x0.selectionDirection,
      NI: (x0,x1,x2,x3,x4,x5) => x0.createImageBitmap(x1,x2,x3,x4,x5),
      NJ: (x0,x1) => { x0.max = x1 },
      NK: x0 => x0.response,
      NL: x0 => x0.location,
      NM: (x0,x1) => { x0.objectFit = x1 },
      NN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      NO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      NP: (x0,x1) => { x0.volume = x1 },
      NQ: x0 => x0.assetManifest,
      O: o => o === undefined,
      OB: x0 => new Uint16Array(x0),
      OC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      OD: (x0,x1) => x0.closest(x1),
      OE: o => o.length,
      OF: x0 => x0.flags,
      OG: () => globalThis.Symbol,
      OH: x0 => x0.selectionStart,
      OI: (x0,x1,x2) => x0.createImageBitmap(x1,x2),
      OJ: (x0,x1) => { x0.disabled = x1 },
      OK: (x0,x1) => { x0.responseType = x1 },
      OL: (x0,x1) => x0.getModifierState(x1),
      OM: (x0,x1) => { x0.width = x1 },
      ON: (x0,x1) => x0.appendChild(x1),
      OO: (x0,x1,x2,x3) => x0.toBlob(x1,x2,x3),
      OP: (x0,x1) => { x0.rate = x1 },
      OQ: x0 => x0.buildConfig,
      P: (x0,x1) => x0.exec(x1),
      PB: x0 => new Int32Array(x0),
      PC: (x0,x1) => x0.querySelector(x1),
      PD: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      PE: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      PF: (a, s) => a.join(s),
      PG: (x0,x1) => new Intl.Segmenter(x0,x1),
      PH: x0 => x0.selectionEnd,
      PI: (x0,x1) => x0.createImageBitmap(x1),
      PJ: (x0,x1) => { x0.scrollLeft = x1 },
      PK: x0 => x0.vendor,
      PL: x0 => x0.metaKey,
      PM: (x0,x1) => { x0.height = x1 },
      PN: x0 => x0.head,
      PO: x0 => x0.size,
      PP: (x0,x1) => { x0.voice = x1 },
      PQ: x0 => x0.length,
      Q: (x0,x1) => { x0.lastIndex = x1 },
      QB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      QC: (x0,x1) => x0.item(x1),
      QD: (handle) => clearTimeout(handle),
      QE: x0 => x0.language,
      QF: (x0,x1) => x0.error(x1),
      QG: x0 => x0.Segmenter,
      QH: (x0,x1) => { x0.name = x1 },
      QI: x0 => new Blob(x0),
      QJ: (x0,x1) => { x0.spellcheck = x1 },
      QK: x0 => x0.navigator,
      QL: x0 => x0.altKey,
      QM: x0 => x0.getSupportedConstraints(),
      QN: (x0,x1) => { x0.onerror = x1 },
      QO: (x0,x1,x2,x3,x4,x5) => x0.drawImage(x1,x2,x3,x4,x5),
      QP: x0 => x0.name,
      QQ: x0 => x0.getReader(),
      R: o => o,
      RB: x0 => new Uint32Array(x0),
      RC: x0 => x0.length,
      RD: x0 => x0.maxTouchPoints,
      RE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      RF: () => globalThis.console,
      RG: x0 => x0.buffer,
      RH: (x0,x1) => { x0.placeholder = x1 },
      RI: x0 => x0.close(),
      RJ: (x0,x1) => { x0.disabled = x1 },
      RK: () => globalThis.window,
      RL: x0 => x0.ctrlKey,
      RM: x0 => ({ideal: x0}),
      RN: (x0,x1) => x0.removeChild(x1),
      RO: (x0,x1) => x0.getContext(x1),
      RP: (x0,x1) => { x0.lang = x1 },
      RQ: x0 => x0.value,
      S: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      SB: x0 => new Float32Array(x0),
      SC: (x0,x1) => x0.querySelectorAll(x1),
      SD: x0 => x0.platform,
      SE: () => globalThis.window.FinalizationRegistry,
      SF: s => s.trimRight(),
      SG: x0 => x0.wasmMemory,
      SH: (x0,x1) => { x0.autocomplete = x1 },
      SI: x0 => x0.naturalHeight,
      SJ: x0 => x0.abort(),
      SK: o => o.byteLength,
      SL: x0 => x0.isComposing,
      SM: (x0,x1,x2) => ({width: x0,height: x1,deviceId: x2}),
      SN: (x0,x1) => { x0.onload = x1 },
      SO: x0 => x0.height,
      SP: x0 => x0.pause(),
      SQ: x0 => x0.done,
      T: o => o instanceof RegExp,
      TB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      TC: (x0,x1) => x0.getAttribute(x1),
      TD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      TE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      TF: x0 => x0.blur(),
      TG: () => globalThis.window._flutter_skwasmInstance,
      TH: (x0,x1) => { x0.type = x1 },
      TI: x0 => x0.naturalWidth,
      TJ: () => new AbortController(),
      TK: (o, p) => p in o,
      TL: x0 => x0.code,
      TM: x0 => ({video: x0}),
      TN: (x0,x1) => { x0.src = x1 },
      TO: x0 => x0.width,
      TP: x0 => x0.cancel(),
      TQ: x0 => x0.read(),
      U: (string, times) => string.repeat(times),
      UB: x0 => new Float64Array(x0),
      UC: x0 => x0.remove(),
      UD: Date.now,
      UE: x0 => new window.FinalizationRegistry(x0),
      UF: x0 => x0.button,
      UG: () => new TextDecoder(),
      UH: (x0,x1) => { x0.name = x1 },
      UI: (x0,x1) => { x0.src = x1 },
      UJ: (x0,x1,x2,x3,x4,x5) => ({method: x0,headers: x1,body: x2,credentials: x3,redirect: x4,signal: x5}),
      UK: x0 => x0.groups,
      UL: x0 => x0.repeat,
      UM: (x0,x1) => ({width: x0,height: x1}),
      UN: (x0,x1) => { x0.crossOrigin = x1 },
      UO: (x0,x1) => { x0.src = x1 },
      UP: x0 => x0.resume(),
      UQ: x0 => x0.body,
      V: o => o,
      VB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      VC: (x0,x1) => x0.appendChild(x1),
      VD: (x0,x1) => x0.contains(x1),
      VE: (x0,x1) => x0.unregister(x1),
      VF: (x0,x1) => x0.prepend(x1),
      VG: (map, o, v) => map.set(o, v),
      VH: (x0,x1) => { x0.placeholder = x1 },
      VI: x0 => x0.displayHeight,
      VJ: (x0,x1) => globalThis.fetch(x0,x1),
      VK: (x0,x1) => globalThis.window.open(x0,x1),
      VL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      VM: (x0,x1,x2) => ({width: x0,height: x1,facingMode: x2}),
      VN: (x0,x1) => { x0.lang = x1 },
      VO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      VP: (x0,x1) => x0.speak(x1),
      VQ: x0 => x0.assetBase,
      W: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      WB: x0 => new ArrayBuffer(x0),
      WC: (x0,x1) => x0.append(x1),
      WD: (decoder, codeUnits) => decoder.decode(codeUnits),
      WE: x0 => x0.preventDefault(),
      WF: x0 => x0.parentElement,
      WG: (map, o) => map.get(o),
      WH: (x0,x1) => { x0.scrollTop = x1 },
      WI: x0 => x0.displayWidth,
      WJ: (x0,x1) => x0.get(x1),
      WK: x0 => globalThis.URL.createObjectURL(x0),
      WL: (x0,x1) => x0.canShare(x1),
      WM: (x0,x1) => x0.getUserMedia(x1),
      WN: (x0,x1) => { x0.type = x1 },
      WO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      WP: (x0,x1) => { x0.text = x1 },
      WQ: x0 => x0.loader,
      X: x0 => x0.dotAll,
      XB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      XC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      XD: () => new TextDecoder("utf-8", {fatal: true}),
      XE: x0 => x0.parent,
      XF: x0 => x0.innerHeight,
      XG: () => new WeakMap(),
      XH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      XI: x0 => x0.duration,
      XJ: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1,x2) { return wasmFunction(f,arguments.length,x0,x1,x2) }),
      XK: x0 => ({type: x0}),
      XL: (x0,x1) => x0.share(x1),
      XM: x0 => x0.deviceId,
      XN: (x0,x1) => { x0.defer = x1 },
      XO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      XP: () => new SpeechSynthesisUtterance(),
      XQ: () => globalThis._flutter,
      Y: x0 => x0.unicode,
      YB: (x0,x1,x2) => new DataView(x0,x1,x2),
      YC: x0 => x0.style,
      YD: () => new TextDecoder("utf-8", {fatal: false}),
      YE: x0 => x0.timeStamp,
      YF: x0 => x0.innerWidth,
      YG: (d, digits) => d.toFixed(digits),
      YH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      YI: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      YJ: (x0,x1) => x0.forEach(x1),
      YK: (x0,x1) => new Blob(x0,x1),
      YL: x0 => x0.message,
      YM: x0 => x0.getCapabilities(),
      YN: (x0,x1) => { x0.async = x1 },
      YO: (x0,x1) => { x0.oncancel = x1 },
      YP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      Z: x0 => x0.ignoreCase,
      ZB: (o, p) => o[p],
      ZC: x0 => x0.debugShowSemanticsNodes,
      ZD: (a, i, v) => a[i] = v,
      ZE: (x0,x1) => x0.hasAttribute(x1),
      ZF: x0 => x0.height,
      ZG: x0 => x0.maxHeight,
      ZH: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      ZI: (x0,x1) => x0.decode(x1),
      ZJ: x0 => x0.name,
      ZK: (x0,x1,x2,x3) => x0.putImageData(x1,x2,x3),
      ZL: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      ZM: () => ({}),
      ZN: (x0,x1) => { x0.id = x1 },
      ZO: (x0,x1) => { x0.onchange = x1 },
      ZP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      a: x0 => x0.multiline,
      aB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      aC: (x0,x1) => x0.warn(x1),
      aD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      aE: x0 => x0.type,
      aF: x0 => x0.width,
      aG: x0 => x0.maxWidth,
      aH: x0 => x0.keyCode,
      aI: x0 => x0.image,
      aJ: x0 => x0.statusText,
      aK: x0 => x0.arrayBuffer(),
      aL: (x0,x1) => x0.createElement(x1),
      aM: (x0,x1) => x0.applyConstraints(x1),
      aN: x0 => x0.videoHeight,
      aO: x0 => x0.type,
      aP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      b: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      bB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      bC: x0 => x0.console,
      bD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      bE: (x0,x1) => x0.getModifierState(x1),
      bF: x0 => x0.clientHeight,
      bG: x0 => x0.minHeight,
      bH: (x0,x1) => x0.scrollIntoView(x1),
      bI: x0 => x0.close(),
      bJ: x0 => x0.url,
      bK: (x0,x1) => x0.transferFromImageBitmap(x1),
      bL: x0 => x0.click(),
      bM: (x0,x1) => { x0.whiteBalanceMode = x1 },
      bN: x0 => x0.videoWidth,
      bO: x0 => x0.lastModified,
      bP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      c: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      cB: o => o.byteOffset,
      cC: () => globalThis.window,
      cD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      cE: x0 => x0.buttons,
      cF: x0 => x0.clientWidth,
      cG: x0 => x0.minWidth,
      cH: x0 => x0.multiViewEnabled,
      cI: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),
      cJ: x0 => x0.status,
      cK: x0 => x0.rasterEndMilliseconds,
      cL: x0 => x0.remove(),
      cM: x0 => x0.whiteBalanceMode,
      cN: x0 => x0.stream,
      cO: x0 => x0.name,
      cP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      d: (x0,x1) => x0.didCreateEngineInitializer(x1),
      dB: o => o.buffer,
      dC: (o, c) => o instanceof c,
      dD: (s) => +s,
      dE: x0 => x0.ctrlKey,
      dF: x0 => x0.isConnected,
      dG: x0 => x0.debugSkipFontRetryDelay,
      dH: (x0,x1) => x0.replaceWith(x1),
      dI: x0 => new window.ImageDecoder(x0),
      dJ: x0 => x0.getReader(),
      dK: x0 => x0.rasterStartMilliseconds,
      dL: (o, a) => o + a,
      dM: (x0,x1) => { x0.exposureMode = x1 },
      dN: x0 => x0.play(),
      dO: (x0,x1) => x0.item(x1),
      dP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      e: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      eB: Function.prototype.call.bind(DataView.prototype.getUint8),
      eC: (x0,x1) => x0[x1],
      eD: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      eE: x0 => x0.getBoundingClientRect(),
      eF: x0 => x0.head,
      eG: x0 => x0.status,
      eH: (x0,x1) => { x0.className = x1 },
      eI: x0 => x0.name,
      eJ: x0 => x0.read(),
      eK: x0 => x0.imageBitmaps,
      eL: x0 => x0.children,
      eM: x0 => x0.exposureMode,
      eN: x0 => x0.paused,
      eO: x0 => x0.length,
      eP: (x0,x1) => { x0.onboundary = x1 },
      f: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      fB: (b, o) => new DataView(b, o),
      fC: x0 => x0.length,
      fD: s => s.trim(),
      fE: x0 => x0.y,
      fF: (x0,x1) => { x0.content = x1 },
      fG: (x0,x1,x2) => x0.set(x1,x2),
      fH: (x0,x1) => { x0.tabIndex = x1 },
      fI: x0 => x0.repetitionCount,
      fJ: x0 => x0.value,
      fK: (x0,x1) => { x0.height = x1 },
      fL: x0 => x0.body,
      fM: (x0,x1) => { x0.focusMode = x1 },
      fN: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      fO: x0 => x0.files,
      fP: (x0,x1) => { x0.onerror = x1 },
      g: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      gB: (b, o, l) => new DataView(b, o, l),
      gC: (string, token) => string.split(token),
      gD: x0 => x0.classList,
      gE: x0 => x0.x,
      gF: (x0,x1) => { x0.name = x1 },
      gG: x0 => x0.arrayBuffer(),
      gH: (x0,x1) => { x0.action = x1 },
      gI: x0 => x0.frameCount,
      gJ: x0 => x0.done,
      gK: (x0,x1) => { x0.width = x1 },
      gL: (x0,x1) => { x0.download = x1 },
      gM: x0 => x0.focusMode,
      gN: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      gO: x0 => x0.target,
      gP: (x0,x1) => { x0.onresume = x1 },
      h: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      hB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      hC: o => o instanceof Array,
      hD: x0 => x0.relatedTarget,
      hE: x0 => x0.top,
      hF: (x0,x1) => x0.removeChild(x1),
      hG: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      hH: (x0,x1) => { x0.method = x1 },
      hI: x0 => x0.selectedTrack,
      hJ: x0 => x0.cancel(),
      hK: x0 => x0.convertToBlob(),
      hL: (x0,x1) => { x0.display = x1 },
      hM: x0 => x0.enumerateDevices(),
      hN: (x0,x1,x2) => x0.readBarcodes(x1,x2),
      hO: (x0,x1) => x0.replaceChildren(x1),
      hP: (x0,x1) => { x0.onpause = x1 },
      i: x0 => new Promise(x0),
      iB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      iC: (a, i) => a[i],
      iD: x0 => x0.hasFocus(),
      iE: x0 => x0.left,
      iF: x0 => x0.firstChild,
      iG: (x0,x1) => x0.fetch(x1),
      iH: (x0,x1) => { x0.noValidate = x1 },
      iI: x0 => x0.completed,
      iJ: x0 => x0.body,
      iK: (x0,x1,x2) => new ImageData(x0,x1,x2),
      iL: x0 => x0.style,
      iM: x0 => x0.deviceId,
      iN: x0 => x0.text,
      iO: (x0,x1,x2) => x0.setAttribute(x1,x2),
      iP: (x0,x1) => { x0.onend = x1 },
      j: (x0,x1,x2) => x0.call(x1,x2),
      jB: Function.prototype.call.bind(DataView.prototype.setFloat64),
      jC: a => a.length,
      jD: x0 => x0.shiftKey,
      jE: x0 => x0.scrollTop,
      jF: x0 => x0.viewConstraints,
      jG: x0 => x0.fontFallbackBaseUrl,
      jH: x0 => x0.click(),
      jI: x0 => x0.ready,
      jJ: x0 => x0.headers,
      jK: (x0,x1) => x0.getContext(x1),
      jL: (x0,x1) => { x0.href = x1 },
      jM: x0 => x0.kind,
      jN: x0 => x0.format,
      jO: (x0,x1) => { x0.accept = x1 },
      jP: (x0,x1) => { x0.onstart = x1 },
      k: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      kB: (t, s) => t.set(s),
      kC: (x0,x1) => x0.test(x1),
      kD: x0 => x0.body,
      kE: x0 => x0.offsetTop,
      kF: x0 => x0.hostElement,
      kG: (handle) => clearInterval(handle),
      kH: (x0,x1) => x0.getElementsByClassName(x1),
      kI: x0 => x0.tracks,
      kJ: x0 => x0.signal,
      kK: (x0,x1) => new OffscreenCanvas(x0,x1),
      kL: () => globalThis.document,
      kM: x0 => x0.mediaDevices,
      kN: x0 => x0.bytes,
      kO: (x0,x1) => { x0.multiple = x1 },
      kP: x0 => x0.localService,
      l: x0 => new Array(x0),
      lB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      lC: x0 => x0.userAgent,
      lD: x0 => x0.visibilityState,
      lE: x0 => x0.scrollLeft,
      lF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lG: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      lH: (x0,x1) => x0.dispatchEvent(x1),
      lI: () => globalThis.window.ImageDecoder,
      lJ: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      lK: x0 => x0.allocationSize(),
      lL: (x0,x1,x2) => ({files: x0,title: x1,text: x2}),
      lM: x0 => x0.facingMode,
      lN: x0 => x0.y,
      lO: (x0,x1) => { x0.type = x1 },
      lP: x0 => x0.voice,
      m: o => [o],
      mB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      mC: x0 => x0.navigator,
      mD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      mE: x0 => x0.offsetLeft,
      mF: x0 => ({runApp: x0}),
      mG: () => Date.now(),
      mH: (x0,x1) => x0.createEvent(x1),
      mI: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      mJ: (x0,x1) => x0.getRandomValues(x1),
      mK: (x0,x1) => x0.copyTo(x1),
      mL: (x0,x1) => ({files: x0,text: x1}),
      mM: x0 => x0.mediaDevices,
      mN: x0 => x0.x,
      mO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      mP: x0 => x0.close(),
      n: (o0, o1) => [o0, o1],
      nB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      nC: Function.prototype.call.bind(String.prototype.toLowerCase),
      nD: x0 => x0.disconnect(),
      nE: x0 => x0.offsetParent,
      nF: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      nG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      nH: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      nI: (a, s, e) => a.slice(s, e),
      nJ: () => globalThis.crypto,
      nK: (x0,x1) => { x0.height = x1 },
      nL: (x0,x1) => ({files: x0,title: x1}),
      nM: () => globalThis.BarcodeDetector.getSupportedFormats(),
      nN: x0 => x0.bottomLeft,
      nO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      nP: x0 => x0.disconnect(),
      o: (o0, o1, o2) => [o0, o1, o2],
      oB: Function.prototype.call.bind(DataView.prototype.getUint32),
      oC: Object.is,
      oD: x0 => new Intl.Locale(x0),
      oE: x0 => x0.offsetY,
      oF: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      oG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      oH: x0 => x0.readText(),
      oI: x0 => x0.decode(),
      oJ: l => new DataView(new ArrayBuffer(l)),
      oK: (x0,x1) => { x0.width = x1 },
      oL: x0 => ({files: x0}),
      oM: (x0,x1) => x0.call(x1),
      oN: x0 => x0.bottomRight,
      oO: (x0,x1,x2) => ({enableHighAccuracy: x0,timeout: x1,maximumAge: x2}),
      oP: (x0,x1) => { x0.src = x1 },
      p: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      pB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      pC: x0 => x0.vendor,
      pD: x0 => x0.region,
      pE: x0 => x0.offsetX,
      pF: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      pG: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      pH: x0 => x0.clipboard,
      pI: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      pJ: () => new Array(),
      pK: (x0,x1) => x0.toDataURL(x1),
      pL: (x0,x1) => ({title: x0,text: x1}),
      pM: x0 => x0.reset,
      pN: x0 => x0.topRight,
      pO: (x0,x1,x2,x3) => x0.watchPosition(x1,x2,x3),
      pP: x0 => x0.pause(),
      q: (x0,x1,x2) => { x0[x1] = x2 },
      qB: Function.prototype.call.bind(DataView.prototype.getInt32),
      qC: (x0,x1) => x0.createTextNode(x1),
      qD: x0 => x0.script,
      qE: (o, p, r) => o.replace(p, () => r),
      qF: () => typeof dartUseDateNowForTicks !== "undefined",
      qG: x0 => x0.history,
      qH: (x0,x1) => x0.writeText(x1),
      qI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qJ: (x0,x1) => new WebSocket(x0,x1),
      qK: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      qL: x0 => ({text: x0}),
      qM: x0 => x0.stopContinuousDecode,
      qN: x0 => x0.topLeft,
      qO: x0 => x0.message,
      qP: x0 => x0.currentTime,
      r: (o, p) => o[p],
      rB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      rC: (x0,x1) => { x0.id = x1 },
      rD: x0 => x0.language,
      rE: (o, p, r) => o.replaceAll(p, () => r),
      rF: () => Date.now(),
      rG: x0 => x0.search,
      rH: x0 => x0.unlock(),
      rI: (x0,x1,x2) => x0.addEventListener(x1,x2),
      rJ: x0 => x0.reason,
      rK: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      rL: () => ({}),
      rM: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      rN: x0 => x0.position,
      rO: x0 => x0.code,
      rP: (x0,x1) => { x0.currentTime = x1 },
      s: () => globalThis,
      sB: o => o instanceof Uint16Array,
      sC: (x0,x1) => { x0.nonce = x1 },
      sD: x0 => x0.languages,
      sE: x0 => x0.deltaMode,
      sF: () => 1000 * performance.now(),
      sG: x0 => x0.location,
      sH: (x0,x1) => x0.lock(x1),
      sI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      sJ: x0 => x0.code,
      sK: (x0,x1) => x0.getContext(x1),
      sL: (x0,x1,x2) => new File(x0,x1,x2),
      sM: (x0,x1,x2,x3) => x0.call(x1,x2,x3),
      sN: x0 => x0.isValid,
      sO: x0 => x0.speed,
      sP: x0 => x0.resume(),
      t: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      tB: Function.prototype.call.bind(DataView.prototype.getUint16),
      tC: x0 => x0.nonce,
      tD: (x0,x1) => x0.observe(x1),
      tE: x0 => x0.deltaY,
      tF: (x0,x1) => x0.requestAnimationFrame(x1),
      tG: x0 => x0.pathname,
      tH: x0 => x0.orientation,
      tI: x0 => x0.send(),
      tJ: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      tK: x0 => x0.format,
      tL: (x0,x1) => { x0.type = x1 },
      tM: x0 => x0.text,
      tN: (x0,x1,x2,x3) => ({formats: x0,tryHarder: x1,tryRotate: x2,tryInvert: x3}),
      tO: x0 => x0.heading,
      tP: x0 => x0.state,
      u: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      uB: o => o instanceof Int16Array,
      uC: () => globalThis.window.flutterConfiguration,
      uD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      uE: x0 => x0.deltaX,
      uF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      uG: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      uH: (x0,x1) => x0.querySelector(x1),
      uI: x0 => x0.status,
      uJ: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      uK: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      uL: x0 => x0.userAgent,
      uM: x0 => x0.barcodeFormat,
      uN: (x0,x1,x2) => ({tryHarder: x0,tryRotate: x1,tryInvert: x2}),
      uO: x0 => x0.accuracy,
      uP: () => new AudioContext(),
      v: (x0,x1) => ({addView: x0,removeView: x1}),
      vB: Function.prototype.call.bind(DataView.prototype.getInt16),
      vC: (x0,x1) => x0.attachShadow(x1),
      vD: x0 => new ResizeObserver(x0),
      vE: x0 => x0.wheelDeltaY,
      vF: x0 => x0.now(),
      vG: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      vH: (x0,x1) => { x0.title = x1 },
      vI: x0 => x0.response,
      vJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      vK: x0 => x0.data,
      vL: (x0,x1) => x0.key(x1),
      vM: x0 => x0.rawBytes,
      vN: () => globalThis.ZXingWASM,
      vO: x0 => x0.altitudeAccuracy,
      vP: (x0,x1) => x0.createMediaElementSource(x1),
      w: (l, r) => l === r,
      wB: o => o instanceof Uint8ClampedArray,
      wC: (x0,x1) => x0.createElement(x1),
      wD: (x0,x1) => x0.getPropertyValue(x1),
      wE: x0 => x0.wheelDeltaX,
      wF: x0 => x0.performance,
      wG: o => Object.keys(o),
      wH: (x0,x1) => x0.vibrate(x1),
      wI: (x0,x1,x2) => x0.setRequestHeader(x1,x2),
      wJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      wK: (x0,x1) => x0.getItem(x1),
      wL: x0 => x0.length,
      wM: x0 => x0.y,
      wN: (x0,x1) => { x0.height = x1 },
      wO: x0 => x0.altitude,
      wP: x0 => x0.createGain(),
      x: x0 => x0.random(),
      xB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      xC: x0 => x0.scale,
      xD: x0 => globalThis.parseFloat(x0),
      xE: x0 => x0.bottom,
      xF: x0 => new Uint8Array(x0),
      xG: x0 => x0.state,
      xH: x0 => x0.content,
      xI: (x0,x1) => { x0.responseType = x1 },
      xJ: (o, t) => typeof o === t,
      xK: x0 => x0.localStorage,
      xL: x0 => x0.getTracks(),
      xM: x0 => x0.x,
      xN: (x0,x1) => { x0.width = x1 },
      xO: x0 => x0.timestamp,
      xP: x0 => x0.createStereoPanner(),
      y: () => globalThis.Math,
      yB: Function.prototype.call.bind(DataView.prototype.setInt32),
      yC: x0 => x0.visualViewport,
      yD: (x0,x1) => x0.getComputedStyle(x1),
      yE: x0 => x0.right,
      yF: (x0,x1,x2) => x0.slice(x1,x2),
      yG: x0 => x0.hash,
      yH: x0 => x0.document,
      yI: () => new XMLHttpRequest(),
      yJ: x0 => x0.data,
      yK: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      yL: x0 => x0.stop(),
      yM: x0 => x0.resultPoints,
      yN: x0 => x0.height,
      yO: x0 => x0.longitude,
      yP: (x0,x1) => x0.connect(x1),
      z: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      zB: Function.prototype.call.bind(DataView.prototype.setUint32),
      zC: x0 => x0.devicePixelRatio,
      zD: x0 => x0.documentElement,
      zE: x0 => x0.clientY,
      zF: (x0,x1) => x0.decode(x1),
      zG: x0 => x0.state,
      zH: x0 => x0.naturalHeight,
      zI: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      zJ: (x0,x1,x2) => x0.close(x1,x2),
      zK: x0 => x0.history,
      zL: (x0,x1) => { x0.transform = x1 },
      zM: x0 => x0.message,
      zN: x0 => x0.width,
      zO: x0 => x0.latitude,
      zP: x0 => x0.load(),

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
