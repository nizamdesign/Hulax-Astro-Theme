// Shapes of the Strapi 5 REST responses used by the theme.

export interface StrapiImageFormat {
  url: string;
  width: number;
  height: number;
}

export interface StrapiImage {
  id: number;
  documentId: string;
  url: string;
  alternativeText: string | null;
  width: number | null;
  height: number | null;
  formats: Record<string, StrapiImageFormat> | null;
}

export interface StrapiListResponse<T> {
  data: T[];
  meta: { pagination?: { page: number; pageSize: number; pageCount: number; total: number } };
}

/** Strapi "Blocks" rich text. Only the node types the theme renders are typed in detail. */
export type BlocksContent = BlockNode[];

export interface TextNode {
  type: 'text';
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
}

export interface LinkNode {
  type: 'link';
  url: string;
  children: TextNode[];
}

export type InlineNode = TextNode | LinkNode;

export type BlockNode =
  | { type: 'paragraph'; children: InlineNode[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: InlineNode[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: { type: 'list-item'; children: InlineNode[] }[] }
  | { type: 'quote'; children: InlineNode[] }
  | { type: 'code'; children: InlineNode[] }
  | { type: 'image'; image: StrapiImage; children: InlineNode[] };

interface Entry {
  id: number;
  documentId: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
}

export interface Service extends Entry {
  name: string;
  serviceOrder: number;
  summary: string;
  image: StrapiImage | null;
  details: BlocksContent | null;
}

export interface Project extends Entry {
  name: string;
  image: StrapiImage | null;
  details: BlocksContent | null;
}

export interface Blog extends Entry {
  title: string;
  date: string;
  image: StrapiImage | null;
  details: BlocksContent | null;
}

export interface TeamMember extends Entry {
  name: string;
  designation: string;
  image: StrapiImage | null;
  socialLinkOne: string | null;
  socialLinkTwo: string | null;
  bio: string | null;
  email: string | null;
  phone: string | null;
}
