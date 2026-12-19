// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
import { Serializer, ShapeTypes } from "@chili3d/core";
import { TestDocument } from "@chili3d/core/test-utils";
import { ShapeFactory } from "@chili3d/wasm";
import { afterEach, expect, rs, test } from "@rstest/core";
import "../../../wasm/test/setup";
import { PocketPlateNode } from "../../src/plate/plate";

afterEach(() => {
    rs.unstubAllGlobals();
});

test("pocket plate rebuild, history and native serialization", () => {
    rs.stubGlobal("shapeFactory", new ShapeFactory());
    const document = new TestDocument();
    const part = {
        format: "SolidFrame/1",
        width: 90,
        height: 40,
        depth: 12,
        cuts: [
            { x: 12, y: 10, w: 20, h: 16, d: 0 },
            { x: 50, y: 10, w: 10, h: 10, d: 5 },
        ],
    };
    const node = new PocketPlateNode({ document, plateJson: JSON.stringify(part) });
    const original = node.shape.value;
    expect(original.volume()).toBeCloseTo(38860, 5);
    expect(original.shapeType).toBe(ShapeTypes.solid);
    const count = document.history.undoCount();
    expect(() => {
        node.plateJson = JSON.stringify({ ...part, width: 30 });
    }).toThrow();
    expect(node.shape.value).toBe(original);
    expect(document.history.undoCount()).toBe(count);
    node.plateJson = JSON.stringify({ ...part, width: 100 });
    expect(node.shape.value.volume()).toBeCloseTo(43660, 5);
    document.history.undo();
    expect(node.shape.value.volume()).toBeCloseTo(38860, 5);
    const restored = Serializer.deserializeObject(
        document,
        Serializer.serializeObject(node),
    ) as PocketPlateNode;
    expect(JSON.parse(restored.plateJson)).toEqual(part);
    expect(restored.shape.value.volume()).toBeCloseTo(38860, 5);
    document.history.redo();
    expect(node.shape.value.volume()).toBeCloseTo(43660, 5);
    restored.dispose();
    node.dispose();
});
