export async function runWorker(WorkerType, data, signal, transfer = [], onProgress) {
    signal.throwIfAborted();
    const worker = new WorkerType();
    let abort;
    try {
        return await new Promise((resolve, reject) => {
            abort = () => reject(signal.reason);
            signal.addEventListener('abort', abort, { once: true });
            worker.onerror = (event) => reject(new Error(event.message || '后台任务失败'));
            worker.onmessageerror = () => reject(new Error('后台任务返回了无效数据'));
            worker.onmessage = ({ data }) => {
                if (data.progress) {
                    onProgress?.(data.progress);
                    return;
                }
                if (data.error) reject(new Error(data.error));
                else resolve(data.result);
            };
            worker.postMessage(data, transfer);
        });
    } finally {
        signal.removeEventListener('abort', abort);
        worker.terminate();
    }
}
