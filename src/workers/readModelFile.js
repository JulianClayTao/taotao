// 在解析线程直接读取用户文件，进度取自浏览器已读取的字节数。
export function readModelFile(file, asText, report) {
    if (!report) return asText ? file.text() : file.arrayBuffer();
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        report('读取文件', 0);
        reader.onprogress = ({ loaded }) => {
            if (file.size) report('读取文件', Math.floor((100 * loaded) / file.size));
        };
        reader.onload = () => {
            report('读取文件', 100);
            resolve(reader.result);
        };
        reader.onerror = () => reject(reader.error);
        if (asText) reader.readAsText(file);
        else reader.readAsArrayBuffer(file);
    });
}
