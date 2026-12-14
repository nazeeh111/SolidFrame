// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import { I18n, Result } from "@chili3d/core";
import { en, ptBr, ru, zhCn } from "@chili3d/i18n";
import { afterEach, beforeEach, expect, rs, test } from "@rstest/core";
import {
    defaultFabricationParameters,
    type FabricationParameters,
} from "../../src/bodys/fabricationParameters";
import { showFabricationDialog } from "../../src/commands/fabricationDialog";

function dialog(): HTMLDialogElement {
    return document.querySelector<HTMLDialogElement>("dialog[data-fabrication-dialog]")!;
}

function input(name: string): HTMLInputElement {
    return dialog().querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
}

function setNumber(name: string, value: string): void {
    input(name).value = value;
    input(name).dispatchEvent(new Event("input", { bubbles: true }));
}

function submit(): void {
    dialog()
        .querySelector("form")!
        .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

beforeEach(() => {
    rs.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
        queueMicrotask(() => callback(0));
        return 1;
    });
});

afterEach(() => {
    for (const element of document.querySelectorAll("dialog")) element.close();
    document.body.replaceChildren();
    rs.unstubAllGlobals();
});

test("draft validation prevents submission, then correction submits and restores focus", async () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    trigger.focus();
    const callback = rs.fn(async () => Result.ok(true));
    const closed = showFabricationDialog(defaultFabricationParameters(), "create", callback);
    expect(document.activeElement).toBe(dialog().querySelector("select"));
    expect(dialog().textContent).toContain("fabrication.mm");
    setNumber("width", "10");
    expect(callback).not.toHaveBeenCalled();
    submit();
    expect(callback).not.toHaveBeenCalled();
    expect(dialog().open).toBe(true);
    expect(dialog().querySelector('[role="alert"]')?.textContent).toContain(
        "fabrication.horizontal · fabrication.width ≥ 17.5 fabrication.mm. fabrication.fitStock",
    );
    setNumber("width", "120");
    submit();
    await closed;
    expect(callback).toHaveBeenCalledExactlyOnceWith({ ...defaultFabricationParameters(), width: 120 });
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
});

test("geometry failure retains the draft and permits a successful retry", async () => {
    const callback = rs.fn(async (): Promise<Result<boolean>> => Result.err("Kernel refused this part"));
    const closed = showFabricationDialog(defaultFabricationParameters(), "edit", callback);
    setNumber("length", "90");
    submit();
    await rs.waitFor(() =>
        expect(dialog().querySelector('[role="alert"]')?.textContent).toBe("Kernel refused this part"),
    );
    expect(input("length").value).toBe("90");
    expect(input("length").disabled).toBe(false);
    expect(input("vertical.rows").disabled).toBe(true);
    expect(document.activeElement).toBe(dialog().querySelector('[role="alert"]'));
    callback.mockResolvedValueOnce(Result.ok(true));
    submit();
    await closed;
    expect(callback).toHaveBeenCalledTimes(2);
});

test("busy submission blocks duplicate work and Escape cancellation until it finishes", async () => {
    let finish!: (result: Result<boolean>) => void;
    const callback = rs.fn(
        () =>
            new Promise<Result<boolean>>((resolve) => {
                finish = resolve;
            }),
    );
    const closed = showFabricationDialog(defaultFabricationParameters(), "create", callback);
    submit();
    await rs.waitFor(() => expect(callback).toHaveBeenCalledTimes(1));
    expect(input("width").disabled).toBe(true);
    expect(dialog().querySelector("form")?.getAttribute("aria-busy")).toBe("true");
    submit();
    const cancel = new Event("cancel", { cancelable: true });
    dialog().dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(callback).toHaveBeenCalledTimes(1);
    finish(Result.ok(true));
    await closed;
});

test("bracket and hole toggles update the drawing and restore valid disabled fields", async () => {
    const callback = rs.fn(async (_parameters: FabricationParameters) => Result.ok(true));
    const closed = showFabricationDialog(defaultFabricationParameters(), "create", callback);
    expect(dialog().querySelectorAll('svg[role="img"]')).toHaveLength(1);
    expect(dialog().querySelector("aside")?.textContent).not.toContain("fabrication.layoutNote");
    const kind = dialog().querySelector("select")!;
    kind.value = "bracket";
    kind.dispatchEvent(new Event("change", { bubbles: true }));
    expect(input("height").disabled).toBe(false);
    expect(input("vertical.rows").disabled).toBe(false);
    const bracketViews = dialog().querySelectorAll('svg[role="img"]');
    expect(bracketViews).toHaveLength(2);
    expect(dialog().querySelector("aside")?.textContent).toContain("fabrication.layoutNote");
    const [plan, elevation] = bracketViews;
    expect(plan.getAttribute("viewBox")).toBe(elevation.getAttribute("viewBox"));
    expect(plan.querySelector("g")?.getAttribute("transform")).toBeNull();
    expect(elevation.querySelector("g")?.getAttribute("transform")).toBe("translate(0 60) scale(1 -1)");
    expect(plan.querySelector("circle")?.getAttribute("cy")).toBe("23");
    expect(elevation.querySelector("circle")?.getAttribute("cy")).toBe("18");
    setNumber("height", "140");
    const drawings = [...dialog().querySelectorAll('svg[role="img"]')];
    expect(drawings.map((drawing) => drawing.getAttribute("viewBox")?.split(" ").at(-1))).toEqual([
        "156.8",
        "156.8",
    ]);
    setNumber("vertical.rows", "");
    input("vertical.enabled").click();
    expect(input("vertical.rows").disabled).toBe(true);
    expect(dialog().querySelector('[role="alert"]')?.textContent).toBe("");
    submit();
    await closed;
    expect(callback.mock.calls[0][0].vertical.enabled).toBe(false);
    expect(callback.mock.calls[0][0].vertical.rows).toBe(2);
    expect(callback.mock.calls[0][0].kind).toBe("bracket");
});

