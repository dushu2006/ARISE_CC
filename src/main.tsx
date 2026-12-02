import { FormEvent, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowUpRight, Layers } from 'lucide-react';
import { post, request, Task } from './services/api/client';
import './style.css';

function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [kind, setKind] = useState('filesystem.read');
  const [path, setPath] = useState('');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selected, select] = useState<string>();
  const current = tasks.find(task => task.task_id === selected);
  const approvalId = current?.status === 'WAITING_APPROVAL' ? current.metadata.approval_id : undefined;
  const [approval, setApproval] = useState<{ approval_id: string; capability: string; resource: string }>();

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const data = await request<{ tasks: Task[] }>('/tasks?page_size=100', { signal: controller.signal });
        if (!controller.signal.aborted) {
          setTasks(data.tasks);
          setConnected(true);
        }
      } catch {
        if (!controller.signal.aborted) setConnected(false);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refresh, 1000);
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, []);

  useEffect(() => {
    setApproval(undefined);
    if (!approvalId) return;
    const controller = new AbortController();
    request<NonNullable<typeof approval>>('/policy/approvals/' + approvalId, { signal: controller.signal })
      .then(value => { if (!controller.signal.aborted) setApproval(value); })
      .catch(e => { if (!controller.signal.aborted) setError(String(e)); });
    return () => controller.abort();
  }, [approvalId]);

  async function act(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void act(async () => {
      const task = await post<Task>('/tasks', {
        kind, payload: kind === 'filesystem.write' ? { path, content } : { path },
      });
      setTasks(previous => [task, ...previous.filter(t => t.task_id !== task.task_id)]);
      select(task.task_id);
    });
  }

  return <main>
    <header><span className="brand"><Layers size={22} aria-hidden="true"/> ARISE</span>
      <span role="status"><Activity size={15} aria-hidden="true"/> {connected === null ? 'Connecting' : connected ? 'Connected' : 'Backend offline'}</span></header>
    <h1>Task workspace</h1>
    <div className="columns"><section><h2>New task</h2>
      <form onSubmit={submit}><label>Operation<select value={kind} onChange={e => setKind(e.target.value)}>
        <option value="filesystem.read">Read file</option><option value="filesystem.list">List directory</option>
        <option value="filesystem.write">Write file</option></select></label>
        <label>{kind === 'filesystem.list' ? 'Directory path' : 'File path'}
          <input required value={path} onChange={e => setPath(e.target.value)} placeholder="Enter an absolute path"/></label>
        {kind === 'filesystem.write' && <label>File contents<textarea value={content} onChange={e => setContent(e.target.value)}/></label>}
        <button className="primary" disabled={busy || !connected || !path.trim()}>Run task <ArrowUpRight size={16}/></button>
      </form>
      {connected === false && <p>Start the local ARISE backend to submit tasks.</p>}
      {error && <p role="alert">{error}</p>}
    </section><section><h2>Task history</h2>
      {tasks.length === 0 ? <p>{connected ? 'Submitted tasks will appear here.' : 'Waiting for the local backend.'}</p> :
        <ul>{[...tasks].sort((a,b) => b.created_at.localeCompare(a.created_at)).map(task => <li key={task.task_id}>
          <button className="row" aria-pressed={selected === task.task_id} onClick={() => select(task.task_id)}>
            <strong>{task.kind}</strong><span>{task.status}</span><code>{task.task_id}</code></button></li>)}</ul>}
      {current && <article><h3>Task details</h3><code>{current.task_id}</code>
        {current.error && <p role="alert">{current.error}</p>}
        {current.result?.output != null && <pre>{JSON.stringify(current.result.output, null, 2)}</pre>}
        {approvalId && approval?.approval_id === approvalId && <div><h3>Approval requested</h3>
          <p>{approval.capability}</p><pre>{approval.resource}</pre>
          {['allow','deny'].map(decision => <button key={decision} disabled={busy || !connected} onClick={() => void act(async () => {
            await post('/policy/approvals/' + approvalId + '/decide', { decision, granted_by: 'local_user' });
            setApproval(undefined);
          })}>{decision === 'allow' ? 'Approve' : 'Deny'}</button>)}</div>}
        {!['FAILED','CANCELLED','COMPLETED'].includes(current.status) && <button disabled={busy || !connected}
          onClick={() => void act(() => post('/tasks/' + current.task_id + '/cancel', {}))}>Cancel task</button>}
      </article>}
    </section></div>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Tasks/>);
