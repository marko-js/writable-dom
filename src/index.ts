enum NodeType {
  ELEMENT_NODE = 1,
  TEXT_NODE = 3,
}

type Writable = {
  write(html: string): void;
  abort(err: Error): void;
  close(): Promise<void>;
};

const createHTMLDocument = () => document.implementation.createHTMLDocument("");
let createDocument = (
  target: ParentNode,
  nextSibling: ChildNode | null,
): Document => {
  const testDoc = createHTMLDocument();
  testDoc.write("<script>");
  /**
   * Safari and potentially other browsers strip script tags from detached documents.
   * If that's the case we'll fallback to an iframe implementation.
   */
  createDocument = testDoc.scripts.length
    ? createHTMLDocument
    : (target, nextSibling) => {
        const frame = document.createElement("iframe");
        frame.src = "";
        frame.style.display = "none";
        target.insertBefore(frame, nextSibling);
        const doc = frame.contentDocument!;
        const { close } = doc;
        doc.close = () => {
          target.removeChild(frame);
          close.call(doc);
        };

        return doc;
      };

  return createDocument(target, nextSibling);
};

export = function writableDOM(
  this: unknown,
  target: ParentNode,
  previousSibling?: ChildNode | null,
): Writable | WritableStream<string> {
  if (this instanceof writableDOM) {
    return new WritableStream(writableDOM(target, previousSibling));
  }

  const nextSibling = previousSibling ? previousSibling.nextSibling : null;
  const owner = target.ownerDocument!;
  const doc = createDocument(target, nextSibling);
  doc.write("<!DOCTYPE html><body><template>");
  const root = (doc.body.firstChild as HTMLTemplateElement).content;
  const walker = doc.createTreeWalker(root);
  const targetNodes = new WeakMap<Node, Node>([[root, target]]);
  const targetFragments = new WeakMap<ParentNode, DocumentFragment>();
  let appendedTargets = new Set<ParentNode>();
  let scanNode: Node | null = null;
  let resolve: void | (() => void);
  let isBlocked = false;
  let endsInTag = false;

  return {
    write(chunk: string) {
      endsInTag = chunk.endsWith(">");
      doc.write(chunk);
      walk();
    },
    abort() {
      if (isBlocked) {
        const clone = targetNodes.get(walker.currentNode) as HTMLElement;
        clone.onload = clone.onerror = null;
        clone.remove();
      }
    },
    close() {
      return new Promise((_) => {
        resolve = _;
        if (!isBlocked) walk();
      });
    },
  };

  function walk(): void {
    // Reused as scratch once the walk is past its start.
    let startNode = walker.currentNode;
    let node: Node | null;
    if (isBlocked) {
      // If we are blocked, we walk ahead and preload
      // any assets we can ahead of the last checked node.
      if (scanNode) walker.currentNode = scanNode;

      while ((node = walker.nextNode())) {
        const link = getPreloadLink((scanNode = node), owner);
        if (link) {
          link.onload = link.onerror = () => target.removeChild(link);
          target.insertBefore(link, nextSibling);
        }
      }

      walker.currentNode = startNode;
    } else {
      if (
        startNode.nodeType === NodeType.TEXT_NODE &&
        (node = targetNodes.get(startNode)!) &&
        (node as Text).data !== (startNode as Text).data
      ) {
        // Text the last walk ended on may have grown since.
        (node as Text).data = (startNode as Text).data;
      }

      while ((node = walker.nextNode())) {
        const parentNode = node.parentNode!;
        // An inline script or style's children are held until it is complete:
        // once the stream closes, the chunk ends in a tag its last text did not
        // take (eg not `//</div>`), or the parser has added anything after it,
        // other than the table a foster parented ancestor was moved in front
        // of. Until then the walker parks on its element, so the next walk
        // visits them again. In SVG, its children can include comments.
        if (!resolve && isInlineScriptOrStyleTag(parentNode)) {
          walker.currentNode = startNode = parentNode.lastChild!;
          if (
            !(
              endsInTag &&
              startNode.nodeType === NodeType.TEXT_NODE &&
              !(startNode as Text).data.endsWith(">")
            ) &&
            (!walker.nextNode() ||
              (walker.currentNode as Element).tagName === "TABLE")
          ) {
            walker.currentNode = parentNode;
            break;
          }
          walker.currentNode = node;
        }

        const cloneParent = targetNodes.get(parentNode) as ParentNode;
        const clone = owner.importNode(node, false);
        let insertParent: ParentNode = cloneParent;
        targetNodes.set(node, clone);

        if (cloneParent.isConnected) {
          appendedTargets.add(cloneParent);
          (insertParent = targetFragments.get(cloneParent)!) ||
            targetFragments.set(
              cloneParent,
              (insertParent = owner.createDocumentFragment()),
            );
        }

        if (isBlocking(clone)) {
          isBlocked = true;
          clone.onload = clone.onerror = () => {
            isBlocked = false;
            // Continue the normal content injecting walk, even if the clone is
            // gone by now (eg it ran `document.currentScript.remove()`).
            walk();
          };
        }

        insertParent.appendChild(clone);
        if (isBlocked) break;
      }

      for (const targetNode of appendedTargets) {
        targetNode.insertBefore(
          targetFragments.get(targetNode)!,
          targetNode === target ? nextSibling : null,
        );
      }

      appendedTargets = new Set();

      if (isBlocked) {
        walk();
      } else if (resolve) {
        // Some blocking content could have prevented load.
        resolve();
      }
    }
  }
} as {
  new (
    target: ParentNode,
    previousSibling?: ChildNode | null,
  ): WritableStream<string>;
  (target: ParentNode, previousSibling?: ChildNode | null): Writable;
};

