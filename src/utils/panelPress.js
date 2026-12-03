function playPress(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const control = event.currentTarget;
    control
        .getAnimations()
        .find((animation) => animation.id === 'panel-press')
        ?.cancel();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    control.animate(
        { '--panel-charge': ['1', '0'] },
        {
            id: 'panel-press',
            duration: reduced ? 140 : 440,
            easing: reduced ? 'steps(1, end)' : 'cubic-bezier(.22,.52,.3,1)'
        }
    );
}

// 原生 click 同时覆盖鼠标、触摸和键盘激活，业务操作仍按自己的时序执行。
export const vPanelPress = {
    mounted(control) {
        control.addEventListener('click', playPress);
    },

    beforeUnmount(control) {
        control.removeEventListener('click', playPress);
    }
};
