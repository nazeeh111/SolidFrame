// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
// Drawings on a 24-unit grid. Keep the symbol keys used by saved toolbars.
export function installWorkspaceIcons() {
    if (document.getElementById("solidframe-icons")) return;
    const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    const dot = (x, y) => circle(x, y, 1);
    const box = "M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22";
    const face = "M2 12L12 6L22 12L12 18Z";
    const pen = "M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10";
    const folder = "M2 6H9L11 8H22V20H2ZM2 10H22";
    const glass = circle(10, 10, 7) + "M15 15L22 22";
    const eye = "M2 12Q12 -2 22 12Q12 26 2 12Z" + circle(12, 12, 3);
    const arc = "M3 19Q4 2 21 4";
    const brush = "M4 3H18V10H4ZM7 10V14H10V21H12V14H15V10";
    const overlapping = "M3 3H15V15H3ZM9 9H21V21H9Z";
    const cube = "M5 5H19V19H5Z";
    const check = "M3 12L9 18L21 5";
    const cross = "M5 5L19 19M5 19L19 5";
    const plus = "M4 12H20M12 4V20";
    const slant = "M4 19L20 5";
    const symbols = {
        "box toSolid": box,
        chili: box + "M8 5L17 9V19",
        rect: "M3 5H21V19H3Z",
        line: slant + dot(4, 19) + dot(20, 5),
        point: circle(12, 12, 2) + "M12 3V7M12 17V21M3 12H7M17 12H21",
        circle: circle(12, 12, 9) + dot(12, 12),
        sphere: circle(12, 12, 9) + "M3 12Q12 19 21 12M12 3Q2 12 12 21Q22 12 12 3",
        ellipse: "M2 12a10 6 0 1 0 20 0a10 6 0 1 0 -20 0",
        ellipseSolid: "M2 12a10 6 0 1 0 20 0a10 6 0 1 0 -20 0M12 6Q4 12 12 18Q20 12 12 6",
        cylinder: "M4 6C4 1 20 1 20 6C20 11 4 11 4 6V18C4 23 20 23 20 18V6",
        cone: "M4 18L12 2L20 18C20 23 4 23 4 18C4 14 20 14 20 18",
        pyramid: "M2 17L12 2L22 17L12 22ZM12 2V22",
        prism: "M3 10L10 3L21 8L14 15ZM3 10V17L14 22L21 15V8M14 15V22",
        polygon: "M12 2L21 7V17L12 22L3 17V7Z",
        "arc arc2point": arc + dot(3, 19) + dot(21, 4),
        arc3point: arc + dot(3, 19) + dot(21, 4) + dot(8, 8),
        arcTTR: "M2 21V3H21M2 15Q2 3 14 3",
        bezier: "M2 18C5 -9 19 34 22 5M2 18L5 3M22 5L19 20" + dot(5, 3) + dot(19, 20),
        helix: "M4 19C4 11 21 11 20 16S4 18 4 12S21 5 20 10S4 12 4 6Q4 2 15 2",
        "sweep pipe": "M3 21V14Q3 3 14 3H21V10H14Q10 10 10 14V21ZM4 14H10M14 3V10",
        loft: "M6 5Q12 0 18 5Q12 10 6 5L3 17L12 21L21 17L18 5M12 7V21",
        revolve: "M12 2V22M12 4L19 9V16H12M6 10C-7 18 22 24 22 13M18 15L22 12",
        fillet: "M3 21V12Q3 3 12 3H21M10 14L18 6M12 6H18V12",
        chamfer: "M3 21V13L13 3H21M12 17L18 11",
        "shell toShell": box + "M7 7L12 4L17 7L12 10Z",
        thickSolid: face + "M2 12V16L12 22L22 16V12",
        toFace: face + "M8 15L16 9M5 13L13 7M11 17L19 11",
        "section fromSection": face + "M12 2V22M4 9V4H20V9",
        "projectEdges curveProject": face + "M4 5Q12 -1 20 5M12 4V12M9 9L12 12L15 9",
        toggleExternal: cube + "M9 15L21 3M14 3H21V10",
        alignWorkingPlane: face + "M12 12V2M8 6L12 2L16 6",
        setWorkingPlane: face + "M12 12L19 3M12 12L3 7",
        dynamicPlane: face + "M3 6Q12 -2 21 6M16 6H21V2",
        booleanFuse: "M3 3H15V9H21V21H9V15H3Z",
        booleanCut: "M3 3H16V9H9V16H3ZM14 21H21V14",
        booleanCommon: overlapping + "M10 13L13 10M12 15L15 12",
        "compound clone copy copy2": overlapping,
        subShape: box + "M12 12L21 17M12 17L17 19",
        "removeSubShape removeFeature": "M3 7L12 2L21 7L12 12L3 7V17L11 21V12M15 15L22 22M22 15L15 22",
        explode: "M2 6L8 3L13 6L8 9ZM11 17L16 14L22 17L16 20ZM8 13L4 19M4 15V19H8M16 10L20 4M16 4H20V8",
        trim: "M3 4L20 21M4 20L13 11M17 7L21 3",
        break: "M2 20L9 13M15 11L22 4M14 3L9 10L15 14L10 21",
        extend: slant + "M13 5H20V12M3 11L11 19",
        offset: "M3 17L14 6M9 20L20 9M5 5L17 17M12 17H17V12",
        split: "M9 4H3V20H9M15 4H21V20H15M14 2L10 22",
        sew: "M3 5H21V19H3ZM12 5V19M9 9H15M9 12H15M9 15H15",
        "simplify toPoly": "M2 19L7 6L13 14L21 3M4 22L22 7",
        "group zu-": "M9 3H3V21H9M15 3H21V21H15M8 8H16V16H8Z",
        array: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
        "move arrows-alt": "M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M6 8L2 12L6 16M18 8L22 12L18 16",
        "mirror cSymmetric": "M12 2V22M8 6L2 18H8ZM16 6L22 18H16Z",
        rotate: "M4 12A8 8 0 1 1 11 20M4 5V12H11" + dot(12, 12),
        sketchNew: pen + "M3 6H9M6 3V9",
        "sketchEdit edit": pen,
        "dDimension measureLength": slant + "M2 15L8 21M16 3L22 9M5 13V18H10M14 6H19V11",
        "dDimensionH caotuxianduanchangduyueshu": "M3 5V19M21 5V19M3 12H21M7 8L3 12L7 16M17 8L21 12L17 16",
        "dDimensionV caotuxianduanchangduyueshu1": "M5 3H19M5 21H19M12 3V21M8 7L12 3L16 7M8 17L12 21L16 17",
        "dAngle measureAngle": "M21 19H3L14 3M12 19Q12 13 8 12",
        "dRadius biaozhucopy": circle(12, 12, 9) + "M12 12L18 6M14 6H18V10",
        cHorizontal: "M3 12H21" + dot(3, 12) + dot(21, 12),
        cVertical: "M12 3V21" + dot(12, 3) + dot(12, 21),
        cParallel: "M3 18L15 4M9 20L21 6",
        cPerpendicular: "M3 19H21M10 4V19M10 13H16V19",
        cAlignH: "M2 12H22M5 7V17M19 7V17",
        cAlignV: "M12 2V22M7 5H17M7 19H17",
        "cFix lock": "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17",
        cEqual: "M4 9H20M4 15H20",
        "cCoincident a-tongxinyueshu2424": circle(12, 12, 8) + circle(12, 12, 3),
        cMid: "M2 12H22M12 6L17 12L12 18L7 12Z",
        cTangent: circle(12, 10, 7) + "M2 17H22",
        "cPointOn icon-gongxianyueshu": slant + circle(12, 12, 3),
        cPointLineDistance: "M2 20H22M12 5V20M8 16L12 20L16 16" + dot(12, 5),
        "measureSelect act": "M4 3L20 13L13 14L17 20L14 22L10 16L5 21Z",
        checkShape: cube + "M8 12L11 15L17 9",
        repair: "M4 20L14 10A6 6 0 0 1 19 2L15 6L18 9L22 5A6 6 0 0 1 14 12L6 22Z",
        "visual-programming Directory-tree": "M2 3H9V9H2ZM15 15H22V21H15ZM5 9V18H15",
        "macro github": "M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21",
        performance: "M3 18A10 10 0 1 1 21 18ZM12 15L18 7",
        paintBucket: "M3 12L12 3L21 12L12 21ZM3 12H21M6 3L13 10" + dot(21, 18),
        addBrush: brush + "M16 16H22M19 13V19",
        removeBrush: brush + "M16 16H22",
        clearBrush: brush + "M16 14L22 20M22 14L16 20",
        save: "M3 3H17L21 7V21H3ZM7 3V10H16V3M7 21V14H17V21",
        export: "M10 5H4V20H19V14M11 13L21 3M14 3H21V10",
        import: "M10 5H4V20H19V14M11 13L21 3M11 6V13H18",
        download: "M12 2V16M6 10L12 16L18 10M3 16V21H21V16",
        "trash delete": "M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17",
        home: "M2 11L12 3L22 11M5 9V21H10V14H14V21H19V9",
        "folder folder-open open": folder,
        "folder-plus": folder + "M9 15H15M12 12V18",
        "file-plus new": "M5 2H15L20 7V22H5ZM9 14H16M12 11V17",
        history: circle(12, 12, 9) + "M12 6V12L16 15",
        undo: "M3 10H15Q21 10 21 16V19M9 4L3 10L9 16",
        redo: "M21 10H9Q3 10 3 16V19M15 4L21 10L15 16",
        eye: eye,
        "eye-slash": eye + "M3 3L21 21",
        search: glass,
        "zoomin search-plus": glass + "M6 10H14M10 6V14",
        "zoomout search-minus": glass + "M6 10H14",
        orthographic: cube + "M5 5L9 2H22V15L19 19M19 5L22 2",
        perspective: "M3 4L15 7L21 5V19L15 17L3 20ZM15 7V17",
        "fitcontent all": "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M8 8H16V16H8Z",
        "expand expand-alt": "M3 10V3H10M14 21H21V14M3 3L21 21",
        "unexpand compress-alt": "M3 3L10 10H3M10 3V10M21 21L14 14H21M14 21V14",
        filter: "M2 4H22L15 12V20L9 22V12Z",
        "sync-alt": "M3 10Q12 -4 21 10M15 10H21V4M21 14Q12 28 3 14M3 20V14H9",
        account: circle(12, 7, 4) + "M4 21Q12 5 20 21Z",
        "language i18n": circle(12, 12, 10) + "M2 12H22M12 2Q2 12 12 22Q22 12 12 2",
        cog:
            circle(12, 12, 7) +
            circle(12, 12, 3) +
            "M12 2V5M12 19V22M2 12H5M19 12H22M5 5L7 7M17 17L19 19M5 19L7 17M17 7L19 5",
        "cancel times clear": cross,
        "confirm check": check,
        plus: plus,
        minus: "M4 12H20",
        ban: circle(12, 12, 9) + slant,
        up: "M5 15L12 8L19 15",
        "down angle-down": "M5 9L12 16L19 9",
        "angle-right": "M9 5L16 12L9 19",
        back: "M4 12H21M11 5L4 12L11 19",
        "ellipsis-vertical": dot(12, 5) + dot(12, 12) + dot(12, 19),
        unlock: "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7",
        tag: "M3 3H12L22 13L13 22L3 12Z" + dot(8, 8),
        "layer-group": face + "M3 16L12 22L21 16M3 8L12 2L21 8",
        "xifu position": circle(12, 12, 7) + plus,
        waiting: "M5 3H19L5 21H19Z",
        bell: "M3 18H21L18 13V9A6 6 0 0 0 6 9V13ZM10 21H14",
        share: "M5 12L18 5M5 12L18 19" + circle(5, 12, 2) + circle(18, 5, 2) + circle(18, 19, 2),
        like: "M12 21C-8 6 7 -2 12 7C17 -2 32 6 12 21Z",
        "qrcode wechatGroup": "M3 3H9V9H3ZM15 3H21V9H15ZM3 15H9V21H3ZM15 15H18V18H21V21",
    };
    // Visual programming uses the same symbol table as the modeling ribbon.
    const list = "M4 5H13M4 12H13M4 19H13";
    Object.assign(symbols, {
        command: "M4 5L11 12L4 19M12 19H21",
        "pingmian faceSurface": face,
        shuzi: "M9 3L6 21M18 3L15 21M4 9H21M3 15H20",
        huakuai: "M2 7H8M12 7H22M2 17H14M18 17H22" + circle(10, 7, 2) + circle(16, 17, 2),
        "Sin Sin1 ASin": "M2 12Q7 -3 12 12T22 12",
        "Cos ACos ACos1": "M2 6C7 6 7 18 12 18S17 6 22 6",
        "Tan ATan cot ACot": "M4 21C4 10 20 14 20 3",
        qiumo: slant + circle(6, 6, 2) + circle(18, 18, 2),
        ceil: "M4 18V5H20V18M12 21V9M8 13L12 9L16 13",
        "floor xiangxiasheru": "M4 6V19H20V6M12 3V15M8 11L12 15L16 11",
        round: "M4 5V19M20 5V19M7 12H17M14 9L17 12L14 15",
        jia: plus,
        jian: "M4 12H20",
        "cheng cross": cross,
        chu: "M4 12H20" + dot(12, 6) + dot(12, 18),
        "xiangliang faxian": slant + "M12 5H20V13",
        "changdu xuanxianjuli": "M4 4V20M20 4V20M4 12H20",
        normalize: "M3 19H21M6 19V6M3 9L6 6L9 9M14 9L17 6V15",
        "dot dian dian1": circle(12, 12, 2),
        dingshudian: arc + dot(4, 14) + dot(8, 8) + dot(14, 5),
        edgeCurve: arc + dot(3, 19) + dot(21, 4),
        listGetItem: list + "M21 8L17 12L21 16",
        listLength: list + "M18 5V19M16 5H20M16 19H20",
        listConcat: list + "M18 9V15M15 12H21",
        listGetFirst: list + "M21 2L17 5L21 8",
        listGetLast: list + "M21 16L17 19L21 22",
        listReverse: list + "M18 4V20M15 7L18 4L21 7M15 17L18 20L21 17",
        listShift: list + "M18 19V5M15 8L18 5L21 8",
    });
    const ns = "http://www.w3.org/2000/svg";
    const sprite = document.createElementNS(ns, "svg");
    sprite.id = "solidframe-icons";
    sprite.setAttribute("aria-hidden", "true");
    sprite.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    for (const [names, d] of Object.entries(symbols)) {
        for (const key of names.split(" ")) {
            const symbol = document.createElementNS(ns, "symbol");
            symbol.id = "icon-" + key;
            symbol.setAttribute("viewBox", "0 0 24 24");
            const path = document.createElementNS(ns, "path");
            for (const [attr, value] of Object.entries({
                d,
                stroke: "currentColor",
                fill: "none",
                "stroke-width": "1.65",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
            }))
                path.setAttribute(attr, value);
            symbol.append(path);
            sprite.append(symbol);
        }
    }
    document.body.prepend(sprite);
}
