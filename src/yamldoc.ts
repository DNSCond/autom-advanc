import { parseDocument, parseAllDocuments, Document, YAMLMap, Pair, Scalar, isMap, isScalar, parse } from 'yaml';
import { jsonEncode, normalize_newlines } from 'anthelpers';

export type YamlStyle =
  | 'BLOCK_LITERAL'    // |
  | 'BLOCK_FOLDED'     // >
  | 'QUOTE_SINGLE'     // '
  | 'QUOTE_DOUBLE'     // "
  | 'PLAIN'            // (no quotes)
  | null;              // Preserve existing or default

export const YAML_BLOCK_LITERAL: YamlStyle = 'BLOCK_LITERAL'; // |
export const YAML_BLOCK_FOLDED: YamlStyle = 'BLOCK_FOLDED';   // >
export const YAML_QUOTE_SINGLE: YamlStyle = 'QUOTE_SINGLE';   // '
export const YAML_QUOTE_DOUBLE: YamlStyle = 'QUOTE_DOUBLE';   // "
export const YAML_NO_QUOTE: YamlStyle = 'PLAIN';              // (no quotes)
export const YAML_NULL: YamlStyle = null;     // Preserve existing or default

export class YamlEditor {
  private docs: Document.Parsed[];

  constructor(docs: Document.Parsed[]) {
    if (docs.some(m => m.errors.length > 0)) throw new RangeError('an docucment has errors');
    this.docs = docs;
  }

  /** Parse single document */
  static parse(yamlString: string): YamlEditor {
    return new YamlEditor([parseDocument(yamlString)]);
  }

  /** Parse multiple documents */
  static parseAll(yamlString: string): YamlEditor {
    return new YamlEditor(parseAllDocuments(yamlString));
  }


  static fromSingleDocs(singleDocs: SingleDocEditor[]): YamlEditor {
    return new YamlEditor(singleDocs.map(m => m.document));
  }

  /** Get editor for specific document index */
  getDocument(index: number): SingleDocEditor {
    if (index < 0 || index >= this.docs.length) {
      throw new Error(`Document index ${index} out of bounds`);
    }
    return new SingleDocEditor(this.docs[index]);
  }

  /** Get all documents as editors */
  getAllDocuments(): SingleDocEditor[] {
    return this.docs.map(doc => new SingleDocEditor(doc));
  }

  /** Append a document to the collection */
  appendDoc(doc: Document.Parsed | null): SingleDocEditor {
    if (typeof doc !== 'object') {
      throw new TypeError('Expected a Object or null');
    }
    if (doc === null) {
      doc = parseDocument('');
      // @ts-ignore
      doc.contents = new YAMLMap();
    }

    if (!(doc instanceof Document)) {
      throw new TypeError('Expected a Document or null');
    }

    this.docs.push(doc);
    return new SingleDocEditor(doc);
  }

  /** Convert back to YAML string */
  toString(): string {
    const step1 = this.docs.map(doc => (new SingleDocEditor(doc)).toString().trim()).filter(m => m.replace(/^---/, ''));
    let step = normalize_newlines(step1.join('\n---\n'));
    return step.replace(/\n---\n---\n/g, '\n---\n');
  }
}

// function logAsJSONString(something: any) {
//   console.log(jsonEncode(something));
//   return (something);
// }//.map(logAsJSONString)

/** Handles operations on a single document */
export class SingleDocEditor {
  private doc: Document.Parsed;

  constructor(doc: Document.Parsed) {
    this.doc = doc;
  }

  setKey(keyPath: string, value: any, style: YamlStyle = null): void {
    const keys = keyPath.split('.');
    let node: YAMLMap = this.doc.contents as YAMLMap;

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!node.has(key)) {
        node.set(key, new YAMLMap());
      }
      const nextNode = node.get(key);
      if (!isMap(nextNode)) {
        throw new Error(`Expected YAMLMap at "${key}", found ${nextNode?.constructor.name}`);
      }
      node = nextNode;
    }

    const finalKey = keys[keys.length - 1];
    const existingPair = node.items.find((pair: Pair) => pair.key === finalKey);

    if (existingPair) {
      existingPair.value = value;
      if (style && isScalar(existingPair.value)) {
        existingPair.value.type = style;
      }
    } else {
      const newPair = new Pair(finalKey, new Scalar(value));
      // Since newPair.value is created with new Scalar, it is guaranteed to be a Scalar
      if (style && isScalar(newPair.value)) {
        newPair.value.type = style;
      }
      node.add(newPair);
    }
  }

  /**
   * Sets a document-level comment that appears at the top of the YAML document.
   * Supports multi-line comments by splitting lines and cleaning each one.
   * @param comment The comment text (without leading '#'). If null or empty, removes the document comment.
   */
  setDocumentComment(comment: string | null): void {
    if (!comment) {
      this.doc.commentBefore = null; // Remove the comment if null or empty
      return;
    }

    // Split the comment into lines, clean each line, and filter out empty lines
    const cleanedLines = normalize_newlines(comment).split('\n')
      .map(line => line.trim().replace(/^[#]+/, '').trim())
      .filter(line => line.length > 0);

    // Join the cleaned lines with newlines
    const cleanedComment = ' ' + cleanedLines.join('\n ');

    // Set the commentBefore property; use null if no valid lines remain
    this.doc.commentBefore = !/^\s*$/.test(cleanedComment) ? cleanedComment : null;
  }

  getDocumentComment(): string | null {
    let str: string | null | undefined = this.doc.commentBefore;
    if (str === null) str = this.doc.contents?.commentBefore;
    return str?.replace(/^\s+/gm, '') ?? null;
  }

  toString(): string {
    const yamlString = this.doc.toString();
    return yamlString;//.replace(/^([a-z_]+):\s+\|-?.*/gm, (_, match1) => match1 + ': |');
  }

  get document() {
    return this.doc;
  }
}

export function yamlToJson(yamlString: string): string | null {
  try {
    const parsed = parse(yamlString);
    return JSON.stringify(parsed);
  } catch (e) {
    console.error('Error parsing YAML:', e);
    return null;
  }
}
