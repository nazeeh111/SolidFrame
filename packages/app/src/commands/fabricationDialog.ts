// Part of the Chili3d Project, under the AGPL-3.0 License.
// See LICENSE file in the project root for full license information.

import { I18n, type I18nKeys, type Result } from "@chili3d/core";
import {
    type FabricationParameters,
    fabricationHoleCenters,
    type HoleGrid,
    type PitchChange,
    reviewFabricationLayout,
} from "../bodys/fabricationParameters";
import style from "./fabricationDialog.module.css";

let dialogSequence = 0;

/** Edits a local draft. The submit callback is the only operation that builds geometry. */
export function showFabricationDialog(
    initial: FabricationParameters,
    mode: "create" | "edit",
    submit: (parameters: FabricationParameters) => Promise<Result<boolean>>,
): Promise<void> {
    let resolveClosed!: () => void;
    const closed = new Promise<void>((resolve) => {
        resolveClosed = resolve;
    });
    const id = `fabrication-${++dialogSequence}`;
    const previousFocus = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = style.root;
    dialog.dataset["fabricationDialog"] = mode;
    dialog.setAttribute("aria-labelledby", `${id}-title`);
    dialog.setAttribute("aria-describedby", `${id}-description`);
    const form = document.createElement("form");
    form.className = style.form;
    form.dataset["fabricationForm"] = "";
    form.noValidate = true;
    const heading = document.createElement("h2");
    heading.id = `${id}-title`;
    heading.textContent = I18n.translate(
        mode === "create" ? "command.fabrication.create" : "command.fabrication.edit",
    );
    const description = document.createElement("p");
    description.id = `${id}-description`;
    description.textContent = I18n.translate("fabrication.description");
    const header = document.createElement("header");
    header.className = style.header;
    header.append(heading, description);

    const body = document.createElement("div");
    body.className = style.body;
    const fields = document.createElement("div");
    fields.className = style.fields;
    const dimensions = document.createElement("fieldset");
    dimensions.className = style.dimensions;
    const dimensionsLegend = document.createElement("legend");
    dimensionsLegend.textContent = I18n.translate("fabrication.dimensions");
    dimensions.append(dimensionsLegend);
    const inputs = new Map<string, HTMLInputElement>();
    const lastValid = new Map<HTMLInputElement, string>();
    const kind = document.createElement("select");
    kind.id = `${id}-kind`;
    kind.name = "kind";
    for (const value of ["plate", "bracket"] as const) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = I18n.translate(`fabrication.${value}`);
        kind.append(option);
    }
    kind.value = initial.kind;
    dimensions.append(field("fabrication.kind", kind));

    function numberField(key: I18nKeys, name: string, value: number, count = false): HTMLElement {
        const input = document.createElement("input");
        input.type = "number";
        input.id = `${id}-${name}`;
        input.name = name;
        input.value = String(value);
        input.step = count ? "1" : "any";
        input.min = count ? "1" : "0.5";
        input.max = count ? "32" : "2000";
        input.inputMode = count ? "numeric" : "decimal";
        input.required = true;
        inputs.set(name, input);
        lastValid.set(input, input.value);
        return field(key, input, I18n.translate(count ? "fabrication.count" : "fabrication.mm"));
    }

    dimensions.append(
        numberField("fabrication.width", "width", initial.width),
        numberField("fabrication.length", "length", initial.length),
    );
    const heightField = numberField("fabrication.height", "height", initial.height);
    dimensions.append(heightField, numberField("fabrication.thickness", "thickness", initial.thickness));
    fields.append(dimensions);

    function gridFields(flange: "horizontal" | "vertical", grid: HoleGrid): HTMLFieldSetElement {
        const fieldset = document.createElement("fieldset");
        fieldset.className = style.holeGrid;
        fieldset.dataset["flange"] = flange;
        const legend = document.createElement("legend");
        legend.textContent = I18n.translate(`fabrication.${flange}`);
        const enabled = document.createElement("input");
        enabled.type = "checkbox";
        enabled.id = `${id}-${flange}-enabled`;
        enabled.name = `${flange}.enabled`;
        enabled.checked = grid.enabled;
        inputs.set(enabled.name, enabled);
        const toggle = document.createElement("label");
        toggle.className = style.toggle;
        toggle.htmlFor = enabled.id;
        toggle.append(enabled, I18n.translate("fabrication.enableHoles"));
        const layout = document.createElement("div");
        layout.className = style.gridInputs;
        layout.append(
            numberField("fabrication.columns", `${flange}.columns`, grid.columns, true),
            numberField("fabrication.rows", `${flange}.rows`, grid.rows, true),
            numberField("fabrication.pitchX", `${flange}.pitchX`, grid.pitchX),
            numberField("fabrication.pitchY", `${flange}.pitchY`, grid.pitchY),
            numberField("fabrication.diameter", `${flange}.diameter`, grid.diameter),
        );
        fieldset.append(legend, toggle, layout);
        return fieldset;
    }

    const horizontal = gridFields("horizontal", initial.horizontal);
    const vertical = gridFields("vertical", initial.vertical);
    fields.append(horizontal, vertical);
    const preview = document.createElement("aside");
    preview.className = style.preview;
    preview.id = `${id}-preview`;
    preview.setAttribute("aria-label", I18n.translate("fabrication.preview"));
    body.append(fields, preview);
    const footer = document.createElement("footer");
    footer.className = style.footer;
    const error = document.createElement("p");
    error.id = `${id}-error`;
    error.className = style.error;
    error.setAttribute("role", "alert");
    error.setAttribute("aria-live", "polite");
    error.tabIndex = -1;
    form.setAttribute("aria-describedby", error.id);
    const actions = document.createElement("div");
    actions.className = style.actions;
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = I18n.translate("common.cancel");
    cancel.addEventListener("click", () => dialog.close());
    const apply = document.createElement("button");
    apply.type = "submit";
    apply.className = style.primary;
    const actionKey = mode === "create" ? "fabrication.create" : "fabrication.apply";
    apply.textContent = I18n.translate(actionKey);
    const fit = document.createElement("button");
    fit.type = "button";
    fit.dataset["fitPitches"] = "";
    fit.textContent = I18n.translate("fabrication.fitPitches");
    const feedback = document.createElement("p");
    feedback.className = style.feedback;
    feedback.setAttribute("role", "status");
    actions.append(cancel, fit, apply);
    footer.append(error, feedback, actions);
    form.append(header, body, footer);
    dialog.append(form);
    let busy = false;

    function readGrid(flange: "horizontal" | "vertical"): HoleGrid {
        return {
            enabled: inputs.get(`${flange}.enabled`)!.checked,
            columns: inputs.get(`${flange}.columns`)!.valueAsNumber,
            rows: inputs.get(`${flange}.rows`)!.valueAsNumber,
            pitchX: inputs.get(`${flange}.pitchX`)!.valueAsNumber,
            pitchY: inputs.get(`${flange}.pitchY`)!.valueAsNumber,
            diameter: inputs.get(`${flange}.diameter`)!.valueAsNumber,
        };
    }

    function readParameters(): FabricationParameters {
        return {
            kind: kind.value as "plate" | "bracket",
            width: inputs.get("width")!.valueAsNumber,
            length: inputs.get("length")!.valueAsNumber,
            height: inputs.get("height")!.valueAsNumber,
            thickness: inputs.get("thickness")!.valueAsNumber,
            horizontal: readGrid("horizontal"),
            vertical: readGrid("vertical"),
        };
    }

    // Disabled controls no longer participate in browser validity checks.
    // Restore only incomplete fields before disabling, retaining valid edits.
    function activate(input: HTMLInputElement, active: boolean): void {
        if (!input.disabled) {
            if (input.validity.valid) lastValid.set(input, input.value);
            else if (!active) {
                input.value = lastValid.get(input)!;
                restored = true;
            }
        }
        input.disabled = !active;
    }

    let restored = false;
    function updateDraft(event?: Event) {
        if (event?.target instanceof HTMLInputElement && event.target.type === "number") restored = false;
        const bracket = kind.value === "bracket";
        heightField.hidden = !bracket;
        activate(inputs.get("height")!, bracket);
        vertical.hidden = !bracket;
        for (const [flange, grid] of [
            ["horizontal", horizontal],
            ["vertical", vertical],
        ] as const) {
            const enabled = inputs.get(`${flange}.enabled`)!;
            enabled.disabled = flange === "vertical" && !bracket;
            for (const input of grid.querySelectorAll<HTMLInputElement>('input[type="number"]')) {
                activate(input, !enabled.disabled && enabled.checked);
            }
        }
        const review = reviewFabricationLayout(readParameters(), (flange, dimension, minimum) => {
            const side = I18n.translate(`fabrication.${flange}`);
            const size = I18n.translate(`fabrication.${dimension}`);
            return `${side} · ${size} ≥ ${minimum} ${I18n.translate("fabrication.mm")}. ${I18n.translate("fabrication.fitStock")}`;
        });
        const changes = review.isOk ? review.value.changes : [];
        fit.hidden = changes.length === 0;
        if (fit.hidden) fit.removeAttribute("aria-describedby");
        else fit.setAttribute("aria-describedby", `${preview.id}-changes`);
        feedback.textContent = restored ? I18n.translate("fabrication.fieldsRestored") : "";
        error.textContent = !review.isOk
            ? review.error
            : changes.length
              ? I18n.translate("fabrication.fitWarning")
              : "";
        for (const [name, input] of inputs) {
            const correction = changes.some((c) => name === `${c.flange}.${c.axis}`);
            if (correction) {
                input.setAttribute("aria-invalid", "true");
                input.setAttribute("aria-describedby", error.id);
            } else {
                input.removeAttribute("aria-invalid");
                input.removeAttribute("aria-describedby");
            }
        }
        renderPreview(preview, review.isOk ? review.value.parameters : undefined, changes);
        return review;
    }

    fit.addEventListener("click", () => {
        if (busy) return;
        // Read again so a late event cannot apply an obsolete proposal.
        const review = updateDraft();
        if (!review.isOk || !review.value.changes.length) return;
        const fields = review.value.changes.map(({ flange, axis, to }) => {
            const input = inputs.get(`${flange}.${axis}`)!;
            input.value = String(to);
            return input;
        });
        updateDraft();
        feedback.textContent = I18n.translate("fabrication.fitApplied");
        fields[0].focus();
    });

    form.addEventListener("input", updateDraft);
    form.addEventListener("change", updateDraft);
    // Keep document shortcuts away from inputs, including Delete and Escape.
    dialog.addEventListener("keydown", (event) => event.stopPropagation());
    dialog.addEventListener("cancel", (event) => {
        if (busy) event.preventDefault();
    });
    dialog.addEventListener("close", () => {
        dialog.remove();
        if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
        resolveClosed();
    });
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (busy) return;
        const review = updateDraft();
        if (!review.isOk || review.value.changes.length) {
            const invalid = form.querySelector<HTMLInputElement>(
                'input:enabled:invalid, input[aria-invalid="true"]',
            );
            (invalid ?? error).focus();
            return;
        }
        busy = true;
        form.setAttribute("aria-busy", "true");
        const controls = [
            ...form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
                "input, select, button",
            ),
        ];
        controls.forEach((control) => {
            control.disabled = true;
        });
        apply.textContent = I18n.translate("fabrication.building");
        error.textContent = "";
        // Paint the busy state before the synchronous CAD operation begins.
        await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        try {
            const result = await submit(review.value.parameters);
            if (result.isOk && result.value) {
                dialog.close();
            } else {
                error.textContent = result.isOk ? I18n.translate("fabrication.failed") : result.error;
            }
        } catch {
            error.textContent = I18n.translate("fabrication.failed");
        } finally {
            busy = false;
            form.removeAttribute("aria-busy");
            controls.forEach((control) => {
                control.disabled = false;
            });
            apply.textContent = I18n.translate(actionKey);
            // Restore the draft-dependent disabled controls without overwriting a kernel error.
            const failure = error.textContent;
            updateDraft();
            error.textContent = failure;
            if (dialog.open && failure) error.focus();
        }
    });
    updateDraft();
    document.body.append(dialog);
    dialog.showModal();
    kind.focus();
    return closed;
}

