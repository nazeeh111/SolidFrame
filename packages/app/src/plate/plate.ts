// SolidFrame • SPDX-License-Identifier: AGPL-3.0-only
import {
    type I18nKeys,
    type IApplication,
    type ICommand,
    type IShape,
    ParameterShapeNode,
    type ParameterShapeNodeOptions,
    Plane,
    PubSub,
    Result,
    ShapeTypes,
    Transaction,
    XYZ,
    command,
    serializable,
    serialize,
} from "@chili3d/core";
import { editPlate } from "./editor.mjs";
import { rebuild, blank } from "./model.mjs";

interface Plate {
    format: string;
    width: number;
    height: number;
    depth: number;
    cuts: { x: number; y: number; w: number; h: number; d: number }[];
}

function solid(part: Plate) {
    const expected = rebuild(part).volume;
    if (!part.depth) throw Error("Extrude the sketch first.");
    const owned = new Set<IShape>();
    function take(result: Result<IShape>) {
        if (!result.isOk) throw Error(result.error);
        owned.add(result.value);
        return result.value;
    }
    try {
        const stock = take(shapeFactory.box(Plane.XY, part.width, part.height, part.depth));
        const tools = part.cuts.map(({ x, y, w, h, d }) => {
            const z = d && d < part.depth ? part.depth - d : -0.1;
            const base = new Plane({ origin: new XYZ({ x, y, z }), normal: XYZ.unitZ, xvec: XYZ.unitX });
            return take(shapeFactory.box(base, w, h, part.depth - z + 0.1));
        });
        const body = tools.length ? take(shapeFactory.booleanCut([stock], tools)) : stock;
        if (body.isNull() || !body.checkShape()) throw Error("Invalid plate topology");
        const solids = body.shapeType === ShapeTypes.solid ? [body] : body.findSubShapes(ShapeTypes.solid);
        for (const item of solids) owned.add(item);
        if (solids.length !== 1) throw Error("Expected one solid");
        const result = solids[0];
        const shells = result.findSubShapes(ShapeTypes.shell);
        for (const shell of shells) owned.add(shell);
        if (
            shells.length !== 1 ||
            !shells[0].isClosed() ||
            !(Math.abs(result.volume() - expected) <= Math.max(1e-7, expected * 1e-8))
        )
            throw Error("Plate volume or shell check failed");
        owned.delete(result);
        return result;
    } finally {
        for (const item of owned) item.dispose();
    }
}

@serializable()
export class PocketPlateNode extends ParameterShapeNode {
    constructor(options: ParameterShapeNodeOptions & { plateJson: string }) {
        super(options);
        const part = JSON.parse(options.plateJson);
        this._shape = Result.ok(solid(part));
        this.setPrivateValue("plateJson", options.plateJson);
    }
    override display(): I18nKeys {
        return "command.plate.create";
    }
    @serialize()
    get plateJson(): string {
        return this.getPrivateValue("plateJson");
    }
    set plateJson(json: string) {
        if (json === this.plateJson) return;
        const next = solid(JSON.parse(json));
        const previous = this._shape;
        Transaction.execute(this.document, "Edit pocket plate", () => {
            this.setProperty("plateJson", json, () => {
                this._shape = Result.ok(next);
                this._mesh = undefined;
                this.emitPropertyChanged("shape", previous);
            });
        });
        previous.unchecked()?.dispose();
    }
    protected override generateShape(): Result<IShape> {
        try {
            return Result.ok(solid(JSON.parse(this.plateJson)));
        } catch (error) {
            return Result.err(String(error));
        }
    }
}

async function show(application: IApplication, edit: boolean) {
    const original = application.activeView?.document;
    const selected = original?.selection.getSelectedNodes() ?? [];
    const current =
        edit && selected.length === 1 && selected[0] instanceof PocketPlateNode ? selected[0] : undefined;
    if (edit && !current) {
        PubSub.default.pub("showToast", "fabrication.selectPart");
        return;
    }
    await editPlate(current ? JSON.parse(current.plateJson) : blank, async (part: Plate) => {
        if (original && !application.documents.has(original)) throw Error("The document closed.");
        const plateJson = JSON.stringify(part);
        let node = current;
        if (node) {
            if (!original?.modelManager.findNode((n) => n === current)) throw Error("The plate was removed.");
            node.plateJson = plateJson;
        } else {
            const doc = original ?? (await application.newDocument("Pocket plate"));
            const added = new PocketPlateNode({ document: doc, plateJson });
            try {
                Transaction.execute(doc, "Create pocket plate", () => doc.modelManager.addNode(added));
            } catch (error) {
                added.dispose();
                throw error;
            }
            node = added;
        }
        node.document.selection.setSelectedNodes([node], false);
        node.document.visual.update();
        if (application.activeView?.document === node.document)
            application.activeView.cameraController.fitContent();
        PubSub.default.pub("displayHome", false);
    });
}

@command({ key: "plate.create", icon: "icon-box", isApplicationCommand: true })
export class CreatePocketPlate implements ICommand {
    async execute(app: IApplication) {
        await show(app, false);
    }
}
@command({ key: "plate.edit", icon: "icon-edit" })
export class EditPocketPlate implements ICommand {
    async execute(app: IApplication) {
        await show(app, true);
    }
}