test("cancel discards edits and document shortcuts do not receive input keys", async () => {
    const callback = rs.fn(async () => Result.ok(true));
    const shortcut = rs.fn();
    document.addEventListener("keydown", shortcut);
    try {
        const closed = showFabricationDialog(defaultFabricationParameters(), "create", callback);
        setNumber("width", "120");
        input("width").dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
        expect(shortcut).not.toHaveBeenCalled();
        dialog().querySelector<HTMLButtonElement>('button[type="button"]')!.click();
        await closed;
        expect(callback).not.toHaveBeenCalled();
    } finally {
        document.removeEventListener("keydown", shortcut);
    }
});

test("suggestions are visible drafts and never submit a part on their own", async () => {
    const callback = rs.fn(async (_p: FabricationParameters) => Result.ok(true));
    const closed = showFabricationDialog(defaultFabricationParameters("bracket"), "create", callback);
    const fit = dialog().querySelector<HTMLButtonElement>("[data-fit-pitches]");
    expect(fit).not.toBeNull();
    expect(fit!.hidden).toBe(true);
    setNumber("horizontal.columns", "3");
    setNumber("vertical.rows", "3");
    expect(fit!.hidden).toBe(false);
    expect(input("horizontal.pitchX").value).toBe("60");
    expect(input("vertical.pitchY").value).toBe("30");
    expect(input("horizontal.pitchX").getAttribute("aria-invalid")).toBe("true");
    expect(dialog().querySelectorAll("aside circle")).toHaveLength(12);
    expect(dialog().querySelector("aside")?.textContent).toContain("60 → 45.5 mm");
    submit();
    expect(callback).not.toHaveBeenCalled();
    fit!.click();
    expect(input("horizontal.pitchX").value).toBe("45.5");
    expect(input("vertical.pitchY").value).toBe("22.5");
    expect(input("horizontal.pitchX").hasAttribute("aria-invalid")).toBe(false);
    expect(document.activeElement).toBe(input("horizontal.pitchX"));
    expect(callback).not.toHaveBeenCalled();
    expect(fit!.hidden).toBe(true);
    submit();
    await closed;
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback.mock.calls[0][0].vertical.pitchY).toBe(22.5);
});

test("a stale pitch action cannot replace an impossible draft", async () => {
    const callback = rs.fn(async (_p: FabricationParameters) => Result.ok(true));
    const closed = showFabricationDialog(defaultFabricationParameters(), "create", callback);
    setNumber("horizontal.columns", "3");
    const fit = dialog().querySelector<HTMLButtonElement>("[data-fit-pitches]");
    expect(fit).not.toBeNull();
    expect(fit!.hidden).toBe(false);
    input("width").value = "9";
    fit!.click();
    expect(fit!.hidden).toBe(true);
    expect(input("horizontal.pitchX").value).toBe("60");
    expect(dialog().querySelector('[role="alert"]')?.textContent).toContain(
        "fabrication.horizontal · fabrication.width ≥ 26 fabrication.mm. fabrication.fitStock",
    );
    expect(dialog().querySelectorAll("aside svg")).toHaveLength(0);
    dialog().close();
    await closed;
    expect(callback).not.toHaveBeenCalled();
});

test("reopen an inactive custom grid after fitting a different flange", async () => {
    const p = defaultFabricationParameters("bracket");
    p.vertical = { ...p.vertical, columns: 4, pitchX: 20 };
    const save = rs.fn(async (_parameters: FabricationParameters) => Result.ok(true));
    const closed = showFabricationDialog(p, "edit", save);
    setNumber("vertical.columns", "");
    setNumber("vertical.pitchX", "");
    input("vertical.enabled").click();
    expect(input("vertical.columns").value).toBe("4");
    expect(input("vertical.pitchX").value).toBe("20");
    expect(dialog().querySelector('[role="status"]')?.textContent).toContain("fabrication.fieldsRestored");
    setNumber("horizontal.columns", "3");
    dialog().querySelector<HTMLButtonElement>("[data-fit-pitches]")!.click();
    submit();
    await closed;
    expect(save).toHaveBeenCalledTimes(1);
    const saved = save.mock.calls[0][0];
    expect(saved.vertical).toEqual({ ...p.vertical, enabled: false });
    expect(saved.horizontal.pitchX).toBe(45.5);
    const reopened = showFabricationDialog(saved, "edit", save);
    input("vertical.enabled").click();
    expect(input("vertical.columns").disabled).toBe(false);
    expect(input("vertical.columns").value).toBe("4");
    expect(input("vertical.pitchX").value).toBe("20");
    submit();
    await reopened;
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1][0].vertical).toEqual(p.vertical);
});

test.each([en, ptBr, ru, zhCn])("localizes the impossible stock correction in $language", async (locale) => {
    const language = rs
        .spyOn(I18n, "translate")
        .mockImplementation((key, ...args) => I18n.translateLanguage(locale, key, ...args));
    try {
        const closed = showFabricationDialog(defaultFabricationParameters(), "edit", async () =>
            Result.ok(true),
        );
        setNumber("horizontal.columns", "3");
        setNumber("width", "9");
        submit();
        const { translation } = locale;
        const alert = dialog().querySelector('[role="alert"]')!.textContent;
        expect(alert).toContain(translation["fabrication.horizontal"]);
        expect(alert).toContain(translation["fabrication.width"]);
        expect(alert).toContain(`≥ 26 ${translation["fabrication.mm"]}`);
        expect(alert).toContain(translation["fabrication.fitStock"]);
        dialog().close();
        await closed;
    } finally {
        language.mockRestore();
    }
});
