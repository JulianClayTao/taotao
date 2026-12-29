export function releaseModel(root) {
    const resources = new Set();
    const bitmaps = new Set();
    root.traverse(({ geometry, material, skeleton }) => {
        if (geometry) resources.add(geometry);
        if (skeleton) resources.add(skeleton);
        for (const item of Array.isArray(material) ? material : [material]) {
            if (!item) continue;
            resources.add(item);
            for (const value of Object.values(item)) {
                if (!value?.isTexture) continue;
                resources.add(value);
                if (value.image?.close) bitmaps.add(value.image);
            }
        }
    });
    for (const resource of resources) resource.dispose();
    for (const image of bitmaps) image.close();
}
