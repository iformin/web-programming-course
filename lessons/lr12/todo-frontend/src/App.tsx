import { FormEvent, useCallback, useEffect, useState } from 'react';

type ServerTodo = {
  id: number;
  title: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
};

// TODO(PWA): расширьте типы под офлайн-очередь операций.
type QueueAction = {
  id: string;
  type: 'create' | 'toggle' | 'delete';
  todoId?: number;
  title?: string;
  done?: boolean;
  ts: number;
};

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const QUEUE_STORAGE_KEY = 'todo-offline-queue-v1';

function toLocalText(value: string) {
  const normalized = value.includes(' ') ? value.replace(' ', 'T') : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('ru-RU');
}

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json() as Promise<T>;
}

async function apiFetchTodos(): Promise<ServerTodo[]> {
  const response = await fetch(`${API_BASE_URL}/api/todos`);
  const data = await parseJson<{ items: ServerTodo[] }>(response);
  return data.items;
}

async function apiCreate(title: string): Promise<ServerTodo> {
  const response = await fetch(`${API_BASE_URL}/api/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });

  return parseJson<ServerTodo>(response);
}

async function apiToggle(todoId: number, done: boolean): Promise<ServerTodo> {
  const response = await fetch(`${API_BASE_URL}/api/todos/${todoId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done }),
  });

  return parseJson<ServerTodo>(response);
}

async function apiDelete(todoId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/todos/${todoId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
}

function registerServiceWorkerStarter() {
  if (!('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.register('/sw.js');
}

export default function App() {
  const [todos, setTodos] = useState<ServerTodo[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [message, setMessage] = useState<string>('');
  const [inputValue, setInputValue] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [queueActions, setQueueActions] = useState<QueueAction[]>([]);

  const refreshFromServer = useCallback(async () => {
    const serverTodos = await apiFetchTodos();
    setTodos(serverTodos);
  }, []);

  const pushQueueAction = useCallback((action: Omit<QueueAction, 'id' | 'ts'>) => {
    const item: QueueAction = {
      ...action,
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      ts: Date.now(),
    };
    setQueueActions((prev) => [...prev, item]);
  }, []);

  const flushQueue = useCallback(async () => {
    if (!navigator.onLine || queueActions.length === 0) return;

    const rest: QueueAction[] = [];
    for (const action of queueActions) {
      try {
        if (action.type === 'create' && action.title) {
          await apiCreate(action.title);
        } else if (action.type === 'toggle' && typeof action.todoId === 'number' && typeof action.done === 'boolean') {
          await apiToggle(action.todoId, action.done);
        } else if (action.type === 'delete' && typeof action.todoId === 'number') {
          await apiDelete(action.todoId);
        }
      } catch {
        rest.push(action);
      }
    }

    setQueueActions(rest);
    await refreshFromServer();
    setMessage(rest.length === 0 ? 'Очередь синхронизирована.' : `Синхронизировано частично, осталось: ${rest.length}`);
  }, [queueActions, refreshFromServer]);

  const onCreate = useCallback(
    async (title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;

      try {
        await apiCreate(trimmed);
        await refreshFromServer();
        setMessage('Задача добавлена.');
      } catch {
        pushQueueAction({ type: 'create', title: trimmed });
        setMessage('Офлайн: добавление в очереди.');
      }
    },
    [pushQueueAction, refreshFromServer]
  );

  const onToggle = useCallback(
    async (todo: ServerTodo) => {
      try {
        await apiToggle(todo.id, !todo.done);
        await refreshFromServer();
        setMessage('Статус обновлен.');
      } catch {
        pushQueueAction({ type: 'toggle', todoId: todo.id, done: !todo.done });
        setMessage('Офлайн: изменение в очереди.');
      }
    },
    [pushQueueAction, refreshFromServer]
  );

  const onDelete = useCallback(
    async (todo: ServerTodo) => {
      try {
        await apiDelete(todo.id);
        await refreshFromServer();
        setMessage('Задача удалена.');
      } catch {
        pushQueueAction({ type: 'delete', todoId: todo.id });
        setMessage('Офлайн: удаление в очереди.');
      }
    },
    [pushQueueAction, refreshFromServer]
  );

  const onSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const value = inputValue;
      setInputValue('');
      await onCreate(value);
    },
    [inputValue, onCreate]
  );

  useEffect(() => {
    const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as QueueAction[];
        if (Array.isArray(parsed)) {
          setQueueActions(parsed);
        }
      } catch {
        setQueueActions([]);
      }
    }

    registerServiceWorkerStarter();

    let cancelled = false;

    const bootstrap = async () => {
      try {
        await refreshFromServer();
      } catch {
        if (!cancelled) {
          setMessage('Не удалось загрузить данные. Проверьте, что backend запущен.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [refreshFromServer]);

  useEffect(() => {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queueActions));
  }, [queueActions]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setMessage('Сеть восстановлена, запускаю синхронизацию...');
      void flushQueue();
    };
    const onOffline = () => {
      setIsOnline(false);
      setMessage('Офлайн режим: действия попадут в очередь.');
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushQueue]);

  return (
    <main className="app">
      <header className="header">
        <h1>Todo-сы</h1>
        <span className={`badge ${isOnline ? 'online' : 'offline'}`}>{isOnline ? 'online' : 'offline'}</span>
      </header>

      <p className="muted">
        Есть: online CRUD. Реализовать: PWA, offline-очередь и синхронизацию после reconnect.
      </p>

      <form className="toolbar" onSubmit={onSubmit}>
        <input
          type="text"
          maxLength={200}
          placeholder="Новая задача"
          required
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
        />
        <button type="submit">Добавить</button>
        <button type="button" onClick={() => void flushQueue()} disabled={!isOnline || queueActions.length === 0}>
          Синхронизация
        </button>
      </form>

      <section className="meta">
        <span className="badge">Офлайн-очередь: {queueActions.length}</span>
        <span className="badge">sync: {queueActions.length === 0 ? 'idle' : 'pending'}</span>
      </section>

      {message ? <div className="message">{message}</div> : null}
      {isLoading ? <p>Загрузка...</p> : null}
      {!isLoading && todos.length === 0 ? <div className="empty">Пока нет задач</div> : null}

      <ul className="list">
        {todos.map((todo) => (
          <li className="item" key={todo.id}>
            <button type="button" onClick={() => void onToggle(todo)}>
              {todo.done ? '✅' : '⬜'}
            </button>
            <div>
              <div className={todo.done ? 'done' : ''}>{todo.title}</div>
              <div className="hint">Сервер · {toLocalText(todo.updatedAt)}</div>
            </div>
            <button type="button" onClick={() => void onDelete(todo)}>
              Удалить
            </button>
            <span className="hint">#{todo.id}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
