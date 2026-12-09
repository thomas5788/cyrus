import { useState, useSyncExternalStore } from 'react';

import { useCatalog } from './catalog';
import { groupResources, resourceStatus } from './status';

export function ResourcePanel({ locale, sidebarRight, sessionId }) {
  useSyncExternalStore(
    (listener) => locale.subscribe(listener),
    () => locale.getSnapshot(),
  );
  const translate = locale.bind('workspaceResources');
  const { state, refresh } = useCatalog(sessionId);
  const [operationBusy, setOperationBusy] = useState(false);

  function open(url) {
    sidebarRight.openTab('browser', { params: { url } });
  }

  return (
    <section className="aw-resources">
      <header className="aw-resource-header">
        <h1>{translate('title')}</h1>
        <button onClick={refresh} disabled={state.kind === 'loading' || operationBusy}>{translate('refresh')}</button>
      </header>
      {state.kind === 'loading' && <p role="status">{translate('loading')}</p>}
      {state.kind === 'failed' && <p role="alert">{translate('unavailable')}</p>}
      {state.kind === 'loaded' && <ResourceList catalog={state.catalog} translate={translate} open={open} sessionId={sessionId} refresh={refresh} operationBusy={operationBusy} setOperationBusy={setOperationBusy} />}
    </section>
  );
}

function ResourceList({ catalog, translate, open, sessionId, refresh, operationBusy, setOperationBusy }) {
  return (
    <>
      {catalog.resources.length === 0 && <p>{translate(emptyMessage(catalog.scope))}</p>}
      {catalog.warnings.length > 0 && <p role="status">{translate('warnings')}</p>}
      {groupResources(catalog.resources).map(group => (
        <section className="aw-resource-group" key={group.id} aria-label={group.id}>
          <h2>{group.id}<span>{group.resources.length}</span></h2>
          <ul>
            {group.resources.map(resource => (
              <ResourceRow key={resource.id} resource={resource} translate={translate} open={open} sessionId={sessionId} refresh={refresh} operationBusy={operationBusy} setOperationBusy={setOperationBusy} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function StandControls({ resource, translate, refresh, operationBusy, setOperationBusy }) {
  const [confirmation, setConfirmation] = useState();
  const [typedName, setTypedName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState();

  function stop() {
    setConfirmation('stop');
    setError(undefined);
  }
  function remove() {
    setConfirmation('delete');
    setTypedName('');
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
      const response = await fetch('/api/homelab/resources/action', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: confirmation, id: resource.id, revision: resource.controls.revision, confirm: confirmation === 'delete' ? typedName : resource.name }),
      });
      const result = await response.json();
      if (!result.ok) {
        setError(translate(`action-${result.code}`));
      } else {
        setConfirmation(undefined);
        refresh();
      }
    } catch {
      setError(translate('action-operation-failed'));
    } finally {
      setBusy(false);
      setOperationBusy(false);
    }
  }

  return (
    <div className="aw-stand-controls">
      {resource.controls.stop && <button onClick={stop} disabled={operationBusy}>{translate('stop')}</button>}
      <button className="aw-danger" onClick={remove} disabled={operationBusy || !resource.controls.delete} title={!resource.controls.delete ? translate('deleteUnsupported') : undefined}>{translate('delete')}</button>
      {confirmation && <div className="aw-stand-confirm" role="group" aria-label={translate(confirmation)}>
        <p>{translate(confirmation === 'delete' ? 'deleteWarning' : 'stopWarning')} <strong>{resource.name}</strong></p>
        {confirmation === 'delete' && <label>{translate('typeName')}<input value={typedName} onChange={changeName} disabled={operationBusy} autoComplete="off" /></label>}
        <button onClick={execute} disabled={operationBusy || (confirmation === 'delete' && typedName !== resource.name)}>{translate(busy ? 'working' : 'confirm')}</button>
        <button onClick={cancel} disabled={operationBusy}>{translate('cancel')}</button>
        {error && <p role="alert">{error}</p>}
      </div>}
    </div>
  );
}

function ResourceRow({ resource, translate, open, sessionId, refresh, operationBusy, setOperationBusy }) {
  const status = resourceStatus(resource);
  const checkedAt = resource.runtime?.checkedAt;
  const details = [translate(status), checkedAt && `${translate('checkedAt')} ${new Date(checkedAt).toLocaleString()}`, resource.runtime?.httpStatus && `HTTP ${resource.runtime.httpStatus}`].filter(Boolean).join(' · ');

  return (
    <li className="aw-resource">
      <span className={`aw-resource-status aw-resource-status--${status}`} role="img" aria-label={details} title={details}>●</span>
      <div className="aw-resource-addresses">
        {resource.endpoints.map(endpoint => (
          <div key={endpoint.name} className="aw-resource-endpoint">
            {endpoint.browserUrl ? (
              <a href={endpoint.browserUrl} target="_blank" rel="noopener noreferrer">{endpoint.browserUrl}</a>
            ) : <span className="aw-resource-url">{translate('noUrl')}</span>}
          </div>
        ))}
        <span className="aw-resource-name">{resource.name} · {translate(resource.kind)}</span>
      </div>
      <span className="aw-resource-state" title={details}>{translate(`short-${status}`)}</span>
      {resource.controls && <StandControls resource={resource} translate={translate} refresh={refresh} operationBusy={operationBusy} setOperationBusy={setOperationBusy} />}
      {sessionId && resource.endpoints.filter(endpoint => endpoint.browserUrl).map(endpoint => {
        function openEndpoint() {
          open(endpoint.browserUrl);
        }
        return <button key={endpoint.name} onClick={openEndpoint} title={endpoint.browserUrl}>{translate('open')}</button>;
      })}
    </li>
  );
}

function emptyMessage(scope) {
  if (scope === 'chat') {
    return 'noChatStand';
  }
  if (scope === 'project' || scope === 'none') {
    return 'noProjectStands';
  }
  return 'empty';
}
