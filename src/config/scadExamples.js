export const examples = {
    cube: `// 立方体
cube([20, 20, 20], center = true);`,
    sphere: `// 球体
sphere(r = 15, $fn = 64);`,
    cylinder: `// 圆柱
cylinder(h = 30, r = 10, center = true, $fn = 64);`,
    combined: `// 组合体：立方体减去球体
difference() {
    cube([30, 30, 30], center = true);
    sphere(r = 18, $fn = 64);
}

// 顶部加一个小圆柱
translate([0, 0, 20])
    cylinder(h = 10, r = 5, center = true, $fn = 32);`
};
