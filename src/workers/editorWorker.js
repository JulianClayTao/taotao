import { Texture, LoadingManager, ImageBitmapLoader } from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { handleRequest } from './handleRequest.js';
import { readModelFile } from './readModelFile.js';
import { packScene } from '../utils/editor/scenePacket.js';

function findFile(path, files) {
    const name = decodeURIComponent(path).replaceAll('\\', '/').split('/').pop();
    const matches = files.filter((file) => file.name === name);
    if (matches.length > 1) throw new Error('资源文件重名，请分别导入：' + name);
    if (!matches.length) throw new Error('请与模型一起选择资源文件：' + name);
    return matches[0];
}

handleRequest(async ({ file, assets, viewport }, report) => {
    const manager = new LoadingManager();
    const urls = new Map();
    const pending = [];
    let missing = '';
    manager.onError = (url) => {
        missing ||= url;
    };
    manager.setURLModifier((url) => {
        if (/^(data|blob):/i.test(url)) return url;
        let resource;
        try {
            resource = findFile(url, assets);
        } catch (error) {
            // GLTFLoader 可在贴图加载失败后继续，编辑时须告知用户缺少的附件。
            missing = error.message;
            throw error;
        }
        if (!urls.has(resource)) urls.set(resource, URL.createObjectURL(resource));
        return urls.get(resource);
    });

    try {
        const extension = file.name.split('.').pop().toLowerCase();
        const source = await readModelFile(file, extension === 'obj', report);
        report('解析 ' + extension.toUpperCase() + ' 模型');
        let root;
        if (extension === 'glb' || extension === 'gltf') {
            const gltf = await new GLTFLoader(manager).parseAsync(source, '');
            root = gltf.scene;
            root.animations = gltf.animations;
        } else {
            // OBJ/FBX 的默认 TextureLoader 依赖 DOM，在 Worker 里用位图完成解码。
            const bitmap = new ImageBitmapLoader(manager).setOptions({
                imageOrientation: 'flipY',
                premultiplyAlpha: 'none'
            });
            manager.addHandler(/\.(?:png|jpe?g|webp|gif|bmp|avif)$/i, {
                setPath(path) {
                    this.path = path;
                    return this;
                },
                load(url) {
                    const texture = new Texture();
                    pending.push(
                        bitmap.loadAsync((this.path || '') + url).then((image) => {
                            texture.image = image;
                            texture.needsUpdate = true;
                        })
                    );
                    return texture;
                }
            });
            if (extension === 'obj') {
                const loader = new OBJLoader(manager);
                const libraries = [...source.matchAll(/^\s*mtllib\s+(.+?)\s*$/gm)];
                if (libraries.length) {
                    const materials = new Map();
                    for (const [, path] of libraries) {
                        const library = findFile(path.trim(), assets);
                        const creator = new MTLLoader(manager).parse(await library.text(), '');
                        for (const name of Object.keys(creator.materialsInfo))
                            materials.set(name, creator);
                    }
                    loader.setMaterials({ create: (name) => materials.get(name)?.create(name) });
                }
                root = loader.parse(source);
            } else {
                // FBX 相机节点读取视口尺寸；解析线程只提供这两个标量。
                self.window = viewport;
                root = new FBXLoader(manager).parse(source, '');
            }
            await Promise.all(pending);
        }
        if (missing) throw new Error('模型资源读取失败：' + missing);
        report('整理网格与材质');
        return packScene(root);
    } finally {
        for (const url of urls.values()) URL.revokeObjectURL(url);
    }
});
