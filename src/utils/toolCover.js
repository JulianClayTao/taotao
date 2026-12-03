import defaultCover from '@/assets/tools/defaultCover.svg';

export function getToolCover(tool) {
    return tool.cartridgeArt || tool.preview || defaultCover;
}
