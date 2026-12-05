import en from '../locale/en.json';
import ru from '../locale/ru.json';
import { ResourcePanel } from './panel';
import css from './styles.css' with { type: 'text' };

export const inject = ['slots', 'locale', 'sidebarRight'];

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register('workspaceResources', 'en', en.ui));
  ctx.effect(() => ctx.locale.register('workspaceResources', 'ru', ru.ui));
  const translate = ctx.locale.bind('workspaceResources');

  function Panel({ sessionId }) {
    return (
      <>
        <style>{css}</style>
        <ResourcePanel locale={ctx.locale} sidebarRight={ctx.sidebarRight} sessionId={sessionId} />
      </>
    );
  }

  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'workspace-resources' }, Panel));
  ctx.slots.inject('conversation.view', () =>
    ctx.slots.register(
      {
        name: 'conversation.view',
        id: 'workspace-resources',
        order: 25,
        label: () => translate('title'),
      },
      Panel,
    ),
  );
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: 'workspace-resources',
        order: 24,
        label: () => translate('title'),
      },
      Icon,
    ),
  );
}

function Icon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 9h18M8 13h8M8 16h5" />
    </svg>
  );
}
