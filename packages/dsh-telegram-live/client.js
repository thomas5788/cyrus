window.__ModuleLoader__.load({
  id: '@homelab/dsh-telegram-live',
  factory(require) {
    const { createElement: h, Fragment: ReactFragment, useCallback, useEffect, useRef, useState, useSyncExternalStore } = require('react')
    const PANEL = 'homelab-telegram-live'
    const LOCALE = 'homelabTerminalSessions'
    const dictionaries = {
      en: { title: 'Terminal sessions', count: 'Sessions', loading: 'Loading sessions…', choose: 'Select a session to open its terminal',
        projects: 'Terminal projects', search: 'Search projects, sessions, and folders', empty: 'No sessions found',
        live: 'Running', stopped: 'Sleeping', folder: 'Working folder', openTelegram: 'Open in Telegram',
        wake: 'Wake session', starting: 'Starting session…', slow: 'Startup not confirmed. Check the session before trying again.',
        'history-unavailable': 'The saved conversation is unavailable. No new conversation was started.',
        changed: 'The session changed. Select it again.', busy: 'The session is busy. Wait for it to settle.',
        failed: 'Could not wake the session. Check its status before trying again.',
        all: 'All', active: 'Active', sleeping: 'Sleeping', sleep: 'Sleep', interrupt: 'Interrupt turn',
        restart: 'Restart', pin: 'Keep awake', unpin: 'Allow auto-sleep', model: 'Choose model', compact: 'Compact context',
        now: 'Deliver queued CLI input now', more: 'More', session: 'Session', agent: 'Agent', terminal: 'Terminal',
        queue: 'Queue', info: 'Details', branch: 'Branch', copy: 'Copy path', copied: 'Path copied.',
        working: 'Running a turn', idle: 'Ready', sleepHint: 'The working folder and conversation are preserved.',
        pending: 'Waiting for the hub…', sent: 'Sent to the terminal.', updated: 'Session settings updated.',
        slept: 'Session stopped. The conversation is preserved.', 'not-stopped': 'The hub could not confirm that the terminal stopped.',
        commandFailed: 'The hub did not confirm the action. Check the session before trying again.',
        confirmStop: 'This session is working or has background tasks. This action can interrupt them.',
        confirmRestart: 'Restart the terminal and reopen the saved conversation? This can interrupt active work.',
        cancel: 'Cancel', confirm: 'Confirm', queueEmpty: 'No messages in the hub queue.',
        queueHint: 'The hub queue and the agent’s own queued input are separate.',
        unavailable: 'Extended controls are unavailable. Refresh details to retry.', refresh: 'Refresh', copyFailed: 'Copy unavailable. Select the path to copy it manually.',
        bindings: 'Telegram → DSH bindings', replyMode: 'Team replies to supporter messages', configMatched: 'Reader configuration matches', configMismatch: 'Reader configuration mismatch', cursor: 'Last accepted or skipped message', baseline: 'Starting message', participants: 'Allowed sender IDs', bindingUnavailable: 'Could not load reply bindings',
        noTerminalView: 'The session is running. This panel can display and type into tmux terminals only.' },
      ru: { title: 'Терминальные сессии', count: 'Сессии', loading: 'Загрузка сессий…', choose: 'Выбери сессию, чтобы открыть терминал',
        projects: 'Проекты терминалов', search: 'Поиск по проектам, сессиям и папкам', empty: 'Сессии не найдены',
        live: 'В работе', stopped: 'Остановлена', folder: 'Рабочая папка', openTelegram: 'Открыть в Telegram',
        wake: 'Разбудить', starting: 'Сессия запускается…', slow: 'Запуск не подтверждён. Проверь сессию перед повтором.',
        'history-unavailable': 'Сохранённый разговор недоступен. Новый разговор не запущен.',
        changed: 'Сессия изменилась. Выбери её заново.', busy: 'Сессия занята. Дождись завершения операции.',
        failed: 'Не удалось разбудить сессию. Проверь её состояние перед повтором.',
        all: 'Все', active: 'Активные', sleeping: 'Спят', sleep: 'Усыпить', interrupt: 'Прервать ход',
        restart: 'Перезапустить', pin: 'Защитить от автосна', unpin: 'Разрешить автосон', model: 'Выбрать модель', compact: 'Сжать контекст',
        now: 'Передать ввод Claude в текущий ход', more: 'Ещё', session: 'Сессия', agent: 'Агент', terminal: 'Терминал',
        queue: 'Очередь', info: 'Сведения', branch: 'Ветка', copy: 'Копировать путь', copied: 'Путь скопирован.',
        working: 'Идёт ход', idle: 'Готова', sleepHint: 'Терминал остановлен. Рабочая папка и разговор сохранены.',
        pending: 'Ждём подтверждения хаба…', sent: 'Команда отправлена в терминал.', updated: 'Настройки сессии обновлены.',
        slept: 'Сессия остановлена. Разговор сохранён.', 'not-stopped': 'Хаб не подтвердил остановку терминала.',
        commandFailed: 'Хаб не подтвердил действие. Проверь сессию перед повтором.',
        confirmStop: 'Сессия занята или в ней есть фоновые задачи. Действие может их прервать.',
        confirmRestart: 'Перезапустить терминал и открыть тот же разговор? Незавершённая работа может прерваться.',
        cancel: 'Отмена', confirm: 'Подтвердить', queueEmpty: 'В очереди хаба нет сообщений.',
        queueHint: 'Очередь хаба и отложенный ввод агента — разные вещи.',
        unavailable: 'Дополнительные команды недоступны. Обнови сведения, чтобы повторить проверку.', refresh: 'Обновить', copyFailed: 'Не удалось скопировать. Путь можно выделить вручную.',
        bindings: 'Привязки Telegram → DSH', replyMode: 'Ответы команды на сообщения саппортера', configMatched: 'Настройки источника совпадают', configMismatch: 'Настройки источника расходятся', cursor: 'Последнее принятое или пропущенное сообщение', baseline: 'Начальное сообщение', participants: 'ID разрешённых отправителей', bindingUnavailable: 'Не удалось загрузить привязки',
        noTerminalView: 'Сессия запущена. Панель показывает экран и передаёт ввод только в tmux.' },
    }
    const API = '/api/homelab/telegram-live'
    const TOPICS_INTERVAL = 5000
    const SCREEN_INTERVAL = 800
    const INPUT_REDRAW_DELAY = 35
    const ACTIVE_SCREEN_INTERVAL = 150
    const ACTIVE_SCREEN_WINDOW = 650
    const MAX_QUEUED_INPUTS = 32
    const DEADLINE = 5000
    const WAKE_DEADLINE = 22_000
    const STARTUP_WINDOW = 35_000
    const CONTROL_DEADLINE = 92_000
    const CONTROL_INTERVAL = 5000
    const ACTION_REPLY_STATUSES = new Set([200, 202, 409, 503])
    const ACTION_NOTICES = { sent: 'sent', updated: 'updated', stopped: 'slept', 'not-stopped': 'not-stopped',
      starting: 'starting', changed: 'changed', busy: 'busy', 'history-unavailable': 'history-unavailable', failed: 'commandFailed' }
    const MAX_INPUT = 4096
    const KEYS = ['Enter', 'Escape', 'Up', 'Down', 'Left', 'Right', 'Backspace', 'Tab', 'C-c']
    const styles = `
      .tg-live { display:flex; flex-direction:column; width:100%; height:100%; min-height:0; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); }
      .tg-bindings { flex:none; margin:0 clamp(20px,4vw,48px) 20px; }
      .tg-binding-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px; }
      .tg-binding-heading h2 { font-size:14px; font-weight:500; margin:0; color:var(--dsw-alias-label-secondary); }
      .tg-binding-row { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:12px; padding:16px 0; border-top:1px solid var(--dsw-alias-border-l1); }
      .tg-binding-main { min-width:0; }
      .tg-binding-route { display:flex; align-items:center; flex-wrap:wrap; gap:12px; font-size:15px; line-height:24px; }
      .tg-binding-route a { color:var(--dsw-alias-label-primary); text-decoration:none; }
      .tg-binding-route a:hover { text-decoration:underline; }
      .tg-binding-route strong { font-weight:500; }
      .tg-binding-main p { margin:5px 0 0; line-height:20px; }
      .tg-binding-details { font-size:13px; color:var(--dsw-alias-label-secondary); max-width:100%; }
      .tg-binding-details summary { cursor:pointer; padding:5px 0; }
      .tg-binding-details dl { margin:12px 0; }
      .tg-binding-details dd { margin:4px 0 12px; overflow-wrap:anywhere; user-select:text; }
      .tg-binding-details dt { font-size:12px; }
      .tg-live h1 { margin:0; font-size:20px; line-height:28px; font-weight:500; }
      .tg-head { padding:28px clamp(20px,4vw,48px) 18px; }
      .tg-muted { color:var(--dsw-alias-label-secondary); font-size:13px; }
      .tg-columns { flex:1; min-height:0; display:grid; grid-template-columns:minmax(220px,300px) minmax(0,1fr); border-top:1px solid var(--dsw-alias-border-l2); }
      .tg-nav,.tg-detail { min-height:0; min-width:0; display:flex; flex-direction:column; }
      .tg-nav { padding:14px 10px; gap:10px; border-right:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-1); }
      .tg-button { font:inherit; font-size:13px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; padding:5px 12px; min-height:32px; cursor:pointer; background:transparent; color:inherit; }
      .tg-button:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
      .tg-button:disabled { opacity:.45; cursor:default; }
      .tg-button[data-variant=primary] { background:var(--dsw-alias-state-business-primary); color:var(--dsw-alias-label-primary-inverted); border-color:transparent; }
      .tg-button[data-variant=primary]:hover:not(:disabled) { filter:brightness(.93); }
      .tg-field { display:flex; align-items:center; gap:7px; padding:0 10px; min-height:32px; border-radius:var(--dsw-radius-md); border:1px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-secondary); }
      .tg-field input { width:100%; min-width:0; background:transparent; border:0; outline:0; padding:5px 0; font:inherit; font-size:13px; color:var(--dsw-alias-label-primary); }
      .tg-field input::placeholder { color:var(--dsw-alias-label-tertiary); }
      .tg-field:focus-within,.tg-button:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:-2px; }
      .tg-groups { overflow:auto; padding:0 4px; }
      .tg-group { margin-bottom:5px; }
      .tg-live .tg-project,.tg-live .tg-topic { display:flex; justify-content:flex-start; gap:8px; width:100%; min-width:0; height:auto; min-height:32px; padding:5px 8px; text-align:left; background:transparent; border-color:transparent; border-radius:var(--dsw-radius-md); }
      .tg-live .tg-topic { padding-left:26px; }
      .tg-live :is(.tg-project,.tg-topic):hover { background:var(--dsw-alias-interactive-bg-hover); }
      .tg-live .tg-topic[aria-current=true] { background:var(--dsw-alias-interactive-bg-active); }
      .tg-live .tg-project[aria-expanded=false] svg { rotate:-90deg; }
      .tg-ellipsis { min-width:0; flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
      .tg-dot { flex:none; width:7px; height:7px; border-radius:50%; border:1px solid var(--dsw-alias-label-tertiary); }
      .tg-dot[data-live=true] { background:var(--dsw-alias-state-success-primary); border-color:transparent; }
      .tg-detail { padding:16px clamp(12px,2vw,28px); gap:12px; overflow:auto; }
      .tg-detail h2 { font-size:16px; font-weight:500; margin:0; overflow-wrap:anywhere; }
      .tg-cwd { margin:0; overflow-wrap:anywhere; }
      .tg-cwd code { font-family:var(--dsh-font-family-terminal, monospace); user-select:all; }
      .tg-stopped { display:grid; justify-items:center; gap:10px; }
      .tg-stopped p { margin:0; }
      .tg-actions,.tg-tabs,.tg-filters,.tg-badges { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
      .tg-tabs { padding-bottom:8px; border-bottom:1px solid var(--dsw-alias-border-l2); }
      .tg-tabs [aria-pressed=true],.tg-filters [aria-pressed=true] { background:var(--dsw-alias-interactive-bg-active); }
      .tg-actions details { position:relative; }
      .tg-actions summary { cursor:pointer; list-style:none; }
      .tg-menu { position:absolute; right:0; z-index:2; display:grid; gap:5px; width:max-content; max-width:85vw; padding:10px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-1); }
      .tg-menu .tg-button { text-align:left; }
      .tg-extra { border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); padding:14px; }
      .tg-extra dd { margin:0 0 10px; overflow-wrap:anywhere; }
      .tg-queue { margin:0; padding-inline-start:24px; }
      .tg-queue li { padding-block:6px; overflow-wrap:anywhere; white-space:pre-wrap; }
      .tg-confirm { color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-layer-1); border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); max-width:min(420px,calc(100% - 24px)); padding:18px; }
      .tg-confirm::backdrop { background:var(--dsw-alias-bg-mask); }
      .tg-confirm p { margin:8px 0 14px; }
      .tg-link { color:var(--dsw-alias-state-business-primary); }
      .tg-toolbar,.tg-compose { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; }
      .tg-compose { flex-wrap:nowrap; margin-bottom:8px; }
      .tg-keys { justify-content:flex-start; }
      .tg-compose > :first-child { flex:1; min-width:0; }
      .tg-screen { flex:1; min-height:100px; overflow:auto; margin:0; padding:14px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-1); font-family:var(--dsh-font-family-terminal, monospace); font-size:var(--dsh-terminal-font-size, 13px); line-height:1.45; }
      .tg-xterm { overflow:auto; }
      .tg-xterm > .xterm { min-width:max-content; }
      .tg-empty { margin:auto; text-align:center; padding:20px; }
      .tg-alert { color:var(--dsw-alias-state-error-primary); margin:0; }
      @media(max-width:720px) {
        .tg-columns { grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(115px,35%) minmax(0,1fr); }
        .tg-nav { border-right:0; border-bottom:1px solid var(--dsw-alias-border-l2); }
      }
    `

    function apply(ctx) {
      for (const [language, dictionary] of Object.entries(dictionaries)) {
        ctx.effect(() => ctx.locale.register(LOCALE, language, dictionary))
      }
      const translate = ctx.locale.bind(LOCALE)
      const subscribe = ctx.locale.subscribe.bind(ctx.locale)
      const getSnapshot = ctx.locale.getSnapshot.bind(ctx.locale)
      function Panel() {
        useSyncExternalStore(subscribe, getSnapshot)
        return h(TerminalSessionsPanel, { translate })
      }
      ctx.effect(function* () {
        yield ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL }, Panel))
        yield ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL, label: () => translate('title'), order: 20 }, TerminalIcon))
      })
    }

    function PanelButton({ className = '', variant, type = 'button', ...props }) {
      return h('button', { ...props, type, className: 'tg-button ' + className, 'data-variant': variant })
    }

    function PanelInput({ searchIcon, ...props }) {
      return h('label', { className: 'tg-field' },
        searchIcon && h('svg', { width:16, height:16, viewBox:'0 0 16 16', 'aria-hidden':true },
          h('circle', { cx:7, cy:7, r:4, fill:'none', stroke:'currentColor' }),
          h('path', { d:'m10 10 3 3', stroke:'currentColor' })),
        h('input', props))
    }

    function TerminalIcon({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('rect', { x: 3, y: 5, width: 18, height: 14, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'm7 9 3 3-3 3m6 0h4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function TerminalSessionsPanel({ translate }) {
      const [topics, error, refreshTopics] = usePoll('/topics', TOPICS_INTERVAL)
      const [selected, select] = useState()
      const topic = topics?.find(candidate => candidate.id === selected)
      return h('section', { className: 'tg-live', 'aria-label': translate('title') },
        h('style', null, styles),
        h('header', { className: 'tg-head' }, h('h1', null, translate('title')),
          h('div', { className: error ? 'tg-alert' : 'tg-muted', role: 'status' },
            error ?? (topics ? `homelab · ${translate('count')}: ${topics.length}` : translate('loading')))),
        h(ReplyBindings, { translate }),
        h('div', { className: 'tg-columns' },
          h(ProjectNavigator, { topics: topics ?? [], selected, select, translate }),
          topic ? h(TopicDetail, { key: JSON.stringify([topic.id, topic.sessionId, topic.bindingDir]), topic, refreshTopics, translate })
            : h('p', { className: 'tg-empty tg-muted' }, translate('choose'))))
    }

    function ReplyBindings({ translate }) {
      const [bindings, error, refresh] = usePoll('/reply-bindings', TOPICS_INTERVAL)
      return h('section', { className: 'tg-bindings', 'aria-label': translate('bindings') },
        h('div', { className: 'tg-binding-heading' },
          h('h2', null, translate('bindings')),
          h(PanelButton, { onClick: refresh }, translate('refresh'))),
        error ? h('p', { role: 'alert' }, translate('bindingUnavailable')) : null,
        bindings?.map(binding => h('article', { className: 'tg-binding-row', key: binding.key },
          h('div', { className: 'tg-binding-main' },
            h('div', { className: 'tg-binding-route' },
              h('a', { href: binding.url, target: '_blank', rel: 'noreferrer' }, binding.chatLabel),
              h('span', { className: 'tg-muted', 'aria-hidden': true }, '→'),
              h('strong', null, binding.sessionLabel)),
            h('p', { className: 'tg-muted' }, translate('replyMode')),
            h('p', { className: 'tg-muted' }, binding.senderLabels.join(' · '))),
          h('details', { className: 'tg-binding-details' },
            h('summary', null, translate('info')),
            h('dl', null,
              h('dt', null, 'DSH session ID'), h('dd', null, binding.sessionId),
              h('dt', null, translate('baseline')), h('dd', null, binding.afterMessageId),
              h('dt', null, translate('cursor')), h('dd', null, binding.cursor ?? '—')),
            h('p', { role: 'status' }, translate(binding.configuration === 'matched' ? 'configMatched' : 'configMismatch'))))))
    }

    function ProjectNavigator({ topics, selected, select, translate }) {
      const [search, setSearch] = useState('')
      const [filter, setFilter] = useState('all')
      const query = search.trim().toLocaleLowerCase()
      const matching = topics.filter(topic => (filter === 'all' || topic.live === (filter === 'active'))
        && [topic.project, topic.title, topic.worktree, topic.cwd].some(label => label?.toLocaleLowerCase().includes(query)))
      const groups = Map.groupBy(matching, topic => topic.projectId)
      const projects = [...groups].sort(([, left], [, right]) => left[0].project.localeCompare(right[0].project))
      return h('nav', { className: 'tg-nav', 'aria-label': translate('projects') },
        h(PanelInput, { type: 'search', value: search, searchIcon: true,
          'aria-label': translate('search'), placeholder: translate('search'), onChange: event => setSearch(event.target.value) }),
        h('div', { className: 'tg-filters' }, ['all', 'active', 'sleeping'].map(mode =>
          h(PanelButton, { key: mode, 'aria-pressed': filter === mode, onClick: () => setFilter(mode) }, translate(mode)))),
        h('div', { className: 'tg-groups' },
          !projects.length && (query || filter !== 'all') && h('p', { className: 'tg-empty tg-muted', role: 'status' }, translate('empty')),
          projects.map(([id, group]) => h(ProjectGroup, { key: id, group, query, selected, select, translate }))))
    }

    function ProjectGroup({ group, query, selected, select, translate }) {
      const [expanded, setExpanded] = useState(() => group.some(topic => topic.live))
      const open = Boolean(query) || expanded
      const name = group[0].project
      return h('section', { className: 'tg-group', 'aria-label': name },
        h(PanelButton, { className: 'tg-project', 'aria-expanded': open, 'aria-disabled': Boolean(query), onClick: () => {
          if (!query) { setExpanded(previous => !previous) }
        } }, h('svg', { width:14, height:14, viewBox:'0 0 16 16', 'aria-hidden':true }, h('path', { d:'m4 6 4 4 4-4', fill:'none', stroke:'currentColor', strokeWidth:1.4 })), h('span', { className: 'tg-ellipsis' }, name),
        h('span', { className: 'tg-muted' }, group.length)),
        open && group.map(topic => h(TopicButton, { key: topic.id, topic, selected, select, translate })))
    }

    function TopicButton({ topic, selected, select, translate }) {
      const status = translate(topic.live ? 'live' : 'stopped')
      return h(PanelButton, { className: 'tg-topic', 'aria-current': selected === topic.id, title: topic.title,
        'aria-label': topic.title + ' · ' + status, onClick: () => select(topic.id) },
      h('span', { className: 'tg-dot', 'data-live': topic.live, 'aria-hidden': true }),
      h('span', { className: 'tg-ellipsis' }, topic.title))
    }

    function TopicDetail({ topic, refreshTopics, translate }) {
      const [tab, setTab] = useState('terminal')
      const control = useTerminalControl({ topic, refreshTopics })
      const { details, notice, confirmation } = control
      return h('section', { className: 'tg-detail', 'aria-label': topic.title },
        h(TopicHeader, { topic, control, translate }),
        h('nav', { className: 'tg-tabs', 'aria-label': translate('session') }, ['terminal', 'queue', 'info'].map(name =>
          h(PanelButton, { key: name, 'aria-pressed': tab === name, onClick: () => setTab(name) },
            name === 'queue' && details?.queueCount ? `${translate(name)} · ${details.queueCount}` : translate(name)))),
        notice && h('p', { role: 'status', className: 'tg-muted' }, translate(notice)),
        confirmation && h(StopDialog, { confirmation, control, translate }),
        tab === 'terminal' && h(TerminalBody, { topic, control, translate }),
        tab === 'queue' && h(TerminalQueue, { control, translate }),
        tab === 'info' && h(TerminalDetails, { topic, control, translate }))
    }

    function TerminalBody({ topic, control, translate }) {
      const { details, pending, confirmation } = control
      if (topic.live) {
        return h(LiveTerminal, { topic, locked: Boolean(pending || confirmation) })
      }
      return h('div', { className: 'tg-empty tg-stopped' },
        h('strong', null, translate(details?.running ? 'live' : 'sleeping')),
        h('p', { className: 'tg-muted' }, translate(details?.running ? 'noTerminalView' : 'sleepHint')))
    }

    function TopicHeader({ topic, control, translate }) {
      const { details, pending, setNotice } = control
      const status = topic.live || details?.running ? details?.working ? 'working' : 'live' : 'sleeping'
      async function copyPath() {
        try {
          await navigator.clipboard.writeText(topic.cwd)
          setNotice('copied')
        } catch {
          setNotice('copyFailed')
        }
      }
      return h('header', null,
        h('div', { className: 'tg-toolbar' }, h('h2', null, topic.title), h(TerminalActions, { topic, control, translate })),
        h('div', { className: 'tg-badges tg-muted' }, `${agentLabel(topic)} · ${translate(status)}`, details?.mux && ` · ${details.mux}`),
        h('div', { className: 'tg-cwd tg-toolbar tg-muted' },
          h('span', null, translate('folder') + ': ', h('code', null, topic.cwd)),
          h(PanelButton, { onClick: copyPath }, translate('copy'))),
        pending && h('p', { role: 'status', className: 'tg-muted' }, translate('pending')))
    }

    function TerminalActions({ topic, control, translate }) {
      const { details, run, pending, confirmation, notice } = control
      const disabled = Boolean(pending || confirmation || notice === 'starting')
      const running = topic.live || details?.running
      return h('div', { className: 'tg-actions' },
        details?.canInterrupt && h(ActionButton, { action: 'interrupt', disabled, run, translate }),
        (!running || details?.canStop) && h(ActionButton, { action: running ? 'sleep' : 'wake', disabled, run, translate, variant: 'primary' }),
        h(ActionMenu, { topic, control, translate, disabled }))
    }

    function ActionButton({ action, disabled, run, translate, variant }) {
      return h(PanelButton, { disabled, variant, onClick: () => void run(action) }, translate(action))
    }

    function ActionMenu({ topic, control, translate, disabled }) {
      const menu = useRef(null)
      const { details, run } = control
      function closeMenu() {
        if (menu.current.open) {
          menu.current.open = false
          menu.current.querySelector('summary').focus()
        }
      }
      function selectAction(action) {
        closeMenu()
        return run(action)
      }
      function button(action) {
        return h(ActionButton, { key: action, action, disabled, run: selectAction, translate })
      }
      return h('details', { ref: menu, onKeyDown: event => { if (event.key === 'Escape') { closeMenu() } } },
        h('summary', { className: 'tg-button' }, `${translate('more')} ▾`),
        h('div', { className: 'tg-menu' }, h('span', { className: 'tg-muted' }, translate('session')),
          details && button(details.pinned ? 'unpin' : 'pin'), details?.canStop && button('restart'),
          (details?.canModel || details?.canCompact) && h('span', { className: 'tg-muted' }, translate('agent')),
          details?.canModel && button('model'), details?.canCompact && button('compact'),
          topic.url && h('a', { className: 'tg-link', href: topic.url, target: '_blank', rel: 'noreferrer' }, translate('openTelegram')),
          button('refresh')))
    }

    function StopDialog({ confirmation, control, translate }) {
      const dialog = useRef(null)
      useEffect(() => {
        const element = dialog.current
        const trigger = document.activeElement
        element.showModal()
        return () => { element.close(); if (trigger?.isConnected) { trigger.focus() } }
      }, [])
      function confirmStop() {
        void control.run(confirmation.action, confirmation.token)
      }
      return h('dialog', { ref: dialog, className: 'tg-confirm', 'aria-label': translate(confirmation.action), onCancel: control.cancel },
        h('strong', null, translate(confirmation.action)), h('p', null, translate(confirmation.action === 'restart' ? 'confirmRestart' : 'confirmStop')),
        h('div', { className: 'tg-actions' }, h(PanelButton, { autoFocus: true, onClick: control.cancel }, translate('cancel')),
          h(PanelButton, { variant: 'primary', onClick: confirmStop }, translate('confirm'))))
    }

    function TerminalQueue({ control, translate }) {
      const { details, pending, run } = control
      if (!details) {
        return h('p', { className: 'tg-muted' }, translate('unavailable'))
      }
      return h('section', { className: 'tg-extra', 'aria-label': translate('queue') },
        details.queue.length ? h('ol', { className: 'tg-queue' }, details.queue.map((message, index) => h('li', { key: index }, message))) :
          h('p', null, translate('queueEmpty')),
        details.queueCount > details.queue.length && h('p', { className: 'tg-muted' }, `${details.queue.length} / ${details.queueCount}`),
        h('p', { className: 'tg-muted' }, translate('queueHint')),
        details.canSendNow && h(ActionButton, { action: 'now', disabled: Boolean(pending), run, translate }))
    }

    function TerminalDetails({ topic, control, translate }) {
      const { details } = control
      return h('section', { className: 'tg-extra', 'aria-label': translate('info') },
        h('dl', null, h('dt', null, translate('folder')), h('dd', null, h('code', null, topic.cwd)),
          h('dt', null, translate('agent')), h('dd', null, agentLabel(topic)),
          details?.branch && h(ReactFragment, null, h('dt', null, translate('branch')), h('dd', null, h('code', null, details.branch))),
          h('dt', null, translate('terminal')), h('dd', null, details?.mux ?? (topic.live ? 'tmux' : '—'))),
        !details && h('p', { className: 'tg-muted' }, translate('unavailable')))
    }

    function agentLabel(topic) {
      return topic.agent === 'claude' ? 'Claude Code' : 'Codex'
    }

    function useTerminalControl({ topic, refreshTopics }) {
      const [notice, setNotice] = useState()
      const [confirmation, setConfirmation] = useState()
      const [pending, setPending] = useState()
      const [details, inspect] = useTerminalDetails(topic)
      const inFlight = useRef(false)
      useEffect(() => {
        if (notice !== 'starting') {
          return
        }
        const timer = window.setTimeout(() => setNotice('slow'), STARTUP_WINDOW)
        return () => window.clearTimeout(timer)
      }, [notice])
      useEffect(() => {
        if (topic.live || details?.running) {
          setNotice(previous => previous === 'starting' ? undefined : previous)
        }
      }, [topic.live, details?.running])
      function cancel() {
        setConfirmation(undefined)
      }
      async function run(action, confirm) {
        if (inFlight.current) {
          return
        }
        if (action === 'refresh') {
          void inspect()
          return
        }
        inFlight.current = true
        cancel()
        setPending(action)
        setNotice(undefined)
        try {
          const reply = await requestAction(topic, { action, confirm })
          if (reply.outcome === 'confirm' && typeof reply.confirm === 'string') {
            setConfirmation({ action, token: reply.confirm })
          } else {
            setNotice(action === 'wake' && reply.outcome === 'ready' ? 'starting' : ACTION_NOTICES[reply.outcome] ?? 'commandFailed')
          }
        } catch {
          setNotice('commandFailed')
        } finally {
          inFlight.current = false
          setPending(undefined)
          refreshTopics()
          void inspect()
        }
      }
      return { details, notice, setNotice, pending, confirmation, run, cancel }
    }

    function useTerminalDetails({ id, sessionId, bindingDir }) {
      const [details, setDetails] = useState()
      const active = useRef(null)
      const inspect = useCallback(async () => {
        if (active.current) {
          return
        }
        const controller = new AbortController()
        active.current = controller
        try {
          const reply = await requestAction({ id, sessionId, bindingDir }, { action: 'inspect', signal: controller.signal })
          if (!controller.signal.aborted) {
            setDetails(reply.outcome === 'ready' && Array.isArray(reply.details?.queue) ? reply.details : undefined)
          }
        } catch {
          if (!controller.signal.aborted) {
            setDetails(undefined)
          }
        } finally {
          if (active.current === controller) {
            active.current = null
          }
        }
      }, [id, sessionId, bindingDir])
      useEffect(() => {
        void inspect()
        const timer = window.setInterval(inspect, CONTROL_INTERVAL)
        return () => { window.clearInterval(timer); active.current?.abort(); active.current = null }
      }, [inspect])
      return [details, inspect]
    }

    async function requestAction({ id, sessionId, bindingDir }, { action, confirm, signal }) {
      const query = new URLSearchParams({ id, session: sessionId, cwd: bindingDir })
      const wake = action === 'wake'
      const timeout = AbortSignal.timeout(wake ? WAKE_DEADLINE : CONTROL_DEADLINE)
      const response = await fetch(`${API}/${wake ? 'wake' : 'control'}?${query}`, { method: 'POST',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout, credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, confirm }) })
      if (!ACTION_REPLY_STATUSES.has(response.status) || !response.headers.get('Content-Type')?.includes('application/json')) {
        throw new Error('Terminal action request failed')
      }
      return response.json()
    }

    function LiveTerminal({ topic, locked }) {
      const query = '?' + new URLSearchParams({ id: topic.id, session: topic.sessionId })
      const [snapshot, screenError, refreshScreen] = usePoll('/screen' + query, SCREEN_INTERVAL)
      const enabled = Boolean(snapshot) && !screenError && !locked
      return h(ReactFragment, null,
        h(XtermView, { query, snapshot, enabled, refreshScreen }),
        screenError && h('p', { className: 'tg-alert', role: 'status' }, screenError),
        h(TerminalInput, { query, enabled, refreshScreen }))
    }

    function XtermView({ query, snapshot, enabled, refreshScreen }) {
      const host = useRef(null)
      const terminal = useRef(null)
      const canWrite = useRef(false)
      const firstFrame = useRef(true)
      const [ready, setReady] = useState(false)
      const [error, setError] = useState()
      canWrite.current = enabled
      useEffect(() => {
        const controller = new AbortController()
        let dispose
        async function mount() {
          const { Terminal } = await import(API + '/xterm.mjs')
          if (controller.signal.aborted) {
            return
          }
          const term = openTerminal(Terminal, host.current)
          const input = term.onData(createKeyboardSender({ query, controller, canWrite, setError, refreshScreen }))
          terminal.current = term
          dispose = () => { input.dispose(); term.dispose() }
          setReady(true)
        }
        mount().catch(failure => {
          if (!controller.signal.aborted) {
            setError(failure.message)
          }
        })
        return () => { controller.abort(); dispose?.(); terminal.current = null }
      }, [query, refreshScreen])
      useEffect(() => {
        if (ready && snapshot) {
          const container = host.current
          const showCursor = firstFrame.current
          firstFrame.current = false
          drawTerminal(terminal.current, snapshot, () => {
            if (showCursor && container.isConnected) {
              const row = container.querySelector('.xterm-rows')?.children[snapshot.cursorY]
              if (row) {
                container.scrollTop = row.offsetTop - container.clientHeight + row.offsetHeight * 2
              } else {
                container.scrollTop = container.scrollHeight
              }
            }
          })
        }
      }, [ready, snapshot?.screen, snapshot?.cols, snapshot?.rows, snapshot?.cursorX, snapshot?.cursorY])
      return h(ReactFragment, null,
        h('link', { rel: 'stylesheet', href: API + '/xterm.css' }),
        h('div', { className: 'tg-screen tg-xterm', ref: host, 'aria-label': 'Интерактивный терминал' }),
        h('div', { className: 'tg-muted' }, ready ? 'Кликни в терминал, чтобы печатать' : 'Подключение терминала…'),
        error && h('p', { className: 'tg-alert', role: 'alert' }, error))
    }

    function drawTerminal(term, { screen, cols, rows, cursorX, cursorY }, afterDraw) {
      const esc = String.fromCharCode(27)
      if (term.cols !== cols || term.rows !== rows) {
        term.resize(cols, rows)
      }
      const position = esc + '[' + (cursorY + 1) + ';' + (cursorX + 1) + 'H'
      term.write(esc + '[0m' + esc + '[H' + esc + '[2J' + screen.trimEnd() + esc + '[0m' + position, afterDraw)
    }

    function openTerminal(Terminal, host) {
      const theme = getComputedStyle(host)
      const term = new Terminal({ cols: 200, rows: 32, scrollback: 100, convertEol: true,
        fontSize: Number.parseInt(theme.fontSize, 10), fontFamily: theme.fontFamily,
        theme: { background: theme.backgroundColor, foreground: theme.color, cursor: theme.color } })
      term.open(host)
      return term
    }

    function createKeyboardSender({ query, controller, canWrite, setError, refreshScreen }) {
      const queue = []
      let sending = false
      async function drain() {
        sending = true
        try {
          while (queue.length && !controller.signal.aborted && canWrite.current) {
            const terminal = queue.shift()
            await request('/input' + query, { method: 'POST', signal: controller.signal,
              body: JSON.stringify({ terminal }), headers: { 'Content-Type': 'application/json' } })
            refreshScreen()
          }
        } catch (failure) {
          if (!controller.signal.aborted) {
            setError('Ввод не подтверждён: ' + failure.message)
          }
        } finally {
          queue.length = 0
          sending = false
        }
      }
      return input => {
        if (!canWrite.current || controller.signal.aborted) {
          return
        }
        if (queue.length >= MAX_QUEUED_INPUTS || input.length > MAX_INPUT) {
          setError('Слишком много ввода за раз')
          return
        }
        const previous = queue.at(-1)
        if (isPrintable(previous) && isPrintable(input) && previous.length + input.length <= MAX_INPUT) {
          queue[queue.length - 1] += input
        } else {
          queue.push(input)
        }
        if (!sending) {
          setError(undefined)
          void drain()
        }
      }
    }

    function isPrintable(input) {
      return input !== undefined && !/[\x00-\x1f\x7f]/.test(input)
    }

    function TerminalInput({ query, enabled, refreshScreen }) {
      const [text, setText] = useState('')
      const [error, setError] = useState()
      const [busy, setBusy] = useState(false)
      const inFlight = useRef(false)
      const send = async input => {
        if (inFlight.current || !enabled) {
          return
        }
        inFlight.current = true
        setBusy(true)
        setError(undefined)
        try {
          await request('/input' + query, { method: 'POST', body: JSON.stringify(input), headers: { 'Content-Type': 'application/json' } })
          refreshScreen()
          if (input.text) {
            setText('')
          }
        } catch (failure) {
          setError(failure.message)
        } finally {
          inFlight.current = false
          setBusy(false)
        }
      }
      return h('div', null, h('form', { className: 'tg-compose', onSubmit: event => { event.preventDefault(); if (text) { void send({ text }) } } },
        h(PanelInput, { value: text, onChange: event => setText(event.target.value), 'aria-label': 'Текст для терминала', placeholder: 'Текст для терминала', maxLength: MAX_INPUT, disabled: busy || !enabled }),
        h(PanelButton, { variant: 'primary', type: 'submit', disabled: !text || busy || !enabled }, 'Ввести текст')),
      h('div', { className: 'tg-toolbar tg-keys' }, KEYS.map(key => h(PanelButton, { key, variant: 'outline', disabled: busy || !enabled, onClick: () => void send({ key }) }, key))),
      error && h('p', { role: 'alert', className: 'tg-alert' }, error))
    }

    function usePoll(path, interval) {
      const [state, setState] = useState([])
      const expedite = useRef()
      const refreshAfterInput = useCallback(() => expedite.current?.(), [])
      useEffect(() => {
        const controller = new AbortController()
        let timer
        let scheduledAt = Infinity
        let inFlight = false
        let urgent = false
        let activeUntil = 0

        function schedule(delay) {
          const deadline = performance.now() + delay
          if (deadline >= scheduledAt) {
            return
          }
          window.clearTimeout(timer)
          scheduledAt = deadline
          timer = window.setTimeout(refresh, delay)
        }

        expedite.current = () => {
          activeUntil = performance.now() + ACTIVE_SCREEN_WINDOW
          if (inFlight) {
            urgent = true
          } else {
            schedule(INPUT_REDRAW_DELAY)
          }
        }

        async function refresh() {
          scheduledAt = Infinity
          inFlight = true
          urgent = false
          try {
            const payload = await request(path, { signal: controller.signal })
            if (!controller.signal.aborted) {
              setState([payload])
            }
          } catch (failure) {
            if (!controller.signal.aborted) {
              setState(previous => [previous[0], failure.message])
            }
          } finally {
            inFlight = false
            if (!controller.signal.aborted) {
              const nextDelay = urgent ? INPUT_REDRAW_DELAY
                : performance.now() < activeUntil ? ACTIVE_SCREEN_INTERVAL : interval
              schedule(nextDelay)
            }
          }
        }
        void refresh()
        return () => {
          expedite.current = undefined
          controller.abort()
          window.clearTimeout(timer)
        }
      }, [path, interval])
      return [state[0], state[1], refreshAfterInput]
    }

    async function request(path, options) {
      const deadline = AbortSignal.timeout(DEADLINE)
      const signal = options.signal ? AbortSignal.any([options.signal, deadline]) : deadline
      const response = await fetch(API + path, { ...options, signal, cache: 'no-store', credentials: 'same-origin' })
      if (!response.ok) {
        throw new Error(response.status === 409 ? 'Терминал больше недоступен' : 'Запрос не выполнен (HTTP ' + response.status + ')')
      }
      return response.status === 204 ? undefined : response.json()
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
