/* Service Worker event wiring. The logic lives in defer-sw-core.js.
 * install -> skipWaiting, activate -> clients.claim, message -> store config
 * (persisted in Cache Storage), fetch -> buildResponse for same-origin .js files. */
(function (root) {
  'use strict';

  var CONFIG_CACHE = 'defer-playground-sw-config';
  var CONFIG_KEY = '/__defer-playground-config__';
  var PROGRESS_THROTTLE_MS = 50;

  /**
   * Registers all handlers on `scope` (a ServiceWorkerGlobalScope or a fake).
   * Returns helpers used by tests.
   */
  function setup(scope, core) {
    var config = { delayMs: 0, broken: [] };
    var restored = null;

    function scopePath() {
      try {
        return new URL(scope.registration.scope).pathname;
      } catch (e) {
        return '/';
      }
    }

    function normalizeConfig(data) {
      var delay = Number(data && data.delayMs);
      return {
        delayMs: isFinite(delay) && delay > 0 ? delay : 0,
        broken: Array.isArray(data && data.broken) ? data.broken.map(String) : [],
      };
    }

    function configRequestUrl() {
      return new URL(CONFIG_KEY, scope.location.origin).href;
    }

    function persist() {
      return scope.caches.open(CONFIG_CACHE).then(function (cache) {
        return cache.put(configRequestUrl(), new Response(JSON.stringify(config)));
      });
    }

    function restore() {
      if (!restored) {
        restored = scope.caches
          .open(CONFIG_CACHE)
          .then(function (cache) {
            return cache.match(configRequestUrl());
          })
          .then(function (res) {
            return res ? res.json() : null;
          })
          .then(function (data) {
            if (data) config = normalizeConfig(data);
          })
          .catch(function () {
            /* keep defaults */
          });
      }
      return restored;
    }

    function broadcast(message) {
      return scope.clients
        .matchAll({ includeUncontrolled: true, type: 'window' })
        .then(function (list) {
          list.forEach(function (c) {
            c.postMessage(message);
          });
        })
        .catch(function () {});
    }

    var lastProgress = {};
    function post(message) {
      if (message.type === 'progress') {
        var last = lastProgress[message.url];
        if (last !== undefined && message.t - last < PROGRESS_THROTTLE_MS) return;
        lastProgress[message.url] = message.t;
      } else if (message.type === 'end' || message.type === 'fail') {
        delete lastProgress[message.url];
      }
      broadcast(message);
    }

    scope.addEventListener('install', function (event) {
      event.waitUntil(scope.skipWaiting());
    });

    scope.addEventListener('activate', function (event) {
      event.waitUntil(Promise.all([scope.clients.claim(), restore()]));
    });

    scope.addEventListener('message', function (event) {
      var data = event.data;
      if (data && data.type === 'clear-broken') {
        // Clear the broken selection (keep the delay), persist, then acknowledge.
        config = { delayMs: config.delayMs, broken: [] };
        restored = Promise.resolve();
        event.waitUntil(
          persist()
            .catch(function () {})
            .then(function () {
              return broadcast({ type: 'cleared' });
            })
        );
        return;
      }
      if (!data || data.type !== 'config') return;
      config = normalizeConfig(data);
      restored = Promise.resolve();
      event.waitUntil(persist().catch(function () {}));
    });

    scope.addEventListener('fetch', function (event) {
      var request = event.request;
      if (request.method !== 'GET') return;
      if (!core.shouldIntercept(request.url, request.destination || request.mode, scope.location.origin, scopePath())) {
        return;
      }
      event.respondWith(
        restore().then(function () {
          return core.buildResponse({
            fetchFn: function (req, init) {
              return scope.fetch(req, init);
            },
            request: request,
            config: { delayMs: config.delayMs, broken: config.broken, scopePath: scopePath() },
            now: function () {
              return Date.now();
            },
            sleep: function (ms) {
              return new Promise(function (resolve) {
                setTimeout(resolve, ms);
              });
            },
            post: post,
          });
        })
      );
    });

    return {
      getConfig: function () {
        return config;
      },
    };
  }

  var api = { setup: setup };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  // Auto-start only inside a real worker.
  if (typeof importScripts === 'function' && typeof root.addEventListener === 'function' && root.registration) {
    importScripts('defer-sw-core.js');
    setup(root, root.DeferSwCore);
  }
})(typeof self !== 'undefined' ? self : globalThis);
