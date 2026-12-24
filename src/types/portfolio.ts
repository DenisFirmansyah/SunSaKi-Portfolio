export type WorkCategoryKey = 'website' | '3d' | '2d' | 'game' | 'novel';

export type SkillCategoryKey = WorkCategoryKey | 'dokumen';

export interface VisibilitySettings {
  hiddenSkills?: Record<string, string[]>;
  hiddenGroups?: string[];
  showcase: Record<WorkCategoryKey, boolean>;
  achievements: Record<SkillCategoryKey, boolean>;
}

export interface SkillGroup {
  id: string;
  title: string;
  categoryKey: SkillCategoryKey;
  icon: 'code' | 'box' | 'palette' | 'gamepad' | 'book' | 'file-spreadsheet';
  summary: string;
  skills: string[];
}

export interface ContactInfo {
  email: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  linkedinName: string;
  linkedinUrl: string;
}

export interface ProfileData {
  penName: string;
  fullName: string;
  headline: string;
  bio: string[];
  location: string;
  availability: string;
  contacts: ContactInfo;
  skillGroups: SkillGroup[];
}

export interface AchievementItem {
  id: string;
  title: string;
  category: SkillCategoryKey;
  year: string;
  organizer: string;
  description: string;
  credentialUrl?: string;
}

export interface WebsiteProject {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  liveUrl: string;
  repoUrl?: string;
  techStack: string[];
  year: string;
  allowIframePreview?: boolean;
  achievement?: string;
}

export interface Model3DItem {
  id: string;
  name: string;
  thumbnail: string;
  modelUrl: string;
  createdAt: string;
  creator: string;
  ownership: string;
  software: string[];
  defaultScale?: number;
  backgroundHint?: 'studio' | 'warm' | 'dramatic';
}

export interface Artwork2DItem {
  id: string;
  name: string;
  thumbnail: string;
  fullImage: string;
  createdAt: string;
  creator: string;
  ownership: string;
  software: string[];
}

export interface GamePublishLink {
  platform: string;
  url: string;
  label?: string;
}

export interface GamePublisher {
  name: string;
  url?: string;
}

export interface GameSpecs {
  os?: string;
  processor?: string;
  memory?: string;
  graphics?: string;
  storage?: string;
  notes?: string;
}

export interface PlatformAvailabilityItem {
  platform: string;
  icon?: 'globe' | 'windows' | 'linux' | 'android' | 'apple' | 'monitor';
  minSpecs?: GameSpecs;
}

export interface GameItem {
  id: string;
  slug: string;
  title: string;
  logo: string;
  thumbnail: string;
  genres: string[];
  creationCategory: string;
  playableUrl: string;
  controlsHint?: string;
  developer: string;
  year: string;
  isPublished: boolean;
  publisher?: GamePublisher;
  releaseDate?: string;
  publishLinks?: GamePublishLink[];
  platforms: string[];
  platformAvailability?: PlatformAvailabilityItem[];
  specs: GameSpecs;
  about: string[];
  features?: string[];
}

export interface NovelCharacterDef {
  code: string;
  name: string;
}

export interface NovelBranchChoice {
  id: string;
  label: string;
  characterCodes?: string[];
  responseHtml?: string;
  nextNodeId?: string;
}

export interface NovelBranchManifest {
  startNodeId: string;
  characters?: NovelCharacterDef[];
  episodes: NovelChapter[];
}

export interface NovelChapter {
  id?: string;
  number: number;
  title: string;
  routeLabel?: string;
  characterCodes?: string[];
  publishedAt?: string;
  content: string[];
  contentHtml?: string;
  isEnding?: boolean;
  endingTitle?: string;
  choicePrompt?: string;
  choices?: NovelBranchChoice[];
  afterChoiceHtml?: string;
  nextNodeId?: string;
  episodeFile?: string;
}

export interface NovelItem {
  id: string;
  slug: string;
  title: string;
  cover: string;
  genres: string[];
  publishYear: string;
  synopsis: string[];
  isReadable: boolean;
  accessRequestNote?: string;
  accessRequestUrl?: string;
  storyMode?: 'linear' | 'branching';
  startNodeId?: string;
  characters?: NovelCharacterDef[];
  manifestUrl?: string;
  chapters: NovelChapter[];
}

export interface PortfolioDataset {
  settings: VisibilitySettings;
  profile: ProfileData;
  achievements: AchievementItem[];
  websites: WebsiteProject[];
  models3d: Model3DItem[];
  artworks2d: Artwork2DItem[];
  games: GameItem[];
  novels: NovelItem[];
}
