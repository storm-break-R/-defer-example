/* Pure Service Worker logic. Plain JS so it runs in the worker (importScripts)
 * and can be imported by tests (module.exports). */
(function (root) {
  'use strict';

  function stripSlashes(s) {
    return String(s).replace(/^\/+/, '');
  }

  /**
   * True only for same-origin URLs under the scope path whose path ends in ".js".
   * The second argument (request destination or mode) is accepted for the
   * documented signature and is not used.
   */
  function shouldIntercept(requestUrl, _destinationOrMode, origin, scopePath) {
    var url;
    try {
      url = new URL(requestUrl, origin);
    } catch (e) {
      return false;
    }
    if (url.origin !== origin) return false;
    var scope = scopePath || '/';
    if (scope.charAt(scope.length - 1) !== '/') scope += '/';
    var path = url.pathname;
    if (path !== scope.slice(0, -1) && path.indexOf(scope) !== 0) return false;
    return /\.js$/.test(path);
  }

  /**
   * Passes bytes through unchanged. Calls onProgress with the running total
   * after each chunk, and onEnd(total) once when the body is fully read.
   */
  function countingStream(body, onProgress, onEnd) {
    var reader = body.getReader();
    var total = 0;
    return new ReadableStream({
      pull: function (controller) {
        return reader.read().then(function (r) {
          if (r.done) {
            controller.close();
            if (onEnd) onEnd(total);
            return;
          }
          total += r.value.byteLength;
          controller.enqueue(r.value);
          if (onProgress) onProgress(total);
        });
      },
      cancel: function (reason) {
        return reader.cancel(reason);
      },
    });
  }

  function isBroken(url, broken, scopePath) {
    if (!broken || broken.length === 0) return false;
    var path;
    try {
      path = new URL(url, 'http://x.invalid').pathname;
    } catch (e) {
      path = String(url);
    }
    var scope = stripSlashes(scopePath || '');
    var candidates = [stripSlashes(path)];
    if (scope && candidates[0].indexOf(scope) === 0) {
      candidates.push(candidates[0].slice(scope.length));
    }
    for (var i = 0; i < broken.length; i++) {
      var entry = stripSlashes(broken[i]);
      if (candidates.indexOf(entry) !== -1) return true;
    }
    return false;
  }

  /**
   * opts: { fetchFn, request, config: {delayMs, broken, scopePath?}, now, sleep, post }
   * Applies the delay, answers 500 for broken URLs, otherwise fetches with
   * cache:'no-store' and returns a response whose body is counted.
   */
  function buildResponse(opts) {
    var request = opts.request;
    var config = opts.config || {};
    var now = opts.now;
    var url = request.url;
    var startedAt = now();

    opts.post({ type: 'start', url: url, t: startedAt });

    var delay = Number(config.delayMs) > 0 ? Number(config.delayMs) : 0;
    var waited = delay > 0 ? Promise.resolve(opts.sleep(delay)) : Promise.resolve();

    return waited.then(function () {
      if (isBroken(url, config.broken, config.scopePath)) {
        opts.post({ type: 'fail', url: url, t: now(), status: 500 });
        return new Response('Simulated failure', { status: 500, statusText: 'Internal Server Error' });
      }
      return Promise.resolve(opts.fetchFn(request, { cache: 'no-store' })).then(
        function (res) {
          if (!res.ok || !res.body) {
            opts.post({ type: 'fail', url: url, t: now(), status: res.status });
            return res;
          }
          var encoding = res.headers.get('content-encoding');
          var compressed = !!encoding && encoding.toLowerCase() !== 'identity';
          var length = res.headers.get('content-length');
          var parsed = length === null || length === '' ? NaN : Number(length);
          var total = compressed || !isFinite(parsed) ? null : parsed;

          var body = countingStream(
            res.body,
            function (bytes) {
              opts.post({ type: 'progress', url: url, t: now(), bytes: bytes, total: total });
            },
            function (bytes) {
              var t = now();
              opts.post({ type: 'end', url: url, t: t, bytes: bytes, durationMs: t - startedAt });
            }
          );
          var headers = new Headers(res.headers);
          if (compressed) {
            // Body is already decoded by the browser; drop stale encoding headers.
            headers.delete('content-encoding');
            headers.delete('content-length');
          }
          return new Response(body, {
            status: res.status,
            statusText: res.statusText,
            headers: headers,
          });
        },
        function (err) {
          opts.post({ type: 'fail', url: url, t: now(), status: 0 });
          throw err;
        }
      );
    });
  }

  var api = { shouldIntercept: shouldIntercept, countingStream: countingStream, buildResponse: buildResponse };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.DeferSwCore = api;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