function isBlocking(node: any): node is HTMLElement {
  return (
    node.nodeType === NodeType.ELEMENT_NODE &&
    (node.blocking === "render" ||
      (node.tagName === "SCRIPT" &&
        node.src &&
        isClassicScript(node) &&
        !(
          node.noModule ||
          node.hasAttribute("async") ||
          node.hasAttribute("defer")
        )) ||
      (node.tagName === "LINK" &&
        node.rel === "stylesheet" &&
        (!node.media || matchMedia(node.media).matches)))
  );
}

function getPreloadLink(node: any, owner: Document) {
  let link: HTMLLinkElement | undefined;
  if (node.nodeType === NodeType.ELEMENT_NODE) {
    switch (node.tagName) {
      case "SCRIPT":
        if (node.src) {
          const isModule = node.type.toLowerCase() === "module";
          if (isModule || (isClassicScript(node) && !node.noModule)) {
            link = owner.createElement("link");
            link.href = node.src;
            if (isModule) {
              link.rel = "modulepreload";
            } else {
              link.rel = "preload";
              link.as = "script";
            }
          }
        }
        break;
      case "LINK":
        if (
          node.rel === "stylesheet" &&
          (!node.media || matchMedia(node.media).matches)
        ) {
          link = owner.createElement("link");
          link.href = node.href;
          link.rel = "preload";
          link.as = "style";
        }
        break;
      case "IMG":
        link = owner.createElement("link");
        link.rel = "preload";
        link.as = "image";
        if (node.srcset) {
          link.imageSrcset = node.srcset;
          link.imageSizes = node.sizes;
        } else {
          link.href = node.src;
        }
        break;
    }

    if (link) {
      if (node.integrity) {
        link.integrity = node.integrity;
      }

      if (node.crossOrigin) {
        link.crossOrigin = node.crossOrigin;
      }
    }
  }

  return link;
}

/**
 * Matches scripts without a type, or with any of the JavaScript mime types.
 * Anything else is a module, an import map, speculation rules, or a data block
 * (eg `text/plain`), which browsers neither run nor fire a load event for.
 */
function isClassicScript(node: HTMLScriptElement) {
  const type =
    node.getAttribute("type") ??
    `text/${node.getAttribute("language") || "javascript"}`;
  return (
    !type ||
    /^\s*((text|application)\/(x-)?(java|ecma)script|text\/(javascript1\.[0-5]|jscript|livescript))\s*$/i.test(
      type,
    )
  );
}

function isInlineScriptOrStyleTag(
  node: ParentNode,
): node is HTMLScriptElement | HTMLStyleElement {
  return (
    (node as Element).localName === "style" ||
    ((node as Element).localName === "script" &&
      !(node as HTMLScriptElement).src)
  );
}
