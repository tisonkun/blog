function plainText(node) {
    return node.value ?? node.children?.map(plainText).join("") ?? "";
}

function literalText(node, source) {
    const start = node.position?.start?.offset;
    const end = node.position?.end?.offset;
    if (source != null && start != null && end != null) {
        return source.slice(start, end);
    }

    if (node.type === "leafDirective") return `::${node.name}`;
    const label = plainText(node);
    return label ? `:${node.name}[${label}]` : `:${node.name}`;
}

function visitNode(node, source) {
    if (!Array.isArray(node.children)) return;

    for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child.data?.hName || (child.type !== "textDirective" && child.type !== "leafDirective")) {
            visitNode(child, source);
            continue;
        }

        const text = { type: "text", value: literalText(child, source) };
        node.children[i] = child.type === "leafDirective"
            ? { type: "paragraph", children: [text] }
            : text;
    }
}

export function remarkPreserveTextDirectives() {
    return (tree, file) => {
        const value = file?.value;
        const source = typeof value === "string" || globalThis.Buffer?.isBuffer(value) ? String(value) : null;
        visitNode(tree, source);
    };
}
