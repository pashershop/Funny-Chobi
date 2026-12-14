export type PostStatus = 'draft' | 'published';

export interface Post {
  id: number;
  title: string;
  slug: string;
  caption: string;
  alt_text: string;
  image_url: string;
  cloudinary_public_id: string;
  width: number;
  height: number;
  format: string;
  status: PostStatus;
  view_count: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  tagline: string;
  logo_text: string;
  seo_title: string;
  seo_description: string;
  facebook_url: string;
  instagram_url: string;
  twitter_url: string;
  contact_email: string;
  contact_location: string;
  about_intro: string;
  updated_at: string;
}

export interface AdminProfile {
  id: number;
  email: string;
  name: string;
  role: string;
  created_at: string;
}

export interface DashboardStats {
  publishedCount: number;
  draftCount: number;
  totalViews: number;
  recentPosts: Post[];
}

export interface EnvironmentStatus {
  databaseConnected: boolean;
  databaseMode: 'sqlite-preview' | 'cloudflare-d1';
  cloudinaryConfigured: boolean;
  siteUrlConfigured: boolean;
  siteUrlValue: string;
  adminSetupSecretConfigured: boolean;
}