function field(key: I18nKeys, control: HTMLInputElement | HTMLSelectElement, unit?: string): HTMLElement {
    const label = document.createElement("label");
    label.className = style.field;
    label.htmlFor = control.id;
    const text = document.createElement("span");
    text.textContent = `${I18n.translate(key)}${unit ? ` (${unit})` : ""}`;
    label.append(text, control);
    return label;
}

function renderPreview(
    container: HTMLElement,
    parameters: FabricationParameters | undefined,
    changes: PitchChange[],
): void {
    container.replaceChildren();
    const title = document.createElement("h3");
    title.textContent = I18n.translate(changes.length ? "fabrication.fitPreview" : "fabrication.preview");
    container.append(title);
    if (changes.length) {
        const list = document.createElement("ul");
        list.className = style.proposals;
        list.id = `${container.id}-changes`;
        for (const change of changes) {
            const row = document.createElement("li");
            const label = document.createElement("span");
            label.textContent = `${I18n.translate(`fabrication.${change.flange}`)} · ${I18n.translate(`fabrication.${change.axis}`)}`;
            const numbers = document.createElement("strong");
            numbers.textContent = `${change.from} → ${change.to} mm`;
            row.append(label, numbers);
            list.append(row);
        }
        const note = document.createElement("p");
        note.textContent = I18n.translate("fabrication.fitNote");
        container.append(list, note);
    }
    if (!parameters) {
        const invalid = document.createElement("p");
        invalid.textContent = I18n.translate("fabrication.previewInvalid");
        container.append(invalid);
        return;
    }
    if (parameters.kind === "bracket") {
        const note = document.createElement("p");
        note.textContent = I18n.translate("fabrication.layoutNote");
        container.append(note);
    }
    const ns = "http://www.w3.org/2000/svg";
    const maxSpan =
        parameters.kind === "bracket" ? Math.max(parameters.length, parameters.height) : parameters.length;
    const padding = Math.max(parameters.width, maxSpan) * 0.06;
    const viewBox = `${-padding} ${-padding} ${parameters.width + 2 * padding} ${maxSpan + 2 * padding}`;
    for (const flange of parameters.kind === "bracket"
        ? (["horizontal", "vertical"] as const)
        : (["horizontal"] as const)) {
        const span = flange === "horizontal" ? parameters.length : parameters.height;
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", viewBox);
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", I18n.translate(`fabrication.${flange}`));
        const drawing = document.createElementNS(ns, "g");
        // Show the vertical flange upright, with its inside corner below the holes.
        if (flange === "vertical") drawing.setAttribute("transform", `translate(0 ${span}) scale(1 -1)`);
        svg.append(drawing);
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("width", String(parameters.width));
        rect.setAttribute("height", String(span));
        rect.classList.add(style.stock);
        drawing.append(rect);
        if (parameters.kind === "bracket") {
            const corner = document.createElementNS(ns, "rect");
            corner.setAttribute("width", String(parameters.width));
            corner.setAttribute("height", String(parameters.thickness));
            corner.classList.add(style.corner);
            drawing.append(corner);
        }
        for (const center of fabricationHoleCenters(parameters, flange)) {
            const circle = document.createElementNS(ns, "circle");
            circle.setAttribute("cx", String(center.x));
            circle.setAttribute("cy", String(center.y));
            circle.setAttribute("r", String(parameters[flange].diameter / 2));
            circle.classList.add(style.hole);
            drawing.append(circle);
        }
        const caption = document.createElement("figcaption");
        caption.className = style.caption;
        caption.textContent = `${I18n.translate(`fabrication.${flange}`)} · ${parameters.width} × ${span} mm`;
        const grid = parameters[flange];
        if (grid.enabled) {
            const free = span - (parameters.kind === "bracket" ? parameters.thickness : 0);
            const gap = Math.min(
                (parameters.width - (grid.columns - 1) * grid.pitchX - grid.diameter) / 2,
                (free - (grid.rows - 1) * grid.pitchY - grid.diameter) / 2,
                grid.columns > 1 ? grid.pitchX - grid.diameter : Infinity,
                grid.rows > 1 ? grid.pitchY - grid.diameter : Infinity,
            );
            const gapLabel = document.createElement("span");
            gapLabel.textContent = `${I18n.translate("fabrication.minimumGap")} ≈ ${Number(gap.toFixed(3))} mm`;
            caption.append(gapLabel);
        }
        const figure = document.createElement("figure");
        figure.className = style.figure;
        figure.append(svg, caption);
        container.append(figure);
    }
}
