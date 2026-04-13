export interface Team {
  id: string;
  code: string;
  name: string;
  groupCode: string | null;
  imagePath: string | null;
  sortOrder: number;
}