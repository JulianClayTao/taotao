export function handleRequest(process) {
    self.onmessage = async ({ data }) => {
        try {
            const report = (stage, percent = null) =>
                self.postMessage({ progress: { stage, percent } });
            const { result, transfer = [] } = await process(data, report);
            self.postMessage({ result }, transfer);
        } catch (error) {
            self.postMessage({ error: error.message || String(error) });
        }
    };
}
