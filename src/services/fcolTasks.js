export async function submitTask(base, path, body, signal) {
    const options = { method: 'POST', body, signal };
    if (!(body instanceof FormData)) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }
    const response = await fetch(`${base}/api/v3/${path}`, options);
    const data = await response.json();
    if (data.code !== 0) throw new Error(data.message || `任务提交失败 (code: ${data.code})`);
    return data.data.task_id;
}

export async function pollTask(base, taskId, signal, interval = 2000, timeout = 300000) {
    const start = Date.now();
    while (true) {
        if (Date.now() - start > timeout) {
            throw new Error('任务超时，请检查服务器状态');
        }

        const res = await fetch(`${base}/api/v3/tasks/${taskId}`, { signal });
        const data = await res.json();

        if (data.code !== 0) {
            throw new Error(data.message || `查询任务失败 (code: ${data.code})`);
        }

        const task = data.data;

        if (task.status === 'success') {
            return task;
        }

        if (task.status === 'failed') {
            const errCode = task.error?.code || 'unknown';
            const errMsg = task.error?.message || '任务处理失败';
            throw new Error(`[${errCode}] ${errMsg}`);
        }

        await new Promise((r) => setTimeout(r, interval));
    }
}
