window.__ModuleLoader__.load({id:'@homelab/dsh-resources',factory(require){const module={exports:{}};
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toCommonJS = (from) => {
  var entry = (__moduleCache ??= new WeakMap).get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function") {
    for (var key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(entry, key))
        __defProp(entry, key, {
          get: __accessProp.bind(from, key),
          enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
        });
  }
  __moduleCache.set(from, entry);
  return entry;
};
var __moduleCache;
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};

// ui/index.jsx
var exports_ui = {};
__export(exports_ui, {
  inject: () => inject,
  apply: () => apply
});
module.exports = __toCommonJS(exports_ui);
// locale/en.json
var en_default = {
  meta: {
    title: "Sites and applications",
    description: "Sites and Console stands with status checks and guarded stop and delete controls."
  },
  ui: {
    title: "Sites and applications",
    refresh: "Refresh",
    open: "Open on the right",
    empty: "No configured resources.",
    unavailable: "Resource service is unavailable.",
    unknown: "Runtime health is not verified.",
    noUrl: "No browser-accessible HTTPS address.",
    warnings: "Some sources could not be inspected.",
    loading: "Loading…",
    site: "Site",
    application: "Application",
    stand: "Stand",
    configured: "Configured",
    "workspace-present": "Workspace present",
    "workspace-missing": "Workspace missing",
    external: "Open in a new tab",
    running: "HTTP available; full application flow not verified.",
    stopped: "Stopped",
    removing: "Removing",
    checkedAt: "Checked:",
    notStartedAutomatically: "Opening is unavailable. Stands are not started automatically.",
    "stand-unavailable": "Stand unavailable or partially started.",
    "short-running": "Available",
    "short-stopped": "Stopped",
    "short-removing": "Removing",
    "short-workspace-missing": "Missing workspace",
    "short-stand-unavailable": "Unavailable",
    "short-unknown": "Not checked",
    stop: "Stop",
    delete: "Delete",
    confirm: "Confirm",
    cancel: "Cancel",
    working: "Working…",
    typeName: "Type the stand name:",
    stopWarning: "Stop stand containers and runtime? Workspace and dev database are preserved.",
    deleteWarning: "Delete the worktree, dev database, storage and stand resources? The local branch remains. This cannot be undone.",
    "action-invalid-request": "Invalid request.",
    "action-stale-target": "Stand changed. Refresh and try again.",
    "action-unsupported-target": "This stand cannot be managed here.",
    "action-confirmation-required": "Confirm the exact stand name.",
    "action-busy": "Another operation is running.",
    "action-dirty-worktree": "Local changes or untracked files exist. Deletion canceled.",
    "action-unpushed-commits": "Unpushed commits exist. Deletion canceled.",
    "action-operation-failed": "Operation did not complete. Refresh before retrying; some steps may have completed.",
    deleteUnsupported: "The standard wt command cannot safely delete this workspace location. Contact its owner.",
    noChatStand: "This chat has no stand. Ask the agent to bring one up.",
    noProjectStands: "This chat's project has no stands."
  }
};
// locale/ru.json
var ru_default = {
  meta: {
    title: "Сайты и приложения",
    description: "Каталог сайтов и стендов Console с проверкой состояния и защищёнными кнопками остановки и удаления."
  },
  ui: {
    title: "Сайты и приложения",
    refresh: "Обновить",
    open: "Открыть справа",
    empty: "Ресурсы не настроены.",
    unavailable: "Сервис ресурсов недоступен.",
    unknown: "Здоровье процесса не проверено.",
    noUrl: "Нет доступного браузеру HTTPS-адреса.",
    warnings: "Часть источников не удалось проверить.",
    loading: "Загрузка…",
    site: "Сайт",
    application: "Приложение",
    stand: "Стенд",
    configured: "Настроен",
    "workspace-present": "Каталог существует",
    "workspace-missing": "Каталог отсутствует",
    external: "Открыть новой вкладкой",
    running: "Доступен по HTTP; полный сценарий не проверен.",
    stopped: "Остановлен",
    removing: "Удаляется",
    checkedAt: "Проверено:",
    notStartedAutomatically: "Открытие недоступно. Стенды не запускаются автоматически.",
    "stand-unavailable": "Стенд недоступен или запущен частично.",
    "short-running": "Доступен",
    "short-stopped": "Остановлен",
    "short-removing": "Удаляется",
    "short-workspace-missing": "Нет каталога",
    "short-stand-unavailable": "Недоступен",
    "short-unknown": "Не проверен",
    stop: "Остановить",
    delete: "Удалить",
    confirm: "Подтвердить",
    cancel: "Отмена",
    working: "Выполняется…",
    typeName: "Введи имя стенда:",
    stopWarning: "Остановить контейнеры и runtime стенда? Рабочая папка и dev-БД сохранятся.",
    deleteWarning: "Удалить worktree, dev-БД, хранилище и ресурсы стенда? Локальная ветка остаётся. Действие необратимо.",
    "action-invalid-request": "Некорректный запрос.",
    "action-stale-target": "Стенд изменился. Обнови список и повтори.",
    "action-unsupported-target": "Управление этим стендом не поддерживается.",
    "action-confirmation-required": "Подтверди точное имя стенда.",
    "action-busy": "Другая операция уже выполняется.",
    "action-dirty-worktree": "Есть локальные изменения или неотслеживаемые файлы. Удаление отменено.",
    "action-unpushed-commits": "Есть незапушенные коммиты. Удаление отменено.",
    "action-operation-failed": "Операция не завершилась. Обнови статус перед повтором; часть шагов могла выполниться.",
    deleteUnsupported: "Штатный wt не поддерживает безопасное удаление этого расположения. Используй владельца окружения.",
    noChatStand: "У этого чата нет стенда. Попроси агента: «подними стенд».",
    noProjectStands: "У проекта этого чата нет стендов."
  }
};

// ui/panel.jsx
var import_react2 = require("react");

// ui/catalog.js
var import_react = require("react");
var API = "/api/homelab/resources";
var REQUEST_TIMEOUT_MS = 1e4;
function useCatalog(sessionId) {
  const [state, setState] = import_react.useState({ kind: "loading" });
  const [revision, setRevision] = import_react.useState(0);
  import_react.useEffect(() => {
    const controller = new AbortController;
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let active = true;
    setState({ kind: "loading" });
    readCatalog(sessionId, controller.signal).then((catalog) => {
      if (active) {
        setState({ kind: "loaded", catalog });
      }
    }, () => {
      if (active) {
        setState({ kind: "failed" });
      }
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [revision, sessionId]);
  return { state, refresh: () => setRevision((current) => current + 1) };
}
async function readCatalog(sessionId, signal) {
  const url = sessionId ? `${API}?session=${encodeURIComponent(sessionId)}` : API;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error("Resource request failed");
  }
  return response.json();
}

// ui/status.js
function resourceStatus(resource) {
  const state = resource.runtime?.state ?? (resource.observation === "workspace-missing" ? "workspace-missing" : "unknown");
  return state === "unavailable" ? "stand-unavailable" : state;
}
function groupResources(resources) {
  const groups = new Map;
  for (const resource of resources) {
    const group = groups.get(resource.projectId) ?? { id: resource.projectId, resources: [] };
    group.resources.push(resource);
    groups.set(resource.projectId, group);
  }
  return [...groups.values()];
}

// ui/panel.jsx
var jsx_runtime = require("react/jsx-runtime");
function ResourcePanel({ locale, sidebarRight, sessionId }) {
  import_react2.useSyncExternalStore((listener) => locale.subscribe(listener), () => locale.getSnapshot());
  const translate = locale.bind("workspaceResources");
  const { state, refresh } = useCatalog(sessionId);
  const [operationBusy, setOperationBusy] = import_react2.useState(false);
  function open(url) {
    sidebarRight.openTab("browser", { params: { url } });
  }
  return /* @__PURE__ */ jsx_runtime.jsxs("section", {
    className: "aw-resources",
    children: [
      /* @__PURE__ */ jsx_runtime.jsxs("header", {
        className: "aw-resource-header",
        children: [
          /* @__PURE__ */ jsx_runtime.jsx("h1", {
            children: translate("title")
          }),
          /* @__PURE__ */ jsx_runtime.jsx("button", {
            onClick: refresh,
            disabled: state.kind === "loading" || operationBusy,
            children: translate("refresh")
          })
        ]
      }),
      state.kind === "loading" && /* @__PURE__ */ jsx_runtime.jsx("p", {
        role: "status",
        children: translate("loading")
      }),
      state.kind === "failed" && /* @__PURE__ */ jsx_runtime.jsx("p", {
        role: "alert",
        children: translate("unavailable")
      }),
      state.kind === "loaded" && /* @__PURE__ */ jsx_runtime.jsx(ResourceList, {
        catalog: state.catalog,
        translate,
        open,
        sessionId,
        refresh,
        operationBusy,
        setOperationBusy
      })
    ]
  });
}
function ResourceList({ catalog, translate, open, sessionId, refresh, operationBusy, setOperationBusy }) {
  return /* @__PURE__ */ jsx_runtime.jsxs(jsx_runtime.Fragment, {
    children: [
      catalog.resources.length === 0 && /* @__PURE__ */ jsx_runtime.jsx("p", {
        children: translate(emptyMessage(catalog.scope))
      }),
      catalog.warnings.length > 0 && /* @__PURE__ */ jsx_runtime.jsx("p", {
        role: "status",
        children: translate("warnings")
      }),
      groupResources(catalog.resources).map((group) => /* @__PURE__ */ jsx_runtime.jsxs("section", {
        className: "aw-resource-group",
        "aria-label": group.id,
        children: [
          /* @__PURE__ */ jsx_runtime.jsxs("h2", {
            children: [
              group.id,
              /* @__PURE__ */ jsx_runtime.jsx("span", {
                children: group.resources.length
              })
            ]
          }),
          /* @__PURE__ */ jsx_runtime.jsx("ul", {
            children: group.resources.map((resource) => /* @__PURE__ */ jsx_runtime.jsx(ResourceRow, {
              resource,
              translate,
              open,
              sessionId,
              refresh,
              operationBusy,
              setOperationBusy
            }, resource.id))
          })
        ]
      }, group.id))
    ]
  });
}
function StandControls({ resource, translate, refresh, operationBusy, setOperationBusy }) {
  const [confirmation, setConfirmation] = import_react2.useState();
  const [typedName, setTypedName] = import_react2.useState("");
  const [busy, setBusy] = import_react2.useState(false);
  const [error, setError] = import_react2.useState();
  function stop() {
    setConfirmation("stop");
    setError(undefined);
  }
  function remove() {
    setConfirmation("delete");
    setTypedName("");
    setError(undefined);
  }
  function cancel() {
    setConfirmation(undefined);
  }
  function changeName(event) {
    setTypedName(event.target.value);
  }
  async function execute() {
    setBusy(true);
    setOperationBusy(true);
    setError(undefined);
    try {
      const response = await fetch("/api/homelab/resources/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: confirmation, id: resource.id, revision: resource.controls.revision, confirm: confirmation === "delete" ? typedName : resource.name })
      });
      const result = await response.json();
      if (!result.ok) {
        setError(translate(`action-${result.code}`));
      } else {
        setConfirmation(undefined);
        refresh();
      }
    } catch {
      setError(translate("action-operation-failed"));
    } finally {
      setBusy(false);
      setOperationBusy(false);
    }
  }
  return /* @__PURE__ */ jsx_runtime.jsxs("div", {
    className: "aw-stand-controls",
    children: [
      resource.controls.stop && /* @__PURE__ */ jsx_runtime.jsx("button", {
        onClick: stop,
        disabled: operationBusy,
        children: translate("stop")
      }),
      /* @__PURE__ */ jsx_runtime.jsx("button", {
        className: "aw-danger",
        onClick: remove,
        disabled: operationBusy || !resource.controls.delete,
        title: !resource.controls.delete ? translate("deleteUnsupported") : undefined,
        children: translate("delete")
      }),
      confirmation && /* @__PURE__ */ jsx_runtime.jsxs("div", {
        className: "aw-stand-confirm",
        role: "group",
        "aria-label": translate(confirmation),
        children: [
          /* @__PURE__ */ jsx_runtime.jsxs("p", {
            children: [
              translate(confirmation === "delete" ? "deleteWarning" : "stopWarning"),
              " ",
              /* @__PURE__ */ jsx_runtime.jsx("strong", {
                children: resource.name
              })
            ]
          }),
          confirmation === "delete" && /* @__PURE__ */ jsx_runtime.jsxs("label", {
            children: [
              translate("typeName"),
              /* @__PURE__ */ jsx_runtime.jsx("input", {
                value: typedName,
                onChange: changeName,
                disabled: operationBusy,
                autoComplete: "off"
              })
            ]
          }),
          /* @__PURE__ */ jsx_runtime.jsx("button", {
            onClick: execute,
            disabled: operationBusy || confirmation === "delete" && typedName !== resource.name,
            children: translate(busy ? "working" : "confirm")
          }),
          /* @__PURE__ */ jsx_runtime.jsx("button", {
            onClick: cancel,
            disabled: operationBusy,
            children: translate("cancel")
          }),
          error && /* @__PURE__ */ jsx_runtime.jsx("p", {
            role: "alert",
            children: error
          })
        ]
      })
    ]
  });
}
function ResourceRow({ resource, translate, open, sessionId, refresh, operationBusy, setOperationBusy }) {
  const status = resourceStatus(resource);
  const checkedAt = resource.runtime?.checkedAt;
  const details = [translate(status), checkedAt && `${translate("checkedAt")} ${new Date(checkedAt).toLocaleString()}`, resource.runtime?.httpStatus && `HTTP ${resource.runtime.httpStatus}`].filter(Boolean).join(" · ");
  return /* @__PURE__ */ jsx_runtime.jsxs("li", {
    className: "aw-resource",
    children: [
      /* @__PURE__ */ jsx_runtime.jsx("span", {
        className: `aw-resource-status aw-resource-status--${status}`,
        role: "img",
        "aria-label": details,
        title: details,
        children: "●"
      }),
      /* @__PURE__ */ jsx_runtime.jsxs("div", {
        className: "aw-resource-addresses",
        children: [
          resource.endpoints.map((endpoint) => /* @__PURE__ */ jsx_runtime.jsx("div", {
            className: "aw-resource-endpoint",
            children: endpoint.browserUrl ? /* @__PURE__ */ jsx_runtime.jsx("a", {
              href: endpoint.browserUrl,
              target: "_blank",
              rel: "noopener noreferrer",
              children: endpoint.browserUrl
            }) : /* @__PURE__ */ jsx_runtime.jsx("span", {
              className: "aw-resource-url",
              children: translate("noUrl")
            })
          }, endpoint.name)),
          /* @__PURE__ */ jsx_runtime.jsxs("span", {
            className: "aw-resource-name",
            children: [
              resource.name,
              " · ",
              translate(resource.kind)
            ]
          })
        ]
      }),
      /* @__PURE__ */ jsx_runtime.jsx("span", {
        className: "aw-resource-state",
        title: details,
        children: translate(`short-${status}`)
      }),
      resource.controls && /* @__PURE__ */ jsx_runtime.jsx(StandControls, {
        resource,
        translate,
        refresh,
        operationBusy,
        setOperationBusy
      }),
      sessionId && resource.endpoints.filter((endpoint) => endpoint.browserUrl).map((endpoint) => {
        function openEndpoint() {
          open(endpoint.browserUrl);
        }
        return /* @__PURE__ */ jsx_runtime.jsx("button", {
          onClick: openEndpoint,
          title: endpoint.browserUrl,
          children: translate("open")
        }, endpoint.name);
      })
    ]
  });
}
function emptyMessage(scope) {
  if (scope === "chat") {
    return "noChatStand";
  }
  if (scope === "project" || scope === "none") {
    return "noProjectStands";
  }
  return "empty";
}

// ui/styles.css
var styles_default = `.aw-resources {
  padding: 20px clamp(16px, 3vw, 32px);
  height: 100%;
  box-sizing: border-box;
  overflow: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: 14px/1.5 system-ui;
}
.aw-resource-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.aw-resources h1 { font-size: 20px; font-weight: 500; margin: 0; }
.aw-resource-group { margin-top: 24px; }
.aw-resource-group h2 { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; margin: 0 0 8px; }
.aw-resource-group h2 span { color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 400; }
.aw-resource-group ul { list-style: none; padding: 0; margin: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; overflow: hidden; }
.aw-resource { display: flex; align-items: center; gap: 12px; padding: 8px 12px; min-height: 40px; background: var(--dsw-alias-bg-layer-1); }
.aw-resource + .aw-resource { border-top: 1px solid var(--dsw-alias-border-l1); }
.aw-resource-status { flex: none; font-size: 14px; line-height: 1; color: var(--dsw-alias-state-idle-primary); }
.aw-resource-status--running { color: var(--dsw-alias-state-success-primary); }
.aw-resource-status--stand-unavailable, .aw-resource-status--workspace-missing { color: var(--dsw-alias-state-error-primary); }
.aw-resource-status--removing { color: var(--dsw-alias-state-warn-primary); }
.aw-resource-addresses { flex: 1; min-width: 0; }
.aw-resource-endpoint { overflow-wrap: anywhere; }
.aw-resource-endpoint a { color: var(--dsw-alias-brand-primary); text-decoration: none; }
.aw-resource-endpoint a:hover { text-decoration: underline; }
.aw-resource-url { user-select: text; }
.aw-resource-name { display: block; font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.aw-resource-state { color: var(--dsw-alias-label-secondary); font-size: 12px; flex: none; }
.aw-resources button { font: inherit; font-size: 12px; padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: transparent; color: inherit; cursor: pointer; flex: none; }
.aw-resources button:hover { background: var(--dsw-alias-bg-layer-2); }
.aw-resources button:disabled { opacity: 0.5; cursor: default; }
.aw-resources button:focus-visible, .aw-resources a:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.aw-stand-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; }
.aw-resources .aw-danger { color: var(--dsw-alias-state-error-primary); }
.aw-stand-confirm { flex-basis: 100%; padding: 10px; border: 1px solid var(--dsw-alias-state-warn-primary); border-radius: 6px; max-width: 340px; }
.aw-stand-confirm p { margin: 0 0 8px; }
.aw-stand-confirm label { display: grid; gap: 4px; margin-bottom: 8px; }
.aw-stand-confirm input { min-width: 0; font: inherit; padding: 5px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; }
@media (max-width: 560px) {
  .aw-resource { flex-wrap: wrap; gap: 8px; }
  .aw-resource-addresses { flex-basis: calc(100% - 26px); }
  .aw-resource-state { margin-left: 22px; }
}
`;

// ui/index.jsx
var jsx_runtime2 = require("react/jsx-runtime");
var inject = ["slots", "locale", "sidebarRight"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register("workspaceResources", "en", en_default.ui));
  ctx.effect(() => ctx.locale.register("workspaceResources", "ru", ru_default.ui));
  const translate = ctx.locale.bind("workspaceResources");
  function Panel({ sessionId }) {
    return /* @__PURE__ */ jsx_runtime2.jsxs(jsx_runtime2.Fragment, {
      children: [
        /* @__PURE__ */ jsx_runtime2.jsx("style", {
          children: styles_default
        }),
        /* @__PURE__ */ jsx_runtime2.jsx(ResourcePanel, {
          locale: ctx.locale,
          sidebarRight: ctx.sidebarRight,
          sessionId
        })
      ]
    });
  }
  ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: "workspace-resources" }, Panel));
  ctx.slots.inject("conversation.view", () => ctx.slots.register({
    name: "conversation.view",
    id: "workspace-resources",
    order: 25,
    label: () => translate("title")
  }, Panel));
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: "workspace-resources",
    order: 24,
    label: () => translate("title")
  }, Icon));
}
function Icon({ size = 20 }) {
  return /* @__PURE__ */ jsx_runtime2.jsxs("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.5",
    "aria-hidden": "true",
    children: [
      /* @__PURE__ */ jsx_runtime2.jsx("rect", {
        x: "3",
        y: "4",
        width: "18",
        height: "16",
        rx: "3"
      }),
      /* @__PURE__ */ jsx_runtime2.jsx("path", {
        d: "M3 9h18M8 13h8M8 16h5"
      })
    ]
  });
}

return module.exports;}});
