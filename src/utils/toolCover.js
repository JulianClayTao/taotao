import defaultCover from '@/assets/tools/defaultCover.svg';

export function getToolCover(tool) {
    return tool.cover || tool.preview || defaultCover;
}
