import { Vector2, WebGLRenderer, ShaderMaterial } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// 颜色按参考片的显示 RGB 标定，直接输出到画布。坐标原点在画面左上角。
const fragmentShader = `
    varying vec2 screenUv;
    uniform float seconds;

    float glow(vec2 p, vec2 center, vec2 radius, float tilt) {
        vec2 d = p - center;
        d.x -= tilt * d.y;
        d /= radius;
        return exp(-0.5 * dot(d, d));
    }

    // 每束高光各自经过画面，中心的移动和亮度包络共用同一个时钟。
    float sweep(vec2 p, vec2 center, vec2 radius, float tilt, float speed, float peak, float span) {
        float elapsed = seconds - peak;
        center.x += speed * elapsed;
        float phase = elapsed / span;
        return exp(-0.5 * phase * phase) * glow(p, center, radius, tilt);
    }

    void main() {
        vec2 p = screenUv;
        vec3 light = vec3(3.0 / 255.0);

        // 左侧青色斜光、细反光和从上沿进入画面的蓝色底光。
        light += vec3(.032, .280, .383) * glow(p, vec2(.405,.099), vec2(.081,.245), -.274);
        light += vec3(.134, .093, .101) * glow(p, vec2(.340,.020), vec2(.024,.242), -.025);
        light += vec3(.000, .092, .178) * glow(p, vec2(.864,-.227), vec2(.267,.303), -.800);

        // 青红交界的紫光、暖红下缘、右侧蓝光和横向扩散的柔光。
        light += vec3(.237, .244, .448) * glow(p, vec2(.571,.062), vec2(.068,.196), -.182);
        light += vec3(.308, .050, .000) * glow(p, vec2(.629,.243), vec2(.061,.206), -.086);
        light += vec3(.008, .121, .200) * glow(p, vec2(.940,.159), vec2(.048,.264), .050);
        light += vec3(.144, .149, .145) * glow(p, vec2(.464,.395), vec2(.122,.144), -.196);

        // 青光先增强，红紫亮峰稍后右移，左缘的红色同时退去。
        light += vec3(.158, .280, .308) * sweep(p, vec2(.442,.253), vec2(.045,.185), -.129, .025, 4.35, 1.04);
        light += vec3(1.00, .390, .501) * sweep(p, vec2(.637,.124), vec2(.068,.211), -.097, .029, 5.55, 1.15);
        light += vec3(-.864, .071, .235) * sweep(p, vec2(.599,.113), vec2(.063,.185), -.119, .022, 5.39, 1.10);
        gl_FragColor = vec4(clamp(light, 0.0, 1.0), 1.0);
    }
`;

// 交互版让光带横跨页首。波纹在屏幕等距坐标中扩散，宽屏下仍保持圆形。
const backdropShader = `
    varying vec2 screenUv;
    uniform float seconds;
    uniform float aspect;
    uniform float waveAge;
    uniform float warm;
    uniform vec2 pointer;
    uniform vec2 origin;

    float band(vec2 p, float center, float breadth, float height, float tilt) {
        vec2 d = vec2((p.x - center - tilt * p.y) / breadth, (p.y - .02) / height);
        return exp(-dot(d, d) * .8);
    }

    void main() {
        vec2 p = screenUv;
        vec2 delta = (p - origin) * vec2(aspect, 1.0);
        float distanceToClick = length(delta);
        float front = distanceToClick - waveAge * .58;
        float wave = exp(-front * front / .005) * exp(-waveAge * 1.7);
        vec2 drift = pointer * vec2(.047, .034);
        p += drift + .012 * sin(seconds * .37 + p.y * 3.0);
        p.y += .09 * cos(p.x * 6.0 - seconds * .20) + wave * .028;

        vec3 left = mix(vec3(.34,.51,.18), vec3(.10,.43,.64), warm);
        vec3 middle = mix(vec3(.02,.65,.49), vec3(.19,.40,.90), warm);
        vec3 right = mix(vec3(.10,.39,.64), vec3(.70,.25,.32), warm);
        vec3 light = vec3(.033,.049,.061);
        light += left * .67 * band(p,.23,.24,.40,-.16);
        light += middle * .71 * band(p,.46,.21,.46,-.26);
        light += right * .79 * band(p,.76,.24,.39,-.18);
        // 三束较窄的掠光藏在宽光带内，轻轻改变倾角与明暗。
        float ribbon = sin(p.x * 25.0 + p.y * 5.2 + sin(seconds * .28));
        light += vec3(.06,.13,.13) * smoothstep(-.5,1.0,ribbon) * band(p,.50,.34,.36,-.28);
        vec3 ripple = mix(vec3(.20,.69,.58), vec3(.48,.45,.78), warm);
        light += ripple * wave * (.55 + .18 * cos(front * 54.0));
        gl_FragColor = vec4(light, 1.0);
    }
`;

export function createGlowScene(canvas, interactive = false) {
    const renderer = new WebGLRenderer({ canvas, depth: false, powerPreference: 'low-power' });
    const material = new ShaderMaterial({
        uniforms: {
            seconds: { value: 0 },
            aspect: { value: 1 },
            waveAge: { value: 10 },
            warm: { value: 0 },
            pointer: { value: new Vector2() },
            origin: { value: new Vector2(0.5, 0.5) }
        },
        vertexShader: `
            varying vec2 screenUv;
            void main() {
                screenUv = vec2(uv.x, 1.0 - uv.y);
                gl_Position = vec4(position.xy, 0.0, 1.0);
            }
        `,
        fragmentShader: interactive ? backdropShader : fragmentShader,
        depthTest: false,
        depthWrite: false
    });
    const quad = new FullScreenQuad(material);
    return {
        resize(width, height) {
            // 柔焦场没有高频边缘，按 CSS 像素渲染即可。
            const scale = Math.min(1, 1280 / Math.max(1, width));
            renderer.setSize(
                Math.max(1, Math.round(width * scale)),
                Math.max(1, Math.round(height * scale)),
                false
            );
            material.uniforms.aspect.value = width / Math.max(1, height);
        },

        setInteraction(x, y, originX, originY, waveAge, warm) {
            material.uniforms.pointer.value.set(x, y);
            material.uniforms.origin.value.set(originX, originY);
            material.uniforms.waveAge.value = waveAge;
            material.uniforms.warm.value = warm ? 1 : 0;
        },

        draw(seconds) {
            material.uniforms.seconds.value = seconds;
            quad.render(renderer);
        },

        dispose() {
            quad.dispose();
            material.dispose();
            renderer.dispose();
        }
    };
}
