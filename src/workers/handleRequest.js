export function handleRequest(process) {
    self.onmessage = async ({ data }) => {
        try {
            const { result, transfer = [] } = await process(data);
            self.postMessage({ result }, transfer);
        } catch (error) {
            self.postMessage({ error: error.message || String(error) });
        }
    };
}
