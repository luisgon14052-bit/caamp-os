export interface Memory {
  id: string;
  created_at: string;
  name: string | null;
  image_url: string;
  approved: boolean;
  event: string;
}

export interface MemoryInsert {
  name?: string;
  image_url: string;
  approved?: boolean;
  event: string;
}